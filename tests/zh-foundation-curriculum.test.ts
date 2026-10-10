import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import type { ContentLesson } from "../apps/learning/content.js";

async function curriculum(level: number) {
  assert.ok(
    existsSync(`apps/learning/curriculum/zh-${level}.ts`),
    `Mandarin level ${level} must have original curriculum`,
  );
  return import(`../apps/learning/curriculum/zh-${level}.js`) as Promise<{
    course: {
      id: string;
      lessonCount: number;
      language: string;
      script: string;
    };
    lessons: ContentLesson[];
  }>;
}
const hanCount = (text: string) =>
  [...text].filter((character) => /\p{Script=Han}/u.test(character)).length;
const locales = ["vi", "en", "zh"];

test("Mandarin levels 1–3 supply thirty distinct graded units with contextual readings and valid answer keys", async () => {
  const passages = new Set<string>();
  const questionIds = new Set<string>();
  for (const level of [1, 2, 3]) {
    const { course, lessons } = await curriculum(level);
    assert.equal(course.id, `zh-${level}`);
    assert.equal(course.language, "zh");
    assert.equal(course.script, "Simplified");
    assert.equal(course.lessonCount, 10);
    assert.equal(lessons.length, 10);
    const bounds =
      level === 1 ? [80, 140] : level === 2 ? [140, 220] : [220, 320];
    for (const [index, lesson] of lessons.entries()) {
      assert.equal(
        lesson.id,
        `zh-${level}-${String(index + 1).padStart(2, "0")}`,
      );
      assert.equal(lesson.courseId, course.id);
      assert.equal(lesson.position, index + 1);
      assert.equal(lesson.level, level);
      assert.equal(lesson.version, 2);
      assert.equal(lesson.audioLocale, "zh-CN");
      assert.ok(lesson.minutes >= 20 && lesson.minutes <= 35);
      assert.ok(
        hanCount(lesson.text) >= bounds[0]! &&
          hanCount(lesson.text) <= bounds[1]!,
        `${lesson.id}: ${hanCount(lesson.text)} Han characters`,
      );
      assert.ok(!passages.has(lesson.text));
      passages.add(lesson.text);
      assert.ok(
        lesson.vocabulary.length >= 12 && lesson.vocabulary.length <= 18,
      );
      assert.equal(
        new Set(lesson.vocabulary.map((word) => word.term)).size,
        lesson.vocabulary.length,
      );
      for (const word of lesson.vocabulary) {
        assert.ok(
          word.pinyin?.trim(),
          `${lesson.id}: missing Pinyin for ${word.term}`,
        );
        for (const locale of locales) assert.ok(word.meaning[locale]?.trim());
      }
      assert.equal(lesson.questions.length, 7);
      assert.ok(
        lesson.questions.some((question) => question.type === "typing"),
      );
      for (const question of lesson.questions) {
        assert.ok(!questionIds.has(question.id));
        questionIds.add(question.id);
        assert.ok(question.answer.trim());
        assert.ok(question.feedback.trim());
        if (question.type === "choice") {
          assert.ok(question.options!.length >= 3);
          assert.equal(
            new Set(question.options).size,
            question.options!.length,
          );
          assert.equal(
            question.options!.filter((option) => option === question.answer)
              .length,
            1,
          );
        }
      }
    }
  }
  assert.equal(passages.size, 30);
});

test("answer placement varies and key questions require evidence rather than a fixed first-option strategy", async () => {
  for (const level of [1, 2, 3]) {
    const { lessons } = await curriculum(level);
    const choices = lessons.flatMap((lesson) =>
      lesson.questions.filter((question) => question.type === "choice"),
    );
    const positions = choices.map((question) =>
      question.options!.indexOf(question.answer),
    );
    assert.deepEqual(
      new Set(positions),
      new Set([0, 1, 2]),
      "Level " + level + ": use every answer position",
    );
    for (const position of [0, 1, 2])
      assert.ok(
        positions.filter((value) => value === position).length <=
          choices.length / 2,
        "Level " + level + ": answers concentrate at position " + position,
      );
  }
  const { lessons } = await curriculum(3);
  const answer = (lesson: string, question: number) =>
    lessons.find((value) => value.id === lesson)!.questions[question - 1]!
      .answer;
  assert.equal(
    answer("zh-3-01", 1),
    "电子版",
    "The digital deadline must remain distinct from the paper deadline",
  );
  assert.equal(
    answer("zh-3-03", 2),
    "声音清晰度；人物动机理解",
    "Audibility must not be conflated with comprehension",
  );
  assert.equal(
    answer("zh-3-05", 4),
    "这一页被删掉了。",
    "A missing page does not establish an agent or intent",
  );
  assert.equal(
    answer("zh-3-07", 1),
    "不能，已有其他活动",
    "The checked venue constraint changes the proposed backup",
  );
  assert.equal(
    answer("zh-3-10", 2),
    "十二人",
    "Learners must infer the expected count from fifteen minus three",
  );
  assert.equal(
    answer("zh-3-10", 5),
    "英文效果还需试用",
    "One language's trial does not establish the other language's effectiveness",
  );
});

test("each Mandarin unit teaches, models and reviews both spoken and written communication in all UI languages", async () => {
  for (const level of [1, 2, 3]) {
    const { lessons } = await curriculum(level);
    for (const lesson of lessons) {
      const unit = lesson.unit!;
      assert.ok(unit, lesson.id);
      assert.ok(unit.objectives.length >= 2);
      assert.ok(unit.teachingPoints.length >= 2);
      assert.ok(unit.pronunciation.length >= 2);
      assert.ok(unit.review.length >= 2);
      assert.ok(
        unit.sources.some((source) =>
          source.url.startsWith("https://www.moe.gov.cn/"),
        ),
      );
      for (const locale of locales) {
        assert.ok(
          unit.readingTranslation[locale]!.length >= 50,
          `${lesson.id}: short ${locale} reading translation`,
        );
        for (const objective of unit.objectives)
          assert.ok(objective[locale]?.trim());
        for (const point of unit.teachingPoints) {
          assert.ok(point.title[locale]?.trim());
          assert.ok(point.explanation[locale]!.length >= 30);
          assert.ok(point.examples.length >= 2);
          for (const example of point.examples) {
            assert.ok(example.pinyin?.trim());
            assert.ok(example.translation[locale]?.trim());
          }
        }
        for (const pronunciation of unit.pronunciation)
          assert.ok(pronunciation.guide[locale]?.trim());
      }
      assert.deepEqual(
        new Set(unit.tasks.map((task) => task.kind)),
        new Set(["writing", "speaking"]),
      );
      for (const task of unit.tasks) {
        assert.equal(task.lengthUnit, "characters");
        assert.ok(task.minLength > 0 && task.maxLength >= task.minLength);
        assert.ok(
          hanCount(task.model) >= task.minLength &&
            hanCount(task.model) <= task.maxLength,
          `${lesson.id}: model outside task length`,
        );
        assert.ok(task.rubric.length >= 3);
        for (const locale of locales) {
          assert.ok(task.prompt[locale]?.trim());
          for (const criterion of task.rubric)
            assert.ok(criterion[locale]?.trim());
        }
      }
    }
  }
});

test("foundation sequence covers phonetics, radicals, core grammar, aspect and complements instead of repeated greeting lessons", async () => {
  const corpus: string[] = [];
  for (const level of [1, 2, 3]) {
    const { lessons } = await curriculum(level);
    corpus.push(
      lessons.map((lesson) => JSON.stringify(lesson.unit)).join("\n"),
    );
  }
  for (const concept of [
    "声母",
    "韵母",
    "轻声",
    "笔画",
    "部首",
    "不是",
    "吗",
    "的",
    "量词",
    "没",
    "在",
  ])
    assert.ok(corpus[0]!.includes(concept), `Level 1 missing ${concept}`);
  for (const concept of ["了", "过", "着", "比", "要", "会", "可以"])
    assert.ok(corpus[1]!.includes(concept), `Level 2 missing ${concept}`);
  for (const concept of ["补语", "把", "被", "因为", "虽然", "如果"])
    assert.ok(corpus[2]!.includes(concept), `Level 3 missing ${concept}`);
  assert.ok(
    corpus[0]!.includes("nǐ hǎo") && corpus[0]!.includes("ní hǎo"),
    "Citation-tone spelling must be distinguished from connected third-tone sandhi",
  );
});
