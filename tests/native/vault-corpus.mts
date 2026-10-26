import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../../packages/runtime/database.js";
import { signAssertion } from "../../packages/runtime/security.js";
import { createLegacyLearningApp } from "../fixtures/legacy-curriculum.js";
import { courses } from "../../apps/learning/content.js";
import type { VaultLesson } from "../../apps/learning/vault-lessons.js";
const manifest = JSON.parse(
  await readFile(
    new URL("../../data/vault/lessons.json", import.meta.url),
    "utf8",
  ),
) as { lessons: VaultLesson[] };
assert.ok(manifest.lessons.length > 0);
const db = await openDatabase({ name: `vault-corpus-${randomUUID()}` });
const secret = "vault-corpus-isolated-fixture";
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
const headers = { authorization: `Bearer ${signAssertion(principal, secret)}` };
const checked: Record<string, number> = {};
try {
  for (const course of courses) {
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers,
          payload: { courseId: course.id, goals: [] },
        })
      ).statusCode,
      201,
    );
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1 AND course_id=$2",
      [principal.userId, course.id],
    );
    const listing = await app.inject({
      url: `/v1/courses/${course.id}/supplemental-lessons?pageSize=1`,
      headers,
    });
    assert.equal(listing.statusCode, 200, `${course.id}: list`);
    const page = listing.json().data;
    assert.ok(page.total >= 1, `${course.id}: missing expansion`);
    assert.equal(page.items.length, 1);
    const id = page.items[0].id;
    const source = (
      await db.query<{ content: VaultLesson }>(
        "SELECT content FROM lessons WHERE id=$1",
        [id],
      )
    ).rows[0]!.content;
    const detail = await app.inject({ url: `/v1/lessons/${id}`, headers });
    assert.equal(detail.statusCode, 200, `${course.id}: detail`);
    assert.ok(detail.json().data.vocabulary.length);
    assert.ok(detail.json().data.keyWordsForWriting.length);
    assert.ok(Array.isArray(detail.json().data.targetCharacters));
    if (course.language === "zh")
      assert.ok(
        detail
          .json()
          .data.targetCharacters.every(
            (item: {
              pinyin: string;
              strokeCount: number;
              meaning: { en: string };
            }) => item.pinyin && item.strokeCount > 0 && item.meaning.en,
          ),
      );
    assert.ok(
      detail
        .json()
        .data.questions.every((question: object) => !("answer" in question)),
    );
    const issued = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: id, mode: "practice" },
    });
    assert.equal(issued.statusCode, 201, `${course.id}: issue`);
    const attemptId = issued.json().data.id;
    const submitted = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers,
      payload: {
        answers: Object.fromEntries(
          source.questions.map((question) => [question.id, question.answer]),
        ),
      },
    });
    assert.equal(submitted.statusCode, 200, `${course.id}: submit`);
    assert.equal(submitted.json().data.score, 100);
    const finished = (
      await app.inject({
        url: `/v1/courses/${course.id}/supplemental-lessons?pageSize=1`,
        headers,
      })
    ).json().data;
    assert.equal(finished.items[0].completed, true);
    const enrollment = (
      await db.query<{ completed_lessons: string[] }>(
        "SELECT completed_lessons FROM enrollments WHERE user_id=$1 AND course_id=$2",
        [principal.userId, course.id],
      )
    ).rows[0]!;
    assert.deepEqual(enrollment.completed_lessons, []);
    checked[course.id] = page.total;
  }
  console.log(
    JSON.stringify(
      {
        sourceLessons: manifest.lessons.length,
        courses: Object.keys(checked).length,
        installedLessons: Object.values(checked).reduce(
          (sum, count) => sum + count,
          0,
        ),
        checked,
        fixture:
          "in-memory PGlite; placement precondition explicitly seeded, not an end-to-end placement/device/publication claim",
      },
      null,
      2,
    ),
  );
} finally {
  await app.close();
  await db.close();
}
