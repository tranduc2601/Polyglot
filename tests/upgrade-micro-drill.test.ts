import assert from "node:assert/strict";
import test from "node:test";
import type { ClinicMistake } from "../packages/contracts/mistake-clinic.js";
import {
  buildRescueDrillBundle,
  computeRescueSummary,
  evaluateDrillStep,
} from "../packages/contracts/micro-drill.js";

function sampleMistake(
  id: string,
  overrides: Partial<ClinicMistake>,
): ClinicMistake {
  return {
    id,
    sourceType: "lesson",
    sourceId: "lesson-1",
    sourceItemId: `q-${id}`,
    language: "en",
    skill: "reading",
    prompt: "Choose the best meaning",
    context: null,
    options: [],
    learnerAnswer: "wrong",
    answerKnown: true,
    expectedAnswer: "schedule",
    rationale: "Practice term",
    retryRoute: "lessons/lesson-1",
    sourceRoute: "lessons/lesson-1",
    occurredAt: "2026-12-08T10:00:00.000Z",
    ...overrides,
  };
}

test("buildRescueDrillBundle builds up to 5 mixed steps fitting 3-minute budget", () => {
  const mistakes: ClinicMistake[] = [
    sampleMistake("m1", {
      language: "en",
      skill: "grammar",
      options: ["schedule", "delay", "cancel", "postpone"],
      expectedAnswer: "schedule",
    }),
    sampleMistake("m2", {
      language: "zh",
      skill: "handwriting",
      expectedAnswer: "学习",
    }),
    sampleMistake("m3", {
      language: "en",
      skill: "listening",
      context: {
        text: "Please confirm your passport.",
        audio: {
          src: "/audio/en/00381f907db6a9e9d38cff666bdf97f6524be8db8b2f189edfdbc79e972efeff.wav",
          sha256: "a".repeat(64),
          durationSeconds: 1.5,
        },
      },
      expectedAnswer: "passport",
    }),
    sampleMistake("m4", {
      language: "zh",
      skill: "vocab",
      context: { text: "明天我去北京出差。" },
      expectedAnswer: "出差",
    }),
    sampleMistake("m5", {
      language: "en",
      skill: "vocab",
      expectedAnswer: "itinerary",
    }),
    sampleMistake("m6", {
      language: "en",
      skill: "vocab",
      expectedAnswer: "luggage",
    }),
  ];

  const bundle = buildRescueDrillBundle(mistakes, { maxItems: 5, locale: "vi" });
  assert.equal(bundle.certifiedScore, false);
  assert.equal(bundle.method, "local-clinic-micro-drill-v1");
  assert.equal(bundle.steps.length, 5);
  assert.ok(bundle.estimatedTotalSeconds <= 180);

  const modes = new Set(bundle.steps.map((s) => s.mode));
  assert.ok(modes.has("reflex_choice"));
  assert.ok(modes.has("hanzi_stroke"));
  assert.ok(modes.has("audio_recall"));
});

test("evaluateDrillStep supports case folding, Traditional Chinese equivalence, and stroke completion", () => {
  const bundle = buildRescueDrillBundle([
    sampleMistake("m-zh", { language: "zh", skill: "handwriting", expectedAnswer: "学习" }),
    sampleMistake("m-en", { language: "en", skill: "vocab", expectedAnswer: "Schedule!" }),
  ]);

  const strokeStep = bundle.steps.find((s) => s.mistakeId === "m-zh")!;
  assert.equal(strokeStep.mode, "hanzi_stroke");
  assert.equal(strokeStep.hanziChar, "学");
  assert.equal(evaluateDrillStep(strokeStep, { strokePassed: true }).passed, true);
  assert.equal(evaluateDrillStep(strokeStep, { text: "學習" }).passed, true);

  const clozeStep = bundle.steps.find((s) => s.mistakeId === "m-en")!;
  assert.equal(evaluateDrillStep(clozeStep, { text: "  schedule " }).passed, true);
  assert.equal(evaluateDrillStep(clozeStep, { text: "wrong" }).passed, false);
});

test("computeRescueSummary computes accuracy, unique passedMistakeIds, and non-certified provenance", () => {
  const bundle = buildRescueDrillBundle([
    sampleMistake("a1", { expectedAnswer: "alpha" }),
    sampleMistake("b2", { expectedAnswer: "beta" }),
  ]);
  const summary = computeRescueSummary(bundle.steps, {
    [bundle.steps[0]!.id]: true,
    [bundle.steps[1]!.id]: false,
  });
  assert.equal(summary.total, 2);
  assert.equal(summary.passed, 1);
  assert.equal(summary.accuracy, 0.5);
  assert.deepEqual(summary.passedMistakeIds, ["a1"]);
  assert.equal(summary.certifiedScore, false);
});
