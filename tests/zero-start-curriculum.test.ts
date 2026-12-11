import assert from "node:assert/strict";
import test from "node:test";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import type { ContentLesson } from "../apps/learning/content.js";
import { withPhoneticAnnotations } from "../apps/learning/curriculum/phonetic-annotations.js";
import {
  course as enCourse,
  lessons as enLessons,
} from "../apps/learning/curriculum/en-a0-survival.js";
import {
  course as zhCourse,
  lessons as zhLessons,
} from "../apps/learning/curriculum/zh-hsk0-survival.js";

const REQUIRED_30_RADICALS = [
  "人",
  "口",
  "日",
  "月",
  "水",
  "火",
  "木",
  "土",
  "女",
  "子",
  "心",
  "手",
  "目",
  "山",
  "大",
  "言",
  "食",
  "金",
  "门",
  "车",
  "马",
  "贝",
  "页",
  "足",
  "走",
  "病",
  "雨",
  "刀",
  "力",
  "王",
];

function assertSurvivalLessons(
  courseId: string,
  expectedPrefix: string,
  expectedLocale: string,
  expectedNotation: "ipa" | "pinyin",
  list: ContentLesson[],
) {
  assert.equal(list.length, 10);
  const expectedIds = Array.from(
    { length: 10 },
    (_, index) => `${expectedPrefix}-${String(index + 1).padStart(2, "0")}`,
  );
  assert.deepEqual(
    list.map((lesson) => lesson.id),
    expectedIds,
  );

  for (let index = 0; index < list.length; index += 1) {
    const raw = list[index]!;
    const lesson = withPhoneticAnnotations(raw);
    assert.equal(lesson.courseId, courseId);
    assert.equal(lesson.position, index + 1);
    assert.equal(lesson.audioLocale, expectedLocale);
    assert.ok(
      lesson.minutes >= 5 && lesson.minutes <= 8,
      `${lesson.id} minutes=${lesson.minutes} outside [5, 8]`,
    );
    assert.ok(lesson.title.vi?.trim(), `${lesson.id} missing vi title`);
    assert.ok(lesson.title.en?.trim(), `${lesson.id} missing en title`);
    assert.ok(lesson.title.zh?.trim(), `${lesson.id} missing zh title`);

    assert.ok(lesson.unit, `${lesson.id} missing unit`);
    assert.ok(lesson.unit.objectives.length >= 2, `${lesson.id} needs >=2 objectives`);
    assert.ok(
      lesson.unit.teachingPoints.length >= 1,
      `${lesson.id} needs >=1 teachingPoint`,
    );
    for (const point of lesson.unit.teachingPoints) {
      assert.ok(point.examples.length >= 1, `${lesson.id} teachingPoint needs examples`);
    }

    assert.ok(
      lesson.unit.pronunciation.length >= 2,
      `${lesson.id} needs >=2 pronunciation items`,
    );
    for (const item of lesson.unit.pronunciation) {
      assert.ok(item.guide.vi?.trim(), `${lesson.id} missing vi guide on ${item.text}`);
      assert.ok(item.guide.en?.trim(), `${lesson.id} missing en guide on ${item.text}`);
      assert.ok(item.guide.zh?.trim(), `${lesson.id} missing zh guide on ${item.text}`);
      assert.ok(
        item.annotations && item.annotations.length > 0,
        `${lesson.id} missing phonetic annotations on ${item.text}`,
      );
      for (const annotation of item.annotations) {
        assert.equal(annotation.notation, expectedNotation);
        assert.ok(annotation.value.trim().length > 0);
        assert.ok(annotation.startOffset >= 0);
        assert.ok(annotation.endOffset > annotation.startOffset);
      }
      if (expectedNotation === "pinyin") {
        assert.ok(item.pinyin && item.pinyin.trim().length > 0, `${lesson.id} missing pinyin on ${item.text}`);
      }
    }

    assert.ok(validWritingTasks(lesson.unit.tasks), `${lesson.id} invalid writing tasks`);
    const writingTasks = lesson.unit.tasks.filter(
      (task) => task.kind === "writing" && !task.optional,
    );
    const speakingTasks = lesson.unit.tasks.filter(
      (task) => task.kind === "speaking" && !task.optional,
    );
    assert.ok(writingTasks.length >= 1, `${lesson.id} needs non-optional writing task`);
    assert.ok(speakingTasks.length >= 1, `${lesson.id} needs non-optional speaking task`);
    assert.ok(lesson.unit.review.length >= 1, `${lesson.id} needs review items`);
    assert.ok(lesson.unit.sources.length >= 1, `${lesson.id} needs sources`);

    assert.ok(lesson.questions.length >= 3, `${lesson.id} needs >=3 questions`);
    const choiceQuestions = lesson.questions.filter((q) => q.type === "choice");
    const typingQuestions = lesson.questions.filter((q) => q.type === "typing");
    assert.ok(choiceQuestions.length >= 1, `${lesson.id} needs >=1 choice question`);
    assert.ok(typingQuestions.length >= 1, `${lesson.id} needs >=1 typing question`);

    for (const question of choiceQuestions) {
      assert.ok(question.options && question.options.length === 4, `${question.id} needs 4 options`);
      assert.equal(new Set(question.options).size, 4, `${question.id} options must be unique`);
      assert.ok(
        question.options.includes(question.answer),
        `${question.id} answer must appear in options`,
      );
    }
  }
}

test("en-a0-survival defines 10 trilingual Zero-Start micro-lessons with full pedagogy and IPA", () => {
  assert.equal(enCourse.id, "en-a0-survival");
  assert.equal(enCourse.language, "en");
  assert.equal(enCourse.lessonCount, 10);
  assert.ok(enCourse.title.vi?.trim());
  assert.ok(enCourse.title.en?.trim());
  assert.ok(enCourse.title.zh?.trim());

  assertSurvivalLessons("en-a0-survival", "en-a0", "en-US", "ipa", enLessons);
});

test("zh-hsk0-survival defines 10 trilingual Zero-Start micro-lessons with tones, pinyin, and 30 radicals", () => {
  assert.equal(zhCourse.id, "zh-hsk0-survival");
  assert.equal(zhCourse.language, "zh");
  assert.equal(zhCourse.lessonCount, 10);
  assert.equal(zhCourse.script, "Simplified");
  assert.ok(zhCourse.title.vi?.trim());
  assert.ok(zhCourse.title.en?.trim());
  assert.ok(zhCourse.title.zh?.trim());

  assertSurvivalLessons("zh-hsk0-survival", "zh-hsk0", "zh-CN", "pinyin", zhLessons);

  for (const lesson of zhLessons) {
    assert.ok(lesson.vocabulary.length >= 4, `${lesson.id} needs vocabulary`);
    for (const entry of lesson.vocabulary) {
      assert.ok(
        entry.pinyin && entry.pinyin.trim().length > 0,
        `${lesson.id} vocab ${entry.term} missing pinyin`,
      );
    }
  }

  const radicalLessonsCorpus = zhLessons
    .slice(6, 8)
    .map(
      (lesson) =>
        lesson.text +
        " " +
        lesson.vocabulary.map((item) => item.term).join(" "),
    )
    .join(" ");

  for (const radical of REQUIRED_30_RADICALS) {
    assert.ok(
      radicalLessonsCorpus.includes(radical),
      `zh-hsk0-07..08 must cover radical "${radical}"`,
    );
  }
});
