import test from "node:test";
import assert from "node:assert/strict";
import { lessons, type ContentLesson } from "../apps/learning/content.js";
import { diagnosticBank } from "../apps/learning/diagnostic.js";
import { placementQuestion } from "../apps/learning/placement-choices.js";
import authored from "../apps/learning/placement-options.json" with { type: "json" };

test("every authored placement option matches its source and keeps exactly one answer", () => {
  assert.equal(authored.length, 176);
  assert.equal(
    new Set(
      authored.map((item) => JSON.stringify([item.lessonId, item.questionId])),
    ).size,
    176,
  );
  for (const item of authored) {
    const lesson = lessons.find((l) => l.id === item.lessonId)!;
    const question = lesson.questions.find((q) => q.id === item.questionId)!;
    const prepared = placementQuestion(
      lesson,
      question,
      "all-authored-choices",
    );
    assert.equal(prepared.options?.length, 4, item.questionId);
    assert.ok(prepared.options.includes(item.option));
    const normalised = prepared.options.map((value) =>
      value
        .normalize("NFKC")
        .trim()
        .toLowerCase()
        .replace(/[.。]+$/u, ""),
    );
    assert.equal(new Set(normalised).size, 4, item.questionId);
    assert.equal(prepared.answer, question.answer);
    assert.ok(item.rationale.length > 20);
    const { options, ...unchanged } = prepared;
    const { options: _oldOptions, ...original } = question;
    assert.deepEqual(unchanged, original);
  }
});

test("canonical placement choices have four distinct authored answers with varied positions and preserve typing", () => {
  for (const language of ["en", "zh"]) {
    const source = lessons.filter(
      (l) => l.unit && l.audioLocale.startsWith(language),
    );
    const before = JSON.stringify(source);
    const positions = new Set<number>();
    for (let user = 0; user < 30; user++) {
      const bank = diagnosticBank(source, `placement-options-user-${user}`);
      for (const q of bank.questions) {
        if (q.type === "choice") {
          assert.equal(q.options?.length, 4, q.id);
          assert.equal(new Set(q.options).size, 4, q.id);
          assert.equal(q.options!.filter((v) => v === q.answer).length, 1);
          positions.add(q.options!.indexOf(q.answer));
        } else {
          assert.equal(q.skill, "typing");
          assert.equal(q.options, undefined);
        }
      }
      assert.deepEqual(
        diagnosticBank(source, `placement-options-user-${user}`),
        bank,
        "Stable issue snapshots",
      );
    }
    assert.deepEqual([...positions].sort(), [0, 1, 2, 3]);
    assert.equal(
      JSON.stringify(source),
      before,
      "Do not mutate lessons or issued snapshots",
    );
  }
});

test("placement keeps an administrator's choices when the source has changed", () => {
  const base = lessons.find((l) => l.id === "en-a1-01")!;
  const edited: ContentLesson = {
    ...base,
    text: "Administrator-authored passage about their own class.",
    questions: base.questions.map((q) =>
      q.type === "choice"
        ? { ...q, options: ["Approved", "Declined"], answer: "Approved" }
        : q,
    ),
  };
  const q = diagnosticBank([edited], "editor-preservation").questions.find(
    (q) => q.type === "choice",
  )!;
  assert.deepEqual([...q.options!].sort(), ["Approved", "Declined"]);
  assert.equal(q.answer, "Approved");
});
