import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  CONCURRENT_INDEX_GROUPS,
  HOT_TABLE_STORAGE_TUNING,
} from "../scripts/apply-indexes-concurrently.mjs";
import { runMigrationsCli } from "../scripts/migrate.mjs";
import { openDatabase } from "../packages/runtime/database.js";
import { createCommunityRepository } from "../apps/community/repository.js";
import { DOMAIN_DATABASES, runScheduledBackup } from "../scripts/scheduled-backup.mjs";
import { encryptBackupBuffer, writeChecksumSidecar } from "../scripts/db-backup.mjs";
import { runDbRestoreCli, verifyAndLoadBackup } from "../scripts/db-restore.mjs";

test("D-21: scheduled-backup dumps domain databases before identity", async () => {
  assert.deepEqual(DOMAIN_DATABASES, ["learning", "community", "tutor", "identity"]);
  const report = await runScheduledBackup(["--dry-run", "--keep-days=14"]);
  assert.equal(report.ok, true);
  assert.equal(report.dryRun, true);
  assert.deepEqual(
    report.targets?.map((t: { database: string }) => t.database),
    ["learning", "community", "tutor", "identity"],
  );
});

test("D-15: db-restore decrypts backups encrypted under DATA_ENCRYPTION_KEY_PREVIOUS and _FILE after rotation", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "polyglot-d15-"));
  const oldKey = "old-backup-rotation-key-material-32chars-v1";
  const newKey = "new-backup-rotation-key-material-32chars-v2";
  const prevPrimary = process.env.DATA_ENCRYPTION_KEY;
  const prevOld = process.env.DATA_ENCRYPTION_KEY_PREVIOUS;
  const prevOldFile = process.env.DATA_ENCRYPTION_KEY_PREVIOUS_FILE;
  try {
    const payload = Buffer.from(JSON.stringify({ ok: true, rotated: true }), "utf8");
    const encFile = path.join(tmpDir, "learning.dump.enc");
    fs.writeFileSync(encFile, encryptBackupBuffer(payload, oldKey, "v1", "backup:learning"));
    writeChecksumSidecar(encFile);

    const loadedDirect = verifyAndLoadBackup(encFile, {
      decryptKey: newKey,
      previousDecryptKey: oldKey,
      aad: "backup:learning",
    });
    assert.equal(loadedDirect.encrypted, true);
    assert.equal(loadedDirect.decryptedWithPreviousKey, true);
    assert.equal(loadedDirect.data.toString("utf8"), payload.toString("utf8"));

    const oldKeyFile = path.join(tmpDir, "prev.key");
    fs.writeFileSync(oldKeyFile, `${oldKey}\n`, "utf8");
    process.env.DATA_ENCRYPTION_KEY = newKey;
    delete process.env.DATA_ENCRYPTION_KEY_PREVIOUS;
    process.env.DATA_ENCRYPTION_KEY_PREVIOUS_FILE = oldKeyFile;

    const cliResult = await runDbRestoreCli([
      `--file=${encFile}`,
      "--database=learning",
      "--verify-only",
    ]);
    assert.equal(cliResult.ok, true);
    assert.equal(cliResult.verifiedOnly, true);
    assert.equal(cliResult.encrypted, true);
    assert.equal(cliResult.bytes, payload.length);

    assert.throws(() =>
      verifyAndLoadBackup(encFile, {
        decryptKey: newKey,
        previousDecryptKey: "",
        aad: "backup:learning",
      }),
    );
  } finally {
    if (prevPrimary === undefined) delete process.env.DATA_ENCRYPTION_KEY;
    else process.env.DATA_ENCRYPTION_KEY = prevPrimary;
    if (prevOld === undefined) delete process.env.DATA_ENCRYPTION_KEY_PREVIOUS;
    else process.env.DATA_ENCRYPTION_KEY_PREVIOUS = prevOld;
    if (prevOldFile === undefined) delete process.env.DATA_ENCRYPTION_KEY_PREVIOUS_FILE;
    else process.env.DATA_ENCRYPTION_KEY_PREVIOUS_FILE = prevOldFile;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("D-06: apply-indexes-concurrently covers all 4 domains with CONCURRENTLY IF NOT EXISTS and zero missing non-constraint indexes", () => {
  const domains = Object.keys(CONCURRENT_INDEX_GROUPS).sort();
  assert.deepEqual(domains, ["community", "identity", "learning", "tutor"]);

  const coveredNames = new Set<string>();
  for (const [domain, stmts] of Object.entries(CONCURRENT_INDEX_GROUPS)) {
    assert.ok(stmts.length > 0, `${domain} must have concurrent indexes`);
    for (const sql of stmts) {
      assert.ok(
        sql.startsWith("CREATE INDEX CONCURRENTLY IF NOT EXISTS "),
        `Invalid index statement in ${domain}: ${sql}`,
      );
      const m = /^CREATE INDEX CONCURRENTLY IF NOT EXISTS ([a-zA-Z0-9_]+) ON [a-zA-Z0-9_]+\(/i.exec(sql);
      assert.ok(m, `Malformed index DDL in ${domain}: ${sql}`);
      coveredNames.add(m[1]!.toLowerCase());
    }
  }

  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (entry.name.endsWith(".ts")) out.push(full);
    }
    return out;
  };

  const missing: string[] = [];
  for (const root of ["apps/identity", "apps/learning", "apps/community", "apps/tutor", "packages/runtime"]) {
    for (const file of walk(root)) {
      const src = fs.readFileSync(file, "utf8");
      const re = /CREATE\s+(UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s+ON\s+/gi;
      let match: RegExpExecArray | null;
      while ((match = re.exec(src)) !== null) {
        if (match[1]) continue;
        const name = match[2]!.toLowerCase();
        if (!coveredNames.has(name)) {
          missing.push(`${file}: ${match[2]}`);
        }
      }
    }
  }
  assert.deepEqual(missing, [], `Missing non-constraint indexes in CONCURRENT_INDEX_GROUPS:\n${missing.join("\n")}`);
});

test("D-16: ranked_results has settled_at and immutable_ranked_result blocks UPDATE/DELETE while allowing erasure anonymization", async () => {
  const db = await openDatabase({ name: "d16-ranked-results" });
  try {
    const repo = await createCommunityRepository(db);
    const matchId = randomUUID();
    const userId = randomUUID();
    const peerId = randomUUID();
    const tombstoneId = randomUUID();
    await db.query(
      "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,'ranked','en','finished','[]'::jsonb,now())",
      [matchId, userId, peerId],
    );
    await db.query(
      "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,'en','foundation-v1',92,3)",
      [matchId, userId],
    );

    const inserted = (
      await db.query<{ settled_at: Date }>(
        "SELECT settled_at FROM ranked_results WHERE match_id=$1 AND user_id=$2",
        [matchId, userId],
      )
    ).rows[0];
    assert.ok(inserted?.settled_at instanceof Date);

    await assert.rejects(
      () =>
        db.query("UPDATE ranked_results SET score=999 WHERE match_id=$1 AND user_id=$2", [
          matchId,
          userId,
        ]),
      /Ranked results are immutable/,
    );
    await assert.rejects(
      () =>
        db.query("UPDATE ranked_results SET user_id=$3 WHERE match_id=$1 AND user_id=$2", [
          matchId,
          userId,
          tombstoneId,
        ]),
      /Ranked results are immutable/,
    );
    await assert.rejects(
      () =>
        db.query("DELETE FROM ranked_results WHERE match_id=$1 AND user_id=$2", [
          matchId,
          userId,
        ]),
      /Ranked results are immutable/,
    );

    const erased = await repo.eraseUserData(userId, tombstoneId);
    assert.equal(erased.erased, true);
    const anonRows = (
      await db.query<{ user_id: string; score: number; points: number }>(
        "SELECT user_id, score, points FROM ranked_results WHERE match_id=$1",
        [matchId],
      )
    ).rows;
    assert.equal(anonRows.length, 1);
    assert.equal(anonRows[0]!.user_id, tombstoneId);
    assert.equal(anonRows[0]!.score, 92);
    assert.equal(anonRows[0]!.points, 3);
  } finally {
    await db.close();
  }
});

test("D-10: scripts/migrate.mjs --migrate-only runs cleanly on ephemeral PGlite DBs without starting HTTP listeners", async () => {
  const saved = {
    IDENTITY_DATABASE_URL: process.env.IDENTITY_DATABASE_URL,
    LEARNING_DATABASE_URL: process.env.LEARNING_DATABASE_URL,
    COMMUNITY_DATABASE_URL: process.env.COMMUNITY_DATABASE_URL,
    TUTOR_DATABASE_URL: process.env.TUTOR_DATABASE_URL,
  };
  delete process.env.IDENTITY_DATABASE_URL;
  delete process.env.LEARNING_DATABASE_URL;
  delete process.env.COMMUNITY_DATABASE_URL;
  delete process.env.TUTOR_DATABASE_URL;
  try {
    const result = await runMigrationsCli(["--migrate-only"]);
    assert.equal(result.ok, true);
    assert.equal(result.dryRun, false);
    assert.equal(result.migrateOnly, true);
    assert.equal(result.services.length, 4);
    for (const svc of result.services) {
      assert.equal(svc.mode, "migrated");
      assert.equal(svc.dbMode, "embedded");
      assert.ok((svc.appliedCount ?? 0) > 0, `${svc.service} must apply migrations`);
      assert.ok(svc.latestVersion, `${svc.service} must report latestVersion`);
    }
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("D-07 & D-19: HOT_TABLE_STORAGE_TUNING targets 4 hot JSONB tables with fillfactor=80 and D-07 FK indexes are registered", () => {
  assert.equal(HOT_TABLE_STORAGE_TUNING.length, 4);
  const expectedTables = [
    "learning_attempts",
    "learning_mock_attempts",
    "learning_srs_cards",
    "learning_recommender_policy",
  ];
  assert.deepEqual(
    HOT_TABLE_STORAGE_TUNING.map((t) => t.table),
    expectedTables,
  );
  const learningSchemaDoc = fs.readFileSync(
    path.join(process.cwd(), "docs", "architecture", "data", "schema", "learning.md"),
    "utf8",
  );
  for (const item of HOT_TABLE_STORAGE_TUNING) {
    assert.equal(item.service, "learning");
    assert.ok(learningSchemaDoc.includes(`### \`${item.table}\``), `Table missing in schema doc: ${item.table}`);
    assert.match(
      item.sql,
      new RegExp(
        `^ALTER TABLE ${item.table} SET \\(fillfactor = 80, autovacuum_vacuum_scale_factor = 0\\.05\\)$`,
      ),
    );
  }

  const identityIdx = CONCURRENT_INDEX_GROUPS.identity.join("\n");
  assert.ok(identityIdx.includes("refresh_token_families_session_idx ON refresh_token_families(session_id)"));
  assert.ok(identityIdx.includes("refresh_token_families_user_idx ON refresh_token_families(user_id)"));

  const learningIdx = CONCURRENT_INDEX_GROUPS.learning.join("\n");
  for (const expectedIdx of [
    "daily_credits_activity_idx ON daily_credits(activity_id)",
    "learning_mock_issue_commands_attempt_idx ON learning_mock_issue_commands(attempt_id)",
    "learning_placement_evidence_commands_attempt_idx ON learning_placement_evidence_commands(attempt_id)",
    "enrollments_course_idx ON enrollments(course_id)",
    "courses_language_idx ON courses(language)",
  ]) {
    assert.ok(learningIdx.includes(expectedIdx), `Missing D-07 FK index: ${expectedIdx}`);
  }
});
