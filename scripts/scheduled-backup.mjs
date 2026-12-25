import { createCipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";
import { uploadBackupS3 } from "./upload-backup-s3.mjs";

export const DOMAIN_DATABASES = ["learning", "community", "tutor", "identity"];

function parseFlagValue(args, prefix, fallback) {
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

export function pruneOldBackups(dir, keepDays, nowMs = Date.now()) {
  if (!existsSync(dir)) return [];
  const cutoffMs = nowMs - Math.max(1, keepDays) * 86400 * 1000;
  const removed = [];
  for (const name of readdirSync(dir)) {
    if (!/\.(dump|dump\.sha256)$/i.test(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isFile() && st.mtimeMs < cutoffMs) {
      unlinkSync(full);
      removed.push(name);
    }
  }
  return removed;
}

function deriveScheduledBackupKey(rawKey, kid = "v1") {
  const trimmed = String(rawKey).trim();
  if (/^[0-9a-f]{64}$/i.test(trimmed)) return Buffer.from(trimmed, "hex");
  if (/^[A-Za-z0-9_-]{43,44}$/.test(trimmed)) {
    const decoded = Buffer.from(trimmed, "base64url");
    if (decoded.length === 32) return decoded;
  }
  return Buffer.from(
    hkdfSync("sha256", Buffer.from(trimmed, "utf8"), "polyglot-at-rest-v1", kid, 32),
  );
}

export function encryptBackupFile(inputPath, outPath, rawKey, kid = "v1", aad) {
  const safeKid = String(kid).trim() || "v1";
  const key = deriveScheduledBackupKey(rawKey, safeKid);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  if (aad !== undefined) cipher.setAAD(Buffer.from(aad, "utf8"));
  const plaintext = readFileSync(inputPath);
  const ct = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const header = Buffer.from(
    JSON.stringify({ kid: safeKid, iv: iv.toString("base64url"), tag: tag.toString("base64url") }),
    "utf8",
  );
  const magic = Buffer.from("PGENC1\0", "ascii");
  const len = Buffer.allocUnsafe(2);
  len.writeUInt16BE(header.length, 0);
  writeFileSync(outPath, Buffer.concat([magic, len, header, ct]));
}

export async function runScheduledBackup(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const dryRun = args.includes("--dry-run");
  const verifyRestore = args.includes("--verify-restore");
  const encrypt = args.includes("--encrypt");
  const uploadS3 = args.includes("--upload-s3");
  const keepDays = Math.max(1, Math.min(365, Number(parseFlagValue(args, "--keep-days=", "14")) || 14));
  const outDir = resolve(parseFlagValue(args, "--dir=", "backups"));
  const stamp = new Date().toISOString().replaceAll(":", "").replaceAll(".", "-");

  const plan = DOMAIN_DATABASES.map((db) => ({
    database: db,
    dumpFile: join(outDir, `${db}-${stamp}.dump`),
    shaFile: join(outDir, `${db}-${stamp}.dump.sha256`),
  }));

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      outDir,
      keepDays,
      verifyRestore,
      uploadS3,
      targets: plan,
    };
  }

  mkdirSync(outDir, { recursive: true });
  const container = process.env.POSTGRES_CONTAINER || "polyglot-local-postgres-1";
  const created = [];
  for (const item of plan) {
    const remote = `/tmp/polyglot-${item.database}-${stamp}.dump`;
    execFileSync("docker", ["exec", container, "pg_dump", "-U", "postgres", "-Fc", "-f", remote, item.database], {
      encoding: "utf8",
      windowsHide: true,
    });
    try {
      execFileSync("docker", ["cp", `${container}:${remote}`, item.dumpFile], {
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
    if (encrypt) {
      const keyFile = process.env.DATA_ENCRYPTION_KEY_FILE?.trim();
      const rawKey = (keyFile && existsSync(keyFile) ? readFileSync(keyFile, "utf8").trim() : process.env.DATA_ENCRYPTION_KEY?.trim());
      if (!rawKey || rawKey.length < 32) {
        throw new Error("DATA_ENCRYPTION_KEY (or DATA_ENCRYPTION_KEY_FILE) >= 32 chars is required with --encrypt.");
      }
      const encFile = `${item.dumpFile}.enc`;
      const kid = process.env.DATA_ENCRYPTION_KEY_ID?.trim() || "v1";
      encryptBackupFile(item.dumpFile, encFile, rawKey, kid, `backup:${item.database}`);
      unlinkSync(item.dumpFile);
      const sha256 = createHash("sha256").update(readFileSync(encFile)).digest("hex");
      writeFileSync(`${encFile}.sha256`, `${sha256}  ${encFile}\n`, "utf8");
      created.push({ ...item, dumpFile: encFile, encrypted: true, sha256, bytes: statSync(encFile).size });
    } else {
      const sha256 = createHash("sha256").update(readFileSync(item.dumpFile)).digest("hex");
      writeFileSync(item.shaFile, `${sha256}  ${item.dumpFile}\n`, "utf8");
      created.push({ ...item, encrypted: false, sha256, bytes: statSync(item.dumpFile).size });
    }
  }

  const pruned = pruneOldBackups(outDir, keepDays);
  if (verifyRestore) {
    execFileSync(process.execPath, [resolve("scripts/backup-check.mjs")], {
      stdio: "inherit",
    });
  }

  let s3Upload;
  if (uploadS3) {
    const uploadFiles = created.flatMap((item) => [
      item.dumpFile,
      item.encrypted ? `${item.dumpFile}.sha256` : item.shaFile,
    ]);
    s3Upload = await uploadBackupS3({ files: uploadFiles, dryRun: false });
  }

  return {
    ok: true,
    dryRun: false,
    outDir,
    keepDays,
    created,
    pruned,
    ...(s3Upload ? { s3Upload } : {}),
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await runScheduledBackup();
  console.log(JSON.stringify(result, null, 2));
}
