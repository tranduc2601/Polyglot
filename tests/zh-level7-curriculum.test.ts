import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../apps/learning/curriculum/zh-7.js";

const han = (text: string) =>
  [...text].filter((character) => /\p{Script=Han}/u.test(character)).length;
const locales = ["vi", "en", "zh"];

test("authored Mandarin 7 drafts have bounded readings, feasible models and no typing key copied into the prompt", () => {
  assert.ok(lessons.length > 0);
  for (const lesson of lessons) {
    assert.ok(
      han(lesson.text) >= 700 && han(lesson.text) <= 850,
      `${lesson.id}: ${han(lesson.text)} Han reading outside 700–850`,
    );
    const unit = lesson.unit!;
    assert.ok(unit, lesson.id);
    const inspectVietnamese = (value: unknown, path: string): void => {
      if (!value || typeof value !== "object") return;
      const entry = value as Record<string, unknown>;
      if (typeof entry.vi === "string")
        assert.match(
          entry.vi,
          /\p{Script=Latin}/u,
          `${path}: untranslated Vietnamese`,
        );
      for (const [key, child] of Object.entries(entry))
        inspectVietnamese(child, `${path}.${key}`);
    };
    inspectVietnamese(lesson, lesson.id);
    for (const locale of locales) {
      assert.equal(
        unit.readingTranslation[locale]!.split("\n\n").length,
        lesson.text.split("\n\n").length,
        `${lesson.id}: ${locale} paragraph alignment`,
      );
    }
    assert.ok(unit.readingTranslation.vi!.split(/\s+/).length >= 450);
    assert.ok(unit.readingTranslation.en!.split(/\s+/).length >= 350);
    for (const point of unit.teachingPoints)
      for (const example of point.examples)
        assert.equal(example.translation.zh, example.text);
    for (const task of unit.tasks)
      assert.ok(
        han(task.model) >= task.minLength && han(task.model) <= task.maxLength,
        `${task.id}: worked model outside declared task bounds`,
      );
    const typing = lesson.questions.find(
      (question) => question.type === "typing",
    )!;
    assert.ok(typing, lesson.id);
    const target = (text: string) => text.replace(/[^\p{Script=Han}]/gu, "");
    assert.ok(
      !target(typing.prompt).includes(target(typing.answer)),
      `${typing.id}: prompt gives away the constructed answer in order`,
    );
  }
});

test("planned Mandarin 7 units 01–10 offer source comparison, complete teaching and distinct productive practice", () => {
  for (const id of [
    "zh-7-01",
    "zh-7-02",
    "zh-7-03",
    "zh-7-04",
    "zh-7-05",
    "zh-7-06",
    "zh-7-07",
    "zh-7-08",
    "zh-7-09",
    "zh-7-10",
  ]) {
    const lesson = lessons.find((item) => item.id === id);
    assert.ok(lesson, `${id}: planned advanced practice missing`);
    assert.match(lesson.text, /虚构/u);
    assert.match(lesson.text, /来源甲/u);
    assert.match(lesson.text, /来源乙/u);
    assert.ok(lesson.vocabulary.length >= 12);
    assert.equal(lesson.questions.length, 7);
    assert.equal(
      lesson.questions.filter((question) => question.type === "typing").length,
      1,
    );
    const positions = new Set<number>();
    for (const question of lesson.questions) {
      if (!question.options) continue;
      assert.equal(new Set(question.options).size, 3);
      assert.equal(
        question.options.filter((option) => option === question.answer).length,
        1,
      );
      positions.add(question.options.indexOf(question.answer));
    }
    assert.equal(positions.size, 3);
    const unit = lesson.unit!;
    assert.ok(unit.teachingPoints.length >= 2);
    for (const point of unit.teachingPoints) {
      assert.ok(point.examples.length >= 2);
      for (const locale of locales)
        assert.ok(point.explanation[locale]!.length >= 40);
    }
    assert.ok(unit.pronunciation.length >= 2);
    for (const tip of unit.pronunciation)
      for (const locale of locales) assert.ok(tip.guide[locale]!.length >= 30);
    assert.equal(unit.tasks.length, 2);
    assert.deepEqual(
      new Set(unit.tasks.map((task) => task.kind)),
      new Set(["writing", "speaking"]),
    );
    assert.ok(unit.tasks.every((task) => task.rubric.length >= 3));
    assert.ok(unit.review.length >= 2);
  }
});
