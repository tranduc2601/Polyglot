import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import {
  createReadWriteRouter,
  isReadOnlySql,
  openDatabase,
  parseReadReplicaUrls,
  type Database,
} from "../packages/runtime/database.js";
import {
  createEncryptionKeyRing,
  decryptBuffer,
} from "../packages/runtime/crypto-at-rest.js";
import {
  buildMonthlyPartitionDdl,
  ensureUpcomingMonthlyPartitions,
  migrateAppendOnlyTable,
  monthPartitionBounds,
} from "../packages/runtime/partitioning.js";
import {
  createConsistentHashShardRouter,
  createShardRouterFromEnv,
} from "../packages/runtime/sharding.js";
import { createLeaderElector } from "../packages/runtime/leader-election.js";
import {
  backupPgliteSnapshot,
  runDbBackupCli,
  verifyChecksumSidecar,
  writeChecksumSidecar,
} from "../scripts/db-backup.mjs";
import {
  restorePgliteSnapshot,
  verifyAndLoadBackup,
} from "../scripts/db-restore.mjs";

const BACKUP_KEY = randomBytes(32).toString("hex");

test("Phase 4 Read Replicas & Failover: round-robin read routing, write isolation, and automatic primary fallback", async () => {
  assert.deepEqual(
    parseReadReplicaUrls("postgresql://ro1/db , postgresql://ro2/db, postgresql://ro1/db "),
    ["postgresql://ro1/db", "postgresql://ro2/db"],
  );
  assert.equal(isReadOnlySql("SELECT id FROM users"), true);
  assert.equal(isReadOnlySql("WITH cte AS (SELECT 1) SELECT * FROM cte"), true);
  assert.equal(isReadOnlySql("SELECT * FROM users FOR UPDATE"), false);
  assert.equal(isReadOnlySql("UPDATE users SET name='x'"), false);

  let clock = 10_000;
  let primaryHits = 0;
  let r1Hits = 0;
  let r2Hits = 0;
  let r1Down = false;
  let failoversLogged = 0;

  const router = createReadWriteRouter({
    primary: {
      async query<T>() {
        primaryHits += 1;
        return { rows: [{ src: "primary" } as T], rowCount: 1 };
      },
    },
    replicas: [
      {
        async query<T>() {
          r1Hits += 1;
          if (r1Down) throw new Error("replica-1 connection refused");
          return { rows: [{ src: "r1" } as T], rowCount: 1 };
        },
      },
      {
        async query<T>() {
          r2Hits += 1;
          return { rows: [{ src: "r2" } as T], rowCount: 1 };
        },
      },
    ],
    cooldownMs: 30_000,
    now: () => clock,
    onFailover: () => {
      failoversLogged += 1;
    },
  });

  // Round-robin across healthy replicas for reads
  assert.equal((await router.queryRead<{ src: string }>("SELECT 1")).rows[0]!.src, "r1");
  assert.equal((await router.queryRead<{ src: string }>("SELECT 1")).rows[0]!.src, "r2");
  // Row-locked or mutating queries go strictly to primary
  assert.equal((await router.queryRead<{ src: string }>("SELECT 1 FOR UPDATE")).rows[0]!.src, "primary");
  assert.equal((await router.queryRead<{ src: string }>("INSERT INTO t VALUES (1)")).rows[0]!.src, "primary");
  assert.equal(primaryHits, 2);

  // Replica 1 goes down -> fails over to r2 transparently and cools down r1
  r1Down = true;
  assert.equal((await router.queryRead<{ src: string }>("SELECT 1")).rows[0]!.src, "r2");
  assert.equal(failoversLogged, 1);
  assert.equal(router.stats().healthy, 1);

  // Next read skips cooled-down r1 and stays on healthy r2
  assert.equal((await router.queryRead<{ src: string }>("SELECT 1")).rows[0]!.src, "r2");

  // Once cooldown expires and r1 comes back, r1 returns to rotation
  r1Down = false;
  clock += 31_000;
  assert.equal(router.stats().healthy, 2);

  // Zero-replica mode goes straight to primary
  let soloPrimary = 0;
  const solo = createReadWriteRouter({
    primary: {
      async query<T>() {
        soloPrimary += 1;
        return { rows: [{ src: "solo" } as T], rowCount: 1 };
      },
    },
    replicas: [],
  });
  assert.equal((await solo.queryRead<{ src: string }>("SELECT 1")).rows[0]!.src, "solo");
  assert.equal(solo.stats().configured, 0);
  assert.equal(soloPrimary, 1);
});

test("Phase 4 Backups & Disaster Recovery: SHA-256 checksums, AES-256-GCM encryption interoperability & PGlite restore", async () => {
  const dry = await runDbBackupCli(["--mode=postgres", "--encrypt", "--dry-run"]);
  assert.equal(dry.dryRun, true);
  assert.equal(Array.isArray(dry.targets), true);

  const dir = mkdtempSync(join(tmpdir(), "polyglot-p4-backup-"));
  const srcDb = await openDatabase({ name: "phase4-backup-src" });
  const dstDb = await openDatabase({ name: "phase4-backup-dst" });

  try {
    const ddl = `
      CREATE TABLE notes_bak (id UUID PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE scores_bak (id UUID PRIMARY KEY, score INTEGER NOT NULL);
    `;
    await srcDb.exec(ddl);
    await dstDb.exec(ddl);

    const n1 = randomUUID();
    const s1 = randomUUID();
    await srcDb.query("INSERT INTO notes_bak(id, body) VALUES ($1, $2)", [n1, "Encrypted snapshot test"]);
    await srcDb.query("INSERT INTO scores_bak(id, score) VALUES ($1, $2)", [s1, 97]);

    const encPath = join(dir, "learning.snapshot.json.enc");
    const manifest = await backupPgliteSnapshot(srcDb, encPath, {
      encryptKey: BACKUP_KEY,
      aad: "backup:learning",
    });
    assert.equal(manifest.encrypted, true);
    assert.equal(manifest.tableCount, 2);

    // Cross-module compatibility: runtime decryptBuffer decrypts scripts/db-backup.mjs output
    const ring = createEncryptionKeyRing({ activeKeyId: "v1", keys: { v1: BACKUP_KEY } });
    const rawFile = readFileSync(encPath);
    const decodedJson = JSON.parse(decryptBuffer(rawFile, ring, "backup:learning").toString("utf8"));
    assert.equal(decodedJson.format, "polyglot-pglite-snapshot-v1");

    // Full checksum + decrypt + PGlite transactional restore
    const restoreRes = await restorePgliteSnapshot(dstDb, encPath, {
      decryptKey: BACKUP_KEY,
      aad: "backup:learning",
    });
    assert.equal(restoreRes.ok, true);
    assert.equal(restoreRes.restoredCounts.notes_bak, 1);
    assert.equal(restoreRes.restoredCounts.scores_bak, 1);
    const restoredNote = (await dstDb.query<{ body: string }>("SELECT body FROM notes_bak WHERE id=$1", [n1])).rows[0];
    assert.equal(restoredNote?.body, "Encrypted snapshot test");

    // Tampered file triggers CHECKSUM_MISMATCH before decryption
    const tampered = Buffer.from(rawFile);
    const lastIdx = tampered.length - 1;
    tampered[lastIdx] = (tampered[lastIdx] ?? 0) ^ 0xff;
    writeFileSync(encPath, tampered);
    assert.throws(() => verifyChecksumSidecar(encPath), /CHECKSUM_MISMATCH/);

    // Even if sidecar is recomputed, AES-256-GCM authentication tag rejects tampering
    writeChecksumSidecar(encPath);
    assert.throws(
      () => verifyAndLoadBackup(encPath, { decryptKey: BACKUP_KEY, aad: "backup:learning" }),
      /Unsupported state or unable to authenticate|DECRYPTION_FAILED/,
    );
  } finally {
    await srcDb.close();
    await dstDb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Phase 4 Partitioning: monthly PG18 DDL generation and transparent PGlite fallback", async () => {
  const bounds = monthPartitionBounds(2026, 12);
  assert.equal(bounds.suffix, "2026_12");
  assert.equal(bounds.fromIso, "2026-12-01T00:00:00.000Z");
  assert.equal(bounds.toIso, "2027-01-01T00:00:00.000Z");

  assert.match(
    buildMonthlyPartitionDdl("security_events", 2026, 12),
    /CREATE TABLE IF NOT EXISTS security_events_2026_12 PARTITION OF security_events FOR VALUES FROM \('2026-12-01T00:00:00.000Z'\) TO \('2027-01-01T00:00:00.000Z'\);/,
  );
  assert.throws(() => buildMonthlyPartitionDdl("bad-table!", 2026, 12), /Invalid partition table/);

  // Real PGlite fallback creates flat table cleanly
  const db = await openDatabase({ name: "phase4-partition-pglite" });
  try {
    await migrateAppendOnlyTable(db, {
      version: "p4-events-001",
      tableName: "audit_events_p4",
      columnsSql: "id UUID PRIMARY KEY, payload TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()",
      monthsAhead: 2,
      now: new Date("2026-12-05T00:00:00.000Z"),
    });
    const prep = await ensureUpcomingMonthlyPartitions(db, "audit_events_p4", { monthsAhead: 2 });
    assert.equal(prep.mode, "non_partitioned");
    await db.query("INSERT INTO audit_events_p4(id, payload) VALUES ($1, $2)", [randomUUID(), "ok"]);
    assert.equal((await db.query("SELECT id FROM audit_events_p4")).rows.length, 1);
  } finally {
    await db.close();
  }

  // Simulated PostgreSQL mode emits declarative PARTITION BY RANGE + pre-created partitions
  const pgDdlStatements: string[] = [];
  const fakePgDb = {
    mode: "postgres",
    async migrate(_ver: string, sql: string) {
      pgDdlStatements.push(sql);
    },
    async exec(sql: string) {
      pgDdlStatements.push(sql);
    },
  } as unknown as Database;

  await migrateAppendOnlyTable(fakePgDb, {
    version: "p4-pg-events-001",
    tableName: "audit_events_pg",
    columnsSql: "id UUID NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (id, created_at)",
    monthsAhead: 1,
    now: new Date("2026-12-05T00:00:00.000Z"),
  });
  assert.match(pgDdlStatements[0]!, /PARTITION BY RANGE \(created_at\)/);
  assert.match(pgDdlStatements[0]!, /audit_events_pg_2026_12 PARTITION OF audit_events_pg/);
  assert.match(pgDdlStatements[0]!, /audit_events_pg_2027_01 PARTITION OF audit_events_pg/);
  assert.match(pgDdlStatements[0]!, /audit_events_pg_default PARTITION OF audit_events_pg DEFAULT/);

  const pgRoll = await ensureUpcomingMonthlyPartitions(fakePgDb, "audit_events_pg", {
    monthsAhead: 1,
    now: new Date("2026-12-05T00:00:00.000Z"),
  });
  assert.equal(pgRoll.mode, "partitioned");
  assert.deepEqual(pgRoll.ensured, ["audit_events_pg_2026_12", "audit_events_pg_2027_01"]);
});

test("Phase 4 Sharding: single-shard zero-overhead default and deterministic consistent-hash distribution", () => {
  const single = createShardRouterFromEnv({});
  assert.equal(single.isSingleShard(), true);
  assert.equal(single.shardCount(), 1);
  assert.equal(single.route("user-123"), "primary");

  const ring3 = createConsistentHashShardRouter(["shard-a", "shard-b", "shard-c"]);
  const ring4 = createConsistentHashShardRouter(["shard-a", "shard-b", "shard-c", "shard-d"]);
  assert.equal(ring3.isSingleShard(), false);

  const counts = new Map<string, number>();
  let moved = 0;
  for (let i = 0; i < 300; i++) {
    const key = `user-${i}`;
    const s3 = ring3.route(key);
    assert.equal(s3, ring3.route(key), "Consistent-hash routing must be deterministic");
    counts.set(s3, (counts.get(s3) ?? 0) + 1);
    if (ring4.route(key) !== s3) moved += 1;
  }
  assert.equal(counts.size, 3, "All 3 shards should receive keys");
  assert.ok(moved < 150, `Consistent hashing should minimize remapping on expansion (moved=${moved}/300)`);
});

test("Phase 4 Leader Election: mutual exclusion, lease renewal, TTL expiry takeover & step-down", async () => {
  const db = await openDatabase({ name: "phase4-leader-pglite" });
  try {
    const workerA = createLeaderElector(db, {
      leaseName: "outbox-dispatcher",
      holderId: "worker-A",
      ttlMs: 5000,
    });
    const workerB = createLeaderElector(db, {
      leaseName: "outbox-dispatcher",
      holderId: "worker-B",
      ttlMs: 5000,
    });

    const acqA = await workerA.tryAcquire(10_000);
    assert.equal(acqA.acquired, true);
    assert.equal(acqA.fencingToken, 1);
    assert.equal(workerA.isLeader(), true);

    const acqB = await workerB.tryAcquire(12_000);
    assert.equal(acqB.acquired, false);
    assert.equal(acqB.holderId, "worker-A");

    assert.equal(await workerA.renew(13_000), true);
    assert.equal(workerA.currentToken(), 1);

    // After workerA lease expires (13_000 + 5_000 = 18_000), workerB steals with higher fencing token
    const stealB = await workerB.tryAcquire(20_000);
    assert.equal(stealB.acquired, true);
    assert.equal(stealB.holderId, "worker-B");
    assert.equal(stealB.fencingToken, 2);

    assert.equal(await workerA.renew(20_500), false);
    assert.equal(workerA.isLeader(), false);

    // Graceful stepDown allows immediate takeover without waiting for TTL
    await workerB.stepDown();
    assert.equal(workerB.isLeader(), false);

    const retakeA = await workerA.start();
    assert.equal(retakeA.acquired, true);
    await workerA.stop();
    assert.equal(workerA.isLeader(), false);
  } finally {
    await db.close();
  }
});
