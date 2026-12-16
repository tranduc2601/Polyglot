import { setTimeout as delay } from "node:timers/promises";
import { advisoryLock, type Database, type SqlClient } from "./database.js";
import { AppError } from "./security.js";

const RETRYABLE_PG_CODES = new Set([
  "40P01", // deadlock_detected
  "40001", // serialization_failure
  "55P03", // lock_not_available
]);

const embeddedMutexByDb = new WeakMap<Database, Map<string, Promise<void>>>();

function getEmbeddedMutexMap(db: Database): Map<string, Promise<void>> {
  let map = embeddedMutexByDb.get(db);
  if (!map) {
    map = new Map<string, Promise<void>>();
    embeddedMutexByDb.set(db, map);
  }
  return map;
}

async function acquireEmbeddedMutex(
  db: Database,
  key: string,
  tryOnly: boolean,
): Promise<() => void> {
  const map = getEmbeddedMutexMap(db);
  if (tryOnly && map.has(key)) {
    throw new AppError(409, "LOCK_BUSY", "Tài nguyên đang được xử lý bởi yêu cầu khác.");
  }
  while (map.has(key)) {
    await map.get(key);
  }
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  map.set(key, gate);
  return () => {
    if (map.get(key) === gate) map.delete(key);
    release();
  };
}

/** Deterministically orders and deduplicates lock keys to prevent circular lock wait (deadlocks). */
export function orderLockKeys(keys: readonly string[]): string[] {
  return [...new Set(keys.filter(Boolean))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Identifies transient PostgreSQL deadlock/serialization/lock-contention SQLSTATE errors. */
export function isRetryableDbConcurrencyError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" && RETRYABLE_PG_CODES.has(code);
}

/**
 * Executes a DB transaction with deterministic ordered locking (`lockKeys`) and bounded retry
 * on PostgreSQL deadlock (`40P01`) and serialization failure (`40001`).
 */
export async function withTransaction<T>(
  db: Database,
  work: (tx: SqlClient) => Promise<T>,
  options: {
    maxRetries?: number;
    baseDelayMs?: number;
    lockKeys?: readonly string[];
  } = {},
): Promise<T> {
  const maxRetries = Math.max(0, Math.min(5, options.maxRetries ?? 3));
  const baseDelayMs = Math.max(2, Math.min(250, options.baseDelayMs ?? 15));
  const orderedKeys = orderLockKeys(options.lockKeys ?? []);

  let attempt = 0;
  while (true) {
    const releases: Array<() => void> = [];
    try {
      if (db.mode === "embedded" && orderedKeys.length > 0) {
        for (const key of orderedKeys) {
          releases.push(await acquireEmbeddedMutex(db, key, false));
        }
      }
      return await db.transaction(async (tx) => {
        if (db.mode === "postgres" && orderedKeys.length > 0) {
          for (const key of orderedKeys) {
            await advisoryLock(tx, db.mode, key);
          }
        }
        return work(tx);
      });
    } catch (err) {
      if (attempt >= maxRetries || !isRetryableDbConcurrencyError(err)) {
        throw err;
      }
      attempt += 1;
      const jitter = Math.floor(Math.random() * baseDelayMs);
      await delay(baseDelayMs * Math.pow(2, attempt - 1) + jitter);
    } finally {
      for (let i = releases.length - 1; i >= 0; i--) {
        releases[i]!();
      }
    }
  }
}

/**
 * Runs a critical section under a distributed mutual-exclusion lock:
 * `pg_advisory_xact_lock` / `pg_try_advisory_xact_lock` on PostgreSQL 18,
 * or keyed per-DB async mutex serialization on embedded PGlite.
 */
export async function withDistributedLock<T>(
  db: Database,
  lockKey: string,
  work: (tx: SqlClient) => Promise<T>,
  options: { tryOnly?: boolean } = {},
): Promise<T> {
  const tryOnly = options.tryOnly ?? false;
  if (db.mode === "postgres") {
    return db.transaction(async (tx) => {
      if (tryOnly) {
        const res = await tx.query<{ locked: boolean }>(
          "SELECT pg_try_advisory_xact_lock(hashtextextended($1, 0)) AS locked",
          [lockKey],
        );
        if (!res.rows[0]?.locked) {
          throw new AppError(409, "LOCK_BUSY", "Tài nguyên đang được xử lý bởi yêu cầu khác.");
        }
      } else {
        await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
          lockKey,
        ]);
      }
      return work(tx);
    });
  }

  const release = await acquireEmbeddedMutex(db, lockKey, tryOnly);
  try {
    return await db.transaction((tx) => work(tx));
  } finally {
    release();
  }
}

/** Combines deadlock-retried transaction execution with a deterministic lock key. */
export async function withPessimisticLock<T>(
  db: Database,
  lockKey: string,
  work: (tx: SqlClient) => Promise<T>,
  options: { maxRetries?: number } = {},
): Promise<T> {
  return withTransaction(db, work, {
    maxRetries: options.maxRetries,
    lockKeys: [lockKey],
  });
}
