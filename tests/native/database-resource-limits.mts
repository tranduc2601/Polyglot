import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { openDatabase } from "../../packages/runtime/database.js";

const target = new URL(process.env.DATABASE_RESOURCE_QA_URL!);
assert.equal(target.protocol, "postgresql:");
assert.equal(target.hostname, "127.0.0.1");
assert.equal(target.port, "5451");
assert.match(target.pathname, /^\/resourceqa_[a-f0-9]{12}$/);
const output = resolve(process.argv[2]!);
const evidence: Record<string, unknown> = {
  startedAt: new Date().toISOString(),
  scope:
    "Owned disposable PostgreSQL only; no application identities, provider calls or shared service load",
};
const db = await openDatabase({
  name: "resource-qa",
  postgresUrl: target.href,
});
try {
  assert.equal(db.mode, "postgres");
  await db.exec("CREATE TABLE qa_resource_probe(id INTEGER PRIMARY KEY)");
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.query("INSERT INTO qa_resource_probe VALUES(1)");
      await tx.query("INSERT INTO qa_resource_probe VALUES(1)");
    }),
    { code: "23505" },
  );
  assert.equal(
    (await db.query("SELECT id FROM qa_resource_probe")).rows.length,
    0,
  );
  await db.transaction(async (tx) => {
    await tx.query("INSERT INTO qa_resource_probe VALUES(2)");
  });
  evidence.failedTransaction = {
    sqlState: "23505",
    partialWritesRolledBack: true,
    nextTransactionCommitted: true,
  };

  const timeout = (
    await db.query<{ statement_timeout: string }>("SHOW statement_timeout")
  ).rows[0]!.statement_timeout;
  assert.equal(timeout, "10s");
  const started = performance.now();
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec("INSERT INTO qa_resource_probe VALUES(3)");
      await tx.query("SELECT pg_sleep(12)");
    }),
    { code: "57014" },
  );
  const elapsedMs = performance.now() - started;
  assert.ok(
    elapsedMs >= 9500,
    "Observe configured server timeout rather than an unrelated immediate failure",
  );
  assert.deepEqual(
    (await db.query("SELECT id FROM qa_resource_probe ORDER BY id")).rows,
    [{ id: 2 }],
  );
  assert.equal(
    (await db.query<{ ok: number }>("SELECT 1 AS ok")).rows[0]!.ok,
    1,
  );
  evidence.statementTimeout = {
    configured: timeout,
    sqlState: "57014",
    elapsedMs,
    transactionWriteRolledBack: true,
    followingQuerySucceeded: true,
  };

  let release!: () => void, ready!: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  const allReady = new Promise<void>((done) => {
    ready = done;
  });
  const backendPids = new Set<number>();
  let entered = 0;
  const holders = Array.from({ length: 10 }, () =>
    db.transaction(async (tx) => {
      const pid = (
        await tx.query<{ pid: number }>("SELECT pg_backend_pid() AS pid")
      ).rows[0]!.pid;
      backendPids.add(pid);
      entered++;
      if (entered === 10) ready();
      await gate;
    }),
  );
  const settled = Promise.allSettled(holders);
  let guard: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      allReady,
      new Promise<never>((_, reject) => {
        guard = setTimeout(
          () =>
            reject(new Error("Ten fixture connections did not become ready")),
          7500,
        );
      }),
    ]);
    clearTimeout(guard);
    assert.equal(backendPids.size, 10);
    const admissionStarted = performance.now();
    await assert.rejects(
      db.query("INSERT INTO qa_resource_probe VALUES(999)"),
      /timeout.*connect|connection.*timeout/i,
    );
    const admissionElapsedMs = performance.now() - admissionStarted;
    assert.ok(admissionElapsedMs >= 4500);
    evidence.poolAdmission = {
      activeFixtureTransactions: 10,
      distinctConnections: backendPids.size,
      configuredAcquireTimeoutMs: 5000,
      observedAcquireTimeoutMs: admissionElapsedMs,
    };
  } finally {
    clearTimeout(guard);
    release();
    assert.ok((await settled).every((result) => result.status === "fulfilled"));
  }
  assert.deepEqual(
    (await db.query("SELECT id FROM qa_resource_probe ORDER BY id")).rows,
    [{ id: 2 }],
  );
  await db.query("INSERT INTO qa_resource_probe VALUES(999)");
  assert.deepEqual(
    (await db.query("SELECT id FROM qa_resource_probe ORDER BY id")).rows,
    [{ id: 2 }, { id: 999 }],
  );
  evidence.poolRecovered = {
    timedOutQueuedWriteNeverExecuted: true,
    releasedConnectionsReusable: true,
  };
  evidence.status = "passed";
} finally {
  await db.close();
  evidence.finishedAt = new Date().toISOString();
  writeFileSync(output, JSON.stringify(evidence, null, 2) + "\n", {
    flag: "wx",
  });
  console.log(JSON.stringify(evidence));
}
