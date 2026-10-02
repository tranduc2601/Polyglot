import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { FairScheduler } from "../apps/tutor/scheduler.js";
import { createService } from "../packages/runtime/http.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { publicLesson, lessons } from "../apps/learning/content.js";
test("review: an expired queued job is rejected and never consumes a provider slot", async () => {
  const scheduler = new FairScheduler(1, 2),
    controller = new AbortController();
  let release!: () => void,
    calls = 0;
  const active = scheduler.run(
    "active",
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  await Promise.resolve();
  const queued = scheduler
    .run(
      "queued",
      async () => {
        calls++;
        return "should not run";
      },
      { signal: controller.signal },
    )
    .then(
      () => "resolved",
      () => "rejected",
    );
  controller.abort();
  try {
    assert.equal(
      await Promise.race([
        queued,
        new Promise((resolve) => setTimeout(() => resolve("timeout"), 50)),
      ]),
      "rejected",
    );
  } finally {
    release();
    await active;
    await queued;
  }
  assert.equal(calls, 0);
  assert.equal(await scheduler.run("queued", async () => "retry"), "retry");
});
test("review: gateway overload respects the end-to-end tutor budget without late paid calls or history", async () => {
  const db = await openDatabase({ name: "review-tutor-deadline" }),
    secret = "deadline-test-secret";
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
  let calls = 0;
  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    requestBudgetMs: 900,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
    provider: {
      answer: async ({ signal }) => {
        calls++;
        await new Promise<void>((_, reject) =>
          signal!.addEventListener(
            "abort",
            () => reject(new Error("cancelled")),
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
  try {
    const responses = await Promise.all(
      Array.from({ length: 6 }, () =>
        gateway.inject({
          method: "POST",
          url: "/api/v1/tutor/help",
          headers: {
            origin: "http://localhost:5173",
            cookie: `polyglot_session=${randomUUID()}`,
          },
          payload: {
            lessonId: "en-introductions",
            question: "Help",
            locale: "en",
          },
        }),
      ),
    );
    assert.ok(
      responses.every((r) => r.statusCode === 503),
      responses.map((r) => r.statusCode).join(","),
    );
    assert.ok(calls >= 1 && calls < 6, `provider calls: ${calls}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      0,
    );
    assert.equal((await tutor.inject({ url: "/health/live" })).statusCode, 200);
  } finally {
    await gateway.close();
    await tutor.close();
    await identity.close();
    await db.close();
  }
});
