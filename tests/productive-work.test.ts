import { preserveExistingCurricula } from "../apps/learning/curriculum-releases.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { lessons } from "../apps/learning/content.js";
import type { LearningUnit } from "../packages/contracts/learning-unit.js";

const l = { vi: "Tự giới thiệu", en: "Introduce yourself", zh: "介绍自己" };
const unit: LearningUnit = {
  band: "A1",
  objectives: [l, l],
  readingTranslation: l,
  teachingPoints: [
    {
      title: l,
      explanation: l,
      examples: [{ text: "I am Mina.", translation: l }],
    },
  ],
  pronunciation: [{ text: "student", guide: l }],
  tasks: [
    {
      id: "write",
      kind: "writing",
      prompt: l,
      model: "Hello. I am Mina.",
      minLength: 5,
      maxLength: 50,
      lengthUnit: "words",
      rubric: [l, l, l],
    },
    {
      id: "speak",
      kind: "speaking",
      prompt: l,
      model: "Hello. I am Mina.",
      minLength: 5,
      maxLength: 50,
      lengthUnit: "words",
      rubric: [l, l, l],
    },
  ],
  review: [l, l],
  sources: [{ title: "CEFR", url: "https://www.coe.int/" }],
};

test("productive save quotas use server UTC days across session time zones and replay at the limit", async () => {
  const db = await openDatabase({ name: "productive-work-utc" });
  const secret = "productive-work-utc-test-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const lesson = lessons.find((item) => item.id === "en-a1-01")!;
  const task = lesson.unit!.tasks.find((item) => item.kind === "writing")!;
  try {
    const epoch = (
      await db.query<{ epoch: number }>(
        "SELECT extract(epoch FROM now())::double precision AS epoch",
      )
    ).rows[0]!.epoch;
    const now = new Date(epoch * 1000);
    const utcStart = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    );
    for (const timezone of ["Pacific/Kiritimati", "Etc/GMT+12"]) {
      await db.query("SELECT set_config('TimeZone',$1,false)", [timezone]);
      for (const today of [false, true]) {
        const userId = randomUUID();
        const headers = {
          authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
        };
        await app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers,
          payload: { courseId: "en-a1", goals: [] },
        });
        await db.query(
          "UPDATE enrollments SET placement_level=1 WHERE user_id=$1 AND course_id='en-a1'",
          [userId],
        );
        const seed = async (amount: number, timestamp: number) =>
          db.query(
            `INSERT INTO learning_work_commands(user_id,request_id,payload_hash,result,created_at)
             SELECT $1,value::uuid,'quota-seed','{}'::jsonb,$3::timestamptz
             FROM jsonb_array_elements_text($2::jsonb)`,
            [
              userId,
              JSON.stringify(
                Array.from({ length: amount }, () => randomUUID()),
              ),
              new Date(timestamp).toISOString(),
            ],
          );
        await seed(500, today ? utcStart : utcStart - 6 * 3600000);
        const payload = {
          requestId: randomUUID(),
          lessonId: lesson.id,
          lessonVersion: lesson.version,
          taskId: task.id,
          expectedRevision: 0,
          text: "My own writing draft for today.",
          checks: [],
          action: "save",
        };
        const reply = await app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload,
        });
        assert.equal(
          reply.statusCode,
          today ? 429 : 200,
          `${timezone}: ${today ? "today" : "yesterday"} UTC commands`,
        );
        if (today) {
          assert.equal(reply.json().error.code, "WORK_SAVE_LIMIT");
        } else {
          await seed(499, utcStart);
          const replay = await app.inject({
            method: "POST",
            url: "/v1/work",
            headers,
            payload,
          });
          assert.equal(replay.statusCode, 200);
          assert.deepEqual(replay.json().data, reply.json().data);
          const extra = await app.inject({
            method: "POST",
            url: "/v1/work",
            headers,
            payload: {
              ...payload,
              requestId: randomUUID(),
              expectedRevision: 1,
            },
          });
          assert.equal(
            extra.statusCode,
            429,
            `${timezone}: new command beyond UTC quota`,
          );
        }
      }
    }
  } finally {
    await app.close();
    await db.close();
  }
});

test("productive work preserves private versioned drafts and deduplicates retries with optimistic concurrency", async () => {
  const db = await openDatabase({ name: "productive-work" });
  const secret = "productive-work-test-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const other = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const payload = {
    requestId: randomUUID(),
    lessonId: "qa-productive-intro",
    lessonVersion: 2,
    taskId: "write",
    expectedRevision: 0,
    text: "Hello. I am Mina.",
    checks: [],
    action: "save",
  };
  try {
    // Trusted legacy fixture: publish a distinct snapshot instead of mutating a released lesson.
    await db.query(
      "INSERT INTO courses(id,language,content) SELECT $1,'en',jsonb_set(content,'{id}',to_jsonb($1::text)) FROM courses WHERE id='en-everyday'",
      ["qa-productive-course"],
    );
    await db.query(
      "INSERT INTO lessons(id,course_id,version,content) VALUES($1,$2,2,$3)",
      [
        payload.lessonId,
        "qa-productive-course",
        JSON.stringify({
          ...lessons[0]!,
          id: payload.lessonId,
          courseId: "qa-productive-course",
          version: 2,
          unit,
        }),
      ],
    );
    await db.transaction(preserveExistingCurricula);
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "qa-productive-course", goals: [] },
    });
    const placement = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "qa-productive-course" },
      })
    ).json().data;
    const bank = lessons.flatMap((lesson) => lesson.questions);
    await app.inject({
      method: "POST",
      url: `/v1/attempts/${placement.id}/submit`,
      headers,
      payload: {
        answers: Object.fromEntries(
          placement.questions.map((question: { id: string }) => [
            question.id,
            bank.find((q) => q.id === question.id)!.answer,
          ]),
        ),
      },
    });
    const replies = await Promise.all(
      [1, 2, 3].map(() =>
        app.inject({ method: "POST", url: "/v1/work", headers, payload }),
      ),
    );
    for (const reply of replies) {
      assert.equal(reply.statusCode, 200);
      assert.equal(reply.json().data.revision, 1);
      assert.equal(reply.json().data.status, "draft");
      assert.equal(reply.json().data.score, undefined);
    }
    const own = (
      await app.inject({
        method: "GET",
        url: "/v1/work?lessonId=qa-productive-intro",
        headers,
      })
    ).json().data;
    assert.equal(own.length, 1);
    assert.equal(own[0].text, payload.text);
    assert.equal(own[0].lessonVersion, 2);
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/v1/work?lessonId=qa-productive-intro",
          headers: other,
        })
      ).json().data.length,
      0,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload: { ...payload, text: "Changed replay" },
        })
      ).statusCode,
      409,
    );
    const edits = await Promise.all(
      ["First tab", "Second tab"].map((text) =>
        app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload: {
            ...payload,
            requestId: randomUUID(),
            expectedRevision: 1,
            text,
          },
        }),
      ),
    );
    assert.deepEqual(edits.map((reply) => reply.statusCode).sort(), [200, 409]);
    assert.equal(
      (await db.query("SELECT * FROM learning_work WHERE user_id=$1", [userId]))
        .rows.length,
      1,
    );
    assert.equal(
      (
        await db.query(
          "SELECT * FROM learning_work_commands WHERE user_id=$1",
          [userId],
        )
      ).rows.length,
      2,
    );
    const submission = {
      ...payload,
      requestId: randomUUID(),
      expectedRevision: 2,
      text: "Hello. I am Mina, a new student.",
      action: "submit",
    };
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload: { ...submission, text: "Too short" },
        })
      ).statusCode,
      422,
    );
    const submitted = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: submission,
    });
    assert.equal(submitted.statusCode, 200);
    assert.equal(submitted.json().data.status, "submitted");
    assert.equal(submitted.json().data.feedback?.engine, "checks-v1");
    assert.equal(submitted.json().data.feedback?.inputRevision, 3);
    assert.equal(submitted.json().data.feedback?.model, unit.tasks[0]!.model);
    const reviewed = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: {
        ...submission,
        requestId: randomUUID(),
        expectedRevision: 3,
        checks: [true, false, true],
        action: "self-review",
      },
    });
    assert.equal(reviewed.statusCode, 200);
    assert.equal(reviewed.json().data.status, "self-reviewed");
    assert.equal(reviewed.json().data.score, undefined);
    assert.deepEqual(
      reviewed.json().data.feedback,
      submitted.json().data.feedback,
    );
    assert.deepEqual(reviewed.json().data.checks, [true, false, true]);
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers: other,
          payload: { ...payload, requestId: randomUUID() },
        })
      ).statusCode,
      409,
    );
    const history = (
      await app.inject({ method: "GET", url: "/v1/work/history", headers })
    ).json().data;
    assert.equal(history.length, 1);
    assert.equal(history[0].text, undefined);
    assert.deepEqual(history[0].feedback, submitted.json().data.feedback);
    const corrected = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: {
        ...submission,
        requestId: randomUUID(),
        expectedRevision: 4,
        text: "Hello. I is a student. She are a teacher.",
      },
    });
    assert.equal(corrected.statusCode, 200);
    assert.deepEqual(
      corrected
        .json()
        .data.feedback.issues.map(
          (item: { replacement: string }) => item.replacement,
        ),
      ["I am", "She is"],
    );
    const feedbackUrl = `/v1/work/${corrected.json().data.id}/feedback`;
    const feedbackHistory = (
      await app.inject({ method: "GET", url: feedbackUrl, headers })
    ).json().data;
    assert.equal(feedbackHistory.length, 2);
    assert.equal(feedbackHistory[1].inputRevision, 3);
    assert.deepEqual(
      (
        await app.inject({ method: "GET", url: feedbackUrl, headers: other })
      ).json().data,
      [],
    );
    const plan = (
      await app.inject({ method: "GET", url: "/v1/study-plan", headers })
    ).json().data;
    assert.equal(plan.enrollments[0].practice[0].lessonId, payload.lessonId);
    assert.equal(plan.enrollments[0].practice[0].issues[0].code, "subject-be");
    assert.equal(plan.enrollments[0].practice[0].score, undefined);
    const laterDraft = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: {
        ...submission,
        requestId: randomUUID(),
        expectedRevision: 5,
        action: "save",
        text: "Hello. I am Mina.",
      },
    });
    assert.equal(laterDraft.statusCode, 200);
    assert.equal(laterDraft.json().data.feedback, null);
    const draftPlan = (
      await app.inject({ method: "GET", url: "/v1/study-plan", headers })
    ).json().data;
    assert.equal(
      draftPlan.enrollments[0].practice[0]?.issues[0].code,
      "subject-be",
    );
    const replay = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: submission,
    });
    assert.deepEqual(replay.json().data, submitted.json().data);
  } finally {
    await app.close();
    await db.close();
  }
});
