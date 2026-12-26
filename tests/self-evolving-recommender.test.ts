import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import {
  MAX_EXPLORATION_RATE,
  SPARSE_FALLBACK_OUTCOME_THRESHOLD,
  defaultPolicyState,
  rankRecommendations,
  summarizePolicy,
  updatePolicyFromOutcome,
  type LearnerContextFeatures,
  type RecommendationCandidate,
} from "../packages/contracts/self-evolving-recommender.js";

const secret = "self-evolving-recommender-test-secret-32c";

function authHeaderFor(userId: string) {
  return {
    authorization: `Bearer ${signAssertion(
      {
        userId,
        sessionId: randomUUID(),
        role: "learner",
        ianaTimezone: "Asia/Ho_Chi_Minh",
        timezoneRevision: 1,
      },
      secret,
    )}`,
  };
}

const sampleContext: LearnerContextFeatures = {
  isBeginner: 1,
  dueLoadRatio: 0.4,
  errorPressure: 0.3,
  timeBudgetRatio: 0.5,
  recencyGapRatio: 0.1,
};

function sampleCandidates(): RecommendationCandidate[] {
  return [
    {
      id: "cand-next-a0",
      arm: "next_curriculum_lesson",
      title: { en: "A0 Greeting", vi: "Chào hỏi A0", zh: "A0 问候" },
      route: "lesson/a0-1",
      estimatedMinutes: 5,
      minLevel: 0,
      prerequisitesSatisfied: true,
      urgencyScore: 0.85,
    },
    {
      id: "cand-blocked-prereq",
      arm: "next_curriculum_lesson",
      title: { en: "Locked Lesson", vi: "Bài bị khóa", zh: "锁定课程" },
      route: "lesson/locked",
      estimatedMinutes: 6,
      minLevel: 1,
      prerequisitesSatisfied: false,
      urgencyScore: 0.99,
    },
    {
      id: "cand-advanced-b2",
      arm: "vault_graded_reading",
      title: { en: "B2 Essay", vi: "Đọc B2", zh: "B2 阅读" },
      route: "library",
      estimatedMinutes: 8,
      minLevel: 3,
      prerequisitesSatisfied: true,
      urgencyScore: 0.95,
    },
    {
      id: "cand-srs-due",
      arm: "fsrs_due_review",
      title: { en: "FSRS Review", vi: "Ôn FSRS", zh: "FSRS 复习" },
      route: "review",
      estimatedMinutes: 4,
      minLevel: 0,
      prerequisitesSatisfied: true,
      urgencyScore: 0.72,
    },
    {
      id: "cand-mistake",
      arm: "mistake_clinic_rescue",
      title: { en: "Mistake Clinic", vi: "Sửa lỗi", zh: "错题诊所" },
      route: "clinic",
      estimatedMinutes: 5,
      minLevel: 0,
      prerequisitesSatisfied: true,
      urgencyScore: 0.68,
    },
  ];
}

test("REC-01: cold-start deterministic fallback, prerequisite & zero-start safety gates, and anti-repetition", () => {
  const freshPolicy = defaultPolicyState("2026-12-17T00:00:00Z");
  const summary = summarizePolicy(freshPolicy);
  assert.equal(summary.mode, "deterministic_fallback");

  const { ranked, guardrails } = rankRecommendations({
    candidates: sampleCandidates(),
    policy: freshPolicy,
    context: sampleContext,
    learnerLevel: 1,
    zeroStartLocked: true,
    explorationRate: 0.9, // Should still clamp and disable during sparse fallback
  });

  assert.equal(guardrails.sparseFallbackActive, true);
  assert.equal(guardrails.explorationRate, 0);
  assert.equal(guardrails.filteredByPrerequisites, 1);
  assert.equal(guardrails.filteredByZeroStartGate, 1);
  assert.ok(!ranked.some((r) => r.candidate.id === "cand-blocked-prereq"));
  assert.ok(!ranked.some((r) => r.candidate.id === "cand-advanced-b2"));
  assert.equal(ranked[0]?.candidate.id, "cand-next-a0");

  // Anti-repetition penalizes repeatedly recommended items/arms
  let repeatedPolicy = defaultPolicyState("2026-12-17T00:00:00Z");
  repeatedPolicy = {
    ...repeatedPolicy,
    totalOutcomes: 8,
    recentArms: ["next_curriculum_lesson", "next_curriculum_lesson"],
    recentItemIds: ["cand-next-a0"],
  };
  const repeatResult = rankRecommendations({
    candidates: sampleCandidates(),
    policy: repeatedPolicy,
    context: sampleContext,
    learnerLevel: 1,
    zeroStartLocked: true,
    explorationRate: 0.5,
  });
  assert.equal(repeatResult.guardrails.antiRepetitionApplied, true);
  assert.ok(repeatResult.guardrails.explorationRate <= MAX_EXPLORATION_RATE);
  assert.notEqual(repeatResult.ranked[0]?.candidate.id, "cand-next-a0");
});

test("REC-02: closed-loop online bandit adapts arm weights & shifts ranking from outcome signals", () => {
  let policy = defaultPolicyState("2026-12-17T00:00:00Z");

  // Repeatedly skip next_curriculum_lesson and succeed on fsrs_due_review
  for (let i = 0; i < SPARSE_FALLBACK_OUTCOME_THRESHOLD + 2; i++) {
    policy = updatePolicyFromOutcome(
      policy,
      {
        arm: "next_curriculum_lesson",
        itemId: `lesson-${i}`,
        completed: false,
        skipped: true,
        context: sampleContext,
      },
      `2026-12-17T00:0${i}:00Z`,
    );
    policy = updatePolicyFromOutcome(
      policy,
      {
        arm: "fsrs_due_review",
        itemId: `srs-${i}`,
        completed: true,
        accuracy: 0.96,
        retentionFollowUp: 0.95,
        responseTimeMs: 4200,
        lapsesDelta: 0,
        context: sampleContext,
      },
      `2026-12-17T01:0${i}:00Z`,
    );
  }

  const summary = summarizePolicy(policy);
  assert.equal(summary.mode, "self_evolving_bandit");
  assert.ok(summary.armMeans.fsrs_due_review > summary.armMeans.next_curriculum_lesson);
  assert.ok(policy.arms.fsrs_due_review.weights[0] > policy.arms.next_curriculum_lesson.weights[0]);

  const { ranked } = rankRecommendations({
    candidates: sampleCandidates(),
    policy,
    context: sampleContext,
    learnerLevel: 1,
    zeroStartLocked: false,
    seed: 99,
  });
  assert.equal(ranked[0]?.candidate.arm, "fsrs_due_review");
});

test("REC-03: PGlite HTTP routes handle onboarding, wayfinding, and persisted feedback loops", async () => {
  const db = await openDatabase({ name: `rec-test-${randomUUID().slice(0, 8)}` });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  await app.ready();

  try {
    const userId = randomUUID();
    const headers = authHeaderFor(userId);

    const initialProfile = await app.inject({
      method: "GET",
      url: "/v1/onboarding/profile",
      headers,
    });
    assert.equal(initialProfile.statusCode, 200);
    assert.equal(initialProfile.json().data.needsOnboarding, true);

    const saved = await app.inject({
      method: "PUT",
      url: "/v1/onboarding/profile",
      headers,
      payload: {
        targetLanguage: "zh",
        goal: "communication",
        dailyMinutes: 15,
        entryPath: "zero_start",
      },
    });
    assert.equal(saved.statusCode, 200);
    assert.equal(saved.json().data.profile.targetLanguage, "zh");
    assert.equal(saved.json().data.onboardingMode, "zero_start");

    const recBefore = await app.inject({
      method: "GET",
      url: "/v1/recommendations/next?language=zh",
      headers,
    });
    assert.equal(recBefore.statusCode, 200);
    const bodyBefore = recBefore.json().data;
    assert.equal(bodyBefore.language, "zh");
    assert.ok(bodyBefore.whereAmI.stageLabel.length > 0);
    assert.ok(bodyBefore.bestNextAction);
    assert.equal(bodyBefore.policySummary.mode, "deterministic_fallback");

    // Submit 6 feedback outcomes to transition policy into self_evolving_bandit mode
    let lastMode = "";
    for (let i = 0; i < 6; i++) {
      const fb = await app.inject({
        method: "POST",
        url: "/v1/recommendations/feedback",
        headers,
        payload: {
          language: "zh",
          arm: "vault_graded_reading",
          itemId: `doc-${i}`,
          completed: true,
          accuracy: 0.92,
          responseTimeMs: 5500,
          context: bodyBefore.context,
        },
      });
      assert.equal(fb.statusCode, 200);
      lastMode = fb.json().data.policySummary.mode;
    }
    assert.equal(lastMode, "self_evolving_bandit");

    const afterProfile = await app.inject({
      method: "GET",
      url: "/v1/onboarding/profile",
      headers,
    });
    assert.equal(afterProfile.json().data.needsOnboarding, false);
  } finally {
    await app.close();
    await db.close();
  }
});
