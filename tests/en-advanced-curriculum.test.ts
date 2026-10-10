import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import type { ContentLesson } from "../apps/learning/content.js";

const words = (text: string) => text.trim().split(/\s+/u).length;
const localized = (value: Record<string, string>) =>
  ["vi", "en", "zh"].every((locale) => Boolean(value[locale]?.trim()));

async function loadCourse(band: "C1" | "C2") {
  const path = `../apps/learning/curriculum/en-${band.toLowerCase()}.ts`;
  assert.ok(
    existsSync(new URL(path, import.meta.url)),
    `${band}: authoring missing`,
  );
  return band === "C1"
    ? import("../apps/learning/curriculum/en-c1.js")
    : import("../apps/learning/curriculum/en-c2.js");
}

for (const band of ["C1", "C2"] as const) {
  test(`${band}: twelve sustained source-based units with complete teaching`, async () => {
    const module = await loadCourse(band);
    const prefix = `en-${band.toLowerCase()}`;
    assert.equal(module.course.id, prefix);
    assert.equal(module.course.level, band);
    assert.equal(module.course.language, "en");
    assert.equal(module.course.script, "Latin");
    assert.equal(module.course.lessonCount, 12);
    assert.equal(module.lessons.length, 12);
    assert.ok(
      localized(module.course.title) && localized(module.course.description),
    );
    const readings = new Set<string>();
    for (const [position, lesson] of module.lessons.entries()) {
      assert.equal(
        lesson.id,
        `${prefix}-${String(position + 1).padStart(2, "0")}`,
      );
      assert.equal(lesson.courseId, prefix);
      assert.equal(lesson.position, position + 1);
      assert.equal(lesson.level, band === "C1" ? 5 : 6);
      assert.equal(lesson.version, 1);
      assert.equal(lesson.audioLocale, "en-US");
      assert.ok(lesson.minutes >= 35 && lesson.minutes <= 50);
      assert.ok(
        words(lesson.text) >= (band === "C1" ? 400 : 550),
        `${lesson.id}: sustained reading missing`,
      );
      assert.ok(
        words(lesson.text) <= (band === "C1" ? 550 : 700),
        `${lesson.id}: reading exceeds authoring scope`,
      );
      assert.ok(!readings.has(lesson.text));
      readings.add(lesson.text);
      assert.match(lesson.text, /Source A/u);
      assert.match(lesson.text, /Source B/u);
      assert.match(lesson.text, /fictional|simulation/u);
      assert.ok(localized(lesson.title) && localized(lesson.explanation));
      assert.ok(lesson.unit);
      assert.equal(lesson.unit.band, band);
      assert.ok(localized(lesson.unit.readingTranslation));
      assert.equal(lesson.unit.readingTranslation.en, lesson.text);
      assert.equal(
        lesson.unit.readingTranslation.vi!.split(/\n\n/u).length,
        lesson.text.split(/\n\n/u).length,
      );
      assert.equal(
        lesson.unit.readingTranslation.zh!.split(/\n\n/u).length,
        lesson.text.split(/\n\n/u).length,
      );
      assert.ok(
        lesson.unit.objectives.length >= 2 &&
          lesson.unit.objectives.every(localized),
      );
      assert.ok(lesson.unit.teachingPoints.length >= 2);
      for (const point of lesson.unit.teachingPoints) {
        assert.ok(localized(point.title) && localized(point.explanation));
        assert.ok(point.examples.length >= 2);
        assert.ok(
          point.examples.every((example) => localized(example.translation)),
        );
      }
      assert.ok(
        lesson.vocabulary.length >= 12 &&
          lesson.vocabulary.every((word) => localized(word.meaning)),
      );
      assert.ok(
        lesson.unit.pronunciation.length >= 2 &&
          lesson.unit.pronunciation.every((tip) => localized(tip.guide)),
      );
      assert.ok(
        lesson.unit.review.length >= 2 && lesson.unit.review.every(localized),
      );
      assert.ok(
        lesson.unit.sources.some((source) => {
          const url = new URL(source.url);
          return url.protocol === "https:" && url.hostname === "www.coe.int";
        }),
      );
    }
  });

  test(`${band}: unique assessment keys and precise constructed responses`, async () => {
    const module = await loadCourse(band);
    const ids = new Set<string>();
    for (const lesson of module.lessons as ContentLesson[]) {
      assert.equal(lesson.questions.length, 7);
      assert.ok(
        lesson.questions.some((question) => question.type === "typing"),
      );
      for (const question of lesson.questions) {
        assert.ok(!ids.has(question.id));
        ids.add(question.id);
        assert.ok(question.id.startsWith(`${lesson.id}-q`));
        assert.ok(
          question.prompt.trim() &&
            question.feedback.trim() &&
            question.answer.trim(),
        );
        if (question.type === "choice") {
          assert.ok(question.options && question.options.length >= 3);
          assert.equal(new Set(question.options).size, question.options.length);
          assert.equal(
            question.options.filter((option) => option === question.answer)
              .length,
            1,
          );
        } else {
          assert.equal(question.type, "typing");
          assert.equal(question.skill, "typing");
        }
      }
    }
  });

  test(`${band}: substantial feasible productive models with localized criteria`, async () => {
    const module = await loadCourse(band);
    for (const lesson of module.lessons) {
      assert.ok(lesson.unit);
      assert.equal(lesson.unit.tasks.length, 2);
      for (const kind of ["writing", "speaking"] as const) {
        const task:
          NonNullable<ContentLesson["unit"]>["tasks"][number] | undefined =
          lesson.unit.tasks.find((entry) => entry.kind === kind);
        assert.ok(task);
        assert.equal(task.id, `${lesson.id}-${kind}`);
        assert.equal(task.lengthUnit, "words");
        assert.ok(
          task.minLength >=
            (kind === "writing" ? (band === "C1" ? 120 : 160) : 90),
        );
        assert.ok(task.maxLength > task.minLength);
        assert.ok(
          words(task.model) >= task.minLength &&
            words(task.model) <= task.maxLength,
          `${lesson.id} ${kind}: model outside its limits`,
        );
        assert.ok(localized(task.prompt));
        assert.ok(task.rubric.length >= 3 && task.rubric.every(localized));
      }
    }
  });
}
