import type { AudioAlignment } from "./audio.js";
import {
  compareToneContours,
  extractPitchContour,
  normalizeToChaoScale,
  type PitchPoint,
  type ToneComparisonResult,
} from "./pitch-tracker.js";

export interface AlignedWordSpan {
  index: number;
  text: string;
  startOffset: number;
  endOffset: number;
  nativeStartSeconds: number;
  nativeEndSeconds: number;
  nativeDurationSeconds: number;
  nativeShare: number;
}

export interface SpeechActivitySegment {
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  rmsPeak: number;
  voicedRatio: number;
}

export type WordPacingStatus = "steady" | "rushed" | "slow" | "quiet";

export interface WordTimingPitchMetric {
  index: number;
  text: string;
  nativeDurationSeconds: number;
  learnerEstimatedDurationSeconds: number;
  durationRatio: number;
  pacingStatus: WordPacingStatus;
  meanFrequencyHz: number | null;
  chaoAverage: number | null;
  voicedPointCount: number;
  learnerWindowStartSeconds: number | null;
  learnerWindowEndSeconds: number | null;
}

export interface WordPacingPitchResult {
  certifiedPronunciationGrade: false;
  method: "local-mfa-alignment-yin-v1";
  alignmentMethod: AudioAlignment["method"];
  overallTempoRatio: number;
  overallPaceLabel: "too_fast" | "steady" | "too_slow" | "insufficient_audio";
  speechStartSeconds: number | null;
  speechEndSeconds: number | null;
  toneComparison: ToneComparisonResult | null;
  words: WordTimingPitchMetric[];
}

interface RmsFrameBuffer {
  count: number;
  starts: Float64Array;
  ends: Float64Array;
  mids: Float64Array;
  rms: Float64Array;
}

function percentileSorted(sorted: ArrayLike<number>, q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo] ?? 0;
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? a;
  return a + (b - a) * (pos - lo);
}

function resolveEnergyThreshold(
  rmsValues: Float64Array,
  count: number,
  rmsFloorRatio = 0.14,
): { threshold: number; peak: number } {
  if (count === 0) return { threshold: 0.01, peak: 0 };
  const sortedRms = new Float64Array(count);
  for (let i = 0; i < count; i++) sortedRms[i] = rmsValues[i]!;
  sortedRms.sort();
  const p10 = percentileSorted(sortedRms, 0.1);
  const peak = percentileSorted(sortedRms, 0.98);
  const ambientFloor = p10 < peak * 0.25 ? p10 * 2.2 : 0;
  const threshold = Math.max(0.01, ambientFloor, peak * rmsFloorRatio);
  return { threshold, peak };
}

function computeRmsFrames(
  pcm: Float32Array,
  sampleRate: number,
  frameMs = 20,
  hopMs = 10,
  rmsFloorRatio = 0.14,
): { frames: RmsFrameBuffer; threshold: number; peak: number } {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0 || pcm.length === 0) {
    const empty = new Float64Array(0);
    return {
      frames: { count: 0, starts: empty, ends: empty, mids: empty, rms: empty },
      threshold: 0.01,
      peak: 0,
    };
  }
  const frameSize = Math.max(64, Math.round((sampleRate * frameMs) / 1000));
  const hopSize = Math.max(32, Math.round((sampleRate * hopMs) / 1000));
  const invRate = 1 / sampleRate;

  if (pcm.length < frameSize) {
    let sumSq = 0;
    for (let i = 0; i < pcm.length; i += 1) {
      const v = pcm[i]!;
      sumSq += v * v;
    }
    const rmsVal = Math.sqrt(sumSq / pcm.length);
    const dur = pcm.length * invRate;
    const starts = new Float64Array(1);
    const ends = new Float64Array(1);
    const mids = new Float64Array(1);
    const rms = new Float64Array(1);
    starts[0] = 0;
    ends[0] = dur;
    mids[0] = dur * 0.5;
    rms[0] = rmsVal;
    const { threshold, peak } = resolveEnergyThreshold(rms, 1, rmsFloorRatio);
    return { frames: { count: 1, starts, ends, mids, rms }, threshold, peak };
  }

  const count = Math.floor((pcm.length - frameSize) / hopSize) + 1;
  const starts = new Float64Array(count);
  const ends = new Float64Array(count);
  const mids = new Float64Array(count);
  const rms = new Float64Array(count);
  const invFrameSize = 1 / frameSize;
  const halfFrameSec = (frameSize * 0.5) * invRate;

  for (let idx = 0, start = 0; idx < count; idx++, start += hopSize) {
    let sumSq = 0;
    const end = start + frameSize;
    for (let i = start; i < end; i += 1) {
      const v = pcm[i]!;
      sumSq += v * v;
    }
    const startSec = start * invRate;
    starts[idx] = startSec;
    ends[idx] = end * invRate;
    mids[idx] = startSec + halfFrameSec;
    rms[idx] = Math.sqrt(sumSq * invFrameSize);
  }

  const { threshold, peak } = resolveEnergyThreshold(rms, count, rmsFloorRatio);
  return { frames: { count, starts, ends, mids, rms }, threshold, peak };
}

/**
 * Extracts per-token aligned words/characters and normalized duration shares from validated audio alignment.
 */
export function extractAlignedWords(
  text: string,
  alignment: AudioAlignment,
): AlignedWordSpan[] {
  if (!alignment.tokens.length) return [];
  const raw = alignment.tokens.map((tok, index) => {
    const duration = Math.max(0.001, tok.endSeconds - tok.startSeconds);
    return {
      index,
      text: text.slice(tok.startOffset, tok.endOffset),
      startOffset: tok.startOffset,
      endOffset: tok.endOffset,
      nativeStartSeconds: tok.startSeconds,
      nativeEndSeconds: tok.endSeconds,
      nativeDurationSeconds: Number(duration.toFixed(6)),
    };
  });
  const totalDur = raw.reduce((s, item) => s + item.nativeDurationSeconds, 0);
  const denom = Math.max(0.001, totalDur);
  return raw.map((item) => ({
    ...item,
    nativeShare: Number((item.nativeDurationSeconds / denom).toFixed(6)),
  }));
}

function segmentSpeechFromRms(
  frames: RmsFrameBuffer,
  threshold: number,
  peak: number,
  minSilenceSec = 0.12,
  minSegSec = 0.05,
): SpeechActivitySegment[] {
  const n = frames.count;
  if (!n || peak < 0.008) return [];
  const { starts, ends, rms } = frames;

  const runs: Array<{
    startIdx: number;
    endIdx: number;
    startSeconds: number;
    endSeconds: number;
  }> = [];

  for (let i = 0; i < n; i += 1) {
    if (rms[i]! < threshold) continue;
    const fStart = starts[i]!;
    const fEnd = ends[i]!;
    const prev = runs[runs.length - 1];
    if (prev && fStart - prev.endSeconds <= minSilenceSec) {
      prev.endIdx = i;
      if (fEnd > prev.endSeconds) prev.endSeconds = fEnd;
    } else {
      runs.push({
        startIdx: i,
        endIdx: i,
        startSeconds: fStart,
        endSeconds: fEnd,
      });
    }
  }

  const out: SpeechActivitySegment[] = [];
  for (let r = 0; r < runs.length; r++) {
    const run = runs[r]!;
    const dur = run.endSeconds - run.startSeconds;
    if (dur < minSegSec) continue;
    let rmsPeak = 0;
    let activeCount = 0;
    const spanCount = Math.max(1, run.endIdx - run.startIdx + 1);
    for (let i = run.startIdx; i <= run.endIdx; i += 1) {
      const v = rms[i]!;
      if (v > rmsPeak) rmsPeak = v;
      if (v >= threshold) activeCount += 1;
    }
    out.push({
      startSeconds: Number(run.startSeconds.toFixed(4)),
      endSeconds: Number(run.endSeconds.toFixed(4)),
      durationSeconds: Number(dur.toFixed(4)),
      rmsPeak: Number(rmsPeak.toFixed(5)),
      voicedRatio: Number((activeCount / spanCount).toFixed(4)),
    });
  }
  return out;
}

/**
 * Local energy-based speech activity detector (VAD) for learner PCM recordings.
 */
export function segmentLearnerSpeechActivity(
  pcm: Float32Array,
  sampleRate: number,
  options?: {
    frameMs?: number;
    hopMs?: number;
    rmsFloorRatio?: number;
    minSilenceMs?: number;
    minSegmentMs?: number;
  },
): SpeechActivitySegment[] {
  const frameMs = options?.frameMs ?? 20;
  const hopMs = options?.hopMs ?? 10;
  const minSilenceSec = (options?.minSilenceMs ?? 120) / 1000;
  const minSegSec = (options?.minSegmentMs ?? 50) / 1000;

  const { frames, threshold, peak } = computeRmsFrames(
    pcm,
    sampleRate,
    frameMs,
    hopMs,
    options?.rmsFloorRatio ?? 0.14,
  );
  return segmentSpeechFromRms(frames, threshold, peak, minSilenceSec, minSegSec);
}

/**
 * Projects forced/duration-aligned tokens onto learner recording energy & YIN pitch contour.
 * Directional local diagnostic only (certifiedPronunciationGrade: false).
 */
export function analyzeWordLevelPacingAndPitch(input: {
  pcm: Float32Array;
  sampleRate: number;
  text: string;
  alignment: AudioAlignment;
  targetContourPoints?: readonly number[];
  precomputedContour?: readonly PitchPoint[];
}): WordPacingPitchResult {
  const { pcm, sampleRate, text, alignment, targetContourPoints, precomputedContour } = input;
  const words = extractAlignedWords(text, alignment);
  const { frames, threshold, peak } = computeRmsFrames(pcm, sampleRate);
  const segments = segmentSpeechFromRms(frames, threshold, peak);

  if (!words.length || !segments.length) {
    return {
      certifiedPronunciationGrade: false,
      method: "local-mfa-alignment-yin-v1",
      alignmentMethod: alignment.method,
      overallTempoRatio: 0,
      overallPaceLabel: "insufficient_audio",
      speechStartSeconds: null,
      speechEndSeconds: null,
      toneComparison: null,
      words: words.map((w) => ({
        index: w.index,
        text: w.text,
        nativeDurationSeconds: w.nativeDurationSeconds,
        learnerEstimatedDurationSeconds: 0,
        durationRatio: 0,
        pacingStatus: "quiet",
        meanFrequencyHz: null,
        chaoAverage: null,
        voicedPointCount: 0,
        learnerWindowStartSeconds: null,
        learnerWindowEndSeconds: null,
      })),
    };
  }

  const firstNative = words[0]!.nativeStartSeconds;
  const lastNative = words[words.length - 1]!.nativeEndSeconds;
  const nativeSpan = Math.max(0.05, lastNative - firstNative);

  const speechStartSeconds = segments[0]!.startSeconds;
  const speechEndSeconds = segments[segments.length - 1]!.endSeconds;
  const learnerSpan = Math.max(0.02, speechEndSeconds - speechStartSeconds);
  const overallTempoRatio = Number((learnerSpan / nativeSpan).toFixed(3));
  const overallPaceLabel: WordPacingPitchResult["overallPaceLabel"] =
    overallTempoRatio < 0.72
      ? "too_fast"
      : overallTempoRatio > 1.38
        ? "too_slow"
        : "steady";

  const contour = precomputedContour ?? extractPitchContour(pcm, sampleRate);
  const chao = normalizeToChaoScale(contour);
  const toneComparison =
    targetContourPoints && targetContourPoints.length > 0
      ? compareToneContours(chao, targetContourPoints)
      : chao.length > 0
        ? compareToneContours(chao, [3, 3, 3, 3, 3, 3])
        : null;

  const frameCount = frames.count;
  const frameMids = frames.mids;
  const frameRms = frames.rms;
  const contourLen = contour.length;
  const chaoLen = chao.length;
  let frameStartPtr = 0;
  let contourStartPtr = 0;

  const metrics: WordTimingPitchMetric[] = new Array(words.length);
  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi]!;
    const u0 = (w.nativeStartSeconds - firstNative) / nativeSpan;
    const u1 = (w.nativeEndSeconds - firstNative) / nativeSpan;
    const winStart = speechStartSeconds + u0 * learnerSpan;
    const winEnd = speechStartSeconds + u1 * learnerSpan;
    const winDur = Math.max(0.005, winEnd - winStart);
    const fLo = winStart - 0.01;
    const fHi = winEnd + 0.01;

    while (frameStartPtr < frameCount && frameMids[frameStartPtr]! < fLo) {
      frameStartPtr++;
    }
    let framesInWindow = 0;
    let activeFramesInWindow = 0;
    for (let i = frameStartPtr; i < frameCount; i += 1) {
      if (frameMids[i]! > fHi) break;
      framesInWindow += 1;
      if (frameRms[i]! >= threshold) activeFramesInWindow += 1;
    }

    const cLo = winStart - 0.015;
    const cHi = winEnd + 0.015;
    while (contourStartPtr < contourLen && contour[contourStartPtr]!.timeSeconds < cLo) {
      contourStartPtr++;
    }
    let voicedCount = 0;
    let freqSum = 0;
    let chaoCount = 0;
    let chaoSum = 0;
    for (let i = contourStartPtr; i < contourLen; i += 1) {
      const pt = contour[i]!;
      if (pt.timeSeconds > cHi) break;
      voicedCount += 1;
      freqSum += pt.frequencyHz;
      if (i < chaoLen) {
        chaoCount += 1;
        chaoSum += chao[i]!;
      }
    }

    const hasSignal =
      activeFramesInWindow > 0 ||
      voicedCount > 0 ||
      (framesInWindow === 0 && learnerSpan > 0);
    const activityFraction =
      framesInWindow > 0 ? activeFramesInWindow / framesInWindow : hasSignal ? 1 : 0;

    const learnerEstDur = hasSignal
      ? Number((winDur * Math.max(0.55, Math.min(1, activityFraction))).toFixed(4))
      : 0;
    const durationRatio = Number(
      (learnerEstDur / Math.max(0.01, w.nativeDurationSeconds)).toFixed(3),
    );

    const pacingStatus: WordPacingStatus =
      !hasSignal || (framesInWindow > 3 && activityFraction < 0.12 && voicedCount === 0)
        ? "quiet"
        : durationRatio < 0.72
          ? "rushed"
          : durationRatio > 1.38
            ? "slow"
            : "steady";

    const meanFrequencyHz =
      voicedCount > 0 ? Number((freqSum / voicedCount).toFixed(1)) : null;
    const chaoAverage =
      chaoCount > 0 ? Number((chaoSum / chaoCount).toFixed(2)) : null;

    metrics[wi] = {
      index: w.index,
      text: w.text,
      nativeDurationSeconds: w.nativeDurationSeconds,
      learnerEstimatedDurationSeconds: learnerEstDur,
      durationRatio,
      pacingStatus,
      meanFrequencyHz,
      chaoAverage,
      voicedPointCount: voicedCount,
      learnerWindowStartSeconds: Number(winStart.toFixed(4)),
      learnerWindowEndSeconds: Number(winEnd.toFixed(4)),
    };
  }

  return {
    certifiedPronunciationGrade: false,
    method: "local-mfa-alignment-yin-v1",
    alignmentMethod: alignment.method,
    overallTempoRatio,
    overallPaceLabel,
    speechStartSeconds,
    speechEndSeconds,
    toneComparison,
    words: metrics,
  };
}
