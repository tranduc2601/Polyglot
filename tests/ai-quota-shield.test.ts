import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { gatewayGroup, gatewayBodyLimit } from "../apps/gateway/shield.js";
import { createTutorProvider } from "../apps/tutor/tutor-provider.js";
import { lessons, publicLesson } from "../apps/learning/content.js";

const sampleLesson = publicLesson(lessons[0]!);

test("gatewayGroup routes /tutor/chat & /tutor/help to ai group while keeping speaking/pronunciation in media", () => {
  assert.equal(gatewayGroup("/api/v1/tutor/chat"), "ai");
  assert.equal(gatewayGroup("/api/v1/tutor/help"), "ai");
  assert.equal(gatewayGroup("/api/v1/tutor/speaking"), "media");
  assert.equal(gatewayGroup("/api/v1/tutor/pronunciation"), "media");
  assert.equal(gatewayBodyLimit("/api/v1/tutor/speaking"), 1_400_000);
  assert.equal(gatewayBodyLimit("/api/v1/tutor/chat"), 262_144);
});

test("gateway ai group throttles 7th authenticated request per user within 5 min without blocking user B on same IP", async () => {
  const identity = createService("ai-shield-identity");
  const tutor = createService("ai-shield-tutor");
  const userA = randomUUID();
  const userB = randomUUID();

  identity.post("/v1/auth/session", async (req) => {
    const body = req.body as { token?: string };
    const isA = body?.token === "tok-a";
    const principal = {
      userId: isA ? userA : userB,
      sessionId: randomUUID(),
      role: "learner" as const,
    };
    return { data: { user: { id: principal.userId }, principal } };
  });
  tutor.post("/v1/tutor/chat", async () => ({
    data: { answer: "ok", source: "curriculum", liveAI: false },
  }));

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const tutorUrl = await tutor.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: identityUrl, tutor: tutorUrl },
    secret: "ai-shield-gateway-secret-32chars!",
    origin: "http://localhost:5173",
  });

  try {
    const sendChat = (token: string) =>
      gateway.inject({
        method: "POST",
        url: "/api/v1/tutor/chat",
        remoteAddress: "198.51.100.42",
        headers: {
          origin: "http://localhost:5173",
          cookie: `polyglot_session=${token}`,
        },
        payload: { scope: { kind: "product" }, question: "hi", locale: "en", requestId: randomUUID() },
      });

    for (let i = 0; i < 6; i++) {
      const ok = await sendChat("tok-a");
      assert.equal(ok.statusCode, 200, `User A request #${i + 1} should succeed`);
    }

    const seventh = await sendChat("tok-a");
    assert.equal(seventh.statusCode, 429);
    assert.equal(seventh.json().error.code, "RATE_LIMITED");
    assert.ok(Number(seventh.headers["retry-after"]) >= 1);

    // User B on the exact same IP still has independent 6-request account burst inside 12-request IP burst
    const userBRes = await sendChat("tok-b");
    assert.equal(userBRes.statusCode, 200);
  } finally {
    await gateway.close();
    await identity.close();
    await tutor.close();
  }
});

test("tutor-010 enforces per-user daily remote quota without cross-user leakage", async (t) => {
  const db = await openDatabase({ name: "tutor-user-quota-db" });
  const user1 = randomUUID();
  const user2 = randomUUID();
  t.mock.method(globalThis, "fetch", async () => {
    return new Response(
      JSON.stringify({ choices: [{ message: { content: "Groq mock reply." } }] }),
      { status: 200 },
    );
  });

  try {
    const provider = await createTutorProvider(db, {
      TUTOR_PROVIDER: "hybrid",
      GROQ_API_KEY: "gsk_test_dummy_1234567890",
      GROQ_TUTOR_MODEL: "openai/gpt-oss-20b",
      TUTOR_USER_MAX_REMOTE_REQUESTS_PER_DAY: "2",
    });
    assert.ok(provider);

    const openEndedQuestion =
      "Why does this entire passage shift perspective toward the final exchange?";

    const r1 = await provider.answer({
      lesson: sampleLesson,
      question: openEndedQuestion,
      locale: "en",
      userId: user1,
    });
    assert.equal(r1, "Groq mock reply.");

    const r2 = await provider.answer({
      lesson: sampleLesson,
      question: openEndedQuestion,
      locale: "en",
      userId: user1,
    });
    assert.equal(r2, "Groq mock reply.");

    await assert.rejects(
      provider.answer({
        lesson: sampleLesson,
        question: openEndedQuestion,
        locale: "en",
        userId: user1,
      }),
      (err: unknown) =>
        Boolean(err && typeof err === "object" && "status" in err && err.status === 429),
    );

    // User 2 retains independent daily quota
    const u2 = await provider.answer({
      lesson: sampleLesson,
      question: openEndedQuestion,
      locale: "en",
      userId: user2,
    });
    assert.equal(u2, "Groq mock reply.");
  } finally {
    await db.close();
  }
});
