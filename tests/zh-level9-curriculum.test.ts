import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../apps/learning/curriculum/zh-9.js";

const han = (text: string) =>
  [...text].filter((character) => /\p{Script=Han}/u.test(character)).length;
const locales = ["vi", "en", "zh"];

test("authored Mandarin 9 drafts have sustained aligned readings, feasible models and unexposed typing constructions", () => {
  assert.ok(lessons.length > 0);
  for (const lesson of lessons) {
    assert.ok(
      han(lesson.text) >= 1000 && han(lesson.text) <= 1200,
      `${lesson.id}: ${han(lesson.text)} Han outside 1000–1200`,
    );
    const unit = lesson.unit!;
    for (const locale of locales)
      assert.equal(
        unit.readingTranslation[locale]!.split("\n\n").length,
        lesson.text.split("\n\n").length,
        `${lesson.id}: ${locale} paragraph alignment`,
      );
    assert.ok(unit.readingTranslation.vi!.split(/\s+/u).length >= 600);
    assert.ok(unit.readingTranslation.en!.split(/\s+/u).length >= 500);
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
    for (const point of unit.teachingPoints)
      for (const example of point.examples)
        assert.equal(example.translation.zh, example.text);
    for (const task of unit.tasks) {
      assert.equal(task.minLength, 350);
      assert.equal(task.maxLength, 700);
      assert.ok(
        han(task.model) >= task.minLength && han(task.model) <= task.maxLength,
        `${task.id}: worked model outside declared bounds`,
      );
    }
    const typing = lesson.questions.find(
      (question) => question.type === "typing",
    )!;
    assert.ok(typing, lesson.id);
    const target = (text: string) => text.replace(/[^\p{Script=Han}]/gu, "");
    assert.ok(
      !target(typing.prompt).includes(target(typing.answer)),
      `${typing.id}: ordered key exposed`,
    );
  }
});

test("planned Mandarin 9 units 01–10 supply comparative interpretation, complete teaching and productive transfer", () => {
  for (const id of [
    "zh-9-01",
    "zh-9-02",
    "zh-9-03",
    "zh-9-04",
    "zh-9-05",
    "zh-9-06",
    "zh-9-07",
    "zh-9-08",
    "zh-9-09",
    "zh-9-10",
  ]) {
    const lesson = lessons.find((item) => item.id === id);
    assert.ok(lesson, `${id}: planned advanced unit missing`);
    for (const marker of [/虚构/u, /来源甲/u, /来源乙/u])
      assert.match(lesson.text, marker);
    assert.ok(lesson.vocabulary.length >= 12 && lesson.vocabulary.length <= 18);
    assert.equal(lesson.questions.length, 7);
    const choices = lesson.questions.filter((question) => question.options);
    assert.equal(choices.length, 6);
    const positions: number[] = [];
    for (const question of choices) {
      assert.equal(new Set(question.options).size, 3);
      assert.equal(
        question.options!.filter((option) => option === question.answer).length,
        1,
      );
      positions.push(question.options!.indexOf(question.answer));
    }
    for (const position of [0, 1, 2])
      assert.equal(positions.filter((value) => value === position).length, 2);
    const unit = lesson.unit!;
    assert.ok(unit.objectives.length >= 3);
    assert.ok(unit.teachingPoints.length >= 2);
    for (const point of unit.teachingPoints) {
      assert.ok(point.examples.length >= 2);
      for (const locale of locales)
        assert.ok(point.explanation[locale]!.length >= 40);
    }
    assert.ok(unit.pronunciation.length >= 2);
    for (const tip of unit.pronunciation)
      for (const locale of locales) assert.ok(tip.guide[locale]!.length >= 30);
    assert.deepEqual(
      new Set(unit.tasks.map((task) => task.kind)),
      new Set(["writing", "speaking"]),
    );
    assert.ok(unit.tasks.every((task) => task.rubric.length >= 4));
    assert.ok(unit.review.length >= 2);
  }
});
