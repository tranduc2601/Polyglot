import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  expandMultilingualQuery,
  foldTraditionalChinese,
  normalizeSearchText,
  scoreMultilingualMatch,
} from "../packages/contracts/multilingual-search.js";
import { createVaultStore } from "../apps/learning/vault.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { courses, lessons, type ContentLesson } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  detectPitchYin,
  extractPitchContour,
  CHINESE_TONE_TEMPLATES,
} from "../packages/contracts/pitch-tracker.js";
import { analyzeWordLevelPacingAndPitch } from "../packages/contracts/alignment-pacing.js";
import { createPinyinEngine } from "../packages/contracts/pinyin.js";
import {
  lessonWritingDrills,
  preloadWritingCharacterIndex,
} from "../apps/learning/writing-drills.js";
import { forecastRetentionCurve } from "../packages/contracts/fsrs-engine.js";
import {
  LIQUID_GLASS_PRESETS,
  computeLiquidGlassVectors,
} from "../apps/web/src/liquid-glass.js";
import type { SrsCard } from "../packages/contracts/srs.js";

test("TIER-A-01: foldTraditionalChinese & normalizeSearchText ASCII/Unicode fast-paths preserve exact output", () => {
  assert.equal(foldTraditionalChinese("Plain ASCII & Tiếng Việt 123"), "Plain ASCII & Tiếng Việt 123");
  assert.equal(foldTraditionalChinese("漢語學習・語法練習"), "汉语学习・语法练习");
  assert.equal(normalizeSearchText("Hello, World! 2026 [Test-01]\t\n"), "hello world 2026 test 01");
  assert.equal(normalizeSearchText("Đường phố Tiếng Việt & 語法!"), "duong pho tieng viet 语法");
  assert.equal(normalizeSearchText(""), "");
});

test("TIER-A-02: Vault inverted index matches brute-force scoring across tokens, substrings, 2-char words, CJK, Pinyin, plurals, and facets", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vault-tier-a-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "documents"));
  const hash = "e".repeat(64);
  await writeFile(join(root, "documents", `${hash}.md`), "# Fixture\nSample");

  const rawItems = [
    {
      id: "vault-000000000000000000000011",
      title: "Programmers & Grammar Essentials",
      kind: "section" as const,
      language: "en" as const,
      level: "B1-B2" as const,
      levels: ["B1-B2" as const],
      inferredLevel: false,
      category: "core-communication" as const,
      skillTags: ["grammar" as const, "reading" as const],
      sourceId: "s1",
      sourcePath: "s1.md",
      sourceHash: hash,
      startLine: 1,
      endLine: 10,
      excerpt: "Modern programming and sentence structure.",
      searchText: "programmers programming and grammar syntax",
    },
    {
      id: "vault-000000000000000000000012",
      title: "Artificial Intelligence (AI) Ethics",
      kind: "document" as const,
      language: "en" as const,
      level: "C1-C2" as const,
      levels: ["C1-C2" as const],
      inferredLevel: false,
      category: "tech-ai-semiconductor" as const,
      skillTags: ["reading" as const],
      sourceId: "s2",
      sourcePath: "s2.md",
      sourceHash: hash,
      startLine: 1,
      endLine: 10,
      excerpt: "Neural models and AI safety.",
      searchText: "artificial intelligence ai safety neural models",
    },
    {
      id: "vault-000000000000000000000013",
      title: "Paid Invoice Verification",
      kind: "section" as const,
      language: "en" as const,
      level: "A1-A2" as const,
      levels: ["A1-A2" as const],
      inferredLevel: false,
      category: "business-office" as const,
      skillTags: ["vocabulary" as const],
      sourceId: "s3",
      sourcePath: "s3.md",
      sourceHash: hash,
      startLine: 1,
      endLine: 10,
      excerpt: "Check paid receipt and family restaurant bill.",
      searchText: "paid receipt family restaurant bill",
    },
    {
      id: "vault-000000000000000000000014",
      title: "漢語問候：你好與自我介紹",
      kind: "section" as const,
      language: "zh" as const,
      level: "HSK1-3" as const,
      levels: ["HSK1-3" as const],
      inferredLevel: false,
      category: "core-communication" as const,
      skillTags: ["speaking" as const],
      sourceId: "s4",
      sourcePath: "s4.md",
      sourceHash: hash,
      startLine: 1,
      endLine: 10,
      excerpt: "你好，很高兴认识你。",
      searchText: "你好 与 自我介绍 问候 dialogue",
    },
    {
      id: "vault-000000000000000000000015",
      title: "Giao tiếp nhà hàng & Tiếng Việt",
      kind: "section" as const,
      language: "vi" as const,
      level: "A1-A2" as const,
      levels: ["A1-A2" as const],
      inferredLevel: false,
      category: "core-communication" as const,
      skillTags: ["listening" as const],
      sourceId: "s5",
      sourcePath: "s5.md",
      sourceHash: hash,
      startLine: 1,
      endLine: 10,
      excerpt: "Đặt bàn nhà hàng và gia đình.",
      searchText: "giao tiep nha hang tieng viet gia dinh",
    },
  ];

  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({ schemaVersion: 1, revision: "f".repeat(64), items: rawItems }),
  );
  const store = createVaultStore({ root });

  const queries = [
    "gram",
    "ai",
    "restaurants",
    "introductions",
    "families",
    "語法",
    "ni3 hao3",
    "giao tiếp",
    "ai restaurant",
    "nonexistentxyz",
  ];

  for (const q of queries) {
    const actual = await store.search({ q, pageSize: 20 });
    const expanded = expandMultilingualQuery(q);
    const brute = rawItems
      .map((item, idx) => {
        const langWords =
          item.language === "en"
            ? ["english"]
            : item.language === "zh"
              ? ["chinese", "mandarin"]
              : ["vietnamese"];
        const m = scoreMultilingualMatch(expanded, {
          primary: item.title,
          secondary: item.searchText,
          tags: [item.language, ...langWords, item.category, ...item.levels, ...item.skillTags],
        });
        return { item, idx, ...m };
      })
      .filter((e) => e.score > 0);
    const strict = brute.filter((e) => e.strictMatch);
    const expectedIds = (strict.length > 0 ? strict : brute)
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
      .map((e) => e.item.id);
    assert.deepEqual(
      actual.items.map((x) => x.id),
      expectedIds,
      `Vault query '${q}' must match brute-force result IDs identically`,
    );
    for (const item of actual.items) {
      assert.equal("searchText" in item, false);
    }
  }

  // Faceted query
  const facetPage = await store.search({
    q: "gram",
    language: ["en"],
    skillTags: ["grammar"],
  });
  assert.deepEqual(facetPage.items.map((i) => i.id), ["vault-000000000000000000000011"]);
  assert.equal(facetPage.facets.languages.find((l) => l.value === "en")?.count, 1);
});

test("TIER-A-03: searchLessons normalized cache hits consistently and invalidates on new published release", async () => {
  const db = await openDatabase({ name: `search-cache-${randomUUID().slice(0, 8)}` });
  try {
    const repo = await createLearningRepository(db);
    const course = courses.find((c) => c.id === "en-a1")!;
    const initialLessons = lessons.filter((l) => l.courseId === course.id);
    await publishFixtureCurriculum(db, course.id, initialLessons);

    const r1 = await repo.searchLessons({ q: "greetings", language: "en", limit: 10 });
    const r2 = await repo.searchLessons({ q: "greetings", language: "en", limit: 10 });
    assert.ok(r1.items.length >= 1);
    assert.deepEqual(r2, r1);

    // Publish a new release with an updated title/text and new version -> must invalidate cache
    const updatedLesson: ContentLesson = {
      ...structuredClone(initialLessons[0]!),
      version: initialLessons[0]!.version + 1,
      title: {
        vi: "Chủ đề Đặc biệt AstroBotics",
        en: "Special AstroBotics Lesson",
        zh: "特别课程",
      },
      text: "AstroBotics custom release keyword.",
    };
    await publishFixtureCurriculum(db, course.id, [updatedLesson, ...initialLessons.slice(1)]);

    const r3 = await repo.searchLessons({ q: "AstroBotics", language: "en", limit: 5 });
    assert.equal(r3.items.length, 1);
    assert.equal(r3.items[0]!.lessonId, updatedLesson.id);
  } finally {
    await db.close();
  }
});

test("TIER-A-04: 48 kHz decimated YIN extractPitchContour keeps <2% error and precomputedContour matches alignment pacing", () => {
  const sr48 = 48000;
  for (const freqHz of [110, 220, 330]) {
    const pcm = new Float32Array(Math.floor(sr48 * 0.4));
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] = 0.4 * Math.sin((2 * Math.PI * freqHz * i) / sr48);
    }
    const contour = extractPitchContour(pcm, sr48);
    assert.ok(contour.length >= 10, `Expected contour points at ${freqHz} Hz`);
    const midFreq = contour[Math.floor(contour.length / 2)]!.frequencyHz;
    assert.ok(
      Math.abs(midFreq - freqHz) / freqHz < 0.02,
      `Expected <2% error at 48 kHz for ${freqHz} Hz, got ${midFreq}`,
    );

    const directFrame = pcm.subarray(0, 2048);
    const single = detectPitchYin(directFrame, sr48);
    assert.equal(single.voiced, true);
    assert.ok(Math.abs(single.frequencyHz! - freqHz) / freqHz < 0.02);
  }

  const alignment = {
    schemaVersion: 1 as const,
    method: "native-duration-v1" as const,
    textSha256: "a".repeat(64),
    wavSha256: "b".repeat(64),
    tokens: [
      { startOffset: 0, endOffset: 2, startSeconds: 0.05, endSeconds: 0.45 },
      { startOffset: 2, endOffset: 4, startSeconds: 0.45, endSeconds: 0.85 },
    ],
  };
  const pcm48 = new Float32Array(Math.floor(sr48 * 0.9));
  let phase = 0;
  for (let i = 0; i < pcm48.length; i++) {
    const f = 260 - 110 * (i / pcm48.length);
    phase += (2 * Math.PI * f) / sr48;
    pcm48[i] = 0.4 * Math.sin(phase);
  }
  const contour = extractPitchContour(pcm48, sr48);
  const fullRun = analyzeWordLevelPacingAndPitch({
    pcm: pcm48,
    sampleRate: sr48,
    text: "你好朋友",
    alignment,
    targetContourPoints: CHINESE_TONE_TEMPLATES[4].points,
  });
  const precomputedRun = analyzeWordLevelPacingAndPitch({
    pcm: pcm48,
    sampleRate: sr48,
    text: "你好朋友",
    alignment,
    targetContourPoints: CHINESE_TONE_TEMPLATES[4].points,
    precomputedContour: contour,
  });
  assert.deepEqual(precomputedRun, fullRun);
});

test("TIER-A-05: createPinyinEngine single-pass parser & prefix pruning handle CRLF, edge rows, and real lexicon", () => {
  const dict = [
    "a1\t啊\t50000",
    "ni3\t你\t20000",
    "hao3\t好\t15000",
    "ni3 hao3\t你好\t12000",
    "nv3\t女\t8000",
    "INVALID9\t错\t1000",
    "ni3 \t缺格\t1000",
    "badlinewithouttabs",
    "xi1 an1\t西安\t9000",
    "",
  ].join("\r\n");

  const engine = createPinyinEngine(dict);
  assert.equal(engine.size, 6);
  assert.equal(engine.candidates("nihao")[0]?.text, "你好");
  assert.equal(engine.candidates("ax")[0]?.text, "啊");
  assert.equal(engine.candidates("ni3hao3")[0]?.text, "你好");
  assert.equal(engine.candidates("nu:3")[0]?.text, "女");
  assert.equal(engine.candidates("xi'an")[0]?.text, "西安");

  const realLex = readFileSync(
    new URL("../apps/web/public/pinyin/lexicon.tsv", import.meta.url),
    "utf8",
  );
  const full = createPinyinEngine(realLex);
  assert.ok(full.size > 100000);
  assert.equal(full.candidates("woshizhongguoren")[0]?.text, "我是中国人");
  assert.equal(full.candidates("woxiang3xuexizhongwen")[0]?.text, "我想学习中文");
  assert.ok(full.candidates("woxiangxuexizhongwen", 9).some((c) => c.text === "我想学习中文"));
});

test("TIER-A-06: preloadWritingCharacterIndex, FSRS forecast date cache, and Liquid Glass interior fast-path stay exact", async () => {
  await preloadWritingCharacterIndex();
  const zhLesson = lessons.find((l) => l.audioLocale.startsWith("zh"))!;
  const drills = lessonWritingDrills(zhLesson);
  assert.ok(drills.targetCharacters.length > 0);

  const now = new Date("2026-12-08T12:00:00Z");
  const cards: SrsCard[] = [
    {
      itemId: "1".repeat(64),
      courseId: "zh-1",
      lessonId: "zh-1-01",
      lessonVersion: 1,
      language: "zh",
      term: "你好",
      meaning: { en: "hello", vi: "xin chào" },
      stability: 0,
      difficulty: 5,
      intervalDays: 2,
      dueAt: "2026-12-08T08:00:00Z",
      reviewCount: 1,
      algorithm: "fsrs-lite-v1",
    },
    {
      itemId: "2".repeat(64),
      courseId: "en-a1",
      lessonId: "en-a1-01",
      lessonVersion: 1,
      language: "en",
      term: "hello",
      meaning: { en: "hello", vi: "xin chào" },
      stability: 12,
      difficulty: 4,
      intervalDays: 12,
      dueAt: "2026-12-20T00:00:00Z",
      reviewCount: 4,
      algorithm: "fsrs-lite-v1",
    },
  ];
  const forecast = forecastRetentionCurve(cards, now, 30);
  assert.equal(forecast.days.length, 30);
  assert.equal(forecast.totalCards, 2);
  assert.equal(forecast.days[0]!.dueCount, 1);
  assert.equal(forecast.atRiskCards[0]?.term, "你好");

  // Liquid Glass interior wave check (non-zero ripple vs flat center)
  const wavy = computeLiquidGlassVectors(96, 96, 16, LIQUID_GLASS_PRESETS.card);
  const centerIdx = (48 * 96 + 48) * 4;
  assert.equal(wavy.dispRgba[centerIdx + 2], 128);
  assert.equal(wavy.dispRgba[centerIdx + 3], 255);
  assert.equal(wavy.specRgba[centerIdx + 3], 0);
  const flat = computeLiquidGlassVectors(96, 96, 16, {
    ...LIQUID_GLASS_PRESETS.card,
    rippleAmp: 0,
  });
  assert.equal(flat.dispRgba[centerIdx], 128);
  assert.equal(flat.dispRgba[centerIdx + 1], 128);
});
