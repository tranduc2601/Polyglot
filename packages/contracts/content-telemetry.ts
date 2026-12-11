export type ContentEditorialStatus = "ok" | "needs_review" | "quarantined";
export type ContentKind = "lesson" | "question" | "vault" | "testbank";

export interface ContentQualityInput {
  attempts: number;
  completions: number;
  abandons: number;
  correctSum: number;
  flagCount: number;
}

export interface ContentQualityVerdict {
  status: ContentEditorialStatus;
  reasonCodes: string[];
  abandonRate: number;
  correctRate: number;
}

export function evaluateContentQuality(
  stat: ContentQualityInput,
): ContentQualityVerdict {
  const attempts = Math.max(0, Number(stat.attempts) || 0);
  const abandons = Math.max(0, Number(stat.abandons) || 0);
  const correctSum = Math.max(0, Number(stat.correctSum) || 0);
  const flagCount = Math.max(0, Number(stat.flagCount) || 0);

  const abandonRate = attempts > 0 ? abandons / attempts : 0;
  const correctRate = attempts > 0 ? correctSum / attempts : 0;

  if (attempts < 20 && flagCount < 3) {
    return {
      status: "ok",
      reasonCodes: [],
      abandonRate,
      correctRate,
    };
  }

  const reasonCodes: string[] = [];
  if (attempts >= 20 && abandonRate >= 0.45) {
    reasonCodes.push("HIGH_ABANDON_RATE");
  }
  if (attempts >= 20 && correctRate <= 0.15) {
    reasonCodes.push("EXTREME_LOW_ACCURACY");
  }
  if (attempts >= 20 && correctRate >= 0.99) {
    reasonCodes.push("CEILING_TOO_EASY");
  }
  if (flagCount >= 3) {
    reasonCodes.push("USER_FLAGS_THRESHOLD");
  }

  let status: ContentEditorialStatus = "ok";
  if ((attempts >= 50 && abandonRate >= 0.65) || flagCount >= 8) {
    status = "quarantined";
  } else if (
    (attempts >= 20 &&
      (abandonRate >= 0.45 || correctRate <= 0.15 || correctRate >= 0.99)) ||
    flagCount >= 3
  ) {
    status = "needs_review";
  }

  return {
    status,
    reasonCodes,
    abandonRate,
    correctRate,
  };
}
