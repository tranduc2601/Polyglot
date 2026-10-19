import test from "node:test";
import assert from "node:assert/strict";
import { foundationExpansionLessons as additions } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";

test("English foundation expansion authors sixteen distinct contextual units with feasible short practice and aligned phonetics", () => {
  assert.equal(additions.length, 16);
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from(
      { length: 16 },
      (_, i) => `en-everyday-${String(i + 5).padStart(2, "0")}`,
    ),
  );
  const existing = new Set(
    lessons.map((l) => l.text.normalize("NFKC").toLowerCase()),
  );
  const unique = new Set<string>();
  for (const lesson of additions) {
    assert.equal(lesson.courseId, "en-everyday");
    assert.ok(lesson.text.split(/\s+/u).length >= 40, lesson.id);
    assert.ok(lesson.text.split(/\s+/u).length <= 110, lesson.id);
    assert.ok(
      !existing.has(lesson.text.normalize("NFKC").toLowerCase()),
      lesson.id,
    );
    assert.ok(!unique.has(lesson.text));
    unique.add(lesson.text);
    assert.ok(lesson.questions.length >= 4, lesson.id);
    assert.ok(
      lesson.questions.filter(
        (q) =>
          q.type === "choice" &&
          q.options?.length === 4 &&
          q.options.includes(q.answer),
      ).length >= 3,
      lesson.id,
    );
    assert.ok(
      lesson.questions.some((q) => q.skill === "listening"),
      lesson.id,
    );
    assert.ok(
      lesson.questions.every((q) => q.feedback.trim()),
      lesson.id,
    );
    const unit = lesson.unit!;
    assert.equal(unit.readingTranslation.en, lesson.text);
    assert.ok(
      unit.objectives.length >= 2 && unit.teachingPoints.length >= 2,
      lesson.id,
    );
    assert.ok(validWritingTasks(unit.tasks), lesson.id);
    assert.ok(validPhoneticAnnotations(unit, lesson.audioLocale), lesson.id);
    assert.ok(
      unit.tasks.some(
        (t) =>
          t.kind === "writing" &&
          ["word", "sentence"].includes(t.practiceTier!),
      ),
      lesson.id,
    );
    for (const task of unit.tasks) {
      const length = productiveLength(task.model, task.lengthUnit);
      assert.ok(
        length >= task.minLength && length <= task.maxLength,
        `${lesson.id}: ${task.id}`,
      );
      assert.ok(!task.optional && task.practiceTier !== "paragraph", lesson.id);
    }
  }
});

test("the draft foundation forms twenty structurally complete units but remains outside the published catalog until its audio is ready", async () => {
  assert.equal(additions.length, 16);
  assert.ok(
    additions.every((l) => !lessons.some((active) => active.id === l.id)),
  );
  const original = lessons
    .filter((l) => l.courseId === "en-everyday")
    .map((l) => ({
      ...l,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        revision: "p07-foundation-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  const units = [...original, ...additions];
  const issues = validateCurriculumRelease({
    course: {
      ...courses.find((c) => c.id === "en-everyday")!,
      lessonCount: 20,
    },
    lessons: units,
    requiredLessonIds: units.map((l) => l.id),
    optionalLessonIds: [],
    frameworkRef: {
      examFamily: "CEFR",
      version: "Companion Volume 2020",
      sourceUrl:
        "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
      targetBand: "Foundation practice; no certified score equivalence",
    },
    blueprintRef: "p07-en-everyday-v1",
    audioReady: () => true,
  });
  assert.deepEqual(issues, []);
  const media = await verifyCurriculumAudio(additions);
  assert.ok(
    additions.every((l) => !media.ready[l.id]),
    "New original passages need recordings before publication",
  );
});
