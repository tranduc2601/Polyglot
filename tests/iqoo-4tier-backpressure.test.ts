import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import Fastify from "fastify";
import { installGatewayShield } from "../apps/gateway/shield.js";
import { buildPgPoolConfig, openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { installBackpressureGuard } from "../packages/runtime/runtime-safety.js";
import { AppError } from "../packages/runtime/security.js";
import { startCombinedServer } from "../scripts/serve-combined.js";

function withEnv(
  overrides: Record<string, string | undefined>,
  fn: () => Promise<void>,
): Promise<void> {
  const prev = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    prev.set(key, process.env[key]);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return fn().finally(() => {
    for (const [key, value] of prev.entries()) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

function extractCookiePair(setCookies: string[], name: string): string {
  for (const header of setCookies) {
    const pair = header.split(";")[0]?.trim() ?? "";
    if (pair.startsWith(`${name}=`)) return pair;
  }
  return "";
}

test("4-tier backpressure: EVENT_LOOP_LAG_SHED_MS & MAX_HEAP_MB shed with 503 + Retry-After while exempting /health, /health/live, and /health/ready", async () => {
  await withEnv(
    {
      EVENT_LOOP_LAG_SHED_MS: "120",
      EVENT_LOOP_LAG_MONITOR_ENABLED: "true",
      LOAD_SHED_RETRY_AFTER_SEC: "5",
      MAX_HEAP_MB: undefined,
    },
    async () => {
      const app = createService("iqoo-lag-shed", undefined, 65536, {
        backpressure: { eventLoopLagFn: () => 250 },
      });
      app.get("/v1/work", async () => ({ data: { ok: true } }));
      try {
        const workRes = await app.inject({ method: "GET", url: "/v1/work" });
        assert.equal(workRes.statusCode, 503);
        assert.equal(workRes.headers["retry-after"], "5");
        assert.equal(workRes.json().error.code, "SERVICE_OVERLOADED");

        for (const healthPath of ["/health", "/health/live", "/health/ready"]) {
          const res = await app.inject({ method: "GET", url: healthPath });
          assert.equal(res.statusCode, 200, `${healthPath} must stay exempt during lag shedding`);
        }
      } finally {
        await app.close();
      }
    },
  );

  await withEnv(
    {
      EVENT_LOOP_LAG_SHED_MS: undefined,
      EVENT_LOOP_LAG_MONITOR_ENABLED: "false",
      LOAD_SHED_RETRY_AFTER_SEC: "7",
      MAX_HEAP_MB: "1",
    },
    async () => {
      const app = createService("iqoo-heap-shed", undefined, 65536, {
        backpressure: { enableLoopMonitor: false },
      });
      app.get("/v1/work", async () => ({ data: { ok: true } }));
      try {
        const workRes = await app.inject({ method: "GET", url: "/v1/work" });
        assert.equal(workRes.statusCode, 503);
        assert.equal(workRes.headers["retry-after"], "7");
        assert.equal(workRes.json().error.code, "SERVICE_OVERLOADED");

        for (const healthPath of ["/health", "/health/live", "/health/ready"]) {
          const res = await app.inject({ method: "GET", url: healthPath });
          assert.equal(res.statusCode, 200, `${healthPath} must stay exempt during heap shedding`);
        }
      } finally {
        await app.close();
      }
    },
  );

  const embeddedDb = await openDatabase({ name: "iqoo-pglite-bp-safe" });
  try {
    await withEnv(
      {
        EVENT_LOOP_LAG_SHED_MS: undefined,
        EVENT_LOOP_LAG_MONITOR_ENABLED: undefined,
        MAX_HEAP_MB: "-5",
      },
      async () => {
        const safeApp = createService("iqoo-pglite-default", embeddedDb, 65536, {
          backpressure: { maxEventLoopLagMs: 10, eventLoopLagFn: () => 500 },
        });
        safeApp.get("/v1/work", async () => ({ data: { ok: true } }));
        try {
          const res = await safeApp.inject({ method: "GET", url: "/v1/work" });
          assert.equal(res.statusCode, 200);
        } finally {
          await safeApp.close();
        }
      },
    );

    await withEnv(
      {
        EVENT_LOOP_LAG_SHED_MS: "100",
        EVENT_LOOP_LAG_MONITOR_ENABLED: "true",
        LOAD_SHED_RETRY_AFTER_SEC: "4",
        MAX_HEAP_MB: undefined,
      },
      async () => {
        const optInApp = createService("iqoo-pglite-optin", embeddedDb, 65536, {
          backpressure: { eventLoopLagFn: () => 250 },
        });
        optInApp.get("/v1/work", async () => ({ data: { ok: true } }));
        try {
          const res = await optInApp.inject({ method: "GET", url: "/v1/work" });
          assert.equal(res.statusCode, 503);
          assert.equal(res.headers["retry-after"], "4");
          for (const healthPath of ["/health", "/health/live", "/health/ready"]) {
            const hRes = await optInApp.inject({ method: "GET", url: healthPath });
            assert.equal(hRes.statusCode, 200);
          }
        } finally {
          await optInApp.close();
        }
      },
    );
  } finally {
    await embeddedDb.close();
  }
});

test("4-tier database: buildPgPoolConfig honors DB_STATEMENT_TIMEOUT_MS, DB_IDLE_TIMEOUT_MS, clamping, and Neon -pooler without breaking PGlite", async () => {
  const directCfg = buildPgPoolConfig({
    name: "combined",
    postgresUrl: "postgresql://polyglot:secret@127.0.0.1:5448/polyglot",
    env: {
      DB_POOL_MAX: "4",
      DB_STATEMENT_TIMEOUT_MS: "8000",
      DB_IDLE_TIMEOUT_MS: "15000",
    },
  });
  assert.equal(directCfg.max, 4);
  assert.equal(directCfg.statement_timeout, 8000);
  assert.equal(directCfg.query_timeout, 10000);
  assert.equal(directCfg.idleTimeoutMillis, 15000);
  assert.equal(directCfg.keepAlive, true);

  const clampedLow = buildPgPoolConfig({
    name: "combined",
    postgresUrl: "postgresql://polyglot:secret@127.0.0.1:5448/polyglot",
    env: {
      DB_STATEMENT_TIMEOUT_MS: "50",
      DB_IDLE_TIMEOUT_MS: "10",
    },
  });
  assert.equal(clampedLow.statement_timeout, 1000);
  assert.equal(clampedLow.idleTimeoutMillis, 1000);

  const clampedHigh = buildPgPoolConfig({
    name: "combined",
    postgresUrl: "postgresql://polyglot:secret@127.0.0.1:5448/polyglot",
    env: {
      DB_STATEMENT_TIMEOUT_MS: "999999",
      DB_IDLE_TIMEOUT_MS: "9999999",
    },
  });
  assert.equal(clampedHigh.statement_timeout, 60000);
  assert.equal(clampedHigh.idleTimeoutMillis, 300000);

  const invalidEnv = buildPgPoolConfig({
    name: "combined",
    postgresUrl: "postgresql://polyglot:secret@127.0.0.1:5448/polyglot",
    env: {
      DB_STATEMENT_TIMEOUT_MS: "not-a-number",
      DB_IDLE_TIMEOUT_MS: "-100",
    },
  });
  assert.equal(invalidEnv.statement_timeout, 10000);
  assert.equal(invalidEnv.idleTimeoutMillis, 30000);

  const neonPoolerCfg = buildPgPoolConfig({
    name: "combined",
    postgresUrl:
      "postgresql://polyglot:secret@ep-cool-bird-123456-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
    env: {
      DB_POOL_MAX: "4",
      DB_STATEMENT_TIMEOUT_MS: "8000",
      DB_IDLE_TIMEOUT_MS: "15000",
      DB_KEEPALIVE_ENABLED: "false",
    },
  });
  assert.equal(neonPoolerCfg.max, 4);
  assert.equal(neonPoolerCfg.idleTimeoutMillis, 15000);
  assert.equal(neonPoolerCfg.query_timeout, 8000);
  assert.equal(neonPoolerCfg.keepAlive, false);
  assert.equal(neonPoolerCfg.application_name, "polyglot-combined");
  assert.equal("statement_timeout" in neonPoolerCfg, false);
  assert.equal("lock_timeout" in neonPoolerCfg, false);
  assert.equal("idle_in_transaction_session_timeout" in neonPoolerCfg, false);

  const neonDefaultKeepAlive = buildPgPoolConfig({
    name: "combined",
    postgresUrl:
      "postgresql://polyglot:secret@ep-cool-bird-123456-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
    env: {},
  });
  assert.equal(neonDefaultKeepAlive.keepAlive, false);

  const pglite = await openDatabase({ name: "iqoo-pglite-check" });
  try {
    assert.equal(pglite.mode, "embedded");
    const res = await pglite.query<{ v: number }>("SELECT 1 AS v");
    assert.equal(res.rows[0]?.v, 1);
  } finally {
    await pglite.close();
  }
});

test("4-tier combined server: static/immutable cache headers for edge proxy, private /api routes no-store, and zero idle DB polling", async (t) => {
  const webDir = await mkdtemp(join(tmpdir(), "polyglot-iqoo-4tier-web-"));
  await mkdir(join(webDir, "assets"), { recursive: true });
  await mkdir(join(webDir, "fonts"), { recursive: true });
  await mkdir(join(webDir, "pets", "models"), { recursive: true });
  await mkdir(join(webDir, "pets", "3d"), { recursive: true });
  await mkdir(join(webDir, "strokes", "v2.0.1"), { recursive: true });
  await writeFile(
    join(webDir, "index.html"),
    "<!doctype html><html><head><title>Polyglot 4Tier</title></head><body></body></html>",
    "utf8",
  );
  await writeFile(join(webDir, "sw.js"), "self.addEventListener('fetch', () => {});", "utf8");
  await writeFile(join(webDir, "assets", "app-abc123.js"), "export const v = 1;", "utf8");
  await writeFile(join(webDir, "fonts", "inter.woff2"), Buffer.from([0x77, 0x4f, 0x46, 0x32]));
  await writeFile(
    join(webDir, "pets", "models", "astra_fox_adult_v8_master.glb"),
    Buffer.from([0x67, 0x6c, 0x54, 0x46]),
  );
  await writeFile(
    join(webDir, "pets", "models", "manifest.json"),
    JSON.stringify({ version: 1 }),
    "utf8",
  );
  await writeFile(
    join(webDir, "pets", "3d", "astra_fox-guardian.webp"),
    Buffer.from([0x52, 0x49, 0x46, 0x46]),
  );
  await writeFile(
    join(webDir, "strokes", "v2.0.1", "4e.json"),
    JSON.stringify({ strokes: [] }),
    "utf8",
  );

  const origin = "http://localhost:4100";
  const server = await startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "iqoo-4tier-combined-test-secret-minimum-32-chars-0123456789",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 4,
  });

  const origQuery = PGlite.prototype.query;
  const origExec = PGlite.prototype.exec;
  let idleDbCalls = 0;

  try {
    PGlite.prototype.query = function patchedQuery(this: PGlite, ...args: unknown[]) {
      idleDbCalls += 1;
      return origQuery.apply(this, args as Parameters<PGlite["query"]>);
    } as PGlite["query"];
    PGlite.prototype.exec = function patchedExec(this: PGlite, ...args: unknown[]) {
      idleDbCalls += 1;
      return origExec.apply(this, args as Parameters<PGlite["exec"]>);
    } as PGlite["exec"];

    t.mock.timers.enable();
    try {
      t.mock.timers.tick(1200);
    } finally {
      t.mock.timers.reset();
    }
    assert.equal(idleDbCalls, 0, "Zero unsolicited background DB queries may fire while idle");

    PGlite.prototype.query = origQuery;
    PGlite.prototype.exec = origExec;

    const combinedSrc = await readFile(resolve("scripts/serve-combined.ts"), "utf8");
    assert.equal(/\bsetInterval\s*\(/.test(combinedSrc), false);

    const immutableUrls = [
      "/assets/app-abc123.js",
      "/fonts/inter.woff2",
      "/pets/models/astra_fox_adult_v8_master.glb",
      "/pets/3d/astra_fox-guardian.webp",
      "/strokes/v2.0.1/4e.json",
    ];
    for (const path of immutableUrls) {
      const res = await fetch(`${server.url}${path}`);
      assert.equal(res.status, 200, `Expected 200 for ${path}`);
      assert.equal(
        res.headers.get("cache-control"),
        "public, max-age=31536000, immutable",
        `Expected immutable cache-control for ${path}`,
      );
      assert.equal(
        res.headers.get("cdn-cache-control"),
        "public, max-age=31536000, immutable",
        `Expected immutable cdn-cache-control for ${path}`,
      );
    }

    const petManifestRes = await fetch(`${server.url}/pets/models/manifest.json`);
    assert.equal(petManifestRes.status, 200);
    assert.equal(petManifestRes.headers.get("cache-control"), "no-cache");

    const missingPetRes = await fetch(`${server.url}/pets/models/missing.glb`);
    assert.equal(missingPetRes.status, 404);
    assert.equal(missingPetRes.headers.get("cache-control"), "no-store");

    for (const noCachePath of ["/", "/sw.js"]) {
      const res = await fetch(`${server.url}${noCachePath}`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-cache, must-revalidate");
      assert.equal(res.headers.get("cdn-cache-control"), "no-store");
    }

    const sessionProbeRes = await fetch(`${server.url}/api/v1/auth/session`);
    assert.match(sessionProbeRes.headers.get("cache-control") ?? "", /no-store/i);

    const meAnonRes = await fetch(`${server.url}/api/v1/me`);
    assert.match(meAnonRes.headers.get("cache-control") ?? "", /no-store/i);

    const coursesAnonRes = await fetch(`${server.url}/api/v1/courses`);
    assert.equal(coursesAnonRes.status, 200);
    assert.equal(
      coursesAnonRes.headers.get("cache-control"),
      "public, max-age=60, stale-while-revalidate=300",
    );

    const password = "FourTier!2026#SafePass";
    const registerRes = await fetch(`${server.url}/api/v1/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({
        name: "Edge Tester",
        email: `edge-${randomUUID()}@example.com`,
        password,
        dateOfBirth: "2000-01-15",
        uiLocale: "vi",
      }),
    });
    assert.equal(registerRes.status, 201);
    assert.match(registerRes.headers.get("cache-control") ?? "", /no-store/i);
    const sessionCookie = extractCookiePair(registerRes.headers.getSetCookie(), "polyglot_session");
    assert.ok(sessionCookie.startsWith("polyglot_session="));

    const authedCoursesRes = await fetch(`${server.url}/api/v1/courses`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(authedCoursesRes.status, 200);
    assert.match(authedCoursesRes.headers.get("cache-control") ?? "", /no-store/i);

    const authedPetRes = await fetch(`${server.url}/api/v1/pet`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(authedPetRes.status, 200);
    assert.match(authedPetRes.headers.get("cache-control") ?? "", /no-store/i);

    const authedMeRes = await fetch(`${server.url}/api/v1/me`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(authedMeRes.status, 200);
    assert.match(authedMeRes.headers.get("cache-control") ?? "", /no-store/i);
  } finally {
    PGlite.prototype.query = origQuery;
    PGlite.prototype.exec = origExec;
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});

test("gateway shield: GET/HEAD health probes and immutable static prefixes bypass IP rate limits after WAF checks while /api/v1/* and /auth/* stay limited", async () => {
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

  const healthPaths = ["/health", "/health/live", "/health/ready", "/healthz", "/readyz"];
  const staticPaths = [
    "/assets/app.js",
    "/textures/sky.png",
    "/pets/fox.glb",
    "/strokes/4e.json",
    "/fonts/inter.woff2",
    "/favicons/icon.ico",
  ];
  for (const path of [...healthPaths, ...staticPaths]) {
    app.get(path, async () => ({ ok: true }));
  }
  for (const path of ["/health/live", "/assets/app.js"]) {
    app.post(path, async () => ({ ok: true }));
  }
  for (const path of ["/api/v1/auth/login", "/auth/login", "/api/v1/time"]) {
    app.get(path, async () => ({ ok: true }));
  }

  try {
    const burstIp = "192.0.2.10";
    for (let i = 0; i < 650; i += 1) {
      const liveRes = await app.inject({
        method: "GET",
        url: "/health/live",
        remoteAddress: burstIp,
      });
      assert.equal(liveRes.statusCode, 200, `health burst #${i + 1} returned ${liveRes.statusCode}`);
    }
    for (let i = 0; i < 650; i += 1) {
      const assetRes = await app.inject({
        method: "GET",
        url: "/assets/app.js",
        remoteAddress: burstIp,
      });
      assert.equal(assetRes.statusCode, 200, `asset burst #${i + 1} returned ${assetRes.statusCode}`);
    }
    for (const path of healthPaths) {
      const headRes = await app.inject({ method: "HEAD", url: path, remoteAddress: burstIp });
      assert.equal(headRes.statusCode, 200, `HEAD ${path} returned ${headRes.statusCode}`);
    }
    for (const path of staticPaths) {
      const getRes = await app.inject({ method: "GET", url: path, remoteAddress: burstIp });
      assert.equal(getRes.statusCode, 200, `GET ${path} returned ${getRes.statusCode}`);
    }

    const baseUrl = await app.listen({ port: 0, host: "127.0.0.1" });
    const urlObj = new URL(baseUrl);
    for (const rawPath of [
      "/assets/../api/v1/auth/login",
      "/assets/%2e%2e/secret",
      "/health/live?mode=%3Cscript%3Ealert(1)%3C/script%3E",
      "/assets/app.js?sort=1%20UNION%20SELECT%20password%20FROM%20users",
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
        req.on("error", rejectStatus);
        req.end();
      });
      assert.equal(status, 400, `Expected WAF/path 400 for ${rawPath}, got ${status}`);
    }

    let apiAuthHit429 = false;
    for (let i = 0; i < 25; i += 1) {
      const res = await app.inject({
        method: "GET",
        url: "/api/v1/auth/login",
        remoteAddress: "192.0.2.12",
      });
      if (res.statusCode === 429) {
        apiAuthHit429 = true;
        assert.equal(res.json().error.code, "RATE_LIMITED");
        break;
      }
    }
    assert.equal(apiAuthHit429, true, "Expected /api/v1/auth/login to enforce 429");

    let bareAuthHit429 = false;
    for (let i = 0; i < 610; i += 1) {
      const res = await app.inject({
        method: "GET",
        url: "/auth/login",
        remoteAddress: "192.0.2.13",
      });
      if (res.statusCode === 429) {
        bareAuthHit429 = true;
        assert.equal(res.json().error.code, "RATE_LIMITED");
        break;
      }
    }
    assert.equal(bareAuthHit429, true, "Expected /auth/login to enforce 429");

    const apiTimeAfterExhaust = await app.inject({
      method: "GET",
      url: "/api/v1/time",
      remoteAddress: "192.0.2.13",
    });
    assert.equal(apiTimeAfterExhaust.statusCode, 429);

    for (const exemptPath of ["/health/live", "/assets/app.js"]) {
      const res = await app.inject({
        method: "GET",
        url: exemptPath,
        remoteAddress: "192.0.2.13",
      });
      assert.equal(res.statusCode, 200, `${exemptPath} must remain 200 after ordinary bucket exhaustion`);
    }

    let postAssetHit429 = false;
    for (let i = 0; i < 610; i += 1) {
      const res = await app.inject({
        method: "POST",
        url: "/assets/app.js",
        remoteAddress: "192.0.2.14",
      });
      if (res.statusCode === 429) {
        postAssetHit429 = true;
        break;
      }
    }
    assert.equal(postAssetHit429, true, "POST /assets/app.js must not bypass IP rate limit");
  } finally {
    await app.close();
  }
});

test("runtime-safety: installBackpressureGuard honors env thresholds and exempts all 5 health paths without createService", async () => {
  const healthPaths = ["/health", "/health/live", "/health/ready", "/healthz", "/readyz"];
  const mountBare = (opts: Parameters<typeof installBackpressureGuard>[1]) => {
    const app = Fastify({ logger: false });
    app.setErrorHandler((err, _req, reply) => {
      if (err instanceof AppError) {
        return reply.status(err.status).send({
          error: { code: err.code, message: err.message, ...err.details },
        });
      }
      throw err;
    });
    installBackpressureGuard(app, opts);
    app.get("/v1/work", async () => ({ data: { ok: true } }));
    for (const path of healthPaths) {
      app.get(path, async () => ({ data: { status: "ok" } }));
    }
    return app;
  };

  await withEnv(
    {
      EVENT_LOOP_LAG_SHED_MS: "120",
      EVENT_LOOP_LAG_MONITOR_ENABLED: "true",
      LOAD_SHED_RETRY_AFTER_SEC: "6",
      MAX_HEAP_MB: undefined,
    },
    async () => {
      const app = mountBare({ eventLoopLagFn: () => 250 });
      try {
        const workRes = await app.inject({ method: "GET", url: "/v1/work" });
        assert.equal(workRes.statusCode, 503);
        assert.equal(workRes.headers["retry-after"], "6");
        assert.equal(workRes.json().error.code, "SERVICE_OVERLOADED");
        assert.equal(workRes.json().error.reason, "event_loop_lag");

        for (const path of healthPaths) {
          const res = await app.inject({ method: "GET", url: path });
          assert.equal(res.statusCode, 200, `${path} must bypass direct installBackpressureGuard`);
        }
      } finally {
        await app.close();
      }
    },
  );

  await withEnv(
    {
      EVENT_LOOP_LAG_SHED_MS: undefined,
      EVENT_LOOP_LAG_MONITOR_ENABLED: "false",
      LOAD_SHED_RETRY_AFTER_SEC: "8",
      MAX_HEAP_MB: "1",
    },
    async () => {
      const app = mountBare({ enableLoopMonitor: false });
      try {
        const workRes = await app.inject({ method: "GET", url: "/v1/work" });
        assert.equal(workRes.statusCode, 503);
        assert.equal(workRes.headers["retry-after"], "8");
        assert.equal(workRes.json().error.code, "SERVICE_OVERLOADED");
        assert.equal(workRes.json().error.reason, "heap_pressure");

        for (const path of healthPaths) {
          const res = await app.inject({ method: "GET", url: path });
          assert.equal(res.statusCode, 200, `${path} must bypass direct installBackpressureGuard under heap shed`);
        }
      } finally {
        await app.close();
      }
    },
  );
});
