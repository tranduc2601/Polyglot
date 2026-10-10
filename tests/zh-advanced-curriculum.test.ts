import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import type { Course } from "../packages/contracts/index.js";
import type { ContentLesson } from "../apps/learning/content.js";

const han = (text: string) => [...text].filter((char) => /\p{Script=Han}/u.test(char)).length;
const localized = (value: Record<string, string>) => ["vi", "en", "zh"].every((locale) => Boolean(value[locale]?.trim()));
async function load(level: number) {
  assert.ok(existsSync(new URL(`../apps/learning/curriculum/zh-${level}.ts`, import.meta.url)), `Chinese ${level}: authoring missing`);
  return import(`../apps/learning/curriculum/zh-${level}.js`) as Promise<{course: Course; lessons: ContentLesson[]}>;
}

for (const level of [7, 8, 9]) {
  test(`Chinese ${level}: ten sustained original units with stable metadata`, async () => {
    const { course, lessons } = await load(level);
    assert.equal(course.id, `zh-${level}`);
    assert.equal(course.language, "zh");
    assert.equal(course.script, "Simplified");
    assert.equal(course.lessonCount, 10);
    assert.equal(lessons.length, 10);
    assert.ok(localized(course.title) && localized(course.description));
    const bounds = level === 7 ? [700, 850] : level === 8 ? [850, 1000] : [1000, 1200];
    const readings = new Set<string>();
    for (const [index, lesson] of lessons.entries()) {
      assert.equal(lesson.id, `zh-${level}-${String(index + 1).padStart(2, "0")}`);
      assert.equal(lesson.courseId, course.id);
      assert.equal(lesson.level, level);
      assert.equal(lesson.position, index + 1);
      assert.equal(lesson.version, 1);
      assert.equal(lesson.audioLocale, "zh-CN");
      assert.ok(lesson.minutes >= 40 && lesson.minutes <= 60);
      assert.ok(han(lesson.text) >= bounds[0]! && han(lesson.text) <= bounds[1]!, `${lesson.id}: ${han(lesson.text)} Han`);
      assert.ok(!readings.has(lesson.text)); readings.add(lesson.text);
      assert.match(lesson.text, /虚构/u);
      assert.match(lesson.text, /来源甲/u);
      assert.match(lesson.text, /来源乙/u);
      assert.ok(lesson.vocabulary.length >= 12 && lesson.vocabulary.length <= 18);
      assert.equal(new Set(lesson.vocabulary.map((entry) => entry.term)).size, lesson.vocabulary.length);
      assert.ok(lesson.vocabulary.every((entry) => entry.pinyin?.trim() && localized(entry.meaning)));
    }
  });
  test(`Chinese ${level}: content questions have valid distinct keys and constructed typing`, async () => {
    const { lessons } = await load(level);
    assert.equal(lessons.length, 10);
    const ids = new Set<string>();
    const positions: number[] = [];
    for (const lesson of lessons) {
      assert.equal(lesson.questions.length, 7);
      assert.equal(lesson.questions.filter((entry) => entry.type === "typing").length, 1);
      for (const question of lesson.questions) {
        assert.ok(!ids.has(question.id)); ids.add(question.id);
        assert.ok(question.id.startsWith(`${lesson.id}-q`));
        assert.ok(question.prompt.trim() && question.answer.trim() && question.feedback.trim());
        if (question.type === "choice") {
          assert.ok(question.options && question.options.length === 3);
          assert.equal(new Set(question.options).size, 3);
          assert.equal(question.options.filter((entry) => entry === question.answer).length, 1);
          positions.push(question.options.indexOf(question.answer));
        } else assert.equal(question.skill, "typing");
      }
    }
    assert.deepEqual(new Set(positions), new Set([0, 1, 2]));
    for (const position of [0, 1, 2]) assert.ok(positions.filter((entry) => entry === position).length <= positions.length / 2);
  });
  test(`Chinese ${level}: complete renditions, teaching, prosody and substantial productive models`, async () => {
    const { lessons } = await load(level);
    assert.equal(lessons.length, 10);
    for (const lesson of lessons) {
      assert.ok(localized(lesson.title) && localized(lesson.explanation));
      assert.ok(lesson.unit);
      const unit = lesson.unit;
      assert.equal(unit.band, `Chinese ${level}`);
      assert.ok(localized(unit.readingTranslation));
      assert.equal(unit.readingTranslation.zh, lesson.text);
      for (const locale of ["vi", "en"]) assert.equal(unit.readingTranslation[locale]!.split(/\n\n/u).length, lesson.text.split(/\n\n/u).length);
      assert.ok(unit.objectives.length >= 2 && unit.objectives.every(localized));
      assert.ok(unit.teachingPoints.length >= 2);
      for (const point of unit.teachingPoints) {
        assert.ok(localized(point.title) && localized(point.explanation));
        assert.ok(point.examples.length >= 2);
        assert.ok(point.examples.every((entry) => entry.text.trim() && entry.pinyin?.trim() && localized(entry.translation)));
      }
      assert.ok(unit.pronunciation.length >= 2 && unit.pronunciation.every((tip) => tip.text.trim() && tip.pinyin?.trim() && localized(tip.guide)));
      assert.equal(unit.tasks.length, 2);
      for (const kind of ["writing", "speaking"] as const) {
        const task = unit.tasks.find((entry) => entry.kind === kind);
        assert.ok(task);
        assert.equal(task.id, `${lesson.id}-${kind}`);
        assert.equal(task.lengthUnit, "characters");
        assert.ok(task.minLength >= (level === 7 ? 220 : level === 8 ? 280 : 350));
        assert.ok(task.maxLength > task.minLength);
        assert.ok(han(task.model) >= task.minLength && han(task.model) <= task.maxLength, `${lesson.id} ${kind}: ${han(task.model)} Han outside bounds`);
        assert.ok(localized(task.prompt) && task.rubric.length >= 3 && task.rubric.every(localized));
      }
      assert.ok(unit.review.length >= 2 && unit.review.every(localized));
      assert.ok(unit.sources.some((source) => { const url = new URL(source.url); return url.protocol === "https:" && url.hostname === "www.moe.gov.cn"; }));
    }
  });
}
