import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Grade } from "../packages/contracts/index.js";
import type { CheckpointReadiness } from "../packages/contracts/course-checkpoint.js";

const readiness: CheckpointReadiness = {
  releaseId: "11111111-1111-4111-8111-111111111111",
  required: 20,
  completed: 14,
  minimumRequired: 14,
  eligible: true,
  reasons: [],
  activeAttemptId: null,
  blockers: [],
  preview: {
    id: "a".repeat(64),
    retakeOf: null,
    durationSeconds: 5940,
    timingPolicyRevision: "checkpoint-timing-v1",
    passPolicy: {
      version: "course-readiness-v1",
      minimumScore: 70,
      weighting: "equal-question",
    },
    targetCourseId: "en-a1",
    formIndex: 0,
    assisted: false,
  },
};
function result(): Grade {
  return {
    attemptId: "test",
    score: 70,
    correct: 16,
    total: 23,
    feedback: [],
    assisted: false,
    checkpoint: {
      releaseId: readiness.releaseId,
      blueprintRevision: "source-pairs-1",
      bankRevision: "items-1",
      bankContentSha256: "b".repeat(64),
      formIndex: 0,
      passPolicy: readiness.preview!.passPolicy,
      progressionRevision: "course-progression-v1",
      targetCourseId: "en-a1",
      meetsThreshold: false,
      assessedAt: "2026-10-20T06:00:00.000Z",
      grant: null,
      remediation: [],
      skills: {
        reading: { status: "assessed", correct: 8, total: 12, score: 67 },
        listening: { status: "assessed", correct: 8, total: 11, score: 73 },
        writing: { status: "unassessed" },
        speaking: { status: "unassessed" },
        typing: { status: "unassessed" },
        handwriting: { status: "unassessed" },
      },
    },
  };
}

test("checkpoint learner view: readiness discloses selected duration and pass threshold before issuance in all UI locales", async () => {
  const { CheckpointPreparation } =
    await import("../apps/web/src/checkpoint-panels.js");
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      createElement(CheckpointPreparation, {
        readiness,
        locale,
        busy: false,
        onStart: () => {},
      }),
    );
    assert.match(html, /99/);
    assert.match(html, /70/);
    assert.match(html, /14/);
    assert.match(html, /20/);
    assert.match(html, /data-checkpoint-start="true"/);
    assert.doesNotMatch(
      html,
      /source-pairs|course-readiness|checkpoint-timing|blueprint|unassessed.*0%/,
    );
  }
});

test("checkpoint learner view: ineligible and paused states cannot start an exam even if a stale preview exists", async () => {
  const { CheckpointPreparation } =
    await import("../apps/web/src/checkpoint-panels.js");
  for (const state of [
    {
      ...readiness,
      eligible: false,
      completed: 13,
      blockers: ["insufficient-completions" as const],
    },
    { ...readiness, blockers: ["assessment-paused" as const] },
  ]) {
    const html = renderToStaticMarkup(
      createElement(CheckpointPreparation, {
        readiness: state,
        locale: "en",
        busy: false,
        onStart: () => {},
      }),
    );
    assert.match(html, /disabled=""/);
  }
});

test("checkpoint learner view: result uses server threshold status, keeps productive skills unassessed and never invents examination bands", async () => {
  const { CheckpointResult } =
    await import("../apps/web/src/checkpoint-panels.js");
  const grade = result();
  const html = renderToStaticMarkup(
    createElement(CheckpointResult, {
      result: grade,
      locale: "en",
      onCourse: () => {},
      onRetake: () => {},
      onPractice: () => {},
    }),
  );
  assert.match(html, /70%/);
  assert.match(html, /Not passed/);
  assert.doesNotMatch(html, /Passed<|>0%|IELTS [0-9]|HSK [0-9]|CEFR [ABC]/);
  assert.equal((html.match(/Not assessed/g) ?? []).length, 4);
  assert.doesNotMatch(html, /Open next course/);
  grade.assisted = true;
  grade.score = 100;
  grade.checkpoint!.meetsThreshold = true;
  const practice = renderToStaticMarkup(
    createElement(CheckpointResult, {
      result: grade,
      locale: "en",
      onCourse: () => {},
      onRetake: () => {},
      onPractice: () => {},
    }),
  );
  assert.match(practice, /Assisted practice/);
  assert.doesNotMatch(practice, />Passed</);
});

test("checkpoint learner view: actual grant and version-pinned remediation determine navigation", async () => {
  const { CheckpointResult } =
    await import("../apps/web/src/checkpoint-panels.js");
  const grade = result();
  grade.checkpoint!.meetsThreshold = true;
  grade.checkpoint!.grant = {
    targetCourseId: "en-a1",
    sourceCourseId: "en-everyday",
    sourceAttemptId: grade.attemptId,
    sourceKind: "checkpoint",
    policyRevision: "course-progression-v1",
    createdAt: grade.checkpoint!.assessedAt,
  };
  grade.checkpoint!.remediation = [
    {
      lessonId: "en-example",
      lessonVersion: 3,
      skill: "reading",
      objectiveIndex: 0,
    },
  ];
  const html = renderToStaticMarkup(
    createElement(CheckpointResult, {
      result: grade,
      locale: "en",
      onCourse: () => {},
      onRetake: () => {},
      onPractice: () => {},
      onRemediate: () => {},
    }),
  );
  assert.match(html, /Open next course/);
  assert.match(html, /data-remediation-lesson="en-example"/);
});
