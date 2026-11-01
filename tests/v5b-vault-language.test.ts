import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyResource } from "../scripts/build-tailieu-vault-index.mjs";

test("a mixed English and Chinese resource is discoverable as multilingual despite HSK in its name", () => {
  const result = classifyResource(
    "master-essential-collocations-phrasal-verbs-hsk1-4.md",
    "MASTER ESSENTIAL COLLOCATIONS, PHRASAL VERBS & HSK 1–4 GRAMMAR SCHEMAS",
    "HỆ THỐNG CỤM ĐỘNG TỪ TIẾNG ANH & SƠ ĐỒ CẤU TRÚC NGỮ PHÁP TIẾNG TRUNG",
  );
  assert.equal(result.language, "trilingual");
});

test("explicit single-language units retain their language despite multilingual explanations", () => {
  const result = classifyResource("master-trilingual.md", "UNIT EN-01: Greetings", "English, 中文, tiếng Việt");
  assert.equal(result.language, "en");
});

test("dialogue documents with explicit EN and ZH lines are searchable as mixed-language resources", () => {
  const result = classifyResource("master-travel-hsk1-4.md", "Travel", "- EN: Where is the station?\n- ZH: 车站在哪里？\n- VN: Nhà ga ở đâu?");
  assert.equal(result.language, "trilingual");
});
