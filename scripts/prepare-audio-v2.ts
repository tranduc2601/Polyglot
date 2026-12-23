import { createHash } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import {
  audioAlignment,
  type AudioAlignment,
  type AudioAsset,
  type AudioLanguage,
  type AudioToken,
} from "../packages/contracts/audio.js";
import { lessons } from "../apps/learning/content.js";
import { buildAudioCatalog, type AudioInput } from "./audio-catalog.js";
import {
  buildMultiVoiceDialogueAlignment,
  parseMultiSpeakerDialogue,
  tokenizeSourceUnits,
  type MultiVoiceTurnTiming,
  type ParsedMultiSpeakerDialogue,
  type TurnWordTiming,
} from "./audio/dialogue-turns.js";

const execFileAsync = promisify(execFile);

export const VOICE_POOLS: Record<AudioLanguage, readonly string[]> = {
  en: [
    "en-US-AvaNeural",
    "en-US-AndrewNeural",
    "en-US-EmmaNeural",
    "en-US-BrianNeural",
  ],
  zh: [
    "zh-CN-XiaoxiaoNeural",
    "zh-CN-YunxiNeural",
    "zh-CN-XiaoyiNeural",
    "zh-CN-YunyangNeural",
  ],
  vi: ["vi-VN-HoaiMyNeural", "vi-VN-NamMinhNeural"],
};

export const SAMPLE_RATE_BY_LANGUAGE: Record<AudioLanguage, number> = {
  en: 22050,
  zh: 24000,
  vi: 24000,
};

export const LOCALE_BY_LANGUAGE: Record<AudioLanguage, string> = {
  en: "en-US",
  zh: "zh-CN",
  vi: "vi-VN",
};

export const DEFAULT_TURN_PAUSE_SECONDS = 0.32;
export const DEFAULT_WORKER_RETRIES = 6;
export const DEFAULT_FAILURE_COOLDOWN_MS = 5000;
const MIN_TOKEN_SECONDS = 0.001;

export interface WorkerBoundary {
  text: string;
  startSeconds: number;
  endSeconds: number;
}

export interface WorkerSynthesisRequest {
  text: string;
  voice: string;
  outWav: string;
  sampleRate: number;
  retries: number;
  delayMs: number;
}

export interface WorkerSynthesisResult {
  wavPath: string;
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  bytes: number;
  sha256: string;
  peak: number;
  rms: number;
  boundaries: WorkerBoundary[];
  boundaryMode: "WordBoundary" | "SentenceBoundary" | "none";
  attempts: number;
}

export type TurnSynthesizer = (
  request: WorkerSynthesisRequest,
) => Promise<WorkerSynthesisResult>;

export interface Wave5Target {
  id: string;
  language: AudioLanguage;
  text: string;
  kind: "dialogue" | "vi";
  parsed?: ParsedMultiSpeakerDialogue;
}

export interface Wave5DiscoveryResult {
  dialogues: Wave5Target[];
  viItems: Wave5Target[];
  allTargets: Wave5Target[];
  counts: {
    enDialogues: number;
    zhDialogues: number;
    dialogues: number;
    vi: number;
    total: number;
  };
}

export interface WavInspection {
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  bytes: number;
  sha256: string;
  peak: number;
  rms: number;
}

export interface CliOptions {
  dryRun: boolean;
  onlyDialogues: boolean;
  onlyVi: boolean;
  limit: number;
  outDir: string;
  concurrency: number;
  delayMs: number;
  pauseSeconds: number;
  force: boolean;
}

export interface GeneratedAudioRecord {
  id: string;
  language: AudioLanguage;
  kind: "dialogue" | "vi";
  reused: boolean;
  voices: string[];
  wavPath: string;
  sidecarPath: string;
  asset: AudioAsset;
  alignment: AudioAlignment;
}

export interface FailedAudioItem {
  id: string;
  language: AudioLanguage;
  error: string;
}

function sha256Hex(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function roundSeconds(value: number): number {
  return Number(value.toFixed(6));
}

function normalizeForMatch(value: string): string {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function stableHashIndex(seed: string, modulo: number): number {
  const hex = sha256Hex(seed).slice(0, 8);
  return Number.parseInt(hex, 16) % Math.max(1, modulo);
}

export function computeWave5ContentHash(
  language: AudioLanguage,
  normalizedText: string,
  voices: readonly string[],
  sampleRate: number,
  pauseSeconds = 0,
): string {
  const payload = JSON.stringify({
    engine: "edge-tts-v2",
    language,
    pauseSeconds: Number(pauseSeconds.toFixed(3)),
    sampleRate,
    text: normalizedText,
    voices: [...voices],
  });
  return sha256Hex(payload);
}

export function discoverWave5Targets(
  repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
): Wave5DiscoveryResult {
  const retainedPath = join(repoRoot, "scripts", "audio-input.json");
  const retained = JSON.parse(readFileSync(retainedPath, "utf8")) as AudioInput[];
  const catalog = buildAudioCatalog(lessons, retained, [], {
    includeVietnamese: true,
  });

  const dialogues: Wave5Target[] = [];
  const viItems: Wave5Target[] = [];

  for (const item of catalog) {
    const normalizedText = item.text.normalize("NFC").trim();
    if (item.language === "vi") {
      viItems.push({
        id: item.id,
        language: "vi",
        text: normalizedText,
        kind: "vi",
      });
      continue;
    }
    const parsed = parseMultiSpeakerDialogue(normalizedText, item.language);
    if (parsed.isMultiSpeaker) {
      dialogues.push({
        id: item.id,
        language: item.language,
        text: normalizedText,
        kind: "dialogue",
        parsed,
      });
    }
  }

  const enDialogues = dialogues.filter((d) => d.language === "en").length;
  const zhDialogues = dialogues.filter((d) => d.language === "zh").length;

  return {
    dialogues,
    viItems,
    allTargets: [...dialogues, ...viItems],
    counts: {
      enDialogues,
      zhDialogues,
      dialogues: dialogues.length,
      vi: viItems.length,
      total: dialogues.length + viItems.length,
    },
  };
}

export function assignDialogueVoices(
  distinctSpeakers: readonly string[],
  language: "en" | "zh",
  seedId: string,
): Map<string, string> {
  const pool = VOICE_POOLS[language];
  const pairCount = Math.max(1, Math.floor(pool.length / 2));
  const startPairOffset = (stableHashIndex(seedId, pairCount) * 2) % pool.length;
  const assignments = new Map<string, string>();
  distinctSpeakers.forEach((speaker, idx) => {
    const voice = pool[(startPairOffset + idx) % pool.length]!;
    assignments.set(speaker, voice);
  });
  return assignments;
}

export function selectViVoice(itemId: string, index: number): string {
  const pool = VOICE_POOLS.vi;
  const offset = (stableHashIndex(itemId, pool.length) + index) % pool.length;
  return pool[offset]!;
}

function distributeSpanProportionally(
  units: readonly { start: number; end: number; text: string }[],
  windowStart: number,
  windowEnd: number,
): TurnWordTiming[] {
  const count = units.length;
  if (count === 0) return [];
  const safeStart = Math.max(0, windowStart);
  const minRequired = count * MIN_TOKEN_SECONDS;
  const safeEnd = Math.max(safeStart + minRequired, windowEnd);
  const totalSpan = safeEnd - safeStart;
  const weights = units.map((u) => Math.max(1, normalizeForMatch(u.text).length));
  const weightSum = weights.reduce((acc, w) => acc + w, 0);

  const out: TurnWordTiming[] = [];
  let cursor = safeStart;
  for (let i = 0; i < count; i++) {
    const remainingUnits = count - i - 1;
    const maxAllowedEnd = safeEnd - remainingUnits * MIN_TOKEN_SECONDS;
    const rawShare = (totalSpan * weights[i]!) / weightSum;
    const nextEnd =
      i === count - 1
        ? safeEnd
        : Math.min(maxAllowedEnd, Math.max(cursor + MIN_TOKEN_SECONDS, cursor + rawShare));
    out.push({
      startOffset: units[i]!.start,
      endOffset: units[i]!.end,
      startSeconds: roundSeconds(cursor),
      endSeconds: roundSeconds(nextEnd),
    });
    cursor = nextEnd;
  }
  return out;
}

export function mapBoundariesToSourceUnits(
  text: string,
  boundaries: readonly WorkerBoundary[],
  durationSeconds: number,
  offsetSeconds = 0,
): TurnWordTiming[] {
  const units = tokenizeSourceUnits(text);
  if (units.length === 0) return [];
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error("Invalid durationSeconds for unit mapping");
  }

  const normalizedUnits = units.map((u) => normalizeForMatch(u.text));
  const validBoundaries = boundaries
    .filter(
      (b) =>
        b &&
        typeof b.text === "string" &&
        Number.isFinite(b.startSeconds) &&
        Number.isFinite(b.endSeconds) &&
        b.endSeconds > b.startSeconds &&
        normalizeForMatch(b.text).length > 0,
    )
    .map((b) => ({
      norm: normalizeForMatch(b.text),
      start: Math.max(0, Math.min(b.startSeconds, durationSeconds)),
      end: Math.max(0, Math.min(b.endSeconds, durationSeconds)),
    }))
    .filter((b) => b.end > b.start);

  const assigned: ({ start: number; end: number } | null)[] = new Array(units.length).fill(null);
  let matchedUnits = 0;

  if (validBoundaries.length > 0) {
    let uIdx = 0;
    let bIdx = 0;
    while (uIdx < units.length && bIdx < validBoundaries.length) {
      const b = validBoundaries[bIdx]!;
      let matched = false;

      for (let lookahead = 0; lookahead <= 2 && uIdx + lookahead < units.length; lookahead++) {
        const startU = uIdx + lookahead;
        const unitNorm = normalizedUnits[startU]!;
        if (b.norm === unitNorm) {
          assigned[startU] = { start: b.start, end: b.end };
          matchedUnits += 1;
          uIdx = startU + 1;
          bIdx += 1;
          matched = true;
          break;
        }
        let concat = unitNorm;
        let spanEnd = startU;
        while (
          concat.length < b.norm.length &&
          spanEnd + 1 < units.length &&
          b.norm.startsWith(concat)
        ) {
          spanEnd += 1;
          concat += normalizedUnits[spanEnd]!;
        }
        if (concat === b.norm && spanEnd > startU) {
          const sliceUnits = units.slice(startU, spanEnd + 1);
          const distributed = distributeSpanProportionally(sliceUnits, b.start, b.end);
          for (let k = 0; k < distributed.length; k++) {
            assigned[startU + k] = {
              start: distributed[k]!.startSeconds,
              end: distributed[k]!.endSeconds,
            };
            matchedUnits += 1;
          }
          uIdx = spanEnd + 1;
          bIdx += 1;
          matched = true;
          break;
        }
        if (unitNorm.startsWith(b.norm) && unitNorm.length > b.norm.length) {
          let bConcat = b.norm;
          let bEndIdx = bIdx;
          let endSec = b.end;
          while (
            bConcat.length < unitNorm.length &&
            bEndIdx + 1 < validBoundaries.length &&
            unitNorm.startsWith(bConcat)
          ) {
            bEndIdx += 1;
            bConcat += validBoundaries[bEndIdx]!.norm;
            endSec = Math.max(endSec, validBoundaries[bEndIdx]!.end);
          }
          if (bConcat === unitNorm) {
            assigned[startU] = { start: b.start, end: endSec };
            matchedUnits += 1;
            uIdx = startU + 1;
            bIdx = bEndIdx + 1;
            matched = true;
            break;
          }
        }
      }
      if (!matched) {
        bIdx += 1;
      }
    }
  }

  let localTokens: TurnWordTiming[];
  if (matchedUnits === 0) {
    localTokens = distributeSpanProportionally(units, 0, durationSeconds);
  } else {
    localTokens = new Array(units.length);
    let idx = 0;
    while (idx < units.length) {
      if (assigned[idx] !== null) {
        localTokens[idx] = {
          startOffset: units[idx]!.start,
          endOffset: units[idx]!.end,
          startSeconds: assigned[idx]!.start,
          endSeconds: assigned[idx]!.end,
        };
        idx += 1;
        continue;
      }
      const gapStart = idx;
      while (idx < units.length && assigned[idx] === null) {
        idx += 1;
      }
      const gapEnd = idx;
      const winStart = gapStart > 0 ? localTokens[gapStart - 1]!.endSeconds : 0;
      const winEnd = gapEnd < units.length ? assigned[gapEnd]!.start : durationSeconds;
      const filled = distributeSpanProportionally(
        units.slice(gapStart, gapEnd),
        winStart,
        Math.max(winStart + (gapEnd - gapStart) * MIN_TOKEN_SECONDS, winEnd),
      );
      for (let k = 0; k < filled.length; k++) {
        localTokens[gapStart + k] = filled[k]!;
      }
    }
  }

  const shifted: TurnWordTiming[] = [];
  let prevEnd = roundSeconds(offsetSeconds);
  const maxEnd = roundSeconds(offsetSeconds + durationSeconds);
  for (let i = 0; i < localTokens.length; i++) {
    const remainingAfter = localTokens.length - i - 1;
    const rawStart = roundSeconds(offsetSeconds + localTokens[i]!.startSeconds);
    const rawEnd = roundSeconds(offsetSeconds + localTokens[i]!.endSeconds);
    const latestStart = roundSeconds(maxEnd - (remainingAfter + 1) * MIN_TOKEN_SECONDS);
    let startSec = Math.max(prevEnd, Math.min(rawStart, latestStart));
    const latestEnd = roundSeconds(maxEnd - remainingAfter * MIN_TOKEN_SECONDS);
    let endSec = Math.max(roundSeconds(startSec + MIN_TOKEN_SECONDS), Math.min(rawEnd, latestEnd));
    if (endSec <= startSec) {
      startSec = Math.max(prevEnd, roundSeconds(latestEnd - MIN_TOKEN_SECONDS));
      endSec = Math.max(roundSeconds(startSec + MIN_TOKEN_SECONDS), latestEnd);
    }
    shifted.push({
      startOffset: localTokens[i]!.startOffset,
      endOffset: localTokens[i]!.endOffset,
      startSeconds: roundSeconds(startSec),
      endSeconds: roundSeconds(endSec),
    });
    prevEnd = roundSeconds(endSec);
  }
  return shifted;
}

export async function inspectWavFile(filePath: string): Promise<WavInspection> {
  const buf = await readFile(filePath);
  if (buf.byteLength < 44) {
    throw new Error(`Invalid WAV header: ${filePath}`);
  }
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`Not a RIFF WAVE file: ${filePath}`);
  }
  let offset = 12;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataStart = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.byteLength) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;
    if (chunkId === "fmt " && chunkSize >= 16) {
      channels = buf.readUInt16LE(bodyStart + 2);
      sampleRate = buf.readUInt32LE(bodyStart + 4);
      bitsPerSample = buf.readUInt16LE(bodyStart + 14);
    } else if (chunkId === "data") {
      dataStart = bodyStart;
      dataSize = Math.min(chunkSize, buf.byteLength - bodyStart);
      break;
    }
    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  const width = bitsPerSample / 8;
  const frames = width > 0 && channels > 0 ? Math.floor(dataSize / (width * channels)) : 0;
  if (
    channels !== 1 ||
    width !== 2 ||
    ![22050, 24000, 44100].includes(sampleRate) ||
    frames < 480 ||
    dataStart < 0
  ) {
    throw new Error(`Truncated or unsupported WAV: ${filePath}`);
  }

  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < frames; i++) {
    const sample = buf.readInt16LE(dataStart + i * 2);
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
    sumSq += sample * sample;
  }
  const rms = Math.sqrt(sumSq / frames);
  if (peak < 100 || rms < 20) {
    throw new Error(`Silent WAV: ${filePath}`);
  }

  return {
    durationSeconds: Number((frames / sampleRate).toFixed(4)),
    sampleRate,
    channels,
    bytes: buf.byteLength,
    sha256: sha256Hex(buf),
    peak,
    rms: Number(rms.toFixed(2)),
  };
}

export async function stitchTurnWavsWithFfmpeg(
  turnWavPaths: readonly string[],
  outWavPath: string,
  sampleRate: number,
  pauseSeconds = DEFAULT_TURN_PAUSE_SECONDS,
): Promise<void> {
  if (turnWavPaths.length === 0) {
    throw new Error("Cannot stitch zero WAV files");
  }
  await mkdir(dirname(outWavPath), { recursive: true });
  if (turnWavPaths.length === 1) {
    const data = await readFile(turnWavPaths[0]!);
    await writeFile(outWavPath, data);
    return;
  }

  const args: string[] = ["-y", "-v", "error"];
  for (const p of turnWavPaths) {
    args.push("-i", p);
  }

  const filterParts: string[] = [];
  const concatInputs: string[] = [];
  for (let i = 0; i < turnWavPaths.length; i++) {
    concatInputs.push(`[${i}:a]`);
    if (i < turnWavPaths.length - 1 && pauseSeconds > 0) {
      const silLabel = `[sil${i}]`;
      filterParts.push(
        `aevalsrc=0:s=${sampleRate}:d=${pauseSeconds.toFixed(4)}:c=mono${silLabel}`,
      );
      concatInputs.push(silLabel);
    }
  }
  const totalSegments = concatInputs.length;
  filterParts.push(`${concatInputs.join("")}concat=n=${totalSegments}:v=0:a=1[outa]`);

  args.push(
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[outa]",
    "-acodec",
    "pcm_s16le",
    "-ac",
    "1",
    "-ar",
    String(sampleRate),
    outWavPath,
  );

  await execFileAsync("ffmpeg", args, { windowsHide: true, timeout: 120000 });
}

export function createEdgeTtsWorkerSynthesizer(
  repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
): TurnSynthesizer {
  const pythonPath =
    process.env.POLYGLOT_AUDIO_PYTHON ??
    join(repoRoot, ".data", "tools", "audio-python", "python.exe");
  const workerScript = join(repoRoot, "scripts", "audio", "edge-tts-worker.py");

  return (request: WorkerSynthesisRequest): Promise<WorkerSynthesisResult> =>
    new Promise((resolvePromise, rejectPromise) => {
      const child = spawn(
        pythonPath,
        ["-X", "utf8", "-u", workerScript, "--stdin-json"],
        {
          cwd: repoRoot,
          windowsHide: true,
          stdio: ["pipe", "pipe", "pipe"],
        },
      );
      const stdoutChunks: Buffer[] = [];
      const stderrChunks: Buffer[] = [];
      child.stdout.on("data", (chunk: Buffer) => stdoutChunks.push(chunk));
      child.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));
      child.once("error", rejectPromise);
      child.once("close", (code) => {
        const stdoutText = Buffer.concat(stdoutChunks).toString("utf8").trim();
        const stderrText = Buffer.concat(stderrChunks).toString("utf8").trim();
        if (code !== 0) {
          rejectPromise(
            new Error(
              `edge-tts-worker exited ${code}: ${stderrText || stdoutText || "unknown error"}`,
            ),
          );
          return;
        }
        try {
          const parsed = JSON.parse(stdoutText) as WorkerSynthesisResult;
          resolvePromise(parsed);
        } catch (err) {
          rejectPromise(
            new Error(
              `Invalid worker JSON output: ${(err as Error).message}; raw=${stdoutText}`,
            ),
          );
        }
      });
      child.stdin.write(JSON.stringify(request), "utf8");
      child.stdin.end();
    });
}

async function tryReuseExistingAsset(
  wavPath: string,
  sidecarPath: string,
  normalizedText: string,
): Promise<{ asset: AudioAsset; alignment: AudioAlignment } | null> {
  if (!existsSync(wavPath) || !existsSync(sidecarPath)) return null;
  try {
    const [wavInfo, sidecarRaw] = await Promise.all([
      inspectWavFile(wavPath),
      readFile(sidecarPath, "utf8"),
    ]);
    const sidecar = JSON.parse(sidecarRaw) as AudioAsset & {
      alignment?: AudioAlignment;
      bytes?: number;
      locale?: string;
    };
    const textSha256 = sha256Hex(normalizedText);
    if (sidecar.sha256 !== wavInfo.sha256) return null;
    const verified = audioAlignment(sidecar, textSha256);
    if (!verified) return null;
    const alignmentSha256 = sha256Hex(sidecarRaw);
    const asset: AudioAsset = {
      id: sidecar.id,
      language: sidecar.language,
      text: normalizedText,
      src: sidecar.src,
      contentHash: sidecar.contentHash,
      sha256: wavInfo.sha256,
      durationSeconds: wavInfo.durationSeconds,
      sampleRate: wavInfo.sampleRate,
      channels: 1,
      source: "local-tts",
      voice: sidecar.voice,
      synthetic: true,
      reviewStatus: sidecar.reviewStatus ?? "pending",
      alignmentSrc: `/audio/${sidecar.language}/${sidecar.contentHash}.json`,
      alignmentSha256,
    };
    return { asset, alignment: verified };
  } catch {
    return null;
  }
}

export async function generateWave5Item(params: {
  target: Wave5Target;
  targetIndex: number;
  outDir: string;
  synthesizer: TurnSynthesizer;
  delayMs: number;
  pauseSeconds: number;
  force: boolean;
  stitcher?: typeof stitchTurnWavsWithFfmpeg;
}): Promise<GeneratedAudioRecord> {
  const {
    target,
    targetIndex,
    outDir,
    synthesizer,
    delayMs,
    pauseSeconds,
    force,
    stitcher = stitchTurnWavsWithFfmpeg,
  } = params;
  const normalizedText = target.text.normalize("NFC").trim();
  const textSha256 = sha256Hex(normalizedText);
  const sampleRate = SAMPLE_RATE_BY_LANGUAGE[target.language];
  const locale = LOCALE_BY_LANGUAGE[target.language];
  const langDir = join(outDir, target.language);
  await mkdir(langDir, { recursive: true });

  if (target.kind === "dialogue") {
    const parsed =
      target.parsed ?? parseMultiSpeakerDialogue(normalizedText, target.language);
    if (!parsed.isMultiSpeaker || target.language === "vi") {
      throw new Error(`Target ${target.id} is not a multi-speaker EN/ZH dialogue`);
    }
    const speakerVoices = assignDialogueVoices(
      parsed.distinctSpeakers,
      target.language,
      target.id,
    );
    const orderedVoices = parsed.distinctSpeakers.map((s) => speakerVoices.get(s)!);
    const voiceLabel = `edge-tts:${orderedVoices.join("+")}`;
    const contentHash = computeWave5ContentHash(
      target.language,
      normalizedText,
      orderedVoices,
      sampleRate,
      pauseSeconds,
    );
    const wavPath = join(langDir, `${contentHash}.wav`);
    const sidecarPath = join(langDir, `${contentHash}.json`);

    if (!force) {
      const reused = await tryReuseExistingAsset(wavPath, sidecarPath, normalizedText);
      if (reused) {
        return {
          id: target.id,
          language: target.language,
          kind: "dialogue",
          reused: true,
          voices: orderedVoices,
          wavPath,
          sidecarPath,
          asset: reused.asset,
          alignment: reused.alignment,
        };
      }
    }

    const tempTurnDir = await mkdtemp(join(tmpdir(), "polyglot_v2_turns_"));
    try {
      const turnWavPaths: string[] = [];
      const turnResults: WorkerSynthesisResult[] = [];
      const fallbackNarratorVoice = orderedVoices[0]!;

      for (let i = 0; i < parsed.turns.length; i++) {
        const turn = parsed.turns[i]!;
        const turnVoice = turn.speaker
          ? speakerVoices.get(turn.speaker) ?? fallbackNarratorVoice
          : fallbackNarratorVoice;
        const turnWavPath = join(tempTurnDir, `turn_${String(i).padStart(3, "0")}.wav`);
        const synthRes = await synthesizer({
          text: turn.spokenText,
          voice: turnVoice,
          outWav: turnWavPath,
          sampleRate,
          retries: DEFAULT_WORKER_RETRIES,
          delayMs,
        });
        turnWavPaths.push(turnWavPath);
        turnResults.push(synthRes);
        if (delayMs > 0 && i < parsed.turns.length - 1) {
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }

      await stitcher(turnWavPaths, wavPath, sampleRate, pauseSeconds);
      const stitchedInfo = await inspectWavFile(wavPath);

      const turnTimings: MultiVoiceTurnTiming[] = [];
      let cursorSeconds = 0;
      for (let i = 0; i < parsed.turns.length; i++) {
        const turn = parsed.turns[i]!;
        const turnRes = turnResults[i]!;
        const mappedTokens = mapBoundariesToSourceUnits(
          turn.spokenText,
          turnRes.boundaries,
          turnRes.durationSeconds,
          cursorSeconds,
        );
        turnTimings.push({
          turnIndex: i,
          speaker: turn.speaker,
          labelStartOffset: turn.labelStartOffset,
          labelEndOffset: turn.labelEndOffset,
          turnStartOffset: turn.startOffset,
          tokens: mappedTokens,
        });
        cursorSeconds = roundSeconds(cursorSeconds + turnRes.durationSeconds + pauseSeconds);
      }

      const alignment = buildMultiVoiceDialogueAlignment(
        normalizedText,
        turnTimings,
        stitchedInfo.durationSeconds,
        {
          textSha256,
          wavSha256: stitchedInfo.sha256,
          method: "measured-composite-v1",
        },
      );

      const assetBase: AudioAsset = {
        id: target.id,
        language: target.language,
        text: normalizedText,
        src: `/audio/${target.language}/${contentHash}.wav`,
        contentHash,
        sha256: stitchedInfo.sha256,
        durationSeconds: stitchedInfo.durationSeconds,
        sampleRate: stitchedInfo.sampleRate,
        channels: 1,
        source: "local-tts",
        voice: voiceLabel,
        synthetic: true,
        reviewStatus: "pending",
        alignment,
      };

      const verified = audioAlignment(assetBase, textSha256);
      if (!verified) {
        throw new Error(`Generated dialogue alignment failed contract validation for ${target.id}`);
      }

      const sidecarObj = {
        id: target.id,
        language: target.language,
        text: normalizedText,
        src: assetBase.src,
        contentHash,
        durationSeconds: stitchedInfo.durationSeconds,
        sampleRate: stitchedInfo.sampleRate,
        channels: 1,
        bytes: stitchedInfo.bytes,
        sha256: stitchedInfo.sha256,
        alignment: verified,
        source: "local-tts" as const,
        voice: voiceLabel,
        locale,
        synthetic: true as const,
        reviewStatus: "pending" as const,
        engine: {
          name: "edge-tts",
          version: "7.4.2",
          voices: orderedVoices,
          pauseSeconds,
        },
      };

      const sidecarJson = `${JSON.stringify(sidecarObj, null, 2)}\n`;
      await writeFile(sidecarPath, sidecarJson, "utf8");
      const alignmentSha256 = sha256Hex(sidecarJson);

      const manifestAsset: AudioAsset = {
        id: target.id,
        language: target.language,
        text: normalizedText,
        src: assetBase.src,
        contentHash,
        sha256: stitchedInfo.sha256,
        durationSeconds: stitchedInfo.durationSeconds,
        sampleRate: stitchedInfo.sampleRate,
        channels: 1,
        source: "local-tts",
        voice: voiceLabel,
        synthetic: true,
        reviewStatus: "pending",
        alignmentSrc: `/audio/${target.language}/${contentHash}.json`,
        alignmentSha256,
      };

      return {
        id: target.id,
        language: target.language,
        kind: "dialogue",
        reused: false,
        voices: orderedVoices,
        wavPath,
        sidecarPath,
        asset: manifestAsset,
        alignment: verified,
      };
    } finally {
      await rm(tempTurnDir, { recursive: true, force: true });
    }
  }

  const viVoice = selectViVoice(target.id, targetIndex);
  const contentHash = computeWave5ContentHash(
    "vi",
    normalizedText,
    [viVoice],
    sampleRate,
    0,
  );
  const wavPath = join(langDir, `${contentHash}.wav`);
  const sidecarPath = join(langDir, `${contentHash}.json`);

  if (!force) {
    const reused = await tryReuseExistingAsset(wavPath, sidecarPath, normalizedText);
    if (reused) {
      return {
        id: target.id,
        language: "vi",
        kind: "vi",
        reused: true,
        voices: [viVoice],
        wavPath,
        sidecarPath,
        asset: reused.asset,
        alignment: reused.alignment,
      };
    }
  }

  const synthRes = await synthesizer({
    text: normalizedText,
    voice: viVoice,
    outWav: wavPath,
    sampleRate,
    retries: DEFAULT_WORKER_RETRIES,
    delayMs,
  });
  const wavInfo = await inspectWavFile(wavPath);
  const tokens: AudioToken[] = mapBoundariesToSourceUnits(
    normalizedText,
    synthRes.boundaries,
    wavInfo.durationSeconds,
    0,
  );

  const alignment: AudioAlignment = {
    schemaVersion: 1,
    method: "measured-composite-v1",
    textSha256,
    wavSha256: wavInfo.sha256,
    tokens,
  };

  const assetBase: AudioAsset = {
    id: target.id,
    language: "vi",
    text: normalizedText,
    src: `/audio/vi/${contentHash}.wav`,
    contentHash,
    sha256: wavInfo.sha256,
    durationSeconds: wavInfo.durationSeconds,
    sampleRate: wavInfo.sampleRate,
    channels: 1,
    source: "local-tts",
    voice: viVoice,
    synthetic: true,
    reviewStatus: "pending",
    alignment,
  };

  const verified = audioAlignment(assetBase, textSha256);
  if (!verified) {
    throw new Error(`Generated VI alignment failed contract validation for ${target.id}`);
  }

  const sidecarObj = {
    id: target.id,
    language: "vi" as const,
    text: normalizedText,
    src: assetBase.src,
    contentHash,
    durationSeconds: wavInfo.durationSeconds,
    sampleRate: wavInfo.sampleRate,
    channels: 1,
    bytes: wavInfo.bytes,
    sha256: wavInfo.sha256,
    alignment: verified,
    source: "local-tts" as const,
    voice: viVoice,
    locale,
    synthetic: true as const,
    reviewStatus: "pending" as const,
    engine: {
      name: "edge-tts",
      version: "7.4.2",
      voices: [viVoice],
      boundaryMode: synthRes.boundaryMode,
    },
  };

  const sidecarJson = `${JSON.stringify(sidecarObj, null, 2)}\n`;
  await writeFile(sidecarPath, sidecarJson, "utf8");
  const alignmentSha256 = sha256Hex(sidecarJson);

  const manifestAsset: AudioAsset = {
    id: target.id,
    language: "vi",
    text: normalizedText,
    src: assetBase.src,
    contentHash,
    sha256: wavInfo.sha256,
    durationSeconds: wavInfo.durationSeconds,
    sampleRate: wavInfo.sampleRate,
    channels: 1,
    source: "local-tts",
    voice: viVoice,
    synthetic: true,
    reviewStatus: "pending",
    alignmentSrc: `/audio/vi/${contentHash}.json`,
    alignmentSha256,
  };

  return {
    id: target.id,
    language: "vi",
    kind: "vi",
    reused: false,
    voices: [viVoice],
    wavPath,
    sidecarPath,
    asset: manifestAsset,
    alignment: verified,
  };
}

export function selectTargetsForRun(
  discovery: Wave5DiscoveryResult,
  options: Pick<CliOptions, "onlyDialogues" | "onlyVi" | "limit">,
): Wave5Target[] {
  let pool: Wave5Target[];
  if (options.onlyDialogues && !options.onlyVi) {
    pool = discovery.dialogues;
  } else if (options.onlyVi && !options.onlyDialogues) {
    pool = discovery.viItems;
  } else {
    pool = discovery.allTargets;
  }

  if (options.limit <= 0 || options.limit >= pool.length) {
    return pool;
  }

  if (options.onlyDialogues && !options.onlyVi) {
    const en = pool.filter((t) => t.language === "en");
    const zh = pool.filter((t) => t.language === "zh");
    const picked: Wave5Target[] = [];
    let ei = 0;
    let zi = 0;
    while (picked.length < options.limit && (ei < en.length || zi < zh.length)) {
      if (ei < en.length && picked.length < options.limit) picked.push(en[ei++]!);
      if (zi < zh.length && picked.length < options.limit) picked.push(zh[zi++]!);
    }
    return picked;
  }

  return pool.slice(0, options.limit);
}

function formatShortError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return raw.replace(/\s+/g, " ").trim().slice(0, 180) || "unknown error";
}

async function writeManifestAtomic(
  manifestPath: string,
  assets: readonly AudioAsset[],
  seq: number,
): Promise<void> {
  const payload = `${JSON.stringify({ schemaVersion: 1, assets }, null, 2)}\n`;
  const tmpPath = `${manifestPath}.${process.pid}.${seq}.tmp`;
  await writeFile(tmpPath, payload, "utf8");
  await rename(tmpPath, manifestPath);
}

export async function runWave5Pipeline(params: {
  options: CliOptions;
  repoRoot?: string;
  synthesizer?: TurnSynthesizer;
  stitcher?: typeof stitchTurnWavsWithFfmpeg;
  failureCooldownMs?: number;
  progressWriter?: (line: string) => void;
}): Promise<{
  discovery: Wave5DiscoveryResult;
  selectedCount: number;
  generated: GeneratedAudioRecord[];
  failedItems: FailedAudioItem[];
  failedCount: number;
  manifestPath: string | null;
}> {
  const {
    options,
    repoRoot,
    synthesizer,
    stitcher,
    failureCooldownMs = DEFAULT_FAILURE_COOLDOWN_MS,
    progressWriter = (line: string) => {
      process.stderr.write(line);
    },
  } = params;
  const discovery = discoverWave5Targets(repoRoot);
  const selected = selectTargetsForRun(discovery, options);

  if (options.dryRun) {
    return {
      discovery,
      selectedCount: selected.length,
      generated: [],
      failedItems: [],
      failedCount: 0,
      manifestPath: null,
    };
  }

  const dialogueSelected = selected.filter((t) => t.kind === "dialogue").length;
  const viSelected = selected.filter((t) => t.kind === "vi").length;
  progressWriter(
    `[audio-v2] Starting ${selected.length} items (${dialogueSelected} dialogues + ${viSelected} vi), delay=${options.delayMs}ms...\n`,
  );

  const outDir = resolve(options.outDir);
  await mkdir(outDir, { recursive: true });
  const manifestPath = join(outDir, "manifest.json");

  const byKey = new Map<string, AudioAsset>();
  if (existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(await readFile(manifestPath, "utf8")) as {
        schemaVersion?: number;
        assets?: AudioAsset[];
      };
      if (existing.schemaVersion === 1 && Array.isArray(existing.assets)) {
        for (const a of existing.assets) {
          byKey.set(`${a.language}:${a.text}`, a);
        }
      }
    } catch {
      byKey.clear();
    }
  }

  let checkpointSeq = 0;
  let checkpointQueue = Promise.resolve();
  const checkpointManifest = (): Promise<void> => {
    const seq = ++checkpointSeq;
    const snapshot = [...byKey.values()];
    checkpointQueue = checkpointQueue.then(() =>
      writeManifestAtomic(manifestPath, snapshot, seq),
    );
    return checkpointQueue;
  };

  const worker = synthesizer ?? createEdgeTtsWorkerSynthesizer(repoRoot);
  const concurrency = Math.max(1, Math.min(2, options.concurrency));
  const resultsByIndex: (GeneratedAudioRecord | undefined)[] = new Array(selected.length);
  const failedItems: FailedAudioItem[] = [];

  let cursor = 0;
  let completed = 0;
  const runners = Array.from(
    { length: Math.min(concurrency, Math.max(1, selected.length)) },
    async () => {
      while (cursor < selected.length) {
        const idx = cursor++;
        const target = selected[idx]!;
        try {
          const record = await generateWave5Item({
            target,
            targetIndex: idx,
            outDir,
            synthesizer: worker,
            delayMs: options.delayMs,
            pauseSeconds: options.pauseSeconds,
            force: options.force,
            stitcher,
          });
          resultsByIndex[idx] = record;
          const assetKey = `${record.asset.language}:${record.asset.text}`;
          const existedInManifest = byKey.has(assetKey);
          byKey.set(assetKey, record.asset);
          if (!record.reused || !existedInManifest) {
            await checkpointManifest();
          }
          const done = ++completed;
          if (record.reused) {
            progressWriter(`[${done}/${selected.length}] REUSED ${record.id}\n`);
          } else {
            progressWriter(
              `[${done}/${selected.length}] OK ${record.id} (${record.kind}, ${record.asset.durationSeconds.toFixed(1)}s)\n`,
            );
          }
          if (!record.reused && options.delayMs > 0 && cursor < selected.length) {
            await new Promise((r) => setTimeout(r, options.delayMs));
          }
        } catch (err) {
          const reason = formatShortError(err);
          failedItems.push({
            id: target.id,
            language: target.language,
            error: reason,
          });
          const done = ++completed;
          progressWriter(`[${done}/${selected.length}] FAIL ${target.id}: ${reason}\n`);
          if (failureCooldownMs > 0 && cursor < selected.length) {
            await new Promise((r) => setTimeout(r, failureCooldownMs));
          }
        }
      }
    },
  );
  await Promise.all(runners);
  await checkpointQueue;
  if (!existsSync(manifestPath)) {
    await writeManifestAtomic(manifestPath, [...byKey.values()], ++checkpointSeq);
  }

  const generated = resultsByIndex.filter(
    (r): r is GeneratedAudioRecord => r !== undefined,
  );

  return {
    discovery,
    selectedCount: selected.length,
    generated,
    failedItems,
    failedCount: failedItems.length,
    manifestPath,
  };
}

export function parseCliArgs(argv: readonly string[]): CliOptions {
  const opts: CliOptions = {
    dryRun: false,
    onlyDialogues: false,
    onlyVi: false,
    limit: 0,
    outDir: join(tmpdir(), "polyglot-audio-v2-staging"),
    concurrency: 1,
    delayMs: 1000,
    pauseSeconds: DEFAULT_TURN_PAUSE_SECONDS,
    force: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--only-dialogues") {
      opts.onlyDialogues = true;
    } else if (arg === "--only-vi") {
      opts.onlyVi = true;
    } else if (arg === "--force") {
      opts.force = true;
    } else if (arg === "--limit") {
      opts.limit = Number(argv[++i] ?? 0);
    } else if (arg.startsWith("--limit=")) {
      opts.limit = Number(arg.slice("--limit=".length));
    } else if (arg === "--out-dir") {
      opts.outDir = argv[++i] ?? opts.outDir;
    } else if (arg.startsWith("--out-dir=")) {
      opts.outDir = arg.slice("--out-dir=".length);
    } else if (arg === "--concurrency") {
      opts.concurrency = Number(argv[++i] ?? 1);
    } else if (arg.startsWith("--concurrency=")) {
      opts.concurrency = Number(arg.slice("--concurrency=".length));
    } else if (arg === "--delay-ms") {
      opts.delayMs = Number(argv[++i] ?? 1000);
    } else if (arg.startsWith("--delay-ms=")) {
      opts.delayMs = Number(arg.slice("--delay-ms=".length));
    } else if (arg === "--pause-ms") {
      opts.pauseSeconds = Number(argv[++i] ?? 320) / 1000;
    } else if (arg.startsWith("--pause-ms=")) {
      opts.pauseSeconds = Number(arg.slice("--pause-ms=".length)) / 1000;
    }
  }
  return opts;
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const options = parseCliArgs(process.argv.slice(2));
  const outcome = await runWave5Pipeline({ options });
  const summary = {
    mode: options.dryRun ? "dry-run" : "synthesize",
    counts: outcome.discovery.counts,
    selectedCount: outcome.selectedCount,
    outDir: options.dryRun ? null : resolve(options.outDir),
    manifestPath: outcome.manifestPath,
    failedCount: outcome.failedCount,
    failedItems: outcome.failedItems,
    items: outcome.generated.map((g) => ({
      id: g.id,
      language: g.language,
      kind: g.kind,
      reused: g.reused,
      voices: g.voices,
      durationSeconds: g.asset.durationSeconds,
      sampleRate: g.asset.sampleRate,
      tokenCount: g.alignment.tokens.length,
      wavPath: g.wavPath,
      sidecarPath: g.sidecarPath,
    })),
  };
  console.log(JSON.stringify(summary, null, 2));
  if (outcome.failedCount > 0) {
    process.exitCode = 1;
  }
}
