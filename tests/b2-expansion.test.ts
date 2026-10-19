import test from "node:test";
import assert from "node:assert/strict";
import { b2ExpansionLessons as additions } from "../apps/learning/curriculum/expansion/en-b2.js";
import { b1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-b1.js";
import { workFeedback } from "../packages/runtime/work-feedback.js";
import { a1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a1.js";
import { a2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a2.js";
import { foundationExpansionLessons } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";

test("eight B2 additions support evidence-based comparison, register and bounded recommendations", () => {
  assert.equal(additions.length, 8);
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from({ length: 8 }, (_, i) => `en-b2-${i + 13}`),
  );
  const seen = new Set(
    [
      ...lessons,
      ...foundationExpansionLessons,
      ...a1ExpansionLessons,
      ...a2ExpansionLessons,
      ...b1ExpansionLessons,
    ].map((l) => l.text.normalize("NFKC").toLowerCase()),
  );
  for (const lesson of additions) {
    const normalized = lesson.text.normalize("NFKC").toLowerCase();
    assert.ok(!seen.has(normalized), lesson.id);
    seen.add(normalized);
    assert.equal(lesson.courseId, "en-b2");
    assert.equal(lesson.level, 4);
    const words = lesson.text.split(/\s+/u).length;
    assert.ok(words >= 300 && words <= 420, `${lesson.id}: ${words}`);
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
    assert.equal(unit.band, "B2");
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
    assert.equal(speaking.minLength, 100);
    assert.equal(speaking.maxLength, 170);
    for (const task of unit.tasks) {
      const length = productiveLength(task.model, task.lengthUnit);
      assert.ok(length >= task.minLength && length <= task.maxLength, task.id);
      if (task.practiceTier === "paragraph")
        assert.equal(task.optional, true, task.id);
      else assert.ok(!task.optional, task.id);
    }
  }
});

test("B2 extended writing accepts a different evidence-based response without a copy-accuracy score", () => {
  const lesson = additions[0]!;
  const task = lesson.unit!.tasks.find((t) => t.practiceTier === "paragraph")!;
  const text =
    "I suggest a loan of the second speaker before we buy anything. Its wired input and included cable satisfy the laptop requirement, and the total price is below our limit. The first speaker is lighter, but its extra adapter takes the cost above the budget and the software has not been tested. The second product still needs checking in a noisy classroom. A battery specification is useful information rather than a guarantee of our exact conditions. A volunteer should also carry it with the teaching books so we can judge the full load. If speech is unclear or endurance is insufficient, I would continue searching. We can use the trial to collect evidence on the requirements that matter instead of choosing by the longest advertised battery life. This is a recommendation to test a candidate, followed by a purchase only if the results meet the centre's needs.";
  const feedback = workFeedback({
    text,
    language: "en",
    revision: 1,
    task,
    pronunciation: lesson.unit!.pronunciation,
    createdAt: "2026-10-19T00:00:00.000Z",
  });
  assert.equal(feedback.targetMatch, undefined);
  assert.ok(!feedback.issues.some((i) => i.code === "target-copy"));
  assert.equal(task.optional, true);
});

test("the B2 authoring candidate reaches twenty complete units while new media and publication remain gated", async () => {
  assert.equal(additions.length, 8);
  assert.ok(additions.every((l) => !lessons.some((live) => live.id === l.id)));
  const original = lessons
    .filter((l) => l.courseId === "en-b2")
    .map((l) => ({
      ...l,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        revision: "p07-b2-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  const units = [...original, ...additions];
  assert.deepEqual(
    validateCurriculumRelease({
      course: { ...courses.find((c) => c.id === "en-b2")!, lessonCount: 20 },
      lessons: units,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "CEFR",
        version: "Companion Volume 2020",
        sourceUrl:
          "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
        targetBand: "B2 practice; calibration pending",
      },
      blueprintRef: "p07-en-b2-v1",
      audioReady: () => true,
    }),
    [],
  );
  const media = await verifyCurriculumAudio(additions);
  assert.ok(additions.every((l) => !media.ready[l.id]));
});
