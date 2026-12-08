import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createVaultStore } from "../apps/learning/vault.js";
import { courses, lessons } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  expandMultilingualQuery,
  normalizeSearchText,
  scoreMultilingualMatch,
} from "../packages/contracts/multilingual-search.js";

const secret = "multilingual-search-test-secret-32chars";

test("SEARCH-01: normalizeSearchText handles Vietnamese diacritics/d-stroke and Traditional->Simplified folding", () => {
  assert.equal(normalizeSearchText("Tiếng Việt đồng ý!"), "tieng viet dong y");
  assert.equal(normalizeSearchText("漢語學習・詞彙"), "汉语学习 词汇");

  const pinyinExpanded = expandMultilingualQuery("ni3 hao3");
  assert.ok(pinyinExpanded.expandedTerms.includes("你好"));
  assert.ok(pinyinExpanded.expandedTerms.includes("hello"));

  const spaceless = expandMultilingualQuery("nihao");
  assert.ok(spaceless.expandedTerms.includes("你好"));

  const spacelessTone = expandMultilingualQuery("ni3hao3");
  assert.ok(spacelessTone.expandedTerms.includes("你好"));

  const hit = scoreMultilingualMatch("chào hỏi", {
    primary: "Unit 1: Greetings & Introductions",
    secondary: "Hello and welcome",
    tags: ["conversation", "a1"],
  });
  assert.ok(hit.score > 0);
  assert.equal(hit.strictMatch, true);

  const introducingHit = scoreMultilingualMatch("tự giới thiệu", {
    primary: "Introducing Yourself",
    secondary: "Dialogue practice",
    tags: ["a1"],
  });
  assert.ok(introducingHit.score > 0);
  assert.equal(introducingHit.strictMatch, true);

  const pluralIntro = expandMultilingualQuery("introductions");
  assert.ok(pluralIntro.expandedTerms.includes("自我介绍"));
  const pluralRestaurants = expandMultilingualQuery("restaurants");
  assert.ok(pluralRestaurants.expandedTerms.includes("nha hang"));
  const pluralFamilies = expandMultilingualQuery("families");
  assert.ok(pluralFamilies.expandedTerms.includes("家庭"));

  const introDocHit = scoreMultilingualMatch("introductions", {
    primary: "Self Introduction",
    secondary: "",
    tags: ["a1"],
  });
  assert.ok(introDocHit.score > 0);
  assert.equal(introDocHit.strictMatch, true);
});

test("SEARCH-02: GET /v1/lessons/search & /api/v1/lessons/search find cross-lingual lessons across VI/EN/ZH/Pinyin with fallback suggestions", async () => {
  const db = await openDatabase({ name: `search-e2e-${randomUUID().slice(0, 8)}` });
  const learning = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: learningUrl, learning: learningUrl },
    secret,
    origin: "http://127.0.0.1:4173",
  });

  try {
    for (const courseId of ["en-a1", "zh-1"]) {
      const course = courses.find((c) => c.id === courseId)!;
      const courseLessons = lessons.filter((l) => l.courseId === course.id);
      await publishFixtureCurriculum(db, course.id, courseLessons);
    }

    // Public gateway route must allow unauthenticated lesson search
    for (const q of ["chào hỏi", "greetings", "你好", "nihao", "ni3 hao3"]) {
      const res = await gateway.inject({
        method: "GET",
        url: `/api/v1/lessons/search?q=${encodeURIComponent(q)}&limit=6`,
      });
      assert.equal(res.statusCode, 200, `Query '${q}' failed: ${res.body}`);
      const payload = res.json().data;
      assert.ok(
        Array.isArray(payload.items) && payload.items.length >= 1,
        `Expected lesson hits for '${q}'`,
      );
      assert.ok(payload.items[0].lessonId);
      assert.ok(payload.items[0].courseId);
      assert.equal("questions" in payload.items[0], false);
    }

    // Grammar / coffee cross-lingual query
    const grammarRes = await learning.inject({
      method: "GET",
      url: `/v1/lessons/search?q=${encodeURIComponent("ngữ pháp")}&limit=8`,
    });
    assert.equal(grammarRes.statusCode, 200);
    assert.ok(grammarRes.json().data.items.length >= 1);

    // Unmatched query returns empty items + non-empty fallbackSuggestions
    const noHitRes = await learning.inject({
      method: "GET",
      url: `/v1/lessons/search?q=${encodeURIComponent("zxqvblarg999")}&limit=5`,
    });
    assert.equal(noHitRes.statusCode, 200);
    assert.equal(noHitRes.json().data.items.length, 0);
    assert.ok(noHitRes.json().data.fallbackSuggestions.length > 0);
  } finally {
    await gateway.close();
    await learning.close();
    await db.close();
  }
});

test("SEARCH-03: vault store supports cross-lingual concept matching while keeping searchText stripped and facets intact", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vault-multilingual-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "documents"));
  const sourceHash = "c".repeat(64);
  await writeFile(
    join(root, "documents", `${sourceHash}.md`),
    "# Grammar & Speaking\nPractice dialogue.",
  );
  const items = [
    {
      id: "vault-000000000000000000000001",
      title: "Essential English Grammar Patterns",
      kind: "section",
      language: "en",
      level: "B1-B2",
      levels: ["B1-B2"],
      inferredLevel: false,
      category: "core-communication",
      skillTags: ["grammar", "writing"],
      sourceId: "doc-1",
      sourcePath: "grammar.md",
      sourceHash,
      startLine: 1,
      endLine: 2,
      excerpt: "Sentence structure and verb tenses.",
      searchText: "essential english grammar patterns sentence structure",
    },
    {
      id: "vault-000000000000000000000002",
      title: "Mandarin Greetings: 你好与自我介绍",
      kind: "section",
      language: "zh",
      level: "HSK1-3",
      levels: ["HSK1-3"],
      inferredLevel: false,
      category: "listening-reading",
      skillTags: ["speaking", "conversation"],
      sourceId: "doc-2",
      sourcePath: "mandarin.md",
      sourceHash,
      startLine: 1,
      endLine: 2,
      excerpt: "Daily polite expressions and introductions.",
      searchText: "mandarin greetings 你好与自我介绍",
    },
  ];
  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({ schemaVersion: 1, revision: "d".repeat(64), items }),
  );

  const store = createVaultStore({ root });
  const viGrammar = await store.search({ q: "ngữ pháp" });
  assert.equal(viGrammar.total, 1);
  assert.equal(viGrammar.items[0]!.id, "vault-000000000000000000000001");
  assert.equal("searchText" in viGrammar.items[0]!, false);

  const pinyinGreetings = await store.search({ q: "ni3 hao3" });
  assert.equal(pinyinGreetings.total, 1);
  assert.equal(pinyinGreetings.items[0]!.id, "vault-000000000000000000000002");

  const zhGrammar = await store.search({ q: "语法" });
  assert.equal(zhGrammar.total, 1);
  assert.equal(zhGrammar.items[0]!.id, "vault-000000000000000000000001");

  const viLanguage = await store.search({ q: "tiếng anh" });
  assert.ok(viLanguage.items.some((item) => item.language === "en"));
});
