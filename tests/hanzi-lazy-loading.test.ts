import test from "node:test";
import assert from "node:assert/strict";
import * as dictionary from "../apps/web/src/sino-vietnamese-dictionary.js";
import { toTraditionalText, toSimplifiedText } from "../apps/web/src/chinese-script-variants.js";

test("full Hanzi analysis loads on demand once and preserves curated entries and traditional aliases", async () => {
  const load = Reflect.get(dictionary, "loadHanziDictionary");
  assert.equal(typeof load, "function", "Consumers need an explicit async boundary");
  const first = load();
  assert.equal(load(), first, "Concurrent callers share the import");
  await first;
  const hair = dictionary.lookupHanziOrWord("头发");
  assert.equal(hair?.traditional, "頭髮");
  assert.deepEqual(dictionary.lookupHanziOrWord("頭髮"), hair);
  assert.ok(dictionary.lookupHanziOrWord("学习")?.example, "Keep curated contextual examples");
  assert.ok(dictionary.lookupHanziOrWord("叶")?.chars[0]?.totalStrokes);
  assert.equal(dictionary.lookupHanziOrWord("叶")?.traditional, "葉", "Expanded analysis must use the corrected conversion, too");
  assert.equal(dictionary.lookupHanziOrWord("hello"), null);
});

test("text conversion uses the expanded map and disambiguates hair without changing English or astral characters", () => {
  assert.equal(toTraditionalText("叶子和头发"), "葉子和頭髮");
  assert.equal(toSimplifiedText("葉子和頭髮"), "叶子和头发");
  assert.equal(toTraditionalText("English 𠀀"), "English 𠀀");
});

test("every expanded character and curated compound produces structurally valid inspection without undefined character references", async () => {
  await Reflect.get(dictionary, "loadHanziDictionary")();
  const source = await import("../apps/web/src/full-curriculum-hanzi-data.js");
  assert.equal(Object.keys(source.FULL_CURRICULUM_HANZI_DATA).length, 1676);
  for (const term of [...Object.keys(source.FULL_CURRICULUM_HANZI_DATA), ...Object.keys(source.CURRICULUM_WORD_DATA)]) {
    const result = dictionary.lookupHanziOrWord(term);
    assert.ok(result, term);
    assert.ok(result.chars.length, term);
    assert.ok(result.chars.every(character => character && typeof character.char === "string" && typeof character.morphemeNote.en === "string"), term);
    assert.ok(result.traditional.length, term);
  }
});

test("expanded inspection uses actual indexing radicals and never repeats the generated default radical as verified etymology", async () => {
  await dictionary.loadHanziDictionary();
  for (const [character, radical, strokes] of [["你", "人", 7], ["好", "女", 6], ["叶", "口", 5], ["海", "水", 10]] as const) {
    const result = dictionary.lookupHanziOrWord(character)!;
    assert.equal(result.chars[0]?.radical, radical, character);
    assert.equal(result.chars[0]?.totalStrokes, strokes, character);
  }
  const person = dictionary.lookupHanziOrWord("你")!;
  assert.equal(person.sinoVietnamese, "NHĨ", "Do not confuse Unihan Vietnamese vernacular readings with Sino-Vietnamese readings");
  assert.doesNotMatch(person.explanation.en, /Radical: 一/u);
  assert.match(person.explanation.en, /Unicode/u);
  assert.match(person.explanation.en, /not verified/u);
  const compound = dictionary.lookupHanziOrWord("你好")!;
  assert.deepEqual(compound.chars.map(character => character.radical), ["人", "女"]);
  const { HANZI_STRUCTURE } = await import("../apps/web/src/hanzi-structure-data.js");
  for (const character of Object.keys(HANZI_STRUCTURE)) {
    const inspected = dictionary.lookupHanziOrWord(character)!;
    const displayed = inspected.chars[0]!;
    const metadata = HANZI_STRUCTURE[displayed.char];
    assert.equal(displayed.radical, metadata?.[0] ?? "—", character);
    assert.equal(displayed.totalStrokes, metadata?.[3] ?? 0, character);
  }
  assert.ok(dictionary.lookupHanziOrWord("学习")?.example, "Retain authored examples when applying structural metadata");
});
