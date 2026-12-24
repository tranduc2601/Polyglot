import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { courses, lessons } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  RESTING_DECAY_MULTIPLIER,
  RESTING_VITALS_FLOOR,
  applyFeedToVitals,
  computeDecayedVitals,
  computePetStage,
  computeRosterBonusMultiplier,
  isoWeekKey,
  scaleRewardQuantity,
} from "../packages/contracts/pet.js";

const secret = "wave7-pet-feature-test-secret-32chars";

function authHeaderFor(userId: string, ianaTimezone = "Asia/Ho_Chi_Minh") {
  return {
    authorization: `Bearer ${signAssertion(
      {
        userId,
        sessionId: randomUUID(),
        role: "learner",
        ianaTimezone,
        timezoneRevision: 1,
      },
      secret,
    )}`,
  };
}

test("PET-01: pure companion math (decay, stage progression, ISO week boundaries, feeding clamp)", () => {
  const baseTime = new Date("2026-12-08T00:00:00Z");
  const after24h = computeDecayedVitals({
    hunger: 100,
    moodScore: 100,
    lastUpdatedAt: baseTime,
    now: new Date(baseTime.getTime() + 24 * 3_600_000),
  });
  assert.equal(after24h.hunger, Math.round(100 - 24 * 2.2));
  assert.equal(after24h.moodScore, Math.round(100 - 24 * 1.6));
  assert.equal(after24h.mood, "content");

  const starved = computeDecayedVitals({
    hunger: 50,
    moodScore: 40,
    lastUpdatedAt: baseTime,
    now: new Date(baseTime.getTime() + 72 * 3_600_000),
  });
  assert.equal(starved.hunger, 0);
  assert.equal(starved.moodScore, 0);
  assert.equal(starved.mood, "sleepy");

  assert.deepEqual(computePetStage(0), { stage: "egg", nextStageXp: 100 });
  assert.deepEqual(computePetStage(99), { stage: "egg", nextStageXp: 100 });
  assert.deepEqual(computePetStage(100), { stage: "hatchling", nextStageXp: 450 });
  assert.deepEqual(computePetStage(450), { stage: "scholar", nextStageXp: 1200 });
  assert.deepEqual(computePetStage(1200), { stage: "guardian", nextStageXp: null });

  assert.equal(isoWeekKey("2026-12-07"), "2026-W50");
  assert.equal(isoWeekKey("2026-12-13"), "2026-W50");
  assert.equal(isoWeekKey("2026-12-14"), "2026-W51");
  assert.equal(isoWeekKey("2025-12-31"), "2026-W01");
  assert.equal(isoWeekKey("2026-01-01"), "2026-W01");

  const fed = applyFeedToVitals({ hunger: 90, moodScore: 95, bondXp: 80 }, "star_kibble");
  assert.equal(fed.hunger, 100);
  assert.equal(fed.moodScore, 100);
  assert.equal(fed.bondXp, 105);
  assert.equal(fed.stage, "hatchling");
  assert.equal(fed.mood, "thriving");

  const resting24h = computeDecayedVitals({
    hunger: 100,
    moodScore: 100,
    lastUpdatedAt: baseTime,
    now: new Date(baseTime.getTime() + 24 * 3_600_000),
    isActive: false,
  });
  assert.equal(resting24h.hunger, Math.round(100 - 24 * 2.2 * RESTING_DECAY_MULTIPLIER));
  assert.equal(resting24h.moodScore, Math.round(100 - 24 * 1.6 * RESTING_DECAY_MULTIPLIER));

  const restingLong = computeDecayedVitals({
    hunger: 80,
    moodScore: 85,
    lastUpdatedAt: baseTime,
    now: new Date(baseTime.getTime() + 240 * 3_600_000),
    isActive: false,
  });
  assert.equal(restingLong.hunger, RESTING_VITALS_FLOOR);
  assert.equal(restingLong.moodScore, RESTING_VITALS_FLOOR);

  assert.equal(computeRosterBonusMultiplier(1), 1);
  assert.equal(computeRosterBonusMultiplier(2), 1.2);
  assert.equal(computeRosterBonusMultiplier(3), 1.4);
  assert.equal(computeRosterBonusMultiplier(4), 1.6);
  assert.equal(computeRosterBonusMultiplier(6), 1.6);
  assert.equal(scaleRewardQuantity(2, 1.4), 3);
  assert.equal(scaleRewardQuantity(1, 1.6), 2);

  const fedRoster = applyFeedToVitals({ hunger: 50, moodScore: 50, bondXp: 0 }, "star_kibble", 1.6);
  assert.equal(fedRoster.bondXp, Math.round(25 * 1.6));
});

test("PET-02: end-to-end adoption, lesson/SRS/sprint/share mission economy, claiming, feeding, idempotency, gateway auth, and ranking privacy preservation", async () => {
  const db = await openDatabase({ name: `pet-e2e-${randomUUID().slice(0, 8)}` });
  const communityDb = await openDatabase({ name: `pet-rank-${randomUUID().slice(0, 8)}` });
  const learning = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const community = await createCommunityApp({
    db: communityDb,
    secret,
    authorize: async (p) => p,
  });

  const learningAddr = await learning.listen({ port: 0, host: "127.0.0.1" });
  const identityStubAddr = learningAddr;
  const gateway = createGatewayApp({
    services: {
      identity: identityStubAddr,
      learning: learningAddr,
    },
    secret,
    origin: "http://127.0.0.1:4173",
  });

  try {
    // 1. Unauthenticated /v1/pet & /api/v1/pet must reject with 401
    const unauthLearning = await learning.inject({ method: "GET", url: "/v1/pet" });
    assert.equal(unauthLearning.statusCode, 401);
    const unauthGateway = await gateway.inject({ method: "GET", url: "/api/v1/pet" });
    assert.equal(unauthGateway.statusCode, 401);

    const userId = randomUUID();
    const headers = authHeaderFor(userId);

    // 2. Initial snapshot shows unadopted state + empty food
    const initial = await learning.inject({ method: "GET", url: "/v1/pet", headers });
    assert.equal(initial.statusCode, 200);
    assert.match(String(initial.headers["cache-control"]), /no-store/);
    assert.equal(initial.json().data.adopted, false);
    assert.equal(initial.json().data.inventory.star_kibble, 0);

    // 3. Adopt companion cleanly & idempotently
    const badAdopt = await learning.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "   " },
    });
    assert.equal(badAdopt.statusCode, 400);

    const adopted = await learning.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "  Nova Fox  " },
    });
    assert.equal(adopted.statusCode, 200, adopted.body);
    assert.equal(adopted.json().data.adopted, true);
    assert.equal(adopted.json().data.pet.petName, "Nova Fox");
    assert.equal(adopted.json().data.inventory.star_kibble, 2);

    // Re-adopting must stay idempotent without duplicating starter food
    const reAdopted = await learning.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "ink_dragon", petName: "Other" },
    });
    assert.equal(reAdopted.statusCode, 200);
    assert.equal(reAdopted.json().data.pet.species, "astra_fox");
    assert.equal(reAdopted.json().data.inventory.star_kibble, 2);

    // 4. Cannot claim incomplete mission
    const day = reAdopted.json().data.day as string;
    const weekKey = reAdopted.json().data.weekKey as string;
    const prematureClaim = await learning.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: {
        missionId: "daily_lesson_or_review",
        periodKey: day,
        requestId: randomUUID(),
      },
    });
    assert.equal(prematureClaim.statusCode, 409);

    // 5. Passing a lesson (>=70%) advances daily_lesson_or_review & weekly_five_lessons
    const repo = await createLearningRepository(db);
    const baseCourse = courses.find((c) => c.language === "en")!;
    const courseLessons = lessons.filter((l) => l.courseId === baseCourse.id);
    await publishFixtureCurriculum(db, baseCourse.id, courseLessons);

    const principal: Principal = {
      userId,
      sessionId: randomUUID(),
      role: "learner",
      ianaTimezone: "Asia/Ho_Chi_Minh",
      timezoneRevision: 1,
    };
    await repo.enroll(principal, { courseId: baseCourse.id, goals: ["daily"] });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [userId]);

    const firstLesson = courseLessons[0]!;
    const attempt1 = await repo.issue(principal, { lessonId: firstLesson.id, mode: "practice" });
    const fullAnswers = Object.fromEntries(firstLesson.questions.map((q) => [q.id, q.answer]));
    const grade1 = await repo.submit(principal, attempt1.id, fullAnswers);
    assert.ok(grade1.score >= 70);

    const afterLesson = (await learning.inject({ method: "GET", url: "/v1/pet", headers })).json().data;
    const dailyLessonMission = afterLesson.missions.find((m: any) => m.id === "daily_lesson_or_review");
    const weeklyFiveMission = afterLesson.missions.find((m: any) => m.id === "weekly_five_lessons");
    const weeklyStreakMission = afterLesson.missions.find((m: any) => m.id === "weekly_three_day_streak");
    assert.equal(dailyLessonMission.progress, 1);
    assert.equal(dailyLessonMission.claimable, true);
    assert.equal(weeklyFiveMission.progress, 1);
    assert.equal(weeklyStreakMission.progress, 1);

    // 6. Claim completed mission with idempotency + conflict detection
    const claimReqId = randomUUID();
    const claimed = await learning.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: {
        missionId: "daily_lesson_or_review",
        periodKey: day,
        requestId: claimReqId,
      },
    });
    assert.equal(claimed.statusCode, 200, claimed.body);
    assert.equal(claimed.json().data.inventory.star_kibble, 4);

    // Same requestId + payload replays safely
    const replayClaim = await learning.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: {
        missionId: "daily_lesson_or_review",
        periodKey: day,
        requestId: claimReqId,
      },
    });
    assert.equal(replayClaim.statusCode, 200);
    assert.equal(replayClaim.json().data.inventory.star_kibble, 4);

    // Different requestId for same claimed mission rejects 409
    const dupClaim = await learning.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: {
        missionId: "daily_lesson_or_review",
        periodKey: day,
        requestId: randomUUID(),
      },
    });
    assert.equal(dupClaim.statusCode, 409);

    // Same requestId + different payload rejects 409 IDEMPOTENCY_CONFLICT
    const conflictClaim = await learning.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: {
        missionId: "weekly_five_lessons",
        periodKey: weekKey,
        requestId: claimReqId,
      },
    });
    assert.equal(conflictClaim.statusCode, 409);
    assert.equal(conflictClaim.json().error.code, "IDEMPOTENCY_CONFLICT");

    // 7. Arena activity caps at once per day & allows claiming daily_writing_sprint
    const sprintRes = await learning.inject({
      method: "POST",
      url: "/v1/pet/activity",
      headers,
      payload: { kind: "writing_sprint", roundsCompleted: 1, requestId: randomUUID() },
    });
    assert.equal(sprintRes.statusCode, 200);
    assert.equal(sprintRes.json().data.credited, true);

    const sprintRepeat = await learning.inject({
      method: "POST",
      url: "/v1/pet/activity",
      headers,
      payload: { kind: "writing_sprint", roundsCompleted: 2, requestId: randomUUID() },
    });
    assert.equal(sprintRepeat.statusCode, 200);
    assert.equal(sprintRepeat.json().data.credited, false);

    // 8. Share milestone card strips PII, rejects forged streakDays, and credits once per day
    const shareRes1 = await learning.inject({
      method: "POST",
      url: "/v1/pet/share",
      headers,
      payload: { courseLanguage: "en", streakDays: 999 },
    });
    assert.equal(shareRes1.statusCode, 200);
    assert.equal(shareRes1.json().data.credited, true);
    assert.ok(!shareRes1.body.includes(userId));
    assert.equal(shareRes1.json().data.shareCard.species, "astra_fox");
    assert.equal(shareRes1.json().data.shareCard.petName, "Nova Fox");
    assert.equal(shareRes1.json().data.shareCard.streak, 1, "server computes authoritative streak instead of trusting client streakDays");

    const shareRes2 = await learning.inject({
      method: "POST",
      url: "/v1/pet/share",
      headers,
      payload: { courseLanguage: "en", streakDays: 999 },
    });
    assert.equal(shareRes2.statusCode, 200);
    assert.equal(shareRes2.json().data.credited, false);

    // Concurrent claim race on weekly/daily mission: strictly 1 succeeds, others reject 409
    const sprintClaimReqs = await Promise.all(
      [0, 1, 2].map(() =>
        learning.inject({
          method: "POST",
          url: "/v1/pet/missions/claim",
          headers,
          payload: {
            missionId: "daily_writing_sprint",
            periodKey: day,
            requestId: randomUUID(),
          },
        }),
      ),
    );
    assert.equal(sprintClaimReqs.filter((r) => r.statusCode === 200).length, 1);
    assert.equal(sprintClaimReqs.filter((r) => r.statusCode === 409).length, 2);

    // Claim daily_study_share -> rewards 1 prism_nectar
    const claimShare = await learning.inject({
      method: "POST",
      url: "/v1/pet/missions/claim",
      headers,
      payload: {
        missionId: "daily_study_share",
        periodKey: day,
        requestId: randomUUID(),
      },
    });
    assert.equal(claimShare.statusCode, 200);
    assert.equal(claimShare.json().data.inventory.prism_nectar, 1);

    // 9. Concurrent feed race for last 1 prism_nectar: strictly 1 succeeds, inventory never < 0
    const feedRace = await Promise.all(
      [0, 1, 2].map(() =>
        learning.inject({
          method: "POST",
          url: "/v1/pet/feed",
          headers,
          payload: { foodKind: "prism_nectar", requestId: randomUUID() },
        }),
      ),
    );
    assert.equal(feedRace.filter((r) => r.statusCode === 200).length, 1);
    const failedFeeds = feedRace.filter((r) => r.statusCode === 409);
    assert.equal(failedFeeds.length, 2);
    assert.ok(failedFeeds.every((r) => r.json().error.code === "INSUFFICIENT_FOOD"));

    const afterRaceSnap = (await learning.inject({ method: "GET", url: "/v1/pet", headers })).json().data;
    assert.equal(afterRaceSnap.inventory.prism_nectar, 0);
    assert.equal(afterRaceSnap.pet.bondXp, 60);

    // 9b. Second user: failing lesson (<70%) does not credit missions, while SRS review advances daily_lesson_or_review idempotently
    const srsUserId = randomUUID();
    const srsHeaders = authHeaderFor(srsUserId);
    const srsPrincipal: Principal = {
      userId: srsUserId,
      sessionId: randomUUID(),
      role: "learner",
      ianaTimezone: "Asia/Ho_Chi_Minh",
      timezoneRevision: 1,
    };
    await repo.enroll(srsPrincipal, { courseId: baseCourse.id, goals: ["daily"] });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [srsUserId]);

    const failAttempt = await repo.issue(srsPrincipal, {
      lessonId: firstLesson.id,
      mode: "practice",
    });
    const wrongAnswers = Object.fromEntries(
      firstLesson.questions.map((q) => [
        q.id,
        q.options?.find((opt) => opt !== q.answer) ?? "__wrong__",
      ]),
    );
    const failGrade = await repo.submit(srsPrincipal, failAttempt.id, wrongAnswers);
    assert.ok(failGrade.score < 70);

    const afterFail = (await learning.inject({ method: "GET", url: "/v1/pet", headers: srsHeaders })).json().data;
    assert.equal(
      afterFail.missions.find((m: any) => m.id === "daily_lesson_or_review").progress,
      0,
    );

    const deckRes = await learning.inject({
      url: `/v1/srs/deck?courseId=${baseCourse.id}&limit=5`,
      headers: srsHeaders,
    });
    const srsItem = deckRes.json().data.items[0];
    const srsPayload = {
      itemId: srsItem.itemId,
      courseId: srsItem.courseId,
      lessonId: srsItem.lessonId,
      rating: "good",
      requestId: randomUUID(),
    };
    assert.equal(
      (await learning.inject({ method: "POST", url: "/v1/srs/review", headers: srsHeaders, payload: srsPayload })).statusCode,
      200,
    );
    // Replay same requestId must not fail or inflate progress
    assert.equal(
      (await learning.inject({ method: "POST", url: "/v1/srs/review", headers: srsHeaders, payload: srsPayload })).statusCode,
      200,
    );
    const afterSrs = (await learning.inject({ method: "GET", url: "/v1/pet", headers: srsHeaders })).json().data;
    assert.equal(
      afterSrs.missions.find((m: any) => m.id === "daily_lesson_or_review").progress,
      1,
    );
    assert.equal(
      afterSrs.missions.find((m: any) => m.id === "weekly_five_lessons").progress,
      0,
    );

    // 10. Regression check: rankings payload shape remains strictly ["matches", "name", "points"]
    const rUser = randomUUID();
    await communityDb.query(
      "INSERT INTO ranking_preferences(user_id,opt_in,display_name) VALUES($1,true,$2)",
      [rUser, "Pet Regression"],
    );
    await communityDb.query(
      "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,$3,$4,1,2)",
      [randomUUID(), rUser, "en", "foundation-v1"],
    );
    await communityDb.query(
      "INSERT INTO ranking_standings(language,ruleset,user_id,points,matches) VALUES($1,$2,$3,2,1)",
      ["en", "foundation-v1", rUser],
    );
    const rankingRes = await community.inject({
      url: "/v1/rankings?language=en",
      headers: authHeaderFor(rUser),
    });
    assert.equal(rankingRes.statusCode, 200);
    const firstRankRow = rankingRes.json().data[0];
    assert.deepEqual(Object.keys(firstRankRow).sort(), ["matches", "name", "points"]);
  } finally {
    await gateway.close();
    await learning.close();
    await community.close();
    await db.close();
    await communityDb.close();
  }
});
