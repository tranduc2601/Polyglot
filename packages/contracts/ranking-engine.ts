export const INITIAL_RATING = 1200;
export const INITIAL_RD = 200;
export const MIN_RD = 50;
export const MIN_RATING = 100;
export const MAX_RATING = 3500;
export const HIGHER_TIER_QUESTION_THRESHOLD = 1350;
export const FORFEIT_LOSS_FLOOR = -12;

export type TierName =
  | "Iron"
  | "Bronze"
  | "Silver"
  | "Gold"
  | "Platinum"
  | "Grandmaster";

export type Division = "I" | "II" | "III";
export type FormResult = "W" | "D" | "L";

export interface TierInfo {
  tier: TierName;
  division: Division;
  label: string;
  minRating: number;
  nextTierRating: number | null;
  progressPercent: number;
}

export interface EloInput {
  ratingA: number;
  rdA: number;
  matchesA: number;
  ratingB: number;
  rdB: number;
  matchesB: number;
  scoreA: number;
  scoreB: number;
  forfeiter?: "A" | "B" | null;
  repeatMatches24h?: number;
}

export interface EloOutcome {
  nextRatingA: number;
  nextRdA: number;
  deltaA: number;
  nextRatingB: number;
  nextRdB: number;
  deltaB: number;
  kA: number;
  kB: number;
  multiplier: number;
  repeatDecay: number;
  resultA: FormResult;
  resultB: FormResult;
}

export interface RankingInsightEntry {
  rank: number;
  name: string;
  points: number;
  matches: number;
  rating: number;
  tier: TierName;
  division: Division;
  tierLabel: string;
  wins: number;
  draws: number;
  losses: number;
  winStreak: number;
  bestStreak: number;
  recentForm: FormResult[];
  winRate: number;
}

export interface PersonalRankCard {
  optedIn: boolean;
  displayMode: "named" | "anonymous";
  publicName: string | null;
  rank: number | null;
  rating: number;
  rd: number;
  tier: TierName;
  division: Division;
  tierLabel: string;
  nextTierRating: number | null;
  progressPercent: number;
  points: number;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  winStreak: number;
  bestStreak: number;
  recentForm: FormResult[];
  winRate: number;
}

export interface RankingInsightsResponse {
  language: "en" | "zh";
  ruleset: "foundation-v1";
  personal: PersonalRankCard;
  standings: RankingInsightEntry[];
}

export function kFactorFor(rating: number, rd: number, matches: number): number {
  if (matches < 10 || rd >= 150) return 40;
  if (matches < 30 || rating < 1400) return 28;
  if (rating < 1800) return 20;
  return 16;
}

export function performanceMultiplier(scoreA: number, scoreB: number): number {
  const margin = Math.min(1, Math.max(0, Math.abs(scoreA - scoreB) / 100));
  return Number((1 + 0.2 * margin).toFixed(4));
}

export function antiFarmDecay(repeatMatches24h: number): number {
  if (repeatMatches24h <= 0) return 1.0;
  if (repeatMatches24h === 1) return 0.6;
  return 0.25;
}

export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
}

function clampRating(value: number): number {
  return Math.min(MAX_RATING, Math.max(MIN_RATING, Math.round(value)));
}

export function computeEloUpdate(input: EloInput): EloOutcome {
  const {
    ratingA,
    rdA,
    matchesA,
    ratingB,
    rdB,
    matchesB,
    scoreA,
    scoreB,
    forfeiter = null,
    repeatMatches24h = 0,
  } = input;

  const actualA =
    forfeiter === "A"
      ? 0
      : forfeiter === "B"
        ? 1
        : scoreA > scoreB
          ? 1
          : scoreA === scoreB
            ? 0.5
            : 0;
  const actualB = 1 - actualA;

  const resultA: FormResult = actualA === 1 ? "W" : actualA === 0.5 ? "D" : "L";
  const resultB: FormResult = actualB === 1 ? "W" : actualB === 0.5 ? "D" : "L";

  const expA = expectedScore(ratingA, ratingB);
  const expB = 1 - expA;

  const kA = kFactorFor(ratingA, rdA, matchesA);
  const kB = kFactorFor(ratingB, rdB, matchesB);
  const multiplier =
    actualA === 0.5 ? 1.0 : performanceMultiplier(scoreA, scoreB);
  const repeatDecay = antiFarmDecay(repeatMatches24h);

  const computeDelta = (
    k: number,
    actual: number,
    expected: number,
    isForfeiter: boolean,
  ): number => {
    const raw = Math.round(k * multiplier * repeatDecay * (actual - expected));
    if (isForfeiter) {
      return Math.min(0, Math.max(FORFEIT_LOSS_FLOOR, raw));
    }
    if (actual === 1) {
      return Math.max(1, raw);
    }
    if (actual === 0) {
      return Math.min(-1, raw);
    }
    return raw;
  };

  const rawDeltaA = computeDelta(kA, actualA, expA, forfeiter === "A");
  const rawDeltaB = computeDelta(kB, actualB, expB, forfeiter === "B");

  const nextRatingA = clampRating(ratingA + rawDeltaA);
  const nextRatingB = clampRating(ratingB + rawDeltaB);

  return {
    nextRatingA,
    nextRdA: Math.max(MIN_RD, Math.round(rdA * 0.92)),
    deltaA: nextRatingA - ratingA,
    nextRatingB,
    nextRdB: Math.max(MIN_RD, Math.round(rdB * 0.92)),
    deltaB: nextRatingB - ratingB,
    kA,
    kB,
    multiplier,
    repeatDecay,
    resultA,
    resultB,
  };
}

const TIER_BANDS: ReadonlyArray<{
  tier: TierName;
  min: number;
  max: number | null;
}> = [
  { tier: "Iron", min: 0, max: 1000 },
  { tier: "Bronze", min: 1000, max: 1200 },
  { tier: "Silver", min: 1200, max: 1400 },
  { tier: "Gold", min: 1400, max: 1600 },
  { tier: "Platinum", min: 1600, max: 1850 },
  { tier: "Grandmaster", min: 1850, max: null },
];

export function tierForRating(rating: number): TierInfo {
  const safeRating = Math.max(0, Math.round(rating));
  const band =
    TIER_BANDS.find(
      (b) => safeRating >= b.min && (b.max === null || safeRating < b.max),
    ) ?? TIER_BANDS[TIER_BANDS.length - 1]!;

  let division: Division;
  let progressPercent: number;

  if (band.max === null) {
    const offset = safeRating - band.min;
    division = offset >= 300 ? "I" : offset >= 150 ? "II" : "III";
    progressPercent = Math.min(100, Math.round((offset / 450) * 100));
  } else {
    const span = band.max - band.min;
    const offset = safeRating - band.min;
    const ratio = offset / span;
    division = ratio >= 2 / 3 ? "I" : ratio >= 1 / 3 ? "II" : "III";
    progressPercent = Math.min(99, Math.max(0, Math.round(ratio * 100)));
  }

  return {
    tier: band.tier,
    division,
    label: `${band.tier} ${division}`,
    minRating: band.min,
    nextTierRating: band.max,
    progressPercent,
  };
}

export function sbmmTolerance(waitSeconds: number): number {
  const safeWait = Math.max(0, waitSeconds);
  if (safeWait >= 60) return 1200;
  return 120 + Math.floor(safeWait / 10) * 60;
}

export function updateStreakAndForm(
  prevStreak: number,
  bestStreak: number,
  prevForm: FormResult[],
  outcome: FormResult,
): { winStreak: number; bestStreak: number; recentForm: FormResult[] } {
  const winStreak = outcome === "W" ? prevStreak + 1 : 0;
  return {
    winStreak,
    bestStreak: Math.max(bestStreak, winStreak),
    recentForm: [...prevForm, outcome].slice(-5),
  };
}

export function computeWinRate(wins: number, matches: number): number {
  if (matches <= 0) return 0;
  return Math.round((wins / matches) * 100);
}
