import type { AudioAlignment } from "../../../packages/contracts/audio.js";
import {
  analyzeWordLevelPacingAndPitch,
  type WordPacingPitchResult,
} from "../../../packages/contracts/alignment-pacing.js";
import {
  compareToneContours,
  extractPitchContour,
  normalizeToChaoScale,
  type ToneComparisonResult,
} from "../../../packages/contracts/pitch-tracker.js";

export interface PitchWorkerRequest {
  id: number;
  pcm: Float32Array;
  sampleRate: number;
  targetPoints: readonly number[];
  text?: string;
  alignment?: AudioAlignment;
}

export interface PitchWorkerResponse {
  id: number;
  comparison?: ToneComparisonResult;
  pacingResult?: WordPacingPitchResult | null;
  error?: boolean;
}

self.onmessage = (event: MessageEvent<PitchWorkerRequest>) => {
  const { id, pcm, sampleRate, targetPoints, text, alignment } = event.data;
  try {
    const contour = extractPitchContour(pcm, sampleRate);
    const chao = normalizeToChaoScale(contour);
    const comparison = compareToneContours(chao, targetPoints);
    const pacingResult =
      alignment && text
        ? analyzeWordLevelPacingAndPitch({
            pcm,
            sampleRate,
            text,
            alignment,
            targetContourPoints: targetPoints,
            precomputedContour: contour,
          })
        : null;
    const response: PitchWorkerResponse = { id, comparison, pacingResult };
    self.postMessage(response);
  } catch {
    self.postMessage({ id, error: true } satisfies PitchWorkerResponse);
  }
};
