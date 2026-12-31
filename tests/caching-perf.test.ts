import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";
import {
  createAppCache,
  createCacheStoreFromEnv,
  registerExternalCacheStore,
  type CacheStoreAdapter,
} from "../packages/runtime/cache.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { resolveCdnAssetUrl } from "../apps/web/src/audio-data.js";
import { runLatencyBench } from "../scripts/bench-latency.mjs";

test("Phase 6 Cache: LRU eviction, monotonic TTL expiry, stampede coalescing, tag invalidation & external adapter", async () => {
  let fakeNow = 1000;
  const cache = createAppCache({
    name: "unit-cache",
    maxEntries: 2,
    defaultTtlMs: 500,
    now: () => fakeNow,
  });

  await cache.set("k1", "v1", { tags: ["t-a"] });
  await cache.set("k2", "v2", { tags: ["t-a", "t-b"] });
  // Touch k1 so k2 is LRU
  assert.equal(await cache.get("k1"), "v1");
  await cache.set("k3", "v3", { tags: ["t-c"] });
  assert.equal(await cache.get("k2"), undefined, "LRU item k2 should be evicted");
  assert.equal(await cache.get("k1"), "v1");

  // Monotonic TTL expiration
  fakeNow += 600;
  assert.equal(await cache.get("k1"), undefined, "Expired entry should return undefined");

  // Single-flight stampede coalescing: 10 concurrent callers invoke loader once
  let loaderCalls = 0;
  let releaseLoader!: () => void;
  const loaderGate = new Promise<void>((r) => {
    releaseLoader = r;
  });
  const pending = Array.from({ length: 10 }, () =>
    cache.getOrSet(
      "hot-catalog",
      async () => {
        loaderCalls += 1;
        await loaderGate;
        return { version: loaderCalls };
      },
      { tags: ["catalog"] },
    ),
  );
  releaseLoader();
  const results = await Promise.all(pending);
  assert.equal(loaderCalls, 1);
  assert.ok(results.every((r) => r.version === 1));
  assert.ok(cache.stats().coalesced >= 9);

  // Failed loader does not poison future retries
  let attempt = 0;
  await assert.rejects(
    cache.getOrSet("flaky", async () => {
      attempt += 1;
      throw new Error("transient boom");
    }),
    /transient boom/,
  );
  const recovered = await cache.getOrSet("flaky", async () => {
    attempt += 1;
    return "ok";
  });
  assert.equal(attempt, 2);
  assert.equal(recovered, "ok");

  // Tag & prefix invalidation
  await cache.set("course:en1", { id: "en1" }, { tags: ["courses", "course:en1"] });
  await cache.set("course:zh1", { id: "zh1" }, { tags: ["courses", "course:zh1"] });
  await cache.invalidateTag("course:en1");
  assert.equal(await cache.get("course:en1"), undefined);
  assert.deepEqual(await cache.get("course:zh1"), { id: "zh1" });
  await cache.invalidatePrefix("course:");
  assert.equal(await cache.get("course:zh1"), undefined);

  // Pluggable external cache store adapter
  const backing = new Map<string, unknown>();
  const externalAdapter: CacheStoreAdapter = {
    get: <T>(k: string) => backing.get(k) as T | undefined,
    set: (k, v) => {
      backing.set(k, v);
    },
    delete: (k) => backing.delete(k),
    deleteByTag: () => 0,
    clear: () => backing.clear(),
  };
  registerExternalCacheStore(() => externalAdapter);
  try {
    const extCache = createAppCache({
      store: createCacheStoreFromEnv({ env: { CACHE_BACKEND: "external" } }),
    });
    await extCache.set("ext-key", 42);
    assert.equal(backing.get("ext-key"), 42);
    assert.equal(await extCache.get("ext-key"), 42);
  } finally {
    registerExternalCacheStore(null);
  }
});

test("Phase 6 Learning Catalog Read-Through Cache & Admin Mutation Invalidation", async () => {
  const secret = "phase6-cache-test-secret-minimum-32-chars!!";
  const db = await openDatabase({ name: "phase6-learning-cache" });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });

  // Count SQL queries hitting curriculum_heads for public catalog reads
  let catalogSqlHits = 0;
  const origQuery = db.query.bind(db);
  db.query = (async <T>(sql: string, parameters?: unknown[]) => {
    if (sql.includes("FROM curriculum_heads")) {
      catalogSqlHits += 1;
    }
    return origQuery<T>(sql, parameters);
  }) as typeof db.query;

  try {
    const initial = await app.inject({ method: "GET", url: "/v1/courses" });
    assert.equal(initial.statusCode, 200);
    assert.equal(catalogSqlHits, 1, "First unauthenticated /v1/courses hits DB once");

    const cached = await app.inject({ method: "GET", url: "/v1/courses" });
    assert.equal(cached.statusCode, 200);
    assert.equal(catalogSqlHits, 1, "Second unauthenticated /v1/courses must be served from cache");
    assert.deepEqual(cached.json().data, initial.json().data);

    // Editor creates a new language & new course -> deterministic cache invalidation forces fresh read
    const editorAuth = `Bearer ${signAssertion(
      { userId: "00000000-0000-4000-8000-000000000601", role: "editor", sessionId: "s6" },
      secret,
    )}`;
    const langsBefore = await app.inject({
      method: "GET",
      url: "/v1/admin/languages",
      headers: { authorization: editorAuth },
    });
    assert.equal(langsBefore.statusCode, 200);
    const addLangRes = await app.inject({
      method: "POST",
      url: "/v1/admin/languages",
      headers: { authorization: editorAuth, "content-type": "application/json" },
      payload: { code: "fr", name: "French" },
    });
    assert.equal(addLangRes.statusCode, 201);
    const langsAfter = await app.inject({
      method: "GET",
      url: "/v1/admin/languages",
      headers: { authorization: editorAuth },
    });
    assert.equal(langsAfter.statusCode, 200);
    assert.ok(
      (langsAfter.json().data as Array<{ code: string }>).some((l) => l.code === "fr"),
      "Admin language creation must invalidate cached /v1/admin/languages immediately",
    );

    const createRes = await app.inject({
      method: "POST",
      url: "/v1/admin/courses",
      headers: { authorization: editorAuth, "content-type": "application/json" },
      payload: {
        id: "phase6-custom-course",
        language: "en",
        level: "A1",
        lessonCount: 1,
        script: "latin",
        title: { vi: "Khoa Phase 6", en: "Phase 6 Course", zh: "Phase 6" },
        description: {
          vi: "Mo ta khoa hoc Phase 6.",
          en: "Phase 6 course description.",
          zh: "Phase 6 course description.",
        },
      },
    });
    assert.equal(createRes.statusCode, 201);

    const afterCreate = await app.inject({ method: "GET", url: "/v1/courses" });
    assert.equal(afterCreate.statusCode, 200);
    assert.equal(
      catalogSqlHits,
      2,
      "Admin course creation must invalidate cached /v1/courses so next read refreshes from DB",
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("Phase 6 Gateway Edge Headers (ETag/304, Public vs Private no-store), Server-Timing & P50/P95/P99 Histogram", async () => {
  const secret = "phase6-edge-secret-minimum-32-characters!!";
  const learnDb = await openDatabase({ name: "phase6-edge-learning" });
  const learnApp = await createLearningApp({
    db: learnDb,
    secret,
    authorize: async (principal) => principal,
  });
  const idDb = await openDatabase({ name: "phase6-edge-identity" });
  const fakeUpstreamPort = await learnApp.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: fakeUpstreamPort, learning: fakeUpstreamPort },
    secret,
    origin: "http://localhost:5173",
    internalMetricsAuth: false,
  });

  try {
    // Public catalog GET -> Cache-Control public, CDN-Cache-Control, Vary, strong ETag, 304 replay
    const first = await gateway.inject({ method: "GET", url: "/api/v1/courses" });
    assert.equal(first.statusCode, 200);
    assert.match(String(first.headers["cache-control"]), /public, max-age=60/);
    assert.match(String(first.headers["cdn-cache-control"]), /public, max-age=300/);
    assert.match(String(first.headers.vary), /Accept-Language/i);
    assert.ok(first.headers.etag, "ETag header required on cacheable GET");
    assert.match(String(first.headers["server-timing"]), /app;dur=/);

    const notMod = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { "if-none-match": String(first.headers.etag) },
    });
    assert.equal(notMod.statusCode, 304);

    // Bearer-authenticated request on /api/v1/courses -> strictly private, no-store
    const authHeader = `Bearer ${signAssertion(
      { userId: "00000000-0000-4000-8000-000000000602", role: "learner", sessionId: "s6b" },
      secret,
    )}`;
    const authed = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { authorization: authHeader },
    });
    assert.equal(authed.statusCode, 200);
    assert.equal(authed.headers["cache-control"], "private, no-store");

    // Metrics endpoint includes P50/P95/P99 & DB query timing breakdown
    const learnMetrics = await learnApp.inject({
      method: "GET",
      url: "/metrics",
      headers: { "x-internal-key": secret },
    });
    assert.equal(learnMetrics.statusCode, 200);
    const routes = learnMetrics.json().data.routes as Array<Record<string, unknown>>;
    const coursesRow = routes.find((r) => String(r.route).includes("/v1/courses"));
    assert.ok(coursesRow, "Expected /v1/courses row in /metrics");
    assert.equal(typeof coursesRow.p50Ms, "number");
    assert.equal(typeof coursesRow.p95Ms, "number");
    assert.equal(typeof coursesRow.p99Ms, "number");
    assert.equal(typeof coursesRow.avgDbMs, "number");
  } finally {
    await gateway.close();
    await learnApp.close();
    await idDb.close();
    await learnDb.close();
  }
});

test("Phase 6 CDN Asset Resolver & Non-Hanging Latency Benchmark Script", async () => {
  assert.equal(resolveCdnAssetUrl("/audio/en/a.ogg", ""), "/audio/en/a.ogg");
  assert.equal(
    resolveCdnAssetUrl("/audio/en/a.ogg", "https://cdn.polyglot.example/edge/"),
    "https://cdn.polyglot.example/edge/audio/en/a.ogg",
  );
  assert.equal(
    resolveCdnAssetUrl("/audio/en/a.ogg", "javascript:alert(1)"),
    "/audio/en/a.ogg",
  );
  assert.equal(
    resolveCdnAssetUrl("/audio/en/a.ogg", "http://insecure.example.com"),
    "/audio/en/a.ogg",
  );

  const bench = await runLatencyBench({
    iterations: 60,
    createService,
    createAppCache,
  });
  assert.equal(bench.ok, true);
  assert.equal(bench.iterations, 60);
  assert.equal(bench.loaderCalls, 1, "Read-through cache should invoke loader once under burst");
  assert.ok(bench.p99Ms >= bench.p50Ms);
  assert.ok(bench.throughputRps > 0);
  assert.equal(bench.metricsVerified, true);
});
