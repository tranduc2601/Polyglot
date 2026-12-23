import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createService } from "../packages/runtime/http.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { lessons, publicLesson } from "../apps/learning/content.js";

const ORIGIN = "http://localhost:5173";

function wav(seconds = 1) {
  const b = Buffer.alloc(44 + Math.round(seconds * 32000));
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  return b.toString("base64");
}

test("W2 P1-A: learning:heavy breaker trips without affecting learning:light", async () => {
  const secret = "w2-p1a-learning-lane-secret-32chars";
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  let vaultHits = 0;
  let coursesHits = 0;

  const identity = createService("w2-p1a-l-id");
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user: { id: principal.userId } },
  }));
  const learning = createService("w2-p1a-l-svc");
  learning.get("/v1/vault", async (_req, reply) => {
    vaultHits += 1;
    return reply.code(503).send({ error: { code: "DOWN", message: "down" } });
  });
  learning.get("/v1/courses", async () => {
    coursesHits += 1;
    return { data: [] };
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret,
    origin: ORIGIN,
    breakerCooldownMs: 10_000,
  });

  try {
    for (let i = 0; i < 5; i++) {
      const res = await gw.inject({
        method: "GET",
        url: "/api/v1/vault",
        headers: { cookie: "polyglot_session=tok" },
      });
      assert.equal(res.statusCode, 503);
    }
    assert.equal(vaultHits, 5);

    const openRes = await gw.inject({
      method: "GET",
      url: "/api/v1/vault",
      headers: { cookie: "polyglot_session=tok" },
    });
    assert.equal(openRes.statusCode, 503);
    assert.equal(openRes.json().error.code, "SERVICE_UNAVAILABLE");
    assert.equal(vaultHits, 5);

    const lightRes = await gw.inject({
      method: "GET",
      url: "/api/v1/courses",
    });
    assert.equal(lightRes.statusCode, 200);
    assert.equal(coursesHits, 1);
  } finally {
    await gw.close();
    await identity.close();
    await learning.close();
  }
});

test("W2 P1-A: tutor:ai breaker trips without affecting tutor:light", async () => {
  const secret = "w2-p1a-tutor-lane-secret-32chars!";
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  let chatHits = 0;
  let productHelpHits = 0;

  const identity = createService("w2-p1a-t-id");
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user: { id: principal.userId } },
  }));
  const tutor = createService("w2-p1a-t-svc");
  tutor.post("/v1/tutor/chat", async (_req, reply) => {
    chatHits += 1;
    return reply.code(503).send({ error: { code: "DOWN", message: "down" } });
  });
  tutor.get("/v1/tutor/product-help", async () => {
    productHelpHits += 1;
    return { data: { items: [] } };
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const tutorUrl = await tutor.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, tutor: tutorUrl },
    secret,
    origin: ORIGIN,
    breakerCooldownMs: 10_000,
  });

  try {
    for (let i = 0; i < 5; i++) {
      const res = await gw.inject({
        method: "POST",
        url: "/api/v1/tutor/chat",
        headers: { cookie: "polyglot_session=tok", origin: ORIGIN },
        payload: { question: "hi" },
      });
      assert.equal(res.statusCode, 503);
    }
    assert.equal(chatHits, 5);

    const openRes = await gw.inject({
      method: "POST",
      url: "/api/v1/tutor/chat",
      headers: { cookie: "polyglot_session=tok", origin: ORIGIN },
      payload: { question: "hi" },
    });
    assert.equal(openRes.statusCode, 503);
    assert.equal(openRes.json().error.code, "SERVICE_UNAVAILABLE");
    assert.equal(chatHits, 5);

    const lightRes = await gw.inject({
      method: "GET",
      url: "/api/v1/tutor/product-help",
    });
    assert.equal(lightRes.statusCode, 200);
    assert.equal(productHelpHits, 1);
  } finally {
    await gw.close();
    await identity.close();
    await tutor.close();
  }
});

test("W2 P1-A: slow in-flight /v1/tutor/chat for User A does not block /v1/tutor/pronunciation for User B", async () => {
  const db = await openDatabase({ name: "w2-p1a-tutor-bulkhead" });
  const secret = "w2-p1a-tutor-bulkhead-secret-32ch";
  const lesson = publicLesson(lessons[0]!);
  let releaseChat!: () => void;
  let chatEntered!: () => void;
  const chatHold = new Promise<void>((resolve) => {
    releaseChat = resolve;
  });
  const chatStarted = new Promise<void>((resolve) => {
    chatEntered = resolve;
  });

  const app = await createTutorApp({
    db,
    secret,
    requestBudgetMs: 600,
    authorize: async (p) => p,
    context: {
      lesson: async () => lesson,
      examActive: async () => false,
    },
    provider: {
      kind: "local",
      answer: async ({ signal }) => {
        chatEntered();
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          signal?.addEventListener("abort", done, { once: true });
          chatHold.then(done);
        });
        return "Slow local answer.";
      },
    },
    pronunciationProvider: async () => ({
      provider: "azure",
      score: 92,
      words: [],
      requiresHumanCalibration: true,
    }),
  });

  const userA = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const userB = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };

  try {
    const chatPromise = app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: userA,
      payload: {
        scope: { kind: "lesson", lessonId: lesson.id, version: lesson.version },
        requestId: randomUUID(),
        locale: "en",
        question: "Explain this phrase in context.",
      },
    });
    await chatStarted;

    const pronRes = await app.inject({
      method: "POST",
      url: "/v1/tutor/pronunciation",
      headers: userB,
      payload: { lessonId: lesson.id, wav: wav(), consent: true },
    });
    assert.equal(pronRes.statusCode, 200);
    assert.equal(pronRes.json().data.score, 92);

    releaseChat();
    const chatRes = await chatPromise;
    assert.equal(chatRes.statusCode, 200);
  } finally {
    releaseChat();
    await app.close();
    await db.close();
  }
});

test("W2 P1-A: community:realtime and identity:auth breakers stay isolated from light/core lanes", async () => {
  const secret = "w2-p1a-comm-id-lane-secret-32chars";
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  let eventsHits = 0;
  let rankingsHits = 0;
  let loginHits = 0;
  let meHits = 0;

  const identity = createService("w2-p1a-ci-id");
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user: { id: principal.userId } },
  }));
  identity.post("/v1/auth/login", async (_req, reply) => {
    loginHits += 1;
    return reply.code(503).send({ error: { code: "DOWN", message: "down" } });
  });
  identity.get("/v1/me", async () => {
    meHits += 1;
    return { data: { id: principal.userId } };
  });

  const community = createService("w2-p1a-ci-comm");
  community.get("/v1/rooms/room-1/events", async (_req, reply) => {
    eventsHits += 1;
    return reply.code(503).send({ error: { code: "DOWN", message: "down" } });
  });
  community.get("/v1/rankings", async () => {
    rankingsHits += 1;
    return { data: [] };
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const communityUrl = await community.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, community: communityUrl },
    secret,
    origin: ORIGIN,
    breakerCooldownMs: 10_000,
  });

  try {
    for (let i = 0; i < 5; i++) {
      const res = await gw.inject({
        method: "GET",
        url: "/api/v1/rooms/room-1/events",
        headers: { cookie: "polyglot_session=tok" },
      });
      assert.equal(res.statusCode, 503);
    }
    assert.equal(eventsHits, 5);
    const rankingsRes = await gw.inject({
      method: "GET",
      url: "/api/v1/rankings",
      headers: { cookie: "polyglot_session=tok" },
    });
    assert.equal(rankingsRes.statusCode, 200);
    assert.equal(rankingsHits, 1);

    for (let i = 0; i < 5; i++) {
      const res = await gw.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        headers: { origin: ORIGIN },
        payload: { email: "u@example.invalid", password: "pw" },
      });
      assert.equal(res.statusCode, 503);
    }
    assert.equal(loginHits, 5);
    const meRes = await gw.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { cookie: "polyglot_session=tok" },
    });
    assert.equal(meRes.statusCode, 200);
    assert.equal(meHits, 1);
  } finally {
    await gw.close();
    await identity.close();
    await community.close();
  }
});
