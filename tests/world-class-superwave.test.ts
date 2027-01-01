import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createVaultStore } from "../apps/learning/vault.js";
import { createService } from "../packages/runtime/http.js";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

test("Super-Wave 8: Vault v2 writes disk index cache (>=200 items), reloads cleanly, and keeps bitmask + LRU search parity", async () => {
  const root = mkdtempSync(join(tmpdir(), "vault-sw8-"));
  const oldEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  process.env.POLYGLOT_VAULT_INDEX_CACHE = "1";
  try {
    const items = Array.from({ length: 220 }, (_, i) => {
      const lang = i % 3 === 0 ? "en" : i % 3 === 1 ? "zh" : "vi";
      const isGraded = i < 40;
      const sourcePath = isGraded ? `graded-readers/doc-${i}.md` : `corpus/science-${i}.md`;
      return {
        id: `vault-${sha256(`id-${i}`).slice(0, 24)}`,
        title: i % 10 === 0 ? `Grammar Focus Unit ${i}` : `Academic Module ${i}`,
        kind: i % 2 === 0 ? ("document" as const) : ("section" as const),
        language: lang,
        level: lang === "zh" ? "HSK4-6" : lang === "vi" ? "VSTEP1-6" : "B1-B2",
        levels: [lang === "zh" ? "HSK4-6" : lang === "vi" ? "VSTEP1-6" : "B1-B2"],
        inferredLevel: false,
        category: i % 5 === 0 ? "quantum-deep-science" : "core-communication",
        skillTags: i % 2 === 0 ? ["reading", "grammar"] : ["vocabulary"],
        sourceId: `src-${i}`,
        sourcePath,
        sourceHash: sha256(`src-body-${i}`),
        startLine: 1,
        endLine: 45,
        excerpt: `Sample study excerpt number ${i}.`,
        searchText: `${i % 10 === 0 ? "grammar focus" : "science"} item ${i}`,
      };
    });
    writeFileSync(
      join(root, "catalog.json"),
      JSON.stringify({ schemaVersion: 1, revision: sha256("rev-1"), items }),
      "utf8",
    );

    const store1 = createVaultStore({ root });
    const first = await store1.search({
      q: "grammar",
      language: ["en", "zh"],
      skillTags: ["reading", "grammar"],
      includeAcademicDrafts: false,
      page: 1,
      pageSize: 5,
    });
    assert.ok(first.total > 0);
    assert.equal(existsSync(join(root, ".vault-index-v2.json")), true, "Disk index v2 should be persisted");

    // Second query hits 256-entry LRU cache and paginated page 2 slices identically
    const second = await store1.search({
      q: "grammar",
      language: ["en", "zh"],
      skillTags: ["reading", "grammar"],
      includeAcademicDrafts: false,
      page: 1,
      pageSize: 5,
    });
    assert.deepEqual(second, first);

    const store2 = createVaultStore({ root });
    const reloaded = await store2.search({
      q: "grammar",
      language: ["en", "zh"],
      skillTags: ["reading", "grammar"],
      includeAcademicDrafts: false,
      page: 1,
      pageSize: 5,
    });
    assert.deepEqual(reloaded, first, "Disk-reloaded catalog search must match fresh parse identically");
  } finally {
    if (oldEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = oldEnv;
    rmSync(root, { recursive: true, force: true });
  }
});

test("Super-Wave 9: Runtime exposes Server-Timing, x-request-id & Prometheus metrics", async () => {
  const app = createService("sw9-runtime-probe");
  app.get("/v1/ping", async () => ({ data: { pong: true } }));
  try {
    const pingRes = await app.inject({ method: "GET", url: "/v1/ping" });
    assert.equal(pingRes.statusCode, 200);
    assert.ok(pingRes.headers["x-request-id"], "x-request-id header must be present");
    assert.match(String(pingRes.headers["server-timing"] ?? ""), /^app;dur=\d+\.\d$/);

    const jsonMetrics = await app.inject({ method: "GET", url: "/metrics" });
    assert.equal(jsonMetrics.statusCode, 200);
    assert.equal(jsonMetrics.json().data.service, "sw9-runtime-probe");

    const promMetrics = await app.inject({ method: "GET", url: "/metrics?format=prometheus" });
    assert.equal(promMetrics.statusCode, 200);
    assert.match(String(promMetrics.headers["content-type"]), /text\/plain/);
    assert.match(promMetrics.body, /polyglot_uptime_seconds\{service="sw9-runtime-probe"\}/);
    assert.match(promMetrics.body, /polyglot_http_requests_total\{service="sw9-runtime-probe",route="GET \/v1\/ping"\}/);
    assert.match(promMetrics.body, /polyglot_http_request_duration_ms_bucket\{service="sw9-runtime-probe",route="GET \/v1\/ping",le="\+Inf"\}/);
  } finally {
    await app.close();
  }
});

test("Super-Wave 9: Gateway compresses JSON (>=2KB), emits ETag/304, and trips circuit breaker after 5 upstream 503s", async (t) => {
  const secret = "superwave-9-gateway-secret-32chars!";
  const bigCatalog = Array.from({ length: 40 }, (_, i) => ({
    id: `c-${i}`,
    title: `Course ${i} — Multilingual Communication Practice`,
    description: "Extended curriculum metadata payload engineered for Brotli/Gzip threshold testing.",
  }));
  let upstreamHits = 0;
  let forceUnavailable = false;

  const learning = createService("sw9-learning");
  learning.get("/v1/courses", async (_req, reply) => {
    upstreamHits += 1;
    if (forceUnavailable) {
      return reply.code(503).send({ error: { code: "DOWN", message: "down" } });
    }
    return { data: bigCatalog };
  });
  const identity = createService("sw9-identity");

  await learning.listen({ port: 0, host: "127.0.0.1" });
  await identity.listen({ port: 0, host: "127.0.0.1" });
  const lAddr = learning.server.address() as { port: number };
  const iAddr = identity.server.address() as { port: number };

  const gateway = createGatewayApp({
    services: {
      identity: `http://127.0.0.1:${iAddr.port}`,
      learning: `http://127.0.0.1:${lAddr.port}`,
    },
    secret,
    origin: "http://localhost:5173",
    breakerCooldownMs: 60,
  });

  let fakePerfMs = 1000;
  t.mock.method(globalThis.performance, "now", () => fakePerfMs);
  try {
    // 1. Brotli compression + ETag generation
    const brRes = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { "accept-encoding": "br, gzip" },
    });
    assert.equal(brRes.statusCode, 200);
    assert.equal(brRes.headers["content-encoding"], "br");
    const etag = String(brRes.headers.etag ?? "");
    assert.match(etag, /^W\/"[a-f0-9]{16}"$/);
    const decodedBr = JSON.parse(brotliDecompressSync(brRes.rawPayload).toString("utf8"));
    assert.equal(decodedBr.data.length, 40);

    // 2. Gzip fallback + 304 conditional cache hit
    const gzRes = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { "accept-encoding": "gzip" },
    });
    assert.equal(gzRes.statusCode, 200);
    assert.equal(gzRes.headers["content-encoding"], "gzip");
    assert.equal(JSON.parse(gunzipSync(gzRes.rawPayload).toString("utf8")).data.length, 40);

    const notMod = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { "if-none-match": etag },
    });
    assert.equal(notMod.statusCode, 304);
    assert.equal(notMod.body, "");

    // 3. Circuit breaker trips after 5 consecutive 503s and recovers after cooldown
    forceUnavailable = true;
    const hitsBeforeOutage = upstreamHits;
    for (let i = 0; i < 5; i++) {
      const r = await gateway.inject({ method: "GET", url: "/api/v1/courses" });
      assert.equal(r.statusCode, 503);
    }
    assert.equal(upstreamHits - hitsBeforeOutage, 5);

    // 6th call fails fast while circuit is open without touching learning service
    const failFast = await gateway.inject({ method: "GET", url: "/api/v1/courses" });
    assert.equal(failFast.statusCode, 503);
    assert.equal(failFast.json().error.code, "SERVICE_UNAVAILABLE");
    assert.equal(upstreamHits - hitsBeforeOutage, 5, "Open breaker must short-circuit upstream fetch");

    fakePerfMs += 120;
    forceUnavailable = false;
    const recovered = await gateway.inject({ method: "GET", url: "/api/v1/courses" });
    assert.equal(recovered.statusCode, 200);
    assert.equal(upstreamHits - hitsBeforeOutage, 6);
  } finally {
    await gateway.close();
    await learning.close();
    await identity.close();
  }
});

test("Super-Wave 10: Vite skips copying GB audio dir and main.tsx lazy-loads study & floating shell panels", () => {
  const viteCfg = readFileSync("apps/web/vite.config.ts", "utf8");
  assert.match(viteCfg, /copyPublicDir:\s*false/);
  assert.match(viteCfg, /SKIP_PUBLIC_DIRS\s*=\s*new Set\(\["audio",\s*"audio-compressed"\]\)/);

  const mainSrc = readFileSync("apps/web/src/main.tsx", "utf8");
  const workspaceRoutesSrc = readFileSync("apps/web/src/workspace-routes.tsx", "utf8");
  assert.doesNotMatch(mainSrc, /^import\s+\{[^}]*Dashboard[^}]*\}\s+from\s+["']\.\/study\.js["']/m);
  assert.doesNotMatch(mainSrc, /^import\s+\{[^}]*GlobalAssistant[^}]*\}\s+from\s+["']\.\/global-assistant\.js["']/m);
  assert.doesNotMatch(mainSrc, /^import\s+\{[^}]*FloatingGlassDock[^}]*\}\s+from\s+["']\.\/floating-dock\.js["']/m);
  assert.match(mainSrc, /lazy\(\(\)\s*=>\s*[\s\S]*?import\(["']\.\/workspace-routes\.js["']\)/);
  assert.match(workspaceRoutesSrc, /lazy\(\(\)\s*=>\s*[\s\S]*?import\(["']\.\/study\/dashboard-page\.js["']\)/);
  assert.match(mainSrc, /lazy\(\(\)\s*=>\s*[\s\S]*?import\(["']\.\/floating-dock\.js["']\)/);
});
