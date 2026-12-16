import type { FastifyInstance } from "fastify";
import { type Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  objectSchema,
  principalOf,
} from "../../packages/runtime/http.js";
import {
  DEVTOOLS_FLAG_THRESHOLD,
  type DevToolsSignalReason,
} from "../../packages/contracts/exam-devtools.js";
import { initialPlacementIntegrity } from "./placement-integrity.js";
import type { ExamIntegrity } from "../../packages/contracts/index.js";

const SIGNAL_SCHEMA = {
  params: objectSchema({ id: { type: "string", format: "uuid" } }),
  body: objectSchema(
    {
      score: { type: "integer", minimum: 0, maximum: 100 },
      flagged: { type: "boolean" },
      reasons: {
        type: "array",
        maxItems: 8,
        items: { type: "string", pattern: "^[a-z_]{1,32}$", maxLength: 32 },
      },
      presentationMode: { type: "string", enum: ["basic", "cinematic"] },
    },
    ["score", "flagged", "reasons", "presentationMode"],
  ),
};

interface SignalBody {
  score: number;
  flagged: boolean;
  reasons: DevToolsSignalReason[];
  presentationMode: "basic" | "cinematic";
}

export async function migrateExamDevTools(db: Database) {
  await db.migrate(
    "learning-exam-devtools-001",
    `CREATE TABLE IF NOT EXISTS learning_exam_devtools_flags(
      attempt_id UUID PRIMARY KEY,
      attempt_kind TEXT NOT NULL,
      user_id UUID NOT NULL,
      max_score INTEGER NOT NULL,
      signal_count INTEGER NOT NULL DEFAULT 1,
      flagged_for_review BOOLEAN NOT NULL DEFAULT FALSE,
      reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
      certified_exam_score BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS learning_exam_devtools_user_idx ON learning_exam_devtools_flags(user_id, updated_at DESC);`,
  );
}

async function emitIdentityAudit(
  identityUrl: string | undefined,
  secret: string,
  actor: string,
  target: string,
  action: string,
) {
  if (!identityUrl) return;
  try {
    const res = await fetch(`${identityUrl.replace(/\/+$/, "")}/v1/internal/audit`, {
      method: "POST",
      redirect: "error",
      headers: {
        "content-type": "application/json",
        "x-internal-key": secret,
        "x-service-name": "learning",
      },
      body: JSON.stringify({ actor, target, action }),
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) {
      process.stderr.write(
        `${JSON.stringify({ ts: new Date().toISOString(), level: "warn", service: "learning", event: "exam_devtools_audit_failed", status: res.status })}\n`,
      );
    }
  } catch (err) {
    process.stderr.write(
      `${JSON.stringify({ ts: new Date().toISOString(), level: "warn", service: "learning", event: "exam_devtools_audit_error", message: err instanceof Error ? err.message : String(err) })}\n`,
    );
  }
}

export async function registerExamDevToolsRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
  identityUrl?: string,
) {
  await migrateExamDevTools(db);

  async function recordSignal(
    attemptKind: "attempt" | "mock",
    attemptId: string,
    userId: string,
    body: SignalBody,
  ) {
    const persisted = await db.transaction(async (tx) => {
      if (attemptKind === "attempt") {
        const row = (
          await tx.query<{
            submitted_at: Date | null;
            cancelled_at: Date | null;
            exam_integrity: ExamIntegrity | null;
          }>(
            "SELECT submitted_at, cancelled_at, exam_integrity FROM learning_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
            [attemptId, userId],
          )
        ).rows[0];
        if (!row) throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
        if (row.submitted_at || row.cancelled_at) {
          throw new AppError(409, "ATTEMPT_CLOSED", "Attempt is already closed.");
        }
        const existingFlag = (
          await tx.query<{
            max_score: number;
            signal_count: number;
            flagged_for_review: boolean;
            reasons: string[];
          }>(
            "SELECT max_score, signal_count, flagged_for_review, reasons FROM learning_exam_devtools_flags WHERE attempt_id=$1 FOR UPDATE",
            [attemptId],
          )
        ).rows[0];

        const nextMaxScore = Math.max(existingFlag?.max_score ?? 0, body.score);
        const nextSignalCount = (existingFlag?.signal_count ?? 0) + 1;
        const flaggedForReview = Boolean(
          existingFlag?.flagged_for_review ||
            body.flagged ||
            body.score >= DEVTOOLS_FLAG_THRESHOLD,
        );
        const mergedReasons = Array.from(
          new Set([...(existingFlag?.reasons ?? []), ...body.reasons]),
        ).slice(0, 8);

        await tx.query(
          `INSERT INTO learning_exam_devtools_flags(attempt_id, attempt_kind, user_id, max_score, signal_count, flagged_for_review, reasons, certified_exam_score, updated_at)
           VALUES($1, 'attempt', $2, $3, 1, $4, $5::jsonb, FALSE, now())
           ON CONFLICT (attempt_id) DO UPDATE SET
             max_score=$3,
             signal_count=$6,
             flagged_for_review=$4,
             reasons=$5::jsonb,
             certified_exam_score=FALSE,
             updated_at=now()`,
          [
            attemptId,
            userId,
            nextMaxScore,
            flaggedForReview,
            JSON.stringify(mergedReasons),
            nextSignalCount,
          ],
        );

        const nextIntegrity: ExamIntegrity = {
          ...(row.exam_integrity ?? initialPlacementIntegrity()),
          manualReviewRequired: flaggedForReview,
          certifiedExamScore: false,
          devtoolsMaxScore: nextMaxScore,
          devtoolsSignalCount: nextSignalCount,
        };
        await tx.query(
          "UPDATE learning_attempts SET exam_integrity=$3 WHERE id=$1 AND user_id=$2",
          [attemptId, userId, JSON.stringify(nextIntegrity)],
        );
        return { flaggedForReview, maxScore: nextMaxScore, signalCount: nextSignalCount };
      }

      const mockRow = (
        await tx.query<{ result: unknown | null }>(
          "SELECT result FROM learning_mock_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
          [attemptId, userId],
        )
      ).rows[0];
      if (!mockRow) throw new AppError(404, "ATTEMPT_NOT_FOUND", "Mock attempt not found.");
      if (mockRow.result) {
        throw new AppError(409, "ATTEMPT_CLOSED", "Mock attempt is already submitted.");
      }
      const existingFlag = (
        await tx.query<{
          max_score: number;
          signal_count: number;
          flagged_for_review: boolean;
          reasons: string[];
        }>(
          "SELECT max_score, signal_count, flagged_for_review, reasons FROM learning_exam_devtools_flags WHERE attempt_id=$1 FOR UPDATE",
          [attemptId],
        )
      ).rows[0];

      const nextMaxScore = Math.max(existingFlag?.max_score ?? 0, body.score);
      const nextSignalCount = (existingFlag?.signal_count ?? 0) + 1;
      const flaggedForReview = Boolean(
        existingFlag?.flagged_for_review ||
          body.flagged ||
          body.score >= DEVTOOLS_FLAG_THRESHOLD,
      );
      const mergedReasons = Array.from(
        new Set([...(existingFlag?.reasons ?? []), ...body.reasons]),
      ).slice(0, 8);

      await tx.query(
        `INSERT INTO learning_exam_devtools_flags(attempt_id, attempt_kind, user_id, max_score, signal_count, flagged_for_review, reasons, certified_exam_score, updated_at)
         VALUES($1, 'mock', $2, $3, 1, $4, $5::jsonb, FALSE, now())
         ON CONFLICT (attempt_id) DO UPDATE SET
           max_score=$3,
           signal_count=$6,
           flagged_for_review=$4,
           reasons=$5::jsonb,
           certified_exam_score=FALSE,
           updated_at=now()`,
        [
          attemptId,
          userId,
          nextMaxScore,
          flaggedForReview,
          JSON.stringify(mergedReasons),
          nextSignalCount,
        ],
      );
      return { flaggedForReview, maxScore: nextMaxScore, signalCount: nextSignalCount };
    });

    await emitIdentityAudit(
      identityUrl,
      secret,
      userId,
      attemptId,
      `exam_devtools_signal:${attemptKind}:${persisted.flaggedForReview ? "review" : "watch"}`,
    );

    return {
      recorded: true,
      manualReviewRequired: persisted.flaggedForReview,
      certifiedExamScore: false as const,
      maxScore: persisted.maxScore,
    };
  }

  app.post<{ Params: { id: string }; Body: SignalBody }>(
    "/v1/attempts/:id/devtools-signal",
    { schema: SIGNAL_SCHEMA },
    async (request) => {
      const principal = principalOf(request, secret);
      return {
        data: await recordSignal("attempt", request.params.id, principal.userId, request.body),
      };
    },
  );

  app.post<{ Params: { id: string }; Body: SignalBody }>(
    "/v1/mock-attempts/:id/devtools-signal",
    { schema: SIGNAL_SCHEMA },
    async (request) => {
      const principal = principalOf(request, secret);
      return {
        data: await recordSignal("mock", request.params.id, principal.userId, request.body),
      };
    },
  );
}
