import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CONCURRENT_INDEX_GROUPS } from "../scripts/apply-indexes-concurrently.mjs";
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
