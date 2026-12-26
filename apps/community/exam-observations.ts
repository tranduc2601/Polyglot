import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { createObservationStore } from "../../packages/runtime/observation-store.js";
import { createObservationReviewStore } from "../../packages/runtime/observation-review.js";

export async function createCommunityObservations(db: Database) {
  await db.migrate(
    "community-004",
    `
    ALTER TABLE matches ADD COLUMN exam_started_at TIMESTAMPTZ;
    ALTER TABLE match_submissions ADD COLUMN observation_answered_ids JSONB
      CHECK(observation_answered_ids IS NULL OR jsonb_typeof(observation_answered_ids)='array');
  `,
  );
  const observations = await createObservationStore(db, {
    migrationVersion: "community-observations-001",
    loadSubject: async (tx, p, id) => {
      const row = (
        await tx.query<{
          mode: string;
          state: string;
          questions: { id: string }[];
          exam_started_at: Date | null;
          deadline: Date;
        }>(
          "SELECT mode,state,questions,exam_started_at,deadline FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2) FOR SHARE",
          [id, p.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(404, "ATTEMPT_NOT_FOUND", "Match not found.");
      if (row.mode !== "ranked")
        throw new AppError(
          409,
          "OBSERVATION_NOT_FORMAL",
          "Only ranked matches require examination observations.",
        );
      if (row.state === "offered")
        throw new AppError(
          409,
          "OBSERVATION_NOT_STARTED",
          "The match has not started.",
        );
      if (!row.exam_started_at)
        throw new AppError(
          409,
          "OBSERVATION_START_UNKNOWN",
          "The historical match start was not recorded.",
        );
      const submission = (
        await tx.query<{ observation_answered_ids: string[] | null }>(
          "SELECT observation_answered_ids FROM match_submissions WHERE match_id=$1 AND user_id=$2",
          [id, p.userId],
        )
      ).rows[0];
      return {
        scope: "ranked",
        questionIds: row.questions.map((q) => q.id),
        answeredIds: submission?.observation_answered_ids ?? [],
        answeredIdsKnown:
          !submission || submission.observation_answered_ids != null,
        issuedAt: row.exam_started_at,
        expiresAt: row.deadline,
        closed: row.state !== "active" || !!submission,
      };
    },
  });
  return {
    ...observations,
    reviews: await createObservationReviewStore(db, {
      migrationVersion: "community-observation-review-001",
      observations,
    }),
  };
}
