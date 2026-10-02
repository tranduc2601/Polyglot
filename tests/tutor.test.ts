import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { publicLesson, lessons } from "../apps/learning/content.js";
const secret = "tutor-test-secret";
const headers = () => ({
  authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
});
test("tutor: exam hints fail closed, outages return attributed curriculum, history belongs to one account", async () => {
  const { createTutorApp } = await import("../apps/tutor/app.js");
  const db = await openDatabase({ name: "tutor" });
  let exam = false;
  const app = await createTutorApp({
    authorize: async (p) => p,
    db,
    secret,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => exam,
    },
    provider: {
      answer: async () => {
        throw new Error("provider offline");
      },
    },
  });
  const own = headers(),
    other = headers();
  try {
    const help = await app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers: own,
      payload: {
        lessonId: "en-introductions",
        question: "Tôi không hiểu I am a student",
        locale: "vi",
      },
    });
    assert.equal(help.statusCode, 200);
    assert.equal(help.json().data.source, "curriculum");
    assert.match(help.json().data.answer, /I am/);
    assert.equal(help.json().data.liveAI, false);
    assert.equal(
      (await app.inject({ url: "/v1/tutor/history", headers: other })).json()
        .data.length,
      0,
    );
    exam = true;
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/tutor/help",
          headers: own,
          payload: {
            lessonId: "en-introductions",
            question: "answer please",
            locale: "en",
          },
        })
      ).statusCode,
      403,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
test("tutor scheduler: one pending request per account prevents flooding and releases capacity on failure", async () => {
  const { FairScheduler } = await import("../apps/tutor/scheduler.js");
  const scheduler = new FairScheduler(1, 2);
  let release!: () => void;
  const slow = scheduler.run(
    "a",
    () =>
      new Promise<string>((resolve) => {
        release = () => resolve("a");
      }),
  );
  const second = scheduler.run("b", async () => {
    throw new Error("failure");
  });
  const rejected = second.catch((error) => error.message);
  await assert.rejects(
    scheduler.run("a", async () => ""),
    /already pending/,
  );
  release();
  assert.equal(await slow, "a");
  assert.equal(await rejected, "failure");
  assert.equal(await scheduler.run("c", async () => "c"), "c");
});
test("library: private URLs rejected and saved resource is owned and downloadable with attribution", async () => {
  const { createTutorApp } = await import("../apps/tutor/app.js");
  const db = await openDatabase({ name: "library" });
  const app = await createTutorApp({
    authorize: async (p) => p,
    db,
    secret,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  const own = headers(),
    other = headers();
  try {
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/library/save",
          headers: own,
          payload: { url: "http://127.0.0.1/secrets" },
        })
      ).statusCode,
      400,
    );
    const save = await app.inject({
      method: "POST",
      url: "/v1/library/save",
      headers: own,
      payload: { resourceId: "local-en-foundation" },
    });
    assert.equal(save.statusCode, 201);
    const id = save.json().data.id;
    const download = await app.inject({
      url: `/v1/library/${id}/download`,
      headers: own,
    });
    assert.equal(download.statusCode, 200);
    assert.ok(download.json().data.content.includes("student"));
    assert.equal(
      (await app.inject({ url: `/v1/library/${id}/download`, headers: other }))
        .statusCode,
      404,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
