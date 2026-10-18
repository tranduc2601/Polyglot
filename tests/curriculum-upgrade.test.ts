import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningApp } from "../apps/learning/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { lessons } from "../apps/learning/content.js";
import { recordedCurriculum } from "./fixtures/recorded-curriculum.js";
import type { PublishCurriculumRelease } from "../packages/contracts/curriculum-release.js";

test("curriculum upgrade: explicit owner consent carries unchanged credit once, retains old history and blocks active or stale attempts", async () => {
  const db = await openDatabase({
      name: "curriculum-upgrade",
      postgresUrl: process.env.CORE_CURRICULUM_UPGRADE_TEST_URL,
    }),
    secret = "curriculum-upgrade-integration";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  try {
    const repo = await createLearningRepository(db);
    const preview = (repo as any).curriculumUpgradePreview,
      upgrade = (repo as any).upgradeCurriculum;
    assert.equal(
      typeof preview,
      "function",
      "learners need an owned preview before changing curriculum",
    );
    assert.equal(
      typeof upgrade,
      "function",
      "publication must not silently change enrolled progress",
    );
    const admin = {
      userId: randomUUID(),
      role: "admin" as const,
      sessionId: randomUUID(),
    };
    const owner = { ...admin, userId: randomUUID(), role: "learner" as const };
    const stranger = { ...owner, userId: randomUUID() };
    const { course, units } = recordedCurriculum("qa-upgrade");
    await repo.addCourse(admin, course);
    for (const unit of units) await repo.saveLesson(admin, unit.id, 0, unit);
    const base: PublishCurriculumRelease = {
      requestId: randomUUID(),
      expectedHeadRevision: 0,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      lessonVersions: Object.fromEntries(units.map((l) => [l.id, 1])),
      frameworkRef: {
        examFamily: "custom",
        version: "fixture-1",
        sourceUrl:
          "https://www.coe.int/en/web/common-european-framework-reference-languages",
        targetBand: "Mixed test fixtures; no proficiency claim",
      },
      blueprintRef: "fixture-blueprint-1",
    };
    const releaseA = await repo.publishCurriculumRelease(
      admin,
      course.id,
      base,
    );
    const enrollment = await repo.enroll(owner, {
      courseId: course.id,
      goals: ["conversation"],
    });
    assert.equal((enrollment as any).curriculumRevision, 1);
    const first = units[0]!,
      last = units.at(-1)!;
    await db.query(
      "UPDATE enrollments SET placement_level=1,completed_lessons=$2 WHERE id=$1",
      [enrollment.id, JSON.stringify([first.id, last.id])],
    );
    const submitted = await repo.issue(owner, {
      lessonId: first.id,
      mode: "practice",
    });
    const grade = await repo.submit(
      owner,
      submitted.id,
      Object.fromEntries(first.questions.map((q) => [q.id, q.answer])),
    );
    assert.equal(grade.score, 100);

    await repo.saveLesson(admin, first.id, 1, {
      ...first,
      unit: {
        ...first.unit!,
        objectives: [
          ...first.unit!.objectives,
          {
            vi: "Áp dụng thêm một mục tiêu học mới.",
            en: "Apply an additional learning objective.",
            zh: "运用一个新增的学习目标。",
          },
        ],
      },
    });
    await repo.saveLesson(admin, last.id, 1, {
      ...last,
      provenance: {
        kind: "original",
        revision: "fixture-metadata-2",
        reviewedLocales: ["vi", "en", "zh"],
      },
    });
    const added = {
      ...structuredClone(lessons.find((l) => l.id === "en-b1-06")!),
      id: "qa-upgrade-new",
      courseId: course.id,
      position: 21,
      provenance: {
        kind: "original" as const,
        revision: "fixture-2",
        reviewedLocales: ["vi", "en", "zh"],
      },
    };
    await repo.saveLesson(admin, added.id, 0, added);
    const releaseB = await repo.publishCurriculumRelease(admin, course.id, {
      ...base,
      requestId: randomUUID(),
      expectedHeadRevision: 1,
      requiredLessonIds: [...base.requiredLessonIds, added.id],
      lessonVersions: {
        ...base.lessonVersions,
        [first.id]: 2,
        [last.id]: 2,
        [added.id]: 1,
      },
    });
    const planned = await preview(owner, enrollment.id);
    assert.equal(planned.canUpgrade, true);
    assert.equal(planned.currentRelease.id, releaseA.release.id);
    assert.equal(planned.targetRelease.id, releaseB.release.id);
    assert.deepEqual(planned.carriedCompletedLessonIds, [last.id]);
    assert.deepEqual(planned.needsReviewLessonIds, [first.id]);
    assert.deepEqual(planned.newRequiredLessonIds, [added.id]);
    assert.equal((await repo.course(course.id, owner)).lessonCount, 20);
    assert.equal(
      (await repo.enrollments(owner))[0]!.completedLessons.length,
      2,
    );
    await assert.rejects(
      preview(stranger, enrollment.id),
      (e: any) => e.status === 404,
    );
    const command = {
      requestId: randomUUID(),
      fromReleaseId: releaseA.release.id,
      targetReleaseId: releaseB.release.id,
      expectedEnrollmentRevision: 1,
    };
    await assert.rejects(
      upgrade(stranger, enrollment.id, command),
      (e: any) => e.status === 404,
    );
    const active = await repo.issue(owner, {
      lessonId: first.id,
      mode: "practice",
    });
    await assert.rejects(
      upgrade(owner, enrollment.id, command),
      (e: any) => e.code === "UPGRADE_ACTIVE_ATTEMPT",
    );
    assert.equal(
      (await repo.enrollments(owner))[0]!.releaseId,
      releaseA.release.id,
    );
    await repo.cancelAttempt(owner, active.id);
    const expired = randomUUID();
    await db.query(
      "INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at) VALUES($1,$2,$3,$4,'en','practice',$5,now()-interval '1 minute')",
      [
        expired,
        owner.userId,
        course.id,
        first.id,
        JSON.stringify({ ...first, version: 1 }),
      ],
    );
    const before = (
      await db.query(
        "SELECT (SELECT count(*) FROM activity_events) AS activities,(SELECT count(*) FROM learning_results) AS results,(SELECT count(*) FROM daily_credits) AS credits",
      )
    ).rows[0];
    assert.equal(Number(before!.activities), 1);
    assert.equal(Number(before!.results), 1);
    assert.equal(Number(before!.credits), 1);
    const ownerHeaders = {
      authorization: `Bearer ${signAssertion(owner, secret)}`,
    };
    const [a, http] = await Promise.all([
      upgrade(owner, enrollment.id, command),
      app.inject({
        method: "POST",
        url: `/v1/enrollments/${enrollment.id}/curriculum-upgrade`,
        headers: ownerHeaders,
        payload: command,
      }),
    ]);
    assert.equal(http.statusCode, 200, http.body);
    const b = http.json().data;
    assert.deepEqual(a, b);
    assert.equal(a.toReleaseId, releaseB.release.id);
    assert.equal(a.enrollmentRevision, 2);
    assert.deepEqual(a.carriedCompletedLessonIds, [last.id]);
    assert.deepEqual(await upgrade(owner, enrollment.id, command), a);
    const current = (await repo.enrollments(owner))[0]!;
    assert.equal(current.releaseId, releaseB.release.id);
    assert.equal((current as any).curriculumRevision, 2);
    assert.deepEqual(current.completedLessons, [last.id]);
    assert.equal(current.goals[0], "conversation");
    assert.equal(current.placementLevel, 1);
    assert.equal((await repo.course(course.id, owner)).lessonCount, 21);
    const records = (
      await db.query<any>(
        "SELECT * FROM curriculum_upgrades WHERE enrollment_id=$1",
        [enrollment.id],
      )
    ).rows;
    assert.equal(records.length, 1);
    assert.deepEqual(records[0].from_completed, [first.id, last.id]);
    const history = await app.inject({
      url: `/v1/enrollments/${enrollment.id}/curriculum-upgrade/history`,
      headers: ownerHeaders,
    });
    assert.equal(history.statusCode, 200, history.body);
    assert.equal(history.json().data.items.length, 1);
    assert.equal(history.json().data.items[0].fromRequiredCount, 20);
    assert.equal(history.json().data.items[0].fromCompletedRequiredCount, 2);
    assert.equal(history.json().data.items[0].carriedRequiredCount, 1);
    assert.equal(history.json().data.nextBeforeRevision, null);
    assert.equal(
      (
        await app.inject({
          url: `/v1/enrollments/${enrollment.id}/curriculum-upgrade/history?beforeRevision=2`,
          headers: ownerHeaders,
        })
      ).json().data.items.length,
      0,
    );

    assert.equal(
      (
        await db.query<{ cancelled_at: Date | null }>(
          "SELECT cancelled_at FROM learning_attempts WHERE id=$1",
          [expired],
        )
      ).rows[0]!.cancelled_at !== null,
      true,
    );
    await assert.rejects(
      repo.submit(owner, expired, {}),
      (e: any) => e.code === "ATTEMPT_CANCELLED",
    );
    const after = (
      await db.query(
        "SELECT (SELECT count(*) FROM activity_events) AS activities,(SELECT count(*) FROM learning_results) AS results,(SELECT count(*) FROM daily_credits) AS credits",
      )
    ).rows[0];
    assert.deepEqual(
      after,
      before,
      "curriculum migration must not grant an activity, result or streak credit",
    );
    await assert.rejects(
      upgrade(owner, enrollment.id, {
        ...command,
        targetReleaseId: releaseA.release.id,
      }),
      (e: any) => e.code === "UPGRADE_REPLAY_MISMATCH",
    );
    await assert.rejects(
      upgrade(owner, enrollment.id, { ...command, requestId: randomUUID() }),
      (e: any) => e.code === "ENROLLMENT_RELEASE_CONFLICT",
    );
    await repo.rollbackCurriculumRelease(admin, course.id, {
      requestId: randomUUID(),
      expectedHeadRevision: 2,
      releaseId: releaseA.release.id,
    });
    assert.equal((await preview(owner, enrollment.id)).canUpgrade, false);
    assert.equal(
      (await repo.enrollments(owner))[0]!.releaseId,
      releaseB.release.id,
    );
    await assert.rejects(
      db.query(
        "UPDATE curriculum_upgrades SET from_completed='[]'::jsonb WHERE enrollment_id=$1",
        [enrollment.id],
      ),
      /immutable/i,
    );
    await assert.rejects(
      db.query("DELETE FROM curriculum_upgrades WHERE enrollment_id=$1", [
        enrollment.id,
      ]),
      /immutable/i,
    );
    await db.query("DELETE FROM enrollments WHERE id=$1", [enrollment.id]);
    assert.equal(
      (
        await db.query(
          "SELECT id FROM curriculum_upgrades WHERE enrollment_id=$1",
          [enrollment.id],
        )
      ).rows.length,
      0,
      "parent erasure can cascade without allowing direct history edits",
    );
  } finally {
    await app.close();
    await db.close();
  }
});
