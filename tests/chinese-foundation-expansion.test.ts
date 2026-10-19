import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { readFile } from "node:fs/promises";
import { chineseFoundationExpansionLessons as additions } from "../apps/learning/curriculum/expansion/zh-foundations.js";
import { courses, lessons } from "../apps/learning/content.js";
import { validPhoneticAnnotations } from "../apps/learning/phonetics.js";
import { validWritingTasks } from "../packages/contracts/learning-unit.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { validateCurriculumRelease } from "../apps/learning/curriculum-releases.js";
import { verifyCurriculumAudio } from "../apps/learning/curriculum-media.js";
import { lessonSchema } from "../apps/learning/schemas.js";

test("Chinese foundations adds seventeen contextual units with character-sized practice, bound pinyin and usable questions", async () => {
  assert.deepEqual(
    additions.map((l) => l.id),
    Array.from(
      { length: 17 },
      (_, i) => `zh-foundations-${String(i + 4).padStart(2, "0")}`,
    ),
  );
  const seen = new Set(lessons.map((l) => l.text));
  for (const lesson of additions) {
    assert.equal(lesson.courseId, "zh-foundations");
    assert.equal(lesson.audioLocale, "zh-CN");
    assert.equal(lesson.unit!.band, "Foundation");
    const chars = lesson.text.match(/\p{Script=Han}/gu)!.length;
    assert.ok(
      chars >= 30 && chars <= 170,
      `${lesson.id}: ${chars} Han characters`,
    );
    assert.ok(!seen.has(lesson.text), lesson.id);
    seen.add(lesson.text);
    const unit = lesson.unit!;
    assert.equal(unit.readingTranslation.zh, lesson.text);
    assert.ok(
      unit.objectives.length >= 2 && unit.teachingPoints.length >= 2,
      lesson.id,
    );
    assert.ok(validWritingTasks(unit.tasks), lesson.id);
    assert.ok(validPhoneticAnnotations(unit, lesson.audioLocale), lesson.id);
    assert.ok(
      unit.pronunciation.every((p) => p.annotations?.length),
      lesson.id,
    );
    const positions = lesson.questions
      .filter((q) => q.type === "choice")
      .map((q) => {
        assert.equal(q.options!.length, 4, lesson.id);
        assert.equal(new Set(q.options).size, 4, lesson.id);
        return q.options!.indexOf(q.answer);
      });
    assert.ok(
      positions.length >= 3 &&
        new Set(positions).size > 1 &&
        positions.every((i) => i >= 0),
      lesson.id,
    );
    assert.ok(
      lesson.questions.some((q) => q.skill === "listening"),
      lesson.id,
    );
    assert.ok(
      lesson.questions.some(
        (q) => q.type === "typing" && !q.prompt.includes(q.answer),
      ),
      lesson.id,
    );
    for (const t of unit.tasks) {
      const n = productiveLength(t.model, t.lengthUnit);
      assert.equal(t.lengthUnit, "characters");
      assert.ok(
        n >= t.minLength && n <= t.maxLength,
        `${t.id}: model out of bounds`,
      );
      assert.ok(
        t.rubric.length >= 3 && !t.optional && t.practiceTier !== "paragraph",
        t.id,
      );
      assert.ok(
        !/[A-Za-zü]/u.test(t.model),
        `${t.id}: recorded models use Han text`,
      );
      if (t.kind === "writing")
        for (const char of t.model.match(/\p{Script=Han}/gu) ?? []) {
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
  assert.ok(
    additions
      .slice(0, 7)
      .every((l) =>
        l.unit!.tasks.some(
          (t) => t.kind === "writing" && t.practiceTier === "glyph",
        ),
      ),
  );
  assert.ok(
    additions
      .slice(-6)
      .every((l) =>
        l.unit!.tasks.some(
          (t) => t.kind === "writing" && t.practiceTier === "sentence",
        ),
      ),
  );
});

test("Chinese candidates meet the strict editor schema and a twenty-unit release structure while unrecorded audio prevents publication", async () => {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  app.post("/candidate", { schema: { body: lessonSchema } }, async () => ({
    accepted: true,
  }));
  try {
    for (const lesson of additions) {
      const response = await app.inject({
        method: "POST",
        url: "/candidate",
        payload: lesson,
      });
      assert.equal(response.statusCode, 200, `${lesson.id}: ${response.body}`);
    }
  } finally {
    await app.close();
  }
  const original = lessons
    .filter((l) => l.courseId === "zh-foundations")
    .map((l) => ({
      ...l,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        revision: "p07-foundation-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  const units = [...original, ...additions];
  assert.equal(units.length, 20);
  assert.deepEqual(
    validateCurriculumRelease({
      course: {
        ...courses.find((c) => c.id === "zh-foundations")!,
        lessonCount: 20,
      },
      lessons: units,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "custom",
        version: "Hanyu Pinyin Scheme 1958",
        sourceUrl:
          "https://www.moe.gov.cn/jyb_sjzl/ziliao/A19/195802/t19580201_186000.html",
        targetBand: "Foundation practice; no certified HSK equivalence",
      },
      blueprintRef: "p07-zh-foundations-v1",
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
