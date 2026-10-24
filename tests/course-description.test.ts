import test from "node:test";
import assert from "node:assert/strict";
import { curriculumCourses } from "../apps/learning/curriculum/index.js";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import { lessons } from "../apps/learning/content.js";

test("expanded course summaries cannot contradict their authoritative lesson count", async () => {
  const { courseDescription } = await import("../apps/learning/course-description.js");
  for (const id of ["en-a1", "en-a2", "en-c1", "en-c2", "zh-1"]) {
    const seed = curriculumCourses.find((c) => c.id === id)!;
    const expanded = structuredClone({ ...seed, lessonCount: 20 });
    const before = structuredClone(expanded);
    const description = courseDescription(expanded);
    assert.doesNotMatch(JSON.stringify(description), /Twelve|mười hai|Mười hai|十二|ten everyday|mười tình|十个生活/);
    for (const locale of ["vi", "en", "zh"] as const) assert.ok(description[locale]);
    assert.deepEqual(expanded, before, "stored release metadata must not be mutated");
    assert.deepEqual(courseDescription(seed), seed.description, "original-sized releases retain their original summary");
    const edited = { ...expanded, description: { ...expanded.description, vi: "Giáo trình do quản trị viên biên soạn." } };
    assert.equal(courseDescription(edited).vi, edited.description.vi);
    assert.notEqual(courseDescription(edited).en, seed.description.en);
  }
});

test("catalog and course correct only known seed copy without rewriting pinned releases, enrollment or draft metadata", async () => {
  const db = await openDatabase({ name: "course-description-projection" });
  try {
    const repo = await createLearningRepository(db);
    const seed = curriculumCourses.find(c => c.id === "en-a1")!;
    const owner = { userId: randomUUID(), role: "learner" as const, sessionId: randomUUID() };
    await db.query("UPDATE courses SET content=$2 WHERE id=$1", [seed.id, JSON.stringify(seed)]);
    const release = await publishFixtureCurriculum(db, seed.id, lessons.filter(l => l.courseId === seed.id));
    await repo.enroll(owner, { courseId: seed.id, goals: [] });
    const before = await db.query("SELECT * FROM curriculum_releases WHERE id=$1", [release]);
    const enrollment = await db.query("SELECT * FROM enrollments WHERE user_id=$1", [owner.userId]);
    for (const principal of [undefined, owner]) {
      const catalog = (await repo.catalog(principal)).find(c => c.id === seed.id)!;
      const course = await repo.course(seed.id, principal);
      assert.equal(catalog.lessonCount, 20);
      assert.deepEqual(course.description, catalog.description);
      assert.doesNotMatch(JSON.stringify(course.description), /Twelve|Mười hai|十二/);
    }
    assert.deepEqual((await db.query("SELECT * FROM curriculum_releases WHERE id=$1", [release])).rows, before.rows);
    assert.deepEqual((await db.query("SELECT * FROM enrollments WHERE user_id=$1", [owner.userId])).rows, enrollment.rows);
    assert.deepEqual((await db.query<{ content: typeof seed }>("SELECT content FROM courses WHERE id=$1", [seed.id])).rows[0]!.content.description, seed.description);
  } finally { await db.close(); }
});

test("unknown courses, unchanged seed copy and source lessons remain untouched", async () => {
  const { courseDescription } = await import("../apps/learning/course-description.js");
  const seed = curriculumCourses.find((c) => c.id === "en-b1")!;
  const custom = { ...seed, id: "custom-course", lessonCount: 60, description: { en: "Twelve weeks of study.", vi: "Khóa riêng.", zh: "自编课程。" } };
  assert.deepEqual(courseDescription(custom), custom.description);
  assert.deepEqual(courseDescription({ ...seed, lessonCount: 20 }), seed.description);
  const { courses } = await import("../apps/learning/content.js");
  for (const id of ["en-a1", "en-a2", "en-c1", "en-c2", "zh-1"])
    assert.deepEqual(courses.find(c => c.id === id)!.description, courseDescription({ ...curriculumCourses.find(c => c.id === id)!, lessonCount: 20 }));
});
