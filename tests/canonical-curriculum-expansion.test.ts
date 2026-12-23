import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  courses,
  lessons,
  writingLessons,
  preEditorialLessons,
} from "../apps/learning/content.js";
import { withPhoneticAnnotations } from "../apps/learning/curriculum/phonetic-annotations.js";
import { seededLessonRevisions } from "../apps/learning/curriculum/seed-revisions.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";

const blueprint = JSON.parse(
  readFileSync(
    new URL("./fixtures/curriculum-expansion-blueprint.json", import.meta.url),
    "utf8",
  ),
);
const references = JSON.parse(
  readFileSync(
    new URL("./fixtures/curriculum-frameworks.json", import.meta.url),
    "utf8",
  ),
);

test("the canonical curriculum contains seventeen twenty-unit courses and all 171 distinct planned additions", () => {
  assert.equal(courses.length, 17);
  assert.equal(lessons.length, 340);
  assert.equal(new Set(lessons.map((l) => l.id)).size, 340);
  for (const course of courses) {
    const plannedCourse = blueprint.courses.find(
      (c: { courseId: string }) => c.courseId === course.id,
    );
    const reference = references.sources.find(
      (r: { id: string }) => r.id === plannedCourse.frameworkRef,
    );
    const units = lessons.filter((l) => l.courseId === course.id);
    assert.equal(units.length, 20, course.id);
    assert.equal(course.lessonCount, units.length, course.id);
    assert.equal(
      new Set(units.map((l) => l.text)).size,
      units.length,
      course.id,
    );
    for (const planned of blueprint.courses.find(
      (c: { courseId: string }) => c.courseId === course.id,
    ).plannedAdditions)
      assert.equal(
        units.find((l) => l.id === planned.id)?.position,
        planned.position,
      );
    assert.deepEqual(
      validateCurriculumRelease({
        course,
        lessons: units,
        requiredLessonIds: units.map((l) => l.id),
        optionalLessonIds: [],
        frameworkRef: {
          examFamily: "custom",
          version: reference.version,
          sourceUrl: reference.sourceUrl,
          targetBand: course.level,
        },
        blueprintRef: "structural-only-no-media-claim",
        audioReady: () => true,
      }),
      [],
      course.id,
    );
  }
});

test("the provenance stage retains every original lesson's exact learning content and immutable revision chain before explicit editorial successors", () => {
  assert.equal(
    writingLessons.length,
    169,
    "legacy revision inputs remain stable",
  );
  for (const source of writingLessons) {
    const before = withPhoneticAnnotations(source);
    const after = preEditorialLessons.find((l) => l.id === before.id)!;
    assert.ok(after.provenance, before.id);
    assert.deepEqual(after.provenance.reviewedLocales, ["vi", "en", "zh"]);
    assert.equal(after.provenance.kind, "AI-SYNTHESIZED");
    assert.equal(after.version, before.version + 1, before.id);
    const sameLearningContent = { ...after, version: before.version };
    delete sameLearningContent.provenance;
    assert.deepEqual(sameLearningContent, before, before.id);
    assert.ok(
      seededLessonRevisions.some(
        (r) =>
          r.before.id === before.id &&
          r.before.version === before.version &&
          r.after.version === after.version &&
          JSON.stringify(r.before) === JSON.stringify(before) &&
          JSON.stringify(r.after) === JSON.stringify(after),
      ),
      before.id,
    );
  }
  for (const lesson of lessons)
    assert.ok(
      validPhoneticAnnotations(lesson.unit!, lesson.audioLocale),
      lesson.id,
    );
});
