import { randomUUID } from "node:crypto";
import type { Database, SqlClient } from "./database.js";
import { withDistributedLock } from "./concurrency.js";

export interface OutboxEventRow {
  id: string;
  aggregate_type: string;
  aggregate_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
}

/** Ensures the transactional outbox table and pending partial index exist. */
export async function migrateOutboxStore(db: Database): Promise<void> {
  await db.migrate(
    "runtime-outbox-001",
    `
    CREATE TABLE IF NOT EXISTS transactional_outbox (
      id UUID PRIMARY KEY,
      aggregate_type TEXT NOT NULL,
      aggregate_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      payload JSONB NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','dispatched','failed','dead_letter')),
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      dispatched_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS transactional_outbox_pending_idx
      ON transactional_outbox(next_attempt_at, created_at)
      WHERE status IN ('pending', 'failed');
    `,
  );
}

/** Inserts an outbox event atomically inside the domain database transaction. */
export async function enqueueOutboxEvent(
  tx: SqlClient,
  input: {
    aggregateType: string;
    aggregateId: string;
    eventType: string;
    payload: Record<string, unknown>;
    maxAttempts?: number;
  },
): Promise<string> {
  const id = randomUUID();
  const maxAttempts = Math.max(1, Math.min(20, input.maxAttempts ?? 5));
  await tx.query(
    `INSERT INTO transactional_outbox(id, aggregate_type, aggregate_id, event_type, payload, max_attempts)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [
      id,
      input.aggregateType,
      input.aggregateId,
      input.eventType,
      JSON.stringify(input.payload),
      maxAttempts,
    ],
  );
  return id;
}

/** Claims pending/retryable outbox events and dispatches them with bounded retry/dead-letter transitions. */
export async function dispatchOutboxBatch(
  db: Database,
  handler: (event: OutboxEventRow) => Promise<void>,
  options: { batchSize?: number } = {},
): Promise<{
  claimed: number;
  dispatched: number;
  failed: number;
  deadLettered: number;
}> {
  const batchSize = Math.max(1, Math.min(100, options.batchSize ?? 25));

  const rows = await withDistributedLock(db, "outbox-dispatch", async (tx) => {
    const lockClause = db.mode === "postgres" ? " FOR UPDATE SKIP LOCKED" : "";
    const sql =
      lockClause === ""
        ? `SELECT id, aggregate_type, aggregate_id, event_type, payload, attempts, max_attempts
           FROM transactional_outbox
           WHERE status IN ('pending', 'failed') AND next_attempt_at <= now()
           ORDER BY next_attempt_at ASC, created_at ASC
           LIMIT $1`
        : `SELECT id, aggregate_type, aggregate_id, event_type, payload, attempts, max_attempts
           FROM transactional_outbox
           WHERE status IN ('pending', 'failed') AND next_attempt_at <= now()
           ORDER BY next_attempt_at ASC, created_at ASC
           LIMIT $1 FOR UPDATE SKIP LOCKED`;
    return (await tx.query<OutboxEventRow>(sql, [batchSize])).rows;
  });

  const dispatchedIds: string[] = [];
  const failedIds: string[] = [];
  const failedStatuses: string[] = [];
  const failedAttempts: number[] = [];
  const failedErrors: string[] = [];
  const failedDelays: number[] = [];
  let failed = 0;
  let deadLettered = 0;

  for (const row of rows) {
    try {
      await handler(row);
      dispatchedIds.push(row.id);
    } catch (err) {
      const nextAttempts = row.attempts + 1;
      const terminal = nextAttempts >= row.max_attempts;
      const delaySeconds = Math.min(3600, Math.pow(2, nextAttempts));
      const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
      failedIds.push(row.id);
      failedStatuses.push(terminal ? "dead_letter" : "failed");
      failedAttempts.push(nextAttempts);
      failedErrors.push(message);
      failedDelays.push(delaySeconds);
      if (terminal) deadLettered += 1;
      else failed += 1;
    }
  }

  if (dispatchedIds.length > 0) {
    await db.query(
      "UPDATE transactional_outbox SET status='dispatched', dispatched_at=now(), last_error=NULL WHERE id = ANY($1::uuid[])",
      [dispatchedIds],
    );
  }
  if (failedIds.length > 0) {
    await db.query(
      `UPDATE transactional_outbox AS o
       SET status = v.status,
           attempts = v.attempts,
           last_error = v.last_error,
           next_attempt_at = now() + (v.delay_seconds * interval '1 second')
       FROM unnest($1::uuid[], $2::text[], $3::int[], $4::text[], $5::double precision[])
         AS v(id, status, attempts, last_error, delay_seconds)
       WHERE o.id = v.id`,
      [failedIds, failedStatuses, failedAttempts, failedErrors, failedDelays],
    );
  }

  return { claimed: rows.length, dispatched: dispatchedIds.length, failed, deadLettered };
}

export interface SagaStep<TCtx> {
  name: string;
  execute: (ctx: TCtx) => Promise<void>;
  compensate?: (ctx: TCtx) => Promise<void>;
}

export class SagaRollbackError extends Error {
  constructor(
    message: string,
    public readonly failedStep: string,
    public readonly completedSteps: string[],
    public readonly compensatedSteps: string[],
    public readonly compensationErrors: Array<{ step: string; error: string }>,
    public readonly cause: unknown,
  ) {
    super(message);
    this.name = "SagaRollbackError";
  }
}

/**
 * Coordinates cross-domain multi-step workflows using reverse-order compensating actions
 * on failure so partial cross-service state is rolled back cleanly.
 */
export async function executeSaga<TCtx>(
  steps: readonly SagaStep<TCtx>[],
  ctx: TCtx,
): Promise<{ completedSteps: string[] }> {
  const completed: Array<SagaStep<TCtx>> = [];
  for (const step of steps) {
    try {
      await step.execute(ctx);
      completed.push(step);
    } catch (cause) {
      const compensatedSteps: string[] = [];
      const compensationErrors: Array<{ step: string; error: string }> = [];
      for (let i = completed.length - 1; i >= 0; i--) {
        const prev = completed[i]!;
        if (!prev.compensate) continue;
        try {
          await prev.compensate(ctx);
          compensatedSteps.push(prev.name);
        } catch (compErr) {
          compensationErrors.push({
            step: prev.name,
            error: compErr instanceof Error ? compErr.message : String(compErr),
          });
        }
      }
      throw new SagaRollbackError(
        `Saga failed at step "${step.name}" and compensated [${compensatedSteps.join(", ")}]`,
        step.name,
        completed.map((s) => s.name),
        compensatedSteps,
        compensationErrors,
        cause,
      );
    }
  }
  return { completedSteps: completed.map((s) => s.name) };
}
