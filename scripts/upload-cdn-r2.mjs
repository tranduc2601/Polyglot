import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";
import {
  md5Hex,
  putS3Object,
  resolveSecretValue,
  sha256Hex,
  validateS3Endpoint,
} from "./upload-backup-s3.mjs";

const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
const MANIFEST_CACHE_CONTROL = "public, max-age=300";

const MIME_BY_EXT = {
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".m4a": "audio/mp4",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

function walkDir(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkDir(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

export function classifyCdnObject(relKey) {
  const normalized = relKey.replaceAll("\\", "/").replace(/^\/+/, "");
  const ext = extname(normalized).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || "application/octet-stream";
  const isManifest =
    normalized === "audio/manifest.json" ||
    normalized === "audio-compressed/audio-compressed-manifest.json" ||
    normalized.endsWith("-manifest.json") ||
    normalized.endsWith("/manifest.json");
  return {
    key: normalized,
    contentType,
    cacheControl: isManifest ? MANIFEST_CACHE_CONTROL : IMMUTABLE_CACHE_CONTROL,
  };
}

export function collectCdnAssets(publicRoot) {
  const root = resolve(publicRoot);
  const selected = new Map();

  const addFile = (fullPath) => {
    if (!existsSync(fullPath) || !statSync(fullPath).isFile()) return;
    const rel = relative(root, fullPath).replaceAll(sep, "/");
    if (rel.startsWith("..") || selected.has(rel)) return;
    selected.set(rel, {
      filePath: fullPath,
      ...classifyCdnObject(rel),
      bytes: statSync(fullPath).size,
    });
  };

  for (const full of walkDir(join(root, "audio-compressed"))) {
    const ext = extname(full).toLowerCase();
    const rel = relative(root, full).replaceAll(sep, "/");
    if (ext === ".ogg" || ext === ".opus" || ext === ".m4a" || rel === "audio-compressed/audio-compressed-manifest.json") {
      addFile(full);
    }
  }

  addFile(join(root, "audio", "manifest.json"));

  for (const full of walkDir(join(root, "pets"))) {
    if (full.endsWith(".gitkeep")) continue;
    addFile(full);
  }

  return [...selected.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function readLedger(ledgerPath) {
  if (!existsSync(ledgerPath)) return {};
  try {
    const parsed = JSON.parse(readFileSync(ledgerPath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeLedgerAtomic(ledgerPath, ledger) {
  mkdirSync(dirname(ledgerPath), { recursive: true });
  const tmpPath = `${ledgerPath}.${process.pid}.tmp`;
  writeFileSync(tmpPath, `${JSON.stringify(ledger, null, 2)}\n`, "utf8");
  renameSync(tmpPath, ledgerPath);
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = cursor;
      cursor += 1;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function uploadCdnR2(options = {}) {
  const env = options.env || process.env;
  const endpoint = options.endpoint ?? env.R2_CDN_ENDPOINT?.trim() ?? "";
  const bucket = options.bucket ?? env.R2_CDN_BUCKET?.trim() ?? "polyglot-cdn";
  const region = options.region ?? env.R2_CDN_REGION?.trim() ?? "auto";
  const publicRoot = resolve(options.publicRoot ?? join("apps", "web", "public"));
  const ledgerPath = resolve(options.ledgerPath ?? join(".data", ".r2-cdn-sync-ledger.json"));
  const dryRun = Boolean(options.dryRun);
  const force = Boolean(options.force);
  const concurrency = Math.max(1, Math.min(8, Number(options.concurrency ?? 8) || 8));

  if (endpoint) validateS3Endpoint(endpoint);
  else if (!dryRun) {
    throw new Error("R2_CDN_ENDPOINT_MISSING: set R2_CDN_ENDPOINT (https://<account>.r2.cloudflarestorage.com)");
  }

  const assets = collectCdnAssets(publicRoot);
  const ledger = readLedger(ledgerPath);
  const skipped = [];
  const pending = [];

  for (const asset of assets) {
    const buf = readFileSync(asset.filePath);
    const md5 = md5Hex(buf);
    const sha256 = sha256Hex(buf);
    const prev = ledger[asset.key];
    if (
      !force &&
      prev &&
      prev.md5 === md5 &&
      prev.sha256 === sha256 &&
      prev.bytes === buf.length &&
      prev.contentType === asset.contentType &&
      prev.cacheControl === asset.cacheControl
    ) {
      skipped.push(asset.key);
    } else {
      pending.push({ ...asset, md5, sha256, bytes: buf.length });
    }
  }

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      endpoint: endpoint || "(unset)",
      bucket,
      region,
      concurrency,
      totalScanned: assets.length,
      skippedCount: skipped.length,
      uploadCount: pending.length,
      planned: pending.map((p) => ({
        key: p.key,
        bytes: p.bytes,
        contentType: p.contentType,
        cacheControl: p.cacheControl,
        md5: p.md5,
      })),
    };
  }

  const accessKeyId = options.accessKeyId ?? resolveSecretValue(env, "R2_CDN_ACCESS_KEY_ID");
  const secretAccessKey = options.secretAccessKey ?? resolveSecretValue(env, "R2_CDN_SECRET_ACCESS_KEY");
  if (!accessKeyId || !secretAccessKey) {
    throw new Error(
      "R2_CDN_CREDENTIALS_MISSING: set R2_CDN_ACCESS_KEY_ID and R2_CDN_SECRET_ACCESS_KEY (or *_FILE)",
    );
  }

  const uploaded = await runWithConcurrency(pending, concurrency, async (item) => {
    const body = readFileSync(item.filePath);
    const res = await putS3Object({
      endpoint,
      bucket,
      key: item.key,
      body,
      contentType: item.contentType,
      cacheControl: item.cacheControl,
      region,
      accessKeyId,
      secretAccessKey,
      maxRetries: options.maxRetries ?? 3,
      baseBackoffMs: options.baseBackoffMs ?? 250,
    });
    ledger[item.key] = {
      md5: item.md5,
      sha256: item.sha256,
      bytes: res.bytes,
      etag: res.etag || item.md5,
      contentType: item.contentType,
      cacheControl: item.cacheControl,
      syncedAt: new Date().toISOString(),
    };
    return {
      key: item.key,
      bytes: res.bytes,
      contentType: item.contentType,
      cacheControl: item.cacheControl,
      etag: res.etag,
      status: res.status,
    };
  });

  if (uploaded.length > 0) {
    writeLedgerAtomic(ledgerPath, ledger);
  }

  return {
    ok: true,
    dryRun: false,
    endpoint,
    bucket,
    region,
    concurrency,
    totalScanned: assets.length,
    skippedCount: skipped.length,
    uploadCount: uploaded.length,
    uploaded,
  };
}

function parseFlag(args, prefix, fallback) {
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

export async function runUploadCdnR2Cli(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const dryRun = args.includes("--dry-run");
  const force = args.includes("--force");
  const publicRoot = parseFlag(args, "--public-root=", join("apps", "web", "public"));
  const ledgerPath = parseFlag(args, "--ledger=", join(".data", ".r2-cdn-sync-ledger.json"));
  const endpoint = parseFlag(args, "--endpoint=", undefined);
  const bucket = parseFlag(args, "--bucket=", undefined);
  const region = parseFlag(args, "--region=", undefined);
  const concurrency = Number(parseFlag(args, "--concurrency=", "8")) || 8;
  return uploadCdnR2({ dryRun, force, publicRoot, ledgerPath, endpoint, bucket, region, concurrency });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await runUploadCdnR2Cli();
  console.log(JSON.stringify(report, null, 2));
}
