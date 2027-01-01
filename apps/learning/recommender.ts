import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { hasMigration, readClientOf, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { objectSchema, principalOf, stringSchema } from "../../packages/runtime/http.js";
import type { Principal } from "../../packages/runtime/security.js";
import {
  RECOMMENDATION_ARMS,
  contextToVector,
  normalizePolicyState,
  rankRecommendations,
  summarizePolicy,
  updatePolicyFromOutcome,
  type LearnerContextFeatures,
  type OnboardingEntryPath,
  type OnboardingGoal,
  type OnboardingProfile,
  type PolicySummary,
  type RankedRecommendation,
  type RecommendationArm,
  type RecommendationCandidate,
  type RecommenderLanguage,
  type RecommenderPolicyState,
} from "../../packages/contracts/self-evolving-recommender.js";
import type { ContentLesson } from "./content.js";
import {
  ZERO_START_MASTERY_NODES,
  type OnboardingMode,
} from "../../packages/contracts/mastery-graph.js";
import { getMasterySnapshot, migrateMastery, readOnboardingMode } from "./mastery.js";
import { readStreakClock, streakClock } from "./streak.js";
import { createVaultStore } from "./vault.js";

async function migrateRecommender(db: Database): Promise<void> {
  await migrateMastery(db);
  await db.migrate(
    "learning-recommender-v1",
    `
    CREATE TABLE IF NOT EXISTS learning_onboarding_profiles (
      user_id UUID PRIMARY KEY,
      target_language TEXT NOT NULL DEFAULT 'en' CHECK (target_language IN ('en', 'zh', 'vi')),
      goal TEXT NOT NULL DEFAULT 'daily' CHECK (goal IN ('daily', 'communication', 'academic', 'exam', 'workplace')),
      daily_minutes INTEGER NOT NULL DEFAULT 10 CHECK (daily_minutes BETWEEN 5 AND 120),
      entry_path TEXT NOT NULL DEFAULT 'zero_start' CHECK (entry_path IN ('zero_start', 'placement')),
      completed_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS learning_recommender_policy (
      user_id UUID NOT NULL,
      language TEXT NOT NULL CHECK (language IN ('en', 'zh', 'vi')),
      policy_json JSONB NOT NULL,
      total_outcomes INTEGER NOT NULL DEFAULT 0 CHECK (total_outcomes >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, language)
    );
    CREATE TABLE IF NOT EXISTS learning_recommender_cohort (
      language TEXT NOT NULL CHECK (language IN ('en', 'zh', 'vi')),
      arm TEXT NOT NULL CHECK (arm IN ('fsrs_due_review', 'next_curriculum_lesson', 'mistake_clinic_rescue', 'root_bridge_repair', 'vault_graded_reading')),
      alpha DOUBLE PRECISION NOT NULL DEFAULT 2.0,
      beta DOUBLE PRECISION NOT NULL DEFAULT 1.5,
      samples INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (language, arm)
    );
    CREATE TABLE IF NOT EXISTS learning_recommender_events (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL,
      language TEXT NOT NULL CHECK (language IN ('en', 'zh', 'vi')),
      arm TEXT NOT NULL,
      item_id TEXT NOT NULL,
      context_json JSONB NOT NULL,
      reward DOUBLE PRECISION,
      outcome_kind TEXT NOT NULL DEFAULT 'impression',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      resolved_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS learning_recommender_events_user_idx
      ON learning_recommender_events(user_id, language, created_at DESC);
    `,
  );
}

const ZERO_START_COURSE_BY_LANG: Record<RecommenderLanguage, string> = {
  en: "en-a0-survival",
  zh: "zh-hsk0-survival",
  vi: "vi-a0-survival",
};

function defaultContextFeatures(input: {
  isBeginner: boolean;
  dueCount: number;
  mistakeCount: number;
  dailyMinutes: number;
  absenceDays: number;
}): LearnerContextFeatures {
  return {
    isBeginner: input.isBeginner ? 1 : 0,
    dueLoadRatio: Math.min(1, input.dueCount / 20),
    errorPressure: Math.min(1, input.mistakeCount / 10),
    timeBudgetRatio: Math.min(1, Math.max(5, input.dailyMinutes) / 30),
    recencyGapRatio: Math.min(1, Math.max(0, input.absenceDays) / 7),
  };
}

export async function recordImplicitRecommenderOutcome(
  tx: SqlClient,
  input: {
    userId: string;
    language: RecommenderLanguage;
    arm: RecommendationArm;
    itemId?: string;
    completed: boolean;
    skipped?: boolean;
    accuracy?: number;
    responseTimeMs?: number;
    lapsesDelta?: number;
    context?: Partial<LearnerContextFeatures>;
  },
): Promise<PolicySummary | null> {
  if (!(await hasMigration(tx, "learning-recommender-v1"))) return null;
  const existing = (
    await tx.query<{ policy_json: unknown }>(
      "SELECT policy_json FROM learning_recommender_policy WHERE user_id=$1 AND language=$2 FOR UPDATE",
      [input.userId, input.language],
    )
  ).rows[0];
  const prevPolicy = normalizePolicyState(existing?.policy_json);
  const ctx: LearnerContextFeatures = {
    isBeginner: input.context?.isBeginner ?? 0,
    dueLoadRatio: input.context?.dueLoadRatio ?? 0.3,
    errorPressure: input.context?.errorPressure ?? 0.2,
    timeBudgetRatio: input.context?.timeBudgetRatio ?? 0.35,
    recencyGapRatio: input.context?.recencyGapRatio ?? 0,
  };
  const nowIso = (
    await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")
  ).rows[0]!.now.toISOString();

  const nextPolicy = updatePolicyFromOutcome(
    prevPolicy,
    {
      arm: input.arm,
      itemId: input.itemId,
      completed: input.completed,
      skipped: input.skipped,
      accuracy: input.accuracy,
      responseTimeMs: input.responseTimeMs,
      lapsesDelta: input.lapsesDelta,
      context: ctx,
    },
    nowIso,
  );

  await tx.query(
    `INSERT INTO learning_recommender_policy(user_id, language, policy_json, total_outcomes, updated_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, language) DO UPDATE SET
       policy_json = EXCLUDED.policy_json,
       total_outcomes = EXCLUDED.total_outcomes,
       updated_at = EXCLUDED.updated_at`,
    [
      input.userId,
      input.language,
      JSON.stringify(nextPolicy),
      nextPolicy.totalOutcomes,
      nowIso,
    ],
  );

  const armPost = nextPolicy.arms[input.arm];
  await tx.query(
    `INSERT INTO learning_recommender_cohort(language, arm, alpha, beta, samples, updated_at)
     VALUES ($1, $2, $3, $4, 1, $5)
     ON CONFLICT (language, arm) DO UPDATE SET
       alpha = learning_recommender_cohort.alpha * 0.98 + ($3 - 1.5) * 0.05,
       beta = learning_recommender_cohort.beta * 0.98 + ($4 - 1.5) * 0.05,
       samples = learning_recommender_cohort.samples + 1,
       updated_at = EXCLUDED.updated_at`,
    [input.language, input.arm, armPost.alpha, armPost.beta, nowIso],
  );

  const reward = nextPolicy.arms[input.arm].alpha > 0 ? (input.skipped ? 0.05 : input.accuracy ?? 0.75) : 0.5;
  await tx.query(
    `INSERT INTO learning_recommender_events(id, user_id, language, arm, item_id, context_json, reward, outcome_kind, created_at, resolved_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)`,
    [
      randomUUID(),
      input.userId,
      input.language,
      input.arm,
      input.itemId ?? `${input.arm}:implicit`,
      JSON.stringify(contextToVector(ctx)),
      reward,
      input.skipped ? "skipped" : input.completed ? "completed" : "attempted",
      nowIso,
    ],
  );

  return summarizePolicy(nextPolicy);
}

function estimateCefrStage(language: RecommenderLanguage, level: number, completedCount: number): string {
  if (language === "zh") {
    if (level <= 0 || completedCount === 0) return "HSK 0 · Starter";
    return `HSK ${Math.min(9, Math.max(1, level))}`;
  }
  const cefr = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
  const idx = Math.min(cefr.length - 1, Math.max(0, level <= 1 && completedCount === 0 ? 0 : level));
  return `CEFR ${cefr[idx]}`;
}

export async function registerRecommenderRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
  options: {
    enrollZeroStart?: (principal: Principal, courseId: string, goal: OnboardingGoal) => Promise<void>;
    vaultRoot?: string;
  } = {},
): Promise<void> {
  await migrateRecommender(db);
  const readClient = readClientOf(db);
  const vaultStore = createVaultStore(
    options.vaultRoot ? { root: options.vaultRoot } : undefined,
  );

  app.get("/v1/onboarding/profile", async (request, reply) => {
    const principal = principalOf(request, secret);
    reply.header("cache-control", "private, no-store");
    const [row, pref, enrollmentCountRow] = await Promise.all([
      readClient
        .query<{
          target_language: RecommenderLanguage;
          goal: OnboardingGoal;
          daily_minutes: number;
          entry_path: OnboardingEntryPath;
          completed_at: Date | null;
        }>(
          `SELECT target_language, goal, daily_minutes, entry_path, completed_at
           FROM learning_onboarding_profiles WHERE user_id=$1`,
          [principal.userId],
        )
        .then((r) => r.rows[0]),
      readOnboardingMode(readClient, principal.userId),
      readClient
        .query<{ cnt: number }>(
          "SELECT COUNT(*)::int AS cnt FROM enrollments WHERE user_id=$1",
          [principal.userId],
        )
        .then((r) => r.rows[0]?.cnt ?? 0),
    ]);
    const profile: OnboardingProfile = {
      targetLanguage: row?.target_language ?? "en",
      goal: row?.goal ?? "daily",
      dailyMinutes: row?.daily_minutes ?? 10,
      entryPath: row?.entry_path ?? (pref.onboardingMode === "standard" ? "placement" : "zero_start"),
      completedAt: row?.completed_at ? new Date(row.completed_at).toISOString() : null,
    };
    return {
      data: {
        profile,
        needsOnboarding: !row?.completed_at && enrollmentCountRow === 0,
        enrollmentCount: enrollmentCountRow,
      },
    };
  });

  app.put<{
    Body: {
      targetLanguage: RecommenderLanguage;
      goal: OnboardingGoal;
      dailyMinutes: number;
      entryPath: OnboardingEntryPath;
    };
  }>(
    "/v1/onboarding/profile",
    {
      schema: {
        body: objectSchema({
          targetLanguage: { type: "string", enum: ["en", "zh", "vi"] },
          goal: {
            type: "string",
            enum: ["daily", "communication", "academic", "exam", "workplace"],
          },
          dailyMinutes: { type: "integer", minimum: 5, maximum: 120 },
          entryPath: { type: "string", enum: ["zero_start", "placement"] },
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const { targetLanguage, goal, dailyMinutes, entryPath } = request.body;
      const onboardingMode = entryPath === "zero_start" ? "zero_start" : "standard";

      const profile = await db.transaction(async (tx) => {
        const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
        const nowIso = now.toISOString();
        await tx.query(
          `INSERT INTO learning_onboarding_profiles(user_id, target_language, goal, daily_minutes, entry_path, completed_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $6)
           ON CONFLICT (user_id) DO UPDATE SET
             target_language = EXCLUDED.target_language,
             goal = EXCLUDED.goal,
             daily_minutes = EXCLUDED.daily_minutes,
             entry_path = EXCLUDED.entry_path,
             completed_at = COALESCE(learning_onboarding_profiles.completed_at, EXCLUDED.completed_at),
             updated_at = EXCLUDED.updated_at`,
          [principal.userId, targetLanguage, goal, dailyMinutes, entryPath, nowIso],
        );
        await tx.query(
          `INSERT INTO learning_adaptive_preferences(user_id, onboarding_mode, updated_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id) DO UPDATE SET
             onboarding_mode = EXCLUDED.onboarding_mode,
             updated_at = EXCLUDED.updated_at`,
          [principal.userId, onboardingMode, nowIso],
        );
        return {
          targetLanguage,
          goal,
          dailyMinutes,
          entryPath,
          completedAt: nowIso,
        } satisfies OnboardingProfile;
      });

      let autoEnrolledCourseId: string | null = null;
      if (entryPath === "zero_start" && options.enrollZeroStart) {
        const starterCourseId = ZERO_START_COURSE_BY_LANG[targetLanguage];
        try {
          await options.enrollZeroStart(principal, starterCourseId, goal);
          autoEnrolledCourseId = starterCourseId;
        } catch (err) {
          const code = (err as { code?: string })?.code ?? null;
          if (code !== "23505" && code !== "COURSE_NOT_FOUND" && code !== "ALREADY_ENROLLED") {
            console.warn(
              JSON.stringify({
                level: "warn",
                event: "recommender_zero_start_enroll_skipped",
                code,
                errorName: err instanceof Error ? err.name : "UnknownError",
              }),
            );
          }
        }
      }

      return {
        data: {
          profile,
          onboardingMode,
          autoEnrolledCourseId,
        },
      };
    },
  );

  app.get<{ Querystring: { language?: RecommenderLanguage } }>(
    "/v1/recommendations/next",
    {
      schema: {
        querystring: objectSchema(
          { language: { type: "string", enum: ["en", "zh", "vi"] } },
          [],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const [clock, onboardingRow, adaptivePref, enrollments] = await Promise.all([
        readStreakClock(readClient, principal),
        readClient
          .query<{
            target_language: RecommenderLanguage;
            goal: OnboardingGoal;
            daily_minutes: number;
            entry_path: OnboardingEntryPath;
            completed_at: Date | null;
          }>(
            `SELECT target_language, goal, daily_minutes, entry_path, completed_at
             FROM learning_onboarding_profiles WHERE user_id=$1`,
            [principal.userId],
          )
          .then((r) => r.rows[0]),
        readOnboardingMode(readClient, principal.userId),
        readClient
          .query<{
            course_id: string;
            language: RecommenderLanguage;
            release_id: string;
            placement_level: number | null;
            completed_lessons: string[];
          }>(
            `SELECT course_id, language, release_id, placement_level, completed_lessons
             FROM enrollments WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20`,
            [principal.userId],
          )
          .then((r) => r.rows),
      ]);

      const language: RecommenderLanguage =
        request.query.language ??
        onboardingRow?.target_language ??
        enrollments[0]?.language ??
        "en";
      const langEnrollments = enrollments.filter((e) => e.language === language);
      const activeEnrollment = langEnrollments[0];
      const langCourseIds = langEnrollments.map((e) => e.course_id);

      const hasSrs = await hasMigration(db, "learning-srs-001");
      const hasClinic = await hasMigration(db, "learning-clinic-001");
      const [dueRows, latestReviewRow, policyRow, cohortRows, mastery, skillRows] =
        await Promise.all([
          hasSrs && langCourseIds.length
            ? readClient
                .query<{
                  item_id: string;
                  course_id: string;
                  lesson_id: string;
                  term: string | null;
                }>(
                  `SELECT item_id, course_id, lesson_id, card->>'term' AS term
                   FROM learning_srs_cards
                   WHERE user_id=$1 AND course_id = ANY($2::text[]) AND due_at <= $3 AND state='active'
                   ORDER BY due_at ASC LIMIT 20`,
                  [principal.userId, langCourseIds, clock.now],
                )
                .then((r) => r.rows)
            : Promise.resolve([]),
          hasSrs && langCourseIds.length
            ? readClient
                .query<{ latest_at: Date | null }>(
                  `SELECT MAX(last_reviewed_at) AS latest_at FROM learning_srs_cards WHERE user_id=$1 AND course_id = ANY($2::text[])`,
                  [principal.userId, langCourseIds],
                )
                .then((r) => r.rows[0])
            : Promise.resolve(undefined),
          readClient
            .query<{ policy_json: unknown }>(
              "SELECT policy_json FROM learning_recommender_policy WHERE user_id=$1 AND language=$2",
              [principal.userId, language],
            )
            .then((r) => r.rows[0]),
          readClient
            .query<{ arm: RecommendationArm; alpha: number; beta: number }>(
              "SELECT arm, alpha, beta FROM learning_recommender_cohort WHERE language=$1",
              [language],
            )
            .then((r) => r.rows),
          getMasterySnapshot(readClient, principal.userId, language),
          readClient
            .query<{ channel: string; avg_acc: number; cnt: number }>(
              `WITH recent_signals AS (
                 SELECT channel, accuracy
                 FROM learning_skill_signals
                 WHERE user_id=$1 AND language=$2
                 ORDER BY created_at DESC
                 LIMIT 500
               )
               SELECT channel, AVG(accuracy)::float8 AS avg_acc, COUNT(*)::int AS cnt
               FROM recent_signals
               GROUP BY channel`,
              [principal.userId, language],
            )
            .then((r) => r.rows),
        ]);

      const unresolvedMistakeCount = hasClinic
        ? await readClient
            .query<{ cnt: number }>(
              `WITH recent_results AS (
                 SELECT r.attempt_id, r.user_id, r.result
                 FROM learning_results r
                 WHERE r.user_id=$1
                 ORDER BY r.created_at DESC, r.attempt_id DESC
                 LIMIT 200
               )
               SELECT COUNT(*)::int AS cnt
               FROM recent_results r
               JOIN learning_attempts a ON a.id = r.attempt_id AND a.user_id = r.user_id
               WHERE a.user_id=$1 AND a.language=$2 AND (r.result->>'score')::int < 80`,
              [principal.userId, language],
            )
            .then((r) => r.rows[0]?.cnt ?? 0)
        : 0;

      const releaseIds = [...new Set(langEnrollments.map((e) => e.release_id))];
      const releaseLessons = releaseIds.length
        ? (
            await readClient.query<{
              release_id: string;
              lesson_id: string;
              course_id: string;
              title: ContentLesson["title"];
              level: number;
              minutes: number;
            }>(
              `SELECT p.release_id,
                      v.content->>'id' AS lesson_id,
                      v.content->>'courseId' AS course_id,
                      v.content->'title' AS title,
                      COALESCE((v.content->>'level')::integer, 1) AS level,
                      COALESCE((v.content->>'minutes')::integer, 5) AS minutes
               FROM curriculum_release_lessons p
               JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
               WHERE p.release_id = ANY($1::uuid[])
               ORDER BY (v.content->>'position')::integer, v.content->>'id'`,
              [releaseIds],
            )
          ).rows
        : [];

      const completedSet = new Set(
        langEnrollments.flatMap((e) => e.completed_lessons ?? []),
      );
      const totalLessonsInTrack = releaseLessons.length;
      const completedInTrack = releaseLessons.filter((r) =>
        completedSet.has(r.lesson_id),
      ).length;
      const nextLesson = releaseLessons.find((r) => !completedSet.has(r.lesson_id));

      const milestones = releaseLessons.slice(0, 8).map((r) => ({
        id: r.lesson_id,
        title: r.title,
        level: r.level,
        minutes: r.minutes ?? 5,
        completed: completedSet.has(r.lesson_id),
        current: nextLesson?.lesson_id === r.lesson_id,
      }));

      const learnerLevel = Math.max(
        1,
        activeEnrollment?.placement_level ?? (completedInTrack >= 5 ? 2 : 1),
      );
      const zeroStartLocked =
        adaptivePref.onboardingMode === "zero_start" && completedInTrack < 5;

      const candidates: RecommendationCandidate[] = [];
      if (dueRows.length > 0) {
        candidates.push({
          id: `srs:${dueRows[0]!.item_id}`,
          arm: "fsrs_due_review",
          title: {
            vi: `Ôn ${dueRows.length} thẻ FSRS đến hạn`,
            en: `Review ${dueRows.length} due FSRS cards`,
            zh: `复习 ${dueRows.length} 张到期记忆卡`,
          },
          route: "study-plan",
          estimatedMinutes: Math.max(3, Math.min(10, Math.ceil(dueRows.length * 0.6))),
          minLevel: 1,
          prerequisitesSatisfied: true,
          urgencyScore: Math.min(0.95, 0.65 + dueRows.length * 0.025),
          courseId: dueRows[0]!.course_id,
          lessonId: dueRows[0]!.lesson_id,
        });
      }

      if (nextLesson) {
        candidates.push({
          id: `lesson:${nextLesson.lesson_id}`,
          arm: "next_curriculum_lesson",
          title: {
            vi: nextLesson.title.vi || nextLesson.title.en || nextLesson.lesson_id,
            en: nextLesson.title.en || nextLesson.title.vi || nextLesson.lesson_id,
            zh: nextLesson.title.zh || nextLesson.title.en || nextLesson.lesson_id,
          },
          route: `lesson/${nextLesson.lesson_id}`,
          estimatedMinutes: Math.max(3, nextLesson.minutes ?? 5),
          minLevel: nextLesson.level ?? 1,
          prerequisitesSatisfied: true,
          urgencyScore: 0.82,
          courseId: nextLesson.course_id,
          lessonId: nextLesson.lesson_id,
        });
      } else {
        const starterId = ZERO_START_COURSE_BY_LANG[language];
        candidates.push({
          id: `course:${starterId}`,
          arm: "next_curriculum_lesson",
          title: {
            vi: "Bắt đầu lộ trình nền tảng từ số 0",
            en: "Start Zero-to-One Survival Track",
            zh: "开启零基础入门课程",
          },
          route: "courses",
          estimatedMinutes: 5,
          minLevel: 1,
          prerequisitesSatisfied: true,
          urgencyScore: 0.85,
          courseId: starterId,
        });
      }

      if (mastery.activeBridges.length > 0) {
        const topBridge = mastery.activeBridges[0]!;
        const prereqNode = ZERO_START_MASTERY_NODES.find(
          (node) => node.id === topBridge.prerequisiteConceptId,
        );
        candidates.push({
          id: `bridge:${topBridge.prerequisiteConceptId}`,
          arm: "root_bridge_repair",
          title: prereqNode?.title ?? {
            vi: `Củng cố nền tảng: ${topBridge.prerequisiteConceptId}`,
            en: `Repair prerequisite: ${topBridge.prerequisiteConceptId}`,
            zh: `巩固前置概念：${topBridge.prerequisiteConceptId}`,
          },
          route: `lesson/${topBridge.bridgeLessonId}`,
          estimatedMinutes: topBridge.estimatedMinutes,
          minLevel: 1,
          prerequisitesSatisfied: true,
          urgencyScore: 0.88,
          conceptId: topBridge.prerequisiteConceptId,
          lessonId: topBridge.bridgeLessonId,
        });
      }

      if (unresolvedMistakeCount > 0) {
        candidates.push({
          id: `clinic:${language}`,
          arm: "mistake_clinic_rescue",
          title: {
            vi: `Khắc phục ${unresolvedMistakeCount} lỗi cần ôn`,
            en: `Fix ${unresolvedMistakeCount} recorded mistake clusters`,
            zh: `修复 ${unresolvedMistakeCount} 项薄弱错题`,
          },
          route: "clinic",
          estimatedMinutes: 4,
          minLevel: 1,
          prerequisitesSatisfied: true,
          urgencyScore: Math.min(0.9, 0.58 + unresolvedMistakeCount * 0.05),
        });
      }

      try {
        const vaultDocs = await vaultStore.search({
          language: [language, "trilingual"],
          level: zeroStartLocked
            ? language === "zh"
              ? ["HSK1-3"]
              : ["A1-A2"]
            : undefined,
          pageSize: 3,
        });
        const topDoc = vaultDocs.items[0];
        if (topDoc) {
          candidates.push({
            id: `vault:${topDoc.id}`,
            arm: "vault_graded_reading",
            title: {
              vi: topDoc.title,
              en: topDoc.title,
              zh: topDoc.title,
            },
            route: `library/${topDoc.id}`,
            estimatedMinutes: Math.max(3, topDoc.readingMinutes ?? 5),
            minLevel: 1,
            prerequisitesSatisfied: true,
            urgencyScore: 0.62,
            resourceId: topDoc.id,
          });
        }
      } catch (err) {
        const code = (err as { code?: string })?.code ?? null;
        if (code !== "ENOENT" && code !== "VAULT_UNAVAILABLE" && code !== "42P01") {
          console.warn(
            JSON.stringify({
              level: "warn",
              event: "recommender_vault_candidate_skipped",
              code,
              errorName: err instanceof Error ? err.name : "UnknownError",
            }),
          );
        }
      }

      const policy = normalizePolicyState(policyRow?.policy_json);
      const cohortPriors: Partial<Record<RecommendationArm, { alpha: number; beta: number }>> = {};
      for (const c of cohortRows) {
        if (RECOMMENDATION_ARMS.includes(c.arm)) {
          cohortPriors[c.arm] = { alpha: Number(c.alpha), beta: Number(c.beta) };
        }
      }
      const absenceDays = latestReviewRow?.latest_at
        ? Math.max(0, (clock.now.getTime() - new Date(latestReviewRow.latest_at).getTime()) / 86_400_000)
        : 0;
      const context = defaultContextFeatures({
        isBeginner: zeroStartLocked || learnerLevel <= 1,
        dueCount: dueRows.length,
        mistakeCount: unresolvedMistakeCount,
        dailyMinutes: onboardingRow?.daily_minutes ?? 10,
        absenceDays,
      });

      const { ranked, guardrails } = rankRecommendations({
        candidates,
        policy,
        context,
        learnerLevel,
        zeroStartLocked,
        cohortPriors,
      });

      const best: RankedRecommendation | null = ranked[0] ?? null;
      const alternatives = ranked.slice(1, 4);

      const overallMasteryPct =
        totalLessonsInTrack > 0
          ? Math.round((completedInTrack / totalLessonsInTrack) * 100)
          : 0;

      return {
        data: {
          language,
          whereAmI: {
            stageLabel: estimateCefrStage(language, activeEnrollment?.placement_level ?? 0, completedInTrack),
            overallMasteryPct,
            completedLessons: completedInTrack,
            totalLessons: totalLessonsInTrack,
            skills: skillRows.map((s) => ({
              channel: s.channel,
              accuracyPct: Math.round(Number(s.avg_acc) * 100),
              samples: Number(s.cnt),
            })),
          },
          activeTrack: {
            courseId: activeEnrollment?.course_id ?? ZERO_START_COURSE_BY_LANG[language],
            currentLessonTitle: nextLesson?.title ?? null,
            milestones,
          },
          bestNextAction: best,
          alternatives,
          guardrails,
          context,
          policySummary: summarizePolicy(policy),
          onboardingProfile: {
            targetLanguage: onboardingRow?.target_language ?? language,
            goal: onboardingRow?.goal ?? "daily",
            dailyMinutes: onboardingRow?.daily_minutes ?? 10,
            entryPath:
              onboardingRow?.entry_path ??
              (adaptivePref.onboardingMode === "standard" ? "placement" : "zero_start"),
            completedAt: onboardingRow?.completed_at
              ? new Date(onboardingRow.completed_at).toISOString()
              : null,
          },
        },
      };
    },
  );

  app.post<{
    Body: {
      language?: RecommenderLanguage;
      arm: RecommendationArm;
      itemId?: string;
      completed: boolean;
      skipped?: boolean;
      accuracy?: number;
      responseTimeMs?: number;
      lapsesDelta?: number;
      context?: Partial<LearnerContextFeatures>;
    };
  }>(
    "/v1/recommendations/feedback",
    {
      schema: {
        body: objectSchema(
          {
            language: { type: "string", enum: ["en", "zh", "vi"] },
            arm: { type: "string", enum: [...RECOMMENDATION_ARMS] },
            itemId: stringSchema(160),
            completed: { type: "boolean" },
            skipped: { type: "boolean" },
            accuracy: { type: "number", minimum: 0, maximum: 1 },
            responseTimeMs: { type: "integer", minimum: 0, maximum: 600_000 },
            lapsesDelta: { type: "integer", minimum: 0, maximum: 20 },
            context: objectSchema(
              {
                isBeginner: { type: "number", minimum: 0, maximum: 1 },
                dueLoadRatio: { type: "number", minimum: 0, maximum: 1 },
                errorPressure: { type: "number", minimum: 0, maximum: 1 },
                timeBudgetRatio: { type: "number", minimum: 0, maximum: 1 },
                recencyGapRatio: { type: "number", minimum: 0, maximum: 1 },
              },
              [],
            ),
          },
          ["arm", "completed"],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const language = request.body.language ?? "en";
      const summary = await db.transaction((tx) =>
        recordImplicitRecommenderOutcome(tx, {
          userId: principal.userId,
          language,
          arm: request.body.arm,
          itemId: request.body.itemId,
          completed: request.body.completed,
          skipped: request.body.skipped,
          accuracy: request.body.accuracy,
          responseTimeMs: request.body.responseTimeMs,
          lapsesDelta: request.body.lapsesDelta,
          context: request.body.context,
        }),
      );
      return { data: { updated: Boolean(summary), policySummary: summary } };
    },
  );
}
