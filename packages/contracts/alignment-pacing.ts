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

interface RmsFrame {
  startSeconds: number;
  endSeconds: number;
  midSeconds: number;
  rms: number;
}

function percentileSorted(sorted: readonly number[], q: number): number {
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
  frames: readonly RmsFrame[],
  rmsFloorRatio = 0.14,
): { threshold: number; peak: number } {
  const sortedRms = frames.map((f) => f.rms).sort((a, b) => a - b);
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
): { frames: RmsFrame[]; threshold: number; peak: number } {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0 || pcm.length === 0) {
    return { frames: [], threshold: 0.01, peak: 0 };
  }
  const frameSize = Math.max(64, Math.round((sampleRate * frameMs) / 1000));
  const hopSize = Math.max(32, Math.round((sampleRate * hopMs) / 1000));
  const frames: RmsFrame[] = [];

  if (pcm.length < frameSize) {
    let sumSq = 0;
    for (let i = 0; i < pcm.length; i += 1) {
      const v = pcm[i] ?? 0;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / pcm.length);
    const dur = pcm.length / sampleRate;
    frames.push({ startSeconds: 0, endSeconds: dur, midSeconds: dur / 2, rms });
  } else {
    for (let start = 0; start + frameSize <= pcm.length; start += hopSize) {
      let sumSq = 0;
      for (let i = 0; i < frameSize; i += 1) {
        const v = pcm[start + i] ?? 0;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / frameSize);
      const startSeconds = start / sampleRate;
      const endSeconds = (start + frameSize) / sampleRate;
      frames.push({
        startSeconds,
        endSeconds,
        midSeconds: (startSeconds + endSeconds) / 2,
        rms,
      });
    }
  }

  const { threshold, peak } = resolveEnergyThreshold(frames, rmsFloorRatio);
  return { frames, threshold, peak };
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
  frames: readonly RmsFrame[],
  threshold: number,
  peak: number,
  minSilenceSec = 0.12,
  minSegSec = 0.05,
): SpeechActivitySegment[] {
  if (!frames.length || peak < 0.008) return [];

  const runs: Array<{
    startIdx: number;
    endIdx: number;
    startSeconds: number;
    endSeconds: number;
  }> = [];

  for (let i = 0; i < frames.length; i += 1) {
    const frame = frames[i]!;
    if (frame.rms < threshold) continue;
    const prev = runs[runs.length - 1];
    if (prev && frame.startSeconds - prev.endSeconds <= minSilenceSec) {
      prev.endIdx = i;
      prev.endSeconds = Math.max(prev.endSeconds, frame.endSeconds);
    } else {
      runs.push({
        startIdx: i,
        endIdx: i,
        startSeconds: frame.startSeconds,
        endSeconds: frame.endSeconds,
      });
    }
  }

  const out: SpeechActivitySegment[] = [];
  for (const run of runs) {
    const dur = run.endSeconds - run.startSeconds;
    if (dur < minSegSec) continue;
    let rmsPeak = 0;
    let activeCount = 0;
    const spanCount = Math.max(1, run.endIdx - run.startIdx + 1);
    for (let i = run.startIdx; i <= run.endIdx; i += 1) {
      const rms = frames[i]?.rms ?? 0;
      if (rms > rmsPeak) rmsPeak = rms;
      if (rms >= threshold) activeCount += 1;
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

  const metrics: WordTimingPitchMetric[] = words.map((w) => {
    const u0 = (w.nativeStartSeconds - firstNative) / nativeSpan;
    const u1 = (w.nativeEndSeconds - firstNative) / nativeSpan;
    const winStart = speechStartSeconds + u0 * learnerSpan;
    const winEnd = speechStartSeconds + u1 * learnerSpan;
    const winDur = Math.max(0.005, winEnd - winStart);

    let framesInWindow = 0;
    let activeFramesInWindow = 0;
    for (const frame of frames) {
      if (frame.midSeconds >= winStart - 0.01 && frame.midSeconds <= winEnd + 0.01) {
        framesInWindow += 1;
        if (frame.rms >= threshold) activeFramesInWindow += 1;
      }
    }

    const voicedFreqs: number[] = [];
    const voicedChao: number[] = [];
    for (let i = 0; i < contour.length; i += 1) {
      const pt = contour[i]!;
      if (pt.timeSeconds >= winStart - 0.015 && pt.timeSeconds <= winEnd + 0.015) {
        voicedFreqs.push(pt.frequencyHz);
        if (i < chao.length) voicedChao.push(chao[i]!);
      }
    }

    const hasSignal =
      activeFramesInWindow > 0 ||
      voicedFreqs.length > 0 ||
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
      !hasSignal || (framesInWindow > 3 && activityFraction < 0.12 && voicedFreqs.length === 0)
        ? "quiet"
        : durationRatio < 0.72
          ? "rushed"
          : durationRatio > 1.38
            ? "slow"
            : "steady";

    const meanFrequencyHz =
      voicedFreqs.length > 0
        ? Number(
            (voicedFreqs.reduce((s, f) => s + f, 0) / voicedFreqs.length).toFixed(1),
          )
        : null;
    const chaoAverage =
      voicedChao.length > 0
        ? Number(
            (voicedChao.reduce((s, c) => s + c, 0) / voicedChao.length).toFixed(2),
          )
        : null;

    return {
      index: w.index,
      text: w.text,
      nativeDurationSeconds: w.nativeDurationSeconds,
      learnerEstimatedDurationSeconds: learnerEstDur,
      durationRatio,
      pacingStatus,
      meanFrequencyHz,
      chaoAverage,
      voicedPointCount: voicedFreqs.length,
      learnerWindowStartSeconds: Number(winStart.toFixed(4)),
      learnerWindowEndSeconds: Number(winEnd.toFixed(4)),
    };
  });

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
