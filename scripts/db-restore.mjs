import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";
import { decryptBackupBuffer, verifyChecksumSidecar } from "./db-backup.mjs";

const IDENT_RE = /^[a-z_][a-z0-9_]{0,62}$/i;

function assertIdent(name) {
  if (!IDENT_RE.test(name)) throw new Error(`Invalid SQL identifier: ${name}`);
  return name;
}

/** Verifies `.sha256` sidecar and optionally decrypts `PGENC1\0` backup file. */
export function verifyAndLoadBackup(filePath, options = {}) {
  const { sha256 } = verifyChecksumSidecar(filePath);
  const raw = readFileSync(filePath);
  const isEncrypted = raw.subarray(0, 7).toString("ascii") === "PGENC1\0";
  if (isEncrypted) {
    if (!options.decryptKey) {
      throw new Error("Encrypted backup requires decryptKey / DATA_ENCRYPTION_KEY.");
    }
    return {
      sha256,
      encrypted: true,
      data: decryptBackupBuffer(raw, options.decryptKey, options.aad),
    };
  }
  return { sha256, encrypted: false, data: raw };
}

/** Verifies checksum/encryption and restores a PGlite table snapshot transactionally. */
export async function restorePgliteSnapshot(db, filePath, options = {}) {
  const loaded = verifyAndLoadBackup(filePath, options);
  const parsed = JSON.parse(loaded.data.toString("utf8"));
  if (parsed?.format !== "polyglot-pglite-snapshot-v1" || !Array.isArray(parsed.tables)) {
    throw new Error("Invalid PGlite snapshot payload.");
  }

  const restoredCounts = {};
  await db.transaction(async (tx) => {
    for (const tblEntry of parsed.tables) {
      const table = assertIdent(tblEntry.name);
      await tx.query('DELETE FROM "' + table + '"');
      for (const row of tblEntry.rows ?? []) {
        const cols = Object.keys(row).map(assertIdent);
        if (cols.length === 0) continue;
        const colList = cols.map((c) => '"' + c + '"').join(", ");
        const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(", ");
        const vals = cols.map((c) => row[c]);
        await tx.query(
          'INSERT INTO "' + table + '" (' + colList + ") VALUES (" + placeholders + ")",
          vals,
        );
      }
      restoredCounts[table] = (tblEntry.rows ?? []).length;
    }
  });

  return {
    ok: true,
    sha256: loaded.sha256,
    encrypted: loaded.encrypted,
    restoredCounts,
  };
}

function parseFlag(args, prefix, fallback) {
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

export async function runDbRestoreCli(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const filePath = resolve(parseFlag(args, "--file=", ""));
  const database = parseFlag(args, "--database=", "");
  const verifyOnly = args.includes("--verify-only");
  const dryRun = args.includes("--dry-run");
  if (!parseFlag(args, "--file=", "")) {
    throw new Error("--file=<backup-file> is required.");
  }

  const keyFile = process.env.DATA_ENCRYPTION_KEY_FILE?.trim();
  const decryptKey =
    (keyFile && existsSync(keyFile) ? readFileSync(keyFile, "utf8").trim() : process.env.DATA_ENCRYPTION_KEY?.trim()) ||
    undefined;

  if (dryRun) {
    return { ok: true, dryRun: true, filePath, database: database || null, verifyOnly };
  }

  const loaded = verifyAndLoadBackup(filePath, {
    decryptKey,
    aad: database ? `backup:${database}` : undefined,
  });
  if (verifyOnly) {
    return {
      ok: true,
      verifiedOnly: true,
      filePath,
      sha256: loaded.sha256,
      encrypted: loaded.encrypted,
      bytes: loaded.data.length,
    };
  }

  if (!database || !/^[a-z0-9_]+$/i.test(database)) {
    throw new Error("--database=<target_db> is required for restore.");
  }
  const container = process.env.POSTGRES_CONTAINER || "polyglot-local-postgres-1";
  const tmpDump = `${filePath}.verified.tmp`;
  const remote = `/tmp/restore-${basename(filePath)}-${Date.now()}.dump`;
  writeFileSync(tmpDump, loaded.data);
  try {
    execFileSync("docker", ["cp", tmpDump, `${container}:${remote}`], {
      encoding: "utf8",
      windowsHide: true,
    });
    execFileSync(
      "docker",
      ["exec", container, "pg_restore", "-U", "postgres", "--clean", "--if-exists", "--no-owner", "--exit-on-error", "-d", database, remote],
      { encoding: "utf8", windowsHide: true },
    );
  } finally {
    try { unlinkSync(tmpDump); } catch {}
    try {
      execFileSync("docker", ["exec", container, "rm", "-f", "--", remote], {
        encoding: "utf8",
        windowsHide: true,
      });
    } catch {}
  }

  return {
    ok: true,
    restoredDatabase: database,
    sha256: loaded.sha256,
    encrypted: loaded.encrypted,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await runDbRestoreCli();
  console.log(JSON.stringify(result, null, 2));
}
