import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { recordPetRecoveryStudyDay } from "../apps/learning/streak.js";
import {
  PET_RECOVERY_STREAK_TARGET,
  advanceRecoveryStreak,
  computePetAffinityAndLock,
} from "../packages/contracts/pet.js";

const secret = "pet-multipet-lockout-test-secret-32chars";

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

test("PET-LOCK-01: warning thresholds, lockout duration == offlineDuration, and 30-day streak math", () => {
  const base = new Date("2026-11-01T00:00:00Z");

  // 1. Caution warning when hunger drops below 35 or offline >= 24h
  const caution = computePetAffinityAndLock({
    hunger: 80,
    moodScore: 85,
    affinity: 75,
    vitalsAt: base,
    lastActiveAt: base,
    now: new Date(base.getTime() + 26 * 3_600_000),
  });
  assert.equal(caution.warningLevel, "caution");
  assert.ok(caution.warningReasons.includes("hungry") || caution.warningReasons.includes("inactive"));
  assert.equal(caution.lockState.isLocked, false);

  // 2. Critical warning before lockout threshold (affinity 15..27)
  const critical = computePetAffinityAndLock({
    hunger: 80,
    moodScore: 85,
    affinity: 45,
    vitalsAt: base,
    lastActiveAt: base,
    now: new Date(base.getTime() + 36 * 3_600_000),
  });
  assert.equal(critical.warningLevel, "critical");
  assert.equal(critical.lockState.isLocked, false);

  // 3. Lockout trigger when affinity drops below 15 -> lockedDuration == offlineDuration
  const offlineHours = 96;
  const offlineMs = offlineHours * 3_600_000;
  const nowLock = new Date(base.getTime() + offlineMs);
  const locked = computePetAffinityAndLock({
    hunger: 40,
    moodScore: 40,
    affinity: 65,
    vitalsAt: base,
    lastActiveAt: base,
    now: nowLock,
  });
  assert.equal(locked.warningLevel, "locked");
  assert.equal(locked.lockState.isLocked, true);
  assert.equal(locked.lockState.offlineDurationMs, offlineMs);
  assert.equal(
    new Date(locked.lockState.lockedUntil!).getTime() - new Date(locked.lockState.lockedAt!).getTime(),
    offlineMs,
    "lockedDuration must equal offlineDurationMs",
  );
  assert.equal(locked.lockState.recoveryStreakTarget, PET_RECOVERY_STREAK_TARGET);

  // 4. Streak increment, idempotency, reset on missed day, and full unlock at day 30
  let days = 0;
  let lastDay: string | null = null;
  const start = new Date("2026-11-01T00:00:00Z");
  for (let i = 0; i < 5; i++) {
    const dayStr = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    const step = advanceRecoveryStreak({ currentDays: days, lastRecoveryDay: lastDay, studyDayYmd: dayStr });
    assert.equal(step.incremented, true);
    assert.equal(step.reset, false);
    days = step.recoveryStreakDays;
    lastDay = step.lastRecoveryDay;
  }
  assert.equal(days, 5);

  // Same-day repeat does not double increment
  const sameDay = advanceRecoveryStreak({ currentDays: days, lastRecoveryDay: lastDay, studyDayYmd: lastDay! });
  assert.equal(sameDay.incremented, false);
  assert.equal(sameDay.recoveryStreakDays, 5);

  // Missed a day -> resets to 1
  const missedDay = advanceRecoveryStreak({
    currentDays: days,
    lastRecoveryDay: lastDay,
    studyDayYmd: "2026-11-08",
  });
  assert.equal(missedDay.reset, true);
  assert.equal(missedDay.recoveryStreakDays, 1);

  // Advance consecutively to day 30
  days = missedDay.recoveryStreakDays;
  lastDay = missedDay.lastRecoveryDay;
  let reached = false;
  for (let i = 1; i < 30; i++) {
    const nextStr = new Date(Date.parse(`${missedDay.lastRecoveryDay}T00:00:00Z`) + i * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const step = advanceRecoveryStreak({ currentDays: days, lastRecoveryDay: lastDay, studyDayYmd: nextStr });
    days = step.recoveryStreakDays;
    lastDay = step.lastRecoveryDay;
    reached = step.reachedTarget;
  }
  assert.equal(days, 30);
  assert.equal(reached, true);
});

test("PET-LOCK-02: multi-pet adoption (including dark_emperor_dragon), switching, 423 lockout enforcement, and DB day-30 unlock", async () => {
  const db = await openDatabase({ name: `pet-multipet-${randomUUID().slice(0, 8)}` });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });

  try {
    const userId = randomUUID();
    const headers = authHeaderFor(userId);

    // 1. Adopt initial pet
    const first = await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Nova" },
    });
    assert.equal(first.statusCode, 200);
    assert.equal(first.json().data.pets.length, 1);
    assert.equal(first.json().data.inventory.star_kibble, 2);

    // 2. Adopt dark_emperor_dragon into collection
    const second = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "dark_emperor_dragon", petName: "Ignis", setActive: true },
    });
    assert.equal(second.statusCode, 200, second.body);
    const secondData = second.json().data;
    assert.equal(secondData.pet.species, "dark_emperor_dragon");
    assert.equal(secondData.pet.petName, "Ignis");
    assert.equal(secondData.pets.length, 2);
    assert.equal(secondData.inventory.star_kibble, 2, "must not duplicate starter food");

    // Duplicate species rejected 409
    const dup = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "dark_emperor_dragon", petName: "Clone" },
    });
    assert.equal(dup.statusCode, 409);

    // 3. Switch active pet back to astra_fox, then back to dark_emperor_dragon
    const switched = await app.inject({
      method: "POST",
      url: "/v1/pet/active",
      headers,
      payload: { species: "astra_fox" },
    });
    assert.equal(switched.statusCode, 200);
    assert.equal(switched.json().data.pet.species, "astra_fox");

    // 4. Simulate 5 days of starvation/inactivity on active pet
    const fiveDaysAgo = new Date(Date.now() - 120 * 3_600_000).toISOString();
    await db.query(
      `UPDATE learner_pet_collection
       SET hunger = 10, affinity = 55, vitals_at = $2, last_active_at = $2
       WHERE user_id = $1 AND is_active = TRUE`,
      [userId, fiveDaysAgo],
    );

    const lockedSnap = await app.inject({ method: "GET", url: "/v1/pet", headers });
    assert.equal(lockedSnap.statusCode, 200);
    const lockedPet = lockedSnap.json().data.pet;
    assert.equal(lockedPet.lockState.isLocked, true);
    assert.ok(lockedPet.lockState.offlineDurationMs >= 119 * 3_600_000);

    // Feeding while locked is blocked with 423 PET_LOCKED
    const blockedFeed = await app.inject({
      method: "POST",
      url: "/v1/pet/feed",
      headers,
      payload: { foodKind: "star_kibble", requestId: randomUUID() },
    });
    assert.equal(blockedFeed.statusCode, 423);
    assert.equal(blockedFeed.json().error.code, "PET_LOCKED");

    // 5. Simulate 29 days of recovery streak and lockedUntil in past -> still locked until day 30
    const pastLockedAt = new Date(Date.now() - 40 * 86_400_000).toISOString();
    const pastLockedUntil = new Date(Date.now() - 5 * 86_400_000).toISOString();
    await db.query(
      `UPDATE learner_pet_collection
       SET locked_at = $2, locked_until = $3, recovery_streak_days = 29, last_recovery_day = $4
       WHERE user_id = $1 AND is_active = TRUE`,
      [
        userId,
        pastLockedAt,
        pastLockedUntil,
        new Date(Date.now() - 86_400_000).toISOString().slice(0, 10),
      ],
    );
    const todayStr = new Date().toISOString().slice(0, 10);
    await db.transaction((tx) => recordPetRecoveryStudyDay(tx, userId, todayStr, new Date()));

    const unlockedSnap = await app.inject({ method: "GET", url: "/v1/pet", headers });
    assert.equal(unlockedSnap.statusCode, 200);
    const unlockedPet = unlockedSnap.json().data.pet;
    assert.equal(unlockedPet.lockState.isLocked, false);
    assert.ok(unlockedPet.affinity >= 50);
    assert.ok(unlockedPet.hunger >= 60);
  } finally {
    await app.close();
    await db.close();
  }
});
