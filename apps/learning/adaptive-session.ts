import type { FastifyInstance } from "fastify";
import type { Database } from "../../packages/runtime/database.js";
import { objectSchema, principalOf, stringSchema } from "../../packages/runtime/http.js";
import {
  buildAdaptiveDailySession,
  computeComprehensionCoverage,
  type AdaptiveSessionItem,
} from "../../packages/contracts/adaptive-session.js";
import { governDailyDeck } from "../../packages/contracts/fsrs-personalizer.js";
import type { SrsCard } from "../../packages/contracts/srs.js";
import { migratePet, recordPetMissionEvent } from "./pet.js";
import { recordImplicitRecommenderOutcome } from "./recommender.js";
import { migrateStreaks, readStreakClock, recordStreakActivity, streakClock } from "./streak.js";
import {
  getMasterySnapshot,
  migrateMastery,
  readOnboardingMode,
  recordConceptSignal,
} from "./mastery.js";
import type { ContentLesson } from "./content.js";

export async function registerAdaptiveSessionRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
): Promise<void> {
  await migrateMastery(db);
  await migrateStreaks(db);
  await migratePet(db);

  app.get<{ Querystring: { language?: "en" | "zh" | "vi" } }>(
    "/v1/adaptive/daily-session",
    {
      schema: {
        querystring: objectSchema(
          { language: { type: "string", enum: ["en", "zh", "vi"] } },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const [clock, onboarding, enrollments] = await Promise.all([
        readStreakClock(db, principal),
        readOnboardingMode(db, principal.userId),
        db
          .query<{
            course_id: string;
            language: "en" | "zh" | "vi";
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
      const { onboardingMode } = onboarding;
      const language: "en" | "zh" | "vi" =
        request.query.language ?? enrollments[0]?.language ?? "en";
      const langEnrollments = enrollments.filter((e) => e.language === language);
      const langCourseIds = langEnrollments.map((e) => e.course_id);
      const [statsRow, dueCardRows, masteredTermsRows] = langCourseIds.length
        ? await Promise.all([
            db
              .query<{ latest_reviewed_at: Date | null }>(
                `SELECT MAX(last_reviewed_at) AS latest_reviewed_at
                 FROM learning_srs_cards
                 WHERE user_id=$1 AND course_id = ANY($2::text[])`,
                [principal.userId, langCourseIds],
              )
              .then((r) => r.rows[0]),
            db
              .query<{
                item_id: string;
                course_id: string;
                lesson_id: string;
                card: SrsCard;
                due_at: Date;
                last_reviewed_at: Date;
              }>(
                `SELECT c.item_id, c.course_id, c.lesson_id, c.card, c.due_at, c.last_reviewed_at
                 FROM learning_srs_cards c
                 WHERE c.user_id=$1
                   AND c.course_id = ANY($2::text[])
                   AND c.due_at <= $3
                   AND c.state = 'active'
                   AND (c.buried_until IS NULL OR c.buried_until <= $3)
                 ORDER BY c.due_at ASC, c.item_id ASC
                 LIMIT 100`,
                [principal.userId, langCourseIds, clock.now],
              )
              .then((r) => r.rows),
            db
              .query<{ term: string }>(
                `SELECT c.card->>'term' AS term
                 FROM learning_srs_cards c
                 WHERE c.user_id=$1
                   AND c.course_id = ANY($2::text[])
                   AND COALESCE((c.card->>'reviewCount')::int, 0) >= 1`,
                [principal.userId, langCourseIds],
              )
              .then((r) => r.rows),
          ])
        : [undefined, [], []];
      const dueSrs = dueCardRows.map((r) => ({
        ...r.card,
        dueAt: new Date(r.due_at).toISOString(),
        lastReviewedAt: new Date(r.last_reviewed_at).toISOString(),
      }));
      const latestReviewMs = statsRow?.latest_reviewed_at
        ? new Date(statsRow.latest_reviewed_at).getTime()
        : 0;
      const absenceDays =
        latestReviewMs > 0
          ? Math.max(0, (clock.now.getTime() - latestReviewMs) / 86_400_000)
          : 0;
      const governed = governDailyDeck(dueSrs, [], {
        onboardingMode,
        absenceDays,
        now: clock.now,
      });

      const consolidationCandidates: AdaptiveSessionItem[] = governed.activeItems.map(
        (card) => ({
          slotKind: "consolidation",
          id: `srs:${card.itemId}`,
          title: card.term,
          subtitle: card.meaning.vi ?? card.meaning.en ?? "",
          lessonId: card.lessonId,
          courseId: card.courseId,
          channel: "srs",
          estimatedSeconds: 35,
        }),
      );

      const frontierCandidates: AdaptiveSessionItem[] = [];
      const masteredTerms: string[] = masteredTermsRows
        .map((r) => r.term)
        .filter((t): t is string => Boolean(t));

      const releaseIds = [...new Set(langEnrollments.map((e) => e.release_id))];
      const [releaseLessonsRows, weakSignals, mastery, todayCompleted] = await Promise.all([
        releaseIds.length
          ? db
              .query<{ release_id: string; content: ContentLesson }>(
                `SELECT p.release_id, v.content
                 FROM curriculum_release_lessons p
                 JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
                 WHERE p.release_id = ANY($1::uuid[])
                 ORDER BY (v.content->>'position')::int, v.content->>'id'`,
                [releaseIds],
              )
              .then((r) => r.rows)
          : Promise.resolve([]),
        db
          .query<{
            id: string;
            channel: AdaptiveSessionItem["channel"];
            concept_id: string | null;
            accuracy: number;
          }>(
            `SELECT id, channel, concept_id, accuracy
             FROM learning_skill_signals
             WHERE user_id=$1 AND language=$2 AND accuracy < 0.7
             ORDER BY created_at DESC LIMIT 5`,
            [principal.userId, language],
          )
          .then((r) => r.rows),
        getMasterySnapshot(db, principal.userId, language),
        db
          .query<{ one: number }>(
            `SELECT 1 AS one FROM pet_activity_receipts
             WHERE user_id=$1 AND event_kind='adaptive_session' AND source_id=$2 LIMIT 1`,
            [principal.userId, `adaptive:${clock.day}`],
          )
          .then((r) => r.rows.length > 0),
      ]);

      const lessonsByRelease = new Map<string, ContentLesson[]>();
      for (const row of releaseLessonsRows) {
        let arr = lessonsByRelease.get(row.release_id);
        if (!arr) {
          arr = [];
          lessonsByRelease.set(row.release_id, arr);
        }
        arr.push(row.content);
      }

      for (const enrollment of langEnrollments) {
        const lessonRows = lessonsByRelease.get(enrollment.release_id) ?? [];
        const completedSet = new Set(enrollment.completed_lessons ?? []);
        for (const lesson of lessonRows) {
          if (completedSet.has(lesson.id)) {
            for (const v of lesson.vocabulary ?? []) masteredTerms.push(v.term);
            if (consolidationCandidates.length < 7 && lesson.vocabulary?.length) {
              for (const word of lesson.vocabulary.slice(0, 3)) {
                consolidationCandidates.push({
                  slotKind: "consolidation",
                  id: `lesson-voc:${lesson.id}:${word.term}`,
                  title: word.term,
                  subtitle: word.meaning.vi ?? word.meaning.en ?? "",
                  lessonId: lesson.id,
                  courseId: enrollment.course_id,
                  channel: "quiz",
                  estimatedSeconds: 40,
                });
              }
            }
          } else if (frontierCandidates.length < 6) {
            frontierCandidates.push({
              slotKind: "frontier",
              id: `frontier:${lesson.id}`,
              title: lesson.title.vi ?? lesson.title.en ?? lesson.id,
              subtitle: `${enrollment.course_id} · ${lesson.skill}`,
              lessonId: lesson.id,
              courseId: enrollment.course_id,
              channel: "quiz",
              estimatedSeconds: 60,
            });
          }
        }
      }

      const rescueCandidates: AdaptiveSessionItem[] = weakSignals.map((sig) => ({
        slotKind: "rescue",
        id: `rescue:${sig.id}`,
        title: sig.concept_id ?? `Luyện vá lỗi (${sig.channel})`,
        subtitle: `${sig.channel} · ${(Number(sig.accuracy) * 100).toFixed(0)}%`,
        conceptId: sig.concept_id ?? undefined,
        channel: sig.channel,
        estimatedSeconds: 50,
      }));
      for (const bridge of mastery.activeBridges) {
        rescueCandidates.push({
          slotKind: "rescue",
          id: `bridge:${bridge.prerequisiteConceptId}`,
          title: `Cầu vá gốc 2 phút: ${bridge.prerequisiteConceptId}`,
          subtitle: bridge.reasonCode,
          lessonId: bridge.bridgeLessonId,
          conceptId: bridge.prerequisiteConceptId,
          channel: "quiz",
          estimatedSeconds: 120,
        });
      }

      const session = buildAdaptiveDailySession({
        consolidationCandidates,
        frontierCandidates,
        rescueCandidates,
        totalSlots: 10,
      });
      const coverage = computeComprehensionCoverage(masteredTerms, language);

      return {
        data: {
          language,
          session,
          coverage,
          activeBridges: mastery.activeBridges,
          recoveryMode: governed.recoveryMode,
          deferredCount: governed.deferredCount,
          completedToday: todayCompleted,
        },
      };
    },
  );

  app.post<{
    Body: {
      sessionId: string;
      language?: "en" | "zh" | "vi";
      conceptId?: string;
      accuracy?: number;
    };
  }>(
    "/v1/adaptive/daily-session/complete",
    {
      schema: {
        body: objectSchema(
          {
            sessionId: { type: "string", format: "uuid" },
            language: { type: "string", enum: ["en", "zh", "vi"] },
            conceptId: stringSchema(120),
            accuracy: { type: "number", minimum: 0, maximum: 1 },
          },
          ["sessionId"],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      return {
        data: await db.transaction(async (tx) => {
          const clock = await streakClock(tx, principal);
          const pet = await recordPetMissionEvent(
            tx,
            principal,
            "adaptive_session",
            `adaptive:${clock.day}`,
          );
          if (pet.credited) {
            await recordStreakActivity(tx, principal, "lesson", request.body.sessionId, {
              acceptedAt: clock.now,
              acceptedTimezone: clock.timezone,
            });
          }
          if (pet.credited && request.body.conceptId && request.body.accuracy !== undefined) {
            await recordConceptSignal(tx, principal.userId, {
              language: request.body.language,
              channel: "quiz",
              conceptId: request.body.conceptId,
              accuracy: request.body.accuracy,
            });
          }
          if (pet.credited) {
            await recordImplicitRecommenderOutcome(tx, {
              userId: principal.userId,
              language: request.body.language ?? "en",
              arm: request.body.conceptId ? "root_bridge_repair" : "fsrs_due_review",
              itemId: request.body.conceptId
                ? `bridge:${request.body.conceptId}`
                : `session:${request.body.sessionId}`,
              completed: true,
              accuracy: request.body.accuracy ?? 0.82,
            });
          }
          return {
            completed: true,
            sessionId: request.body.sessionId,
            petCredited: pet.credited,
            day: pet.day,
            weekKey: pet.weekKey,
          };
        }),
      };
    },
  );
}
