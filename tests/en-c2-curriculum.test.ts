import assert from "node:assert/strict";
import { test } from "node:test";
import { course, lessons } from "../apps/learning/curriculum/en-c2.js";

const words = (text: string) =>
  text.trim().split(/\s+/u).filter(Boolean).length;
const localized = (value: Record<string, string>, label: string) => {
  for (const locale of ["vi", "en", "zh"])
    assert.ok(value[locale]?.trim(), `${label}: ${locale}`);
  assert.ok(
    !/[\u3400-\u9fff]/u.test(value.vi!),
    `${label}: Chinese in Vietnamese`,
  );
  assert.match(value.zh!, /[\u3400-\u9fff]/u, `${label}: Chinese absent`);
};

test("C2 authored drafts retain readable translations and usable productive examples before catalog publication", () => {
  assert.ok(lessons.length > 0);
  for (const lesson of lessons) {
    assert.ok(lesson.unit, lesson.id);
    localized(lesson.explanation, `${lesson.id} explanation`);
    localized(lesson.unit.readingTranslation, `${lesson.id} reading`);
    const paragraphs = lesson.text.split("\n\n").length;
    for (const locale of ["vi", "zh"]) {
      assert.equal(
        lesson.unit.readingTranslation[locale]!.split("\n\n").length,
        paragraphs,
        `${lesson.id}: ${locale} paragraph alignment`,
      );
    }
    assert.ok(
      words(lesson.text) >= 550 && words(lesson.text) <= 700,
      `${lesson.id}: reading length`,
    );
    for (const task of lesson.unit.tasks) {
      localized(task.prompt, task.id);
      assert.ok(
        words(task.model) >= task.minLength &&
          words(task.model) <= task.maxLength,
        `${task.id}: ${words(task.model)} words`,
      );
    }
    for (const question of lesson.questions) {
      assert.doesNotMatch(
        question.prompt,
        /\b(?:vocabulary list|worked model|self-review rubric)\b/iu,
        `${question.id}: assessment depends on hidden teaching material`,
      );
      if (question.type === "typing") {
        assert.ok(
          !question.prompt
            .toLowerCase()
            .includes(question.answer.toLowerCase()),
          `${question.id}: typing prompt repeats the complete answer`,
        );
        const count = question.prompt.match(
          /\b(?:Copy|Type) the (two|three|four|five|six|seven|eight|nine|ten)-word (?:scope )?phrase\b/u,
        )?.[1];
        const counts: Record<string, number> = {
          two: 2,
          three: 3,
          four: 4,
          five: 5,
          six: 6,
          seven: 7,
          eight: 8,
          nine: 9,
          ten: 10,
        };
        if (count)
          assert.equal(
            words(question.answer),
            counts[count],
            `${question.id}: instruction word count`,
          );
      }
    }
  }
});

test("C2 source comparison drafts provide interpretation and independent productive practice", () => {
  for (const id of [
    "en-c2-06",
    "en-c2-07",
    "en-c2-08",
    "en-c2-09",
    "en-c2-10",
  ]) {
    const lesson = lessons.find((value) => value.id === id);
    assert.ok(lesson, `${id}: planned advanced unit missing`);
    assert.ok(lesson.unit);
    assert.match(lesson.text, /Source A/u);
    assert.match(lesson.text, /Source B/u);
    assert.match(lesson.text, /fictional|simulation/u);
    assert.equal(
      lesson.questions.filter((value) => value.type === "choice").length,
      6,
    );
    const correctPositions = new Set<number>();
    for (const question of lesson.questions) {
      assert.ok(question.prompt.length >= 20 && question.feedback.length >= 30);
      if (question.options) {
        assert.equal(question.options.length, 3);
        assert.equal(new Set(question.options).size, 3);
        assert.equal(
          question.options.filter((value) => value === question.answer).length,
          1,
        );
        correctPositions.add(question.options.indexOf(question.answer));
      } else assert.ok(words(question.answer) >= 3);
    }
    assert.equal(correctPositions.size, 3, `${id}: answer-position variation`);
    assert.deepEqual(
      new Set(lesson.unit.tasks.map((value) => value.kind)),
      new Set(["writing", "speaking"]),
    );
    for (const task of lesson.unit.tasks) {
      assert.ok(task.rubric.length >= 3);
      for (const criterion of task.rubric) localized(criterion, task.id);
    }
  }
});

test("C2 has twelve original sustained units with explicitly simulated contrasting sources", () => {
  assert.equal(course.id, "en-c2");
  assert.equal(course.level, "C2");
  assert.equal(course.language, "en");
  assert.equal(course.script, "Latin");
  assert.equal(course.lessonCount, 12);
  assert.equal(lessons.length, 12);
  const readings = new Set<string>();
  for (const [index, lesson] of lessons.entries()) {
    assert.equal(lesson.id, `en-c2-${String(index + 1).padStart(2, "0")}`);
    assert.equal(lesson.courseId, course.id);
    assert.equal(lesson.position, index + 1);
    assert.equal(lesson.level, 6);
    assert.equal(lesson.version, 1);
    assert.equal(lesson.audioLocale, "en-US");
    assert.ok(lesson.minutes >= 35 && lesson.minutes <= 50);
    assert.ok(
      words(lesson.text) >= 550 && words(lesson.text) <= 700,
      `${lesson.id}: ${words(lesson.text)} words`,
    );
    assert.match(lesson.text, /Source A/u);
    assert.match(lesson.text, /Source B/u);
    assert.match(lesson.text, /fictional|simulation/u);
    localized(lesson.title, lesson.id);
    localized(lesson.explanation, lesson.id);
    readings.add(lesson.text);
  }
  assert.equal(readings.size, 12);
});

test("C2 paragraph renderings and specific teaching material retain tri-locale coverage", () => {
  assert.equal(lessons.length, 12);
  for (const lesson of lessons) {
    const unit = lesson.unit;
    assert.ok(unit, lesson.id);
    assert.equal(unit.band, "C2");
    localized(unit.readingTranslation, `${lesson.id} reading`);
    assert.equal(unit.readingTranslation.en, lesson.text);
    const paragraphs = lesson.text.split("\n\n").length;
    assert.ok(paragraphs >= 6);
    assert.equal(unit.readingTranslation.vi!.split("\n\n").length, paragraphs);
    assert.equal(unit.readingTranslation.zh!.split("\n\n").length, paragraphs);
    assert.ok(
      unit.readingTranslation.vi!.length > 1800 &&
        unit.readingTranslation.zh!.length > 650,
    );
    assert.ok(unit.objectives.length >= 2);
    for (const value of unit.objectives) localized(value, lesson.id);
    assert.ok(unit.teachingPoints.length >= 2);
    for (const point of unit.teachingPoints) {
      localized(point.title, lesson.id);
      localized(point.explanation, lesson.id);
      assert.ok(point.examples.length >= 2);
      for (const example of point.examples) {
        assert.equal(example.translation.en, example.text);
        localized(example.translation, lesson.id);
      }
    }
    assert.ok(lesson.vocabulary.length >= 12);
    assert.equal(
      new Set(lesson.vocabulary.map((entry) => entry.term)).size,
      lesson.vocabulary.length,
    );
    for (const entry of lesson.vocabulary)
      localized(entry.meaning, `${lesson.id} ${entry.term}`);
    assert.ok(unit.pronunciation.length >= 2);
    for (const item of unit.pronunciation) localized(item.guide, lesson.id);
    assert.ok(unit.review.length >= 2);
    for (const review of unit.review) localized(review, lesson.id);
    assert.ok(
      unit.sources.some(
        (source) => new URL(source.url).hostname === "www.coe.int",
      ),
    );
  }
});

test("C2 assessment supports source interpretation and constrained precise typing", () => {
  assert.equal(lessons.length, 12);
  const ids = new Set<string>();
  const positions = new Set<number>();
  for (const lesson of lessons) {
    assert.equal(lesson.questions.length, 7);
    assert.equal(lesson.questions.filter((q) => q.type === "typing").length, 1);
    for (const question of lesson.questions) {
      assert.ok(!ids.has(question.id));
      ids.add(question.id);
      assert.ok(question.prompt.length >= 20 && question.feedback.length >= 30);
      if (question.options) {
        assert.equal(question.options.length, 3);
        assert.equal(new Set(question.options).size, 3);
        assert.equal(
          question.options.filter((value) => value === question.answer).length,
          1,
        );
        positions.add(question.options.indexOf(question.answer));
      } else
        assert.ok(
          words(question.answer) >= 3,
          `${question.id}: phrase-level typing`,
        );
    }
  }
  assert.equal(positions.size, 3);
});

test("C2 productive models and review criteria require distinct substantial work", () => {
  assert.equal(lessons.length, 12);
  const prompts = new Set<string>();
  const models = new Set<string>();
  for (const lesson of lessons) {
    assert.ok(lesson.unit);
    assert.deepEqual(
      new Set(lesson.unit.tasks.map((task) => task.kind)),
      new Set(["writing", "speaking"]),
    );
    for (const task of lesson.unit.tasks) {
      assert.equal(task.id, `${lesson.id}-${task.kind}`);
      localized(task.prompt, task.id);
      assert.equal(task.lengthUnit, "words");
      assert.ok(task.minLength >= (task.kind === "writing" ? 210 : 150));
      assert.ok(task.maxLength > task.minLength);
      assert.ok(
        words(task.model) >= task.minLength &&
          words(task.model) <= task.maxLength,
        `${task.id}: ${words(task.model)} words`,
      );
      assert.ok(task.rubric.length >= 3);
      for (const criterion of task.rubric) localized(criterion, task.id);
      prompts.add(task.prompt.en!);
      models.add(task.model);
    }
  }
  assert.equal(prompts.size, 24);
  assert.equal(models.size, 24);
});
