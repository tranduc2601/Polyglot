import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";
import pg from "pg";
import type { Database } from "./database.js";
import { withDistributedLock } from "./concurrency.js";
import { createLeaderElector } from "./leader-election.js";

export interface RuntimeJobRow {
  id: string;
  queue_name: string;
  payload: Record<string, unknown>;
  status: "queued" | "processing" | "completed" | "failed" | "dead_letter";
  attempts: number;
  max_attempts: number;
  last_error: string | null;
}

const VALID_CHANNEL_RE = /^[a-z][a-z0-9_]{1,48}$/;

/** Creates durable job queue & dead-letter tables + partial ready index. */
export async function migrateJobQueue(db: Database): Promise<void> {
  await db.migrate(
    "runtime-job-queue-001",
    `
    CREATE TABLE IF NOT EXISTS runtime_jobs (
      id UUID PRIMARY KEY,
      queue_name TEXT NOT NULL,
      payload JSONB NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','processing','completed','failed','dead_letter')),
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      completed_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS runtime_jobs_ready_idx
      ON runtime_jobs(queue_name, run_at, created_at)
      WHERE status IN ('queued', 'failed');
    `,
  );
}

/** Enqueues a durable background job into `runtime_jobs`. */
export async function enqueueJob(
  db: Database,
  input: {
    queueName: string;
    payload: Record<string, unknown>;
    maxAttempts?: number;
    delayMs?: number;
  },
): Promise<string> {
  await migrateJobQueue(db);
  const id = randomUUID();
  const maxAttempts = Math.max(1, Math.min(20, input.maxAttempts ?? 5));
  const runAt = new Date(Date.now() + Math.max(0, input.delayMs ?? 0)).toISOString();
  await db.query(
    `INSERT INTO runtime_jobs(id, queue_name, payload, max_attempts, run_at)
     VALUES ($1, $2, $3::jsonb, $4, $5::timestamptz)`,
    [id, input.queueName, JSON.stringify(input.payload), maxAttempts, runAt],
  );
  return id;
}

/** Claims ready jobs via `FOR UPDATE SKIP LOCKED` (PG18) or distributed lock (PGlite), handling backoff & DLQ. */
export async function processJobBatch(
  db: Database,
  queueName: string,
  handler: (job: RuntimeJobRow) => Promise<void>,
  options: { batchSize?: number } = {},
): Promise<{ claimed: number; completed: number; failed: number; deadLettered: number }> {
  await migrateJobQueue(db);
  const batchSize = Math.max(1, Math.min(100, options.batchSize ?? 10));

  const claimedRows = await withDistributedLock(db, `queue-claim:${queueName}`, async (tx) => {
    const sql =
      db.mode === "postgres"
        ? `SELECT id, queue_name, payload, status, attempts, max_attempts, last_error
           FROM runtime_jobs
           WHERE queue_name=$1 AND status IN ('queued','failed') AND run_at <= now()
           ORDER BY run_at ASC, created_at ASC
           LIMIT $2 FOR UPDATE SKIP LOCKED`
        : `SELECT id, queue_name, payload, status, attempts, max_attempts, last_error
           FROM runtime_jobs
           WHERE queue_name=$1 AND status IN ('queued','failed') AND run_at <= now()
           ORDER BY run_at ASC, created_at ASC
           LIMIT $2`;
    const rows = (await tx.query<RuntimeJobRow>(sql, [queueName, batchSize])).rows;
    if (rows.length > 0) {
      await tx.query(
        "UPDATE runtime_jobs SET status='processing' WHERE id = ANY($1::uuid[])",
        [rows.map((r) => r.id)],
      );
    }
    return rows;
  });

  const completedIds: string[] = [];
  const failedIds: string[] = [];
  const failedStatuses: string[] = [];
  const failedAttempts: number[] = [];
  const failedErrors: string[] = [];
  const failedDelays: number[] = [];
  let failed = 0;
  let deadLettered = 0;

  for (const job of claimedRows) {
    try {
      await handler(job);
      completedIds.push(job.id);
    } catch (err) {
      const nextAttempts = job.attempts + 1;
      const terminal = nextAttempts >= job.max_attempts;
      const delaySeconds = Math.min(3600, 2 ** nextAttempts);
      const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
      failedIds.push(job.id);
      failedStatuses.push(terminal ? "dead_letter" : "failed");
      failedAttempts.push(nextAttempts);
      failedErrors.push(message);
      failedDelays.push(delaySeconds);
      if (terminal) deadLettered += 1;
      else failed += 1;
    }
  }

  if (completedIds.length > 0) {
    await db.query(
      "UPDATE runtime_jobs SET status='completed', completed_at=now(), last_error=NULL WHERE id = ANY($1::uuid[])",
      [completedIds],
    );
  }
  if (failedIds.length > 0) {
    await db.query(
      `UPDATE runtime_jobs AS j
       SET status = v.status,
           attempts = v.attempts,
           last_error = v.last_error,
           run_at = now() + (v.delay_seconds * interval '1 second')
       FROM unnest($1::uuid[], $2::text[], $3::int[], $4::text[], $5::double precision[])
         AS v(id, status, attempts, last_error, delay_seconds)
       WHERE j.id = v.id`,
      [failedIds, failedStatuses, failedAttempts, failedErrors, failedDelays],
    );
  }

  return { claimed: claimedRows.length, completed: completedIds.length, failed, deadLettered };
}

/** Moves a poison job out of `dead_letter` back to `queued` for manual operator replay. */
export async function replayDeadLetterJob(
  db: Database,
  jobId: string,
): Promise<boolean> {
  await migrateJobQueue(db);
  const res = await db.query<{ id: string }>(
    `UPDATE runtime_jobs
     SET status='queued', attempts=0, run_at=now(), last_error=NULL
     WHERE id=$1 AND status='dead_letter'
     RETURNING id`,
    [jobId],
  );
  return res.rows.length === 1;
}

/**
 * Hybrid Pub/Sub Event Bus: in-process `EventEmitter` (zero broker needed for PGlite/single-node)
 * with optional PostgreSQL `LISTEN`/`NOTIFY` transport when `pgListenUrl` is provided.
 */
export function createEventBus(options: { pgListenUrl?: string } = {}) {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(100);
  let pgClient: pg.Client | null = null;
  let connectPromise: Promise<unknown> | null = null;
  const listenedChannels = new Set<string>();

  async function ensurePgClient() {
    if (!options.pgListenUrl) return null;
    if (!connectPromise) {
      pgClient = new pg.Client({ connectionString: options.pgListenUrl });
      pgClient.on("notification", (msg) => {
        if (!msg.channel) return;
        try {
          const parsed = msg.payload ? JSON.parse(msg.payload) : null;
          emitter.emit(msg.channel, parsed);
        } catch {
          emitter.emit(msg.channel, msg.payload);
        }
      });
      connectPromise = pgClient.connect();
    }
    await connectPromise;
    return pgClient;
  }

  async function publish(channel: string, payload: unknown): Promise<void> {
    if (!VALID_CHANNEL_RE.test(channel)) {
      throw new Error(`Invalid pub/sub channel name: ${channel}`);
    }
    const client = await ensurePgClient();
    if (client) {
      await client.query("SELECT pg_notify($1, $2)", [channel, JSON.stringify(payload)]);
      return;
    }
    emitter.emit(channel, payload);
  }

  function subscribe<T = unknown>(
    channel: string,
    listener: (payload: T) => void,
  ): () => void {
    if (!VALID_CHANNEL_RE.test(channel)) {
      throw new Error(`Invalid pub/sub channel name: ${channel}`);
    }
    emitter.on(channel, listener as (payload: unknown) => void);
    if (options.pgListenUrl && !listenedChannels.has(channel)) {
      listenedChannels.add(channel);
      void ensurePgClient().then((c) => c?.query('LISTEN "' + channel + '"')).catch(() => {});
    }
    return () => {
      emitter.off(channel, listener as (payload: unknown) => void);
    };
  }

  async function close(): Promise<void> {
    emitter.removeAllListeners();
    listenedChannels.clear();
    if (pgClient) {
      const c = pgClient;
      pgClient = null;
      await c.end().catch(() => {});
    }
  }

  return { publish, subscribe, close };
}

export interface CronJobSpec {
  name: string;
  run: () => Promise<void>;
}

/**
 * Leader-elected Cron runner guaranteeing singleton maintenance execution across replicas
 * via `createLeaderElector` + automatic heartbeat & clean step-down.
 */
export function createLeaderCronRunner(
  db: Database,
  options: {
    leaseName: string;
    holderId?: string;
    ttlMs?: number;
    intervalMs?: number;
    jobs: readonly CronJobSpec[];
  },
) {
  const elector = createLeaderElector(db, {
    leaseName: options.leaseName,
    holderId: options.holderId,
    ttlMs: options.ttlMs ?? 15_000,
  });
  const intervalMs = Math.max(50, options.intervalMs ?? 60_000);
  let timer: ReturnType<typeof setInterval> | null = null;

  async function runOnce(nowMs = Date.now()): Promise<{
    ran: boolean;
    holderId: string;
    completed: string[];
    errors: Array<{ job: string; message: string }>;
  }> {
    const lease = await elector.tryAcquire(nowMs);
    if (!lease.acquired) {
      return { ran: false, holderId: lease.holderId, completed: [], errors: [] };
    }
    const completed: string[] = [];
    const errors: Array<{ job: string; message: string }> = [];
    for (const job of options.jobs) {
      try {
        await job.run();
        completed.push(job.name);
      } catch (err) {
        errors.push({
          job: job.name,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
    return { ran: true, holderId: lease.holderId, completed, errors };
  }

  async function start() {
    await elector.start();
    if (!timer) {
      timer = setInterval(() => {
        void runOnce();
      }, intervalMs);
      timer.unref();
    }
  }

  async function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    await elector.stop();
  }

  return { runOnce, start, stop, elector };
}
