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
import { migrateStreaks, streakClock } from "./streak.js";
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

  app.get<{ Querystring: { language?: "en" | "zh" } }>(
    "/v1/adaptive/daily-session",
    {
      schema: {
        querystring: objectSchema(
          { language: { type: "string", enum: ["en", "zh"] } },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      return {
        data: await db.transaction(async (tx) => {
          const clock = await streakClock(tx, principal);
          const { onboardingMode } = await readOnboardingMode(tx, principal.userId);
          const enrollments = (
            await tx.query<{
              course_id: string;
              language: "en" | "zh";
              release_id: string;
              placement_level: number | null;
              completed_lessons: string[];
            }>(
              `SELECT course_id, language, release_id, placement_level, completed_lessons
               FROM enrollments WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20`,
              [principal.userId],
            )
          ).rows;

          const language: "en" | "zh" =
            request.query.language ?? enrollments[0]?.language ?? "en";
          const langEnrollments = enrollments.filter((e) => e.language === language);

          // 1. Consolidation candidates: due SRS cards (governed against avalanches)
          const cardRows = (
            await tx.query<{
              item_id: string;
              course_id: string;
              lesson_id: string;
              card: SrsCard;
              due_at: Date;
              last_reviewed_at: Date;
            }>(
              `SELECT c.item_id, c.course_id, c.lesson_id, c.card, c.due_at, c.last_reviewed_at
               FROM learning_srs_cards c
               WHERE c.user_id=$1`,
              [principal.userId],
            )
          ).rows;

          const langCards = cardRows.filter((r) => r.card.language === language);
          const dueSrs = langCards
            .filter((r) => new Date(r.due_at) <= clock.now)
            .map((r) => ({
              ...r.card,
              dueAt: new Date(r.due_at).toISOString(),
              lastReviewedAt: new Date(r.last_reviewed_at).toISOString(),
            }));
          const latestReviewMs = langCards.reduce(
            (acc, r) => Math.max(acc, new Date(r.last_reviewed_at).getTime()),
            0,
          );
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

          // 2. Frontier candidates + vocabulary fallback & mastered terms
          const frontierCandidates: AdaptiveSessionItem[] = [];
          const masteredTerms: string[] = [];
          for (const card of langCards) {
            if ((card.card.reviewCount ?? 0) >= 1) masteredTerms.push(card.card.term);
          }

          for (const enrollment of langEnrollments) {
            const lessonRows = (
              await tx.query<{ content: ContentLesson }>(
                `SELECT v.content
                 FROM curriculum_release_lessons p
                 JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
                 WHERE p.release_id=$1
                 ORDER BY (v.content->>'position')::int, v.content->>'id'`,
                [enrollment.release_id],
              )
            ).rows;
            const completedSet = new Set(enrollment.completed_lessons ?? []);
            for (const { content: lesson } of lessonRows) {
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

          // 3. Rescue candidates from weak signals & weak mastery concepts
          const weakSignals = (
            await tx.query<{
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
          ).rows;

          const rescueCandidates: AdaptiveSessionItem[] = weakSignals.map((sig) => ({
            slotKind: "rescue",
            id: `rescue:${sig.id}`,
            title: sig.concept_id ?? `Luyện vá lỗi (${sig.channel})`,
            subtitle: `${sig.channel} · ${(Number(sig.accuracy) * 100).toFixed(0)}%`,
            conceptId: sig.concept_id ?? undefined,
            channel: sig.channel,
            estimatedSeconds: 50,
          }));

          const mastery = await getMasterySnapshot(tx, principal.userId, language);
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

          const todayCompleted = (
            await tx.query<{ one: number }>(
              `SELECT 1 AS one FROM pet_activity_receipts
               WHERE user_id=$1 AND event_kind='adaptive_session' AND created_at::date = $2::date LIMIT 1`,
              [principal.userId, clock.day],
            )
          ).rows.length > 0;

          return {
            language,
            session,
            coverage,
            activeBridges: mastery.activeBridges,
            recoveryMode: governed.recoveryMode,
            deferredCount: governed.deferredCount,
            completedToday: todayCompleted,
          };
        }),
      };
    },
  );

  app.post<{
    Body: {
      sessionId: string;
      language?: "en" | "zh";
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
            language: { type: "string", enum: ["en", "zh"] },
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
          const pet = await recordPetMissionEvent(
            tx,
            principal,
            "adaptive_session",
            request.body.sessionId,
          );
          if (pet.credited && request.body.conceptId && request.body.accuracy !== undefined) {
            await recordConceptSignal(tx, principal.userId, {
              language: request.body.language,
              channel: "quiz",
              conceptId: request.body.conceptId,
              accuracy: request.body.accuracy,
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
