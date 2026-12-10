import {
  copyFile,
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  unlink,
} from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SAFE_SEGMENT_RE = /^[A-Za-z0-9._-]+$/;

function isWithinDir(parentDir, candidatePath) {
  const rel = relative(parentDir, candidatePath);
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

function resolveStrictChild(rootDir, rawRelPath, errorCode) {
  if (typeof rawRelPath !== "string" || !rawRelPath.trim()) {
    throw new Error(`${errorCode}: empty path`);
  }
  if (rawRelPath.includes("\\") || /^[A-Za-z]:/.test(rawRelPath)) {
    throw new Error(`${errorCode}: unsafe path "${rawRelPath}"`);
  }
  const parts = rawRelPath.split("/").filter(Boolean);
  if (parts.length === 0 || parts.some((part) => part === "." || part === "..")) {
    throw new Error(`${errorCode}: path traversal rejected "${rawRelPath}"`);
  }
  const resolved = resolve(rootDir, ...parts);
  if (!isWithinDir(rootDir, resolved)) {
    throw new Error(`${errorCode}: path escapes root "${rawRelPath}"`);
  }
  return resolved;
}

async function assertRegularFileNoFollow(filePath, missingCode = "MISSING_ACTIVE_ASSET") {
  let info;
  try {
    info = await lstat(filePath);
  } catch (error) {
    if (error && error.code === "ENOENT") {
      throw new Error(`${missingCode}: ${filePath}`);
    }
    throw error;
  }
  if (info.isSymbolicLink()) {
    throw new Error(`SYMLINK_REJECTED: ${filePath}`);
  }
  if (!info.isFile()) {
    throw new Error(`${missingCode}: not a regular file: ${filePath}`);
  }
  return info;
}

async function walkRegularFilesNoFollow(dir, rootGuard = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const fullPath = join(dir, entry.name);
    if (!isWithinDir(rootGuard, fullPath)) {
      throw new Error(`PATH_ESCAPE_REJECTED: ${fullPath}`);
    }
    const info = await lstat(fullPath);
    if (info.isSymbolicLink()) {
      throw new Error(`SYMLINK_REJECTED: ${fullPath}`);
    }
    if (info.isDirectory()) {
      files.push(...(await walkRegularFilesNoFollow(fullPath, rootGuard)));
    } else if (info.isFile()) {
      files.push({ fullPath, size: info.size });
    }
  }
  return files;
}

async function prepareAudioPlan(audioDir) {
  const root = resolve(audioDir);
  const manifestPath = join(root, "manifest.json");
  await assertRegularFileNoFollow(manifestPath, "INVALID_AUDIO_MANIFEST");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (
    !manifest ||
    typeof manifest !== "object" ||
    manifest.schemaVersion !== 1 ||
    !Array.isArray(manifest.assets) ||
    manifest.assets.length < 1
  ) {
    throw new Error("INVALID_AUDIO_MANIFEST: expected schemaVersion 1 with non-empty assets[]");
  }

  const keepSet = new Set();
  for (const asset of manifest.assets) {
    if (!asset || typeof asset !== "object" || typeof asset.src !== "string") {
      throw new Error("INVALID_AUDIO_PATH: asset missing src");
    }
    if (!asset.src.startsWith("/audio/")) {
      throw new Error(`INVALID_AUDIO_PATH: src must start with /audio/: "${asset.src}"`);
    }
    const wavPath = resolveStrictChild(root, asset.src.slice("/audio/".length), "INVALID_AUDIO_PATH");
    keepSet.add(wavPath);
    if (asset.alignmentSrc !== undefined) {
      if (typeof asset.alignmentSrc !== "string" || !asset.alignmentSrc.startsWith("/audio/")) {
        throw new Error(`INVALID_AUDIO_PATH: alignmentSrc must start with /audio/: "${asset.alignmentSrc}"`);
      }
      const jsonPath = resolveStrictChild(
        root,
        asset.alignmentSrc.slice("/audio/".length),
        "INVALID_AUDIO_PATH",
      );
      keepSet.add(jsonPath);
    }
  }

  for (const activePath of keepSet) {
    await assertRegularFileNoFollow(activePath, "MISSING_ACTIVE_ASSET");
  }

  const allFiles = await walkRegularFilesNoFollow(root, root);
  const orphans = [];
  let bytesSaved = 0;
  for (const { fullPath, size } of allFiles) {
    if (fullPath === manifestPath) continue;
    const ext = extname(fullPath).toLowerCase();
    if (ext !== ".wav" && ext !== ".json") continue;
    if (!keepSet.has(fullPath)) {
      orphans.push({
        fullPath,
        relPath: relative(root, fullPath).replaceAll(sep, "/"),
        size,
      });
      bytesSaved += size;
    }
  }

  return {
    kept: keepSet.size,
    orphans,
    bytesSaved,
  };
}

async function prepareTestbankPlan(testbankDir) {
  const root = resolve(testbankDir);
  const indexPath = join(root, "index.json");
  await assertRegularFileNoFollow(indexPath, "INVALID_TESTBANK_INDEX");
  const index = JSON.parse(await readFile(indexPath, "utf8"));
  if (
    !index ||
    typeof index !== "object" ||
    index.schemaVersion !== 1 ||
    !Array.isArray(index.forms) ||
    index.forms.length < 1
  ) {
    throw new Error("INVALID_TESTBANK_INDEX: expected schemaVersion 1 with non-empty forms[]");
  }

  const formsDir = join(root, "forms");
  const formsDirStat = await lstat(formsDir).catch((err) => {
    if (err && err.code === "ENOENT") {
      throw new Error(`MISSING_ACTIVE_ASSET: missing forms directory ${formsDir}`);
    }
    throw err;
  });
  if (formsDirStat.isSymbolicLink() || !formsDirStat.isDirectory()) {
    throw new Error(`INVALID_TESTBANK_INDEX: invalid forms directory ${formsDir}`);
  }

  const keepSet = new Set();
  for (const form of index.forms) {
    if (
      !form ||
      typeof form !== "object" ||
      typeof form.id !== "string" ||
      typeof form.revision !== "string" ||
      !SAFE_SEGMENT_RE.test(form.id) ||
      !SAFE_SEGMENT_RE.test(form.revision)
    ) {
      throw new Error("INVALID_TESTBANK_INDEX: unsafe form id or revision");
    }
    const fileName = `${form.id}.${form.revision}.json`;
    const activePath = resolveStrictChild(formsDir, fileName, "INVALID_TESTBANK_PATH");
    keepSet.add(activePath);
  }

  for (const activePath of keepSet) {
    await assertRegularFileNoFollow(activePath, "MISSING_ACTIVE_ASSET");
  }

  const allFormFiles = await walkRegularFilesNoFollow(formsDir, formsDir);
  const orphans = [];
  let bytesSaved = 0;
  for (const { fullPath, size } of allFormFiles) {
    if (extname(fullPath).toLowerCase() !== ".json") continue;
    if (!keepSet.has(fullPath)) {
      orphans.push({
        fullPath,
        relPath: relative(formsDir, fullPath).replaceAll(sep, "/"),
        size,
      });
      bytesSaved += size;
    }
  }

  return {
    kept: keepSet.size,
    orphans,
    bytesSaved,
  };
}

async function moveOrDeleteFile(fullPath, quarantineDest) {
  if (quarantineDest) {
    await mkdir(dirname(quarantineDest), { recursive: true });
    try {
      await rename(fullPath, quarantineDest);
    } catch (error) {
      if (error && error.code === "EXDEV") {
        await copyFile(fullPath, quarantineDest);
        await unlink(fullPath);
      } else {
        throw error;
      }
    }
  } else {
    await unlink(fullPath);
  }
}

export async function pruneOrphanAssets(options) {
  const {
    audioDir,
    testbankDir,
    apply = false,
    quarantineDir,
    only = ["audio", "testbank"],
  } = options ?? {};

  const scopes = new Set(only);
  for (const item of scopes) {
    if (item !== "audio" && item !== "testbank") {
      throw new Error(`INVALID_ONLY_SCOPE: ${item}`);
    }
  }

  const resolvedAudioDir = audioDir ? resolve(audioDir) : "";
  const resolvedTestbankDir = testbankDir ? resolve(testbankDir) : "";
  const resolvedQuarantineDir = quarantineDir ? resolve(quarantineDir) : undefined;

  if (resolvedQuarantineDir) {
    if (
      resolvedAudioDir &&
      (resolvedQuarantineDir === resolvedAudioDir ||
        isWithinDir(resolvedAudioDir, resolvedQuarantineDir))
    ) {
      throw new Error("INVALID_QUARANTINE_DIR: quarantineDir cannot be inside audioDir");
    }
    if (
      resolvedTestbankDir &&
      (resolvedQuarantineDir === resolvedTestbankDir ||
        isWithinDir(resolvedTestbankDir, resolvedQuarantineDir))
    ) {
      throw new Error("INVALID_QUARANTINE_DIR: quarantineDir cannot be inside testbankDir");
    }
  }

  // Phase 1: Validate all requested manifests and active files before mutating anything
  const audioPlan = scopes.has("audio")
    ? await prepareAudioPlan(resolvedAudioDir)
    : { kept: 0, orphans: [], bytesSaved: 0 };
  const testbankPlan = scopes.has("testbank")
    ? await prepareTestbankPlan(resolvedTestbankDir)
    : { kept: 0, orphans: [], bytesSaved: 0 };

  // Phase 2: Execute deletions/quarantine only when apply === true
  if (apply) {
    for (const item of audioPlan.orphans) {
      const dest = resolvedQuarantineDir
        ? resolveStrictChild(
            resolvedQuarantineDir,
            `audio/${item.relPath}`,
            "INVALID_QUARANTINE_PATH",
          )
        : undefined;
      await moveOrDeleteFile(item.fullPath, dest);
    }
    for (const item of testbankPlan.orphans) {
      const dest = resolvedQuarantineDir
        ? resolveStrictChild(
            resolvedQuarantineDir,
            `testbank/forms/${item.relPath}`,
            "INVALID_QUARANTINE_PATH",
          )
        : undefined;
      await moveOrDeleteFile(item.fullPath, dest);
    }
  }

  return {
    dryRun: !apply,
    audio: {
      kept: audioPlan.kept,
      orphans: audioPlan.orphans.map((o) => o.relPath),
      bytesSaved: audioPlan.bytesSaved,
    },
    testbank: {
      kept: testbankPlan.kept,
      orphans: testbankPlan.orphans.map((o) => o.relPath),
      bytesSaved: testbankPlan.bytesSaved,
    },
  };
}

function parseCliArgs(argv) {
  const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
  let apply = false;
  let sawDryRun = false;
  let quarantineDir;
  let only = ["audio", "testbank"];
  let audioDir = join(repoRoot, "apps/web/public/audio");
  let testbankDir = join(repoRoot, "data/testbank");

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      sawDryRun = true;
    } else if (arg === "--apply") {
      apply = true;
    } else if (arg === "--quarantine-dir") {
      quarantineDir = argv[++i];
    } else if (arg.startsWith("--quarantine-dir=")) {
      quarantineDir = arg.slice("--quarantine-dir=".length);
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
    } else if (arg.startsWith("--audio-dir=")) {
      audioDir = arg.slice("--audio-dir=".length);
    } else if (arg.startsWith("--testbank-dir=")) {
      testbankDir = arg.slice("--testbank-dir=".length);
    } else {
      throw new Error(`UNKNOWN_ARGUMENT: ${arg}`);
    }
  }

  if (apply && sawDryRun) {
    throw new Error("INVALID_ARGUMENTS: cannot combine --dry-run and --apply");
  }

  return { audioDir, testbankDir, apply, quarantineDir, only };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await pruneOrphanAssets(opts);
  const wavOrphans = result.audio.orphans.filter((p) => p.endsWith(".wav")).length;
  const jsonOrphans = result.audio.orphans.filter((p) => p.endsWith(".json")).length;
  console.log(
    JSON.stringify(
      {
        dryRun: result.dryRun,
        audio: {
          kept: result.audio.kept,
          orphanCount: result.audio.orphans.length,
          orphanWavCount: wavOrphans,
          orphanJsonCount: jsonOrphans,
          bytesSaved: result.audio.bytesSaved,
          mibSaved: Number((result.audio.bytesSaved / (1024 * 1024)).toFixed(2)),
          sampleOrphans: result.audio.orphans.slice(0, 5),
        },
        testbank: {
          kept: result.testbank.kept,
          orphanCount: result.testbank.orphans.length,
          bytesSaved: result.testbank.bytesSaved,
          mibSaved: Number((result.testbank.bytesSaved / (1024 * 1024)).toFixed(2)),
          sampleOrphans: result.testbank.orphans.slice(0, 5),
        },
      },
      null,
      2,
    ),
  );
}
