import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { computeExamReadiness } from "../packages/contracts/exam-readiness.js";
import { ExamReadinessPanel } from "../apps/web/src/exam-readiness-panel.js";

test("computeExamReadiness refuses to fabricate band scores when evidence is missing", () => {
  const empty = computeExamReadiness({
    targetExam: "ielts",
    mockResults: [],
  });
  assert.equal(empty.confidence, "insufficient");
  assert.equal(empty.estimatedBand, null);
  assert.equal(empty.readinessPercent, null);
  assert.ok(empty.missingEvidence.length >= 1);
  assert.ok(empty.skillBreakdown.every((s) => s.status === "unassessed" && s.scorePercent === null));
});

test("computeExamReadiness preserves unassessed status for missing skills like speaking", () => {
  const partial = computeExamReadiness({
    targetExam: "ielts",
    mockResults: [
      { skill: "reading", scorePercent: 82, completedAt: "2026-12-07T10:00:00Z" },
      { skill: "listening", scorePercent: 78, completedAt: "2026-12-08T10:00:00Z" },
    ],
    srsSummary: { avgRetention: 84, dueCount: 4, totalCount: 30 },
    mistakeCountsBySkill: { writing: 5, reading: 2 },
  });

  const speaking = partial.skillBreakdown.find((s) => s.skill === "speaking");
  assert.equal(speaking?.status, "unassessed");
  assert.equal(speaking?.scorePercent, null);
  assert.equal(partial.topLiftActions.length, 3);
  assert.ok(partial.topLiftActions[0]!.priorityScore >= partial.topLiftActions[1]!.priorityScore);
});

test("computeExamReadiness scales monotonically across IELTS, HSK, and VSTEP", () => {
  const weak = computeExamReadiness({
    targetExam: "ielts",
    mockResults: [
      { skill: "reading", scorePercent: 52, completedAt: "2026-12-06T10:00:00Z" },
      { skill: "listening", scorePercent: 54, completedAt: "2026-12-07T10:00:00Z" },
      { skill: "writing", scorePercent: 48, completedAt: "2026-12-08T10:00:00Z" },
      { skill: "speaking", scorePercent: 50, completedAt: "2026-12-08T11:00:00Z" },
    ],
    srsSummary: { avgRetention: 64, dueCount: 15, totalCount: 40 },
    mistakeCountsBySkill: { writing: 9, reading: 4 },
  });

  const strong = computeExamReadiness({
    targetExam: "ielts",
    mockResults: [
      { skill: "reading", scorePercent: 92, completedAt: "2026-12-06T10:00:00Z" },
      { skill: "listening", scorePercent: 90, completedAt: "2026-12-07T10:00:00Z" },
      { skill: "writing", scorePercent: 86, completedAt: "2026-12-08T10:00:00Z" },
      { skill: "speaking", scorePercent: 88, completedAt: "2026-12-08T11:00:00Z" },
    ],
    srsSummary: { avgRetention: 93, dueCount: 1, totalCount: 60 },
    mistakeCountsBySkill: {},
  });

  assert.equal(strong.confidence, "high");
  assert.ok(typeof strong.estimatedBand === "number" && typeof weak.estimatedBand === "number");
  assert.ok(strong.estimatedBand > weak.estimatedBand);
  assert.equal((strong.estimatedBand * 2) % 1, 0, "IELTS band must be in 0.5 increments");

  const hsk = computeExamReadiness({
    targetExam: "hsk",
    mockResults: [
      { skill: "reading", scorePercent: 86, completedAt: "2026-12-08T10:00:00Z" },
      { skill: "listening", scorePercent: 84, completedAt: "2026-12-08T10:30:00Z" },
      { skill: "writing", scorePercent: 80, completedAt: "2026-12-08T11:00:00Z" },
    ],
  });
  assert.ok(typeof hsk.estimatedLabel === "string" && /HSK/i.test(hsk.estimatedLabel));

  const vstep = computeExamReadiness({
    targetExam: "vstep",
    mockResults: [
      { skill: "reading", scorePercent: 85, completedAt: "2026-12-08T10:00:00Z" },
      { skill: "listening", scorePercent: 82, completedAt: "2026-12-08T10:30:00Z" },
      { skill: "writing", scorePercent: 80, completedAt: "2026-12-08T11:00:00Z" },
    ],
  });
  assert.ok(typeof vstep.estimatedLabel === "string" && /VSTEP|B2|C1/i.test(vstep.estimatedLabel));
});

test("ExamReadinessPanel SSR renders cleanly in vi/en/zh", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(ExamReadinessPanel, {
        locale,
        mockResults: [
          { skill: "reading", scorePercent: 82, completedAt: "2026-12-08T10:00:00Z" },
          { skill: "writing", scorePercent: 74, completedAt: "2026-12-08T11:00:00Z" },
        ],
      }),
    );
    assert.match(html, /data-testid="exam-readiness-panel"/);
    assert.match(html, /IELTS/);
    assert.match(html, /HSK/);
    assert.match(html, /VSTEP/);
  }
});
