import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lessons } from "../apps/learning/content.js";
import { buildCheckpointForm } from "../apps/learning/checkpoint-form.js";
import type { CurriculumRelease } from "../packages/contracts/curriculum-release.js";

const bank = JSON.parse(
  readFileSync("apps/learning/checkpoint-banks/en-everyday.json", "utf8"),
);
const units = lessons.filter((lesson) => lesson.courseId === bank.courseId);
const release: CurriculumRelease = {
  id: "11111111-1111-4111-8111-111111111111",
  courseId: bank.courseId,
  revision: 2,
  requiredLessonIds: units.map((lesson) => lesson.id),
  optionalLessonIds: [],
  frameworkRef: {
    examFamily: "custom",
    version: "fixture",
    sourceUrl: "https://example.invalid",
    targetBand: "Internal practice",
  },
  blueprintRef: "fixture",
  status: "published",
  validationPolicy: "curriculum-v1",
};
const form = buildCheckpointForm(bank, release, units, 0, "score-fixture");
const answers = (count: number) =>
  Object.fromEntries(
    form.questions.slice(0, count).map((q) => [q.id, q.answer]),
  );

test("checkpoint scoring: 70 percent eligibility never substitutes for the separate formal pass threshold", async () => {
  const { scoreCheckpoint } =
    await import("../apps/learning/checkpoint-score.js");
  assert.equal(scoreCheckpoint(form, answers(13), false).grantEligible, false);
  const passing = scoreCheckpoint(form, answers(14), false);
  assert.equal(passing.score, 70);
  assert.equal(passing.correct, 14);
  assert.equal(passing.total, 20);
  assert.equal(passing.meetsThreshold, true);
  assert.equal(passing.grantEligible, true);
  assert.ok(
    !("grant" in passing),
    "Only an owned transaction can mint a persisted grant",
  );
});

test("checkpoint scoring: assisted success does not qualify for a formal grant or invent productive evidence", async () => {
  const { scoreCheckpoint } =
    await import("../apps/learning/checkpoint-score.js");
  const score = scoreCheckpoint(form, answers(20), true);
  assert.equal(score.score, 100);
  assert.equal(score.meetsThreshold, true);
  assert.equal(score.grantEligible, false);
  assert.equal(score.assisted, true);
  for (const skill of ["writing", "speaking", "typing", "handwriting"] as const)
    assert.deepEqual(score.skills[skill], { status: "unassessed" });
  for (const skill of ["reading", "listening"] as const)
    assert.deepEqual(score.skills[skill], {
      status: "assessed",
      correct: 10,
      total: 10,
      score: 100,
    });
});

test("checkpoint scoring: punctuation choices stay distinct and unoffered or foreign answers are rejected", async () => {
  const { scoreCheckpoint } =
    await import("../apps/learning/checkpoint-score.js");
  const punctuation = structuredClone(form);
  punctuation.questions[0]!.options = [".", "!", "?", ","];
  punctuation.questions[0]!.answer = ".";
  assert.equal(
    scoreCheckpoint(punctuation, { [punctuation.questions[0]!.id]: "!" }, false)
      .correct,
    0,
  );
  assert.equal(
    scoreCheckpoint(punctuation, { [punctuation.questions[0]!.id]: "." }, false)
      .correct,
    1,
  );
  assert.throws(() => scoreCheckpoint(form, { foreign: "answer" }, false));
  assert.throws(() =>
    scoreCheckpoint(
      form,
      { [form.questions[0]!.id]: "Not an offered option" },
      false,
    ),
  );
});

test("checkpoint scoring: frozen twelve-unit forms keep their real denominator and threshold is not rounded into a pass", async () => {
  const { scoreCheckpoint } =
    await import("../apps/learning/checkpoint-score.js");
  const legacy = buildCheckpointForm(
    bank,
    {
      ...release,
      validationPolicy: "legacy-preserved",
      requiredLessonIds: units.slice(0, 12).map((l) => l.id),
    },
    units.slice(0, 12),
    0,
    "old-release",
  );
  const partial = (n: number) =>
    Object.fromEntries(
      legacy.questions.slice(0, n).map((q) => [q.id, q.answer]),
    );
  assert.equal(scoreCheckpoint(legacy, partial(8), false).grantEligible, false);
  assert.equal(scoreCheckpoint(legacy, partial(9), false).score, 75);
  assert.equal(scoreCheckpoint(legacy, partial(9), false).grantEligible, true);
  const rounding = structuredClone(form);
  rounding.questions = Array.from({ length: 23 }, (_, index) => ({
    ...form.questions[index % 20]!,
    id: `round-${index}`,
  }));
  rounding.sources = rounding.questions.map((q, index) => ({
    ...form.sources[index % 20]!,
    questionId: q.id,
    lessonId: `round-unit-${index}`,
  }));
  const sixteen = Object.fromEntries(
    rounding.questions.slice(0, 16).map((q) => [q.id, q.answer]),
  );
  assert.equal(scoreCheckpoint(rounding, sixteen, false).score, 70);
  assert.equal(scoreCheckpoint(rounding, sixteen, false).grantEligible, false);
});

test("checkpoint scoring: empty, duplicate, unsupported or mismatched snapshots cannot create a vacuous pass", async () => {
  const { scoreCheckpoint } =
    await import("../apps/learning/checkpoint-score.js");
  const empty = { ...form, questions: [], sources: [] };
  assert.throws(() => scoreCheckpoint(empty, {}, false));
  const duplicate = structuredClone(form);
  duplicate.questions[1] = structuredClone(duplicate.questions[0]!);
  assert.throws(() => scoreCheckpoint(duplicate, {}, false));
  const mismatch = structuredClone(form);
  mismatch.sources[0]!.kind =
    mismatch.sources[0]!.kind === "reading" ? "listening" : "reading";
  assert.throws(() => scoreCheckpoint(mismatch, {}, false));
  const invalid = structuredClone(form);
  invalid.questions[0]!.skill = "speaking";
  assert.throws(() => scoreCheckpoint(invalid, {}, false));
  const blankKey = structuredClone(form);
  blankKey.questions[0]!.options![0] = "";
  blankKey.questions[0]!.answer = "";
  assert.throws(() =>
    scoreCheckpoint(blankKey, { [blankKey.questions[0]!.id]: "" }, false),
  );
});

test("checkpoint scoring: issued forms freeze the disclosed policy and reject an unknown or tampered policy", async () => {
  const { scoreCheckpoint } =
    await import("../apps/learning/checkpoint-score.js");
  assert.deepEqual(form.passPolicy, {
    version: "course-readiness-v1",
    minimumScore: 70,
    weighting: "equal-question",
  });
  const unsupported = structuredClone(form);
  Object.assign(unsupported.passPolicy, { version: "unknown" });
  assert.throws(() => scoreCheckpoint(unsupported, answers(20), false));
  const lowered = structuredClone(form);
  Object.assign(lowered.passPolicy, { minimumScore: 0 });
  assert.throws(() => scoreCheckpoint(lowered, {}, false));
});
