import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createService } from "../packages/runtime/http.js";
test("failed questions count toward the server-owned rate limit and provider circuit falls back without fabricating AI", async () => {
  const db = await openDatabase({ name: "tutor-load" }),
    secret = "tutor-load-test-secret";
  let calls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
    provider: {
      answer: async () => {
        calls++;
        throw new Error("offline");
      },
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const ask = (question: string) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: { lessonId: "en-introductions", locale: "en", question },
    });
  try {
    // Keep these assertions inside one server-owned minute, then explicitly cross its boundary.
    await db.exec(`
      CREATE SCHEMA fixture_clock;
      CREATE TABLE fixture_clock.time_value(value TIMESTAMPTZ NOT NULL);
      INSERT INTO fixture_clock.time_value VALUES('2000-01-01T00:00:59.999Z');
      CREATE FUNCTION fixture_clock.clock_timestamp() RETURNS TIMESTAMPTZ LANGUAGE SQL VOLATILE
        AS 'SELECT value FROM fixture_clock.time_value';
      SET search_path TO fixture_clock,pg_catalog,public;
    `);
    assert.equal(new Date((await db.query<{value:Date}>('SELECT clock_timestamp() AS value')).rows[0]!.value).toISOString(),'2000-01-01T00:00:59.999Z');
    for (let i = 0; i < 4; i++) {
      const reply = await ask('What does "student" mean?');
      assert.equal(reply.statusCode, 200);
      assert.equal(reply.json().data.source, "curriculum");
      assert.equal(reply.json().data.liveAI, false);
      assert.equal(reply.json().data.fallback, true);
    }
    assert.equal(calls, 3);
    for (let i = 0; i < 16; i++)
      assert.equal((await ask("What is bitcoin worth today?")).statusCode, 422);
    assert.equal((await ask('What does "student" mean?')).statusCode, 429);
    assert.equal(calls, 3);
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      4,
    );
    assert.equal((await db.query('SELECT count FROM tutor_help_rate')).rows.length,1);
    await db.query("UPDATE fixture_clock.time_value SET value='2000-01-01T00:01:00Z'");
    assert.equal((await ask('What does "student" mean?')).statusCode,200);
    assert.equal((await db.query('SELECT count FROM tutor_help_rate')).rows.length,2);
  } finally {
    await app.close();
    await db.close();
  }
});

test("disconnecting a gateway client cancels pending inference and saves no answer", async () => {
  const db = await openDatabase({ name: "tutor-disconnect" }),
    secret = "tutor-disconnect-test-secret";
  const identity = createService("identity-fixture");
  identity.post<{ Body: { token: string } }>(
    "/v1/auth/session",
    async (req) => ({
      data: {
        principal: {
          userId: req.body.token,
          sessionId: randomUUID(),
          role: "learner",
        },
      },
    }),
  );
  const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 });
  let entered!: () => void, aborted!: () => void;
  const start = new Promise<void>((r) => (entered = r)),
    cancelled = new Promise<void>((r) => (aborted = r));
  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    requestBudgetMs: 2000,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
    provider: {
      answer: async ({ signal }) => {
        entered();
        await new Promise((_, reject) =>
          signal!.addEventListener(
            "abort",
            () => {
              aborted();
              reject(new Error("cancelled"));
            },
            { once: true },
          ),
        );
        return "unused";
      },
    },
  });
  const tutorUrl = await tutor.listen({ host: "127.0.0.1", port: 0 });
  const gateway = createGatewayApp({
    secret,
    origin: "http://localhost:5173",
    services: { identity: identityUrl, tutor: tutorUrl },
  });
  const url = await gateway.listen({ host: "127.0.0.1", port: 0 });
  const controller = new AbortController();
  try {
    const request = fetch(url + "/api/v1/tutor/help", {
      method: "POST",
      signal: controller.signal,
      headers: {
        origin: "http://localhost:5173",
        cookie: `polyglot_session=${randomUUID()}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        lessonId: "en-introductions",
        question: "What does student mean?",
        locale: "en",
      }),
    }).catch(() => null);
    const began = await Promise.race([
      start.then(() => "entered"),
      request.then(async (r) =>
        r ? `HTTP${r.status}: ${await r.text()}` : "disconnected",
      ),
      new Promise((r) => setTimeout(() => r("provider entry timeout"), 3000)),
    ]);
    assert.equal(began, "entered");
    controller.abort();
    assert.equal(
      await Promise.race([
        cancelled.then(() => true),
        new Promise((r) => setTimeout(() => r(false), 400)),
      ]),
      true,
    );
    await request;
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      0,
    );
  } finally {
    controller.abort();
    gateway.server.closeIdleConnections();
    tutor.server.closeIdleConnections();
    identity.server.closeIdleConnections();
    await gateway.close();
    await tutor.close();
    await identity.close();
    await db.close();
  }
});
