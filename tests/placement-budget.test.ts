import test from "node:test";
import assert from "node:assert/strict";
import { placementTiming } from "../apps/learning/placement-timing.js";

const question = (
  id: string,
  type: "typing" | "choice" = "choice",
  answer = "a",
) => ({ id, type, answer });
const reading = (text: string, ids: string[], audioLocale = "en-US") => ({
  passages: [{ id: "source", text, audioLocale }],
  questionPassages: Object.fromEntries(ids.map((id) => [id, "source"])),
});
test("initial placement budget counts actual passage once and preserves a30minute minimum for small legacy forms", () => {
  const questions = [question("one"), question("two")];
  const timing = placementTiming(
    questions,
    reading("one two three", ["one", "two"]),
    "en",
  );
  assert.equal(timing.readingUnits, 3);
  assert.equal(timing.durationSeconds, 1800);
  assert.equal(timing.version, "placement-timing-v1");
});
test("full English and Chinese diagnostics get content-based budgets including actual typed answer workload", () => {
  const enQuestions = Array.from({ length: 18 }, (_, i) =>
    question(String(i), i % 3 === 0 ? "typing" : "choice", "word ".repeat(10)),
  );
  const en = placementTiming(
    enQuestions,
    reading(
      "word ".repeat(4023),
      enQuestions.map((q) => q.id),
    ),
    "en",
  );
  assert.equal(en.readingUnits, 4023);
  assert.equal(en.typingUnits, 60);
  assert.equal(en.durationSeconds, 3120);
  const zhQuestions = Array.from({ length: 27 }, (_, i) =>
    question(String(i), i % 3 === 0 ? "typing" : "choice", "学习中文"),
  );
  const zh = placementTiming(
    zhQuestions,
    reading(
      "字".repeat(10041),
      zhQuestions.map((q) => q.id),
      "zh-CN",
    ),
    "zh",
  );
  assert.equal(zh.typingUnits, 36);
  assert.equal(zh.durationSeconds, 4800);
  assert.equal(zh.durationSeconds % 60, 0);
});
test("placement timing refuses broken ownership mappings, mixed source language and oversized unsupported forms rather than clipping time", () => {
  assert.throws(() =>
    placementTiming([question("q")], reading("text", ["other"]), "en"),
  );
  assert.throws(() =>
    placementTiming(
      [question("q"), question("q")],
      reading("text", ["q"]),
      "en",
    ),
  );
  assert.throws(() =>
    placementTiming([question("q")], reading("text", ["q"], "zh-CN"), "en"),
  );
  assert.throws(() =>
    placementTiming(
      [question("q")],
      reading("word ".repeat(40000), ["q"]),
      "en",
    ),
  );
});
