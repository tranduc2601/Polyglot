import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import type { AudioAlignment } from "../packages/contracts/audio.js";
import {
  gradeDictationAttempt,
  segmentAlignmentIntoSentences,
  segmentPlainTextIntoSentences,
  tokenizeForDictation,
} from "../packages/contracts/dictation-engine.js";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function loadFixture(relativePath: string): {
  text: string;
  alignment: AudioAlignment;
} {
  return JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, relativePath), "utf8"),
  ) as { text: string; alignment: AudioAlignment };
}

test("segmentAlignmentIntoSentences splits real English and Mandarin alignment fixtures cleanly", () => {
  const en1 = loadFixture(
    "tests/fixtures/audio/en/074c5ded01bca78735160ad9fa184938985b19fb1f8a9dd9b62eb3c75fd2fde4.json",
  );
  const en1Segs = segmentAlignmentIntoSentences(en1.text, en1.alignment);
  assert.deepEqual(
    en1Segs.map((s) => s.text),
    ["Hello.", "I am a student.", "My name is Lan."],
  );
  assert.ok(en1Segs[0]!.startSeconds < en1Segs[0]!.endSeconds);
  assert.ok(en1Segs[0]!.endSeconds < en1Segs[1]!.startSeconds);

  const en2 = loadFixture(
    "tests/fixtures/audio/en/6e4e6cc0720c1bf0b5a4b0b0131d9ec77fc24898ea220f025eb510cb30911266.json",
  );
  const en2Segs = segmentAlignmentIntoSentences(en2.text, en2.alignment);
  assert.deepEqual(
    en2Segs.map((s) => s.text),
    [
      "Where do you live?",
      "I live in Hanoi.",
      "What do you study?",
      "I study English.",
    ],
  );

  const zh = loadFixture(
    "tests/fixtures/audio/zh/622fc5db8a9b821fa8875ecaa4ef9cb5faad2689e1cb9c1cf92ad2ca185b7485.json",
  );
  const zhSegs = segmentAlignmentIntoSentences(zh.text, zh.alignment);
  assert.deepEqual(
    zhSegs.map((s) => s.text),
    ["我是学生。", "你是老师吗？", "我不是老师。"],
  );
  assert.ok(zhSegs.every((s) => s.endSeconds > s.startSeconds && s.tokenCount >= 4));
});

test("segmentPlainTextIntoSentences splits fallback texts reliably", () => {
  assert.deepEqual(
    segmentPlainTextIntoSentences("我是学生。你是老师吗？好！"),
    ["我是学生。", "你是老师吗？", "好！"],
  );
});

test("tokenizeForDictation normalizes English punctuation/case and Traditional-to-Simplified Mandarin", () => {
  assert.deepEqual(
    tokenizeForDictation("Hello, I'm a STUDENT!", "en"),
    ["hello", "i'm", "a", "student"],
  );
  assert.deepEqual(
    tokenizeForDictation("你是老師嗎？", "zh"),
    ["你", "是", "老", "师", "吗"],
  );
});

test("gradeDictationAttempt computes LCS diff, missed terms, and non-certified provenance", () => {
  const perfectZh = gradeDictationAttempt({
    expectedText: "我是学生。",
    learnerText: "我是學生",
    language: "zh",
  });
  assert.equal(perfectZh.accuracy, 1);
  assert.deepEqual(perfectZh.missedTerms, []);
  assert.equal(perfectZh.certifiedExamScore, false);
  assert.equal(perfectZh.method, "local-token-lcs-diff");
  assert.ok(perfectZh.tokens.every((t) => t.kind === "correct"));

  const partialEn = gradeDictationAttempt({
    expectedText: "Where do you live in Hanoi?",
    learnerText: "Where do live at Hanoi yesterday",
    language: "en",
  });
  assert.equal(partialEn.certifiedExamScore, false);
  assert.ok(partialEn.accuracy < 1 && partialEn.accuracy > 0.4);
  assert.ok(partialEn.missedTerms.includes("you"));
  assert.ok(partialEn.missedTerms.includes("in"));
  assert.ok(partialEn.tokens.some((t) => t.kind === "missing"));
  assert.ok(partialEn.tokens.some((t) => t.kind === "extra" || t.kind === "substituted"));
});
