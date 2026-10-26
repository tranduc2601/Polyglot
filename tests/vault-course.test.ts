import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { installVaultLessons } from "../apps/learning/vault-lessons.js";
import { lessons } from "../apps/learning/content.js";

test("vault course expansion is playable, versioned, optional and preserves the enrolled release", async () => {
  const db = await openDatabase({ name: `vault-course-${randomUUID()}` });
  const secret = "vault-course-test-secret";
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const principal = {
    userId: randomUUID(),
    role: "learner" as const,
    sessionId: randomUUID(),
  };
  const headers = {
    authorization: `Bearer ${signAssertion(principal, secret)}`,
  };
  try {
    const original = lessons.find(
      (lesson) => lesson.id === "en-introductions",
    )!;
    const extra = {
      ...structuredClone(original),
      version: 1,
      id: "vault-en-everyday-source-0123456789",
      vaultSource: {
        sourceHash: "a".repeat(64),
        sourcePath: "packaged.md",
        resourceId: "vault-012345678901234567890123",
        originalUnit: "EN-A1-01",
      },
    };
    extra.questions = extra.questions.map((question, i) => ({
      ...question,
      id: `${extra.id}-q${i}`,
      ...(question.options
        ? {
            options: [
              ...question.options,
              ...Array.from(
                { length: 4 - question.options.length },
                (_, n) => `Other option ${n}`,
              ),
            ],
          }
        : {}),
    }));
    await installVaultLessons(db, [extra]);
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: original.courseId, goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1",
      [principal.userId],
    );
    const before = (
      await db.query(
        "SELECT release_id,completed_lessons FROM enrollments WHERE user_id=$1",
        [principal.userId],
      )
    ).rows[0];
    const list = await app.inject({
      url: `/v1/courses/${original.courseId}/supplemental-lessons?pageSize=1`,
      headers,
    });
    assert.equal(list.statusCode, 200);
    assert.ok(list.json().data.total >= 1);
    assert.equal(list.json().data.items.length, 1);
    const course = (
      await app.inject({ url: `/v1/courses/${original.courseId}`, headers })
    ).json().data;
    assert.ok(course.supplementalLessonCount >= 1);
    assert.ok(!course.release.requiredLessonIds.includes(extra.id));
    const detail = await app.inject({
      url: `/v1/lessons/${extra.id}`,
      headers,
    });
    assert.equal(detail.statusCode, 200);
    assert.equal(detail.json().data.text, extra.text);
    assert.ok(
      detail
        .json()
        .data.questions.every(
          (question: Record<string, unknown>) => !("answer" in question),
        ),
    );
    const issue = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: extra.id, mode: "practice" },
    });
    assert.equal(issue.statusCode, 201);
    const attemptId = issue.json().data.id;
    const payload = {
      answers: Object.fromEntries(
        extra.questions.map((question) => [question.id, question.answer]),
      ),
    };
    const result = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers,
      payload,
    });
    assert.equal(result.statusCode, 200);
    assert.equal(result.json().data.score, 100);
    const replay = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers,
      payload,
    });
    assert.deepEqual(replay.json().data, result.json().data);
    const after = (
      await db.query(
        "SELECT release_id,completed_lessons FROM enrollments WHERE user_id=$1",
        [principal.userId],
      )
    ).rows[0]!;
    assert.equal(after.release_id, before!.release_id);
    assert.ok(!(after.completed_lessons as string[]).includes(extra.id));
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM vault_lesson_completions WHERE user_id=$1 AND lesson_id=$2",
          [principal.userId, extra.id],
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query("SELECT 1 FROM activity_events WHERE attempt_id=$1", [
          attemptId,
        ])
      ).rows.length,
      1,
    );
    const owned = await app.inject({
      url: `/v1/lessons/${extra.id}/versions/1`,
      headers,
    });
    assert.equal(owned.statusCode, 200);
  } finally {
    await app.close();
    await db.close();
  }
});
