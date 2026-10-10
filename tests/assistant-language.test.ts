import test from "node:test";
import assert from "node:assert/strict";
import { questionLocale } from "../apps/web/src/assistant-copy.js";
test("assistant language follows the question around quoted target-language text", () => {
  assert.equal(
    questionLocale('Tôi không hiểu câu "我叫林月" là gì', "en"),
    "vi",
  );
  assert.equal(questionLocale("Why is 我姓李 used for a surname?", "vi"), "en");
  assert.equal(questionLocale("“student”和“teacher”有什么区别？", "vi"), "zh");
  assert.equal(questionLocale("student?", "vi"), "vi");
});
