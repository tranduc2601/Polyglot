import test from "node:test";
import assert from "node:assert/strict";
import { workFeedback } from "../packages/runtime/work-feedback.js";
const l = { vi: "Viết hai ý", en: "Write two ideas", zh: "写出两个意思" };
const task = {
  id: "test",
  kind: "writing" as const,
  prompt: l,
  model: "I am a student.",
  minLength: 1,
  maxLength: 100,
  lengthUnit: "words" as const,
  rubric: [l],
};
function check(text: string, language = "en") {
  return workFeedback({
    text,
    language,
    revision: 2,
    task,
    pronunciation: [],
    createdAt: "2026-10-11T00:00:00Z",
  });
}
test("feedback corrects only observed declarative be errors without correcting questions or quoted examples", () => {
  assert.deepEqual(
    check("I are a student. He am happy. You is here.").issues.map(
      (i) => i.replacement,
    ),
    ["I am", "He is", "You are"],
  );
  for (const text of [
    "I am a student. She is a teacher.",
    "Are you a student?",
    'The wrong example is "I is a student".',
    "If I were a student, I would study.",
    "I, you and he are here.",
  ])
    assert.equal(check(text).issues.length, 0, text);
  assert.equal(check("hello ".repeat(15)).issues[0]?.code, "repetition");
});
test("Chinese feedback preserves alternate valid wording without model equality grading and detects English-only answers", () => {
  assert.equal(
    check("您好，我是一名老师，今天我们一起练习。", "zh").issues.length,
    0,
  );
  assert.equal(
    check("Hello, my name is Mina.", "zh").issues[0]?.code,
    "target-language",
  );
  assert.equal(
    (check("你好，我叫小明。", "zh") as unknown as { score?: number }).score,
    undefined,
  );
});
test("Chinese feedback distinguishes negative 是 from negative 有 using the learner's own evidence", () => {
  assert.deepEqual(
    check("我没是学生。我不有时间。", "zh").issues.map((i) => i.replacement),
    ["不是", "没有"],
  );
  for (const value of [
    "我不是学生。我没有时间。",
    "我是不太高兴，但是可以继续。",
    "错误写法是“没是”和“不有”。",
  ])
    assert.equal(check(value, "zh").issues.length, 0, value);
});
test("feedback does not claim completion from a response outside the task length or retain template matching as a score", () => {
  const result = workFeedback({
    text: "Hi",
    language: "en",
    revision: 1,
    task: { ...task, minLength: 20 },
    pronunciation: [],
    createdAt: "2026-10-11T00:00:00Z",
  });
  assert.equal(result.observed.length, 0);
  assert.equal(result.issues[0]?.code, "length");
});
test("observations report actual lesson vocabulary without counting a substring as a whole English word", () => {
  const analyze = (text: string) =>
    workFeedback({
      text,
      language: "en",
      revision: 1,
      task,
      pronunciation: [
        { text: "class", guide: l },
        { text: "student", guide: l },
      ],
      createdAt: "2026-10-11T00:00:00Z",
    });
  assert.deepEqual(
    analyze("I am a student in this classroom.")
      .observed.filter((o) => o.code.startsWith("used:"))
      .map((o) => o.code),
    ["used:student"],
  );
  assert.deepEqual(
    analyze("I am a student in this classroom.").focus.map((o) => o.text),
    ["class"],
  );
});
