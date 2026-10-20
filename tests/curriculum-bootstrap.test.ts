import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { annotatedLessons } from "../apps/learning/content.js";
import { seedLegacyLearning } from "./fixtures/legacy-learning.js";

test("a fresh installation cannot grandfather unverified seed content into published legacy releases", async () => {
  const db = await openDatabase({ name: "curriculum-fresh-install-gate" });
  try {
    const repo = await createLearningRepository(db);
    const legacy = await db.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM curriculum_releases WHERE content->>'validationPolicy'='legacy-preserved'",
    );
    assert.equal(
      legacy.rows[0]!.count,
      "0",
      "only pre-existing published courses may receive the legacy exemption",
    );
    assert.equal(
      (await repo.catalog()).length,
      0,
      "seeding drafts alone cannot replace an administrator's validated publication",
    );
    const stored = await db.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM lessons",
    );
    assert.equal(
      stored.rows[0]!.count,
      "340",
      "draft authoring data remains available to the editor",
    );
  } finally {
    await db.close();
  }
});

test("upgrading a real pre-release database pins old progress and instructor edits before adding new drafts", async () => {
  const db = await openDatabase({ name: "curriculum-existing-install-gate" });
  try {
    const original = annotatedLessons
      .filter((l) => l.courseId === "en-a1")
      .slice(0, 2);
    const edited = {
      ...structuredClone(original[1]!),
      version: 10,
      explanation: {
        ...original[1]!.explanation,
        vi: "Diễn đạt lời giới thiệu theo bản biên tập riêng.",
      },
    };
    const units = [original[0]!, edited];
    await seedLegacyLearning(db, units);
    const editorId = randomUUID();
    await db.query(
      "UPDATE lesson_revisions SET actor=$3 WHERE lesson_id=$1 AND version=$2",
      [edited.id, edited.version, editorId],
    );
    const owner = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner" as const,
    };
    const enrollmentId = randomUUID();
    await db.query(
      "INSERT INTO enrollments(id,user_id,course_id,language,completed_lessons,placement_level,goals,explanation_locale,show_pinyin) VALUES($1,$2,'en-a1','en',$3,2,$4,'zh',false)",
      [
        enrollmentId,
        owner.userId,
        JSON.stringify([units[0]!.id]),
        JSON.stringify(["conversation"]),
      ],
    );
    let repo = await createLearningRepository(db);
    const enrollment = (await repo.enrollments(owner))[0]!;
    assert.equal(enrollment.id, enrollmentId);
    assert.deepEqual(enrollment.completedLessons, [units[0]!.id]);
    assert.deepEqual(enrollment.goals, ["conversation"]);
    assert.equal(enrollment.explanationLocale, "zh");
    assert.equal(enrollment.placementLevel, 2);
    assert.equal(enrollment.showPinyin, false);
    assert.deepEqual(
      (enrollment as unknown as { requiredLessonIds: string[] })
        .requiredLessonIds,
      units.map((l) => l.id),
    );
    const frozen = await db.query<{ content: typeof edited }>(
      "SELECT v.content FROM enrollments e JOIN curriculum_release_lessons r ON r.release_id=e.release_id JOIN lesson_revisions v ON v.lesson_id=r.lesson_id AND v.version=r.lesson_version WHERE e.id=$1 ORDER BY r.ordinal",
      [enrollmentId],
    );
    assert.deepEqual(
      frozen.rows.map((r) => r.content),
      units,
    );
    const current = await db.query<{ content: typeof edited }>(
      "SELECT content FROM lessons WHERE id=$1",
      [edited.id],
    );
    assert.deepEqual(current.rows[0]!.content, edited);
    const legacy = await db.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM curriculum_releases WHERE content->>'validationPolicy'='legacy-preserved'",
    );
    assert.equal(
      legacy.rows[0]!.count,
      "1",
      "newly seeded courses do not inherit the old course's exemption",
    );
    repo = await createLearningRepository(db);
    assert.equal((await repo.course("en-a1", owner)).lessons.length, 2);
    assert.deepEqual((await repo.enrollments(owner))[0]!.completedLessons, [
      units[0]!.id,
    ]);
  } finally {
    await db.close();
  }
});
