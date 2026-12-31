import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createIdentityApp } from "../apps/identity/app.js";
import {
  buildPgPoolConfig,
  openDatabase,
  verifyAppliedMigrations,
  type Database,
  type SqlClient,
} from "../packages/runtime/database.js";
import {
  orderLockKeys,
  withDistributedLock,
  withPessimisticLock,
  withTransaction,
} from "../packages/runtime/concurrency.js";
import { clampPageLimit, createBatchLoader } from "../packages/runtime/query-utils.js";
import {
  executeExternalIdempotent,
  migrateIdempotencyStore,
  pruneExpiredIdempotencyKeys,
} from "../packages/runtime/idempotency.js";
import {
  SagaRollbackError,
  dispatchOutboxBatch,
  enqueueOutboxEvent,
  executeSaga,
  migrateOutboxStore,
} from "../packages/runtime/outbox-saga.js";
import { signAssertion } from "../packages/runtime/security.js";
import { runDbQueryAudit } from "../scripts/audit-db-queries.mjs";

const SECRET = "PolyglotPhase3!Database#Secret_Key_01";

test("Phase 3 Migrations & Pooling: checksum tamper detection, verifyAppliedMigrations, and pg.Pool bounds", async () => {
  const poolCfg = buildPgPoolConfig({
    name: "learning",
    postgresUrl: "postgresql://learning:pass@127.0.0.1:5432/learning",
    env: { DB_POOL_MAX: "999", DB_STATEMENT_TIMEOUT_MS: "2500" },
  });
  assert.equal(poolCfg.max, 10, "Out-of-bounds DB_POOL_MAX falls back safely");
  assert.equal(poolCfg.statement_timeout, 2500);
  assert.equal(poolCfg.query_timeout, 4500);
  assert.equal(poolCfg.lock_timeout, 5000);
  assert.equal(poolCfg.idle_in_transaction_session_timeout, 15000);

  const db = await openDatabase({ name: "phase3-migrations-checksum" });
  try {
    const sql = "CREATE TABLE phase3_sample (id INT PRIMARY KEY, label TEXT NOT NULL);";
    await db.migrate("phase3-sample-001", sql);
    await db.migrate("phase3-sample-001", sql); // idempotent replay

    await assert.rejects(
      () => db.migrate("phase3-sample-001", "CREATE TABLE phase3_sample (id BIGINT PRIMARY KEY);"),
      /Migration checksum mismatch/,
    );
    await assert.rejects(
      () => db.migrate("bad version!", "SELECT 1"),
      /Invalid migration version identifier/,
    );

    const okCheck = await verifyAppliedMigrations(db, [{ version: "phase3-sample-001", sql }]);
    assert.equal(okCheck.ok, true);

    const tamperedCheck = await verifyAppliedMigrations(db, [
      { version: "phase3-sample-001", sql: "SELECT 1;" },
      { version: "phase3-missing-002", sql: "SELECT 2;" },
    ]);
    assert.equal(tamperedCheck.ok, false);
    assert.deepEqual(tamperedCheck.mismatches, ["phase3-sample-001"]);
    assert.deepEqual(tamperedCheck.missing, ["phase3-missing-002"]);
  } finally {
    await db.close();
    await db.close(); // close() is idempotent
  }
});

test("Phase 3 Query Limits, N+1 Batch Loader & EXPLAIN Index Audit", async () => {
  assert.equal(clampPageLimit(-5), 1);
  assert.equal(clampPageLimit(9999), 200);
  assert.equal(clampPageLimit("abc"), 50);
  assert.equal(clampPageLimit("25"), 25);

  let batchCalls = 0;
  const loader = createBatchLoader<string, number>(async (keys) => {
    batchCalls += 1;
    const out = new Map<string, number>();
    for (const k of keys) out.set(k, k.length);
    return out;
  });
  const values = await Promise.all([
    loader.load("alpha"),
    loader.load("beta"),
    loader.load("gamma"),
    loader.load("alpha"),
    loader.load("delta"),
  ]);
  assert.deepEqual(values, [5, 4, 5, 5, 5]);
  assert.equal(batchCalls, 1, "Concurrent loads in one tick coalesce into a single batch query");

  const audit = await runDbQueryAudit();
  assert.equal(audit.ok, true, JSON.stringify(audit.errors));
  assert.ok(audit.plans.every((p) => p.usesExpectedIndex));
});

test("Phase 3 Concurrency: deadlock (40P01) retry recovery and deterministic lock ordering", async () => {
  assert.deepEqual(orderLockKeys(["z-lock", "a-lock", "m-lock", "a-lock"]), [
    "a-lock",
    "m-lock",
    "z-lock",
  ]);

  let attempts = 0;
  const fakePgDb = {
    mode: "postgres",
    async transaction(work: (tx: SqlClient) => Promise<unknown>) {
      attempts += 1;
      if (attempts < 3) {
        throw Object.assign(new Error("deadlock detected"), { code: "40P01" });
      }
      return work({
        query: async () => ({ rows: [], rowCount: 0 }),
        exec: async () => {},
      });
    },
  } as unknown as Database;

  const result = await withTransaction(fakePgDb, async () => "recovered", {
    maxRetries: 3,
    baseDelayMs: 2,
    lockKeys: ["b", "a"],
  });
  assert.equal(result, "recovered");
  assert.equal(attempts, 3);

  let serAttempts = 0;
  const persistentConflictDb = {
    mode: "postgres",
    async transaction() {
      serAttempts += 1;
      throw Object.assign(new Error("could not serialize access"), { code: "40001" });
    },
  } as unknown as Database;

  await assert.rejects(
    () =>
      withTransaction(persistentConflictDb, async () => "never", {
        maxRetries: 2,
        baseDelayMs: 2,
      }),
    /could not serialize/,
  );
  assert.equal(serAttempts, 3);
});

test("Phase 3 Distributed & Pessimistic Locks: mutual exclusion and tryOnly 409 busy rejection", async () => {
  const db = await openDatabase({ name: "phase3-locks-pglite" });
  try {
    await db.exec("CREATE TABLE p3_counter (id TEXT PRIMARY KEY, val INTEGER NOT NULL);");
    await db.query("INSERT INTO p3_counter(id, val) VALUES ('hits', 0)");

    let active = 0;
    let maxActive = 0;
    await Promise.all(
      Array.from({ length: 6 }, () =>
        withDistributedLock(db, "exam:lock:1", async () => {
          active += 1;
          maxActive = Math.max(maxActive, active);
          await new Promise<void>((r) => setImmediate(r));
          active -= 1;
        }),
      ),
    );
    assert.equal(maxActive, 1, "Concurrent calls sharing lockKey must serialize strictly");

    // tryOnly fails fast with 409 LOCK_BUSY while lock is held
    let releaseHolder!: () => void;
    const holderGate = new Promise<void>((r) => {
      releaseHolder = r;
    });
    let holderAcquired!: () => void;
    const entered = new Promise<void>((r) => {
      holderAcquired = r;
    });

    const holder = withDistributedLock(db, "exam:tryonly", async () => {
      holderAcquired();
      await holderGate;
    });
    await entered;
    await assert.rejects(
      () => withDistributedLock(db, "exam:tryonly", async () => "nope", { tryOnly: true }),
      (err: unknown) => (err as { status?: number; code?: string })?.code === "LOCK_BUSY",
    );
    releaseHolder();
    await holder;

    // Pessimistic lock preserves lost-update safety across parallel increments
    await Promise.all(
      Array.from({ length: 5 }, () =>
        withPessimisticLock(db, "counter:hits", async (tx) => {
          const cur = (await tx.query<{ val: number }>("SELECT val FROM p3_counter WHERE id='hits'")).rows[0]!;
          await tx.query("UPDATE p3_counter SET val=$1 WHERE id='hits'", [cur.val + 1]);
        }),
      ),
    );
    const finalVal = (await db.query<{ val: number }>("SELECT val FROM p3_counter WHERE id='hits'")).rows[0]!.val;
    assert.equal(finalVal, 5);
  } finally {
    await db.close();
  }
});

test("Phase 3 Idempotency: parallel duplicate prevention, conflict 409, replay, failure release & live register/feedback", async () => {
  const db = await openDatabase({ name: "phase3-idempotency-pglite" });
  try {
    await migrateIdempotencyStore(db);

    let sideEffects = 0;
    let releaseWork!: () => void;
    const gate = new Promise<void>((r) => {
      releaseWork = r;
    });
    let enteredWork!: () => void;
    const workEntered = new Promise<void>((r) => {
      enteredWork = r;
    });
    const first = executeExternalIdempotent(
      db,
      {
        userId: "user-1",
        scope: "POST:/v1/mock-attempts/:id/submit",
        key: "submit-key-001",
        payload: { answers: { q1: "A" } },
      },
      async () => {
        sideEffects += 1;
        enteredWork();
        await gate;
        return { score: 100 };
      },
    );
    await workEntered;
    const secondPromise = executeExternalIdempotent(
      db,
      {
        userId: "user-1",
        scope: "POST:/v1/mock-attempts/:id/submit",
        key: "submit-key-001",
        payload: { answers: { q1: "A" } },
      },
      async () => {
        sideEffects += 1;
        return { score: 100 };
      },
    );
    await assert.rejects(
      secondPromise,
      (err: unknown) => (err as { code?: string })?.code === "IDEMPOTENCY_IN_PROGRESS",
    );
    releaseWork();
    const firstRes = await first;
    assert.equal(firstRes.replayed, false);
    assert.equal(sideEffects, 1);

    const replayRes = await executeExternalIdempotent(
      db,
      {
        userId: "user-1",
        scope: "POST:/v1/mock-attempts/:id/submit",
        key: "submit-key-001",
        payload: { answers: { q1: "A" } },
      },
      async () => {
        sideEffects += 1;
        return { score: 999 };
      },
    );
    assert.equal(replayRes.replayed, true);
    assert.deepEqual(replayRes.body, { score: 100 });
    assert.equal(sideEffects, 1);

    await assert.rejects(
      () =>
        executeExternalIdempotent(
          db,
          {
            userId: "user-1",
            scope: "POST:/v1/mock-attempts/:id/submit",
            key: "submit-key-001",
            payload: { answers: { q1: "B" } },
          },
          async () => ({ score: 0 }),
        ),
      (err: unknown) => (err as { code?: string })?.code === "IDEMPOTENCY_CONFLICT",
    );

    // Failed execution cleans up in_progress claim so retry can proceed
    await assert.rejects(
      () =>
        executeExternalIdempotent(
          db,
          {
            userId: "user-1",
            scope: "POST:/v1/srs/review",
            key: "fail-then-retry",
            payload: { rating: 3 },
          },
          async () => {
            throw new Error("transient boom");
          },
        ),
      /transient boom/,
    );
    const recovered = await executeExternalIdempotent(
      db,
      {
        userId: "user-1",
        scope: "POST:/v1/srs/review",
        key: "fail-then-retry",
        payload: { rating: 3 },
      },
      async () => ({ ok: true }),
    );
    assert.equal(recovered.replayed, false);

    // TTL pruning
    await db.query(
      `INSERT INTO api_idempotency_keys(user_id, scope, idempotency_key, request_hash, status_code, response_body, state, expires_at)
       VALUES ('u-old', 'POST:/test', 'expired-k', 'hash', 200, '{}'::jsonb, 'completed', now() - interval '1 hour')`,
    );
    const pruned = await pruneExpiredIdempotencyKeys(db, 100);
    assert.ok(pruned >= 1);
  } finally {
    await db.close();
  }

  // Live Identity /v1/auth/register & /v1/feedback idempotency
  const idDb = await openDatabase({ name: "phase3-identity-idemp" });
  const app = await createIdentityApp({ db: idDb, secret: SECRET });
  try {
    const regBody = {
      name: "Idempotent Learner",
      email: `idemp-${randomUUID()}@example.invalid`,
      password: "LongValidPassword!123",
      uiLocale: "vi",
      dateOfBirth: "2001-01-01",
    };
    const r1 = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      headers: { "idempotency-key": "reg-001" },
      payload: regBody,
    });
    assert.equal(r1.statusCode, 201);
    const r2 = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      headers: { "idempotency-key": "reg-001" },
      payload: regBody,
    });
    assert.equal(r2.statusCode, 201);
    assert.equal(r2.headers["x-idempotent-replay"], "true");

    const sessionToken = r1.json().data.sessionToken as string;
    const sess = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
      payload: { token: sessionToken },
    });
    const assertion = signAssertion(sess.json().data.principal, SECRET);

    const fbPayload = {
      requestId: randomUUID(),
      category: "bug",
      message: "Feedback message long enough for validation.",
      pageRef: "/lesson",
    };
    const fb1 = await app.inject({
      method: "POST",
      url: "/v1/feedback",
      headers: { authorization: `Bearer ${assertion}`, "idempotency-key": "fb-key-1" },
      payload: fbPayload,
    });
    assert.equal(fb1.statusCode, 201);
    const fb2 = await app.inject({
      method: "POST",
      url: "/v1/feedback",
      headers: { authorization: `Bearer ${assertion}`, "idempotency-key": "fb-key-1" },
      payload: fbPayload,
    });
    assert.equal(fb2.statusCode, 201);
    assert.equal(fb2.headers["x-idempotent-replay"], "true");
    assert.equal(fb2.json().data.id, fb1.json().data.id);

    const fbConflict = await app.inject({
      method: "POST",
      url: "/v1/feedback",
      headers: { authorization: `Bearer ${assertion}`, "idempotency-key": "fb-key-1" },
      payload: { ...fbPayload, message: "Different feedback message payload here!" },
    });
    assert.equal(fbConflict.statusCode, 409);
  } finally {
    await app.close();
    await idDb.close();
  }
});

test("Phase 3 Transactional Outbox & Compensating Saga Rollback", async () => {
  const db = await openDatabase({ name: "phase3-outbox-saga" });
  try {
    await migrateOutboxStore(db);

    // Rolled-back domain transaction must not persist orphaned outbox event
    await assert.rejects(
      () =>
        db.transaction(async (tx) => {
          await enqueueOutboxEvent(tx, {
            aggregateType: "exam",
            aggregateId: "attempt-1",
            eventType: "exam.completed",
            payload: { score: 95 },
          });
          throw new Error("domain aborted");
        }),
      /domain aborted/,
    );
    const afterAbort = await db.query("SELECT id FROM transactional_outbox");
    assert.equal(afterAbort.rows.length, 0);

    // Committed event dispatches once and transitions terminal failures to dead_letter
    const eventId = await db.transaction((tx) =>
      enqueueOutboxEvent(tx, {
        aggregateType: "exam",
        aggregateId: "attempt-2",
        eventType: "exam.completed",
        payload: { score: 98 },
        maxAttempts: 2,
      }),
    );

    const seen: string[] = [];
    const batch1 = await dispatchOutboxBatch(db, async (ev) => {
      seen.push(ev.id);
    });
    assert.equal(batch1.claimed, 1);
    assert.equal(batch1.dispatched, 1);
    assert.deepEqual(seen, [eventId]);

    const batch2 = await dispatchOutboxBatch(db, async () => {
      throw new Error("should not run twice");
    });
    assert.equal(batch2.claimed, 0);

    // Dead-letter test
    await db.transaction((tx) =>
      enqueueOutboxEvent(tx, {
        aggregateType: "user",
        aggregateId: "u-del",
        eventType: "user.anonymized",
        payload: {},
        maxAttempts: 1,
      }),
    );
    const dlq = await dispatchOutboxBatch(db, async () => {
      throw new Error("downstream unreachable");
    });
    assert.equal(dlq.deadLettered, 1);

    // Compensating Saga runs reverse rollback on downstream failure
    const state = { examSaved: false, rankingDelta: 0, log: [] as string[] };
    await assert.rejects(
      () =>
        executeSaga(
          [
            {
              name: "record-exam-grade",
              execute: async (ctx) => {
                ctx.examSaved = true;
                ctx.log.push("exec:record-exam-grade");
              },
              compensate: async (ctx) => {
                ctx.examSaved = false;
                ctx.log.push("comp:record-exam-grade");
              },
            },
            {
              name: "credit-xp-ranking",
              execute: async (ctx) => {
                ctx.rankingDelta += 50;
                ctx.log.push("exec:credit-xp-ranking");
              },
              compensate: async (ctx) => {
                ctx.rankingDelta -= 50;
                ctx.log.push("comp:credit-xp-ranking");
              },
            },
            {
              name: "publish-analytics",
              execute: async () => {
                throw new Error("analytics down");
              },
            },
          ],
          state,
        ),
      (err: unknown) => {
        assert.ok(err instanceof SagaRollbackError);
        assert.equal(err.failedStep, "publish-analytics");
        assert.deepEqual(err.completedSteps, ["record-exam-grade", "credit-xp-ranking"]);
        assert.deepEqual(err.compensatedSteps, ["credit-xp-ranking", "record-exam-grade"]);
        return true;
      },
    );
    assert.equal(state.examSaved, false);
    assert.equal(state.rankingDelta, 0);
    assert.deepEqual(state.log, [
      "exec:record-exam-grade",
      "exec:credit-xp-ranking",
      "comp:credit-xp-ranking",
      "comp:record-exam-grade",
    ]);
  } finally {
    await db.close();
  }
});
