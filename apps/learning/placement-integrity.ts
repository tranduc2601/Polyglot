import { createHash } from "node:crypto";
import {
  publicQuestion,
  type ExamIntegrity,
  type Grade,
} from "../../packages/contracts/index.js";
import type {
  ExamObservation,
  ObservationAppendAck,
} from "../../packages/contracts/exam-observation.js";
import { hasMigration, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { normalizeAnswer, type ContentLesson } from "./content.js";
import { fourSkillOutcome } from "./placement-four-skills.js";

export const initialPlacementIntegrity = (): ExamIntegrity => ({
  policyRevision: "tab-switch-stop-v1",
  tabSwitchCount: 0,
  tabSwitchLimit: 3,
});

export async function migratePlacementIntegrity(db: Database) {
  await db.migrate(
    "learning-placement-integrity-001",
    "ALTER TABLE learning_attempts ADD COLUMN exam_integrity JSONB CHECK(exam_integrity IS NULL OR jsonb_typeof(exam_integrity)='object');",
  );
}

export function placementReview(
  content: ContentLesson,
  answers: Record<string, string>,
): NonNullable<Grade["review"]> {
  return content.questions.map((q) => ({
    ...publicQuestion(q),
    ...((content.diagnostic ?? content.assessmentReading)?.questionPassages[
      q.id
    ]
      ? {
          passageId: (content.diagnostic ?? content.assessmentReading)!
            .questionPassages[q.id],
        }
      : {}),
    correctOption: q.answer,
    selectedOption: answers[q.id] ?? null,
    correct:
      q.type === "choice"
        ? answers[q.id] === q.answer
        : !!q.answer.trim() &&
          normalizeAnswer(answers[q.id] ?? "") === normalizeAnswer(q.answer),
    explanation: q.feedback,
  }));
}

export async function acceptedPlacementIntegrity(
  tx: SqlClient,
  principal: Principal,
  id: string,
) {
  const rows = (
    await tx.query<{ session_epoch: string; payload: ExamObservation }>(
      "SELECT session_epoch,payload FROM exam_observation_events WHERE resource_id=$1 AND user_id=$2 ORDER BY session_epoch,sequence",
      [id, principal.userId],
    )
  ).rows;
  let epoch: string | undefined,
    sequence = 0,
    visible: boolean | null = null,
    ended = false,
    count = 0;
  for (const row of rows) {
    if (row.session_epoch !== epoch) {
      epoch = row.session_epoch;
      sequence = 0;
      visible = null;
      ended = false;
    }
    if (ended) continue;
    const event = row.payload;
    if (event.sequence !== sequence + 1) visible = null;
    if (event.kind === "hidden") {
      if (visible === true) count++;
      visible = false;
    } else if (event.kind === "visible") visible = true;
    else if (event.kind === "gap") visible = null;
    else if (event.kind === "session-end") ended = true;
    sequence = event.sequence;
  }
  return count;
}

export async function finalizePlacementIntegrity(
  tx: SqlClient,
  principal: Principal,
  id: string,
  reason?: ExamIntegrity["terminationReason"],
): Promise<Pick<ObservationAppendAck, "integrity" | "result">> {
  const row = (
    await tx.query<{
      mode: string;
      content: ContentLesson;
      saved_answers: Record<string, string>;
      submitted_at: Date | null;
      cancelled_at: Date | null;
      exam_integrity: ExamIntegrity | null;
    }>(
      "SELECT mode,content,saved_answers,submitted_at,cancelled_at,exam_integrity FROM learning_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
      [id, principal.userId],
    )
  ).rows[0];
  if (!row) throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
  if (row.mode !== "placement") {
    if (reason)
      throw new AppError(
        409,
        "NOT_PLACEMENT",
        "Only placement attempts support this action.",
      );
    return {};
  }
  if (row.submitted_at) {
    const result = (
      await tx.query<{ result: Grade }>(
        "SELECT result FROM learning_results WHERE attempt_id=$1 AND user_id=$2",
        [id, principal.userId],
      )
    ).rows[0]!.result;
    return {
      ...(result.integrity ? { integrity: result.integrity } : {}),
      result,
    };
  }
  if (row.cancelled_at)
    throw new AppError(409, "ATTEMPT_CANCELLED", "Attempt was cancelled.");
  const integrity: ExamIntegrity =
    row.exam_integrity ?? initialPlacementIntegrity();
  if (!reason)
    integrity.tabSwitchCount = Math.max(
      integrity.tabSwitchCount,
      await acceptedPlacementIntegrity(tx, principal, id),
    );
  if (integrity.tabSwitchCount >= integrity.tabSwitchLimit)
    reason = "tab-switch-limit";
  if (reason) integrity.terminationReason = reason;
  if (!reason) {
    await tx.query(
      "UPDATE learning_attempts SET exam_integrity=$3 WHERE id=$1 AND user_id=$2",
      [id, principal.userId, JSON.stringify(integrity)],
    );
    return { integrity };
  }
  const suppressGatedAbandonedReview =
    (reason === "abandoned" || reason === "tab-switch-limit") &&
    Boolean(row.content.placementAccess);
  const result: Grade = {
    attemptId: id,
    score: 0,
    correct: 0,
    total: row.content.questions.length,
    feedback: row.content.questions.map((q) => ({
      questionId: q.id,
      correct: false,
    })),
    assisted: false,
    outcome: reason,
    integrity,
    ...(suppressGatedAbandonedReview
      ? {}
      : { review: placementReview(row.content, row.saved_answers) }),
  };
  Object.assign(result, fourSkillOutcome(row.content, result));
  const payloadHash = createHash("sha256")
    .update(
      JSON.stringify(
        Object.entries(row.saved_answers).sort(([a], [b]) =>
          a.localeCompare(b),
        ),
      ),
    )
    .digest("hex");
  if (await hasMigration(tx, "learning-011")) {
    await tx.query(
      "UPDATE learning_attempts SET exam_integrity=$3,submitted_at=clock_timestamp(),payload_hash=$4,observation_answered_ids=$5 WHERE id=$1 AND user_id=$2",
      [
        id,
        principal.userId,
        JSON.stringify(integrity),
        payloadHash,
        JSON.stringify(
          Object.keys(row.saved_answers).filter((q) =>
            row.saved_answers[q]?.trim(),
          ),
        ),
      ],
    );
  } else {
    await tx.query(
      "UPDATE learning_attempts SET exam_integrity=$3,submitted_at=clock_timestamp(),payload_hash=$4 WHERE id=$1 AND user_id=$2",
      [id, principal.userId, JSON.stringify(integrity), payloadHash],
    );
  }
  await tx.query(
    "INSERT INTO learning_results(attempt_id,user_id,result) VALUES($1,$2,$3)",
    [id, principal.userId, JSON.stringify(result)],
  );
  return { integrity, result };
}
