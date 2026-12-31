import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { hasMigration, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { withTransaction } from "../../packages/runtime/concurrency.js";
import { AppError, hashJson, type Principal } from "../../packages/runtime/security.js";
import { objectSchema, principalOf, stringSchema } from "../../packages/runtime/http.js";
import {
  executeExternalIdempotent,
  migrateIdempotencyStore,
  optionalIdempotencyKey,
} from "../../packages/runtime/idempotency.js";
import type { SrsCard, SrsCardState, SrsDeck, SrsReview } from "../../packages/contracts/srs.js";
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
import { enrollmentReleaseSelect } from "./curriculum-releases.js";
import { hasCourseAccessSchema, isZeroStartCourse } from "./course-access.js";
import { lessonWritingDrills } from "./writing-drills.js";
import { migrateStreaks, recordStreakActivity } from "./streak.js";
import { migratePet, recordPetMissionEvent } from "./pet.js";
import { recordImplicitRecommenderOutcome } from "./recommender.js";

type Stored = { card: SrsCard; last_reviewed_at: Date };

export async function registerSrsRoutes(app: FastifyInstance, db: Database, secret: string) {
  await migrateStreaks(db);
  await migratePet(db);
  await migrateMastery(db);
  await migrateIdempotencyStore(db);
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
  await db.migrate(
    "learning-srs-indexes-v6-001",
    "CREATE INDEX IF NOT EXISTS learning_srs_cards_user_due_idx ON learning_srs_cards(user_id, due_at);",
  );
  await db.migrate(
    "learning-srs-perf-001",
    `
    ALTER TABLE learning_srs_accounts ADD COLUMN IF NOT EXISTS total_reviews INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE learning_srs_cards ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'active';
    ALTER TABLE learning_srs_cards ADD COLUMN IF NOT EXISTS buried_until TIMESTAMPTZ;
    ALTER TABLE learning_srs_cards ADD COLUMN IF NOT EXISTS lapse_count INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE learning_srs_cards ADD COLUMN IF NOT EXISTS previous_card JSONB;
    ALTER TABLE learning_srs_cards ADD COLUMN IF NOT EXISTS previous_due_at TIMESTAMPTZ;
    ALTER TABLE learning_srs_cards ADD COLUMN IF NOT EXISTS previous_last_reviewed_at TIMESTAMPTZ;
    CREATE INDEX IF NOT EXISTS learning_srs_commands_created_idx ON learning_srs_commands(created_at);
    CREATE INDEX IF NOT EXISTS learning_srs_cards_active_due_idx ON learning_srs_cards(user_id, due_at) WHERE state = 'active';
    INSERT INTO learning_srs_accounts(user_id, total_reviews)
    SELECT user_id, COUNT(*)::int FROM learning_srs_review_log GROUP BY user_id
    ON CONFLICT (user_id) DO UPDATE SET total_reviews = GREATEST(learning_srs_accounts.total_reviews, EXCLUDED.total_reviews);
    `,
  );
  await db.migrate(
    "learning-srs-indexes-v7-001",
    "CREATE INDEX IF NOT EXISTS learning_srs_cards_user_course_due_idx ON learning_srs_cards(user_id, course_id, due_at) WHERE state = 'active';",
  );

  async function cards(
    client: SqlClient,
    principal: Principal,
    courseId: string | undefined,
    now: Date,
    lessonId?: string,
  ): Promise<SrsCard[]> {
    const result: SrsCard[] = [];
    const seen = new Set<string>();
    const isMinedCourse = courseId === "vault-mined" || courseId === "user-doc";
    const appendMinedCards = async () => {
      if ((courseId !== undefined && !isMinedCourse) || (!isMinedCourse && lessonId !== undefined)) {
        return;
      }
      const minedRows = (
        isMinedCourse && lessonId !== undefined
          ? await client.query<{ card: SrsCard }>(
              "SELECT card FROM learning_srs_cards WHERE user_id=$1 AND course_id=$2 AND lesson_id=$3 ORDER BY last_reviewed_at DESC LIMIT 200",
              [principal.userId, courseId, lessonId],
            )
          : isMinedCourse
            ? await client.query<{ card: SrsCard }>(
                "SELECT card FROM learning_srs_cards WHERE user_id=$1 AND course_id=$2 ORDER BY last_reviewed_at DESC LIMIT 200",
                [principal.userId, courseId],
              )
            : await client.query<{ card: SrsCard }>(
                "SELECT card FROM learning_srs_cards WHERE user_id=$1 AND course_id IN ('vault-mined','user-doc') ORDER BY last_reviewed_at DESC LIMIT 200",
                [principal.userId],
              )
      ).rows;
      for (const row of minedRows) {
        if (!row.card?.itemId || seen.has(row.card.itemId)) continue;
        seen.add(row.card.itemId);
        result.push(row.card);
      }
    };
    if (isMinedCourse) {
      await appendMinedCards();
      return result;
    }

    const hasLearning = await hasMigration(client, "learning-001");
    const enrollments = hasLearning
      ? (
          await client.query<{
            course_id: string;
            language: string;
            placement_level: number | null;
            completed_lessons: string[];
            release_id: string;
          }>(
            courseId
              ? `${enrollmentReleaseSelect} WHERE e.user_id=$1 AND e.course_id=$2`
              : `${enrollmentReleaseSelect} WHERE e.user_id=$1 ORDER BY e.created_at DESC,e.id LIMIT 20`,
            courseId ? [principal.userId, courseId] : [principal.userId],
          )
        ).rows
      : [];
    if (courseId && !enrollments.length) {
      throw new AppError(409, "ENROLLMENT_REQUIRED", "Hãy chọn khóa học trước.");
    }
    if (!enrollments.length) {
      await appendMinedCards();
      return result;
    }

    const hasAccessSchema = await hasCourseAccessSchema(client);
    const nonZeroCourseIds = enrollments
      .map((e) => e.course_id)
      .filter((id) => !isZeroStartCourse(id));
    const grantedCourses = new Set<string>();
    const checkpointCourses = new Set<string>();
    if (hasAccessSchema && nonZeroCourseIds.length > 0) {
      const grants = (
        await client.query<{ target_course_id: string; source_kind: string }>(
          "SELECT target_course_id,source_kind FROM course_access_grants WHERE user_id=$1 AND target_course_id=ANY($2::text[])",
          [principal.userId, nonZeroCourseIds],
        )
      ).rows;
      for (const g of grants) {
        grantedCourses.add(g.target_course_id);
        if (g.source_kind === "checkpoint") checkpointCourses.add(g.target_course_id);
      }
    }

    const eligible: typeof enrollments = [];
    for (const enrollment of enrollments) {
      const cid = enrollment.course_id;
      if (
        !isZeroStartCourse(cid) &&
        hasAccessSchema &&
        principal.role === "learner" &&
        !grantedCourses.has(cid)
      ) {
        if (courseId) {
          throw new AppError(
            403,
            "COURSE_ACCESS_REQUIRED",
            "Hãy kiểm tra đầu vào ở trình độ phù hợp hoặc hoàn thành kiểm tra của khóa trước để mở bài học.",
          );
        }
        continue;
      }
      if (
        !isZeroStartCourse(cid) &&
        enrollment.placement_level === null &&
        (!hasAccessSchema || !checkpointCourses.has(cid))
      ) {
        continue;
      }
      eligible.push(enrollment);
    }
    if (!eligible.length) {
      await appendMinedCards();
      return result;
    }

    const releaseIds = [...new Set(eligible.map((e) => e.release_id))];
    const courseIds = eligible.map((e) => e.course_id);
    const lessonParams: unknown[] = [releaseIds];
    if (lessonId !== undefined) lessonParams.push(lessonId);
    const [pinnedRows, attemptRows] = await Promise.all([
      client
        .query<{ release_id: string; required: boolean; content: ContentLesson }>(
          `SELECT p.release_id,p.required,v.content FROM curriculum_release_lessons p
           JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
           JOIN curriculum_releases r ON r.id=p.release_id AND r.sealed
           JOIN courses c ON c.id=r.course_id AND c.published
           JOIN languages l ON l.code=c.language AND l.state='published'
           WHERE p.release_id=ANY($1::uuid[])${lessonId !== undefined ? " AND v.content->>'id'=$2" : ""}
           ORDER BY (v.content->>'position')::int,v.content->>'id'`,
          lessonParams,
        )
        .then((r) => r.rows),
      client
        .query<{ course_id: string; lesson_id: string }>(
          "SELECT DISTINCT course_id,lesson_id FROM learning_attempts WHERE user_id=$1 AND course_id=ANY($2::text[]) AND mode IN ('practice','exam')",
          [principal.userId, courseIds],
        )
        .then((r) => r.rows),
    ]);

    const lessonsByRelease = new Map<string, Array<{ required: boolean; content: ContentLesson }>>();
    for (const row of pinnedRows) {
      let bucket = lessonsByRelease.get(row.release_id);
      if (!bucket) {
        bucket = [];
        lessonsByRelease.set(row.release_id, bucket);
      }
      bucket.push({ required: row.required, content: row.content });
    }
    const attemptsByCourse = new Map<string, Set<string>>();
    for (const row of attemptRows) {
      let set = attemptsByCourse.get(row.course_id);
      if (!set) {
        set = new Set();
        attemptsByCourse.set(row.course_id, set);
      }
      set.add(row.lesson_id);
    }

    for (const enrollment of eligible) {
      const completed = new Set(enrollment.completed_lessons ?? []);
      const attempted = attemptsByCourse.get(enrollment.course_id);
      const pinned = lessonsByRelease.get(enrollment.release_id) ?? [];
      let nextId: string | undefined;
      for (const entry of pinned) {
        if (
          entry.required &&
          entry.content.level >= (enrollment.placement_level ?? 0) &&
          !completed.has(entry.content.id)
        ) {
          nextId = entry.content.id;
          break;
        }
      }
      for (const entry of pinned) {
        const lesson = entry.content;
        if (
          !completed.has(lesson.id) &&
          lesson.id !== nextId &&
          !attempted?.has(lesson.id)
        ) {
          continue;
        }
        const characters = lessonWritingDrills(lesson).targetCharacters.map((character) => ({
          term: character.character,
          ...(character.pinyin ? { pinyin: character.pinyin } : {}),
          meaning: character.meaning,
        }));
        for (const word of [...characters, ...lesson.vocabulary]) {
          const itemId = hashJson([
            enrollment.course_id,
            lesson.id,
            lesson.version,
            word.term,
            word.pinyin ?? "",
          ]);
          if (seen.has(itemId)) continue;
          seen.add(itemId);
          result.push({
            itemId,
            courseId: enrollment.course_id,
            lessonId: lesson.id,
            lessonVersion: lesson.version,
            language: enrollment.language,
            term: word.term,
            ...(word.pinyin ? { pinyin: word.pinyin } : {}),
            meaning: word.meaning,
            intervalDays: 0,
            stability: 0,
            difficulty: 5,
            dueAt: now.toISOString(),
            reviewCount: 0,
            algorithm: "fsrs-lite-v1",
          });
        }
      }
    }
    await appendMinedCards();
    return result;
  }

  async function deck(
    principal: Principal,
    courseId?: string,
    limit?: number,
    options: { cram?: boolean; includeSuspended?: boolean } = {},
  ): Promise<SrsDeck> {
    const [nowRow, metaRows, onboarding, profileRow, undoRow] = await Promise.all([
      db.query<{ now: Date }>("SELECT now() AS now").then((r) => r.rows[0]!.now),
      db
        .query<{
          item_id: string;
          state: SrsCardState;
          buried_until: Date | null;
          due_at: Date;
          last_reviewed_at: Date;
          lapse_count: number;
        }>(
          "SELECT item_id,state,buried_until,due_at,last_reviewed_at,lapse_count FROM learning_srs_cards WHERE user_id=$1 AND ($2::text IS NULL OR course_id=$2)",
          [principal.userId, courseId ?? null],
        )
        .then((r) => r.rows),
      readOnboardingMode(db, principal.userId),
      db
        .query<{ sample_count: number }>(
          "SELECT sample_count FROM learning_fsrs_profiles WHERE user_id=$1",
          [principal.userId],
        )
        .then((r) => r.rows[0]),
      db
        .query<{ item_id: string }>(
          "SELECT item_id FROM learning_srs_cards WHERE user_id=$1 AND previous_card IS NOT NULL LIMIT 1",
          [principal.userId],
        )
        .then((r) => r.rows[0]),
    ]);
    const now = nowRow;
    const available = await cards(db, principal, courseId, now);
    const metaById = new Map(metaRows.map((row) => [row.item_id, row]));
    let latestReviewedMs = 0;
    let leechCount = 0;
    const fetchIds: string[] = [];
    for (const row of metaRows) {
      const ms = new Date(row.last_reviewed_at).getTime();
      if (ms > latestReviewedMs) latestReviewedMs = ms;
      if (row.lapse_count >= 4) leechCount++;
      const isBuried = row.state === "buried" && row.buried_until && row.buried_until > now;
      const isSuspended = row.state === "suspended";
      if (options.includeSuspended && isSuspended) {
        fetchIds.push(row.item_id);
      } else if (options.cram && !isSuspended && !isBuried) {
        fetchIds.push(row.item_id);
      } else if (!isSuspended && !isBuried && row.due_at <= now) {
        fetchIds.push(row.item_id);
      }
    }
    const storedRows = fetchIds.length
      ? (
          await db.query<{
            item_id: string;
            card: SrsCard;
            due_at: Date;
            last_reviewed_at: Date;
            lapse_count: number;
            state: SrsCardState;
            buried_until: Date | null;
          }>(
            "SELECT item_id,card,due_at,last_reviewed_at,lapse_count,state,buried_until FROM learning_srs_cards WHERE user_id=$1 AND item_id=ANY($2::text[])",
            [principal.userId, fetchIds],
          )
        ).rows
      : [];
    const stored = new Map(storedRows.map((row) => [row.item_id, row]));
    const absenceDays = latestReviewedMs > 0 ? Math.max(0, (now.getTime() - latestReviewedMs) / 86_400_000) : 0;
    const due: Array<SrsCard & { lastReviewedAt?: string }> = [];
    const fresh: Array<SrsCard & { lastReviewedAt?: string }> = [];
    for (const card of available) {
      const meta = metaById.get(card.itemId);
      if (!meta) {
        fresh.push(card);
        continue;
      }
      const row = stored.get(card.itemId);
      if (!row) continue;
      const isLeech = row.lapse_count >= 4 || (row.card.difficulty ?? 5) >= 8.5;
      due.push({
        ...row.card,
        dueAt: row.due_at.toISOString(),
        lastReviewedAt: new Date(row.last_reviewed_at).toISOString(),
        state: row.state,
        buriedUntil: row.buried_until ? row.buried_until.toISOString() : null,
        lapseCount: row.lapse_count,
        isLeech,
      });
    }
    due.sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.itemId.localeCompare(b.itemId));
    const { onboardingMode } = onboarding;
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
      canUndo: Boolean(undoRow),
      leechCount,
    };
  }

  async function review(principal: Principal, input: SrsReview): Promise<SrsCard> {
    return withTransaction(
      db,
      async (tx) => {
        await tx.query("INSERT INTO learning_srs_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING", [principal.userId]);
      await tx.query("SELECT user_id FROM learning_srs_accounts WHERE user_id=$1 FOR UPDATE", [principal.userId]);
      const fingerprint = hashJson([input.itemId, input.courseId, input.lessonId, input.rating]);
      const receipt = (await tx.query<{ payload_hash: string; result: SrsCard }>(
        "SELECT payload_hash,result FROM learning_srs_commands WHERE user_id=$1 AND request_id=$2", [principal.userId, input.requestId],
      )).rows[0];
      if (receipt) {
        if (receipt.payload_hash !== fingerprint) throw new AppError(409, "IDEMPOTENCY_CONFLICT", "Request ID already used with another review.");
        return receipt.result;
      }
      if (input.courseId !== "vault-mined" && input.courseId !== "user-doc") {
        await ownedEnrollment(tx, principal.userId, input.courseId, true);
      }
      const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
      const item = (
        await cards(tx, principal, input.courseId, now, input.lessonId)
      ).find(card => card.itemId === input.itemId && card.lessonId === input.lessonId);
      if (!item) throw new AppError(404, "SRS_ITEM_NOT_FOUND", "Review item is not available in your unlocked lessons.");
      const previous = (await tx.query<Stored & { due_at: Date; lapse_count: number }>(
        "SELECT card,last_reviewed_at,due_at,lapse_count FROM learning_srs_cards WHERE user_id=$1 AND item_id=$2 FOR UPDATE", [principal.userId, item.itemId],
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
      const nextLapseCount = (previous?.lapse_count ?? 0) + (input.rating === "again" ? 1 : 0);
      const isLeech = nextLapseCount >= 4 || scheduled.difficulty >= 8.5;
      const card: SrsCard = {
        ...item,
        intervalDays: finalIntervalDays,
        stability: scheduled.stability,
        difficulty: scheduled.difficulty,
        dueAt: finalDueAt,
        reviewCount: (old?.reviewCount ?? 0) + 1,
        algorithm: scheduled.algorithm,
        state: "active",
        buriedUntil: null,
        lapseCount: nextLapseCount,
        isLeech,
      };
      await tx.query(`INSERT INTO learning_srs_cards(user_id,item_id,course_id,lesson_id,card,due_at,last_reviewed_at,state,buried_until,lapse_count,previous_card,previous_due_at,previous_last_reviewed_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,'active',NULL,$8,$9,$10,$11)
        ON CONFLICT(user_id,item_id) DO UPDATE SET
          card=EXCLUDED.card,due_at=EXCLUDED.due_at,last_reviewed_at=EXCLUDED.last_reviewed_at,
          state='active',buried_until=NULL,lapse_count=EXCLUDED.lapse_count,
          previous_card=EXCLUDED.previous_card,previous_due_at=EXCLUDED.previous_due_at,previous_last_reviewed_at=EXCLUDED.previous_last_reviewed_at`,
      [
        principal.userId,
        item.itemId,
        item.courseId,
        item.lessonId,
        JSON.stringify(card),
        card.dueAt,
        now.toISOString(),
        nextLapseCount,
        old ? JSON.stringify(old) : null,
        previous ? previous.due_at.toISOString() : null,
        previous ? previous.last_reviewed_at.toISOString() : null,
      ]);
      await tx.query("INSERT INTO learning_srs_commands(user_id,request_id,payload_hash,result) VALUES($1,$2,$3,$4)",
        [principal.userId, input.requestId, fingerprint, JSON.stringify(card)]);
      const ratingNum: 1 | 2 | 3 | 4 =
        input.rating === "again" ? 1 : input.rating === "hard" ? 2 : input.rating === "good" ? 3 : 4;
      const stabilityBefore = old ? Math.max(0, Number(old.stability) || 0) : 0;
      const predictedR = previous ? computeRetrievability(elapsed, Math.max(0.1, stabilityBefore || 1)) : 1;
      await tx.query(
        `INSERT INTO learning_srs_review_log(id,user_id,item_id,rating,elapsed_days,stability_before,predicted_r,recalled,reviewed_at)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [randomUUID(), principal.userId, item.itemId, ratingNum, elapsed, stabilityBefore, predictedR, ratingNum >= 2, now.toISOString()],
      );
      const logCount = (await tx.query<{ total_reviews: number }>(
        "UPDATE learning_srs_accounts SET total_reviews = total_reviews + 1 WHERE user_id=$1 RETURNING total_reviews",
        [principal.userId],
      )).rows[0]!.total_reviews;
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
        const srsLang =
          item.language === "en" || item.language === "zh" || item.language === "vi"
            ? item.language
            : "en";
        await recordImplicitRecommenderOutcome(tx, {
          userId: principal.userId,
          language: srsLang,
          arm: "fsrs_due_review",
          itemId: `srs:${item.itemId}`,
          completed: true,
          accuracy: ratingNum >= 3 ? 0.92 : ratingNum === 2 ? 0.65 : 0.25,
          lapsesDelta: ratingNum === 1 ? 1 : 0,
        });
        return card;
      },
      { lockKeys: [`srs:${principal.userId}`] },
    );
  }

  async function undoLastReview(principal: Principal) {
    return db.transaction(async (tx) => {
      await tx.query("INSERT INTO learning_srs_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING", [principal.userId]);
      await tx.query("SELECT user_id FROM learning_srs_accounts WHERE user_id=$1 FOR UPDATE", [principal.userId]);
      const latest = (
        await tx.query<{
          item_id: string;
          previous_card: SrsCard | null;
          previous_due_at: Date | null;
          previous_last_reviewed_at: Date | null;
        }>(
          `SELECT item_id, previous_card, previous_due_at, previous_last_reviewed_at
           FROM learning_srs_cards
           WHERE user_id=$1 AND previous_card IS NOT NULL
           ORDER BY last_reviewed_at DESC
           LIMIT 1
           FOR UPDATE`,
          [principal.userId],
        )
      ).rows[0];
      if (!latest || !latest.previous_card || !latest.previous_due_at) {
        throw new AppError(409, "SRS_UNDO_UNAVAILABLE", "No recent SRS review can be undone.");
      }
      const restored = latest.previous_card;
      await tx.query(
        `UPDATE learning_srs_cards
         SET card=$3, due_at=$4, last_reviewed_at=COALESCE($5, last_reviewed_at),
             previous_card=NULL, previous_due_at=NULL, previous_last_reviewed_at=NULL
         WHERE user_id=$1 AND item_id=$2`,
        [
          principal.userId,
          latest.item_id,
          JSON.stringify(restored),
          latest.previous_due_at.toISOString(),
          latest.previous_last_reviewed_at ? latest.previous_last_reviewed_at.toISOString() : null,
        ],
      );
      return { undone: true, itemId: latest.item_id, card: restored };
    });
  }

  async function updateCardState(
    principal: Principal,
    itemId: string,
    nextState: SrsCardState,
  ) {
    return db.transaction(async (tx) => {
      const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
      const existing = (
        await tx.query<{ item_id: string; card: SrsCard; due_at: Date }>(
          "SELECT item_id, card, due_at FROM learning_srs_cards WHERE user_id=$1 AND item_id=$2 FOR UPDATE",
          [principal.userId, itemId],
        )
      ).rows[0];
      if (!existing) {
        const all = await cards(tx, principal, undefined, now);
        const seed = all.find((c) => c.itemId === itemId);
        if (!seed) {
          throw new AppError(404, "SRS_ITEM_NOT_FOUND", "SRS item not found.");
        }
        const buriedUntil = nextState === "buried" ? new Date(now.getTime() + 18 * 3600_000).toISOString() : null;
        await tx.query(
          `INSERT INTO learning_srs_cards(user_id,item_id,course_id,lesson_id,card,due_at,last_reviewed_at,state,buried_until)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            principal.userId,
            seed.itemId,
            seed.courseId,
            seed.lessonId,
            JSON.stringify({ ...seed, state: nextState, buriedUntil }),
            now.toISOString(),
            now.toISOString(),
            nextState,
            buriedUntil,
          ],
        );
        return { itemId, state: nextState, buriedUntil };
      }
      const buriedUntil = nextState === "buried" ? new Date(now.getTime() + 18 * 3600_000).toISOString() : null;
      await tx.query(
        "UPDATE learning_srs_cards SET state=$3, buried_until=$4 WHERE user_id=$1 AND item_id=$2",
        [principal.userId, itemId, nextState, buriedUntil],
      );
      return { itemId, state: nextState, buriedUntil };
    });
  }

  app.get<{ Querystring: { courseId?: string; limit?: number; cram?: string; includeSuspended?: string } }>("/v1/srs/deck", {
    schema: {
      querystring: objectSchema({ courseId: stringSchema(80), limit: { type: "integer", minimum: 1, maximum: 100 }, cram: { type: "string", enum: ["0", "1"] }, includeSuspended: { type: "string", enum: ["0", "1"] } }, []),
    },
  }, async request => ({
    data: await deck(principalOf(request, secret), request.query.courseId, request.query.limit, {
      cram: request.query.cram === "1",
      includeSuspended: request.query.includeSuspended === "1",
    }),
  }));
  app.post<{ Body: SrsReview }>("/v1/srs/review", {
    schema: { body: objectSchema({ itemId: { type: "string", pattern: "^[a-f0-9]{64}$" }, courseId: stringSchema(80), lessonId: stringSchema(80),
      rating: { type: "string", enum: ["again", "hard", "good", "easy"] }, requestId: { type: "string", format: "uuid" } }) },
  }, async (request, reply) => {
    const principal = principalOf(request, secret);
    const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
    if (idempotencyKey) {
      const res = await executeExternalIdempotent(
        db,
        {
          userId: principal.userId,
          scope: "POST:/v1/srs/review",
          key: idempotencyKey,
          payload: request.body,
        },
        () => review(principal, request.body),
      );
      if (res.replayed) reply.header("x-idempotent-replay", "true");
      return { data: res.body };
    }
    return { data: await review(principal, request.body) };
  });
  app.post(
    "/v1/srs/review/undo",
    {
      schema: {
        body: {
          type: ["object", "null"],
          additionalProperties: false,
          properties: {},
          required: [],
        },
      },
    },
    async (request, reply) => {
    const principal = principalOf(request, secret);
    const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
    if (idempotencyKey) {
      const res = await executeExternalIdempotent(
        db,
        {
          userId: principal.userId,
          scope: "POST:/v1/srs/review/undo",
          key: idempotencyKey,
          payload: {},
        },
        () => undoLastReview(principal),
      );
      if (res.replayed) reply.header("x-idempotent-replay", "true");
      return { data: res.body };
    }
    return { data: await undoLastReview(principal) };
  });
  app.post<{ Params: { itemId: string }; Body: { state: SrsCardState } }>("/v1/srs/cards/:itemId/state", {
    schema: {
      params: objectSchema({ itemId: { type: "string", pattern: "^[a-f0-9]{64}$" } }),
      body: objectSchema({ state: { type: "string", enum: ["active", "buried", "suspended"] } }),
    },
  }, async request => ({
    data: await updateCardState(principalOf(request, secret), request.params.itemId, request.body.state),
  }));

  app.post<{
    Body: {
      term: string;
      meaning: string;
      language: "en" | "zh" | "vi";
      pinyin?: string;
      contextSentence?: string;
      sourceId?: string;
    };
  }>("/v1/srs/cards/mine", {
    schema: {
      body: objectSchema(
        {
          term: stringSchema(160),
          meaning: stringSchema(400),
          language: { type: "string", enum: ["en", "zh", "vi"] },
          pinyin: stringSchema(160),
          contextSentence: stringSchema(500),
          sourceId: stringSchema(120),
        },
        ["term", "meaning", "language"],
      ),
    },
  }, async (request, reply) => {
    const principal = principalOf(request, secret);
    reply.header("cache-control", "private, no-store");
    const term = request.body.term.trim();
    const meaning = request.body.meaning.trim() || term;
    const lessonId = request.body.sourceId?.trim() || "vault";
    const itemId = hashJson(["vault-mined", request.body.language, term.toLowerCase(), lessonId]);
    const saved = await withTransaction(db, async (tx) => {
      const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
      await tx.query("INSERT INTO learning_srs_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING", [principal.userId]);
      const card: SrsCard = {
        itemId,
        courseId: "vault-mined",
        lessonId,
        lessonVersion: 1,
        language: request.body.language,
        term,
        ...(request.body.pinyin ? { pinyin: request.body.pinyin.trim() } : {}),
        meaning: { en: meaning, vi: meaning, zh: meaning },
        intervalDays: 0,
        stability: 0,
        difficulty: 5,
        dueAt: now.toISOString(),
        reviewCount: 0,
        algorithm: "fsrs-lite-v1",
        state: "active",
        buriedUntil: null,
        lapseCount: 0,
        isLeech: false,
      };
      await tx.query(
        `INSERT INTO learning_srs_cards(user_id,item_id,course_id,lesson_id,card,due_at,last_reviewed_at,state,buried_until,lapse_count)
         VALUES($1,$2,'vault-mined',$3,$4,$5,$6,'active',NULL,0)
         ON CONFLICT(user_id,item_id) DO UPDATE SET
           card=EXCLUDED.card,
           due_at=LEAST(learning_srs_cards.due_at, EXCLUDED.due_at),
           state='active'`,
        [principal.userId, itemId, lessonId, JSON.stringify(card), now.toISOString(), now.toISOString()],
      );
      return card;
    });
    return { data: { card: saved, created: true } };
  });
}
