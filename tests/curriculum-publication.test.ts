import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { courses, lessons } from "../apps/learning/content.js";
import type { ContentLesson } from "../apps/learning/content.js";

test("curriculum publication: admin validates twenty complete units and real media; retries commit once and stale editors cannot replace a release", async () => {
  const db = await openDatabase({ name: "curriculum-publication" });
  try {
    const repo = await createLearningRepository(db);
    const publish = (repo as any).publishCurriculumRelease;
    assert.equal(
      typeof publish,
      "function",
      "a validated release must be explicitly published, not exposed by saving drafts",
    );
    const admin = {
      userId: randomUUID(),
      role: "admin" as const,
      sessionId: randomUUID(),
    };
    const course = {
      ...courses.find((c) => c.id === "en-a1")!,
      id: "qa-release-course",
      level: "Fixture collection",
      lessonCount: 20,
    };
    await repo.addCourse(admin, course);
    const units: ContentLesson[] = lessons
      .filter((l) =>
        new Set([
          "en-greetings",
          "en-a1-04",
          "en-a1-05",
          "en-a1-06",
          "en-a1-08",
          "en-a1-10",
          "en-a1-12",
          "en-a2-01",
          "en-a2-02",
          "en-a2-03",
          "en-a2-04",
          "en-a2-07",
          "en-a2-09",
          "en-a2-10",
          "en-a2-11",
          "en-b1-01",
          "en-b1-02",
          "en-b1-03",
          "en-b1-04",
          "en-b1-05",
        ]).has(l.id),
      )
      .map((l, i) => ({
        ...structuredClone(l),
        id: `qa-release-${i + 1}`,
        courseId: course.id,
        position: i + 1,
        provenance: {
          kind: "original",
          revision: "fixture-1",
          reviewedLocales: ["vi", "en", "zh"],
        },
      }));
    for (const unit of units) await repo.saveLesson(admin, unit.id, 0, unit);
    const command = {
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
    await assert.rejects(
      publish({ ...admin, role: "editor" }, course.id, command),
      (e: any) => e.status === 403,
    );
    await assert.rejects(
      publish(admin, course.id, {
        ...command,
        requestId: randomUUID(),
        requiredLessonIds: command.requiredLessonIds.slice(0, 19),
      }),
      (e: any) => e.code === "CURRICULUM_INCOMPLETE",
    );
    assert.equal(
      (await repo.catalog()).some((c) => c.id === course.id),
      false,
    );
    const last = units.at(-1)!;
    await repo.saveLesson(admin, last.id, 1, {
      ...last,
      text: "A new passage with no published recording must never be released.",
    });
    await assert.rejects(
      publish(admin, course.id, {
        ...command,
        requestId: randomUUID(),
        lessonVersions: { ...command.lessonVersions, [last.id]: 2 },
      }),
      (e: any) => e.code === "CURRICULUM_AUDIO_NOT_READY",
    );
    assert.equal(
      (
        await db.query(
          "SELECT id FROM curriculum_releases WHERE course_id=$1",
          [course.id],
        )
      ).rows.length,
      0,
    );
    await repo.saveLesson(admin, last.id, 2, last);
    command.lessonVersions[last.id] = 3;
    const [a, b] = await Promise.all([
      publish(admin, course.id, command),
      publish(admin, course.id, command),
    ]);
    assert.deepEqual(a, b);
    assert.equal(a.release.requiredLessonIds.length, 20);
    assert.equal(a.headRevision, 1);
    assert.match(a.release.audioManifestSha256, /^[a-f0-9]{64}$/);
    assert.equal((await repo.course(course.id)).lessons.length, 20);
    assert.equal(
      (
        await db.query(
          "SELECT id FROM curriculum_releases WHERE course_id=$1",
          [course.id],
        )
      ).rows.length,
      1,
    );
    assert.deepEqual(await publish(admin, course.id, command), a);
    await assert.rejects(
      publish(admin, course.id, { ...command, blueprintRef: "changed-body" }),
      (e: any) => e.code === "RELEASE_REPLAY_MISMATCH",
    );
    await assert.rejects(
      publish(admin, course.id, { ...command, requestId: randomUUID() }),
      (e: any) => e.code === "RELEASE_CONFLICT",
    );
    const next = {
      ...command,
      requestId: randomUUID(),
      expectedHeadRevision: 1,
    };
    const edited = {
      ...units[0]!,
      explanation: {
        vi: "Bản sửa mới.",
        en: "A new edited explanation.",
        zh: "新的修改说明。",
      },
    };
    await repo.saveLesson(admin, edited.id, 1, edited);
    await assert.rejects(
      publish(admin, course.id, next),
      (e: any) => e.code === "VERSION_CONFLICT",
    );
    assert.equal((await repo.course(course.id)).releaseId, a.release.id);
    const oldOwner = {
      ...admin,
      userId: randomUUID(),
      role: "learner" as const,
    };
    await repo.enroll(oldOwner, { courseId: course.id, goals: [] });
    const releaseB = await publish(admin, course.id, {
      ...next,
      requestId: randomUUID(),
      lessonVersions: { ...command.lessonVersions, [edited.id]: 2 },
    });
    const newOwner = { ...oldOwner, userId: randomUUID() };
    await repo.enroll(newOwner, { courseId: course.id, goals: [] });
    const rollback = (repo as any).rollbackCurriculumRelease;
    assert.equal(
      typeof rollback,
      "function",
      "admin needs an audited rollback of the head without mutating published content or enrollments",
    );
    const rollbackCommand = {
      requestId: randomUUID(),
      expectedHeadRevision: 2,
      releaseId: a.release.id,
    };
    await assert.rejects(
      rollback({ ...admin, role: "editor" }, course.id, rollbackCommand),
      (e: any) => e.status === 403,
    );
    const rolled = await rollback(admin, course.id, rollbackCommand);
    assert.equal(rolled.headRevision, 3);
    assert.equal((await repo.course(course.id)).releaseId, a.release.id);
    assert.equal(
      (await repo.enrollments(newOwner))[0]!.releaseId,
      releaseB.release.id,
    );
    assert.equal(
      (await repo.enrollments(oldOwner))[0]!.releaseId,
      a.release.id,
    );
    assert.deepEqual(await rollback(admin, course.id, rollbackCommand), rolled);
    await assert.rejects(
      rollback(admin, course.id, {
        ...rollbackCommand,
        requestId: randomUUID(),
      }),
      (e: any) => e.code === "RELEASE_CONFLICT",
    );
    assert.equal(
      (
        await db.query(
          "SELECT id FROM curriculum_releases WHERE course_id=$1",
          [course.id],
        )
      ).rows.length,
      2,
    );
  } finally {
    await db.close();
  }
});
