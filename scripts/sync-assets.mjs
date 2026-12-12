import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import {
  copyFile,
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const TAR_BIN = process.platform === "win32" ? "tar.exe" : "tar";
const SHA256_RE = /^[a-f0-9]{64}$/i;
const SAFE_NAME_RE = /^[A-Za-z0-9._-]+$/;
const PLACEHOLDER_SHA256 = "0".repeat(64);

function validateBaseUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`INSECURE_ASSETS_BASE_URL: invalid URL "${rawUrl}"`);
  }
  const protocol = parsed.protocol.toLowerCase();
  if (protocol === "https:" || protocol === "file:") {
    return parsed;
  }
  if (protocol === "http:") {
    const host = parsed.hostname.toLowerCase();
    if (host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]") {
      return parsed;
    }
  }
  throw new Error(`INSECURE_ASSETS_BASE_URL: refused non-HTTPS baseUrl "${rawUrl}"`);
}

function buildBundleUrl(baseUrl, filename) {
  const parsed = validateBaseUrl(baseUrl);
  if (!parsed.pathname.endsWith("/")) {
    parsed.pathname += "/";
  }
  return new URL(encodeURIComponent(filename), parsed);
}

function resolveTargetDir(rootDir, rawTargetDir) {
  if (typeof rawTargetDir !== "string" || !rawTargetDir.trim()) {
    throw new Error("INVALID_ASSET_MANIFEST: bundle missing targetDir");
  }
  if (rawTargetDir.includes("\\") || /^[A-Za-z]:/.test(rawTargetDir) || rawTargetDir.startsWith("/")) {
    throw new Error(`INVALID_ASSET_MANIFEST: unsafe targetDir "${rawTargetDir}"`);
  }
  const segments = rawTargetDir.split("/").filter(Boolean);
  if (segments.some((s) => s === "..")) {
    throw new Error(`INVALID_ASSET_MANIFEST: traversal in targetDir "${rawTargetDir}"`);
  }
  const resolved = resolve(rootDir, ...segments);
  const rel = relative(rootDir, resolved);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(`INVALID_ASSET_MANIFEST: targetDir escapes rootDir "${rawTargetDir}"`);
  }
  return resolved;
}

function sentinelsExist(targetDir, bundle) {
  const required = Array.isArray(bundle.requiredFor) ? bundle.requiredFor : [];
  if (required.includes("vault") && !existsSync(join(targetDir, "vault", "catalog.json"))) {
    return false;
  }
  if (required.includes("testbank") && !existsSync(join(targetDir, "testbank", "index.json"))) {
    return false;
  }
  if (required.includes("audio")) {
    const hasCompressed = existsSync(
      join(targetDir, "audio-compressed", "audio-compressed-manifest.json"),
    );
    const hasRawManifest = existsSync(join(targetDir, "audio", "manifest.json"));
    if (!hasCompressed && !hasRawManifest) {
      return false;
    }
  }
  if (Array.isArray(bundle.sentinels)) {
    for (const rel of bundle.sentinels) {
      if (typeof rel !== "string" || rel.includes("..") || rel.includes("\\") || rel.startsWith("/")) {
        return false;
      }
      if (!existsSync(join(targetDir, ...rel.split("/").filter(Boolean)))) {
        return false;
      }
    }
  }
  return true;
}

async function downloadAndVerify(bundleUrl, partPath, expectedSha256, expectedBytes) {
  const hash = createHash("sha256");
  let actualBytes = 0;

  let sourceStream;
  if (bundleUrl.protocol === "file:") {
    const localPath = fileURLToPath(bundleUrl);
    sourceStream = createReadStream(localPath);
  } else {
    const response = await fetch(bundleUrl, {
      signal: AbortSignal.timeout(600_000),
    });
    if (!response.ok || !response.body) {
      throw new Error(`ASSET_DOWNLOAD_FAILED: HTTP ${response.status} for ${bundleUrl.href}`);
    }
    if (bundleUrl.protocol === "https:" && !response.url.startsWith("https://")) {
      throw new Error(`ASSET_INSECURE_REDIRECT: downgraded redirect URL ${response.url}`);
    }
    sourceStream = Readable.fromWeb(response.body);
  }

  const destStream = createWriteStream(partPath, { flags: "w" });

  async function* verifyChunks(source) {
    for await (const chunk of source) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      actualBytes += buf.length;
      if (actualBytes > expectedBytes) {
        throw new Error(
          `ASSET_CHECKSUM_MISMATCH: byte limit exceeded (${actualBytes} > ${expectedBytes})`,
        );
      }
      hash.update(buf);
      yield buf;
    }
  }

  await pipeline(verifyChunks(sourceStream), destStream);

  const actualSha256 = hash.digest("hex");
  if (actualBytes !== expectedBytes || actualSha256 !== expectedSha256.toLowerCase()) {
    throw new Error(
      `ASSET_CHECKSUM_MISMATCH: expected ${expectedSha256} (${expectedBytes} B), got ${actualSha256} (${actualBytes} B)`,
    );
  }
}

function validateTarEntryPath(rawEntry, targetDir) {
  const entry = rawEntry.replace(/\r$/, "");
  if (!entry) return;
  if (
    entry.includes("\0") ||
    entry.startsWith("/") ||
    entry.startsWith("\\") ||
    /^[A-Za-z]:/.test(entry)
  ) {
    throw new Error(`ASSET_ARCHIVE_TRAVERSAL_REJECTED: unsafe archive entry "${entry}"`);
  }
  const normalized = entry.replace(/\/+$/, "");
  if (!normalized) return;
  const parts = normalized.split(/[\\/]/);
  if (parts.some((p) => p === "..")) {
    throw new Error(`ASSET_ARCHIVE_TRAVERSAL_REJECTED: traversal segment in "${entry}"`);
  }
  const resolved = resolve(targetDir, ...parts.filter((p) => p !== "."));
  const rel = relative(targetDir, resolved);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new Error(`ASSET_ARCHIVE_TRAVERSAL_REJECTED: entry escapes targetDir "${entry}"`);
  }
}

async function inspectTarArchiveSafety(archivePath, targetDir) {
  const { stdout: listOut } = await execFileAsync(TAR_BIN, ["-tf", archivePath], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
  });
  const entries = listOut
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0);
  if (entries.length === 0) {
    throw new Error(`ASSET_ARCHIVE_INVALID: empty archive ${archivePath}`);
  }
  for (const entry of entries) {
    validateTarEntryPath(entry, targetDir);
  }

  const { stdout: verboseOut } = await execFileAsync(TAR_BIN, ["-tvf", archivePath], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
  });
  for (const line of verboseOut.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const modeChar = trimmed[0];
    if (modeChar === "l" || modeChar === "h" || modeChar === "c" || modeChar === "b" || modeChar === "p") {
      throw new Error(`ASSET_ARCHIVE_TRAVERSAL_REJECTED: non-regular tar entry rejected (${trimmed})`);
    }
  }
}

async function copyStagedTreeSafely(stageDir, targetDir) {
  const entries = await readdir(stageDir, { withFileTypes: true });
  await mkdir(targetDir, { recursive: true });
  for (const entry of entries) {
    const src = join(stageDir, entry.name);
    const dst = join(targetDir, entry.name);
    const info = await lstat(src);
    if (info.isSymbolicLink()) {
      throw new Error(`ASSET_ARCHIVE_TRAVERSAL_REJECTED: symlink inside extracted stage ${src}`);
    }
    if (info.isDirectory()) {
      await copyStagedTreeSafely(src, dst);
    } else if (info.isFile()) {
      await mkdir(dirname(dst), { recursive: true });
      try {
        await rename(src, dst);
      } catch (error) {
        if (error && (error.code === "EXDEV" || error.code === "EPERM" || error.code === "EEXIST")) {
          await copyFile(src, dst);
        } else {
          throw error;
        }
      }
    }
  }
}

async function readSyncState(statePath) {
  if (!existsSync(statePath)) return {};
  try {
    const parsed = JSON.parse(await readFile(statePath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

async function writeSyncStateAtomic(statePath, state) {
  await mkdir(dirname(statePath), { recursive: true });
  const tmpPath = `${statePath}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  await rename(tmpPath, statePath);
}

export async function syncAssets(options) {
  const rootDir = resolve(options?.rootDir ?? ".");
  const manifestPath = resolve(
    options?.manifestPath ?? join(rootDir, "config", "assets-manifest.json"),
  );
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (
    !manifest ||
    typeof manifest !== "object" ||
    manifest.schemaVersion !== 1 ||
    !Array.isArray(manifest.bundles) ||
    manifest.bundles.length < 1
  ) {
    throw new Error("INVALID_ASSET_MANIFEST: expected schemaVersion 1 with bundles[]");
  }

  const audioProfile = options?.audioProfile ?? "opus";
  if (audioProfile !== "opus" && audioProfile !== "dual") {
    throw new Error(`INVALID_AUDIO_PROFILE: ${audioProfile}`);
  }

  const rawBaseUrl =
    options?.baseUrl ?? process.env.POLYGLOT_ASSETS_BASE_URL ?? manifest.defaultBaseUrl;
  validateBaseUrl(rawBaseUrl);

  const onlyFilter =
    Array.isArray(options?.only) && options.only.length > 0
      ? new Set(options.only.map((s) => s.trim()).filter(Boolean))
      : null;

  const statePath = join(rootDir, ".data", ".assets-sync-state.json");
  const cacheDir = join(rootDir, ".data", ".assets-cache");
  const stageRoot = join(rootDir, ".data", ".assets-stage");
  const state = await readSyncState(statePath);

  const synced = [];
  const skipped = [];
  const force = Boolean(options?.force);
  const dryRun = Boolean(options?.dryRun);
  const includeOptional = Boolean(options?.includeOptional);

  for (const bundle of manifest.bundles) {
    if (!bundle || typeof bundle !== "object") {
      throw new Error("INVALID_ASSET_MANIFEST: malformed bundle entry");
    }
    if (typeof bundle.id !== "string" || !SAFE_NAME_RE.test(bundle.id)) {
      throw new Error(`INVALID_ASSET_MANIFEST: unsafe bundle id "${String(bundle.id)}"`);
    }
    if (typeof bundle.filename !== "string" || !SAFE_NAME_RE.test(bundle.filename)) {
      throw new Error(`INVALID_ASSET_MANIFEST: unsafe bundle filename "${String(bundle.filename)}"`);
    }
    if (typeof bundle.sha256 !== "string" || !SHA256_RE.test(bundle.sha256)) {
      throw new Error(`INVALID_ASSET_MANIFEST: invalid sha256 for "${bundle.id}"`);
    }
    if (!Number.isInteger(bundle.bytes) || bundle.bytes < 0) {
      throw new Error(`INVALID_ASSET_MANIFEST: invalid bytes for "${bundle.id}"`);
    }
    if (bundle.extractFormat !== "tar.zst" && bundle.extractFormat !== "tar.gz" && bundle.extractFormat !== "tar") {
      throw new Error(`INVALID_ASSET_MANIFEST: unsupported extractFormat "${String(bundle.extractFormat)}"`);
    }

    if (bundle.profile && bundle.profile !== audioProfile) {
      continue;
    }
    if (onlyFilter) {
      const reqs = Array.isArray(bundle.requiredFor) ? bundle.requiredFor : [];
      const matches = onlyFilter.has(bundle.id) || reqs.some((r) => onlyFilter.has(r));
      if (!matches) {
        continue;
      }
    } else if (bundle.optional === true && !includeOptional) {
      continue;
    }

    const targetDir = resolveTargetDir(rootDir, bundle.targetDir);
    const prev = state[bundle.id];
    const upToDate =
      !force &&
      bundle.bytes > 0 &&
      bundle.sha256.toLowerCase() !== PLACEHOLDER_SHA256 &&
      prev &&
      prev.sha256?.toLowerCase() === bundle.sha256.toLowerCase() &&
      prev.bytes === bundle.bytes &&
      sentinelsExist(targetDir, bundle);

    if (upToDate) {
      skipped.push(bundle.id);
      continue;
    }

    if (dryRun) {
      synced.push(bundle.id);
      continue;
    }

    if (bundle.bytes <= 0 || bundle.sha256.toLowerCase() === PLACEHOLDER_SHA256) {
      throw new Error(
        `ASSET_MANIFEST_UNPUBLISHED: bundle "${bundle.id}" has placeholder sha256/bytes; publish release assets in Wave 5 before syncing`,
      );
    }

    await mkdir(cacheDir, { recursive: true });
    const partPath = join(cacheDir, `${bundle.filename}.part`);
    const stageDir = join(stageRoot, `${bundle.id}-${randomUUID()}`);
    const bundleUrl = buildBundleUrl(rawBaseUrl, bundle.filename);

    try {
      await downloadAndVerify(bundleUrl, partPath, bundle.sha256, bundle.bytes);
      await inspectTarArchiveSafety(partPath, targetDir);
      await mkdir(stageDir, { recursive: true });
      await execFileAsync(TAR_BIN, ["-xf", partPath, "-C", stageDir], {
        windowsHide: true,
        maxBuffer: 16 * 1024 * 1024,
      });
      await copyStagedTreeSafely(stageDir, targetDir);
      if (!sentinelsExist(targetDir, bundle)) {
        throw new Error(
          `ASSET_SENTINEL_MISSING: bundle "${bundle.id}" extracted without expected sentinel files`,
        );
      }
      state[bundle.id] = {
        sha256: bundle.sha256.toLowerCase(),
        bytes: bundle.bytes,
        syncedAt: new Date().toISOString(),
      };
      await writeSyncStateAtomic(statePath, state);
      synced.push(bundle.id);
    } finally {
      await rm(partPath, { force: true }).catch(() => {});
      await rm(stageDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  return { synced, skipped };
}

function parseCliArgs(argv) {
  const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
  let only;
  let force = false;
  let dryRun = false;
  let includeOptional = false;
  let audioProfile = "opus";
  let manifestPath = join(repoRoot, "config", "assets-manifest.json");
  let baseUrl;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--force") {
      force = true;
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--include-optional") {
      includeOptional = true;
    } else if (arg.startsWith("--only=")) {
      only = arg
        .slice("--only=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === "--only") {
      only = (argv[++i] ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith("--audio-profile=")) {
      audioProfile = arg.slice("--audio-profile=".length).trim();
    } else if (arg.startsWith("--manifest=")) {
      manifestPath = resolve(arg.slice("--manifest=".length));
    } else if (arg.startsWith("--base-url=")) {
      baseUrl = arg.slice("--base-url=".length);
    } else {
      throw new Error(`UNKNOWN_ARGUMENT: ${arg}`);
    }
  }

  return {
    rootDir: repoRoot,
    manifestPath,
    baseUrl,
    only,
    force,
    dryRun,
    includeOptional,
    audioProfile,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await syncAssets(opts);
  console.log(JSON.stringify(result, null, 2));
}
