import test from "node:test";
import assert from "node:assert/strict";
import {
  toTraditionalChar,
  toTraditionalText,
  toSimplifiedChar,
  toSimplifiedText,
  formatWithScriptVariant,
} from "../apps/web/src/chinese-script-variants.js";
import { lookupHanziOrWord } from "../apps/web/src/sino-vietnamese-dictionary.js";

test("toTraditionalChar correctly converts Simplified to Traditional characters", () => {
  assert.equal(toTraditionalChar("学"), "學");
  assert.equal(toTraditionalChar("汉"), "漢");
  assert.equal(toTraditionalChar("语"), "語");
  assert.equal(toTraditionalChar("电"), "電");
  assert.equal(toTraditionalChar("脑"), "腦");
  assert.equal(toTraditionalChar("书"), "書");
  assert.equal(toTraditionalChar("爱"), "愛");
  assert.equal(toTraditionalChar("国"), "國");
  // Identity for characters that are identical in both
  assert.equal(toTraditionalChar("我"), "我");
  assert.equal(toTraditionalChar("你"), "你");
});

test("toTraditionalText correctly transforms phrases and sentences", () => {
  assert.equal(toTraditionalText("学习汉语"), "學習漢語");
  assert.equal(toTraditionalText("电脑"), "電腦");
  assert.equal(toTraditionalText("我们在学校看书"), "我們在學校看書");
});

test("toSimplifiedChar and toSimplifiedText correctly convert Traditional back to Simplified", () => {
  assert.equal(toSimplifiedChar("學"), "学");
  assert.equal(toSimplifiedChar("漢"), "汉");
  assert.equal(toSimplifiedText("學習漢語"), "学习汉语");
  assert.equal(toSimplifiedText("電腦"), "电脑");
});

test("formatWithScriptVariant formats according to variant option", () => {
  // Simplified
  assert.equal(formatWithScriptVariant("学习", "simplified"), "学习");

  // Traditional
  assert.equal(formatWithScriptVariant("学习", "traditional"), "學習");

  // Both / Dual: should format as "Simplified (Traditional)" when different
  assert.equal(formatWithScriptVariant("学习", "both"), "学习 (學習)");

  // When simplified equals traditional, both mode should not redundantly duplicate
  assert.equal(formatWithScriptVariant("你好", "both"), "你好");
});

test("lookupHanziOrWord provides accurate Sino-Vietnamese and Radical breakdown", () => {
  // Single char lookup: 学
  const xue = lookupHanziOrWord("学");
  assert.ok(xue, "Result for 学 should exist");
  assert.equal(xue.sinoVietnamese, "HỌC");
  assert.equal(xue.traditional, "學");
  assert.ok(xue.chars.length >= 1);
  assert.equal(xue.chars[0]!.radical, "子");
  assert.ok(xue.explanation.vi.includes("học"));
  assert.ok(xue.explanation.en.length > 0);
  assert.ok(xue.explanation.zh.length > 0);

  // Compound word lookup: 学习
  const xuexi = lookupHanziOrWord("学习");
  assert.ok(xuexi, "Result for 学习 should exist");
  assert.equal(xuexi.sinoVietnamese, "HỌC TẬP");
  assert.equal(xuexi.traditional, "學習");
  assert.equal(xuexi.chars.length, 2);
  assert.equal(xuexi.chars[0]!.sinoVietnamese, "HỌC");
  assert.equal(xuexi.chars[1]!.sinoVietnamese, "TẬP");
  assert.ok(xuexi.example, "Contextual example should exist");
  assert.ok(xuexi.example.sentence.includes("学"));

  // Compound word lookup: 电脑
  const diannao = lookupHanziOrWord("电脑");
  assert.ok(diannao, "Result for 电脑 should exist");
  assert.ok(diannao.sinoVietnamese.includes("ĐIỆN NÃO"));
  assert.equal(diannao.traditional, "電腦");

  // Compound word lookup: 汉语
  const hanyu = lookupHanziOrWord("汉语");
  assert.ok(hanyu, "Result for 汉语 should exist");
  assert.equal(hanyu.sinoVietnamese, "HÁN NGỮ");
  assert.equal(hanyu.traditional, "漢語");
});

test("lookupHanziOrWord handles unknown non-Han characters and fallback Han characters", () => {
  // Non-Han characters return null
  const nonHan = lookupHanziOrWord("xyz");
  assert.equal(nonHan, null, "Non-Han text should return null");

  // Unregistered Han character dynamically falls back to valid structure
  const rareChar = lookupHanziOrWord("鲲");
  assert.ok(rareChar, "Rare Han character should dynamically construct inspection result");
  assert.equal(rareChar.term, "鲲");
  assert.ok(rareChar.explanation.vi.length > 0);
  assert.ok(rareChar.explanation.en.length > 0);
  assert.equal(rareChar.chars.length, 1);
});
