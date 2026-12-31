import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import { createGatewayApp } from "../apps/gateway/app.js";
import {
  classifyGatewayActor,
  gatewayGroup,
} from "../apps/gateway/shield.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createService } from "../packages/runtime/http.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { registerObservationRoutes } from "../packages/runtime/observation-http.js";
import { EXTERNAL_STRIPPED_HEADERS } from "../packages/runtime/edge-security.js";

const ORIGIN = "http://localhost:5173";

test("W2 P0-B: gateway strips spoofed x-service-name at edge and rejects learner access to /api/v1/admin/* with 403 before upstream", async () => {
  assert.ok((EXTERNAL_STRIPPED_HEADERS as readonly string[]).includes("x-service-name"));
  const secret = "w2-edge-rbac-strip-secret-32-chars-min";
  const learnerPrincipal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const editorPrincipal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "editor" as const,
  };
  let upstreamAdminHits = 0;
  let seenServiceNameOnPublic: string | undefined;

  const identity = createService("w2-rbac-identity");
  identity.post<{ Body: { token: string } }>("/v1/auth/session", async (req) => ({
    data: {
      principal: req.body.token === "editor-tok" ? editorPrincipal : learnerPrincipal,
      user: { id: req.body.token === "editor-tok" ? editorPrincipal.userId : learnerPrincipal.userId },
    },
  }));
  const learning = createService("w2-rbac-learning");
  learning.get("/v1/courses", async (req) => {
    seenServiceNameOnPublic = typeof req.headers["x-service-name"] === "string" ? req.headers["x-service-name"] : undefined;
    return { data: [] };
  });
  learning.get("/v1/admin/courses", async () => {
    upstreamAdminHits++;
    return { data: [{ id: "en-a1" }] };
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret,
    origin: ORIGIN,
  });

  try {
    const spoofed = await gw.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { "x-service-name": "learning" },
    });
    assert.equal(spoofed.statusCode, 200);
    assert.equal(seenServiceNameOnPublic, undefined);

    const learnerAdmin = await gw.inject({
      method: "GET",
      url: "/api/v1/admin/courses",
      headers: { cookie: "polyglot_session=learner-tok" },
    });
    assert.equal(learnerAdmin.statusCode, 403);
    assert.equal(learnerAdmin.json().error.code, "FORBIDDEN");
    assert.equal(upstreamAdminHits, 0);

    const editorAdmin = await gw.inject({
      method: "GET",
      url: "/api/v1/admin/courses",
      headers: { cookie: "polyglot_session=editor-tok" },
    });
    assert.equal(editorAdmin.statusCode, 200);
    assert.equal(upstreamAdminHits, 1);
  } finally {
    await gw.close();
    await identity.close();
    await learning.close();
  }
});

test("W2 P0-B: identity internal endpoints reject missing x-service-name even when x-internal-key matches", async () => {
  const secret = "w2-internal-caller-header-secret-32c";
  const db = await openDatabase({ name: "w2-internal-caller" });
  const identity = await createIdentityApp({
    db,
    secret,
    requireInternalLogout: true,
  });

  try {
    const reg = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Caller Guard",
        email: "caller-guard@example.invalid",
        password: "strong-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(reg.statusCode, 201);
    const token = reg.json().data.sessionToken as string;
    const userId = reg.json().data.user.id as string;

    const sessionMissing = await identity.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret },
      payload: { token },
    });
    assert.equal(sessionMissing.statusCode, 403);

    const sessionAllowed = await identity.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token },
    });
    assert.equal(sessionAllowed.statusCode, 200);

    const auditMissing = await identity.inject({
      method: "POST",
      url: "/v1/internal/audit",
      headers: { "x-internal-key": secret },
      payload: {
        actor: userId,
        target: randomUUID(),
        action: "exam_devtools_signal:attempt:watch",
      },
    });
    assert.equal(auditMissing.statusCode, 403);

    const auditAllowed = await identity.inject({
      method: "POST",
      url: "/v1/internal/audit",
      headers: { "x-internal-key": secret, "x-service-name": "learning" },
      payload: {
        actor: userId,
        target: randomUUID(),
        action: "exam_devtools_signal:attempt:watch",
      },
    });
    assert.equal(auditAllowed.statusCode, 200);

    const logoutMissing = await identity.inject({
      method: "POST",
      url: "/v1/auth/logout",
      headers: { "x-internal-key": secret },
      payload: { token },
    });
    assert.equal(logoutMissing.statusCode, 403);

    const logoutAllowed = await identity.inject({
      method: "POST",
      url: "/v1/auth/logout",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token },
    });
    assert.equal(logoutAllowed.statusCode, 200);
  } finally {
    await identity.close();
    await db.close();
  }
});

test("W2 P0-B: non-admin calls to admin observation review endpoints return 403 without consuming OperationBudget", async () => {
  const prevServiceLimit = process.env.OBSERVATION_CONCURRENCY;
  const prevUserLimit = process.env.OBSERVATION_USER_CONCURRENCY;
  process.env.OBSERVATION_CONCURRENCY = "1";
  process.env.OBSERVATION_USER_CONCURRENCY = "1";

  const secret = "w2-obs-admin-budget-secret-32-chars";
  const app = createService("w2-obs-budget-order");
  let releaseHold!: () => void;
  const hold = new Promise<void>((resolve) => {
    releaseHold = resolve;
  });
  let startedResolve!: () => void;
  const started = new Promise<void>((resolve) => {
    startedResolve = resolve;
  });
  let queueCalls = 0;
  let retireCalls = 0;

  registerObservationRoutes(app, secret, "/v1/attempts", async () => ({
    claim: async () => {
      startedResolve();
      await hold;
      return { ok: true };
    },
    append: async () => ({ ok: true }),
    summary: async () => ({ ok: true }),
    retire: async () => {
      retireCalls++;
      return { retired: 0 };
    },
    reviews: {
      get: async () => ({ ok: true }),
      open: async () => ({ ok: true }),
      act: async () => ({ ok: true }),
      queue: async () => {
        queueCalls++;
        return { items: [] };
      },
    },
  }) as unknown as Awaited<ReturnType<Parameters<typeof registerObservationRoutes>[3]>>);

  const learnerToken = signAssertion(
    { userId: randomUUID(), sessionId: randomUUID(), role: "learner" },
    secret,
  );
  const holderToken = signAssertion(
    { userId: randomUUID(), sessionId: randomUUID(), role: "learner" },
    secret,
  );

  try {
    const activeClaim = app.inject({
      method: "POST",
      url: `/v1/attempts/${randomUUID()}/observation-session`,
      headers: { authorization: `Bearer ${holderToken}` },
      payload: { sessionEpoch: randomUUID() },
    });
    await started;

    const queueRes = await app.inject({
      method: "GET",
      url: "/v1/admin/exam-observation-reviews",
      headers: { authorization: `Bearer ${learnerToken}` },
    });
    assert.equal(queueRes.statusCode, 403);
    assert.equal(queueRes.json().error.code, "FORBIDDEN");
    assert.equal(queueCalls, 0);

    const retentionRes = await app.inject({
      method: "POST",
      url: "/v1/admin/exam-observation-reviews/retention",
      headers: { authorization: `Bearer ${learnerToken}` },
      payload: { limit: 5 },
    });
    assert.equal(retentionRes.statusCode, 403);
    assert.equal(retentionRes.json().error.code, "FORBIDDEN");
    assert.equal(retireCalls, 0);

    releaseHold();
    const claimRes = await activeClaim;
    assert.equal(claimRes.statusCode, 200);
  } finally {
    releaseHold();
    if (prevServiceLimit === undefined) delete process.env.OBSERVATION_CONCURRENCY;
    else process.env.OBSERVATION_CONCURRENCY = prevServiceLimit;
    if (prevUserLimit === undefined) delete process.env.OBSERVATION_USER_CONCURRENCY;
    else process.env.OBSERVATION_USER_CONCURRENCY = prevUserLimit;
    await app.close();
  }
});

test("W2 P0-C: gatewayGroup isolates admin lane and reclassifies heavy/AI/forms routes accurately", () => {
  assert.equal(gatewayGroup("/api/v1/admin/courses"), "admin");
  assert.equal(gatewayGroup("/api/v1/admin/accounts/123"), "admin");
  assert.equal(gatewayGroup("/api/v1/admin/exam-observation-reviews"), "admin");

  assert.equal(gatewayGroup("/api/v1/tutor/rooms/r1/captions/translate"), "ai");
  assert.equal(gatewayGroup("/api/v1/tutor/rooms/r1/captions/audio"), "media");

  assert.equal(gatewayGroup("/api/v1/placement"), "forms");
  assert.equal(gatewayGroup("/api/v1/placement/"), "forms");
  assert.equal(
    gatewayGroup("/api/v1/attempts/a1/placement/speaking"),
    "media",
  );
  assert.equal(
    gatewayGroup("/api/v1/attempts/a1/placement/handwriting"),
    "media",
  );
  assert.equal(
    gatewayGroup("/api/v1/attempts/a1/placement/writing"),
    "media",
  );

  assert.equal(
    gatewayGroup("/api/v1/courses/en-a1/checkpoint/attempts"),
    "forms",
  );
  assert.equal(
    gatewayGroup("/api/v1/mock-exams/ielts-1/attempts", "POST"),
    "forms",
  );
  assert.equal(
    gatewayGroup("/api/v1/mock-exams/ielts-1/attempts", "GET"),
    "heavy",
  );
  assert.equal(gatewayGroup("/api/v1/mock-exams/ielts-1"), "heavy");

  assert.equal(
    classifyGatewayActor({
      url: "/api/v1/admin/courses",
      method: "GET",
      headers: { "user-agent": "curl/8.0" },
    }),
    "admin",
  );
  assert.equal(
    classifyGatewayActor({
      url: "/api/v1/lessons/search?q=hello",
      method: "GET",
      headers: { "user-agent": "python-requests/2.31" },
    }),
    "bot",
  );
  assert.equal(
    classifyGatewayActor({
      url: "/api/v1/lessons/search?q=hello",
      method: "GET",
      headers: {
        "user-agent": "python-requests/2.31",
        cookie: "polyglot_session=valid-token",
      },
    }),
    "user",
  );
  assert.equal(
    classifyGatewayActor({
      url: "/api/v1/lessons/search?q=hello",
      method: "GET",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
      },
    }),
    "user",
  );
});

test("W2 P0-C: bot User-Agents hit stricter 429 throttle on public search without blocking browser or authenticated learner", async () => {
  const secret = "w2-bot-throttle-secret-32-chars-min";
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const identity = createService("w2-bot-identity");
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user: { id: principal.userId } },
  }));
  const learning = createService("w2-bot-learning");
  learning.get("/v1/lessons/search", async () => ({ data: { items: [] } }));

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret,
    origin: ORIGIN,
  });

  try {
    const curlStatuses: number[] = [];
    let retryAfterHeader: string | undefined;
    for (let i = 0; i < 18; i++) {
      const res = await gw.inject({
        method: "GET",
        url: "/api/v1/lessons/search?q=hello",
        remoteAddress: "198.51.100.10",
        headers: { "user-agent": "curl/8.0" },
      });
      curlStatuses.push(res.statusCode);
      if (res.statusCode === 429) {
        assert.equal(res.json().error.code, "RATE_LIMITED");
        retryAfterHeader = String(res.headers["retry-after"] ?? "");
      }
    }
    assert.ok(curlStatuses.slice(0, 15).every((s) => s === 200));
    assert.equal(curlStatuses[15], 429);
    assert.ok(Number(retryAfterHeader) >= 1);

    const pyRes = await gw.inject({
      method: "GET",
      url: "/api/v1/lessons/search?q=hello",
      remoteAddress: "198.51.100.10",
      headers: { "user-agent": "python-requests/2.31" },
    });
    assert.equal(pyRes.statusCode, 429);

    const browserRes = await gw.inject({
      method: "GET",
      url: "/api/v1/lessons/search?q=hello",
      remoteAddress: "198.51.100.10",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
      },
    });
    assert.equal(browserRes.statusCode, 200);

    const authLearnerRes = await gw.inject({
      method: "GET",
      url: "/api/v1/lessons/search?q=hello",
      remoteAddress: "198.51.100.10",
      headers: {
        "user-agent": "curl/8.0",
        cookie: "polyglot_session=learner-valid-session",
      },
    });
    assert.equal(authLearnerRes.statusCode, 200);
  } finally {
    await gw.close();
    await identity.close();
    await learning.close();
  }
});

test("W2 P0-C: GET /api/v1/status coalesces concurrent requests and caches within TTL", async () => {
  const secret = "w2-status-coalesce-secret-32-chars";
  let identityReadyHits = 0;
  let learningReadyHits = 0;

  let releaseHealth!: () => void;
  const healthGate = new Promise<void>((r) => {
    releaseHealth = r;
  });
  let identityEntered!: () => void;
  const identityWaiting = new Promise<void>((r) => {
    identityEntered = r;
  });
  let learningEntered!: () => void;
  const learningWaiting = new Promise<void>((r) => {
    learningEntered = r;
  });

  const identity = Fastify();
  identity.get("/health/ready", async () => {
    identityReadyHits++;
    identityEntered();
    await healthGate;
    return { status: "ready" };
  });
  const learning = Fastify();
  learning.get("/health/ready", async () => {
    learningReadyHits++;
    learningEntered();
    await healthGate;
    return { status: "ready" };
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret,
    origin: ORIGIN,
    statusCacheTtlMs: 2500,
  });

  try {
    const pending = Array.from({ length: 8 }, () =>
      gw.inject({ method: "GET", url: "/api/v1/status" }),
    );
    await Promise.all([identityWaiting, learningWaiting]);
    releaseHealth();
    const concurrent = await Promise.all(pending);
    assert.ok(concurrent.every((r) => r.statusCode === 200));
    assert.ok(concurrent.every((r) => r.json().data.healthy === true));
    assert.equal(identityReadyHits, 1);
    assert.equal(learningReadyHits, 1);

    const cached = await gw.inject({ method: "GET", url: "/api/v1/status" });
    assert.equal(cached.statusCode, 200);
    assert.equal(identityReadyHits, 1);
    assert.equal(learningReadyHits, 1);
  } finally {
    await gw.close();
    await identity.close();
    await learning.close();
  }
});

test("W2 P0-C: POST /v1/auth/register enforces DB-backed per-IP cooldown before scrypt without blocking other IPs", async () => {
  const secret = "w2-register-cooldown-secret-32-chars";
  const db = await openDatabase({ name: "w2-register-cooldown" });
  const identity = await createIdentityApp({
    db,
    secret,
    registerMaxPerWindow: 3,
  });

  try {
    for (let i = 0; i < 3; i++) {
      const ok = await identity.inject({
        method: "POST",
        url: "/v1/auth/register",
        headers: {
          "x-internal-key": secret,
          "x-service-name": "gateway",
          "x-client-ip": "203.0.113.5",
        },
        payload: {
          name: `User ${i}`,
          email: `reg-ip-${i}@example.invalid`,
          password: "strong-password-123",
          dateOfBirth: "2000-01-01",
        },
      });
      assert.equal(ok.statusCode, 201);
    }

    const throttled = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      headers: {
        "x-internal-key": secret,
        "x-service-name": "gateway",
        "x-client-ip": "203.0.113.5",
      },
      payload: {
        name: "User 4",
        email: "reg-ip-4@example.invalid",
        password: "strong-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(throttled.statusCode, 429);
    assert.equal(throttled.json().error.code, "REGISTER_COOLDOWN");
    assert.ok(Number(throttled.headers["retry-after"]) >= 1);

    const otherIp = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      headers: {
        "x-internal-key": secret,
        "x-service-name": "gateway",
        "x-client-ip": "203.0.113.99",
      },
      payload: {
        name: "Other IP",
        email: "reg-other-ip@example.invalid",
        password: "strong-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(otherIp.statusCode, 201);
  } finally {
    await identity.close();
    await db.close();
  }
});
