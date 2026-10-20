import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLegacyLearningRepository as createLearningRepository } from "./fixtures/legacy-curriculum.js";
import { lessons } from "../apps/learning/content.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { createProductiveWorkRepository } from "../apps/learning/productive-work.js";
import { studyPlan } from "../apps/learning/study-plan.js";
import { signAssertion } from "../packages/runtime/security.js";
const learner = () => ({
  userId: randomUUID(),
  role: "learner" as const,
  sessionId: randomUUID(),
});
const editor = { ...learner(), role: "editor" as const };

test("curriculum release: enrollment and public reads pin immutable lesson revisions across draft edits and restart", async () => {
  const db = await openDatabase({ name: "release-pinning" });
  try {
    let repo = await createLearningRepository(db);
    const owner = learner();
    const before = lessons.find((l) => l.id === "en-a1-01")!;
    const e = await repo.enroll(owner, {
      courseId: "en-a1",
      goals: ["conversation"],
    });
    assert.equal(
      typeof (e as any).releaseId,
      "string",
      "enrollment needs an authoritative curriculum release",
    );
    assert.equal((e as any).requiredLessonIds.length, 12);
    await db.query("UPDATE enrollments SET completed_lessons=$2 WHERE id=$1", [
      e.id,
      JSON.stringify([before.id]),
    ]);
    const changed = {
      ...before,
      explanation: {
        vi: "Bản nháp mới chưa được xuất bản.",
        en: "Unpublished edited explanation.",
        zh: "尚未发布的修改说明。",
      },
    };
    await repo.saveLesson(editor, before.id, before.version, changed);
    assert.equal(
      (await repo.adminLesson(before.id)).version,
      before.version + 1,
    );
    const work = await createProductiveWorkRepository(db);
    await db.query("UPDATE enrollments SET placement_level=1 WHERE id=$1", [
      e.id,
    ]);
    const task = before.unit!.tasks.find(
      (t) => t.kind === "writing" && !t.optional,
    )!;
    const save = {
      requestId: randomUUID(),
      lessonId: before.id,
      lessonVersion: before.version + 1,
      taskId: task.id,
      expectedRevision: 0,
      text: task.model,
      checks: [],
      action: "save" as const,
    };
    await assert.rejects(
      work.save(owner, save),
      (e) => (e as any).code === "LESSON_NOT_FOUND",
      "unpublished revisions must not accept new learner work",
    );
    assert.equal(
      (
        await work.save(owner, {
          ...save,
          requestId: randomUUID(),
          lessonVersion: before.version,
        })
      ).lessonVersion,
      before.version,
    );

    assert.equal(
      (await (repo.lesson as any)(before.id, owner)).version,
      before.version,
    );
    assert.equal(
      (await repo.lesson(before.id)).version,
      before.version,
      "anonymous preview must not expose a draft",
    );
    repo = await createLearningRepository(db);
    const [preserved] = await repo.enrollments(owner);
    assert.equal((preserved as any).releaseId, (e as any).releaseId);
    assert.deepEqual(preserved!.completedLessons, [before.id]);
    assert.deepEqual(
      (preserved as any).requiredLessonIds,
      (e as any).requiredLessonIds,
    );
    const detail = await (repo.course as any)("en-a1", owner);
    assert.equal(detail.releaseId, (e as any).releaseId);
    assert.equal(detail.lessonCount, 12);
    assert.equal(
      detail.lessons.find((l: any) => l.id === before.id).version,
      before.version,
    );
    await assert.rejects(
      db.query(
        "UPDATE curriculum_releases SET revision=revision+1 WHERE id=$1",
        [(e as any).releaseId],
      ),
      /immutable/i,
    );
    await assert.rejects(
      db.query("DELETE FROM curriculum_release_lessons WHERE release_id=$1", [
        (e as any).releaseId,
      ]),
      /immutable/i,
    );
    await assert.rejects(
      db.query(
        "UPDATE lesson_revisions SET content=$3 WHERE lesson_id=$1 AND version=$2",
        [before.id, before.version, JSON.stringify(changed)],
      ),
      /immutable/i,
    );
    await assert.rejects(
      db.query(
        "INSERT INTO curriculum_release_lessons(release_id,lesson_id,lesson_version,ordinal,required) VALUES($1,$2,$3,999,true)",
        [(e as any).releaseId, before.id, before.version],
      ),
      /immutable/i,
    );
  } finally {
    await db.close();
  }
});

test("curriculum release: bootstrap pins pre-existing enrollments before a seed can extend their course", async () => {
  const db = await openDatabase({ name: "release-existing" });
  try {
    const repo = await createLearningRepository(db);
    const owner = learner();
    const e = await repo.enroll(owner, { courseId: "zh-1", goals: [] });
    assert.equal(
      typeof (e as any).releaseId,
      "string",
      "legacy enrollment must get an immutable snapshot",
    );
    const oldIds = (e as any).requiredLessonIds;
    assert.equal(oldIds.length, 10);
    const base = lessons.find((l) => l.courseId === "zh-1")!;
    const extra = {
      ...base,
      id: "zh-1-added-draft",
      position: 11,
      questions: base.questions.map((q, i) => ({
        ...q,
        id: `zh-1-added-draft-q${i}`,
      })),
    };
    await repo.saveLesson(editor, extra.id, 0, extra);
    const again = await createLearningRepository(db);
    const [same] = await again.enrollments(owner);
    assert.deepEqual((same as any).requiredLessonIds, oldIds);
    assert.equal(
      (await (again.course as any)("zh-1", owner)).lessons.length,
      10,
    );
    assert.equal(
      (await again.catalog()).find((c) => c.id === "zh-1")!.lessonCount,
      10,
    );
    await createProductiveWorkRepository(db);
    await db.query(
      "UPDATE enrollments SET completed_lessons=$2,placement_level=1 WHERE id=$1",
      [e.id, JSON.stringify(oldIds)],
    );
    const plan = await studyPlan(db, owner.userId);
    assert.equal(
      plan.enrollments[0]!.next,
      null,
      "a new draft must not become the next required lesson of a completed release",
    );
    await assert.rejects(
      (again.lesson as any)(extra.id, owner),
      (e) => (e as any).code === "LESSON_NOT_FOUND",
    );
  } finally {
    await db.close();
  }
});

test("curriculum release: HTTP course/catalog/lesson reads select the authenticated enrollment, never another learner or draft", async () => {
  const db = await openDatabase({ name: "release-http" });
  const secret = "release-http-test-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  try {
    const repo = await createLearningRepository(db),
      a = learner(),
      b = learner();
    const old = await repo.enroll(a, { courseId: "zh-1", goals: [] });
    const base = lessons.find((l) => l.courseId === "zh-1")!;
    const extra = {
      ...base,
      id: "release-http-extra",
      position: 11,
      questions: base.questions.map((q, i) => ({
        ...q,
        id: `release-http-extra-q${i}`,
      })),
    };
    await repo.saveLesson(editor, extra.id, 0, extra);
    // Trusted fixture models a later published head; production publication has its own validation tests.
    const id = randomUUID();
    const original = (
      await db.query<any>("SELECT * FROM curriculum_releases WHERE id=$1", [
        (old as any).releaseId,
      ])
    ).rows[0];
    const content = {
      ...original.content,
      id,
      revision: 2,
      requiredLessonIds: [...original.content.requiredLessonIds, extra.id],
    };
    await db.query(
      "INSERT INTO curriculum_releases(id,course_id,revision,content,course) VALUES($1,$2,2,$3,$4)",
      [
        id,
        "zh-1",
        JSON.stringify(content),
        JSON.stringify({ ...original.course, lessonCount: 11 }),
      ],
    );
    await db.query(
      "INSERT INTO curriculum_release_lessons SELECT $1,lesson_id,lesson_version,ordinal,required FROM curriculum_release_lessons WHERE release_id=$2",
      [id, (old as any).releaseId],
    );
    await db.query(
      "INSERT INTO curriculum_release_lessons VALUES($1,$2,1,11,true)",
      [id, extra.id],
    );
    await db.query("UPDATE curriculum_releases SET sealed=true WHERE id=$1", [
      id,
    ]);
    await db.query(
      "UPDATE curriculum_heads SET release_id=$1,revision=revision+1 WHERE course_id=$2",
      [id, "zh-1"],
    );
    await repo.enroll(b, { courseId: "zh-1", goals: [] });
    const headers = (p: ReturnType<typeof learner>) => ({
      authorization: `Bearer ${signAssertion(p, secret)}`,
    });
    for (const [principal, count] of [
      [a, 10],
      [b, 11],
      [undefined, 11],
    ] as const) {
      const response = await app.inject({
        url: "/v1/courses/zh-1",
        headers: principal ? headers(principal) : {},
      });
      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.lessons.length, count);
      assert.match(response.headers["cache-control"] ?? "", /no-store/);
      const catalog = await app.inject({
        url: "/v1/courses",
        headers: principal ? headers(principal) : {},
      });
      assert.equal(
        catalog.json().data.find((c: any) => c.id === "zh-1").lessonCount,
        count,
      );
    }
    assert.equal(
      (
        await app.inject({
          url: `/v1/lessons/${extra.id}`,
          headers: headers(a),
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          url: `/v1/lessons/${extra.id}`,
          headers: headers(b),
        })
      ).statusCode,
      200,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
