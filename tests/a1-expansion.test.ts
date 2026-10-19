import test from "node:test";
import assert from "node:assert/strict";
import { a1ExpansionLessons as additions } from "../apps/learning/curriculum/expansion/en-a1.js";
import { foundationExpansionLessons } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";

test("eight A1 additions extend clarification, prices, plans and messages with distinct full contextual practice", () => {
  assert.equal(additions.length, 8);
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from({ length: 8 }, (_, i) => `en-a1-${i + 13}`),
  );
  const seen = new Set(
    [...lessons, ...foundationExpansionLessons].map((l) =>
      l.text.normalize("NFKC").toLowerCase(),
    ),
  );
  for (const lesson of additions) {
    const normalized = lesson.text.normalize("NFKC").toLowerCase();
    assert.ok(!seen.has(normalized), lesson.id);
    seen.add(normalized);
    assert.equal(lesson.courseId, "en-a1");
    const words = lesson.text.split(/\s+/u).length;
    assert.ok(words >= 90 && words <= 150, `${lesson.id}: ${words}`);
    assert.ok(lesson.questions.length >= 5, lesson.id);
    assert.ok(
      lesson.questions.filter(
        (q) =>
          q.type === "choice" &&
          q.options?.length === 4 &&
          q.options.includes(q.answer),
      ).length >= 4,
      lesson.id,
    );
    assert.ok(
      lesson.questions.some((q) => q.skill === "listening"),
      lesson.id,
    );
    const unit = lesson.unit!;
    assert.equal(unit.band, "A1");
    assert.equal(unit.readingTranslation.en, lesson.text);
    assert.ok(
      unit.objectives.length >= 2 &&
        unit.teachingPoints.length >= 2 &&
        unit.review.length >= 1,
      lesson.id,
    );
    assert.ok(
      validWritingTasks(unit.tasks) &&
        validPhoneticAnnotations(unit, lesson.audioLocale),
      lesson.id,
    );
    for (const task of unit.tasks) {
      const length = productiveLength(task.model, task.lengthUnit);
      assert.ok(length >= task.minLength && length <= task.maxLength, task.id);
      assert.ok(!task.optional && task.practiceTier !== "paragraph", task.id);
    }
  }
});

test("the A1 authoring candidate reaches twenty complete units while new media and publication remain gated", async () => {
  assert.equal(additions.length, 8);
  assert.ok(additions.every((l) => !lessons.some((live) => live.id === l.id)));
  const original = lessons
    .filter((l) => l.courseId === "en-a1")
    .map((l) => ({
      ...l,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        revision: "p07-a1-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  const units = [...original, ...additions];
  assert.deepEqual(
    validateCurriculumRelease({
      course: { ...courses.find((c) => c.id === "en-a1")!, lessonCount: 20 },
      lessons: units,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "CEFR",
        version: "Companion Volume 2020",
        sourceUrl:
          "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
        targetBand: "A1 practice; calibration pending",
      },
      blueprintRef: "p07-en-a1-v1",
      audioReady: () => true,
    }),
    [],
  );
  const media = await verifyCurriculumAudio(additions);
  assert.ok(additions.every((l) => !media.ready[l.id]));
});
