import test from "node:test";
import assert from "node:assert/strict";
import {
  calibrateFsrsProfile,
  governDailyDeck,
  type FsrsReviewLogEntry,
} from "../packages/contracts/fsrs-personalizer.js";

test("calibrateFsrsProfile refuses small datasets (<50) and adapts scale/retention for 80-log cohorts", () => {
  const sample49: FsrsReviewLogEntry[] = Array.from({ length: 49 }, () => ({
    rating: 3,
    elapsedDays: 3,
    stabilityBefore: 3,
    recalled: true,
  }));
  const small = calibrateFsrsProfile(sample49);
  assert.equal(small.calibrated, false);
  assert.equal(small.stabilityScale, 1.0);
  assert.equal(small.desiredRetention, 0.9);
  assert.equal(small.sampleCount, 49);
  assert.equal(small.logLoss, null);

  // Fast-forgetting learner: repeated failures at short elapsedDays relative to stabilityBefore
  const forgetfulLogs: FsrsReviewLogEntry[] = Array.from({ length: 80 }, (_, idx) => ({
    rating: idx % 5 === 0 ? 3 : 1,
    elapsedDays: 1.5,
    stabilityBefore: 5,
    recalled: idx % 5 === 0,
  }));
  const forgetful = calibrateFsrsProfile(forgetfulLogs);
  assert.equal(forgetful.calibrated, true);
  assert.ok(forgetful.stabilityScale < 1.0, `Expected < 1.0, got ${forgetful.stabilityScale}`);
  assert.equal(forgetful.desiredRetention, 0.92);
  assert.ok(typeof forgetful.logLoss === "number" && Number.isFinite(forgetful.logLoss));

  // High-retention learner: recalling reliably far past scheduled stability
  const durableLogs: FsrsReviewLogEntry[] = Array.from({ length: 80 }, () => ({
    rating: 4,
    elapsedDays: 8,
    stabilityBefore: 3,
    recalled: true,
  }));
  const durable = calibrateFsrsProfile(durableLogs);
  assert.equal(durable.calibrated, true);
  assert.ok(durable.stabilityScale > 1.05, `Expected > 1.05, got ${durable.stabilityScale}`);
  assert.equal(durable.desiredRetention, 0.88);
});

test("governDailyDeck prevents review avalanche with 500 due cards and prioritizes at-risk cards", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  // Build 500 due cards: mix of severely decayed (R < 0.45), saveable-at-risk (R in [0.45, 0.88]), and very stable
  const dueCards = Array.from({ length: 500 }, (_, i) => {
    const isSaveable = i >= 100 && i < 120; // elapsed=12, S=8 -> R≈0.86 in [0.45, 0.88]
    const stability = isSaveable ? 8 : i < 100 ? 0.5 : 40;
    const intervalDays = isSaveable ? 10 : i < 100 ? 6 : 2;
    const dueAt = new Date(now.getTime() - (isSaveable ? 2 : i < 100 ? 10 : 1) * 86_400_000).toISOString();
    return {
      itemId: `due-${i}`,
      stability,
      intervalDays,
      dueAt,
    };
  });
  const freshCards = Array.from({ length: 15 }, (_, i) => ({
    itemId: `fresh-${i}`,
    stability: 0,
    intervalDays: 0,
    dueAt: now.toISOString(),
  }));

  const governed = governDailyDeck(dueCards, freshCards, {
    onboardingMode: "standard",
    now,
    absenceDays: 5,
  });

  assert.equal(governed.recoveryMode, true);
  assert.equal(governed.recoveryCap, 10);
  assert.equal(governed.activeItems.length, 10);
  assert.equal(governed.deferredCount, 505);
  // Every selected card must come from saveable at-risk pool [100..119]
  assert.ok(
    governed.activeItems.every((c) => {
      const idx = Number(c.itemId.replace("due-", ""));
      return idx >= 100 && idx < 120;
    }),
    `Expected recovery cards from at-risk pool, got ${governed.activeItems.map((c) => c.itemId).join(",")}`,
  );
  // Input array must never be mutated/deleted
  assert.equal(dueCards.length, 500);
});
