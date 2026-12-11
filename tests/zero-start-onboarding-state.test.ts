import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import {
  countCompletedZeroStartLessons,
  disclosureVisibility,
  isBeginnerDisclosureActive,
  onboardingStorageKey,
  readOnboardingMode,
  shouldShowNavRoute,
  writeOnboardingMode,
  ZERO_START_UNLOCK_THRESHOLD,
} from "../apps/web/src/onboarding-state.js";

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

test("onboarding-state persists per userId and hides advanced tracks until threshold or unlock", () => {
  const storage = memoryStorage();
  assert.equal(onboardingStorageKey("u1"), "polyglot_onboarding_mode:u1");
  assert.equal(readOnboardingMode("u1", storage), "zero_start");

  writeOnboardingMode("u1", "standard", storage);
  assert.equal(readOnboardingMode("u1", storage), "standard");
  assert.equal(readOnboardingMode("u2", storage), "zero_start");

  const fourDone = countCompletedZeroStartLessons([
    {
      courseId: "en-a0-survival",
      completedLessons: ["en-a0-01", "en-a0-02"],
    },
    {
      courseId: "zh-hsk0-survival",
      completedLessons: ["zh-hsk0-01", "zh-hsk0-02"],
    },
    {
      courseId: "en-a1",
      completedLessons: ["en-a1-01", "en-a1-02", "en-a1-03"],
    },
  ]);
  assert.equal(fourDone, 4);
  assert.equal(ZERO_START_UNLOCK_THRESHOLD, 5);

  assert.equal(
    isBeginnerDisclosureActive({
      onboardingMode: "zero_start",
      completedZeroStartLessons: 4,
    }),
    true,
  );
  const lockedView = disclosureVisibility({
    onboardingMode: "zero_start",
    completedZeroStartLessons: 4,
  });
  assert.equal(lockedView.beginnerOnly, true);
  assert.equal(lockedView.showMockExams, false);
  assert.equal(lockedView.showEloArena, false);
  assert.equal(lockedView.showVaultAdvancedC1C2, false);
  assert.equal(lockedView.showUnlockAllButton, true);
  assert.equal(shouldShowNavRoute("rankings", lockedView), false);
  assert.equal(shouldShowNavRoute("mock-exams", lockedView), false);
  assert.equal(shouldShowNavRoute("courses", lockedView), true);
  assert.equal(shouldShowNavRoute("home", lockedView), true);

  // Threshold >= 5 automatically unlocks
  const unlockedByProgress = disclosureVisibility({
    onboardingMode: "zero_start",
    completedZeroStartLessons: 5,
  });
  assert.equal(unlockedByProgress.beginnerOnly, false);
  assert.equal(unlockedByProgress.showMockExams, true);
  assert.equal(unlockedByProgress.showEloArena, true);
  assert.equal(unlockedByProgress.showVaultAdvancedC1C2, true);
  assert.equal(shouldShowNavRoute("rankings", unlockedByProgress), true);

  // Explicit "Mở toàn bộ tính năng" -> standard unlocks immediately at 0 lessons
  const unlockedByUser = disclosureVisibility({
    onboardingMode: "standard",
    completedZeroStartLessons: 0,
  });
  assert.equal(unlockedByUser.beginnerOnly, false);
  assert.equal(unlockedByUser.showMockExams, true);
  assert.equal(unlockedByUser.showEloArena, true);
  assert.equal(unlockedByUser.showVaultAdvancedC1C2, true);
});

test("learning_adaptive_preferences persists onboarding_mode without breaking learning-policy", async () => {
  const db = await openDatabase({ name: "onboarding-pref-db" });
  const secret = "onboarding-pref-secret-32characters!!";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    const server = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
    });
    app = server;

    const initialRes = await server.inject({
      method: "GET",
      url: "/v1/adaptive-preferences",
      headers,
    });
    assert.equal(initialRes.statusCode, 200);
    assert.equal(initialRes.json().data.onboardingMode, "zero_start");

    const updateRes = await server.inject({
      method: "PUT",
      url: "/v1/adaptive-preferences",
      headers,
      payload: { onboardingMode: "standard" },
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.json().data.onboardingMode, "standard");

    const reloaded = await server.inject({
      method: "GET",
      url: "/v1/adaptive-preferences",
      headers,
    });
    assert.equal(reloaded.statusCode, 200);
    assert.equal(reloaded.json().data.onboardingMode, "standard");

    const row = (
      await db.query<{ onboarding_mode: string }>(
        "SELECT onboarding_mode FROM learning_adaptive_preferences WHERE user_id=$1",
        [userId],
      )
    ).rows[0];
    assert.equal(row?.onboarding_mode, "standard");

    const policyRes = await server.inject({
      method: "GET",
      url: "/v1/learning-policy",
      headers,
    });
    assert.equal(policyRes.statusCode, 200);
    assert.deepEqual(policyRes.json().data, { examActive: false });
  } finally {
    await app?.close();
    await db.close();
  }
});
