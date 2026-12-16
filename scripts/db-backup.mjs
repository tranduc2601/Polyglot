import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { DOMAIN_DATABASES, pruneOldBackups } from "./scheduled-backup.mjs";

const BINARY_MAGIC = Buffer.from("PGENC1\0", "ascii");
const IDENT_RE = /^[a-z_][a-z0-9_]{0,62}$/i;

function normalizeKeyId(kid = "v1") {
  const cleaned = String(kid).trim() || "v1";
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(cleaned)) {
    throw new Error(`Invalid backup encryption key ID: ${kid}`);
  }
  return cleaned;
}

function deriveBackupAesKey(rawSecret, kid = "v1") {
  const trimmed = String(rawSecret).trim();
  if (/^[0-9a-f]{64}$/i.test(trimmed)) return Buffer.from(trimmed, "hex");
  if (/^[A-Za-z0-9_-]{43,44}$/.test(trimmed)) {
    const decoded = Buffer.from(trimmed, "base64url");
    if (decoded.length === 32) return decoded;
  }
  if (trimmed.length < 16) {
    throw new Error("Backup encryption key must be at least 16 characters.");
  }
  return Buffer.from(
    hkdfSync("sha256", Buffer.from(trimmed, "utf8"), "polyglot-at-rest-v1", normalizeKeyId(kid), 32),
  );
}

/** Encrypts backup payloads using the same `PGENC1\0` AES-256-GCM format as `crypto-at-rest.ts`. */
export function encryptBackupBuffer(plaintext, rawKey, kid = "v1", aad) {
  const safeKid = normalizeKeyId(kid);
  const key = deriveBackupAesKey(rawKey, safeKid);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  if (aad !== undefined) cipher.setAAD(Buffer.from(aad, "utf8"));
  const ct = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const header = Buffer.from(
    JSON.stringify({ kid: safeKid, iv: iv.toString("base64url"), tag: tag.toString("base64url") }),
    "utf8",
  );
  const len = Buffer.allocUnsafe(2);
  len.writeUInt16BE(header.length, 0);
  return Buffer.concat([BINARY_MAGIC, len, header, ct]);
}

/** Decrypts a `PGENC1\0` AES-256-GCM encrypted backup buffer and verifies integrity tag. */
export function decryptBackupBuffer(payload, rawKey, aad) {
  if (
    payload.length < BINARY_MAGIC.length + 2 ||
    !payload.subarray(0, BINARY_MAGIC.length).equals(BINARY_MAGIC)
  ) {
    throw new Error("DECRYPTION_FAILED: Invalid binary backup magic header.");
  }
  const headerLen = payload.readUInt16BE(BINARY_MAGIC.length);
  const headerStart = BINARY_MAGIC.length + 2;
  const headerEnd = headerStart + headerLen;
  if (headerLen === 0 || headerEnd > payload.length) {
    throw new Error("DECRYPTION_FAILED: Corrupt encrypted header length.");
  }
  const meta = JSON.parse(payload.subarray(headerStart, headerEnd).toString("utf8"));
  if (!meta.kid || !meta.iv || !meta.tag) {
    throw new Error("DECRYPTION_FAILED: Missing encryption metadata.");
  }
  const key = deriveBackupAesKey(rawKey, meta.kid);
  const iv = Buffer.from(meta.iv, "base64url");
  const tag = Buffer.from(meta.tag, "base64url");
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error("DECRYPTION_FAILED: Invalid IV or GCM tag size.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  if (aad !== undefined) decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(payload.subarray(headerEnd)), decipher.final()]);
}

export function writeChecksumSidecar(filePath) {
  const bytes = readFileSync(filePath);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const shaPath = `${filePath}.sha256`;
  writeFileSync(shaPath, `${sha256}  ${basename(filePath)}\n`, "utf8");
  return { sha256, shaPath, bytes: bytes.length };
}

export function verifyChecksumSidecar(filePath) {
  const shaPath = `${filePath}.sha256`;
  if (!existsSync(shaPath)) {
    throw new Error(`Checksum sidecar missing: ${shaPath}`);
  }
  const expected = readFileSync(shaPath, "utf8").trim().split(/\s+/)[0];
  const actual = createHash("sha256").update(readFileSync(filePath)).digest("hex");
  if (!expected || expected.toLowerCase() !== actual.toLowerCase()) {
    throw new Error(`CHECKSUM_MISMATCH: ${filePath} expected=${expected} actual=${actual}`);
  }
  return { sha256: actual, shaPath };
}

function assertIdent(name) {
  if (!IDENT_RE.test(name)) throw new Error(`Invalid SQL identifier: ${name}`);
  return name;
}

/** Exports consistent table snapshot JSON from an open PGlite/SQL client with SHA-256 + optional AES-256-GCM encryption. */
export async function backupPgliteSnapshot(db, outFile, options = {}) {
  const targetTables = options.tables
    ? [...options.tables]
    : (
        await db.query(
          "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name <> 'schema_migrations' ORDER BY table_name",
        )
      ).rows.map((r) => r.table_name);

  const tables = [];
  for (const tblRaw of targetTables) {
    const tbl = assertIdent(tblRaw);
    const res = await db.query('SELECT * FROM "' + tbl + '"');
    tables.push({ name: tbl, rows: res.rows, rowCount: res.rows.length });
  }

  const rawJson = Buffer.from(
    JSON.stringify({
      format: "polyglot-pglite-snapshot-v1",
      createdAt: new Date().toISOString(),
      tables,
    }),
    "utf8",
  );

  mkdirSync(resolve(outFile, ".."), { recursive: true });
  const payload = options.encryptKey
    ? encryptBackupBuffer(rawJson, options.encryptKey, options.kid ?? "v1", options.aad)
    : rawJson;
  writeFileSync(outFile, payload);
  const sidecar = writeChecksumSidecar(outFile);
  return {
    file: outFile,
    encrypted: Boolean(options.encryptKey),
    tableCount: tables.length,
    ...sidecar,
  };
}

function parseFlag(args, prefix, fallback) {
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function resolveEncryptionKeyFromEnv() {
  const keyFile = process.env.DATA_ENCRYPTION_KEY_FILE?.trim();
  if (keyFile && existsSync(keyFile)) return readFileSync(keyFile, "utf8").trim();
  return process.env.DATA_ENCRYPTION_KEY?.trim() || undefined;
}

export async function runDbBackupCli(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const mode = parseFlag(args, "--mode=", "postgres");
  const dryRun = args.includes("--dry-run");
  const encrypt = args.includes("--encrypt");
  const keepDays = Math.max(1, Math.min(365, Number(parseFlag(args, "--keep-days=", "14")) || 14));
  const outDir = resolve(parseFlag(args, "--dir=", "backups"));
  const dataDir = resolve(parseFlag(args, "--data-dir=", ".data"));
  const stamp = new Date().toISOString().replaceAll(":", "").replaceAll(".", "-");
  const ext = mode === "pglite" ? "snapshot.json" : "dump";

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      mode,
      encrypt,
      outDir,
      keepDays,
      targets: DOMAIN_DATABASES.map((d) => join(outDir, `${d}-${stamp}.${ext}${encrypt ? ".enc" : ""}`)),
    };
  }

  const encryptKey = encrypt ? resolveEncryptionKeyFromEnv() : undefined;
  if (encrypt && (!encryptKey || encryptKey.length < 32)) {
    throw new Error("DATA_ENCRYPTION_KEY (or DATA_ENCRYPTION_KEY_FILE) >= 32 chars required with --encrypt.");
  }

  mkdirSync(outDir, { recursive: true });
  const created = [];

  if (mode === "pglite") {
    for (const domain of DOMAIN_DATABASES) {
      const domainPath = join(dataDir, domain);
      if (!existsSync(domainPath)) continue;
      const pglite = new PGlite(domainPath);
      await pglite.waitReady;
      try {
        const file = join(outDir, `${domain}-${stamp}.snapshot.json${encrypt ? ".enc" : ""}`);
        const entry = await backupPgliteSnapshot(pglite, file, { encryptKey, aad: `backup:${domain}` });
        created.push({ database: domain, ...entry });
      } finally {
        await pglite.close();
      }
    }
  } else {
    const container = process.env.POSTGRES_CONTAINER || "polyglot-local-postgres-1";
    for (const domain of DOMAIN_DATABASES) {
      const remote = `/tmp/polyglot-${domain}-${stamp}.dump`;
      const rawOut = join(outDir, `${domain}-${stamp}.dump`);
      execFileSync("docker", ["exec", container, "pg_dump", "-U", "postgres", "-Fc", "-f", remote, domain], {
        encoding: "utf8",
        windowsHide: true,
      });
      try {
        execFileSync("docker", ["cp", `${container}:${remote}`, rawOut], {
          encoding: "utf8",
          windowsHide: true,
        });
      } finally {
        try {
          execFileSync("docker", ["exec", container, "rm", "-f", "--", remote], {
            encoding: "utf8",
            windowsHide: true,
          });
        } catch {}
      }
      if (encryptKey) {
        const encOut = `${rawOut}.enc`;
        writeFileSync(encOut, encryptBackupBuffer(readFileSync(rawOut), encryptKey, "v1", `backup:${domain}`));
        unlinkSync(rawOut);
        const sidecar = writeChecksumSidecar(encOut);
        created.push({ database: domain, file: encOut, encrypted: true, ...sidecar });
      } else {
        const sidecar = writeChecksumSidecar(rawOut);
        created.push({ database: domain, file: rawOut, encrypted: false, ...sidecar });
      }
    }
  }

  const pruned = pruneOldBackups(outDir, keepDays);
  return { ok: true, dryRun: false, mode, outDir, keepDays, created, pruned };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await runDbBackupCli();
  console.log(JSON.stringify(result, null, 2));
}
