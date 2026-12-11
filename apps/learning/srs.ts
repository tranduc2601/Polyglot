import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { objectSchema, principalOf, stringSchema } from "../../packages/runtime/http.js";
import type { SrsCard, SrsDeck, SrsReview } from "../../packages/contracts/srs.js";
import {
  computeRetrievability,
  scheduleFsrs5Review,
  type FsrsRating,
} from "../../packages/contracts/fsrs-engine.js";
import {
  calibrateFsrsProfile,
  governDailyDeck,
  type FsrsReviewLogEntry,
} from "../../packages/contracts/fsrs-personalizer.js";
import { migrateMastery, readOnboardingMode } from "./mastery.js";
import type { ContentLesson } from "./content.js";
import { ownedEnrollment } from "./enrollment-state.js";
import { entryAssessmentRequired, requireCourseAccess } from "./course-access.js";
import { lessonWritingDrills } from "./writing-drills.js";
import { migrateStreaks, recordStreakActivity } from "./streak.js";
import { migratePet, recordPetMissionEvent } from "./pet.js";

type Stored = { card: SrsCard; last_reviewed_at: Date };
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

export async function registerSrsRoutes(app: FastifyInstance, db: Database, secret: string) {
  await migrateStreaks(db);
  await migratePet(db);
  await migrateMastery(db);
  await db.migrate("learning-srs-001", `
    CREATE TABLE learning_srs_accounts(user_id UUID PRIMARY KEY);
    CREATE TABLE learning_srs_cards(user_id UUID NOT NULL,item_id TEXT NOT NULL,course_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,card JSONB NOT NULL,due_at TIMESTAMPTZ NOT NULL,last_reviewed_at TIMESTAMPTZ NOT NULL,
      PRIMARY KEY(user_id,item_id));
    CREATE INDEX learning_srs_owner_due ON learning_srs_cards(user_id,course_id,due_at);
    CREATE TABLE learning_srs_commands(user_id UUID NOT NULL,request_id UUID NOT NULL,payload_hash TEXT NOT NULL,
      result JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(user_id,request_id));
  `);
  await db.migrate("learning-adaptive-002", `
    CREATE TABLE IF NOT EXISTS learning_srs_review_log (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL,
      item_id TEXT NOT NULL,
      rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 4),
      elapsed_days DOUBLE PRECISION NOT NULL CHECK (elapsed_days >= 0),
      stability_before DOUBLE PRECISION NOT NULL CHECK (stability_before >= 0),
      predicted_r DOUBLE PRECISION NOT NULL CHECK (predicted_r BETWEEN 0 AND 1),
      recalled BOOLEAN NOT NULL,
      reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS learning_srs_log_user_idx ON learning_srs_review_log(user_id, reviewed_at DESC);
    CREATE TABLE IF NOT EXISTS learning_fsrs_profiles (
      user_id UUID PRIMARY KEY,
      stability_scale DOUBLE PRECISION NOT NULL DEFAULT 1.0,
      desired_retention DOUBLE PRECISION NOT NULL DEFAULT 0.90,
      sample_count INTEGER NOT NULL DEFAULT 0,
      log_loss DOUBLE PRECISION,
      calibrated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  async function cards(
    tx: SqlClient,
    principal: Principal,
    courseId: string | undefined,
    now: Date,
    lessonId?: string,
  ): Promise<SrsCard[]> {
    const courses = courseId ? [courseId] : (await tx.query<{ course_id: string }>(
      "SELECT course_id FROM enrollments WHERE user_id=$1 ORDER BY created_at DESC,id LIMIT 20", [principal.userId],
    )).rows.map(row => row.course_id);
    const result: SrsCard[] = [];
    const seen = new Set<string>();
    for (const course of courses) {
      const enrollment = await ownedEnrollment(tx, principal.userId, course);
      try { await requireCourseAccess(tx, principal, course); }
      catch (error) { if (!courseId && error instanceof AppError && error.code === "COURSE_ACCESS_REQUIRED") continue; throw error; }
      if (await entryAssessmentRequired(tx, principal.userId, course, enrollment.placement_level)) continue;
      const lessonParams: unknown[] = [
        enrollment.release_id,
        enrollment.placement_level,
        JSON.stringify(enrollment.completed_lessons),
        principal.userId,
        course,
      ];
      if (lessonId !== undefined) lessonParams.push(lessonId);
      const lessons = (await tx.query<{ content: ContentLesson }>(`
        WITH pinned AS (
          SELECT v.content,p.required FROM curriculum_release_lessons p
          JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
          JOIN curriculum_releases r ON r.id=p.release_id AND r.sealed
          JOIN courses c ON c.id=r.course_id AND c.published
          JOIN languages l ON l.code=c.language AND l.state='published'
          WHERE p.release_id=$1${lessonId !== undefined ? " AND v.content->>'id'=$6" : ""}
        ), next AS (
          SELECT content->>'id' AS id FROM pinned WHERE required
          AND (content->>'level')::int>=COALESCE($2::int,0) AND NOT $3::jsonb ? (content->>'id')
          ORDER BY (content->>'position')::int,content->>'id' LIMIT 1
        ) SELECT content FROM pinned WHERE $3::jsonb ? (content->>'id')
          OR content->>'id' IN (SELECT id FROM next)
          OR EXISTS(SELECT 1 FROM learning_attempts a WHERE a.user_id=$4 AND a.course_id=$5
            AND a.lesson_id=pinned.content->>'id' AND a.mode IN('practice','exam'))
        ORDER BY (content->>'position')::int,content->>'id'`,
      lessonParams)).rows;
      for (const { content: lesson } of lessons) {
        const characters = lessonWritingDrills(lesson).targetCharacters.map(character => ({ term: character.character,
          ...(character.pinyin ? { pinyin: character.pinyin } : {}), meaning: character.meaning }));
        for (const word of [...characters, ...lesson.vocabulary]) {
          const itemId = hash([course, lesson.id, lesson.version, word.term, word.pinyin ?? ""]);
          if (seen.has(itemId)) continue;
          seen.add(itemId);
          result.push({ itemId, courseId: course, lessonId: lesson.id, lessonVersion: lesson.version,
            language: enrollment.language, term: word.term, ...(word.pinyin ? { pinyin: word.pinyin } : {}),
            meaning: word.meaning, intervalDays: 0, stability: 0, difficulty: 5,
            dueAt: now.toISOString(), reviewCount: 0, algorithm: "fsrs-lite-v1" });
        }
      }
    }
    return result;
  }

  async function deck(principal: Principal, courseId?: string, limit?: number): Promise<SrsDeck> {
    return db.transaction(async tx => {
      const now = (await tx.query<{ now: Date }>("SELECT now() AS now")).rows[0]!.now;
      const available = await cards(tx, principal, courseId, now);
      const storedRows = (await tx.query<{ item_id: string; card: SrsCard; due_at: Date; last_reviewed_at: Date }>(
        "SELECT item_id,card,due_at,last_reviewed_at FROM learning_srs_cards WHERE user_id=$1 AND ($2::text IS NULL OR course_id=$2)",
        [principal.userId, courseId ?? null],
      )).rows;
      const stored = new Map(storedRows.map(row => [row.item_id, row]));
      let latestReviewedMs = 0;
      for (const row of storedRows) {
        const ms = new Date(row.last_reviewed_at).getTime();
        if (ms > latestReviewedMs) latestReviewedMs = ms;
      }
      const absenceDays = latestReviewedMs > 0 ? Math.max(0, (now.getTime() - latestReviewedMs) / 86_400_000) : 0;
      const due: Array<SrsCard & { lastReviewedAt?: string }> = [];
      const fresh: Array<SrsCard & { lastReviewedAt?: string }> = [];
      for (const card of available) {
        const row = stored.get(card.itemId);
        if (!row) fresh.push(card);
        else if (row.due_at <= now) {
          due.push({
            ...row.card,
            dueAt: row.due_at.toISOString(),
            lastReviewedAt: new Date(row.last_reviewed_at).toISOString(),
          });
        }
      }
      due.sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.itemId.localeCompare(b.itemId));
      const { onboardingMode } = await readOnboardingMode(tx, principal.userId);
      const profileRow = (
        await tx.query<{ sample_count: number }>(
          "SELECT sample_count FROM learning_fsrs_profiles WHERE user_id=$1",
          [principal.userId],
        )
      ).rows[0];
      const governed = governDailyDeck(due, fresh, {
        onboardingMode,
        explicitLimit: limit,
        absenceDays,
        now,
      });
      const items: SrsCard[] = governed.activeItems.map(({ lastReviewedAt: _lr, ...rest }) => rest);
      return {
        serverTime: now.toISOString(),
        dueCount: due.length,
        newCount: fresh.length,
        totalCount: due.length + fresh.length,
        items,
        recoveryMode: governed.recoveryMode,
        deferredCount: governed.deferredCount,
        dailyCap: governed.dailyCap,
        profileCalibrated: Boolean(profileRow && Number(profileRow.sample_count) >= 50),
      };
    });
  }

  async function review(principal: Principal, input: SrsReview): Promise<SrsCard> {
    return db.transaction(async tx => {
      await tx.query("INSERT INTO learning_srs_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING", [principal.userId]);
      await tx.query("SELECT user_id FROM learning_srs_accounts WHERE user_id=$1 FOR UPDATE", [principal.userId]);
      const fingerprint = hash([input.itemId, input.courseId, input.lessonId, input.rating]);
      const receipt = (await tx.query<{ payload_hash: string; result: SrsCard }>(
        "SELECT payload_hash,result FROM learning_srs_commands WHERE user_id=$1 AND request_id=$2", [principal.userId, input.requestId],
      )).rows[0];
      if (receipt) {
        if (receipt.payload_hash !== fingerprint) throw new AppError(409, "IDEMPOTENCY_CONFLICT", "Request ID already used with another review.");
        return receipt.result;
      }
      await ownedEnrollment(tx, principal.userId, input.courseId, true);
      const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
      const item = (
        await cards(tx, principal, input.courseId, now, input.lessonId)
      ).find(card => card.itemId === input.itemId && card.lessonId === input.lessonId);
      if (!item) throw new AppError(404, "SRS_ITEM_NOT_FOUND", "Review item is not available in your unlocked lessons.");
      const previous = (await tx.query<Stored & { due_at: Date }>(
        "SELECT card,last_reviewed_at,due_at FROM learning_srs_cards WHERE user_id=$1 AND item_id=$2 FOR UPDATE", [principal.userId, item.itemId],
      )).rows[0];
      if (previous && previous.due_at > now) throw new AppError(409, "SRS_NOT_DUE", "This card is scheduled for a later review.");
      const old = previous?.card;
      const elapsed = previous ? Math.max(0, (now.getTime() - previous.last_reviewed_at.getTime()) / 86400000) : 0;
      const profile = (await tx.query<{ stability_scale: number; desired_retention: number; sample_count: number }>(
        "SELECT stability_scale, desired_retention, sample_count FROM learning_fsrs_profiles WHERE user_id=$1",
        [principal.userId],
      )).rows[0];
      const usePersonal = Boolean(profile && Number(profile.sample_count) >= 50);
      const scheduled = scheduleFsrs5Review(
        old,
        input.rating as FsrsRating,
        elapsed,
        now,
        usePersonal ? { desiredRetention: Number(profile!.desired_retention) } : undefined,
      );
      let finalIntervalDays = scheduled.intervalDays;
      let finalDueAt = scheduled.dueAt;
      if (usePersonal && scheduled.intervalDays >= 1) {
        finalIntervalDays = Math.max(1, Math.round(scheduled.intervalDays * Number(profile!.stability_scale)));
        if (finalIntervalDays !== scheduled.intervalDays) {
          finalDueAt = new Date(now.getTime() + finalIntervalDays * 86_400_000).toISOString();
        }
      }
      const card: SrsCard = {
        ...item,
        intervalDays: finalIntervalDays,
        stability: scheduled.stability,
        difficulty: scheduled.difficulty,
        dueAt: finalDueAt,
        reviewCount: (old?.reviewCount ?? 0) + 1,
        algorithm: scheduled.algorithm,
      };
      await tx.query(`INSERT INTO learning_srs_cards(user_id,item_id,course_id,lesson_id,card,due_at,last_reviewed_at)
        VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(user_id,item_id) DO UPDATE SET card=EXCLUDED.card,due_at=EXCLUDED.due_at,last_reviewed_at=EXCLUDED.last_reviewed_at`,
      [principal.userId, item.itemId, item.courseId, item.lessonId, JSON.stringify(card), card.dueAt, now.toISOString()]);
      await tx.query("INSERT INTO learning_srs_commands(user_id,request_id,payload_hash,result) VALUES($1,$2,$3,$4)",
        [principal.userId, input.requestId, fingerprint, JSON.stringify(card)]);
      const ratingNum: 1 | 2 | 3 = input.rating === "again" ? 1 : input.rating === "hard" ? 2 : 3;
      const stabilityBefore = old ? Math.max(0, Number(old.stability) || 0) : 0;
      const predictedR = previous ? computeRetrievability(elapsed, Math.max(0.1, stabilityBefore || 1)) : 1;
      await tx.query(
        `INSERT INTO learning_srs_review_log(id,user_id,item_id,rating,elapsed_days,stability_before,predicted_r,recalled,reviewed_at)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [randomUUID(), principal.userId, item.itemId, ratingNum, elapsed, stabilityBefore, predictedR, ratingNum >= 2, now.toISOString()],
      );
      const logCount = (await tx.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM learning_srs_review_log WHERE user_id=$1",
        [principal.userId],
      )).rows[0]!.cnt;
      if (logCount >= 50 && logCount % 10 === 0) {
        const logRows = (await tx.query<{ rating: number; elapsed_days: number; stability_before: number; recalled: boolean }>(
          `SELECT rating, elapsed_days, stability_before, recalled
           FROM learning_srs_review_log WHERE user_id=$1 ORDER BY reviewed_at DESC LIMIT 500`,
          [principal.userId],
        )).rows;
        const parsedLogs: FsrsReviewLogEntry[] = logRows.map(r => ({
          rating: (Math.min(4, Math.max(1, Number(r.rating))) as 1 | 2 | 3 | 4),
          elapsedDays: Number(r.elapsed_days),
          stabilityBefore: Number(r.stability_before),
          recalled: Boolean(r.recalled),
        }));
        const calibrated = calibrateFsrsProfile(parsedLogs);
        await tx.query(
          `INSERT INTO learning_fsrs_profiles(user_id,stability_scale,desired_retention,sample_count,log_loss,calibrated_at)
           VALUES($1,$2,$3,$4,$5,$6)
           ON CONFLICT(user_id) DO UPDATE SET
             stability_scale=EXCLUDED.stability_scale,
             desired_retention=EXCLUDED.desired_retention,
             sample_count=EXCLUDED.sample_count,
             log_loss=EXCLUDED.log_loss,
             calibrated_at=EXCLUDED.calibrated_at`,
          [principal.userId, calibrated.stabilityScale, calibrated.desiredRetention, calibrated.sampleCount, calibrated.logLoss, now.toISOString()],
        );
      }
      if (previous) await recordStreakActivity(tx, principal, "srs", input.requestId);
      await recordPetMissionEvent(tx, principal, "srs_review", input.requestId);
      return card;
    });
  }

  app.get<{ Querystring: { courseId?: string; limit?: number } }>("/v1/srs/deck", {
    schema: { querystring: objectSchema({ courseId: stringSchema(80), limit: { type: "integer", minimum: 1, maximum: 100 } }, []) },
  }, async request => ({ data: await deck(principalOf(request, secret), request.query.courseId, request.query.limit) }));
  app.post<{ Body: SrsReview }>("/v1/srs/review", {
    schema: { body: objectSchema({ itemId: { type: "string", pattern: "^[a-f0-9]{64}$" }, courseId: stringSchema(80), lessonId: stringSchema(80),
      rating: { type: "string", enum: ["again", "hard", "good"] }, requestId: { type: "string", format: "uuid" } }) },
  }, async request => ({ data: await review(principalOf(request, secret), request.body) }));
}
