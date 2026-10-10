import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import type { Course } from "../packages/contracts/index.js";
import type { ContentLesson } from "../apps/learning/content.js";

async function curriculum(level: number) {
  assert.ok(
    existsSync("apps/learning/curriculum/zh-" + level + ".ts"),
    "Mandarin intermediate level " + level + " is required",
  );
  return import("../apps/learning/curriculum/zh-" + level + ".js") as Promise<{
    course: Course;
    lessons: ContentLesson[];
  }>;
}
const hanCount = (text: string) =>
  [...text].filter((character) => /\p{Script=Han}/u.test(character)).length;
const words = (text: string) => text.trim().split(/\s+/).length;
const locales = ["vi", "en", "zh"];

for (const level of [5, 6]) {
  test(`authored Mandarin level ${level} productive examples satisfy their declared task lengths`, async () => {
    const { lessons } = await curriculum(level);
    assert.ok(
      Array.isArray(lessons),
      `Mandarin ${level}: exported lesson bank missing`,
    );
    assert.ok(lessons.length > 0);
    for (const lesson of lessons) {
      assert.ok(lesson.unit, lesson.id);
      const inspectLocale = (value: unknown, path: string): void => {
        if (!value || typeof value !== "object") return;
        const entry = value as Record<string, unknown>;
        if (typeof entry.vi === "string")
          assert.match(
            entry.vi,
            /\p{Script=Latin}/u,
            `${path}: Vietnamese rendering is untranslated`,
          );
        for (const [key, child] of Object.entries(entry))
          inspectLocale(child, `${path}.${key}`);
      };
      inspectLocale(lesson, lesson.id);
      for (const tip of lesson.unit.pronunciation)
        for (const locale of locales)
          assert.ok(
            tip.guide[locale]!.length >= 25,
            `${lesson.id}: ${locale} pronunciation guide needs actionable instructions`,
          );
      for (const point of lesson.unit.teachingPoints) {
        for (const example of point.examples)
          assert.equal(
            example.translation.zh,
            example.text,
            `${lesson.id}: target example rendering changed the sentence`,
          );
      }
      for (const task of lesson.unit.tasks) {
        assert.equal(task.lengthUnit, "characters");
        const length = hanCount(task.model);
        assert.ok(
          length >= task.minLength && length <= task.maxLength,
          `${task.id}: ${length} Han characters outside ${task.minLength}–${task.maxLength}`,
        );
      }
    }
  });
}

for (const [level, positions] of [
  [5, [3, 4, 5, 6, 7, 8, 9, 10]],
  [6, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
] as const) {
  test(`Mandarin level ${level} planned discourse units include complete practice`, async () => {
    const { lessons } = await curriculum(level);
    assert.ok(
      Array.isArray(lessons),
      `Mandarin ${level}: exported lesson bank missing`,
    );
    for (const position of positions) {
      const id = `zh-${level}-${String(position).padStart(2, "0")}`;
      const lesson = lessons.find((item) => item.id === id);
      assert.ok(lesson, `${id}: planned intermediate practice missing`);
      assert.ok(lesson.unit);
      assert.ok(
        hanCount(lesson.text) >= (level === 5 ? 420 : 550) &&
          hanCount(lesson.text) <= (level === 5 ? 550 : 700),
        `${id}: sustained reading`,
      );
      const paragraphs = lesson.text.split("\n\n").length;
      for (const locale of locales)
        assert.equal(
          lesson.unit.readingTranslation[locale]!.split("\n\n").length,
          paragraphs,
          `${id}: ${locale} paragraph alignment`,
        );
      assert.equal(lesson.questions.length, 7);
      assert.equal(
        lesson.questions.filter((question) => question.type === "typing")
          .length,
        1,
      );
      assert.ok(lesson.vocabulary.length >= 12);
      assert.ok(
        words(lesson.unit.readingTranslation.en!) >= (level === 5 ? 200 : 250),
        `${id}: full English rendition`,
      );
      assert.ok(
        words(lesson.unit.readingTranslation.vi!) >= (level === 5 ? 250 : 320),
        `${id}: full Vietnamese rendition`,
      );
      for (const point of lesson.unit.teachingPoints) {
        assert.ok(point.examples.length >= 2);
        for (const locale of locales)
          assert.ok(point.explanation[locale]!.length >= 40);
      }
      const positions = new Set<number>();
      for (const question of lesson.questions) {
        if (question.options) {
          assert.equal(
            question.options.filter((value) => value === question.answer)
              .length,
            1,
          );
          positions.add(question.options.indexOf(question.answer));
        }
      }
      assert.equal(positions.size, 3);
      assert.equal(lesson.unit.tasks.length, 2);
      for (const task of lesson.unit.tasks) {
        const length = hanCount(task.model);
        assert.ok(
          length >= task.minLength && length <= task.maxLength,
          task.id,
        );
        for (const locale of locales) assert.ok(task.prompt[locale]?.trim());
      }
    }
  });
}

test("Mandarin levels 4–6 contain thirty distinct longer readings, seven usable questions each and valid metadata", async () => {
  const passages = new Set<string>();
  const ids = new Set<string>();
  for (const level of [4, 5, 6]) {
    const { course, lessons } = await curriculum(level);
    assert.equal(course.id, "zh-" + level);
    assert.equal(course.language, "zh");
    assert.equal(course.script, "Simplified");
    assert.equal(course.lessonCount, 10);
    assert.equal(lessons.length, 10);
    const bounds =
      level === 4 ? [320, 420] : level === 5 ? [420, 550] : [550, 700];
    const positions: number[] = [];
    for (const [index, lesson] of lessons.entries()) {
      assert.equal(
        lesson.id,
        "zh-" + level + "-" + String(index + 1).padStart(2, "0"),
      );
      assert.equal(lesson.courseId, course.id);
      assert.equal(lesson.position, index + 1);
      assert.equal(lesson.version, 1);
      assert.equal(lesson.level, level);
      assert.equal(lesson.audioLocale, "zh-CN");
      assert.ok(lesson.minutes >= 35 && lesson.minutes <= 45);
      const length = hanCount(lesson.text);
      assert.ok(
        length >= bounds[0]! && length <= bounds[1]!,
        lesson.id + ": " + length + " Han characters",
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
        assert.ok(word.pinyin?.trim());
        for (const locale of locales) assert.ok(word.meaning[locale]?.trim());
      }
      assert.equal(lesson.questions.length, 7);
      assert.equal(
        lesson.questions.filter((question) => question.type === "typing")
          .length,
        1,
      );
      for (const question of lesson.questions) {
        assert.ok(!ids.has(question.id));
        ids.add(question.id);
        assert.ok(question.answer.trim());
        assert.ok(question.feedback.trim());
        if (question.type === "choice") {
          assert.equal(question.options!.length, 3);
          assert.equal(new Set(question.options).size, 3);
          assert.equal(
            question.options!.filter((option) => option === question.answer)
              .length,
            1,
          );
          positions.push(question.options!.indexOf(question.answer));
        }
      }
    }
    assert.deepEqual(new Set(positions), new Set([0, 1, 2]));
    for (const position of [0, 1, 2])
      assert.ok(
        positions.filter((value) => value === position).length <=
          positions.length / 2,
      );
  }
  assert.equal(passages.size, 30);
});

test("intermediate units provide substantial trilingual teaching, renditions, prosody, productive models and recall", async () => {
  for (const level of [4, 5, 6]) {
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
      assert.ok(
        words(unit.readingTranslation.en!) >=
          (level === 4 ? 150 : level === 5 ? 200 : 250),
        lesson.id + ": short English rendition",
      );
      assert.ok(
        words(unit.readingTranslation.vi!) >=
          (level === 4 ? 180 : level === 5 ? 250 : 320),
        lesson.id + ": short Vietnamese rendition",
      );
      assert.ok(
        hanCount(unit.readingTranslation.zh!) >=
          (level === 4 ? 260 : level === 5 ? 350 : 450),
        lesson.id + ": short Chinese rendition",
      );
      for (const locale of locales) {
        for (const objective of unit.objectives)
          assert.ok(objective[locale]?.trim());
        for (const point of unit.teachingPoints) {
          assert.ok(point.title[locale]?.trim());
          assert.ok(point.explanation[locale]!.length >= 40);
          assert.ok(point.examples.length >= 2);
          for (const example of point.examples) {
            assert.ok(example.pinyin?.trim());
            assert.ok(example.translation[locale]?.trim());
          }
        }
        for (const pronunciation of unit.pronunciation) {
          assert.ok(pronunciation.pinyin?.trim());
          assert.ok(pronunciation.guide[locale]!.length >= 25);
        }
      }
      assert.deepEqual(
        new Set(unit.tasks.map((task) => task.kind)),
        new Set(["writing", "speaking"]),
      );
      for (const task of unit.tasks) {
        assert.equal(task.lengthUnit, "characters");
        assert.ok(
          task.minLength >= (level === 4 ? 100 : level === 5 ? 140 : 180),
        );
        assert.ok(
          hanCount(task.model) >= task.minLength &&
            hanCount(task.model) <= task.maxLength,
          lesson.id + ": model outside task bounds",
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

test("the sequence develops discourse and qualified claims instead of repeating elementary greetings", async () => {
  for (const [level, concepts] of [
    [4, ["由于", "既然", "并不是", "与其", "后来"]],
    [5, ["未必", "据", "一方面", "另一方面", "反而"]],
    [6, ["即使", "除非", "换言之", "然而", "假设"]],
  ] as const) {
    const { lessons } = await curriculum(level);
    const corpus = lessons
      .map((lesson) => JSON.stringify(lesson.unit))
      .join("\n");
    for (const concept of concepts)
      assert.ok(
        corpus.includes(concept),
        "Level " + level + ": missing " + concept,
      );
  }
});
