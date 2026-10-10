import { test } from "node:test";
import assert from "node:assert/strict";
import {
  course as b1,
  lessons as b1Lessons,
} from "../apps/learning/curriculum/en-b1.js";
import {
  course as b2,
  lessons as b2Lessons,
} from "../apps/learning/curriculum/en-b2.js";

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const localized = (value: Record<string, string>, label: string) => {
  for (const locale of ["vi", "en", "zh"])
    assert.ok(value[locale]?.trim().length, `${label}: ${locale} missing`);
  assert.ok(
    /[a-zà-ỹ]/i.test(value.vi!),
    `${label}: Vietnamese text must not accidentally contain only Chinese`,
  );
  assert.ok(
    !/[\u3400-\u9fff]/.test(value.vi!),
    `${label}: Chinese leaked into Vietnamese`,
  );
  assert.ok(
    !/[\u3400-\u9fff]/.test(value.en!),
    `${label}: Chinese leaked into English`,
  );
  assert.ok(
    /[\u3400-\u9fff]/.test(value.zh!),
    `${label}: Chinese explanation missing`,
  );
};

for (const [course, lessons, level, minimum, maximum] of [
  [b1, b1Lessons, 3, 200, 300],
  [b2, b2Lessons, 4, 300, 400],
] as const) {
  test(`${course.id}: twelve substantial communication units retain ordered, additive IDs`, () => {
    assert.equal(lessons.length, 12);
    assert.equal(course.lessonCount, 12);
    assert.equal(course.script, "Latin");
    assert.equal(course.language, "en");
    assert.equal(course.level, level === 3 ? "B1" : "B2");
    const passages = new Set<string>();
    for (const [index, lesson] of lessons.entries()) {
      assert.equal(
        lesson.id,
        `${course.id}-${String(index + 1).padStart(2, "0")}`,
      );
      assert.equal(lesson.courseId, course.id);
      assert.equal(lesson.position, index + 1);
      assert.equal(lesson.level, level);
      assert.equal(lesson.version, 1);
      assert.equal(lesson.audioLocale, "en-US");
      assert.ok(lesson.minutes >= 25 && lesson.minutes <= 40);
      assert.ok(
        words(lesson.text) >= minimum && words(lesson.text) <= maximum,
        `${lesson.id}: ${words(lesson.text)} reading words`,
      );
      passages.add(lesson.text);
      localized(lesson.title, lesson.id);
      localized(lesson.explanation, lesson.id);
      assert.ok(lesson.vocabulary.length >= 12, `${lesson.id}: vocabulary`);
      assert.equal(
        new Set(lesson.vocabulary.map((v) => v.term)).size,
        lesson.vocabulary.length,
      );
      for (const entry of lesson.vocabulary)
        localized(entry.meaning, `${lesson.id} ${entry.term}`);
    }
    assert.equal(passages.size, 12);
  });

  test(`${course.id}: teaching, translations, pronunciation and productive tasks are usable`, () => {
    assert.equal(lessons.length, 12);
    const models = new Set<string>();
    const prompts = new Set<string>();
    for (const lesson of lessons) {
      const unit = lesson.unit;
      assert.ok(unit, `${lesson.id}: unit missing`);
      assert.equal(unit.band, course.level);
      assert.equal(unit.readingTranslation.en, lesson.text);
      localized(unit.readingTranslation, `${lesson.id} reading translation`);
      assert.ok(
        unit.readingTranslation.vi!.length >= 500,
        `${lesson.id}: full Vietnamese translation`,
      );
      assert.ok(
        unit.readingTranslation.zh!.length >= 300,
        `${lesson.id}: full Chinese translation`,
      );
      assert.ok(unit.objectives.length >= 2);
      assert.ok(unit.teachingPoints.length >= 2);
      for (const objective of unit.objectives) localized(objective, lesson.id);
      for (const point of unit.teachingPoints) {
        localized(point.title, lesson.id);
        localized(point.explanation, lesson.id);
        assert.ok(point.examples.length >= 2);
        for (const example of point.examples) {
          assert.equal(example.translation.en, example.text);
          localized(example.translation, lesson.id);
        }
      }
      assert.ok(unit.pronunciation.length >= 1);
      for (const item of unit.pronunciation) localized(item.guide, lesson.id);
      assert.deepEqual(
        new Set(unit.tasks.map((task) => task.kind)),
        new Set(["writing", "speaking"]),
      );
      for (const task of unit.tasks) {
        assert.ok(task.id.startsWith(lesson.id));
        localized(task.prompt, lesson.id);
        prompts.add(task.prompt.en!);
        assert.equal(task.lengthUnit, "words");
        assert.ok(task.minLength >= 60 && task.maxLength > task.minLength);
        assert.ok(
          words(task.model) >= task.minLength &&
            words(task.model) <= task.maxLength,
          `${task.id}: model has ${words(task.model)} words, expected ${task.minLength}-${task.maxLength}`,
        );
        assert.ok(task.rubric.length >= 3);
        for (const criterion of task.rubric) localized(criterion, task.id);
        models.add(task.model);
      }
      assert.ok(unit.review.length >= 2);
      for (const review of unit.review)
        localized(review, `${lesson.id} review`);
      assert.ok(
        unit.sources.some((source) =>
          /^https:\/\/(www\.coe\.int|rm\.coe\.int)\//.test(source.url),
        ),
        `${lesson.id}: primary CEFR reference`,
      );
    }
    assert.equal(
      models.size,
      24,
      "each productive task needs its own contextual worked model",
    );
    assert.equal(
      prompts.size,
      24,
      "productive prompts must require distinct contextual work",
    );
  });

  test(`${course.id}: assessment has unique choices, varied positions and typing`, () => {
    assert.equal(lessons.length, 12);
    const ids = new Set<string>();
    const answerPositions = new Set<number>();
    for (const lesson of lessons) {
      assert.ok(
        lesson.questions.length >= 6 && lesson.questions.length <= 8,
        lesson.id,
      );
      assert.ok(
        lesson.questions.some((question) => question.type === "typing"),
        lesson.id,
      );
      for (const question of lesson.questions) {
        assert.ok(!ids.has(question.id), `${question.id}: duplicate`);
        ids.add(question.id);
        assert.ok(question.id.startsWith(lesson.id));
        assert.ok(
          question.prompt.length >= 12 && question.feedback.length >= 12,
        );
        if (question.type === "choice") {
          assert.ok(question.options && question.options.length >= 3);
          assert.equal(
            new Set(question.options.map((option) => option.toLowerCase()))
              .size,
            question.options.length,
          );
          assert.equal(
            question.options.filter((option) => option === question.answer)
              .length,
            1,
          );
          answerPositions.add(question.options.indexOf(question.answer));
        } else
          assert.ok(
            question.answer.trim().length >= 8,
            `${question.id}: typing answer scope`,
          );
      }
    }
    assert.equal(
      answerPositions.size,
      3,
      "correct choices must not all appear in the same position",
    );
  });
}
