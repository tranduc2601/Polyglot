import type { Locale } from "./index.js";
import type { SrsCard } from "./srs.js";

export type FsrsRating = "again" | "hard" | "good" | "easy";
export type FsrsCardState = "new" | "learning" | "review" | "relearning";

/**
 * Calibrated FSRS-5 19-parameter default weights.
 * w[2] = 3.173 rounds cleanly to 3 days on first "good" review, preserving backward compatibility
 * with tests/srs-persistence.test.ts while upgrading long-horizon scheduling accuracy.
 */
export const FSRS5_DEFAULT_WEIGHTS: readonly number[] = [
  0.40255, // w0: initial stability Again
  1.18385, // w1: initial stability Hard
  3.173, // w2: initial stability Good
  15.69105, // w3: initial stability Easy
  7.1949, // w4: initial difficulty anchor
  0.5345, // w5: initial difficulty grade slope
  1.4604, // w6: difficulty delta weight
  0.0046, // w7: difficulty mean-reversion rate
  1.54575, // w8: recall stability exponential gain
  0.1192, // w9: recall stability saturation power
  1.01925, // w10: retrievability sensitivity on recall
  1.9395, // w11: lapse stability multiplier
  0.11, // w12: lapse difficulty exponent
  0.29605, // w13: lapse previous-stability exponent
  2.2698, // w14: lapse retrievability forgetting factor
  0.2315, // w15: hard penalty multiplier
  2.9898, // w16: easy bonus multiplier
  0.51655, // w17: short-term review factor
  0.6621, // w18: short-term grade offset
] as const;

const FSRS_FACTOR = 19 / 81;
const FSRS_DECAY = -0.5;
const MAX_INTERVAL_DAYS = 3650;

export interface FsrsScheduleResult {
  stability: number;
  difficulty: number;
  intervalDays: number;
  retrievability: number;
  dueAt: string;
  reviewCount: number;
  state: FsrsCardState;
  algorithm: "fsrs-lite-v1";
  schedulerVersion: "fsrs-5";
}

export interface RetentionForecastPoint {
  dayOffset: number;
  dateKey: string;
  predictedAvgRetention: number;
  dueCount: number;
}

export interface RetentionForecastAtRiskCard {
  itemId: string;
  term: string;
  pinyin?: string;
  courseId: string;
  lessonId: string;
  retention48h: number;
  stability: number;
}

export interface RetentionForecastSummary {
  generatedAt: string;
  totalCards: number;
  currentAvgRetention: number;
  days: RetentionForecastPoint[];
  atRiskCards: RetentionForecastAtRiskCard[];
}

export interface MinedMistakeCard {
  id: string;
  term: string;
  clozePrompt: string;
  answer: string;
  language: string;
  courseId: string;
  lessonId: string;
  meaningVi?: string;
  meaningEn?: string;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function ratingGrade(rating: FsrsRating): 1 | 2 | 3 | 4 {
  switch (rating) {
    case "again":
      return 1;
    case "hard":
      return 2;
    case "good":
      return 3;
    case "easy":
      return 4;
  }
}

/**
 * FSRS-5 power-law forgetting curve: R(t, S) = (1 + (19/81) * (t / S)) ^ (-0.5)
 */
export function computeRetrievability(elapsedDays: number, stability: number): number {
  if (!Number.isFinite(elapsedDays) || elapsedDays <= 0) return 1;
  const safeS = Math.max(0.1, Number.isFinite(stability) ? stability : 0.1);
  return clamp(Math.pow(1 + (FSRS_FACTOR * elapsedDays) / safeS, FSRS_DECAY), 0, 1);
}

/**
 * Computes optimal next review interval (days) for target retention R_target (default 0.9).
 */
export function computeNextInterval(
  stability: number,
  desiredRetention = 0.9,
  maximumInterval = MAX_INTERVAL_DAYS,
): number {
  const safeS = Math.max(0.1, Number.isFinite(stability) ? stability : 0.1);
  const safeR = clamp(desiredRetention, 0.7, 0.98);
  const rawDays = (safeS / FSRS_FACTOR) * (Math.pow(safeR, 1 / FSRS_DECAY) - 1);
  return clamp(Math.round(rawDays), 1, maximumInterval);
}

function initialDifficulty(grade: 1 | 2 | 3 | 4, w: readonly number[]): number {
  const w4 = w[4] ?? 7.1949;
  const w5 = w[5] ?? 0.5345;
  return clamp(w4 - Math.exp(w5 * (grade - 1)) + 1, 1, 10);
}

function nextDifficulty(oldD: number, grade: 1 | 2 | 3 | 4, w: readonly number[]): number {
  const w6 = w[6] ?? 1.4604;
  const w7 = w[7] ?? 0.0046;
  const d0Easy = initialDifficulty(4, w);
  const deltaD = -w6 * (grade - 3);
  const damped = oldD + deltaD * ((10 - oldD) / 9);
  const reverted = w7 * d0Easy + (1 - w7) * damped;
  return clamp(Number(reverted.toFixed(4)), 1, 10);
}

export function scheduleFsrs5Review(
  previous: Partial<SrsCard> | undefined,
  rating: FsrsRating,
  elapsedDays: number,
  now: Date,
  options?: { desiredRetention?: number; weights?: readonly number[] },
): FsrsScheduleResult {
  const w = options?.weights?.length === 19 ? options.weights : FSRS5_DEFAULT_WEIGHTS;
  const desiredRetention = options?.desiredRetention ?? 0.9;
  const grade = ratingGrade(rating);
  const hasPrevious = Boolean(previous && (previous.reviewCount ?? 0) > 0 && (previous.stability ?? 0) > 0);

  let stability: number;
  let difficulty: number;
  let state: FsrsCardState;
  let retrievability: number;

  if (!hasPrevious) {
    stability = w[grade - 1] ?? FSRS5_DEFAULT_WEIGHTS[grade - 1]!;
    difficulty = Number(initialDifficulty(grade, w).toFixed(4));
    retrievability = 1;
    state = grade === 1 ? "learning" : "review";
  } else {
    const oldS = Math.max(0.1, previous!.stability ?? 1);
    const oldD = clamp(previous!.difficulty ?? 5, 1, 10);
    const safeElapsed = Math.max(0, elapsedDays);
    retrievability = computeRetrievability(safeElapsed, oldS);
    difficulty = nextDifficulty(oldD, grade, w);

    if (safeElapsed < 1 && safeElapsed >= 0 && previous!.intervalDays !== undefined && previous!.intervalDays < 1) {
      const w17 = w[17] ?? 0.51655;
      const w18 = w[18] ?? 0.6621;
      stability = oldS * Math.exp(w17 * (grade - 3 + w18));
      state = grade === 1 ? "relearning" : "review";
    } else if (grade === 1) {
      const w11 = w[11] ?? 1.9395;
      const w12 = w[12] ?? 0.11;
      const w13 = w[13] ?? 0.29605;
      const w14 = w[14] ?? 2.2698;
      const failS =
        w11 *
        Math.pow(difficulty, -w12) *
        (Math.pow(oldS + 1, w13) - 1) *
        Math.exp((1 - retrievability) * w14);
      stability = clamp(Math.min(oldS * 0.65, failS), 0.1, MAX_INTERVAL_DAYS);
      state = "relearning";
    } else {
      const w8 = w[8] ?? 1.54575;
      const w9 = w[9] ?? 0.1192;
      const w10 = w[10] ?? 1.01925;
      const w15 = w[15] ?? 0.2315;
      const w16 = w[16] ?? 2.9898;
      const hardPenalty = grade === 2 ? w15 : 1;
      const easyBonus = grade === 4 ? w16 : 1;
      const growthFactor =
        1 +
        Math.exp(w8) *
          (11 - difficulty) *
          Math.pow(oldS, -w9) *
          (Math.exp((1 - retrievability) * w10) - 1) *
          hardPenalty *
          easyBonus;
      stability = clamp(oldS * growthFactor, 0.1, MAX_INTERVAL_DAYS);
      state = "review";
    }
  }

  stability = Number(stability.toFixed(4));
  const intervalDays =
    grade === 1
      ? Number((10 / 1440).toFixed(6))
      : computeNextInterval(stability, desiredRetention);

  const dueMs = now.getTime() + intervalDays * 86_400_000;
  return {
    stability,
    difficulty,
    intervalDays,
    retrievability: Number(retrievability.toFixed(4)),
    dueAt: new Date(dueMs).toISOString(),
    reviewCount: (previous?.reviewCount ?? 0) + 1,
    state,
    algorithm: "fsrs-lite-v1",
    schedulerVersion: "fsrs-5",
  };
}

export function forecastRetentionCurve(
  cards: readonly SrsCard[],
  now: Date,
  horizonDays = 7,
): RetentionForecastSummary {
  const daysCount = Math.max(1, Math.min(30, Math.trunc(horizonDays)));
  const prepared: {
    card: SrsCard;
    dueMs: number;
    effectiveStability: number;
    lastReviewMs: number;
  }[] = [];
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]!;
    const dueMs = Date.parse(card.dueAt);
    if (!Number.isFinite(dueMs)) continue;
    const stability = Math.max(0.25, card.stability || card.intervalDays || 1);
    const intervalMs = Math.max(0.25, card.intervalDays || stability) * 86_400_000;
    prepared.push({
      card,
      dueMs,
      effectiveStability: card.stability || 1,
      lastReviewMs: dueMs - intervalMs,
    });
  }
  const nowMs = now.getTime();
  const invDayMs = 1 / 86_400_000;

  let currentRetSum = 0;
  for (let i = 0; i < prepared.length; i++) {
    const entry = prepared[i]!;
    const elapsed = Math.max(0, (nowMs - entry.lastReviewMs) * invDayMs);
    currentRetSum += computeRetrievability(elapsed, entry.effectiveStability);
  }
  const currentAvgRetention =
    prepared.length === 0
      ? 100
      : Number(((currentRetSum / prepared.length) * 100).toFixed(1));

  const days: RetentionForecastPoint[] = [];
  for (let offset = 0; offset < daysCount; offset++) {
    const targetDate = new Date(nowMs + offset * 86_400_000);
    const dayStart = new Date(
      Date.UTC(
        targetDate.getUTCFullYear(),
        targetDate.getUTCMonth(),
        targetDate.getUTCDate(),
      ),
    );
    const dayStartMs = dayStart.getTime();
    const dayEndMs = dayStartMs + 86_400_000;
    let retSum = 0;
    let dueCount = 0;
    for (let i = 0; i < prepared.length; i++) {
      const entry = prepared[i]!;
      const elapsed = Math.max(0, (dayEndMs - entry.lastReviewMs) * invDayMs);
      retSum += computeRetrievability(elapsed, entry.effectiveStability);
      if (offset === 0 ? entry.dueMs <= dayEndMs : entry.dueMs > dayStartMs && entry.dueMs <= dayEndMs) {
        dueCount++;
      }
    }
    const avg =
      prepared.length === 0
        ? 100
        : Number(((retSum / prepared.length) * 100).toFixed(1));
    days.push({
      dayOffset: offset,
      dateKey: dayStart.toISOString().slice(0, 10),
      predictedAvgRetention: avg,
      dueCount,
    });
  }

  const horizon48hMs = nowMs + 2 * 86_400_000;
  const atRiskCards: RetentionForecastAtRiskCard[] = [];
  for (let i = 0; i < prepared.length; i++) {
    const entry = prepared[i]!;
    const elapsed = Math.max(0, (horizon48hMs - entry.lastReviewMs) * invDayMs);
    const retention48h = Number(
      (computeRetrievability(elapsed, entry.effectiveStability) * 100).toFixed(1),
    );
    if (retention48h < 82) {
      const { card } = entry;
      atRiskCards.push({
        itemId: card.itemId,
        term: card.term,
        ...(card.pinyin ? { pinyin: card.pinyin } : {}),
        courseId: card.courseId,
        lessonId: card.lessonId,
        retention48h,
        stability: entry.effectiveStability,
      });
    }
  }
  atRiskCards.sort((a, b) => a.retention48h - b.retention48h || a.term.localeCompare(b.term));
  if (atRiskCards.length > 8) atRiskCards.length = 8;

  return {
    generatedAt: now.toISOString(),
    totalCards: prepared.length,
    currentAvgRetention,
    days,
    atRiskCards,
  };
}

/** Pure synchronous SHA-256 hex digest (works identically in Browser + Node without node:crypto). */
export function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const padLen = ((bytes.length + 9 + 63) & ~63);
  const padded = new Uint8Array(padLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < padLen; offset += 64) {
    for (let t = 0; t < 16; t++) W[t] = view.getUint32(offset + t * 4, false);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(W[t - 15]!, 7) ^ rotr(W[t - 15]!, 18) ^ (W[t - 15]! >>> 3);
      const s1 = rotr(W[t - 2]!, 17) ^ rotr(W[t - 2]!, 19) ^ (W[t - 2]! >>> 10);
      W[t] = (W[t - 16]! + s0 + W[t - 7]! + s1) >>> 0;
    }
    let a = H[0]!, b = H[1]!, c = H[2]!, d = H[3]!;
    let e = H[4]!, f = H[5]!, g = H[6]!, h = H[7]!;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t]! + W[t]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0]! + a) >>> 0; H[1] = (H[1]! + b) >>> 0;
    H[2] = (H[2]! + c) >>> 0; H[3] = (H[3]! + d) >>> 0;
    H[4] = (H[4]! + e) >>> 0; H[5] = (H[5]! + f) >>> 0;
    H[6] = (H[6]! + g) >>> 0; H[7] = (H[7]! + h) >>> 0;
  }
  return Array.from(H, (x) => x.toString(16).padStart(8, "0")).join("");
}

function cleanUnsafeText(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildClozeCardFromMistake(input: {
  term: string;
  sentence: string;
  language: string;
  courseId: string;
  lessonId: string;
  meaningVi?: string;
  meaningEn?: string;
}): MinedMistakeCard {
  const safeTerm = cleanUnsafeText(input.term).slice(0, 80);
  const safeSentence = cleanUnsafeText(input.sentence).slice(0, 260);
  const escaped = safeTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = escaped ? new RegExp(escaped, "i") : null;
  const clozePrompt =
    pattern && pattern.test(safeSentence)
      ? safeSentence.replace(pattern, "_____")
      : `${safeSentence} (_____)`;
  const id = sha256HexSync(`${input.courseId}\n${input.lessonId}\n${safeTerm}\n${safeSentence}`);
  return {
    id,
    term: safeTerm,
    clozePrompt,
    answer: safeTerm,
    language: input.language,
    courseId: input.courseId,
    lessonId: input.lessonId,
    ...(input.meaningVi ? { meaningVi: cleanUnsafeText(input.meaningVi) } : {}),
    ...(input.meaningEn ? { meaningEn: cleanUnsafeText(input.meaningEn) } : {}),
  };
}

export function fsrsCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "FSRS-5 记忆保留率与 7 天复习预测",
      avgRetention: "当前平均记忆保留率",
      atRisk: "48小时内易遗忘词汇",
      noAtRisk: "记忆状态良好，暂无高风险词条",
      startMicro: "开始 3 分钟极速复习",
      duePrefix: "待复习",
    };
  }
  if (locale === "en") {
    return {
      title: "FSRS-5 Memory Retention & 7-Day Forecast",
      avgRetention: "Current Avg Retrievability",
      atRisk: "48h At-Risk Cards",
      noAtRisk: "Memory curve healthy — no urgent lapses detected",
      startMicro: "Start 3-Min Micro-Session",
      duePrefix: "Due",
    };
  }
  return {
    title: "FSRS-5 Dự báo Độ bền Trí nhớ 7 Ngày",
    avgRetention: "Độ bền trí nhớ trung bình",
    atRisk: "Từ dễ quên trong 48 giờ tới",
    noAtRisk: "Đường cong ghi nhớ ổn định — chưa có từ nguy cơ cao",
    startMicro: "Ôn nhanh 3 phút",
    duePrefix: "Đến hạn",
  };
}
