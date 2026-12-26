import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const MAX_PARITY_DRIFT_MS = 60;
export const MAX_PARITY_CHAO_MAE = 0.25;
export const MIN_PARITY_CORRELATION = 0.9;
export const MIN_VOICED_RECALL = 0.95;

let dspModulesPromise = null;

async function loadDspModules() {
  if (!dspModulesPromise) {
    dspModulesPromise = (async () => {
      try {
        const { register } = await import("tsx/esm/api");
        register();
      } catch {
        // Already running under tsx or preloaded TypeScript loader
      }
      const [pitchTracker, alignmentPacing, dictationEngine, audioContract] = await Promise.all([
        import("../packages/contracts/pitch-tracker.ts"),
        import("../packages/contracts/alignment-pacing.ts"),
        import("../packages/contracts/dictation-engine.ts"),
        import("../packages/contracts/audio.ts"),
      ]);
      return { pitchTracker, alignmentPacing, dictationEngine, audioContract };
    })();
  }
  return dspModulesPromise;
}

function isSubPath(parentPath, candidatePath) {
  const parent = resolve(parentPath);
  const candidate = resolve(candidatePath);
  const rel = relative(parent, candidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function safeJoin(baseDir, relPath) {
  const normalized = String(relPath ?? "").replaceAll("\\", "/").replace(/^\/+/, "");
  if (
    !normalized ||
    isAbsolute(normalized) ||
    normalized.split("/").some((part) => part === ".." || part === "")
  ) {
    throw new Error(`PATH_TRAVERSAL_REJECTED: ${relPath}`);
  }
  const target = resolve(baseDir, normalized);
  if (!isSubPath(baseDir, target)) {
    throw new Error(`PATH_TRAVERSAL_REJECTED: ${relPath}`);
  }
  return target;
}

export function evaluateParityMetrics({
  driftMs,
  mae,
  correlation,
  voicedRecall = 1,
  pacingRegression = false,
  boundaryMismatch = false,
}) {
  const reasons = [];
  if (!Number.isFinite(driftMs) || driftMs > MAX_PARITY_DRIFT_MS) {
    reasons.push(`DURATION_DRIFT_EXCEEDED: ${driftMs}ms > ${MAX_PARITY_DRIFT_MS}ms`);
  }
  if (!Number.isFinite(mae) || mae > MAX_PARITY_CHAO_MAE) {
    reasons.push(`CHAO_MAE_EXCEEDED: ${mae} > ${MAX_PARITY_CHAO_MAE}`);
  }
  if (!Number.isFinite(correlation) || correlation < MIN_PARITY_CORRELATION) {
    reasons.push(`CORRELATION_BELOW_THRESHOLD: ${correlation} < ${MIN_PARITY_CORRELATION}`);
  }
  if (!Number.isFinite(voicedRecall) || voicedRecall < MIN_VOICED_RECALL) {
    reasons.push(`VOICED_RECALL_BELOW_THRESHOLD: ${voicedRecall} < ${MIN_VOICED_RECALL}`);
  }
  if (pacingRegression) {
    reasons.push("PACING_QUIET_REGRESSION");
  }
  if (boundaryMismatch) {
    reasons.push("SENTENCE_BOUNDARY_MISMATCH");
  }
  return {
    ok: reasons.length === 0,
    reasons,
  };
}

function alignContoursByTimestamp(wavContour, opusContour) {
  if (!wavContour.length) {
    return { pairedWav: [], pairedOpus: [], voicedRecall: 1 };
  }
  if (!opusContour.length) {
    return { pairedWav: [], pairedOpus: [], voicedRecall: 0 };
  }
  const opusByTick = new Map();
  for (const pt of opusContour) {
    const tick = Math.round(pt.timeSeconds * 100);
    if (!opusByTick.has(tick)) {
      opusByTick.set(tick, pt);
    }
  }
  const pairedWav = [];
  const pairedOpus = [];
  for (const pt of wavContour) {
    const tick = Math.round(pt.timeSeconds * 100);
    const match =
      opusByTick.get(tick) ??
      opusByTick.get(tick + 1) ??
      opusByTick.get(tick - 1);
    if (match) {
      pairedWav.push(pt);
      pairedOpus.push({
        timeSeconds: pt.timeSeconds,
        frequencyHz: match.frequencyHz,
        confidence: match.confidence,
      });
    }
  }
  const voicedRecall = Number((pairedWav.length / wavContour.length).toFixed(4));
  return { pairedWav, pairedOpus, voicedRecall };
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

async function decodeAudioToMonoFloat32(filePath, targetRate = 16000) {
  const { stdout } = await execFileAsync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      filePath,
      "-f",
      "f32le",
      "-acodec",
      "pcm_f32le",
      "-ac",
      "1",
      "-ar",
      String(targetRate),
      "pipe:1",
    ],
    {
      encoding: "buffer",
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
      timeout: 60000,
    },
  );
  const buf = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout);
  const sampleCount = Math.floor(buf.byteLength / 4);
  const pcm = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    pcm[i] = buf.readFloatLE(i * 4);
  }
  return pcm;
}

function selectStratified(items, limit) {
  if (limit <= 0 || items.length <= limit) return items;
  const sorted = [...items].sort((a, b) => a.bytes - b.bytes || a.src.localeCompare(b.src));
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

async function loadAlignment(publicRoot, asset) {
  if (asset.alignment) return asset.alignment;
  if (typeof asset.alignmentSrc !== "string" || !asset.alignmentSrc.startsWith("/audio/")) {
    return null;
  }
  const alignPath = safeJoin(publicRoot, asset.alignmentSrc.slice(1));
  if (!existsSync(alignPath)) return null;
  const raw = await readFile(alignPath, "utf8");
  if (typeof asset.alignmentSha256 === "string" && asset.alignmentSha256.length === 64) {
    const digest = createHash("sha256").update(raw, "utf8").digest("hex");
    if (digest !== asset.alignmentSha256) {
      throw new Error(`ALIGNMENT_SHA256_MISMATCH: ${asset.alignmentSrc}`);
    }
  }
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && "alignment" in parsed && parsed.alignment) {
    return parsed.alignment;
  }
  return parsed;
}

function resolveCompressedRelPath(urlOrRel) {
  const raw = String(urlOrRel ?? "").trim();
  if (raw.startsWith("/audio-compressed/")) {
    return raw.slice("/audio-compressed/".length);
  }
  if (raw.startsWith("/")) {
    return raw.slice(1);
  }
  return raw;
}

async function loadCompressedVariants(compressedRoot) {
  const runtimePath = join(compressedRoot, "audio-compressed-manifest.json");
  if (existsSync(runtimePath)) {
    const data = JSON.parse(await readFile(runtimePath, "utf8"));
    return data.variants ?? {};
  }
  const stagedPath = join(compressedRoot, "staged-manifest.json");
  if (existsSync(stagedPath)) {
    const staged = JSON.parse(await readFile(stagedPath, "utf8"));
    const map = {};
    for (const entry of staged.audio ?? []) {
      map[`/${entry.sourceRelativePath}`] = {
        opus: entry.opus?.relativePath,
        aac: entry.aac?.relativePath,
      };
    }
    return map;
  }
  throw new Error(`COMPRESSED_MANIFEST_NOT_FOUND in ${compressedRoot}`);
}

export async function verifyCodecParity({
  publicRoot = fileURLToPath(new URL("../apps/web/public", import.meta.url)),
  compressedRoot = fileURLToPath(new URL("../apps/web/public/audio-compressed", import.meta.url)),
  sampleCount = 20,
} = {}) {
  const { pitchTracker, alignmentPacing, dictationEngine, audioContract } = await loadDspModules();
  const resolvedPub = resolve(publicRoot);
  const resolvedCompressed = resolve(compressedRoot);

  const manifestRaw = await readFile(join(resolvedPub, "audio", "manifest.json"), "utf8");
  const manifest = JSON.parse(manifestRaw);
  const variants = await loadCompressedVariants(resolvedCompressed);

  const candidates = [];
  for (const asset of manifest.assets ?? []) {
    if (!asset || typeof asset.src !== "string" || !asset.src.startsWith("/audio/")) continue;
    const variant = variants[asset.src];
    if (!variant?.opus) continue;
    const wavPath = safeJoin(resolvedPub, asset.src.slice(1));
    const opusPath = safeJoin(resolvedCompressed, resolveCompressedRelPath(variant.opus));
    if (!existsSync(wavPath) || !existsSync(opusPath)) continue;
    const aacPath = variant.aac
      ? safeJoin(resolvedCompressed, resolveCompressedRelPath(variant.aac))
      : null;
    candidates.push({
      asset,
      src: asset.src,
      language: asset.language,
      bytes: Number(asset.bytes ?? asset.durationSeconds * 48000 ?? 1),
      wavPath,
      opusPath,
      aacPath: aacPath && existsSync(aacPath) ? aacPath : null,
    });
  }

  const supportedLanguages = ["en", "zh", "vi"];
  const activeGroups = supportedLanguages
    .map((lang) => candidates.filter((c) => c.language === lang))
    .filter((group) => group.length > 0);
  let selected;
  if (activeGroups.length >= 2) {
    const totalActive = activeGroups.reduce((sum, group) => sum + group.length, 0);
    const limit = sampleCount > 0 ? Math.min(sampleCount, totalActive) : totalActive;
    const budgets = activeGroups.map(() => 0);
    let remaining = limit;
    while (remaining > 0) {
      let allocated = false;
      for (let i = 0; i < activeGroups.length && remaining > 0; i++) {
        if (budgets[i] < activeGroups[i].length) {
          budgets[i] += 1;
          remaining -= 1;
          allocated = true;
        }
      }
      if (!allocated) break;
    }
    selected = activeGroups.flatMap((group, idx) => selectStratified(group, budgets[idx]));
  } else {
    selected = selectStratified(candidates, sampleCount);
  }

  const sampleRate = 16000;
  const failures = [];
  const samples = [];
  let maxDriftMs = 0;
  let maeSum = 0;
  let minCorrelation = selected.length > 0 ? 1 : 0;

  for (const item of selected) {
    const [wavDur, opusDur, wavPcm, opusPcm, alignment] = await Promise.all([
      probeDurationSeconds(item.wavPath),
      probeDurationSeconds(item.opusPath),
      decodeAudioToMonoFloat32(item.wavPath, sampleRate),
      decodeAudioToMonoFloat32(item.opusPath, sampleRate),
      loadAlignment(resolvedPub, item.asset),
    ]);

    const driftMs = Math.round(Math.abs(wavDur - opusDur) * 1000);
    const wavContour = pitchTracker.extractPitchContour(wavPcm, sampleRate);
    const opusContour = pitchTracker.extractPitchContour(opusPcm, sampleRate);
    const { pairedWav, pairedOpus, voicedRecall } = alignContoursByTimestamp(
      wavContour,
      opusContour,
    );
    const wavChao = pitchTracker.normalizeToChaoScale(pairedWav);
    const opusChao = pitchTracker.normalizeToChaoScale(pairedOpus);

    let mae = 0;
    let correlation = 1;
    if (wavContour.length >= 2) {
      if (wavChao.length < 2 || opusChao.length < 2) {
        mae = 4;
        correlation = 0;
      } else {
        const comparison = pitchTracker.compareToneContours(opusChao, wavChao);
        mae = comparison.mae;
        correlation = comparison.correlation;
      }
    }

    let pacingRegression = false;
    let boundaryMismatch = false;
    if (alignment) {
      const contractMatch = audioContract.findAudioSample(
        { schemaVersion: 1, assets: [{ ...item.asset, alignment }] },
        item.asset.text,
        item.asset.language,
      );
      if (!contractMatch) {
        boundaryMismatch = true;
      }

      const wavPacing = alignmentPacing.analyzeWordLevelPacingAndPitch({
        pcm: wavPcm,
        sampleRate,
        text: item.asset.text,
        alignment,
        precomputedContour: wavContour,
      });
      const opusPacing = alignmentPacing.analyzeWordLevelPacingAndPitch({
        pcm: opusPcm,
        sampleRate,
        text: item.asset.text,
        alignment,
        precomputedContour: opusContour,
      });
      const voicedQuietFlip = wavPacing.words.some(
        (w, idx) =>
          w.pacingStatus !== "quiet" &&
          w.voicedPointCount >= 2 &&
          opusPacing.words[idx]?.pacingStatus === "quiet",
      );
      const anyQuietFlips = wavPacing.words.filter(
        (w, idx) => w.pacingStatus !== "quiet" && opusPacing.words[idx]?.pacingStatus === "quiet",
      ).length;
      const unvoicedFlipRatio =
        wavPacing.words.length > 0 ? anyQuietFlips / wavPacing.words.length : 0;
      pacingRegression =
        voicedQuietFlip ||
        wavPacing.overallPaceLabel !== opusPacing.overallPaceLabel ||
        unvoicedFlipRatio > 0.05;

      const sentences = dictationEngine.segmentAlignmentIntoSentences(item.asset.text, alignment);
      if (sentences.some((seg) => seg.endSeconds > opusDur + MAX_PARITY_DRIFT_MS / 1000)) {
        boundaryMismatch = true;
      }
    }

    const evaluation = evaluateParityMetrics({
      driftMs,
      mae,
      correlation,
      voicedRecall,
      pacingRegression,
      boundaryMismatch,
    });

    maxDriftMs = Math.max(maxDriftMs, driftMs);
    maeSum += mae;
    minCorrelation = Math.min(minCorrelation, correlation);

    const record = {
      id: item.asset.id ?? item.src,
      language: item.language,
      src: item.src,
      driftMs,
      mae,
      correlation,
      voicedRecall,
      pacingRegression,
      boundaryMismatch,
      voicedWav: wavContour.length,
      voicedOpus: opusContour.length,
      ok: evaluation.ok,
      reasons: evaluation.reasons,
    };
    samples.push(record);
    if (!evaluation.ok) {
      failures.push(record);
    }
  }

  const checked = samples.length;
  const meanChaoMae = checked > 0 ? Number((maeSum / checked).toFixed(4)) : 1;
  const ok =
    checked > 0 &&
    failures.length === 0 &&
    maxDriftMs <= MAX_PARITY_DRIFT_MS &&
    meanChaoMae <= MAX_PARITY_CHAO_MAE &&
    minCorrelation >= MIN_PARITY_CORRELATION;

  return {
    ok,
    checked,
    maxDriftMs,
    meanChaoMae,
    minCorrelation: Number(minCorrelation.toFixed(4)),
    failures,
    samples,
  };
}

export function parseParityCliArgs(argv) {
  const opts = {
    publicRoot: fileURLToPath(new URL("../apps/web/public", import.meta.url)),
    compressedRoot: fileURLToPath(new URL("../apps/web/public/audio-compressed", import.meta.url)),
    sampleCount: 20,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--public-root") opts.publicRoot = argv[++i] ?? opts.publicRoot;
    else if (arg === "--compressed-root") opts.compressedRoot = argv[++i] ?? opts.compressedRoot;
    else if (arg === "--sample-count") opts.sampleCount = Number(argv[++i] ?? 20);
  }
  return opts;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const opts = parseParityCliArgs(process.argv.slice(2));
  const report = await verifyCodecParity(opts);
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
