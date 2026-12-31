import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { recordPetRecoveryStudyDay } from "../apps/learning/streak.js";
import type { ContentLesson } from "../apps/learning/content.js";

const WRITE_SQL_RE = /^\s*(?:INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE)\b/i;
const PET_UPDATE_RE = /^\s*UPDATE\s+learner_pet_collection\b/i;

function instrumentDb(db: Database) {
  let writes = 0;
  let readRoutedQueries = 0;
  let primaryReadQueries = 0;
  let petUpdates = 0;
  const readSqls: string[] = [];
  const allSqls: string[] = [];
  const origQuery = db.query.bind(db);
  const origQueryRead = db.queryRead.bind(db);
  const origTx = db.transaction.bind(db);

  db.query = (async <T>(sql: string, params?: unknown[]) => {
    allSqls.push(sql);
    if (WRITE_SQL_RE.test(sql)) {
      writes++;
      if (PET_UPDATE_RE.test(sql)) petUpdates++;
    } else {
      primaryReadQueries++;
    }
    return origQuery<T>(sql, params);
  }) as typeof db.query;

  db.queryRead = (async <T>(sql: string, params?: unknown[]) => {
    allSqls.push(sql);
    readSqls.push(sql);
    readRoutedQueries++;
    if (WRITE_SQL_RE.test(sql)) {
      writes++;
      if (PET_UPDATE_RE.test(sql)) petUpdates++;
    }
    return origQueryRead<T>(sql, params);
  }) as typeof db.queryRead;

  db.transaction = (async <T>(work: Parameters<Database["transaction"]>[0]) => {
    return origTx(async (tx) => {
      const origTxQuery = tx.query.bind(tx);
      const wrappedTx = {
        ...tx,
        query: (async <R>(sql: string, params?: unknown[]) => {
          allSqls.push(sql);
          if (WRITE_SQL_RE.test(sql)) {
            writes++;
            if (PET_UPDATE_RE.test(sql)) petUpdates++;
          }
          return origTxQuery<R>(sql, params);
        }) as typeof tx.query,
      };
      return work(wrappedTx);
    });
  }) as typeof db.transaction;

  return {
    reset() {
      writes = 0;
      readRoutedQueries = 0;
      primaryReadQueries = 0;
      petUpdates = 0;
      readSqls.length = 0;
      allSqls.length = 0;
    },
    counts() {
      return { writes, readRoutedQueries, primaryReadQueries, petUpdates };
    },
    readSqls() {
      return [...readSqls];
    },
    allSqls() {
      return [...allSqls];
    },
    origQuery,
  };
}

test("perf-sql-p0: history, review, mistake-clinic, and recommendations route via queryRead with bounded/projected SQL and exact contracts", async () => {
  const secret = "perf-11b-sql-p0-hygiene-secret-32-chars!";
  const db = await openDatabase({ name: `perf-11b-read-${randomUUID().slice(0, 8)}` });
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const tracker = instrumentDb(db);
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  };

  try {
    const enroll = await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: ["daily"] },
    });
    assert.equal(enroll.statusCode, 201);
    await tracker.origQuery("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [userId]);

    const issued = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: "en-a1-01", mode: "practice" },
    });
    assert.equal(issued.statusCode, 201);
    const attemptId = issued.json().data.id as string;
    const lessonContent = (
      await tracker.origQuery<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [attemptId],
      )
    ).rows[0]!.content;
    const question = lessonContent.questions.find((q) => q.type === "choice")!;
    const wrong = question.options!.find((opt) => opt !== question.answer)!;

    const submitted = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers,
      payload: { answers: { [question.id]: wrong } },
    });
    assert.equal(submitted.statusCode, 200);

    await tracker.origQuery(
      "UPDATE review_items SET due_at = now() - interval '1 hour' WHERE user_id=$1",
      [userId],
    );
    await tracker.origQuery(
      `INSERT INTO review_items(id, user_id, course_id, lesson_id, question_id, mistakes, due_at)
       VALUES ($1, $2, 'en-a1', 'en-a1-01', 'missing-question-id', 1, now() - interval '30 minutes')`,
      [randomUUID(), userId],
    );

    tracker.reset();
    const historyRes = await app.inject({ method: "GET", url: "/v1/history", headers });
    assert.equal(historyRes.statusCode, 200);
    const historyItems = historyRes.json().data;
    assert.equal(historyItems.length, 1);
    assert.equal(historyItems[0].id, attemptId);
    assert.ok(historyItems[0].title);
    assert.equal(tracker.counts().writes, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 1);
    assert.ok(
      tracker.readSqls().some((s) => /ORDER BY r\.created_at DESC,\s*r\.attempt_id DESC/i.test(s)),
      "history query must align ORDER BY with learning_results_user_created_idx",
    );

    tracker.reset();
    const reviewRes = await app.inject({ method: "GET", url: "/v1/review", headers });
    assert.equal(reviewRes.statusCode, 200);
    const reviewItems = reviewRes.json().data as Array<{
      id: string;
      lessonId: string;
      title: unknown;
      question?: { id: string; prompt: string; answer?: string };
    }>;
    assert.ok(reviewItems.length >= 2);
    const matchedReview = reviewItems.find((item) => item.question?.id === question.id);
    assert.ok(matchedReview);
    assert.deepEqual(matchedReview.title, lessonContent.title);
    assert.equal(matchedReview.question?.prompt, question.prompt);
    assert.equal("answer" in (matchedReview.question ?? {}), false);
    const missingReview = reviewItems.find((item) => item.question === undefined);
    assert.ok(missingReview);
    assert.deepEqual(missingReview.title, lessonContent.title);
    assert.equal(tracker.counts().writes, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 1);
    assert.ok(
      tracker.readSqls().every((s) => !/\bSELECT\s+r\.\*\s*,\s*l\.content\b/i.test(s)),
      "review query must not transfer full l.content blob",
    );

    tracker.reset();
    const clinicRes = await app.inject({ method: "GET", url: "/v1/clinic/mistakes", headers });
    assert.equal(clinicRes.statusCode, 200);
    const clinicData = clinicRes.json().data;
    assert.ok(clinicData.totalCount >= 1);
    const clinicItem = clinicData.items.find(
      (item: { sourceItemId: string }) => item.sourceItemId === question.id,
    );
    assert.ok(clinicItem);
    assert.equal(clinicItem.learnerAnswer, wrong);
    assert.equal(clinicItem.expectedAnswer, question.answer);
    assert.equal(clinicItem.retryRoute, `clinic/${clinicItem.id}`);
    assert.equal(tracker.counts().writes, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 1);

    tracker.reset();
    const recRes = await app.inject({
      method: "GET",
      url: "/v1/recommendations/next?language=en",
      headers,
    });
    assert.equal(recRes.statusCode, 200);
    const recData = recRes.json().data;
    assert.equal(recData.language, "en");
    assert.ok(Array.isArray(recData.activeTrack.milestones));
    assert.ok(recData.activeTrack.milestones.length > 0);
    assert.ok(recData.bestNextAction);
    assert.equal(tracker.counts().writes, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 5);
    assert.ok(
      tracker.readSqls().every((s) => !/\bSELECT\s+p\.release_id\s*,\s*v\.content(?!\s*->)/i.test(s)),
      "recommender query must project lesson fields instead of full v.content blob",
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("perf-sql-p0: multi-pet hydratePetProfiles and recordPetRecoveryStudyDay batch updates into <=1 UPDATE and preserve vitals/lockout/recovery semantics", async () => {
  const secret = "perf-11b-pet-batch-secret-32-chars-ok!!";
  const db = await openDatabase({ name: `perf-11b-pet-${randomUUID().slice(0, 8)}` });
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const tracker = instrumentDb(db);
  const userId = randomUUID();
  const headers = {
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

  try {
    const adopt1 = await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Nova" },
    });
    assert.equal(adopt1.statusCode, 200);

    const adopt2 = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "ink_dragon", petName: "Draco", setActive: false },
    });
    assert.equal(adopt2.statusCode, 200);

    const adopt3 = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "celestial_owl", petName: "Athena", setActive: false },
    });
    assert.equal(adopt3.statusCode, 200);
    assert.equal(adopt3.json().data.pets.length, 3);

    await tracker.origQuery(
      `UPDATE learner_pet_collection
       SET hunger = 10, affinity = 55,
           vitals_at = now() - interval '120 hours',
           last_active_at = now() - interval '120 hours'
       WHERE user_id = $1`,
      [userId],
    );

    tracker.reset();
    const lockedRes = await app.inject({ method: "GET", url: "/v1/pet", headers });
    assert.equal(lockedRes.statusCode, 200);
    const lockedPets = lockedRes.json().data.pets as Array<{
      species: string;
      lockState: { isLocked: boolean };
    }>;
    assert.equal(lockedPets.length, 3);
    assert.ok(lockedPets.every((p) => p.lockState.isLocked));
    assert.equal(
      tracker.counts().petUpdates,
      1,
      "hydratePetProfiles must batch 3 pet lock transitions into 1 UPDATE",
    );

    tracker.reset();
    const steadyRes = await app.inject({ method: "GET", url: "/v1/pet", headers });
    assert.equal(steadyRes.statusCode, 200);
    assert.equal(
      tracker.counts().petUpdates,
      0,
      "hydratePetProfiles must run 0 UPDATEs when no pet state changes",
    );

    const dbTime = (
      await tracker.origQuery<{
        now: Date;
        today: string;
        yesterday: string;
        past_locked_at: Date;
        past_locked_until: Date;
        future_locked_until: Date;
      }>(
        `SELECT now() AS now,
                to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS today,
                to_char((now() - interval '1 day') AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS yesterday,
                now() - interval '40 days' AS past_locked_at,
                now() - interval '5 days' AS past_locked_until,
                now() + interval '5 days' AS future_locked_until`,
      )
    ).rows[0]!;
    const now = dbTime.now;
    const studyDayYmd = dbTime.today;
    const yesterdayYmd = dbTime.yesterday;
    const pastLockedAt = dbTime.past_locked_at.toISOString();
    const pastLockedUntil = dbTime.past_locked_until.toISOString();
    const futureLockedUntil = dbTime.future_locked_until.toISOString();

    await tracker.origQuery(
      `UPDATE learner_pet_collection
       SET locked_at = $2, locked_until = $3, recovery_streak_days = 29, last_recovery_day = $4,
           hunger = 25, mood_score = 30, affinity = 10
       WHERE user_id = $1 AND species = 'astra_fox'`,
      [userId, pastLockedAt, pastLockedUntil, yesterdayYmd],
    );
    await tracker.origQuery(
      `UPDATE learner_pet_collection
       SET locked_at = $2, locked_until = $3, recovery_streak_days = 5, last_recovery_day = $4
       WHERE user_id = $1 AND species = 'ink_dragon'`,
      [userId, pastLockedAt, futureLockedUntil, yesterdayYmd],
    );
    await tracker.origQuery(
      `UPDATE learner_pet_collection
       SET locked_at = NULL, locked_until = NULL, recovery_streak_days = 0, last_recovery_day = $2,
           affinity = 70
       WHERE user_id = $1 AND species = 'celestial_owl'`,
      [userId, yesterdayYmd],
    );

    tracker.reset();
    await db.transaction(async (tx) => {
      await recordPetRecoveryStudyDay(tx, userId, studyDayYmd, now);
    });
    assert.equal(
      tracker.counts().petUpdates,
      1,
      "recordPetRecoveryStudyDay must batch 3 mixed pet updates into 1 UPDATE",
    );

    const afterRows = (
      await tracker.origQuery<{
        species: string;
        locked_at: Date | null;
        recovery_streak_days: number;
        last_recovery_day: string | null;
        hunger: number;
        mood_score: number;
        affinity: number;
      }>(
        `SELECT species, locked_at, recovery_streak_days, last_recovery_day, hunger, mood_score, affinity
         FROM learner_pet_collection
         WHERE user_id = $1`,
        [userId],
      )
    ).rows;
    const bySpecies = new Map(afterRows.map((r) => [r.species, r]));

    const fox = bySpecies.get("astra_fox")!;
    assert.equal(fox.locked_at, null);
    assert.equal(fox.recovery_streak_days, 0);
    assert.equal(fox.last_recovery_day, null);
    assert.ok(fox.hunger >= 60);
    assert.ok(fox.mood_score >= 65);
    assert.ok(fox.affinity >= 50);

    const dragon = bySpecies.get("ink_dragon")!;
    assert.ok(dragon.locked_at !== null);
    assert.equal(dragon.recovery_streak_days, 6);
    assert.equal(dragon.last_recovery_day, studyDayYmd);

    const owl = bySpecies.get("celestial_owl")!;
    assert.equal(owl.locked_at, null);
    assert.equal(owl.affinity, 73);
    assert.equal(owl.last_recovery_day, studyDayYmd);
  } finally {
    await app.close();
    await db.close();
  }
});
