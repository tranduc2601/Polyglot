import test from "node:test";
import assert from "node:assert/strict";
import { a2ExpansionLessons as additions } from "../apps/learning/curriculum/expansion/en-a2.js";
import { a1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a1.js";
import { foundationExpansionLessons } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";
import { workFeedback } from "../packages/runtime/work-feedback.js";

test("eight A2 additions combine practical details, contrasts and source-qualified decisions with complete practice", () => {
  assert.equal(additions.length, 8);
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from({ length: 8 }, (_, i) => `en-a2-${i + 13}`),
  );
  const seen = new Set(
    [...lessons, ...foundationExpansionLessons, ...a1ExpansionLessons].map(
      (l) => l.text.normalize("NFKC").toLowerCase(),
    ),
  );
  for (const lesson of additions) {
    const normalized = lesson.text.normalize("NFKC").toLowerCase();
    assert.ok(!seen.has(normalized), lesson.id);
    seen.add(normalized);
    assert.equal(lesson.courseId, "en-a2");
    assert.equal(lesson.level, 2);
    const words = lesson.text.split(/\s+/u).length;
    assert.ok(words >= 140 && words <= 200, `${lesson.id}: ${words}`);
    assert.ok(lesson.questions.length >= 6, lesson.id);
    assert.ok(
      lesson.questions.filter(
        (q) =>
          q.type === "choice" &&
          q.options?.length === 4 &&
          q.options.includes(q.answer),
      ).length >= 5,
      lesson.id,
    );
    assert.ok(
      lesson.questions.some((q) => q.skill === "listening"),
      lesson.id,
    );
    const unit = lesson.unit!;
    assert.equal(unit.band, "A2");
    assert.equal(unit.readingTranslation.en, lesson.text);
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
    for (const task of unit.tasks) {
      const length = productiveLength(task.model, task.lengthUnit);
      assert.ok(length >= task.minLength && length <= task.maxLength, task.id);
      if (task.practiceTier === "paragraph")
        assert.equal(task.optional, true, task.id);
      else assert.ok(!task.optional, task.id);
    }
  }
});

test("the A2 authoring candidate reaches twenty complete units while new media and publication remain gated", async () => {
  assert.equal(additions.length, 8);
  assert.ok(additions.every((l) => !lessons.some((live) => live.id === l.id)));
  const original = lessons
    .filter((l) => l.courseId === "en-a2")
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
      course: { ...courses.find((c) => c.id === "en-a2")!, lessonCount: 20 },
      lessons: units,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "CEFR",
        version: "Companion Volume 2020",
        sourceUrl:
          "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
        targetBand: "A2 practice; calibration pending",
      },
      blueprintRef: "p07-en-a2-v1",
      audioReady: () => true,
    }),
    [],
  );
  const media = await verifyCurriculumAudio(additions);
  assert.ok(additions.every((l) => !media.ready[l.id]));
});

test("the A2 capstone offers optional actual email writing without scoring a valid alternative as an incorrect copy", () => {
  const lesson = additions.find((l) => l.id === "en-a2-20")!;
  const tasks = lesson.unit!.tasks;
  const email = tasks.find((t) => t.practiceTier === "paragraph")!;
  assert.ok(email);
  assert.equal(email.optional, true);
  assert.ok(
    tasks.some(
      (t) =>
        t.kind === "writing" && t.practiceTier === "sentence" && !t.optional,
    ),
  );
  assert.equal(new Set(tasks.map((t) => t.id)).size, tasks.length);
  const text =
    "Hello Kim. We can take the bus for six dollars and reach the station at nine ten. Registration starts at nine thirty. Please remember your notebook. See you on Saturday.";
  assert.notEqual(text, email.model);
  const feedback = workFeedback({
    text,
    language: "en",
    revision: 1,
    task: email,
    pronunciation: lesson.unit!.pronunciation,
    createdAt: "2026-10-19T00:00:00.000Z",
  });
  assert.equal(feedback.targetMatch, undefined);
  assert.ok(!feedback.issues.some((issue) => issue.code === "target-copy"));
});
