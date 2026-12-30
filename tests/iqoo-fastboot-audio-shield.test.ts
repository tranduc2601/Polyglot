import assert from "node:assert/strict";
import { request as httpRequest } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import vm from "node:vm";
import Fastify from "fastify";
import { installGatewayShield } from "../apps/gateway/shield.js";
import * as dbRuntime from "../packages/runtime/database.js";
import { migrateLearningCore } from "../apps/learning/repo/migrations.js";
import { AppError } from "../packages/runtime/security.js";
import * as errorBoundaryModule from "../apps/web/src/error-boundary.js";

const SW_PATH = resolve("apps/web/public/sw.js");

function createSwHarness(
  fetchImpl: (req: Request) => Promise<Response>,
) {
  const store = new Map<string, Response>();
  const cacheObj = {
    async match(req: Request | string) {
      const key = typeof req === "string" ? req : req.url;
      return store.get(key)?.clone();
    },
    async put(req: Request | string, res: Response) {
      const key = typeof req === "string" ? req : req.url;
      store.set(key, res.clone());
    },
    async add(url: string) {
      const res = await fetchImpl(new Request(`https://app.example${url}`));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      store.set(new Request(`https://app.example${url}`).url, res.clone());
    },
    async keys() {
      return [...store.keys()].map((url) => new Request(url));
    },
    async delete(req: Request | string) {
      const key = typeof req === "string" ? req : req.url;
      return store.delete(key);
    },
  };
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const selfObj = {
    location: { origin: "https://app.example" },
    skipWaiting() {},
    clients: { claim: async () => undefined },
    addEventListener(type: string, cb: (event: unknown) => void) {
      const list = listeners.get(type) ?? [];
      list.push(cb);
      listeners.set(type, list);
    },
  };
  const sandbox = {
    self: selfObj,
    caches: {
      open: async () => cacheObj,
      keys: async () => ["polyglot-shell-v5"],
      delete: async () => true,
      match: (req: Request | string) => cacheObj.match(req),
    },
    fetch: (req: Request) => fetchImpl(req),
    Request,
    Response,
    URL,
    Headers,
    Set,
    Promise,
    setTimeout,
    clearTimeout,
  };
  return {
    store,
    sandbox,
    async dispatchFetch(url: string, init?: RequestInit) {
      let responded: Promise<Response> | undefined;
      const req = new Request(url, init);
      const handlers = listeners.get("fetch") ?? [];
      for (const h of handlers) {
        h({
          request: req,
          respondWith(p: Promise<Response>) {
            responded = p;
          },
        });
      }
      return responded ? await responded : undefined;
    },
  };
}

test("fix 1: env helpers and transient retry handle Neon pooler errors", async () => {
  const runtime = dbRuntime as Record<string, unknown>;
  assert.equal(typeof runtime.shouldSkipStartupMigrations, "function");
  assert.equal(typeof runtime.resolveMigrationDatabaseUrl, "function");
  assert.equal(typeof runtime.withTransientDbRetry, "function");

  const shouldSkip = runtime.shouldSkipStartupMigrations as (env?: NodeJS.ProcessEnv) => boolean;
  const resolveDirect = runtime.resolveMigrationDatabaseUrl as (env?: NodeJS.ProcessEnv) => string | undefined;
  const retry = runtime.withTransientDbRetry as <T>(
    work: () => Promise<T>,
    opts?: { maxAttempts?: number; baseDelayMs?: number },
  ) => Promise<T>;

  assert.equal(shouldSkip({ POLYGLOT_SKIP_STARTUP_MIGRATIONS: "1" }), true);
  assert.equal(shouldSkip({ POLYGLOT_SKIP_STARTUP_MIGRATIONS: "true" }), true);
  assert.equal(shouldSkip({ POLYGLOT_SKIP_STARTUP_MIGRATIONS: "TRUE" }), true);
  assert.equal(shouldSkip({ POLYGLOT_SKIP_STARTUP_MIGRATIONS: "0" }), false);
  assert.equal(shouldSkip({ POLYGLOT_SKIP_STARTUP_MIGRATIONS: "false" }), false);
  assert.equal(shouldSkip({}), false);

  assert.equal(
    resolveDirect({
      DATABASE_DIRECT_URL: "postgres://direct.example/db",
      MIGRATION_DATABASE_URL: "postgres://mig.example/db",
    }),
    "postgres://direct.example/db",
  );
  assert.equal(
    resolveDirect({ MIGRATION_DATABASE_URL: "postgres://mig.example/db" }),
    "postgres://mig.example/db",
  );
  assert.equal(resolveDirect({}), undefined);

  let attempts = 0;
  const ok = await retry(
    async () => {
      attempts += 1;
      if (attempts < 3) {
        const err = Object.assign(new Error("read ECONNABORTED"), {
          code: attempts === 1 ? "ECONNABORTED" : "57P01",
        });
        throw err;
      }
      return "recovered";
    },
    { maxAttempts: 3, baseDelayMs: 5 },
  );
  assert.equal(ok, "recovered");
  assert.equal(attempts, 3);

  let nonTransientAttempts = 0;
  await assert.rejects(
    retry(
      async () => {
        nonTransientAttempts += 1;
        throw Object.assign(new Error("syntax error"), { code: "42601" });
      },
      { maxAttempts: 3, baseDelayMs: 5 },
    ),
    /syntax error/,
  );
  assert.equal(nonTransientAttempts, 1);
});

test("fix 1: second boot hits fast-boot short-circuit and POLYGLOT_SKIP_STARTUP_MIGRATIONS enforces initialized DB", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "polyglot-fastboot-"));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const firstDb = await dbRuntime.openDatabase({ name: "fastboot", dataDir: dir });
  try {
    await migrateLearningCore(firstDb, { enabled: false });
    const sentinel = await firstDb.query<{ version: string }>(
      "SELECT version FROM schema_migrations WHERE version = $1",
      ["learning-boot-sentinel-v1"],
    );
    assert.equal(sentinel.rows.length, 1);
  } finally {
    await firstDb.close();
  }

  const secondDb = await dbRuntime.openDatabase({ name: "fastboot", dataDir: dir });
  let ddlQueries = 0;
  let txCount = 0;
  const origQuery = secondDb.query.bind(secondDb);
  const origExec = secondDb.exec.bind(secondDb);
  const origTx = secondDb.transaction.bind(secondDb);
  secondDb.query = async (sql, params) => {
    if (/\b(?:CREATE|ALTER|DROP)\s+(?:TABLE|INDEX)\b/i.test(sql)) ddlQueries += 1;
    return origQuery(sql, params);
  };
  secondDb.exec = async (sql) => {
    if (/\b(?:CREATE|ALTER|DROP)\s+(?:TABLE|INDEX)\b/i.test(sql)) ddlQueries += 1;
    return origExec(sql);
  };
  secondDb.transaction = async (work) => {
    txCount += 1;
    return origTx(work);
  };
  try {
    await migrateLearningCore(secondDb, { enabled: false });
    assert.equal(ddlQueries, 0);
    assert.equal(txCount, 0);
  } finally {
    await secondDb.close();
  }

  const migratedSkipDb = await (dbRuntime.openDatabase as (opts: Record<string, unknown>) => Promise<dbRuntime.Database>)({
    name: "fastboot",
    dataDir: dir,
    skipMigrations: true,
  });
  let skipTxCount = 0;
  const origSkipTx = migratedSkipDb.transaction.bind(migratedSkipDb);
  migratedSkipDb.transaction = async (work) => {
    skipTxCount += 1;
    return origSkipTx(work);
  };
  try {
    await migrateLearningCore(migratedSkipDb, { enabled: false });
    assert.equal(skipTxCount, 0);
  } finally {
    await migratedSkipDb.close();
  }

  const emptySkipDb = await (dbRuntime.openDatabase as (opts: Record<string, unknown>) => Promise<dbRuntime.Database>)({
    name: "fastboot-empty-skip",
    skipMigrations: true,
  });
  try {
    await assert.rejects(
      migrateLearningCore(emptySkipDb, { enabled: false }),
      /POLYGLOT_SKIP_STARTUP_MIGRATIONS/,
    );
  } finally {
    await emptySkipDb.close();
  }
});

test("fix 2: gateway shield exempts audio-compressed burst GET and HEAD while enforcing WAF and API rate limits", async () => {
  const app = Fastify({ logger: false });
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.status).send({
        error: { code: err.code, message: err.message, ...err.details },
      });
    }
    throw err;
  });
  installGatewayShield(app);
  app.get("/audio-compressed/en/sample.ogg", async () => ({ ok: true }));
  app.post("/api/v1/auth/login", async () => ({ ok: true }));
  try {
    for (let i = 0; i < 650; i++) {
      const res = await app.inject({
        method: "GET",
        url: `/audio-compressed/en/sample.ogg?v=${i}`,
      });
      assert.equal(res.statusCode, 200);
    }

    const headRes = await app.inject({
      method: "HEAD",
      url: "/audio-compressed/en/sample.ogg",
    });
    assert.equal(headRes.statusCode, 200);

    const baseUrl = await app.listen({ port: 0, host: "127.0.0.1" });
    const urlObj = new URL(baseUrl);
    for (const rawPath of [
      "/audio-compressed/../etc/passwd",
      "/audio-compressed/%2e%2e/etc/passwd",
      "/audio-compressed/en/sample.ogg?foo=%3Cscript%3Ealert(1)%3C/script%3E",
    ]) {
      const status = await new Promise<number>((resolveStatus, rejectStatus) => {
        const req = httpRequest(
          {
            hostname: urlObj.hostname,
            port: Number(urlObj.port),
            method: "GET",
            path: rawPath,
          },
          (res) => {
            res.resume();
            res.once("end", () => resolveStatus(res.statusCode ?? 0));
          },
        );
        req.once("error", rejectStatus);
        req.end();
      });
      assert.equal(status, 400, `${rawPath} returned ${status}`);
    }

    let lastStatus = 200;
    for (let i = 0; i < 25; i++) {
      const res = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: {},
      });
      lastStatus = res.statusCode;
      if (lastStatus === 429) break;
    }
    assert.equal(lastStatus, 429);
  } finally {
    await app.close();
  }
});

test("fix 3: sw.js caches immutable assets on 200, retries transient 502 or 503 once, and never poisons cache", async () => {
  const swSource = await readFile(SW_PATH, "utf8");
  assert.equal(swSource.includes('"polyglot-shell-v4"'), false);

  let mode: "fail503" | "flaky503" | "ok" = "fail503";
  let networkCalls = 0;
  const harness = createSwHarness(async () => {
    networkCalls += 1;
    if (mode === "fail503") {
      return new Response("Unavailable", { status: 503, statusText: "Service Unavailable" });
    }
    if (mode === "flaky503" && networkCalls === 1) {
      return new Response("Bad Gateway", { status: 502, statusText: "Bad Gateway" });
    }
    return new Response("body{color:inherit}", {
      status: 200,
      headers: { "content-type": "text/css" },
    });
  });

  vm.runInNewContext(swSource, harness.sandbox);

  const cssUrl = "https://app.example/assets/pet-route-deadbeef.css";
  const failRes = await harness.dispatchFetch(cssUrl);
  assert.ok(failRes);
  assert.equal(failRes.status, 503);
  assert.equal(networkCalls, 2);
  assert.equal(harness.store.has(cssUrl), false);

  mode = "flaky503";
  networkCalls = 0;
  const recoveredRes = await harness.dispatchFetch(cssUrl);
  assert.ok(recoveredRes);
  assert.equal(recoveredRes.status, 200);
  assert.equal(networkCalls, 2);
  assert.equal(harness.store.has(cssUrl), true);

  networkCalls = 0;
  const cachedRes = await harness.dispatchFetch(cssUrl);
  assert.ok(cachedRes);
  assert.equal(cachedRes.status, 200);
  assert.equal(networkCalls, 0);

  const mod = errorBoundaryModule as Record<string, unknown>;
  assert.equal(typeof mod.isChunkLoadError, "function");
  const isChunkLoadError = mod.isChunkLoadError as (err: unknown) => boolean;
  assert.equal(isChunkLoadError(new Error("Unable to preload CSS for /assets/pet-route-abc.css")), true);
  assert.equal(isChunkLoadError(new Error("Failed to fetch dynamically imported module: /assets/pet.js")), true);
  assert.equal(isChunkLoadError(new Error("ordinary runtime bug")), false);
});
