import test from "node:test";
import assert from "node:assert/strict";
import { course, lessons } from "../apps/learning/curriculum/zh-4.js";
const han = (text: string) => (text.match(/\p{Script=Han}/gu) ?? []).length;

test("Mandarin level4 has ten complete contextual units with feasible productive models and full renditions", () => {
  assert.equal(course.id, "zh-4");
  assert.equal(course.lessonCount, 10);
  assert.equal(lessons.length, 10);
  assert.equal(new Set(lessons.map((lesson) => lesson.text)).size, 10);
  const questionIds = new Set<string>();
  for (const [position, lesson] of lessons.entries()) {
    assert.equal(lesson.id, `zh-4-${String(position + 1).padStart(2, "0")}`);
    assert.equal(lesson.level, 4);
    assert.equal(lesson.version, 1);
    assert.equal(lesson.audioLocale, "zh-CN");
    assert.ok(han(lesson.text) >= 320 && han(lesson.text) <= 420);
    assert.ok(lesson.unit);
    const unit = lesson.unit;
    assert.equal(unit.readingTranslation.zh, lesson.text);
    assert.ok(unit.readingTranslation.vi!.split(/\s+/).length >= 150);
    assert.ok(unit.readingTranslation.en!.split(/\s+/).length >= 180);
    assert.ok(lesson.vocabulary.length >= 14);
    assert.equal(lesson.questions.length, 7);
    for (const question of lesson.questions) {
      assert.ok(!questionIds.has(question.id));
      questionIds.add(question.id);
      assert.ok(question.prompt && question.answer && question.feedback);
      if (question.options) {
        assert.equal(new Set(question.options).size, question.options.length);
        assert.equal(
          question.options.filter((option) => option === question.answer)
            .length,
          1,
        );
      }
    }
    assert.ok(lesson.questions.some((question) => question.type === "typing"));
    assert.deepEqual(
      new Set(unit.tasks.map((task) => task.kind)),
      new Set(["writing", "speaking"]),
    );
    for (const task of unit.tasks) {
      assert.equal(task.lengthUnit, "characters");
      assert.ok(task.minLength >= 100);
      assert.ok(
        han(task.model) >= task.minLength && han(task.model) <= task.maxLength,
      );
      assert.ok(task.rubric.length >= 3);
      for (const locale of ["vi", "en", "zh"] as const) {
        assert.ok(task.prompt[locale]);
        assert.ok(task.rubric.every((criterion) => criterion[locale]));
      }
    }
    assert.ok(
      unit.teachingPoints.length >= 2 &&
        unit.pronunciation.length >= 2 &&
        unit.review.length >= 2,
    );
    assert.ok(
      unit.sources.every((source) => new URL(source.url).protocol === "https:"),
    );
  }
});
