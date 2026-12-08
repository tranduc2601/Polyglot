import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeEnglishMorphology,
  buildGlobalCommands,
  extractLookupSelection,
  searchGlobalLookup,
} from "../packages/contracts/global-lookup.js";

test("extractLookupSelection normalizes selected text and rejects empty or overly long blocks", () => {
  assert.equal(extractLookupSelection("  unbelievable \n "), "unbelievable");
  assert.equal(extractLookupSelection("學習"), "學習");
  assert.equal(extractLookupSelection("   "), null);
  assert.equal(extractLookupSelection("a\nb\nc"), null);
  assert.equal(extractLookupSelection("word ".repeat(20)), null);
});

test("buildGlobalCommands returns valid routes across trilingual UI locales", () => {
  const vi = buildGlobalCommands("vi");
  const en = buildGlobalCommands("en");
  const zh = buildGlobalCommands("zh");
  const expectedRoutes = [
    "home",
    "courses",
    "review",
    "clinic",
    "workshop",
    "community",
    "history",
    "settings",
  ];
  assert.deepEqual(
    vi.map((c) => c.route),
    expectedRoutes,
  );
  assert.equal(en.length, expectedRoutes.length);
  assert.equal(zh.length, expectedRoutes.length);
  assert.ok(vi.some((c) => c.route === "workshop" && /từ|chính tả|phòng/i.test(c.label + " " + c.keywords.join(" "))));
});

test("analyzeEnglishMorphology extracts common prefixes, roots, and suffixes", () => {
  const un = analyzeEnglishMorphology("unbelievable");
  assert.ok(un !== null);
  assert.ok(un.parts.some((p) => p.kind === "prefix" && p.affix === "un-"));
  assert.ok(un.parts.some((p) => p.kind === "suffix" && p.affix === "-able"));

  const edu = analyzeEnglishMorphology("education");
  assert.ok(edu !== null);
  assert.ok(edu.parts.some((p) => p.kind === "suffix" && p.affix === "-tion"));
  assert.equal(analyzeEnglishMorphology("你好"), null);
});

test("searchGlobalLookup matches routes, Traditional/Simplified Hanzi families, and English morphology", () => {
  const clinicHits = searchGlobalLookup({ query: "clinic", locale: "en" });
  assert.ok(clinicHits.some((h) => h.kind === "command" && h.route === "clinic"));

  const hanziSimp = searchGlobalLookup({ query: "学", locale: "vi" });
  const hanziTrad = searchGlobalLookup({ query: "學", locale: "vi" });
  assert.ok(hanziSimp.some((h) => h.kind === "hanzi" && h.char === "学"));
  assert.ok(hanziTrad.some((h) => h.kind === "hanzi" && h.char === "学"));

  const mingHits = searchGlobalLookup({ query: "明", locale: "en" });
  assert.ok(mingHits.some((h) => h.kind === "hanzi" && h.char === "明"));

  const morphHits = searchGlobalLookup({ query: "reconsideration", locale: "en" });
  assert.ok(morphHits.some((h) => h.kind === "morphology"));
});
