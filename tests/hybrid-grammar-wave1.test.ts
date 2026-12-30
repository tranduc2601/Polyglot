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

const SECRET = "grammar-wave1-test-secret-0123456789";

function allKnownLessonIds(): Set<string> {
  const ids = new Set<string>();
  for (const lesson of lessons) ids.add(lesson.id);
  for (const lesson of annotatedZeroStartLessons) ids.add(lesson.id);
  return ids;
}

test("GrammarPoint validator accepts valid points and rejects malformed payloads", () => {
  const sample: GrammarPoint = {
    id: "en-a0-sample-be",
    version: 1,
    language: "en",
    level: "A0",
    lessonIds: ["en-a0-02"],
    pattern: "be identity",
    formula: "S + am/is/are + N/Adj",
    explanation: {
      vi: "Dung am/is/are de noi ai hoac cai gi.",
      en: "Use am/is/are to state identity or description.",
      zh: "用 am/is/are 表示身份或特征。",
    },
    examples: [
      {
        target: "I am a student.",
        ipa: "/aɪ æm ə ˈstuːdənt/",
        gloss: { vi: "Toi la hoc sinh.", en: "I am a student.", zh: "我是学生。" },
        highlightSpan: [2, 4],
      },
      {
        target: "She is tired.",
        gloss: { vi: "Co ay met.", en: "She is tired.", zh: "她累了。" },
      },
    ],
    commonMistakes: [
      {
        wrong: "I is a student.",
        right: "I am a student.",
        why: {
          vi: "Chu ngu I luon di voi am.",
          en: "Subject I always takes am.",
          zh: "主语 I 必须搭配 am。",
        },
      },
    ],
    microDrills: [
      {
        id: "d1",
        kind: "cloze",
        prompt: { vi: "Dien tu", en: "Fill in", zh: "填空" },
        stem: "I ___ happy.",
        answer: "am",
        rationale: { vi: "I + am", en: "I + am", zh: "I + am" },
      },
      {
        id: "d2",
        kind: "reflex_choice",
        prompt: { vi: "Chon nhanh", en: "Pick fast", zh: "快选" },
        stem: "She ___ here.",
        options: ["am", "is", "are"],
        answer: "is",
        rationale: { vi: "She + is", en: "She + is", zh: "She + is" },
      },
      {
        id: "d3",
        kind: "spot_error",
        prompt: { vi: "Tim loi", en: "Fix error", zh: "改错" },
        stem: "They is teachers.",
        answer: "They are teachers.",
        rationale: { vi: "They + are", en: "They + are", zh: "They + are" },
      },
    ],
  };

  const valid = validateGrammarPoint(sample);
  assert.equal(valid.ok, true);

  const badVersion = validateGrammarPoint({ ...sample, version: 2 });
  assert.equal(badVersion.ok, false);

  const badHighlight = validateGrammarPoint({
    ...sample,
    examples: [
      { ...sample.examples[0], highlightSpan: [10, 2] },
      sample.examples[1],
    ],
  });
  assert.equal(badHighlight.ok, false);

  const tooFewDrills = validateGrammarPoint({
    ...sample,
    microDrills: sample.microDrills.slice(0, 2),
  });
  assert.equal(tooFewDrills.ok, false);

  const badKind = validateGrammarPoint({
    ...sample,
    microDrills: [
      { ...sample.microDrills[0], kind: "unknown" as unknown as "cloze" },
      sample.microDrills[1],
      sample.microDrills[2],
    ],
  });
  assert.equal(badKind.ok, false);
});

test("evaluateGrammarDrill handles all 5 drill kinds, CJK normalization, tiles, and empty submissions", () => {
  const basePrompt = { vi: "Lam bai", en: "Answer", zh: "作答" };
  const baseRationale = { vi: "Vi du", en: "Reason", zh: "解析" };

  assert.equal(
    evaluateGrammarDrill(
      { id: "c1", kind: "cloze", prompt: basePrompt, stem: "I ___ a teacher.", answer: "am", rationale: baseRationale },
      { text: "  AM! " },
    ).passed,
    true,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "r1", kind: "reflex_choice", prompt: basePrompt, stem: "She ___ here.", options: ["am", "is", "are"], answer: "is", rationale: baseRationale },
      { text: "is" },
    ).passed,
    true,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "t1", kind: "tile_order", prompt: basePrompt, stem: "我 / 是 / 学生", answer: "我是学生", rationale: baseRationale },
      { tiles: ["我", "是", "學生"] },
    ).passed,
    true,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "t2", kind: "tile_order", prompt: basePrompt, stem: "am / I / happy", answer: "I am happy", rationale: baseRationale },
      { tiles: ["I", "am", "happy"] },
    ).passed,
    true,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "s1", kind: "spot_error", prompt: basePrompt, stem: "他不去了昨天。", answer: "他昨天没去。", rationale: baseRationale },
      { text: "他昨天沒去" },
    ).passed,
    true,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "a1", kind: "audio_recall", prompt: basePrompt, stem: "Listen", answer: "Did you go?", rationale: baseRationale },
      { text: "did you go" },
    ).passed,
    true,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "e1", kind: "cloze", prompt: basePrompt, stem: "I ___ here.", answer: "am", rationale: baseRationale },
      { text: "   " },
    ).passed,
    false,
  );

  assert.equal(
    evaluateGrammarDrill(
      { id: "e2", kind: "tile_order", prompt: basePrompt, stem: "I / am", answer: "I am", rationale: baseRationale },
      { tiles: [] },
    ).passed,
    false,
  );
});

test("Wave 1 grammar dataset has 36 valid EN A0-A2 and ZH HSK1-3 modules with zero dangling lessonIds", () => {
  assert.equal(GRAMMAR_POINTS.length, 36);

  const enPoints = listGrammarPoints({ language: "en" });
  const zhPoints = listGrammarPoints({ language: "zh" });
  assert.equal(enPoints.length, 18);
  assert.equal(zhPoints.length, 18);

  assert.equal(listGrammarPoints({ language: "en", level: "A0" }).length, 6);
  assert.equal(listGrammarPoints({ language: "en", level: "A1" }).length, 6);
  assert.equal(listGrammarPoints({ language: "en", level: "A2" }).length, 6);
  assert.equal(listGrammarPoints({ language: "zh", level: "HSK1" }).length, 8);
  assert.equal(listGrammarPoints({ language: "zh", level: "HSK2" }).length, 6);
  assert.equal(listGrammarPoints({ language: "zh", level: "HSK3" }).length, 4);

  const knownLessons = allKnownLessonIds();
  const seenIds = new Set<string>();
  const drillIds = new Set<string>();

  for (const point of GRAMMAR_POINTS) {
    assert.equal(seenIds.has(point.id), false, `duplicate grammar id: ${point.id}`);
    seenIds.add(point.id);

    const check = validateGrammarPoint(point);
    assert.equal(check.ok, true, `${point.id} invalid: ${check.ok ? "" : check.errors.join("; ")}`);

    assert.ok(point.lessonIds.length >= 1, `${point.id} missing lessonIds`);
    for (const lessonId of point.lessonIds) {
      assert.equal(
        knownLessons.has(lessonId),
        true,
        `${point.id} references unknown lessonId ${lessonId}`,
      );
    }

    for (const drill of point.microDrills) {
      assert.equal(drillIds.has(drill.id), false, `duplicate drill id: ${drill.id}`);
      drillIds.add(drill.id);
      const evalResult = evaluateGrammarDrill(drill, { text: drill.answer });
      assert.equal(evalResult.passed, true, `${drill.id} self-answer failed evaluation`);
    }
  }

  assert.ok(getGrammarPointById("en-a0-be-identity"));
  assert.ok(getGrammarPointById("zh-hsk1-shi"));
  assert.equal(getGrammarPointById("does-not-exist"), undefined);
  assert.ok(getGrammarPointsForLesson("en-a0-02").length >= 1);
  assert.ok(getGrammarPointsForLesson("zh-hsk0-06").length >= 1);
});

test("Learning and Gateway expose read-only grammar APIs with filtering, 404, and light lane", async () => {
  const db = await openDatabase({ name: "hybrid-grammar-wave1" });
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
    const listRes = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/grammar?language=en&level=A0",
    });
    assert.equal(listRes.statusCode, 200);
    const listBody = listRes.json() as {
      data: { version: number; count: number; items: GrammarPoint[] };
    };
    assert.equal(listBody.data.version, 1);
    assert.equal(listBody.data.count, 6);
    assert.equal(listBody.data.items.length, 6);

    const invalidFilterRes = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/grammar?language=fr",
    });
    assert.equal(invalidFilterRes.statusCode, 400);

    const detailRes = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/grammar/zh-hsk1-shi",
    });
    assert.equal(detailRes.statusCode, 200);
    const detailBody = detailRes.json() as { data: GrammarPoint };
    assert.equal(detailBody.data.id, "zh-hsk1-shi");

    const missingRes = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/grammar/not-a-real-grammar-point",
    });
    assert.equal(missingRes.statusCode, 404);

    const lessonRes = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/lessons/en-a0-02/grammar",
    });
    assert.equal(lessonRes.statusCode, 200);
    const lessonBody = lessonRes.json() as {
      data: { lessonId: string; count: number; items: GrammarPoint[] };
    };
    assert.equal(lessonBody.data.lessonId, "en-a0-02");
    assert.ok(lessonBody.data.count >= 1);

    const emptyLessonRes = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/lessons/unknown-lesson-99/grammar",
    });
    assert.equal(emptyLessonRes.statusCode, 200);
    const emptyLessonBody = emptyLessonRes.json() as {
      data: { lessonId: string; count: number; items: GrammarPoint[] };
    };
    assert.equal(emptyLessonBody.data.count, 0);
  } finally {
    await gatewayApp.close();
    await learningApp.close();
    await db.close();
  }
});
