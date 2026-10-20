import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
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
  requiredLessonIds: units.map((l) => l.id),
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
const form = buildCheckpointForm(bank, release, units, 0, "attempt-fixture");
const manifest = {
  schemaVersion: 1,
  assets: units.map((lesson) => ({
    id: lesson.id,
    language: "en",
    text: lesson.text,
    src: `/audio/en/${createHash("sha256").update(lesson.text).digest("hex")}.wav`,
    contentHash: createHash("sha256").update(lesson.text).digest("hex"),
    sha256: "a".repeat(64),
    durationSeconds: 12,
    sampleRate: 22050,
    channels: 1,
    source: "local-tts",
    voice: "fixture",
    synthetic: true,
    reviewStatus: "pending",
  })),
};
const row = {
  id: "22222222-2222-4222-8222-222222222222",
  courseId: bank.courseId,
  language: "en",
  expiresAt: "2026-10-20T06:00:00.000Z",
  savedAnswers: {},
  answerRevision: 0,
};

test("checkpoint attempt: explicit scope binds its course/release/policy without a fake lesson ID", async () => {
  const { createCheckpointSnapshot, checkpointAttemptView } =
    await import("../apps/learning/checkpoint-attempt.js");
  const view = checkpointAttemptView(
    row,
    createCheckpointSnapshot(form, manifest),
  );
  assert.equal(view.scope, "course-checkpoint");
  assert.equal(view.mode, "exam");
  assert.equal(view.courseId, form.courseId);
  assert.ok(!("lessonId" in view));
  assert.deepEqual(view.checkpoint, {
    releaseId: form.releaseId,
    blueprintRevision: form.blueprintRevision,
    bankRevision: form.bankRevision,
    bankContentSha256: form.bankContentSha256,
    formIndex: form.formIndex,
    passPolicy: form.passPolicy,
    progressionRevision: "course-progression-v1",
    targetCourseId: "en-a1",
  });
});

test("checkpoint attempt: frozen audio survives catalog replacement and public projection whitelists sensitive fields", async () => {
  const { createCheckpointSnapshot, checkpointAttemptView } =
    await import("../apps/learning/checkpoint-attempt.js");
  const snapshot = createCheckpointSnapshot(form, manifest);
  const original = checkpointAttemptView(row, snapshot);
  const changed = structuredClone(manifest);
  changed.assets.forEach((asset) => {
    asset.sha256 = "b".repeat(64);
  });
  assert.notDeepEqual(
    checkpointAttemptView(row, createCheckpointSnapshot(form, changed)),
    original,
  );
  assert.deepEqual(checkpointAttemptView(row, snapshot), original);
  const listening = snapshot.form.sources.find((s) => s.kind === "listening")!;
  Object.assign(snapshot.audio[listening.questionId]!, {
    transcript: listening.text,
    answer: "secret",
    alignment: [],
  });
  const view = checkpointAttemptView(row, snapshot);
  for (const question of view.questions) {
    assert.ok(!("answer" in question));
    assert.ok(!("feedback" in question));
    const passage = view.passages!.find((p) => p.id === question.passageId)!;
    if (passage.kind === "listening") {
      assert.ok(!("text" in passage));
      assert.deepEqual(Object.keys(passage.audio).sort(), [
        "durationSeconds",
        "sha256",
        "src",
      ]);
    }
  }
});

test("checkpoint attempt: snapshots and views do not share mutable answer, option, policy or media references", async () => {
  const { createCheckpointSnapshot, checkpointAttemptView } =
    await import("../apps/learning/checkpoint-attempt.js");
  const input = structuredClone(form);
  const snapshot = createCheckpointSnapshot(input, manifest);
  input.questions[0]!.options![0] = "Changed later";
  const saved = {
    ...row,
    savedAnswers: { [form.questions[0]!.id]: form.questions[0]!.options![0]! },
  };
  const view = checkpointAttemptView(saved, snapshot);
  view.questions[0]!.options![0] = "Client changed";
  view.savedAnswers![form.questions[0]!.id] = "Client changed";
  Object.assign(view.checkpoint.passPolicy, { minimumScore: 0 });
  assert.equal(
    snapshot.form.questions[0]!.options![0],
    form.questions[0]!.options![0],
  );
  assert.equal(snapshot.form.passPolicy.minimumScore, 70);
  assert.equal(
    saved.savedAnswers[form.questions[0]!.id],
    form.questions[0]!.options![0],
  );
});

test("checkpoint attempt: missing listening assets and mismatched course binding fail closed", async () => {
  const { createCheckpointSnapshot, checkpointAttemptView } =
    await import("../apps/learning/checkpoint-attempt.js");
  assert.throws(() =>
    createCheckpointSnapshot(form, { schemaVersion: 1, assets: [] }),
  );
  const snapshot = createCheckpointSnapshot(form, manifest);
  assert.throws(() =>
    checkpointAttemptView({ ...row, courseId: "another-course" }, snapshot),
  );
  delete snapshot.audio[
    form.sources.find((s) => s.kind === "listening")!.questionId
  ];
  assert.throws(() => checkpointAttemptView(row, snapshot));
});

test("checkpoint attempt: an assisted practice scope remains explicitly practice in its public view", async () => {
  const { createCheckpointSnapshot, checkpointAttemptView } =
    await import("../apps/learning/checkpoint-attempt.js");
  const view = checkpointAttemptView(
    { ...row, mode: "practice" },
    createCheckpointSnapshot(form, manifest),
  );
  assert.equal(view.mode, "practice");
  assert.deepEqual(
    view.practiceSources,
    form.sources.map((source) => ({
      questionId: source.questionId,
      lessonId: source.lessonId,
      lessonVersion: source.lessonVersion,
    })),
  );
  assert.ok(
    !(
      "practiceSources" in
      checkpointAttemptView(row, createCheckpointSnapshot(form, manifest))
    ),
    "Formal attempts must not disclose the source context used for assisted practice",
  );
  for (const source of view.practiceSources!)
    assert.deepEqual(Object.keys(source).sort(), [
      "lessonId",
      "lessonVersion",
      "questionId",
    ]);
});
