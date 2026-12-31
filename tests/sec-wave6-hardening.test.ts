import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request as httpRequest } from "node:http";
import { test } from "node:test";
import Fastify from "fastify";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { registerPetRoutes } from "../apps/learning/pet.js";
import { recordPetRecoveryStudyDay } from "../apps/learning/streak.js";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { createRealtimeHub } from "../packages/runtime/realtime-webhooks.js";
import { signAssertion } from "../packages/runtime/security.js";

test("sec-wave6: identity revoking session evicts proof cache and sensitive routes require live DB verification", async () => {
  const secret = "sec-wave6-identity-secret-32-chars!!";
  const db = await openDatabase({ name: `sec-wave6-id-${randomUUID().slice(0, 8)}` });
  const app = await createIdentityApp({ db, secret });
  try {
    const reg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Wave6 User",
        email: "wave6@example.invalid",
        password: "a-very-strong-password-123",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(reg.statusCode, 201);
    const tokenA = reg.json().data.sessionToken as string;

    const loginB = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "wave6@example.invalid",
        password: "a-very-strong-password-123",
      },
    });
    assert.equal(loginB.statusCode, 200);
    const tokenB = loginB.json().data.sessionToken as string;

    const inspectSession = async (token: string) => {
      const res = await app.inject({
        method: "POST",
        url: "/v1/auth/session",
        headers: { "x-internal-key": secret, "x-service-name": "gateway" },
        payload: { token },
      });
      assert.equal(res.statusCode, 200);
      return res.json().data as {
        principal: {
          userId: string;
          sessionId: string;
          role: "learner" | "editor" | "admin";
          ianaTimezone?: string;
          timezoneRevision?: number;
        };
        sessionProof: { jti: string; expMs: number; sig: string };
      };
    };

    const sessA = await inspectSession(tokenA);
    const meHandoff = await app.inject({
      method: "GET",
      url: "/v1/me",
      headers: {
        authorization: `Bearer ${signAssertion(sessA.principal, secret, undefined, {
          sessionProof: sessA.sessionProof,
        })}`,
      },
    });
    assert.equal(meHandoff.statusCode, 200);
    assert.equal(meHandoff.json().data.uiLocale, "en");

    const sessA2 = await inspectSession(tokenA);
    const sessB = await inspectSession(tokenB);
    const proofForSessions = await inspectSession(tokenB);
    const proofForTokenIssue = await inspectSession(tokenB);
    const proofForPrefs = await inspectSession(tokenB);
    const proofForPassword = await inspectSession(tokenB);

    await db.query("UPDATE users SET ui_locale = 'zh' WHERE id = $1", [sessA.principal.userId]);

    const delRes = await app.inject({
      method: "DELETE",
      url: `/v1/me/sessions/${sessB.principal.sessionId}`,
      headers: {
        authorization: `Bearer ${signAssertion(sessA.principal, secret)}`,
      },
    });
    assert.equal(delRes.statusCode, 200);

    const meAfterEvict = await app.inject({
      method: "GET",
      url: "/v1/me",
      headers: {
        authorization: `Bearer ${signAssertion(sessA2.principal, secret, undefined, {
          sessionProof: sessA2.sessionProof,
        })}`,
      },
    });
    assert.equal(meAfterEvict.statusCode, 200);
    assert.equal(meAfterEvict.json().data.uiLocale, "zh");

    const sensitiveChecks = [
      {
        method: "GET" as const,
        url: "/v1/me/sessions",
        proof: proofForSessions,
      },
      {
        method: "POST" as const,
        url: "/v1/auth/token/issue",
        proof: proofForTokenIssue,
        payload: {},
      },
      {
        method: "PATCH" as const,
        url: "/v1/me/preferences",
        proof: proofForPrefs,
        payload: { uiLocale: "vi" },
      },
      {
        method: "POST" as const,
        url: "/v1/me/password",
        proof: proofForPassword,
        payload: {
          currentPassword: "a-very-strong-password-123",
          newPassword: "another-strong-password-456",
        },
      },
    ];

    for (const check of sensitiveChecks) {
      const res = await app.inject({
        method: check.method,
        url: check.url,
        headers: {
          authorization: `Bearer ${signAssertion(check.proof.principal, secret, undefined, {
            sessionProof: check.proof.sessionProof,
          })}`,
        },
        ...(check.payload ? { payload: check.payload } : {}),
      });
      assert.equal(res.statusCode, 401, `${check.method} ${check.url} must reject revoked session proof`);
    }

    await db.query("UPDATE users SET role = 'admin' WHERE id = $1", [sessA.principal.userId]);
    const adminLogin = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "wave6@example.invalid",
        password: "a-very-strong-password-123",
      },
    });
    const adminToken = adminLogin.json().data.sessionToken as string;
    const adminProof = await inspectSession(adminToken);
    await db.query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [adminProof.principal.sessionId]);

    const adminRes = await app.inject({
      method: "GET",
      url: "/v1/admin/accounts",
      headers: {
        authorization: `Bearer ${signAssertion(adminProof.principal, secret, undefined, {
          sessionProof: adminProof.sessionProof,
        })}`,
      },
    });
    assert.equal(adminRes.statusCode, 401);
  } finally {
    await app.close();
    await db.close();
  }
});

test("sec-wave6: identity key rotation with previousSecrets works across authorizeRequests and principalOf", async () => {
  const oldSecret = "sec-wave6-old-secret-32-chars-0001!!";
  const newSecret = "sec-wave6-new-secret-32-chars-0002!!";
  const db = await openDatabase({ name: `sec-wave6-rot-${randomUUID().slice(0, 8)}` });
  const app = await createIdentityApp({
    db,
    secret: newSecret,
    previousSecrets: [oldSecret],
  });
  try {
    const reg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Rotation User",
        email: "rotation@example.invalid",
        password: "a-very-strong-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(reg.statusCode, 201);
    const token = reg.json().data.sessionToken as string;

    const inspected = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": oldSecret, "x-service-name": "gateway" },
      payload: { token },
    });
    assert.equal(inspected.statusCode, 200);
    const principal = inspected.json().data.principal;
    const oldHeaders = {
      authorization: `Bearer ${signAssertion(principal, oldSecret)}`,
    };

    const meRes = await app.inject({ method: "GET", url: "/v1/me", headers: oldHeaders });
    assert.equal(meRes.statusCode, 200);

    const assertionRes = await app.inject({
      method: "GET",
      url: "/v1/auth/assertion",
      headers: oldHeaders,
    });
    assert.equal(assertionRes.statusCode, 200);

    const sessionsRes = await app.inject({
      method: "GET",
      url: "/v1/me/sessions",
      headers: oldHeaders,
    });
    assert.equal(sessionsRes.statusCode, 200);

    const tokenRes = await app.inject({
      method: "POST",
      url: "/v1/auth/token/issue",
      headers: oldHeaders,
      payload: {},
    });
    assert.equal(tokenRes.statusCode, 200);

    const prefsRes = await app.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers: oldHeaders,
      payload: { uiLocale: "en" },
    });
    assert.equal(prefsRes.statusCode, 200);
  } finally {
    await app.close();
    await db.close();
  }
});

test("sec-wave6: gateway forwards canonicalPathname with original query string upstream", async () => {
  const receivedUrls: string[] = [];
  const upstream = Fastify({ logger: false });
  upstream.get("/health/ready", async () => ({ ok: true }));
  upstream.all(["/", "*"].join(""), async (request) => {
    receivedUrls.push(request.url);
    return { data: { receivedUrl: request.url } };
  });
  const upstreamBase = await upstream.listen({ port: 0, host: "127.0.0.1" });
  const localOrigin = ["http:", "", "127.0.0.1:5173"].join("/");
  const gateway = createGatewayApp({
    services: {
      identity: upstreamBase,
      learning: upstreamBase,
    },
    secret: "sec-wave6-gw-secret-32-chars-0000!!",
    origin: localOrigin,
  });
  try {
    const res1 = await gateway.inject({
      method: "GET",
      url: "/api/v1/Courses/EN-A1?Lang=EN&tag=A%20B",
    });
    assert.equal(res1.statusCode, 200);
    assert.equal(res1.json().data.receivedUrl, "/v1/courses/en-a1?Lang=EN&tag=A%20B");

    const res2 = await gateway.inject({
      method: "GET",
      url: "/api/v1/Lessons/%73earch?q=Hello%20World",
    });
    assert.equal(res2.statusCode, 200);
    assert.equal(res2.json().data.receivedUrl, "/v1/lessons/search?q=Hello%20World");

    assert.deepEqual(receivedUrls, [
      "/v1/courses/en-a1?Lang=EN&tag=A%20B",
      "/v1/lessons/search?q=Hello%20World",
    ]);
  } finally {
    await gateway.close();
    await upstream.close();
  }
});

test("sec-wave6: attachSseStream emits security headers and strips CRLF from event type", async () => {
  const app = createService("sec-wave6-sse", undefined, 65536, {
    backpressure: { enableLoopMonitor: false },
  });
  const hub = createRealtimeHub();
  app.get("/v1/sse", async (req, reply) => {
    hub.attachSseStream(req, reply, {
      channel: "room:sec-wave6",
      userId: "user-1",
      heartbeatMs: 5000,
    });
    hub.broadcast("room:sec-wave6", "chat\r\nevent: injected\ndata: {\"pwned\":true}", {
      ok: true,
    });
  });
  const baseUrl = await app.listen({ port: 0, host: "127.0.0.1" });
  try {
    const result = await new Promise<{
      headers: Record<string, string | string[] | undefined>;
      body: string;
    }>((resolve, reject) => {
      const req = httpRequest(`${baseUrl}/v1/sse`, (res) => {
        res.setEncoding("utf8");
        let body = "";
        res.on("data", (chunk: string) => {
          body += chunk;
          if (body.includes("\n\n")) {
            req.destroy();
            resolve({ headers: res.headers, body });
          }
        });
        res.on("error", () => {});
      });
      req.once("error", reject);
      req.end();
    });

    assert.equal(result.headers["x-content-type-options"], "nosniff");
    assert.equal(result.headers["x-frame-options"], "DENY");
    assert.equal(result.headers["referrer-policy"], "no-referrer");
    assert.equal(result.headers["cache-control"], "no-cache, no-store, no-transform");
    assert.ok(typeof result.headers["content-security-policy"] === "string");

    const lines = result.body.split("\n");
    const eventLines = lines.filter((line) => line.startsWith("event:"));
    assert.equal(eventLines.length, 1);
    assert.equal(lines.includes("event: injected"), false);
    assert.equal(lines.includes('data: {"pwned":true}'), false);
    assert.ok(lines.includes('data: {"ok":true}'));
  } finally {
    hub.close();
    await app.close();
  }
});

test("sec-wave6: batched learner_pet_collection updates scope WHERE clause by p.user_id", async () => {
  const secret = "sec-wave6-pet-secret-32-chars-000!!";
  const db = await openDatabase({ name: `sec-wave6-pet-${randomUUID().slice(0, 8)}` });
  const app = createService("sec-wave6-learning", db, 65536, {
    backpressure: { enableLoopMonitor: false },
  });
  await registerPetRoutes(app, db, secret);

  const capturedUpdates: Array<{ sql: string; params: unknown[] }> = [];
  const origQuery = db.query.bind(db);
  const origTx = db.transaction.bind(db);
  const wrapSql = (sql: string, params?: unknown[]) => {
    if (/^\s*UPDATE\s+learner_pet_collection\s+AS\s+p\b/i.test(sql)) {
      capturedUpdates.push({ sql, params: params ? [...params] : [] });
    }
  };
  db.query = (async <T>(sql: string, params?: unknown[]) => {
    wrapSql(sql, params);
    return origQuery<T>(sql, params);
  }) as Database["query"];
  db.transaction = (async <T>(work: Parameters<Database["transaction"]>[0]) =>
    origTx(async (tx) => {
      const origTxQuery = tx.query.bind(tx);
      const wrappedTx = {
        ...tx,
        query: (async <R>(sql: string, params?: unknown[]) => {
          wrapSql(sql, params);
          return origTxQuery<R>(sql, params);
        }) as typeof tx.query,
      };
      return work(wrappedTx);
    })) as Database["transaction"];

  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    const adopt = await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Nova" },
    });
    assert.equal(adopt.statusCode, 200);

    await origQuery(
      "UPDATE learner_pet_collection SET last_active_at = now() - interval '10 days', vitals_at = now() - interval '10 days', affinity = 1 WHERE user_id = $1",
      [userId],
    );

    capturedUpdates.length = 0;
    const getPet = await app.inject({
      method: "GET",
      url: "/v1/pet",
      headers,
    });
    assert.equal(getPet.statusCode, 200);
    assert.equal(capturedUpdates.length, 1);
    assert.match(capturedUpdates[0]!.sql, /AND\s+p\.user_id\s*=\s*\$8\b/i);
    assert.equal(capturedUpdates[0]!.params[7], userId);

    const dbNow = (await origQuery<{ now: Date }>("SELECT now() AS now")).rows[0]!.now;
    capturedUpdates.length = 0;
    await db.transaction(async (tx) => {
      await recordPetRecoveryStudyDay(tx, userId, "2026-12-24", dbNow);
    });
    assert.equal(capturedUpdates.length, 1);
    assert.match(capturedUpdates[0]!.sql, /AND\s+p\.user_id\s*=\s*\$6\b/i);
    assert.equal(capturedUpdates[0]!.params[5], userId);
  } finally {
    await app.close();
    await db.close();
  }
});
