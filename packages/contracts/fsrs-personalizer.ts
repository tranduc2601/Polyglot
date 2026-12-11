import { computeRetrievability } from "./fsrs-engine.js";
import type { OnboardingMode } from "./mastery-graph.js";

export interface FsrsReviewLogEntry {
  rating: 1 | 2 | 3 | 4;
  elapsedDays: number;
  stabilityBefore: number;
  recalled: boolean;
}

export interface FsrsPersonalProfile {
  calibrated: boolean;
  stabilityScale: number;
  desiredRetention: number;
  sampleCount: number;
  logLoss: number | null;
}

export interface GovernableCard {
  itemId: string;
  stability: number;
  intervalDays?: number;
  dueAt: string;
  lastReviewedAt?: string;
}

export interface GovernDeckOptions {
  onboardingMode?: OnboardingMode;
  dailyCap?: number;
  recoveryCap?: number;
  backlogThreshold?: number;
  absenceDays?: number;
  explicitLimit?: number;
  now?: Date;
}

export interface GovernedDeckResult<T> {
  recoveryMode: boolean;
  activeItems: T[];
  deferredCount: number;
  dailyCap: number;
  recoveryCap: number;
  estimatedMinutes: number;
}

const MIN_CALIBRATION_SAMPLES = 50;
const SCALE_MIN = 0.65;
const SCALE_MAX = 1.5;
const L2_REG = 1e-3;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function objectiveLoss(logs: readonly FsrsReviewLogEntry[], scale: number): number {
  let bce = 0;
  for (const entry of logs) {
    const effectiveStability = Math.max(0.1, entry.stabilityBefore * scale);
    const predicted = clamp(
      computeRetrievability(Math.max(0, entry.elapsedDays), effectiveStability),
      1e-6,
      1 - 1e-6,
    );
    const y = entry.recalled ? 1 : 0;
    bce += -(y * Math.log(predicted) + (1 - y) * Math.log(1 - predicted));
  }
  return bce / logs.length + L2_REG * Math.pow(scale - 1, 2);
}

export function calibrateFsrsProfile(
  logs: readonly FsrsReviewLogEntry[],
): FsrsPersonalProfile {
  if (logs.length < MIN_CALIBRATION_SAMPLES) {
    return {
      calibrated: false,
      stabilityScale: 1.0,
      desiredRetention: 0.9,
      sampleCount: logs.length,
      logLoss: null,
    };
  }

  let bestCoarse = 1.0;
  let bestCoarseLoss = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= 17; i++) {
    const candidate = Number((SCALE_MIN + i * 0.05).toFixed(2));
    const loss = objectiveLoss(logs, candidate);
    if (loss < bestCoarseLoss) {
      bestCoarseLoss = loss;
      bestCoarse = candidate;
    }
  }

  const fineStart = clamp(Number((bestCoarse - 0.05).toFixed(2)), SCALE_MIN, SCALE_MAX);
  const fineEnd = clamp(Number((bestCoarse + 0.05).toFixed(2)), SCALE_MIN, SCALE_MAX);
  let bestScale = bestCoarse;
  let bestLoss = bestCoarseLoss;

  const steps = Math.round((fineEnd - fineStart) * 100);
  for (let i = 0; i <= steps; i++) {
    const candidate = clamp(Number((fineStart + i * 0.01).toFixed(2)), SCALE_MIN, SCALE_MAX);
    const loss = objectiveLoss(logs, candidate);
    if (loss < bestLoss) {
      bestLoss = loss;
      bestScale = candidate;
    }
  }

  const desiredRetention =
    bestScale < 0.85 ? 0.92 : bestScale > 1.15 ? 0.88 : 0.9;

  return {
    calibrated: true,
    stabilityScale: Number(bestScale.toFixed(2)),
    desiredRetention,
    sampleCount: logs.length,
    logLoss: Number(bestLoss.toFixed(6)),
  };
}

function cardElapsedDays(card: GovernableCard, nowMs: number): number {
  if (card.lastReviewedAt) {
    const lastMs = Date.parse(card.lastReviewedAt);
    if (Number.isFinite(lastMs)) return Math.max(0.1, (nowMs - lastMs) / 86_400_000);
  }
  const dueMs = Date.parse(card.dueAt);
  const overdueDays = Number.isFinite(dueMs) ? Math.max(0, (nowMs - dueMs) / 86_400_000) : 0;
  return Math.max(0.1, (card.intervalDays ?? 1) + overdueDays);
}

export function governDailyDeck<T extends GovernableCard>(
  dueCards: readonly T[],
  freshCards: readonly T[],
  options: GovernDeckOptions = {},
): GovernedDeckResult<T> {
  const dailyCap =
    options.dailyCap ?? (options.onboardingMode === "zero_start" ? 20 : 35);
  const recoveryCap = options.recoveryCap ?? 10;
  const backlogThreshold = options.backlogThreshold ?? Math.round(dailyCap * 1.5);
  const absenceDays = options.absenceDays ?? 0;
  const nowMs = (options.now ?? new Date()).getTime();
  const totalAvailable = dueCards.length + freshCards.length;

  const recoveryMode =
    dueCards.length > backlogThreshold ||
    (absenceDays >= 3 && dueCards.length > recoveryCap);

  if (recoveryMode) {
    const ranked = dueCards.map((card) => {
      const r = computeRetrievability(cardElapsedDays(card, nowMs), card.stability);
      const inSaveableBand = r >= 0.45 && r <= 0.88 ? 1 : 0;
      return { card, r, inSaveableBand };
    });

    ranked.sort((a, b) => {
      if (a.inSaveableBand !== b.inSaveableBand) {
        return b.inSaveableBand - a.inSaveableBand;
      }
      if (b.card.stability !== a.card.stability) {
        return b.card.stability - a.card.stability;
      }
      return a.r - b.r || a.card.itemId.localeCompare(b.card.itemId);
    });

    const activeItems = ranked.slice(0, recoveryCap).map((item) => item.card);
    return {
      recoveryMode: true,
      activeItems,
      deferredCount: Math.max(0, totalAvailable - activeItems.length),
      dailyCap,
      recoveryCap,
      estimatedMinutes: activeItems.length > 0 ? Math.max(1, Math.round(activeItems.length * 0.45)) : 0,
    };
  }

  const effectiveCap =
    options.explicitLimit !== undefined ? options.explicitLimit : dailyCap;
  const activeItems = [...dueCards, ...freshCards].slice(0, effectiveCap);

  return {
    recoveryMode: false,
    activeItems,
    deferredCount: Math.max(0, totalAvailable - activeItems.length),
    dailyCap,
    recoveryCap,
    estimatedMinutes: activeItems.length > 0 ? Math.max(1, Math.round(activeItems.length * 0.45)) : 0,
  };
}
