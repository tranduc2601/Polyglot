import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { readFile } from "node:fs/promises";
import { chineseLevel7ExpansionLessons as additions } from "../apps/learning/curriculum/expansion/zh-7.js";
import { chineseLevel6ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-6.js";
import { chineseLevel5ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-5.js";
import { chineseLevel4ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-4.js";
import { chineseLevel3ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-3.js";
import { chineseLevel2ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-2.js";
import { chineseLevel1ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-1.js";
import { chineseFoundationExpansionLessons } from "../apps/learning/curriculum/expansion/zh-foundations.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";
import { lessonSchema } from "../apps/learning/schemas.js";

test("Chinese7 adds ten contextual units with short practice, optional paragraphs, complete pinyin and source-bound questions", async () => {
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from({ length: 10 }, (_, i) => `zh-7-${i + 11}`),
  );
  const seen = new Set(
    [
      ...lessons,
      ...chineseFoundationExpansionLessons,
      ...chineseLevel1ExpansionLessons,
      ...chineseLevel2ExpansionLessons,
      ...chineseLevel3ExpansionLessons,
      ...chineseLevel4ExpansionLessons,
      ...chineseLevel5ExpansionLessons,
      ...chineseLevel6ExpansionLessons,
    ].map((l) => l.text),
  );
  for (const lesson of additions) {
    assert.equal(lesson.courseId, "zh-7");
    assert.equal(lesson.level, 7);
    assert.equal(lesson.unit!.band, "Chinese 7");
    const size = (lesson.text.match(/\p{Script=Han}/gu) ?? []).length;
    assert.ok(size >= 700 && size <= 850, `${lesson.id}: ${size}`);
    assert.ok(!seen.has(lesson.text));
    seen.add(lesson.text);
    const unit = lesson.unit!;
    assert.equal(unit.readingTranslation.zh, lesson.text);
    assert.match(lesson.text, /虚构/u);
    assert.match(lesson.text, /来源甲/u);
    assert.match(lesson.text, /来源乙/u);
    const paragraphs = lesson.text.split("\n\n").length;
    assert.ok(paragraphs >= 2, lesson.id);
    for (const locale of ["vi", "en", "zh"])
      assert.equal(
        unit.readingTranslation[locale]!.split("\n\n").length,
        paragraphs,
        lesson.id,
      );
    assert.equal(lesson.minutes, 50);
    assert.ok(
      lesson.vocabulary.length >= 14 &&
        new Set(lesson.vocabulary.map((v) => v.term)).size ===
          lesson.vocabulary.length,
      lesson.id,
    );
    assert.ok(lesson.vocabulary.every((v) => v.pinyin));
    assert.ok(unit.objectives.length >= 2 && unit.teachingPoints.length >= 2);
    assert.ok(
      validPhoneticAnnotations(unit, lesson.audioLocale) &&
        unit.pronunciation.every((p) => p.annotations?.length),
    );
    assert.ok(validWritingTasks(unit.tasks));
    assert.equal(unit.pronunciation.length, 2);
    assert.ok(
      unit.readingTranslation.vi!.split(/\s+/u).length >= 450,
      lesson.id,
    );
    assert.ok(
      unit.readingTranslation.en!.split(/\s+/u).length >= 350,
      lesson.id,
    );
    const paragraph = unit.tasks.filter((t) => t.practiceTier === "paragraph");
    assert.equal(paragraph.length, 1, lesson.id);
    assert.equal(paragraph[0]!.optional, true);
    assert.equal(paragraph[0]!.minLength, 220);
    assert.equal(paragraph[0]!.maxLength, 500);
    assert.notEqual(paragraph[0]!.model, lesson.text);
    const speak = unit.tasks.find((t) => t.kind === "speaking")!;
    assert.equal(speak.minLength, 220);
    assert.equal(speak.maxLength, 500);
    assert.ok(
      lesson.questions.length >= 7 &&
        lesson.questions.some((q) => q.skill === "listening"),
    );
    const positions = lesson.questions
      .filter((q) => q.type === "choice")
      .map((q) => {
        assert.equal(q.options!.length, 4);
        assert.equal(new Set(q.options).size, 4);
        return q.options!.indexOf(q.answer);
      });
    assert.ok(
      positions.length >= 6 &&
        new Set(positions).size > 1 &&
        positions.every((p) => p >= 0),
    );
    assert.ok(
      lesson.questions.some(
        (q) => q.type === "typing" && !q.prompt.includes(q.answer),
      ),
      lesson.id,
    );
    for (const task of unit.tasks) {
      const size = productiveLength(task.model, task.lengthUnit);
      assert.ok(size >= task.minLength && size <= task.maxLength, task.id);
      assert.ok(task.rubric.length >= 3);
      if (task.practiceTier === "paragraph") {
        assert.equal(task.optional, true);
        continue;
      }
      assert.ok(!task.optional);
      if (task.kind === "writing") {
        assert.equal(task.practiceTier, "sentence");
        for (const char of task.model.match(/\p{Script=Han}/gu) ?? []) {
          const data = JSON.parse(
            await readFile(
              `node_modules/hanzi-writer-data/${char}.json`,
              "utf8",
            ),
          );
          assert.ok(
            data.strokes.length > 0 &&
              data.medians.length === data.strokes.length,
            `${lesson.id}: ${char}`,
          );
        }
      }
    }
  }
});

test("Chinese7 candidates meet strict editor schema and twenty-unit structure while all newly recorded models remain gated", async () => {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  app.post("/draft", { schema: { body: lessonSchema } }, async () => ({
    accepted: true,
  }));
  try {
    for (const lesson of additions) {
      const response = await app.inject({
        method: "POST",
        url: "/draft",
        payload: lesson,
      });
      assert.equal(response.statusCode, 200, `${lesson.id}: ${response.body}`);
    }
  } finally {
    await app.close();
  }
  const originals = lessons
    .filter((l) => l.courseId === "zh-7")
    .map((l) => ({
      ...l,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        revision: "p07-zh-7-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  const units = [...originals, ...additions];
  assert.equal(units.length, 20);
  assert.deepEqual(
    validateCurriculumRelease({
      course: { ...courses.find((c) => c.id === "zh-7")!, lessonCount: 20 },
      lessons: units,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "HSK",
        version: "HSK syllabus2025-11, printed implementation2026-07",
        sourceUrl:
          "https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf",
        targetBand: "Chinese7 practice; no certified HSK equivalence",
      },
      blueprintRef: "p07-zh-7-v1",
      audioReady: () => true,
    }),
    [],
  );
  const media = await verifyCurriculumAudio(additions);
  assert.ok(additions.every((l) => !media.ready[l.id]));
  assert.ok(
    additions.every((l) => !lessons.some((current) => current.id === l.id)),
  );
});
