import { hasMigration, type Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { createObservationStore } from "../../packages/runtime/observation-store.js";
import type { ContentLesson } from "./content.js";
import type { CheckpointSnapshot } from "./checkpoint-attempt.js";
import { createObservationReviewStore } from "../../packages/runtime/observation-review.js";
import { finalizePlacementIntegrity } from "./placement-integrity.js";

export async function createLearningObservations(db: Database) {
  await db.migrate(
    "learning-011",
    `
    ALTER TABLE learning_attempts ADD COLUMN observation_answered_ids JSONB
      CHECK(observation_answered_ids IS NULL OR jsonb_typeof(observation_answered_ids)='array');
  `,
  );
  const observations = await createObservationStore(db, {
    migrationVersion: "learning-observations-001",
    loadSubject: async (tx, p, id) => {
      const includeSubmittedAnswers = await hasMigration(tx, "learning-010");
      const query = includeSubmittedAnswers
        ? "SELECT mode,content,created_at,expires_at,submitted_at,cancelled_at,saved_answers,submitted_answers,observation_answered_ids FROM learning_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE"
        : "SELECT mode,content,created_at,expires_at,submitted_at,cancelled_at,saved_answers,observation_answered_ids FROM learning_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE";
      const row = (
        await tx.query<{
          mode: string;
          content: ContentLesson | CheckpointSnapshot;
          created_at: Date;
          expires_at: Date;
          submitted_at: Date | null;
          cancelled_at: Date | null;
          saved_answers: Record<string, string>;
          submitted_answers?: Record<string, string> | null;
          observation_answered_ids: string[] | null;
        }>(query, [id, p.userId])
      ).rows[0];
      if (!row)
        throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
      if (row.mode !== "placement" && row.mode !== "exam")
        throw new AppError(
          409,
          "OBSERVATION_NOT_FORMAL",
          "Practice does not require examination observations.",
        );
      const checkpoint =
        "kind" in row.content && row.content.kind === "course-checkpoint";
      const questionIds = (
        checkpoint
          ? (row.content as CheckpointSnapshot).form.questions
          : (row.content as ContentLesson).questions
      ).map((q) => q.id);
      const answeredIds = row.submitted_at
        ? checkpoint
          ? Object.entries(row.submitted_answers ?? {})
              .filter(([, answer]) => answer.trim())
              .map(([id]) => id)
          : (row.observation_answered_ids ?? [])
        : Object.entries(row.saved_answers)
            .filter(([, answer]) => answer.trim())
            .map(([id]) => id);
      return {
        scope: checkpoint
          ? "course-checkpoint"
          : row.mode === "placement"
            ? "placement"
            : "lesson-exam",
        questionIds,
        answeredIds,
        answeredIdsKnown:
          !row.submitted_at ||
          (checkpoint
            ? row.submitted_answers != null
            : row.observation_answered_ids != null),
        issuedAt: row.created_at,
        expiresAt: row.expires_at,
        closed: !!row.submitted_at || !!row.cancelled_at,
      };
    },
    afterAppend: (tx, principal, id) =>
      finalizePlacementIntegrity(tx, principal, id),
  });
  return {
    ...observations,
    reviews: await createObservationReviewStore(db, {
      migrationVersion: "learning-observation-review-001",
      observations,
    }),
  };
}
