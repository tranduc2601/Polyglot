import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { courses, lessons } from "../apps/learning/content.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningRepository as createLearningRepository } from "./fixtures/legacy-curriculum.js";
test("complete authored courses are additive and retain the seven original published lessons", () => {
  assert.deepEqual(
    lessons.slice(0, 7).map((lesson) => lesson.id),
    [
      "en-introductions",
      "en-greetings",
      "en-routine",
      "en-questions",
      "zh-greetings",
      "zh-identity",
      "zh-characters",
    ],
  );
  for (const id of ["en-a1", "en-a2", "en-b1", "en-b2", "en-c1", "en-c2"]) {
    const course = courses.find((item) => item.id === id);
    assert.ok(course, `${id} not integrated`);
    assert.equal(course.lessonCount, 20);
    assert.equal(lessons.filter((item) => item.courseId === id).length, 20);
  }
  for (const id of [
    "zh-1",
    "zh-2",
    "zh-3",
    "zh-4",
    "zh-5",
    "zh-6",
    "zh-7",
    "zh-8",
    "zh-9",
  ]) {
    assert.equal(courses.find((item) => item.id === id)?.lessonCount, 20);
    assert.equal(lessons.filter((item) => item.courseId === id).length, 20);
  }
  assert.equal(
    new Set(lessons.map((lesson) => lesson.id)).size,
    lessons.length,
  );
});
test("legacy snapshots retain immutable revisions and small summaries, and exam passages omit teaching models", async () => {
  const db = await openDatabase({ name: "curriculum-integration" }),
    secret = "curriculum-integration-test-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  try {
    const catalog = await app.inject({ url: "/v1/courses/en-a1", headers });
    assert.equal(catalog.statusCode, 200);
    assert.equal(catalog.json().data.lessons.length, 12);
    const summary = catalog.json().data.lessons[0];
    assert.equal(summary.unit, undefined);
    assert.equal(summary.questions, undefined);
    assert.equal(summary.text, undefined);
    assert.equal(
      summary.version,
      lessons.find((item) => item.id === "en-a1-01")!.version,
    );
    assert.ok(catalog.rawPayload.length < 10000);
    const lesson = (
      await app.inject({ url: "/v1/lessons/en-a1-01", headers })
    ).json().data;
    assert.ok(
      lesson.unit.tasks.some(
        (task: { kind: string }) => task.kind === "writing",
      ),
    );
    assert.equal(
      (
        await db.query(
          "SELECT content FROM lesson_revisions WHERE lesson_id='en-a1-01' AND version=1",
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query(
          "SELECT content FROM lesson_revisions WHERE lesson_id='en-introductions' AND version=1",
        )
      ).rows.length,
      1,
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE course_id='en-a1'",
    );
    const issued = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: "en-a1-01", mode: "exam" },
    });
    assert.equal(issued.statusCode, 201);
    const attempt = issued.json().data;
    assert.equal(attempt.passages.length, 1);
    assert.equal(attempt.passages[0].text, lesson.text);
    assert.equal(attempt.unit, undefined);
    assert.equal(attempt.explanation, undefined);
    for (const question of attempt.questions) {
      assert.equal(question.answer, undefined);
      assert.equal(question.feedback, undefined);
      assert.equal(question.passageId, attempt.passages[0].id);
    }
    const editorVersion = lesson.version + 1;
    await db.query(
      "UPDATE lessons SET version=$2,content=$1 WHERE id='en-a1-01'",
      [
        JSON.stringify({
          ...lessons.find((item) => item.id === "en-a1-01")!,
          version: editorVersion,
          text: "An editor's newly published passage.",
        }),
        editorVersion,
      ],
    );
    await createLearningRepository(db);
    const revisions = (
      await db.query<{ version: number; content: { text: string } }>(
        "SELECT version,content FROM lesson_revisions WHERE lesson_id='en-a1-01' ORDER BY version",
      )
    ).rows;
    assert.equal(revisions.length, editorVersion);
    assert.equal(revisions[0]!.content.text, lesson.text);
    assert.equal(
      revisions.at(-1)!.content.text,
      "An editor's newly published passage.",
    );
    assert.deepEqual(
      revisions[lesson.version - 1]!.content,
      lessons.find((item) => item.id === "en-a1-01"),
    );
    const oldWork = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: {
        requestId: randomUUID(),
        lessonId: lesson.id,
        lessonVersion: lesson.version,
        taskId: lesson.unit.tasks[0].id,
        expectedRevision: 0,
        text: "My draft on the original task.",
        checks: [],
        action: "save",
      },
    });
    assert.equal(oldWork.statusCode, 200);
    assert.equal(oldWork.json().data.lessonVersion, lesson.version);
  } finally {
    await app.close();
    await db.close();
  }
});
