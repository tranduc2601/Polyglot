import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { recordPetRecoveryStudyDay } from "../apps/learning/streak.js";
import {
  FEED_SPILLOVER_RATIO,
  FOOD_CATALOG,
  PET_HIBERNATION_MAX_LOCK_MS,
  PET_HIBERNATION_WAKE_DAYS,
  PET_RECOVERY_STREAK_TARGET,
  RESTING_DECAY_MULTIPLIER,
  RESTING_VITALS_FLOOR,
  advanceRecoveryStreak,
  computePetAffinityAndLock,
  computeRosterBonusMultiplier,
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

test("PET-LOCK-01: warning thresholds, 24h capped hibernation lock, resting 25% decay floor at 35, and 3-day wake-up streak math", () => {
  const base = new Date("2026-11-01T00:00:00Z");

  assert.equal(PET_HIBERNATION_WAKE_DAYS, 3);
  assert.equal(PET_RECOVERY_STREAK_TARGET, 3);
  assert.equal(RESTING_DECAY_MULTIPLIER, 0.25);
  assert.equal(RESTING_VITALS_FLOOR, 35);

  const caution = computePetAffinityAndLock({
    hunger: 80,
    moodScore: 85,
    affinity: 75,
    vitalsAt: base,
    lastActiveAt: base,
    now: new Date(base.getTime() + 26 * 3_600_000),
    isActive: true,
  });
  assert.equal(caution.warningLevel, "caution");
  assert.ok(caution.warningReasons.includes("hungry") || caution.warningReasons.includes("inactive"));
  assert.equal(caution.lockState.isLocked, false);

  const critical = computePetAffinityAndLock({
    hunger: 80,
    moodScore: 85,
    affinity: 45,
    vitalsAt: base,
    lastActiveAt: base,
    now: new Date(base.getTime() + 36 * 3_600_000),
    isActive: true,
  });
  assert.equal(critical.warningLevel, "critical");
  assert.equal(critical.lockState.isLocked, false);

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
    isActive: true,
  });
  assert.equal(locked.warningLevel, "locked");
  assert.equal(locked.lockState.isLocked, true);
  assert.equal(locked.lockState.offlineDurationMs, offlineMs);
  assert.equal(
    new Date(locked.lockState.lockedUntil!).getTime() - new Date(locked.lockState.lockedAt!).getTime(),
    PET_HIBERNATION_MAX_LOCK_MS,
    "hibernation lock duration must be capped at 24h",
  );
  assert.equal(locked.lockState.recoveryStreakTarget, PET_HIBERNATION_WAKE_DAYS);

  const restingMid = computePetAffinityAndLock({
    hunger: 80,
    moodScore: 85,
    affinity: 85,
    vitalsAt: base,
    lastActiveAt: base,
    now: new Date(base.getTime() + 240 * 3_600_000),
    isActive: false,
  });
  assert.equal(restingMid.hunger, RESTING_VITALS_FLOOR);
  assert.equal(restingMid.affinity, Math.round(85 - (240 - 12) * 0.85 * RESTING_DECAY_MULTIPLIER));
  assert.equal(restingMid.lockState.isLocked, false);

  const restingSafe = computePetAffinityAndLock({
    hunger: 80,
    moodScore: 85,
    affinity: 85,
    vitalsAt: base,
    lastActiveAt: base,
    now: new Date(base.getTime() + 480 * 3_600_000),
    isActive: false,
  });
  assert.equal(restingSafe.hunger, RESTING_VITALS_FLOOR);
  assert.equal(restingSafe.affinity, RESTING_VITALS_FLOOR);
  assert.equal(restingSafe.lockState.isLocked, false);

  let days = 0;
  let lastDay: string | null = null;
  const step1 = advanceRecoveryStreak({ currentDays: days, lastRecoveryDay: lastDay, studyDayYmd: "2026-11-01" });
  assert.equal(step1.incremented, true);
  assert.equal(step1.reset, false);
  assert.equal(step1.recoveryStreakDays, 1);
  assert.equal(step1.reachedTarget, false);
  days = step1.recoveryStreakDays;
  lastDay = step1.lastRecoveryDay;

  const sameDay = advanceRecoveryStreak({ currentDays: days, lastRecoveryDay: lastDay, studyDayYmd: "2026-11-01" });
  assert.equal(sameDay.incremented, false);
  assert.equal(sameDay.recoveryStreakDays, 1);

  const step2 = advanceRecoveryStreak({ currentDays: days, lastRecoveryDay: lastDay, studyDayYmd: "2026-11-02" });
  assert.equal(step2.recoveryStreakDays, 2);
  assert.equal(step2.reachedTarget, false);

  const missedDay = advanceRecoveryStreak({
    currentDays: step2.recoveryStreakDays,
    lastRecoveryDay: step2.lastRecoveryDay,
    studyDayYmd: "2026-11-05",
  });
  assert.equal(missedDay.reset, true);
  assert.equal(missedDay.recoveryStreakDays, 1);

  const wakeDay2 = advanceRecoveryStreak({
    currentDays: missedDay.recoveryStreakDays,
    lastRecoveryDay: missedDay.lastRecoveryDay,
    studyDayYmd: "2026-11-06",
  });
  assert.equal(wakeDay2.recoveryStreakDays, 2);
  assert.equal(wakeDay2.reachedTarget, false);

  const wakeDay3 = advanceRecoveryStreak({
    currentDays: wakeDay2.recoveryStreakDays,
    lastRecoveryDay: wakeDay2.lastRecoveryDay,
    studyDayYmd: "2026-11-07",
  });
  assert.equal(wakeDay3.recoveryStreakDays, 3);
  assert.equal(wakeDay3.reachedTarget, true);
});

test("PET-LOCK-02: multi-pet roster bonus, 40% feeding spillover in 1 batched UPDATE, resting floor, 423 hibernation, and DB day-3 wake-up", async () => {
  const db = await openDatabase({ name: `pet-multipet-${randomUUID().slice(0, 8)}` });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });

  try {
    const userId = randomUUID();
    const headers = authHeaderFor(userId);

    const first = await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Nova" },
    });
    assert.equal(first.statusCode, 200);
    assert.equal(first.json().data.pets.length, 1);
    assert.equal(first.json().data.rosterBonusMultiplier, 1);
    assert.equal(first.json().data.inventory.star_kibble, 2);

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
    assert.equal(secondData.rosterBonusMultiplier, computeRosterBonusMultiplier(2));
    assert.equal(secondData.inventory.star_kibble, 2, "must not duplicate starter food");

    const dup = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "dark_emperor_dragon", petName: "Clone" },
    });
    assert.equal(dup.statusCode, 409);

    const switched = await app.inject({
      method: "POST",
      url: "/v1/pet/active",
      headers,
      payload: { species: "astra_fox" },
    });
    assert.equal(switched.statusCode, 200);
    assert.equal(switched.json().data.pet.species, "astra_fox");

    await db.query(
      `UPDATE learner_pet_collection
       SET hunger = 50, mood_score = 50, affinity = 60, vitals_at = now(), last_active_at = now()
       WHERE user_id = $1`,
      [userId],
    );

    const feedRes = await app.inject({
      method: "POST",
      url: "/v1/pet/feed",
      headers,
      payload: { foodKind: "star_kibble", requestId: randomUUID() },
    });
    assert.equal(feedRes.statusCode, 200, feedRes.body);
    const afterFeed = feedRes.json().data;
    const activeAfterFeed = afterFeed.pets.find((p: any) => p.species === "astra_fox");
    const restingAfterFeed = afterFeed.pets.find((p: any) => p.species === "dark_emperor_dragon");
    assert.equal(activeAfterFeed.hunger, 50 + FOOD_CATALOG.star_kibble.hungerDelta);
    assert.equal(activeAfterFeed.bondXp, Math.round(FOOD_CATALOG.star_kibble.bondXpDelta * 1.2));
    const expectedSpillover = Math.round(FOOD_CATALOG.star_kibble.hungerDelta * FEED_SPILLOVER_RATIO);
    assert.equal(restingAfterFeed.hunger, 50 + expectedSpillover);

    for (const [sp, name] of [
      ["ink_dragon", "Draco"],
      ["celestial_owl", "Athena"],
    ] as const) {
      const addRes = await app.inject({
        method: "POST",
        url: "/v1/pet/collection/adopt",
        headers,
        payload: { species: sp, petName: name, setActive: false },
      });
      assert.equal(addRes.statusCode, 200);
    }
    const sprintRes = await app.inject({
      method: "POST",
      url: "/v1/pet/activity",
      headers,
      payload: { kind: "writing_sprint", roundsCompleted: 1, requestId: randomUUID() },
    });
    assert.equal(sprintRes.statusCode, 200);
    const day = sprintRes.json().data.snapshot.day as string;
    assert.equal(sprintRes.json().data.snapshot.rosterBonusMultiplier, 1.6);

    const claimSprint = await app.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: { missionId: "daily_writing_sprint", periodKey: day, requestId: randomUUID() },
    });
    assert.equal(claimSprint.statusCode, 200);
    assert.equal(claimSprint.json().data.inventory.ink_biscuit, 2);

    await db.query(
      `UPDATE learner_pet_collection
       SET hunger = 10, affinity = 55,
           vitals_at = now() - interval '120 hours',
           last_active_at = now() - interval '120 hours'
       WHERE user_id = $1 AND is_active = TRUE`,
      [userId],
    );
    await db.query(
      `UPDATE learner_pet_collection
       SET hunger = 70, affinity = 70,
           vitals_at = now() - interval '120 hours',
           last_active_at = now() - interval '120 hours'
       WHERE user_id = $1 AND is_active = FALSE`,
      [userId],
    );

    const lockedSnap = await app.inject({ method: "GET", url: "/v1/pet", headers });
    assert.equal(lockedSnap.statusCode, 200);
    const lockedPet = lockedSnap.json().data.pet;
    assert.equal(lockedPet.lockState.isLocked, true);
    assert.equal(lockedPet.lockState.recoveryStreakTarget, 3);
    assert.ok(lockedPet.lockState.remainingLockMs <= PET_HIBERNATION_MAX_LOCK_MS);
    const restingPets = lockedSnap.json().data.pets.filter((p: any) => !p.isActive);
    assert.ok(restingPets.every((p: any) => !p.lockState.isLocked && p.hunger >= RESTING_VITALS_FLOOR && p.affinity >= RESTING_VITALS_FLOOR));

    const blockedFeed = await app.inject({
      method: "POST",
      url: "/v1/pet/feed",
      headers,
      payload: { foodKind: "star_kibble", requestId: randomUUID() },
    });
    assert.equal(blockedFeed.statusCode, 423);
    assert.equal(blockedFeed.json().error.code, "PET_LOCKED");

    const clockRow = (
      await db.query<{
        now: Date;
        today: string;
        yesterday: string;
        past_locked_at: Date;
        past_locked_until: Date;
      }>(
        `SELECT now() AS now,
                to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS today,
                to_char((now() - interval '1 day') AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS yesterday,
                now() - interval '48 hours' AS past_locked_at,
                now() - interval '24 hours' AS past_locked_until`,
      )
    ).rows[0]!;
    await db.query(
      `UPDATE learner_pet_collection
       SET locked_at = $2, locked_until = $3, recovery_streak_days = 2, last_recovery_day = $4
       WHERE user_id = $1 AND is_active = TRUE`,
      [
        userId,
        clockRow.past_locked_at.toISOString(),
        clockRow.past_locked_until.toISOString(),
        clockRow.yesterday,
      ],
    );
    await db.transaction((tx) => recordPetRecoveryStudyDay(tx, userId, clockRow.today, clockRow.now));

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
