import test from "node:test";
import assert from "node:assert/strict";
import {
  lessons,
  preEditorialLessons,
  type ContentLesson,
} from "../apps/learning/content.js";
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

test("editorial placement retains both exact source bindings while unrelated source edits cannot reuse a distractor", () => {
  const original = preEditorialLessons.find((l) => l.id === "en-c1-05")!;
  const revised = lessons.find((l) => l.id === original.id)!;
  const binding = authored.find((item) => item.lessonId === original.id)!;
  assert.equal(
    binding.sourceHash,
    "9bf027b87da4e80a648ab56715f5bd4b959d5120e5c0d74ab2f184e690898fc4",
  );
  assert.notEqual(original.text, revised.text);
  for (const lesson of [original, revised]) {
    const saved = structuredClone(lesson);
    const question = lesson.questions.find((q) => q.id === binding.questionId)!;
    const prepared = placementQuestion(lesson, question, "editorial-bindings");
    assert.equal(prepared.options?.length, 4, `version ${lesson.version}`);
    assert.ok(prepared.options.includes(binding.option));
    assert.equal(prepared.answer, question.answer);
    assert.deepEqual(
      lesson,
      saved,
      "Pinned source and questions stay immutable",
    );
  }
  for (const field of ["text", "prompt", "options", "answer"] as const) {
    const changed = structuredClone(revised);
    const question = changed.questions.find(
      (q) => q.id === binding.questionId,
    )!;
    if (field === "text") changed.text += " An unrelated administrator edit.";
    else if (field === "options") question.options![0] += " revised";
    else if (field === "answer")
      question.answer = question.options!.find((v) => v !== question.answer)!;
    else question.prompt += " Revised question.";
    assert.notDeepEqual(changed, revised, `${field}: the fixture must change`);
    const prepared = placementQuestion(changed, question, "edited-binding");
    assert.deepEqual(
      [...prepared.options!].sort(),
      [...question.options!].sort(),
      `${field}: an unreviewed source must retain its own choices`,
    );
  }
});
