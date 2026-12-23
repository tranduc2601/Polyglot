import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import Fastify from "fastify";
import { createGatewayApp } from "../apps/gateway/app.js";
import { gatewayGroup } from "../apps/gateway/shield.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { isSafeToRetryMethod, withRetry } from "../packages/runtime/resilience.js";
import {
  assertSafeInternalServiceUrl,
  readSecretEnv,
  readSecretRotationSet,
} from "../packages/runtime/secrets.js";
import { signAssertion, verifyAssertion } from "../packages/runtime/security.js";

test("Pillar 1 Security: CORS allowlist/preflight, conditional HSTS, *_FILE secrets, dual-key rotation, and auth/forms throttling", async () => {
  const dir = await mkdtemp(join(tmpdir(), "polyglot-p1-"));
  const secretFile = join(dir, "internal.secret");
  const prevSecret = "old-rotation-secret-min-32-chars-0001";
  const nextSecret = "new-rotation-secret-min-32-chars-0002";
  await writeFile(secretFile, `${nextSecret}\n`, "utf8");

  const prevEnvFile = process.env.TEST_ROTATE_SECRET_FILE;
  const prevEnvPrev = process.env.TEST_ROTATE_SECRET_PREVIOUS;
  const prevEnvNode = process.env.NODE_ENV;
  const prevEnvWeak = process.env.TEST_WEAK_SECRET;
  try {
    process.env.TEST_ROTATE_SECRET_FILE = secretFile;
    process.env.TEST_ROTATE_SECRET_PREVIOUS = prevSecret;
    assert.equal(readSecretEnv("TEST_ROTATE_SECRET", { minLength: 32, required: true }), nextSecret);
    const keySet = readSecretRotationSet("TEST_ROTATE_SECRET", "TEST_ROTATE_SECRET_PREVIOUS", 32);
    assert.deepEqual(keySet, [nextSecret, prevSecret]);

    const principal = { userId: randomUUID(), role: "learner" as const, sessionId: randomUUID() };
    const oldToken = signAssertion(principal, prevSecret);
    assert.equal(verifyAssertion(oldToken, nextSecret), null);
    assert.equal(verifyAssertion(oldToken, keySet)?.userId, principal.userId);

    process.env.NODE_ENV = "production";
    process.env.TEST_WEAK_SECRET = "changeme";
    assert.throws(() => readSecretEnv("TEST_WEAK_SECRET", { required: true }), /placeholder/i);
    assert.throws(() => assertSafeInternalServiceUrl("http://user:pass@127.0.0.1:4101"), /credentials/i);
  } finally {
    if (prevEnvFile === undefined) delete process.env.TEST_ROTATE_SECRET_FILE;
    else process.env.TEST_ROTATE_SECRET_FILE = prevEnvFile;
    if (prevEnvPrev === undefined) delete process.env.TEST_ROTATE_SECRET_PREVIOUS;
    else process.env.TEST_ROTATE_SECRET_PREVIOUS = prevEnvPrev;
    if (prevEnvNode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnvNode;
    if (prevEnvWeak === undefined) delete process.env.TEST_WEAK_SECRET;
    else process.env.TEST_WEAK_SECRET = prevEnvWeak;
    await rm(dir, { recursive: true, force: true });
  }

  assert.equal(gatewayGroup("/api/v1/me/password"), "auth");
  assert.equal(gatewayGroup("/api/v1/feedback"), "forms");
  assert.equal(gatewayGroup("/api/v1/reports"), "forms");
  assert.equal(gatewayGroup("/api/v1/content-quality/report"), "forms");

  const identity = createService("p1-id");
  const gw = createGatewayApp({
    services: { identity: await identity.listen({ port: 0, host: "127.0.0.1" }) },
    secret: "pillar1-gateway-secret-32-chars-minimum",
    origin: "https://app.polyglot.example",
    secureCookies: true,
  });
  try {
    const allowedPreflight = await gw.inject({
      method: "OPTIONS",
      url: "/api/v1/courses",
      headers: { origin: "https://app.polyglot.example" },
    });
    assert.equal(allowedPreflight.statusCode, 204);
    assert.equal(allowedPreflight.headers["access-control-allow-origin"], "https://app.polyglot.example");
    assert.equal(allowedPreflight.headers["access-control-allow-credentials"], "true");
    assert.notEqual(allowedPreflight.headers["access-control-allow-origin"], "*");
    assert.match(String(allowedPreflight.headers["strict-transport-security"] ?? ""), /max-age=31536000/);

    const blockedPreflight = await gw.inject({
      method: "OPTIONS",
      url: "/api/v1/courses",
      headers: { origin: "https://evil.example" },
    });
    assert.equal(blockedPreflight.statusCode, 403);
    assert.equal(blockedPreflight.json().error.code, "INVALID_ORIGIN");

    const missingOriginMutation = await gw.inject({
      method: "POST",
      url: "/api/v1/streak/freeze",
      payload: { action: "claim" },
    });
    assert.equal(missingOriginMutation.statusCode, 403);
    assert.equal(missingOriginMutation.json().error.code, "INVALID_ORIGIN");
  } finally {
    await gw.close();
    await identity.close();
  }

  // Localhost HTTP dev mode keeps 127.0.0.1 & localhost allowed without forcing HSTS
  const devId = createService("p1-dev-id");
  const devGw = createGatewayApp({
    services: { identity: await devId.listen({ port: 0, host: "127.0.0.1" }) },
    secret: "pillar1-dev-gateway-secret-32-chars",
    origin: "http://localhost:5173",
    secureCookies: false,
  });
  try {
    const devPreflight = await devGw.inject({
      method: "OPTIONS",
      url: "/api/v1/courses",
      headers: { origin: "http://127.0.0.1:5173" },
    });
    assert.equal(devPreflight.statusCode, 204);
    assert.equal(devPreflight.headers["access-control-allow-origin"], "http://127.0.0.1:5173");
    assert.equal(devPreflight.headers["strict-transport-security"], undefined);
  } finally {
    await devGw.close();
    await devId.close();
  }

  const db = await openDatabase({ name: "p1-pwd-lockout" });
  const idSecret = "pillar1-identity-secret-32-chars-minimum";
  const idApp = await createIdentityApp({ db, secret: idSecret });
  try {
    const signup = await idApp.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Lockout Tester",
        email: "p1-lockout@example.invalid",
        password: "initial-strong-password-123",
        dateOfBirth: "1999-05-05",
      },
    });
    assert.equal(signup.statusCode, 201);
    const token = signup.json().data.sessionToken as string;
    const session = await idApp.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": idSecret, "x-service-name": "gateway" },
      payload: { token },
    });
    const authHeader = `Bearer ${signAssertion(session.json().data.principal, idSecret)}`;

    for (let i = 0; i < 10; i++) {
      const bad = await idApp.inject({
        method: "POST",
        url: "/v1/me/password",
        headers: { authorization: authHeader },
        payload: { currentPassword: "wrong-password", newPassword: "next-strong-password-456" },
      });
      assert.equal(bad.statusCode, 401);
    }
    const locked = await idApp.inject({
      method: "POST",
      url: "/v1/me/password",
      headers: { authorization: authHeader },
      payload: { currentPassword: "wrong-password", newPassword: "next-strong-password-456" },
    });
    assert.equal(locked.statusCode, 429);
    assert.equal(locked.json().error.code, "RATE_LIMITED");
    assert.ok(Number(locked.headers["retry-after"]) >= 1);
  } finally {
    await idApp.close();
    await db.close();
  }
});

test("Pillar 2 DB & Ops: slow-query warning, index/pruner scripts, migrate dry-run, and scheduled-backup dry-run", async () => {
  const { CONCURRENT_INDEX_GROUPS } = await import("../scripts/apply-indexes-concurrently.mjs");
  const { RETENTION_POLICIES } = await import("../scripts/prune-expired-records.mjs");
  const { runMigrationsCli } = await import("../scripts/migrate.mjs");
  const { runScheduledBackup } = await import("../scripts/scheduled-backup.mjs");

  const learningIdx = CONCURRENT_INDEX_GROUPS.learning.join("\n");
  assert.ok(learningIdx.includes("learning_srs_cards_user_course_due_idx"));
  assert.ok(learningIdx.includes("learning_streak_freezes_updated_idx"));
  assert.ok(learningIdx.includes("api_idempotency_keys_expires_idx"));
  assert.ok(
    RETENTION_POLICIES.learning.some((p: { name: string }) => p.name === "expired_idempotency_keys"),
  );

  const migReport = await runMigrationsCli(["--dry-run", "--service=learning"]);
  assert.equal(migReport.ok, true);
  assert.equal(migReport.dryRun, true);

  const backupReport = await runScheduledBackup(["--dry-run", "--keep-days=14"]);
  assert.equal(backupReport.ok, true);
  assert.equal(backupReport.dryRun, true);
  assert.equal(backupReport.targets?.length, 4);

  const prevSlow = process.env.DB_SLOW_QUERY_MS;
  const origWrite = process.stderr.write.bind(process.stderr);
  const captured: string[] = [];
  process.env.DB_SLOW_QUERY_MS = "10";
  const db = await openDatabase({ name: "p2-slow-log" });
  try {
    process.stderr.write = ((chunk: string | Uint8Array) => {
      captured.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8"));
      return true;
    }) as typeof process.stderr.write;
    await db.query("SELECT $1::text AS secret_param", ["super-secret-param-value-xyz"]);
    for (const line of captured) {
      assert.ok(!line.includes("super-secret-param-value-xyz"), "Slow query log must never emit SQL params");
    }
  } finally {
    process.stderr.write = origWrite;
    if (prevSlow === undefined) delete process.env.DB_SLOW_QUERY_MS;
    else process.env.DB_SLOW_QUERY_MS = prevSlow;
    await db.close();
  }
});

test("Pillar 3 Performance & Caching: unauthenticated courses HTTP/CDN cache + 304 ETag while cookie traffic stays private no-store", async () => {
  let upstreamCourseCalls = 0;
  const identity = Fastify();
  const learning = Fastify();
  const principal = { userId: randomUUID(), role: "learner" as const, sessionId: randomUUID() };
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user: { id: principal.userId } },
  }));
  learning.get("/v1/courses", async () => {
    upstreamCourseCalls += 1;
    return { data: [{ id: "en-a1", title: "Static Catalog" }] };
  });
  const idUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learnUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: idUrl, learning: learnUrl },
    secret: "pillar3-cache-secret-32-chars-minimum",
    origin: "http://localhost:5173",
  });
  try {
    const anon1 = await gw.inject({ url: "/api/v1/courses" });
    assert.equal(anon1.statusCode, 200);
    assert.match(String(anon1.headers["cache-control"]), /public, max-age=60, stale-while-revalidate=300/);
    assert.match(String(anon1.headers["cdn-cache-control"]), /public, max-age=300/);
    const etag = String(anon1.headers.etag ?? "");
    assert.match(etag, /^W\/"[a-f0-9]{16}"$/);

    const anon304 = await gw.inject({
      url: "/api/v1/courses",
      headers: { "if-none-match": etag },
    });
    assert.equal(anon304.statusCode, 304);

    const authed = await gw.inject({
      url: "/api/v1/courses",
      headers: { cookie: "polyglot_session=valid-session" },
    });
    assert.equal(authed.statusCode, 200);
    assert.match(String(authed.headers["cache-control"]), /private, no-store/);
  } finally {
    await gw.close();
    await learning.close();
    await identity.close();
  }

  const nginxConf = await readFile(resolve("infra/nginx.conf"), "utf8");
  assert.ok(nginxConf.includes("location = /healthz"));
  assert.ok(nginxConf.includes("location = /index.html"));
  assert.ok(nginxConf.includes('add_header CDN-Cache-Control "no-store" always;'));
  assert.ok(nginxConf.includes('add_header CDN-Cache-Control "public, max-age=31536000, immutable" always;'));
});

test("Pillar 4 Stability: bounded safe retries, persisted Idempotency-Key replay/409, and 503 NOT_READY probes", async () => {
  assert.equal(isSafeToRetryMethod("GET", false), true);
  assert.equal(isSafeToRetryMethod("POST", false), false);
  assert.equal(isSafeToRetryMethod("POST", true), true);

  let retryTries = 0;
  const retriedValue = await withRetry(
    async () => {
      retryTries += 1;
      if (retryTries === 1) return { status: 503 };
      return { status: 200 };
    },
    { maxRetries: 1, baseDelayMs: 5, maxDelayMs: 10, shouldRetry: (r) => r?.status === 503 },
  );
  assert.equal(retriedValue.status, 200);
  assert.equal(retryTries, 2);

  // Health probe 503 NOT_READY + Gateway bounded retry
  let degradedFlag = false;
  let gatewayUpstreamHits = 0;
  let postWithoutKeyHits = 0;
  const mockSvc = createService("p4-probe-svc", undefined, 262144, {
    readinessCheck: async () => {
      if (degradedFlag) throw new Error("db ping failed");
    },
  });
  mockSvc.get("/v1/courses", async (req, reply) => {
    gatewayUpstreamHits += 1;
    if (gatewayUpstreamHits === 1) {
      req.raw.socket.destroy();
      return reply;
    }
    return { data: [] };
  });
  mockSvc.post("/v1/streak/freeze", async (req, reply) => {
    postWithoutKeyHits += 1;
    if (postWithoutKeyHits === 1) {
      req.raw.socket.destroy();
      return reply;
    }
    return reply.status(503).send({ error: { code: "BUSY", message: "down" } });
  });
  const identityMock = Fastify();
  const p = { userId: randomUUID(), role: "learner" as const, sessionId: randomUUID() };
  identityMock.post("/v1/auth/session", async () => ({ data: { principal: p, user: { id: p.userId } } }));
  identityMock.get("/health/ready", async () => ({ data: { status: "ready" } }));

  const ready200 = await mockSvc.inject("/readyz");
  assert.equal(ready200.statusCode, 200);
  assert.equal(ready200.json().data.status, "ready");
  assert.equal(typeof ready200.json().data.latencyMs, "number");

  degradedFlag = true;
  const ready503 = await mockSvc.inject("/health/ready");
  assert.equal(ready503.statusCode, 503);
  assert.equal(ready503.json().error.code, "NOT_READY");
  assert.equal(ready503.json().data.status, "degraded");
  degradedFlag = false;

  const svcUrl = await mockSvc.listen({ port: 0, host: "127.0.0.1" });
  const idMockUrl = await identityMock.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: idMockUrl, learning: svcUrl },
    secret: "pillar4-retry-secret-32-chars-minimum",
    origin: "http://localhost:5173",
  });
  try {
    const recoveredGet = await gw.inject({ url: "/api/v1/courses" });
    assert.equal(recoveredGet.statusCode, 200);
    assert.equal(gatewayUpstreamHits, 2);

    const unsafePost = await gw.inject({
      method: "POST",
      url: "/api/v1/streak/freeze",
      headers: { origin: "http://localhost:5173", cookie: "polyglot_session=s1" },
      payload: { action: "claim" },
    });
    assert.equal(unsafePost.statusCode, 503);
    assert.equal(postWithoutKeyHits, 1, "Unsafe POST without Idempotency-Key must NEVER retry");

    const statusRes = await gw.inject("/api/v1/status");
    assert.equal(statusRes.statusCode, 200);
    assert.equal(statusRes.json().data.healthy, true);
    assert.equal(typeof statusRes.json().data.latenciesMs.learning, "number");
  } finally {
    await gw.close();
    await identityMock.close();
    await mockSvc.close();
  }

  // Learning Idempotency-Key replay & 409 conflict
  const db = await openDatabase({ name: "p4-idemp-learning" });
  const learnSecret = "pillar4-learning-secret-32-chars-min";
  const userId = randomUUID();
  const learnApp = await createLegacyLearningApp({
    db,
    secret: learnSecret,
    authorize: async (pr) => pr,
  });
  const authHeaders = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, learnSecret)}`,
  };
  try {
    const k1 = "claim-freeze-001";
    const first = await learnApp.inject({
      method: "POST",
      url: "/v1/streak/freeze",
      headers: { ...authHeaders, "idempotency-key": k1 },
      payload: { action: "claim" },
    });
    assert.equal(first.statusCode, 200);
    assert.equal(first.json().data.availableCount, 2);

    const replay = await learnApp.inject({
      method: "POST",
      url: "/v1/streak/freeze",
      headers: { ...authHeaders, "idempotency-key": k1 },
      payload: { action: "claim" },
    });
    assert.equal(replay.statusCode, 200);
    assert.equal(replay.headers["x-idempotent-replay"], "true");
    assert.equal(replay.json().data.availableCount, 2, "Replay must not double-increment");

    const conflict = await learnApp.inject({
      method: "POST",
      url: "/v1/streak/freeze",
      headers: { ...authHeaders, "idempotency-key": k1 },
      payload: { action: "use" },
    });
    assert.equal(conflict.statusCode, 409);
    assert.equal(conflict.json().error.code, "IDEMPOTENCY_CONFLICT");

    // Critical write #2: Attempt / exam submission Idempotency-Key replay & conflict
    const enroll = await learnApp.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: authHeaders,
      payload: { courseId: "en-a1", goals: [] },
    });
    assert.equal(enroll.statusCode, 201);
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [userId]);
    const issued = await learnApp.inject({
      method: "POST",
      url: "/v1/attempts",
      headers: authHeaders,
      payload: { lessonId: "en-a1-01", mode: "exam" },
    });
    assert.equal(issued.statusCode, 201);
    const attemptId = issued.json().data.id as string;
    const questions = issued.json().data.questions as Array<{ id: string; options?: string[] }>;
    const answers = Object.fromEntries(questions.map((q) => [q.id, q.options?.[0] ?? "ok"]));
    const altAnswers = Object.fromEntries(questions.map((q) => [q.id, q.options?.[1] ?? "alt"]));

    const submitKey = `attempt-submit-${randomUUID()}`;
    const sub1 = await learnApp.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers: { ...authHeaders, "idempotency-key": submitKey },
      payload: { answers },
    });
    assert.equal(sub1.statusCode, 200);
    const subReplay = await learnApp.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers: { ...authHeaders, "idempotency-key": submitKey },
      payload: { answers },
    });
    assert.equal(subReplay.statusCode, 200);
    assert.equal(subReplay.headers["x-idempotent-replay"], "true");
    assert.deepEqual(subReplay.json().data, sub1.json().data);

    const subConflict = await learnApp.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers: { ...authHeaders, "idempotency-key": submitKey },
      payload: { answers: altAnswers },
    });
    assert.equal(subConflict.statusCode, 409);
    assert.equal(subConflict.json().error.code, "IDEMPOTENCY_CONFLICT");

    // Critical write #3: SRS undo Idempotency-Key prevents undoing a second card on retry
    const deck = await learnApp.inject({
      url: "/v1/srs/deck?courseId=en-a1&limit=12",
      headers: authHeaders,
    });
    assert.equal(deck.statusCode, 200);
    const cards = deck.json().data.items as Array<{ itemId: string; courseId: string; lessonId: string }>;
    assert.ok(cards.length >= 2);
    for (const c of cards.slice(0, 2)) {
      const rev1 = await learnApp.inject({
        method: "POST",
        url: "/v1/srs/review",
        headers: authHeaders,
        payload: {
          itemId: c.itemId,
          courseId: c.courseId,
          lessonId: c.lessonId,
          rating: "good",
          requestId: randomUUID(),
        },
      });
      assert.equal(rev1.statusCode, 200);
      await db.query(
        "UPDATE learning_srs_cards SET due_at=now()-interval '1 minute' WHERE user_id=$1 AND item_id=$2",
        [userId, c.itemId],
      );
      const rev2 = await learnApp.inject({
        method: "POST",
        url: "/v1/srs/review",
        headers: authHeaders,
        payload: {
          itemId: c.itemId,
          courseId: c.courseId,
          lessonId: c.lessonId,
          rating: "easy",
          requestId: randomUUID(),
        },
      });
      assert.equal(rev2.statusCode, 200);
    }
    const undoKey = `srs-undo-${randomUUID()}`;
    const undo1 = await learnApp.inject({
      method: "POST",
      url: "/v1/srs/review/undo",
      headers: { ...authHeaders, "idempotency-key": undoKey },
    });
    assert.equal(undo1.statusCode, 200);
    const undoReplay = await learnApp.inject({
      method: "POST",
      url: "/v1/srs/review/undo",
      headers: { ...authHeaders, "idempotency-key": undoKey },
    });
    assert.equal(undoReplay.statusCode, 200);
    assert.equal(undoReplay.headers["x-idempotent-replay"], "true");
    assert.equal(undoReplay.json().data.itemId, undo1.json().data.itemId);
  } finally {
    await learnApp.close();
    await db.close();
  }
});

test("Pillar 5 Observability & Rollback: PII/secret log redaction paths, rollback dry-run, and tag validation", async () => {
  const httpSrc = await readFile(resolve("packages/runtime/http.ts"), "utf8");
  for (const field of ["*.password", "*.token", "*.sessionToken", "*.apiKey", "*.secret", "*.email"]) {
    assert.ok(httpSrc.includes(field), `Missing redact path ${field}`);
  }
  const { runRollback } = await import("../scripts/rollback.mjs");
  const rb = await runRollback(["--to-tag=v2026.12.16", "--dry-run"]);
  assert.equal(rb.ok, true);
  assert.equal(rb.targetTag, "v2026.12.16");
  assert.equal(rb.env?.POLYGLOT_IMAGE_TAG, "v2026.12.16");
  await assert.rejects(() => runRollback(["--to-tag=v1;rm -rf /", "--dry-run"]), /valid --to-tag/i);
});
