import test from "node:test";
import assert from "node:assert/strict";
import { c2ExpansionLessons as additions } from "../apps/learning/curriculum/expansion/en-c2.js";
import { c1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-c1.js";
import { b2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-b2.js";
import { b1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-b1.js";
import { a1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a1.js";
import { a2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a2.js";
import { foundationExpansionLessons } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";

test("eight C2 additions sustain voice, pragmatic force, ambiguity and qualified critical interpretation", () => {
  assert.equal(additions.length, 8);
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from({ length: 8 }, (_, i) => `en-c2-${i + 13}`),
  );
  const seen = new Set(
    [
      ...lessons,
      ...foundationExpansionLessons,
      ...a1ExpansionLessons,
      ...a2ExpansionLessons,
      ...b1ExpansionLessons,
      ...b2ExpansionLessons,
      ...c1ExpansionLessons,
    ].map((l) => l.text.normalize("NFKC").toLowerCase()),
  );
  for (const lesson of additions) {
    const normalized = lesson.text.normalize("NFKC").toLowerCase();
    assert.ok(!seen.has(normalized), lesson.id);
    seen.add(normalized);
    assert.equal(lesson.courseId, "en-c2");
    assert.equal(lesson.level, 6);
    const words = lesson.text.split(/\s+/u).length;
    assert.ok(words >= 550 && words <= 700, `${lesson.id}: ${words}`);
    assert.ok(lesson.questions.length >= 8, lesson.id);
    assert.ok(
      lesson.questions.filter(
        (q) =>
          q.type === "choice" &&
          q.options?.length === 4 &&
          q.options.includes(q.answer),
      ).length >= 7,
      lesson.id,
    );
    assert.ok(
      lesson.questions.some((q) => q.skill === "listening"),
      lesson.id,
    );
    const unit = lesson.unit!;
    assert.equal(unit.band, "C2");
    assert.equal(unit.readingTranslation.en, lesson.text);
    for (const localized of [
      lesson.explanation,
      ...unit.objectives,
      ...unit.teachingPoints.map((p) => p.explanation),
      ...unit.pronunciation.map((p) => p.guide),
    ]) {
      assert.notEqual(
        localized.vi,
        localized.en,
        `${lesson.id}: Vietnamese explanation must not contain an untranslated English copy`,
      );
    }
    assert.ok(
      unit.objectives.length >= 2 &&
        unit.teachingPoints.length >= 2 &&
        unit.review.length >= 2,
      lesson.id,
    );
    assert.ok(
      validWritingTasks(unit.tasks) &&
        validPhoneticAnnotations(unit, lesson.audioLocale),
      lesson.id,
    );
    assert.ok(
      unit.tasks.some(
        (t) =>
          t.kind === "writing" && t.practiceTier === "paragraph" && t.optional,
      ),
      lesson.id,
    );
    const speaking = unit.tasks.find((t) => t.kind === "speaking")!;
    assert.equal(speaking.minLength, 150);
    assert.equal(speaking.maxLength, 250);
    for (const task of unit.tasks) {
      const length = productiveLength(task.model, task.lengthUnit);
      assert.ok(length >= task.minLength && length <= task.maxLength, task.id);
      if (task.practiceTier === "paragraph")
        assert.equal(task.optional, true, task.id);
      else assert.ok(!task.optional, task.id);
    }
  }
});

test("the C2 authoring candidate reaches twenty complete units while new media and publication remain gated", async () => {
  assert.equal(additions.length, 8);
  assert.ok(additions.every((l) => !lessons.some((live) => live.id === l.id)));
  const original = lessons
    .filter((l) => l.courseId === "en-c2")
    .map((l) => ({
      ...l,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        revision: "p07-c2-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  const units = [...original, ...additions];
  assert.deepEqual(
    validateCurriculumRelease({
      course: { ...courses.find((c) => c.id === "en-c2")!, lessonCount: 20 },
      lessons: units,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "CEFR",
        version: "Companion Volume 2020",
        sourceUrl:
          "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
        targetBand: "C2 practice; calibration pending",
      },
      blueprintRef: "p07-en-c2-v1",
      audioReady: () => true,
    }),
    [],
  );
  const media = await verifyCurriculumAudio(additions);
  assert.ok(additions.every((l) => !media.ready[l.id]));
});
