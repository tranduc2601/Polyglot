import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import type { ContentLesson } from "../apps/learning/content.js";

const wordCount = (text: string) => text.trim().split(/\s+/u).length;
const localeComplete = (value: Record<string, string>) =>
  ["vi", "en", "zh"].every((locale) => Boolean(value[locale]?.trim()));

async function loadFoundation() {
  assert.ok(
    existsSync(
      new URL("../apps/learning/curriculum/en-a1.ts", import.meta.url),
    ),
    "A1 content is missing",
  );
  assert.ok(
    existsSync(
      new URL("../apps/learning/curriculum/en-a2.ts", import.meta.url),
    ),
    "A2 content is missing",
  );
  return Promise.all([
    import("../apps/learning/curriculum/en-a1.js"),
    import("../apps/learning/curriculum/en-a2.js"),
  ]);
}

test("foundation courses provide progressive, substantial units with complete localizations", async () => {
  const modules = await loadFoundation();
  const ids = new Set<string>();
  for (const [index, module] of modules.entries()) {
    const band = index === 0 ? "A1" : "A2";
    const prefix = `en-${band.toLowerCase()}`;
    assert.equal(module.course.id, prefix);
    assert.equal(module.course.language, "en");
    assert.equal(module.course.level, band);
    assert.equal(module.course.script, "Latin");
    assert.equal(module.course.lessonCount, 12);
    assert.equal(module.lessons.length, 12);
    assert.ok(
      localeComplete(module.course.title) &&
        localeComplete(module.course.description),
    );
    for (const [position, lesson] of module.lessons.entries()) {
      assert.equal(
        lesson.id,
        `${prefix}-${String(position + 1).padStart(2, "0")}`,
      );
      assert.equal(lesson.courseId, prefix);
      assert.equal(lesson.position, position + 1);
      assert.equal(lesson.level, index + 1);
      assert.equal(lesson.version, 1);
      assert.equal(lesson.audioLocale, "en-US");
      assert.ok(lesson.minutes >= 20 && lesson.minutes <= 35);
      assert.ok(
        wordCount(lesson.text) >= (index === 0 ? 70 : 120),
        `${lesson.id}: thin passage`,
      );
      assert.ok(
        wordCount(lesson.text) <= (index === 0 ? 130 : 180),
        `${lesson.id}: excessive passage`,
      );
      assert.ok(
        !ids.has(lesson.text),
        "Passages must be original to each unit",
      );
      ids.add(lesson.text);
      assert.ok(
        localeComplete(lesson.title) && localeComplete(lesson.explanation),
      );
      assert.ok(lesson.unit);
      assert.equal(lesson.unit.band, band);
      assert.ok(localeComplete(lesson.unit.readingTranslation));
      assert.equal(lesson.unit.readingTranslation.en, lesson.text);
      assert.ok(
        lesson.unit.objectives.length >= 2 &&
          lesson.unit.objectives.every(localeComplete),
      );
      assert.ok(lesson.unit.teachingPoints.length >= 2);
      for (const point of lesson.unit.teachingPoints) {
        assert.ok(
          localeComplete(point.title) && localeComplete(point.explanation),
        );
        assert.ok(point.examples.length >= 2);
        assert.ok(
          point.examples.every((example) =>
            localeComplete(example.translation),
          ),
        );
      }
      assert.ok(
        lesson.vocabulary.length >= 12 && lesson.vocabulary.length <= 18,
      );
      assert.ok(
        lesson.vocabulary.every((word) => localeComplete(word.meaning)),
      );
      assert.ok(lesson.unit.pronunciation.length >= 2);
      assert.ok(
        lesson.unit.pronunciation.every((tip) => localeComplete(tip.guide)),
      );
      assert.ok(
        lesson.unit.review.length >= 2 &&
          lesson.unit.review.every(localeComplete),
      );
      assert.ok(
        lesson.unit.sources.some((source) => {
          const url = new URL(source.url);
          return (
            url.protocol === "https:" &&
            ["coe.int", "www.coe.int"].includes(url.hostname)
          );
        }),
      );
    }
  }
});

test("foundation assessments have unique keys, distinct options and productive typing", async () => {
  const modules = await loadFoundation();
  const ids = new Set<string>();
  for (const lesson of modules.flatMap(
    (module) => module.lessons,
  ) as ContentLesson[]) {
    assert.equal(lesson.questions.length, 7);
    assert.ok(lesson.questions.some((question) => question.type === "typing"));
    for (const question of lesson.questions) {
      assert.ok(!ids.has(question.id));
      ids.add(question.id);
      assert.ok(question.id.startsWith(`${lesson.id}-q`));
      assert.ok(
        question.prompt.trim() &&
          question.answer.trim() &&
          question.feedback.trim(),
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

test("every foundation unit includes doable writing and speaking models with specific review criteria", async () => {
  const modules = await loadFoundation();
  for (const lesson of modules.flatMap((module) => module.lessons)) {
    assert.ok(lesson.unit);
    assert.equal(lesson.unit.tasks.length, 2);
    for (const kind of ["writing", "speaking"] as const) {
      const task:
        NonNullable<ContentLesson["unit"]>["tasks"][number] | undefined =
        lesson.unit.tasks.find((item) => item.kind === kind);
      assert.ok(task, `${lesson.id}: ${kind} task missing`);
      assert.equal(task.id, `${lesson.id}-${kind}`);
      assert.equal(task.lengthUnit, "words");
      assert.ok(task.minLength > 0 && task.maxLength > task.minLength);
      const length = wordCount(task.model);
      assert.ok(
        length >= task.minLength && length <= task.maxLength,
        `${lesson.id} ${kind}: model ${length} outside limits`,
      );
      assert.ok(localeComplete(task.prompt));
      assert.ok(task.rubric.length >= 3 && task.rubric.every(localeComplete));
    }
  }
});
