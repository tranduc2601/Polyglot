import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateGrammarDrill,
  validateGrammarPoint,
  type GrammarPoint,
} from "../packages/contracts/grammar.js";
import {
  GRAMMAR_POINTS,
  getGrammarPointById,
  getGrammarPointsForLesson,
  listGrammarPoints,
} from "../apps/learning/grammar/index.js";
import {
  annotatedZeroStartLessons,
  lessons,
} from "../apps/learning/content.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { openDatabase } from "../packages/runtime/database.js";

const SECRET = "grammar-phase2-test-secret-0123456789";

function allKnownLessonIds(): Set<string> {
  const ids = new Set<string>();
  for (const lesson of lessons) ids.add(lesson.id);
  for (const lesson of annotatedZeroStartLessons) ids.add(lesson.id);
  return ids;
}

test("Phase 2 grammar dataset reaches 72+ points across EN A0-B2 and ZH HSK1-6 with zero duplicates or dead lessonIds", () => {
  assert.ok(
    GRAMMAR_POINTS.length >= 72,
    `expected >= 72 total grammar points, got ${GRAMMAR_POINTS.length}`,
  );

  const enPoints = listGrammarPoints({ language: "en" });
  const zhPoints = listGrammarPoints({ language: "zh" });
  assert.ok(enPoints.length >= 36, `expected >= 36 EN points, got ${enPoints.length}`);
  assert.ok(zhPoints.length >= 36, `expected >= 36 ZH points, got ${zhPoints.length}`);

  const enLevels = ["A0", "A1", "A2", "B1", "B2"] as const;
  for (const level of enLevels) {
    const items = listGrammarPoints({ language: "en", level });
    assert.ok(items.length >= 1, `missing EN level ${level}`);
  }

  const zhLevels = ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6"] as const;
  for (const level of zhLevels) {
    const items = listGrammarPoints({ language: "zh", level });
    assert.ok(items.length >= 1, `missing ZH level ${level}`);
  }

  const enIntermediate = [
    ...listGrammarPoints({ language: "en", level: "B1" }),
    ...listGrammarPoints({ language: "en", level: "B2" }),
  ];
  const zhIntermediate = [
    ...listGrammarPoints({ language: "zh", level: "HSK4" }),
    ...listGrammarPoints({ language: "zh", level: "HSK5" }),
    ...listGrammarPoints({ language: "zh", level: "HSK6" }),
  ];
  assert.ok(
    enIntermediate.length >= 18,
    `expected >= 18 EN B1-B2 points, got ${enIntermediate.length}`,
  );
  assert.ok(
    zhIntermediate.length >= 18,
    `expected >= 18 ZH HSK4-6 points, got ${zhIntermediate.length}`,
  );

  const knownLessons = allKnownLessonIds();
  const seenIds = new Set<string>();
  const seenDrillIds = new Set<string>();
  let deadLessonIdCount = 0;

  for (const point of GRAMMAR_POINTS) {
    assert.equal(seenIds.has(point.id), false, `duplicate grammar id: ${point.id}`);
    seenIds.add(point.id);

    const validation = validateGrammarPoint(point);
    assert.equal(
      validation.ok,
      true,
      `${point.id} invalid: ${validation.ok ? "" : validation.errors.join("; ")}`,
    );

    assert.ok(point.pattern.trim().length > 0, `${point.id} empty pattern`);
    assert.ok(point.formula.trim().length > 0, `${point.id} empty formula`);
    assert.ok(point.explanation.vi.trim().length > 0, `${point.id} empty explanation.vi`);
    assert.ok(point.explanation.en.trim().length > 0, `${point.id} empty explanation.en`);
    assert.ok(point.explanation.zh.trim().length > 0, `${point.id} empty explanation.zh`);

    assert.ok(point.commonMistakes.length >= 1, `${point.id} needs >= 1 wrong/right pair`);
    for (const mistake of point.commonMistakes) {
      assert.notEqual(
        mistake.wrong.trim(),
        mistake.right.trim(),
        `${point.id} wrong and right contrast must differ`,
      );
    }

    assert.ok(point.examples.length >= 2, `${point.id} needs >= 2 examples`);
    for (const example of point.examples) {
      if (point.language === "zh") {
        assert.ok(
          typeof example.pinyin === "string" && example.pinyin.trim().length > 0,
          `${point.id} Chinese example missing pinyin`,
        );
      }
    }

    assert.ok(point.microDrills.length >= 2, `${point.id} needs >= 2 microDrills`);
    for (const drill of point.microDrills) {
      assert.equal(seenDrillIds.has(drill.id), false, `duplicate drill id: ${drill.id}`);
      seenDrillIds.add(drill.id);
      if (drill.kind === "reflex_choice") {
        assert.ok(
          Array.isArray(drill.options) && drill.options.includes(drill.answer),
          `${drill.id} reflex_choice answer missing from options`,
        );
      }
      const evaluated = evaluateGrammarDrill(drill, { text: drill.answer });
      assert.equal(evaluated.passed, true, `${drill.id} answer failed evaluateGrammarDrill`);
    }

    for (const lessonId of point.lessonIds) {
      if (!knownLessons.has(lessonId)) {
        deadLessonIdCount += 1;
      }
    }
  }

  assert.equal(deadLessonIdCount, 0, `found ${deadLessonIdCount} dead lessonId references`);
});

test("Read-only grammar APIs filter EN B1-B2 and ZH HSK4-6 accurately and serve detail + lesson routes", async () => {
  const db = await openDatabase({ name: "grammar-phase2-b1b2-hsk46" });
  const learningApp = await createLearningApp({
    db,
    secret: SECRET,
  });
  await learningApp.listen({ port: 0, host: "127.0.0.1" });
  const learningAddr = learningApp.server.address();
  const learningPort = typeof learningAddr === "object" && learningAddr ? learningAddr.port : 0;

  const gatewayApp = await createGatewayApp({
    services: {
      identity: `http://127.0.0.1:${learningPort}`,
      learning: `http://127.0.0.1:${learningPort}`,
    },
    origin: "http://localhost:5173",
    secret: SECRET,
    secureCookies: false,
  });

  try {
    const levelCases: Array<{ language: "en" | "zh"; level: string; minCount: number }> = [
      { language: "en", level: "B1", minCount: 9 },
      { language: "en", level: "B2", minCount: 9 },
      { language: "zh", level: "HSK4", minCount: 6 },
      { language: "zh", level: "HSK5", minCount: 6 },
      { language: "zh", level: "HSK6", minCount: 6 },
    ];

    for (const testCase of levelCases) {
      const res = await gatewayApp.inject({
        method: "GET",
        url: `/api/v1/grammar?language=${testCase.language}&level=${testCase.level}`,
      });
      assert.equal(res.statusCode, 200);
      const body = res.json() as {
        data: { version: number; count: number; items: GrammarPoint[] };
      };
      assert.equal(body.data.version, 1);
      assert.equal(body.data.count, body.data.items.length);
      assert.ok(
        body.data.count >= testCase.minCount,
        `expected >= ${testCase.minCount} for ${testCase.language}/${testCase.level}, got ${body.data.count}`,
      );
      for (const item of body.data.items) {
        assert.equal(item.language, testCase.language);
        assert.equal(item.level, testCase.level);
      }
    }

    const sampleEn = listGrammarPoints({ language: "en", level: "B1" })[0];
    assert.ok(sampleEn, "expected at least one EN B1 grammar point");
    const detailEnRes = await gatewayApp.inject({
      method: "GET",
      url: `/api/v1/grammar/${sampleEn.id}`,
    });
    assert.equal(detailEnRes.statusCode, 200);
    const detailEnBody = detailEnRes.json() as { data: GrammarPoint };
    assert.equal(detailEnBody.data.id, sampleEn.id);
    assert.ok(getGrammarPointById(sampleEn.id));

    const sampleZh = listGrammarPoints({ language: "zh", level: "HSK6" })[0];
    assert.ok(sampleZh, "expected at least one ZH HSK6 grammar point");
    const detailZhRes = await gatewayApp.inject({
      method: "GET",
      url: `/api/v1/grammar/${sampleZh.id}`,
    });
    assert.equal(detailZhRes.statusCode, 200);
    const detailZhBody = detailZhRes.json() as { data: GrammarPoint };
    assert.equal(detailZhBody.data.id, sampleZh.id);
    assert.ok(getGrammarPointById(sampleZh.id));

    const enLessonId = sampleEn.lessonIds[0];
    assert.ok(enLessonId, "expected EN B1 grammar point to link at least one lessonId");
    const lessonEnRes = await gatewayApp.inject({
      method: "GET",
      url: `/api/v1/lessons/${enLessonId}/grammar`,
    });
    assert.equal(lessonEnRes.statusCode, 200);
    const lessonEnBody = lessonEnRes.json() as {
      data: { lessonId: string; count: number; items: GrammarPoint[] };
    };
    assert.equal(lessonEnBody.data.lessonId, enLessonId);
    assert.ok(lessonEnBody.data.count >= 1);
    assert.ok(lessonEnBody.data.items.some((item) => item.id === sampleEn.id));
    assert.ok(getGrammarPointsForLesson(enLessonId).some((item) => item.id === sampleEn.id));

    const zhLessonId = sampleZh.lessonIds[0];
    assert.ok(zhLessonId, "expected ZH HSK6 grammar point to link at least one lessonId");
    const lessonZhRes = await gatewayApp.inject({
      method: "GET",
      url: `/api/v1/lessons/${zhLessonId}/grammar`,
    });
    assert.equal(lessonZhRes.statusCode, 200);
    const lessonZhBody = lessonZhRes.json() as {
      data: { lessonId: string; count: number; items: GrammarPoint[] };
    };
    assert.equal(lessonZhBody.data.lessonId, zhLessonId);
    assert.ok(lessonZhBody.data.count >= 1);
    assert.ok(lessonZhBody.data.items.some((item) => item.id === sampleZh.id));
  } finally {
    await gatewayApp.close();
    await learningApp.close();
    await db.close();
  }
});
