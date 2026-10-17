import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { AppError } from "../packages/runtime/security.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { lessons } from "../apps/learning/content.js";

test("consented speaking feedback uses the saved task, owned replay/history and exam guard without fabricated pronunciation scores", async () => {
  const db = await openDatabase({ name: "speaking-feedback" });
  const secret = "speaking-feedback-test-secret";
  const lesson = lessons.find((item) => item.id === "en-a1-01")!;
  const task = lesson.unit!.tasks.find((item) => item.kind === "speaking")!;
  let exam = false,
    calls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => exam },
    speechProvider: async () => {
      calls++;
      return {
        transcript: "I is a student.",
        engine: "test-asr",
        durationSeconds: 2,
      };
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const other = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const payload = {
    requestId: randomUUID(),
    clipId: randomUUID(),
    lessonId: lesson.id,
    lessonVersion: lesson.version,
    taskId: task.id,
    wav: "test-audio",
    consent: true,
    mode: "free",
    sampleIndex: 0,
  };
  try {
    const response = await app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers,
      payload,
    });
    assert.equal(response.statusCode, 200, response.body);
    const feedback = response.json().data;
    assert.equal(feedback.transcript, "I is a student.");
    assert.equal(feedback.score, undefined);
    assert.equal(feedback.feedback.issues[0].replacement, "I am");
    assert.equal(feedback.comparison, null);
    assert.equal(feedback.taskId, task.id);
    assert.equal(
      feedback.segmentStartSeconds,
      0,
      "Legacy requests refer to the first segment",
    );
    assert.equal(calls, 1);
    const replay = await app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers,
      payload,
    });
    assert.deepEqual(replay.json().data, feedback);
    assert.equal(calls, 1);
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/tutor/speaking",
          headers,
          payload: { ...payload, wav: "changed" },
        })
      ).statusCode,
      409,
    );
    const historyUrl = `/v1/tutor/speaking/history?lessonId=${lesson.id}&lessonVersion=${lesson.version}&taskId=${task.id}`;
    assert.equal(
      (await app.inject({ method: "GET", url: historyUrl, headers })).json()
        .data.length,
      1,
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/v1/tutor/speaking/history",
          headers,
        })
      ).json().data.length,
      1,
    );
    assert.deepEqual(
      (
        await app.inject({ method: "GET", url: historyUrl, headers: other })
      ).json().data,
      [],
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/tutor/speaking",
          headers,
          payload: { ...payload, requestId: randomUUID(), lessonVersion: 999 },
        })
      ).statusCode,
      409,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/tutor/speaking",
          headers,
          payload: { ...payload, requestId: randomUUID(), consent: false },
        })
      ).statusCode,
      400,
    );
    const sampleReply = await app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers,
      payload: { ...payload, requestId: randomUUID(), mode: "sample" },
    });
    assert.equal(sampleReply.statusCode, 200);
    assert.equal(sampleReply.json().data.sample, task.model);
    assert.ok(
      sampleReply.json().data.comparison.matched <
        sampleReply.json().data.comparison.total,
    );
    assert.ok(sampleReply.json().data.comparison.missing.includes("hello"));
    assert.equal(sampleReply.json().data.score, undefined);
    const later = await app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers,
      payload: { ...payload, requestId: randomUUID(), segmentStartSeconds: 30 },
    });
    assert.equal(later.statusCode, 200, later.body);
    assert.equal(later.json().data.segmentStartSeconds, 30);
    const segments = (
      await app.inject({ method: "GET", url: historyUrl, headers })
    ).json().data;
    assert.ok(segments.some((item: any) => item.segmentStartSeconds === 0));
    assert.ok(segments.some((item: any) => item.segmentStartSeconds === 30));
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/tutor/speaking",
          headers,
          payload: { ...payload, segmentStartSeconds: 30 },
        })
      ).statusCode,
      409,
      "Replay cannot change segment identity",
    );
    const missingSample = await app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers,
      payload: {
        ...payload,
        requestId: randomUUID(),
        mode: "sample",
        sampleIndex: 100,
      },
    });
    assert.equal(missingSample.statusCode, 400);
    exam = true;
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/tutor/speaking",
          headers,
          payload,
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (await app.inject({ method: "GET", url: historyUrl, headers }))
        .statusCode,
      403,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
test("failed speech recognition also expires old rate buckets instead of accumulating them forever", async () => {
  const db = await openDatabase({ name: "speech-expiry" }),
    secret = "speech-expiry-test-secret",
    userId = randomUUID();
  const lesson = lessons.find((item) => item.id === "en-a1-01")!,
    task = lesson.unit!.tasks.find((item) => item.kind === "speaking")!;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => false },
    speechProvider: async () => {
      throw new AppError(422, "SPEECH_UNCERTAIN", "No speech");
    },
  });
  try {
    await db.query(
      "INSERT INTO tutor_speaking_rate(user_id,bucket,count) VALUES($1,clock_timestamp()-interval '1 day',10)",
      [userId],
    );
    const response = await app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers: {
        authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
      },
      payload: {
        requestId: randomUUID(),
        clipId: randomUUID(),
        lessonId: lesson.id,
        lessonVersion: lesson.version,
        taskId: task.id,
        wav: "test",
        consent: true,
        mode: "free",
        sampleIndex: 0,
      },
    });
    assert.equal(response.statusCode, 422);
    assert.equal(
      (
        await db.query(
          "SELECT * FROM tutor_speaking_rate WHERE bucket<clock_timestamp()-interval '2 minutes'",
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (await db.query("SELECT * FROM tutor_speaking")).rows.length,
      0,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
test("speech processing bounds admission per account and globally, then allows owned replay after the server-minute quota", async () => {
  const db = await openDatabase({ name: "speaking-admission" }),
    secret = "speaking-admission-test-secret";
  const lesson = lessons.find((item) => item.id === "en-a1-01")!,
    task = lesson.unit!.tasks.find((item) => item.kind === "speaking")!;
  let release!: () => void,
    entered!: () => void,
    calls = 0;
  const gate = new Promise<void>((resolve) => {
      release = resolve;
    }),
    started = new Promise<void>((resolve) => {
      entered = resolve;
    });
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => false },
    speechProvider: async () => {
      calls++;
      entered();
      await gate;
      return {
        transcript: "I am a student.",
        engine: "test-asr",
        durationSeconds: 2,
      };
    },
  });
  const owner = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const payload = {
    requestId: randomUUID(),
    clipId: randomUUID(),
    lessonId: lesson.id,
    lessonVersion: lesson.version,
    taskId: task.id,
    wav: "test-audio",
    consent: true,
    mode: "free",
    sampleIndex: 0,
  };
  const send = (headers = owner, requestId = randomUUID()) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/speaking",
      headers,
      payload: { ...payload, requestId },
    });
  try {
    const original = send(owner, payload.requestId);
    await started;
    const duplicate = await send(owner, payload.requestId);
    assert.equal(duplicate.statusCode, 429);
    assert.equal(duplicate.json().error.code, "HELP_PENDING");
    const queued = Array.from({ length: 5 }, () =>
      send({
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
      }),
    );
    const overflow = await Promise.race(queued);
    assert.equal(overflow.statusCode, 429);
    assert.equal(overflow.json().error.code, "HELP_BUSY");
    release();
    const initial = await original;
    assert.equal(initial.statusCode, 200);
    assert.deepEqual(
      (await Promise.all(queued)).map((r) => r.statusCode).sort(),
      [200, 200, 200, 200, 429],
    );
    for (let i = 0; i < 9; i++) assert.equal((await send()).statusCode, 200);
    const limited = await send();
    assert.equal(limited.statusCode, 429);
    assert.equal(limited.json().error.code, "SPEECH_RATE");
    const replay = await send(owner, payload.requestId);
    assert.equal(replay.statusCode, 200);
    assert.deepEqual(replay.json().data, initial.json().data);
    assert.equal(calls, 14);
  } finally {
    release();
    await app.close();
    await db.close();
  }
});
