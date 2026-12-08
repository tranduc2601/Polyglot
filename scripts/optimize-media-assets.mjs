import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

const execFileAsync = promisify(execFile);

const EARTH_TEXTURE_FILES = [
  "earth-blue-marble.jpg",
  "earth-clouds.png",
  "earth-night.jpg",
  "earth-topology.png",
  "earth-water.png",
];

function isSubPath(parentPath, candidatePath) {
  const parent = resolve(parentPath);
  const candidate = resolve(candidatePath);
  const rel = relative(parent, candidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

export function safeJoin(baseDir, relPath) {
  const normalized = String(relPath ?? "").replaceAll("\\", "/");
  if (!normalized || isAbsolute(normalized) || normalized.split("/").some((part) => part === ".." || part === "")) {
    throw new Error(`PATH_TRAVERSAL_REJECTED: ${relPath}`);
  }
  const target = resolve(baseDir, normalized);
  if (!isSubPath(baseDir, target)) {
    throw new Error(`PATH_TRAVERSAL_REJECTED: ${relPath}`);
  }
  return target;
}

export function validateOutputDirectorySafety(outDir, publicRoot, allowInPlace = false) {
  const resolvedOut = resolve(outDir);
  const resolvedPub = resolve(publicRoot);
  if (!allowInPlace && isSubPath(resolvedPub, resolvedOut)) {
    throw new Error(
      `SAFETY_OUTPUT_GUARD: Refusing to write staged media inside publicRoot (${resolvedPub}) without --allow-in-place.`,
    );
  }
  return resolvedOut;
}

async function sha256File(filePath) {
  const data = await readFile(filePath);
  return {
    sha256: createHash("sha256").update(data).digest("hex"),
    bytes: data.byteLength,
  };
}

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkFiles(full)));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

export async function analyzeMediaFootprint(publicRoot) {
  const audioDir = join(publicRoot, "audio");
  const texturesDir = join(publicRoot, "textures");
  const audioFiles = await walkFiles(audioDir);

  let wavCount = 0;
  let wavBytes = 0;
  let jsonCount = 0;
  let jsonBytes = 0;
  let otherAudioBytes = 0;

  for (const file of audioFiles) {
    const info = await stat(file);
    const ext = extname(file).toLowerCase();
    if (ext === ".wav") {
      wavCount += 1;
      wavBytes += info.size;
    } else if (ext === ".json") {
      jsonCount += 1;
      jsonBytes += info.size;
    } else {
      otherAudioBytes += info.size;
    }
  }

  const textureEntries = await readdir(texturesDir, { withFileTypes: true }).catch(() => []);
  const textureFiles = [];
  let textureBytes = 0;
  for (const entry of textureEntries) {
    if (!entry.isFile()) continue;
    const full = join(texturesDir, entry.name);
    const info = await stat(full);
    textureBytes += info.size;
    textureFiles.push({ name: entry.name, bytes: info.size });
  }

  let assistantPngBytes = 0;
  try {
    const st = await stat(join(publicRoot, "mam-assistant.png"));
    assistantPngBytes = st.size;
  } catch {
    assistantPngBytes = 0;
  }

  return {
    publicRoot: resolve(publicRoot),
    audio: {
      wavCount,
      wavBytes,
      jsonCount,
      jsonBytes,
      otherBytes: otherAudioBytes,
      totalBytes: wavBytes + jsonBytes + otherAudioBytes,
    },
    textures: {
      count: textureFiles.length,
      totalBytes: textureBytes,
      files: textureFiles,
    },
    assistantPngBytes,
  };
}

async function probeDurationSeconds(filePath) {
  const { stdout } = await execFileAsync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { windowsHide: true, timeout: 30000 },
  );
  const parsed = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`FFPROBE_INVALID_DURATION: ${filePath} -> "${stdout.trim()}"`);
  }
  return parsed;
}

export async function convertImageToWebp({ inputPath, outputPath, maxWidth, quality = 84 }) {
  await mkdir(dirname(outputPath), { recursive: true });
  const srcStat = await stat(inputPath);
  const scaleFilter = `scale='min(${Math.max(16, Math.trunc(maxWidth))},iw)':-2:flags=lanczos`;
  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-i",
      inputPath,
      "-vf",
      scaleFilter,
      "-c:v",
      "libwebp",
      "-quality",
      String(quality),
      "-compression_level",
      "5",
      outputPath,
    ],
    { windowsHide: true, timeout: 60000 },
  );
  const outDigest = await sha256File(outputPath);
  const savingsPercent = Number(
    (((srcStat.size - outDigest.bytes) / Math.max(1, srcStat.size)) * 100).toFixed(2),
  );
  return {
    sourceBytes: srcStat.size,
    outputBytes: outDigest.bytes,
    savingsPercent,
    sha256: outDigest.sha256,
  };
}

export async function convertTexturesToWebp({ publicRoot, outDir, allowInPlace = false }) {
  const safeOut = validateOutputDirectorySafety(outDir, publicRoot, allowInPlace);
  const texturesDir = join(publicRoot, "textures");
  const available = new Set(await readdir(texturesDir).catch(() => []));
  const convertedFiles = [];
  let totalSourceBytes = 0;
  let totalWebp2kBytes = 0;
  let totalWebp1kBytes = 0;

  const targetNames = [...available].filter((name) =>
    /\.(png|jpe?g)$/i.test(name) && (EARTH_TEXTURE_FILES.includes(name) || name.startsWith("earth-")),
  );

  for (const name of targetNames.sort()) {
    const inputPath = join(texturesDir, name);
    const stem = basename(name, extname(name));

    const rel2k = `textures/2k/${stem}.webp`;
    const res2k = await convertImageToWebp({
      inputPath,
      outputPath: safeJoin(safeOut, rel2k),
      maxWidth: 2048,
      quality: 84,
    });
    totalSourceBytes += res2k.sourceBytes;
    totalWebp2kBytes += res2k.outputBytes;
    convertedFiles.push({
      tier: "2k",
      sourceName: name,
      relativePath: rel2k,
      ...res2k,
    });

    const rel1k = `textures/1k/${stem}.webp`;
    const res1k = await convertImageToWebp({
      inputPath,
      outputPath: safeJoin(safeOut, rel1k),
      maxWidth: 1024,
      quality: 80,
    });
    totalWebp1kBytes += res1k.outputBytes;
    convertedFiles.push({
      tier: "1k",
      sourceName: name,
      relativePath: rel1k,
      ...res1k,
    });
  }

  const assistantPath = join(publicRoot, "mam-assistant.png");
  try {
    await stat(assistantPath);
    const relAvatar = "mam-assistant.webp";
    const avatarRes = await convertImageToWebp({
      inputPath: assistantPath,
      outputPath: safeJoin(safeOut, relAvatar),
      maxWidth: 256,
      quality: 85,
    });
    convertedFiles.push({
      tier: "avatar",
      sourceName: "mam-assistant.png",
      relativePath: relAvatar,
      ...avatarRes,
    });
  } catch {
    // Optional fixture may omit mam-assistant.png
  }

  return {
    convertedFiles,
    totalSourceBytes,
    totalWebp2kBytes,
    totalWebp1kBytes,
  };
}

export async function transcodeWavPair({ wavPath, opusPath, aacPath }) {
  await mkdir(dirname(opusPath), { recursive: true });
  await mkdir(dirname(aacPath), { recursive: true });

  const srcInfo = await stat(wavPath);
  const srcDuration = await probeDurationSeconds(wavPath);

  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-i",
      wavPath,
      "-vn",
      "-c:a",
      "libopus",
      "-b:a",
      "32k",
      "-vbr",
      "on",
      "-application",
      "voip",
      "-ar",
      "24000",
      "-ac",
      "1",
      opusPath,
    ],
    { windowsHide: true, timeout: 60000 },
  );

  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-i",
      wavPath,
      "-vn",
      "-c:a",
      "aac",
      "-b:a",
      "48k",
      "-ar",
      "24000",
      "-ac",
      "1",
      "-movflags",
      "+faststart",
      aacPath,
    ],
    { windowsHide: true, timeout: 60000 },
  );

  const [opusDuration, aacDuration, opusDigest, aacDigest] = await Promise.all([
    probeDurationSeconds(opusPath),
    probeDurationSeconds(aacPath),
    sha256File(opusPath),
    sha256File(aacPath),
  ]);

  const opusDelta = Math.abs(srcDuration - opusDuration);
  const aacDelta = Math.abs(srcDuration - aacDuration);
  if (opusDelta > 0.25 || aacDelta > 0.25) {
    throw new Error(
      `DURATION_DRIFT_EXCEEDED: ${wavPath} src=${srcDuration}s opus=${opusDuration}s aac=${aacDuration}s`,
    );
  }

  return {
    sourceBytes: srcInfo.size,
    durationSeconds: Number(srcDuration.toFixed(4)),
    opus: {
      bytes: opusDigest.bytes,
      sha256: opusDigest.sha256,
      durationDeltaMs: Math.round(opusDelta * 1000),
      savingsPercent: Number((((srcInfo.size - opusDigest.bytes) / Math.max(1, srcInfo.size)) * 100).toFixed(2)),
    },
    aac: {
      bytes: aacDigest.bytes,
      sha256: aacDigest.sha256,
      durationDeltaMs: Math.round(aacDelta * 1000),
      savingsPercent: Number((((srcInfo.size - aacDigest.bytes) / Math.max(1, srcInfo.size)) * 100).toFixed(2)),
    },
  };
}

function selectStratifiedFiles(filesWithSize, limit) {
  if (limit <= 0 || filesWithSize.length <= limit) return filesWithSize;
  const sorted = [...filesWithSize].sort((a, b) => a.size - b.size || a.relPath.localeCompare(b.relPath));
  const picked = [];
  const step = (sorted.length - 1) / Math.max(1, limit - 1);
  const used = new Set();
  for (let i = 0; i < limit; i++) {
    const idx = Math.min(sorted.length - 1, Math.round(i * step));
    if (!used.has(idx) && sorted[idx]) {
      used.add(idx);
      picked.push(sorted[idx]);
    }
  }
  return picked;
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(Math.max(1, concurrency), items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function convertAudioSampleToOpusAac({
  publicRoot,
  outDir,
  sampleCount = 40,
  all = false,
  concurrency = 4,
  allowInPlace = false,
  resume = false,
}) {
  const safeOut = validateOutputDirectorySafety(outDir, publicRoot, allowInPlace);
  const audioDir = join(publicRoot, "audio");
  const allFiles = await walkFiles(audioDir);
  const wavFiles = allFiles.filter((f) => extname(f).toLowerCase() === ".wav");

  const withStats = await Promise.all(
    wavFiles.map(async (fullPath) => {
      const info = await stat(fullPath);
      const relPath = relative(audioDir, fullPath).replaceAll(sep, "/");
      return { fullPath, relPath, size: info.size };
    }),
  );

  let selected;
  if (all) {
    selected = withStats.sort((a, b) => a.relPath.localeCompare(b.relPath));
  } else {
    const enFiles = withStats.filter((f) => f.relPath.startsWith("en/"));
    const zhFiles = withStats.filter((f) => f.relPath.startsWith("zh/"));
    if (enFiles.length > 0 && zhFiles.length > 0) {
      const half = Math.max(1, Math.floor(sampleCount / 2));
      selected = [
        ...selectStratifiedFiles(enFiles, half),
        ...selectStratifiedFiles(zhFiles, sampleCount - half),
      ];
    } else {
      selected = selectStratifiedFiles(withStats, sampleCount);
    }
  }

  const entries = await runPool(selected, concurrency, async (item) => {
    const stemRel = item.relPath.replace(/\.wav$/i, "");
    const opusRel = `audio/${stemRel}.opus`;
    const aacRel = `audio/${stemRel}.m4a`;
    const opusPath = safeJoin(safeOut, opusRel);
    const aacPath = safeJoin(safeOut, aacRel);
    if (resume) {
      try {
        const [srcInfo, opusStat, aacStat] = await Promise.all([
          stat(item.fullPath),
          stat(opusPath),
          stat(aacPath),
        ]);
        if (opusStat.size > 0 && aacStat.size > 0) {
          const [srcDuration, opusDuration, aacDuration, opusDigest, aacDigest] = await Promise.all([
            probeDurationSeconds(item.fullPath),
            probeDurationSeconds(opusPath),
            probeDurationSeconds(aacPath),
            sha256File(opusPath),
            sha256File(aacPath),
          ]);
          const opusDelta = Math.abs(srcDuration - opusDuration);
          const aacDelta = Math.abs(srcDuration - aacDuration);
          if (opusDelta <= 0.25 && aacDelta <= 0.25) {
            return {
              sourceRelativePath: `audio/${item.relPath}`,
              sourceBytes: srcInfo.size,
              durationSeconds: Number(srcDuration.toFixed(4)),
              reused: true,
              opus: {
                relativePath: opusRel,
                bytes: opusDigest.bytes,
                sha256: opusDigest.sha256,
                durationDeltaMs: Math.round(opusDelta * 1000),
                savingsPercent: Number((((srcInfo.size - opusDigest.bytes) / Math.max(1, srcInfo.size)) * 100).toFixed(2)),
              },
              aac: {
                relativePath: aacRel,
                bytes: aacDigest.bytes,
                sha256: aacDigest.sha256,
                durationDeltaMs: Math.round(aacDelta * 1000),
                savingsPercent: Number((((srcInfo.size - aacDigest.bytes) / Math.max(1, srcInfo.size)) * 100).toFixed(2)),
              },
            };
          }
        }
      } catch {
        // Not cached yet -> transcode below
      }
    }
    const pair = await transcodeWavPair({
      wavPath: item.fullPath,
      opusPath,
      aacPath,
    });
    return {
      sourceRelativePath: `audio/${item.relPath}`,
      sourceBytes: pair.sourceBytes,
      durationSeconds: pair.durationSeconds,
      reused: false,
      opus: { relativePath: opusRel, ...pair.opus },
      aac: { relativePath: aacRel, ...pair.aac },
    };
  });

  const sourceBytes = entries.reduce((acc, e) => acc + e.sourceBytes, 0);
  const opusTotalBytes = entries.reduce((acc, e) => acc + e.opus.bytes, 0);
  const aacTotalBytes = entries.reduce((acc, e) => acc + e.aac.bytes, 0);

  return {
    convertedCount: entries.length,
    totalAvailableWavs: wavFiles.length,
    sourceBytes,
    opusTotalBytes,
    aacTotalBytes,
    opusSavingsPercent: Number((((sourceBytes - opusTotalBytes) / Math.max(1, sourceBytes)) * 100).toFixed(2)),
    aacSavingsPercent: Number((((sourceBytes - aacTotalBytes) / Math.max(1, sourceBytes)) * 100).toFixed(2)),
    entries,
  };
}

export async function verifyStagedMediaManifest(manifestPath, stagedRoot) {
  const raw = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(raw);
  const root = resolve(stagedRoot);
  let checkedFiles = 0;

  async function verifyEntry(relativePath, expectedBytes, expectedSha256) {
    const full = safeJoin(root, relativePath);
    const actual = await sha256File(full);
    if (actual.bytes !== expectedBytes) {
      throw new Error(`SIZE_MISMATCH: ${relativePath} expected=${expectedBytes} actual=${actual.bytes}`);
    }
    if (actual.sha256 !== expectedSha256) {
      throw new Error(`CHECKSUM_MISMATCH: ${relativePath} expected=${expectedSha256} actual=${actual.sha256}`);
    }
    checkedFiles += 1;
  }

  for (const tex of manifest.textures ?? []) {
    await verifyEntry(tex.relativePath, tex.outputBytes, tex.sha256);
  }
  for (const audio of manifest.audio ?? []) {
    await verifyEntry(audio.opus.relativePath, audio.opus.bytes, audio.opus.sha256);
    await verifyEntry(audio.aac.relativePath, audio.aac.bytes, audio.aac.sha256);
  }

  return { ok: true, checkedFiles, generatedAt: manifest.generatedAt };
}

export async function runMediaOptimization({
  publicRoot = fileURLToPath(new URL("../apps/web/public", import.meta.url)),
  outDir,
  textures = true,
  audioSample = 0,
  audioAll = false,
  concurrency = 4,
  allowInPlace = false,
  resume = false,
}) {
  if (!outDir) throw new Error("outDir is required");
  const safeOut = validateOutputDirectorySafety(outDir, publicRoot, allowInPlace);
  await mkdir(safeOut, { recursive: true });

  const footprint = await analyzeMediaFootprint(publicRoot);
  const textureResult = textures
    ? await convertTexturesToWebp({ publicRoot, outDir: safeOut, allowInPlace })
    : { convertedFiles: [], totalSourceBytes: 0, totalWebp2kBytes: 0, totalWebp1kBytes: 0 };

  const audioResult =
    audioAll || audioSample > 0
      ? await convertAudioSampleToOpusAac({
          publicRoot,
          outDir: safeOut,
          sampleCount: audioSample,
          all: audioAll,
          concurrency,
          allowInPlace,
          resume,
        })
      : {
          convertedCount: 0,
          totalAvailableWavs: footprint.audio.wavCount,
          sourceBytes: 0,
          opusTotalBytes: 0,
          aacTotalBytes: 0,
          opusSavingsPercent: 0,
          aacSavingsPercent: 0,
          entries: [],
        };

  const manifest = {
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    publicRoot: resolve(publicRoot),
    footprint,
    summary: {
      textures: {
        count: textureResult.convertedFiles.length,
        totalSourceBytes: textureResult.totalSourceBytes,
        totalWebp2kBytes: textureResult.totalWebp2kBytes,
        totalWebp1kBytes: textureResult.totalWebp1kBytes,
      },
      audio: {
        convertedCount: audioResult.convertedCount,
        totalAvailableWavs: audioResult.totalAvailableWavs,
        sourceBytes: audioResult.sourceBytes,
        opusTotalBytes: audioResult.opusTotalBytes,
        aacTotalBytes: audioResult.aacTotalBytes,
        opusSavingsPercent: audioResult.opusSavingsPercent,
        aacSavingsPercent: audioResult.aacSavingsPercent,
      },
    },
    textures: textureResult.convertedFiles,
    audio: audioResult.entries,
  };

  const manifestPath = safeJoin(safeOut, "staged-manifest.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  if (audioResult.entries.length > 0) {
    const compressedMap = Object.fromEntries(
      audioResult.entries.map((e) => [
        `/${e.sourceRelativePath}`,
        {
          opus: `/${e.opus.relativePath.replace(/^audio\//, "audio-compressed/")}`,
          aac: `/${e.aac.relativePath.replace(/^audio\//, "audio-compressed/")}`,
          opusBytes: e.opus.bytes,
          aacBytes: e.aac.bytes,
          opusSha256: e.opus.sha256,
          aacSha256: e.aac.sha256,
        },
      ]),
    );
    const compressedManifestPath = safeJoin(safeOut, "audio/audio-compressed-manifest.json");
    await mkdir(dirname(compressedManifestPath), { recursive: true });
    await writeFile(compressedManifestPath, `${JSON.stringify({ schemaVersion: 1, generatedAt: manifest.generatedAt, count: audioResult.entries.length, variants: compressedMap })}\n`, "utf8");
  }

  return {
    manifestPath,
    manifest,
    textures: textureResult,
    audio: audioResult,
  };
}

function parseCliArgs(argv) {
  const opts = {
    publicRoot: fileURLToPath(new URL("../apps/web/public", import.meta.url)),
    outDir: "",
    textures: false,
    audioSample: 0,
    audioAll: false,
    concurrency: 4,
    verifyOnly: false,
    allowInPlace: false,
    resume: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--public-root") opts.publicRoot = argv[++i] ?? opts.publicRoot;
    else if (arg === "--out-dir") opts.outDir = argv[++i] ?? "";
    else if (arg === "--textures") opts.textures = true;
    else if (arg === "--audio-sample") opts.audioSample = Number(argv[++i] ?? 0);
    else if (arg === "--audio-all") opts.audioAll = true;
    else if (arg === "--concurrency") opts.concurrency = Number(argv[++i] ?? 4);
    else if (arg === "--verify-only") opts.verifyOnly = true;
    else if (arg === "--allow-in-place") opts.allowInPlace = true;
    else if (arg === "--resume") opts.resume = true;
  }
  return opts;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const opts = parseCliArgs(process.argv.slice(2));
  if (!opts.outDir) {
    console.error("Usage: node scripts/optimize-media-assets.mjs --out-dir <dir> [--textures] [--audio-sample N] [--audio-all] [--verify-only]");
    process.exit(2);
  }
  if (opts.verifyOnly) {
    const result = await verifyStagedMediaManifest(safeJoin(resolve(opts.outDir), "staged-manifest.json"), opts.outDir);
    console.log(JSON.stringify(result, null, 2));
  } else {
    const result = await runMediaOptimization(opts);
    console.log(
      JSON.stringify(
        {
          manifestPath: result.manifestPath,
          footprint: result.manifest.footprint,
          summary: result.manifest.summary,
        },
        null,
        2,
      ),
    );
  }
}
