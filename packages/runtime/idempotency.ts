import type { FastifyReply, FastifyRequest } from "fastify";
import type { Database, SqlClient } from "./database.js";
import { withDistributedLock } from "./concurrency.js";
import { AppError, sha256Json } from "./security.js";

const IDEMPOTENCY_KEY_RE = /^[\x21-\x7e]{1,128}$/;

export interface IdempotentExecutionResult<T> {
  replayed: boolean;
  statusCode: number;
  body: T;
}

/** Creates the HTTP Idempotency-Key persistence table and expiration index. */
export async function migrateIdempotencyStore(db: Database): Promise<void> {
  await db.migrate(
    "runtime-idempotency-001",
    `
    CREATE TABLE IF NOT EXISTS api_idempotency_keys (
      user_id TEXT NOT NULL,
      scope TEXT NOT NULL,
      idempotency_key TEXT NOT NULL,
      request_hash TEXT NOT NULL,
      status_code INTEGER NOT NULL CHECK (status_code BETWEEN 200 AND 599),
      response_body JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      expires_at TIMESTAMPTZ NOT NULL,
      PRIMARY KEY (user_id, scope, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS api_idempotency_keys_expires_idx
      ON api_idempotency_keys(expires_at);
    `,
  );
  await db.migrate(
    "runtime-idempotency-002",
    `
    ALTER TABLE api_idempotency_keys
      ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'completed'
      CHECK (state IN ('in_progress', 'completed'));
    `,
  );
}

/** Extracts and validates an optional `Idempotency-Key` header value. */
export function optionalIdempotencyKey(rawHeader: unknown): string | undefined {
  if (rawHeader === undefined) return undefined;
  const value = typeof rawHeader === "string" ? rawHeader.trim() : "";
  if (!IDEMPOTENCY_KEY_RE.test(value)) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Idempotency-Key must be 1 to 128 visible ASCII characters.",
    );
  }
  return value;
}

/**
 * Executes a state-changing operation under an advisory-locked idempotency key so
 * client/gateway retries never double-apply mutations while rejecting mismatched payloads.
 */
export async function executeIdempotent<T>(
  db: Database,
  input: {
    userId: string;
    scope: string;
    key: string;
    payload: unknown;
    statusCode?: number;
    ttlSeconds?: number;
  },
  work: (tx: SqlClient) => Promise<T>,
): Promise<IdempotentExecutionResult<T>> {
  const validKey = optionalIdempotencyKey(input.key);
  if (!validKey) {
    throw new AppError(400, "INVALID_INPUT", "Missing idempotency key.");
  }
  const requestHash = sha256Json(input.payload);
  const ttlSeconds = Math.max(60, Math.min(7 * 86400, input.ttlSeconds ?? 86400));
  const targetStatus = input.statusCode ?? 200;

  return db.transaction(async (tx) => {
    if (db.mode === "postgres") {
      await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
        `idemp:${input.userId}:${input.scope}:${validKey}`,
      ]);
    }
    const existing = (
      await tx.query<{
        request_hash: string;
        status_code: number;
        response_body: T;
        expired: boolean;
      }>(
        `SELECT request_hash, status_code, response_body, expires_at <= clock_timestamp() AS expired
         FROM api_idempotency_keys
         WHERE user_id=$1 AND scope=$2 AND idempotency_key=$3`,
        [input.userId, input.scope, validKey],
      )
    ).rows[0];

    if (existing && !existing.expired) {
      if (existing.request_hash !== requestHash) {
        throw new AppError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency-Key was already used with a different request payload.",
        );
      }
      return {
        replayed: true,
        statusCode: existing.status_code,
        body: existing.response_body,
      };
    }

    const body = await work(tx);
    await tx.query(
      `INSERT INTO api_idempotency_keys(
         user_id, scope, idempotency_key, request_hash, status_code, response_body, created_at, expires_at
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, now(), now() + ($7::double precision * interval '1 second'))
       ON CONFLICT (user_id, scope, idempotency_key) DO UPDATE SET
         request_hash = EXCLUDED.request_hash,
         status_code = EXCLUDED.status_code,
         response_body = EXCLUDED.response_body,
         created_at = now(),
         expires_at = EXCLUDED.expires_at`,
      [
        input.userId,
        input.scope,
        validKey,
        requestHash,
        targetStatus,
        JSON.stringify(body),
        ttlSeconds,
      ],
    );

    return {
      replayed: false,
      statusCode: targetStatus,
      body,
    };
  });
}

/**
 * Idempotency helper for operations whose own implementation opens `db.transaction`.
 * Avoids nested pool/PGlite top-level transactions while still enforcing conflict & replay semantics.
 */
export async function executeExternalIdempotent<T>(
  db: Database,
  input: {
    userId: string;
    scope: string;
    key: string;
    payload: unknown;
    statusCode?: number;
    ttlSeconds?: number;
  },
  work: () => Promise<T>,
): Promise<IdempotentExecutionResult<T>> {
  const validKey = optionalIdempotencyKey(input.key);
  if (!validKey) {
    throw new AppError(400, "INVALID_INPUT", "Missing idempotency key.");
  }
  const requestHash = sha256Json(input.payload);
  const ttlSeconds = Math.max(60, Math.min(7 * 86400, input.ttlSeconds ?? 86400));
  const targetStatus = input.statusCode ?? 200;

  const claim = await withDistributedLock<
    | { hit: true; result: IdempotentExecutionResult<T> }
    | { hit: false }
  >(db, `idemp-claim:${input.userId}:${input.scope}:${validKey}`, async (tx) => {
    const existing = (
      await tx.query<{
        request_hash: string;
        status_code: number;
        response_body: T;
        state: string;
        expired: boolean;
      }>(
        `SELECT request_hash, status_code, response_body, state, expires_at <= clock_timestamp() AS expired
         FROM api_idempotency_keys
         WHERE user_id=$1 AND scope=$2 AND idempotency_key=$3`,
        [input.userId, input.scope, validKey],
      )
    ).rows[0];

    if (existing && !existing.expired) {
      if (existing.request_hash !== requestHash) {
        throw new AppError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency-Key was already used with a different request payload.",
        );
      }
      if (existing.state === "in_progress") {
        throw new AppError(
          409,
          "IDEMPOTENCY_IN_PROGRESS",
          "A request with this Idempotency-Key is currently in progress.",
        );
      }
      return {
        hit: true,
        result: {
          replayed: true,
          statusCode: existing.status_code,
          body: existing.response_body,
        },
      };
    }

    await tx.query(
      `INSERT INTO api_idempotency_keys(
         user_id, scope, idempotency_key, request_hash, status_code, response_body, state, created_at, expires_at
       ) VALUES ($1, $2, $3, $4, 200, '{}'::jsonb, 'in_progress', now(), now() + ($5::double precision * interval '1 second'))
       ON CONFLICT (user_id, scope, idempotency_key) DO UPDATE SET
         request_hash = EXCLUDED.request_hash,
         status_code = 200,
         response_body = '{}'::jsonb,
         state = 'in_progress',
         created_at = now(),
         expires_at = EXCLUDED.expires_at`,
      [input.userId, input.scope, validKey, requestHash, ttlSeconds],
    );
    return { hit: false };
  });

  if (claim.hit) return claim.result;

  let body: T;
  try {
    body = await work();
  } catch (err) {
    await db
      .query(
        "DELETE FROM api_idempotency_keys WHERE user_id=$1 AND scope=$2 AND idempotency_key=$3 AND state='in_progress' AND request_hash=$4",
        [input.userId, input.scope, validKey, requestHash],
      )
      .catch(() => {});
    throw err;
  }

  await db.query(
    `UPDATE api_idempotency_keys
     SET status_code=$4, response_body=$5::jsonb, state='completed', expires_at=now() + ($6::double precision * interval '1 second')
     WHERE user_id=$1 AND scope=$2 AND idempotency_key=$3 AND request_hash=$7`,
    [input.userId, input.scope, validKey, targetStatus, JSON.stringify(body), ttlSeconds, requestHash],
  );
  return {
    replayed: false,
    statusCode: targetStatus,
    body,
  };
}

/** Deletes expired idempotency entries in bounded batches to keep table size controlled. */
export async function pruneExpiredIdempotencyKeys(
  db: Database,
  batchLimit = 500,
): Promise<number> {
  const limit = Math.max(1, Math.min(5000, Math.trunc(batchLimit)));
  const res = await db.query<{ idempotency_key: string }>(
    `DELETE FROM api_idempotency_keys
     WHERE (user_id, scope, idempotency_key) IN (
       SELECT user_id, scope, idempotency_key
       FROM api_idempotency_keys
       WHERE expires_at <= now()
       ORDER BY expires_at ASC
       LIMIT $1
     )
     RETURNING idempotency_key`,
    [limit],
  );
  return res.rows.length;
}

/** Shared Fastify helper wrapping critical mutation handlers with optional `Idempotency-Key` support. */
export async function handleIdempotentRequest<T>(
  db: Database,
  request: FastifyRequest,
  reply: FastifyReply,
  options: {
    userId: string;
    scope: string;
    payload: unknown;
    statusCode?: number;
    ttlSeconds?: number;
  },
  work: () => Promise<T>,
): Promise<T> {
  const key = optionalIdempotencyKey(request.headers["idempotency-key"]);
  if (!key) return work();
  const res = await executeExternalIdempotent(
    db,
    {
      userId: options.userId,
      scope: options.scope,
      key,
      payload: options.payload,
      statusCode: options.statusCode,
      ttlSeconds: options.ttlSeconds,
    },
    work,
  );
  if (res.replayed) reply.header("x-idempotent-replay", "true");
  void reply.status(res.statusCode);
  return res.body;
}
