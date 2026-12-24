export const PET_SPECIES = [
  "astra_fox",
  "ink_dragon",
  "celestial_owl",
  "dark_emperor_dragon",
] as const;
export type PetSpecies = (typeof PET_SPECIES)[number];

export const PET_HIBERNATION_WAKE_DAYS = 3;
export const PET_RECOVERY_STREAK_TARGET = PET_HIBERNATION_WAKE_DAYS;
export const PET_HIBERNATION_MAX_LOCK_MS = 24 * 3_600_000;
export const RESTING_DECAY_MULTIPLIER = 0.25;
export const RESTING_VITALS_FLOOR = 35;
export const ROSTER_BONUS_STEP = 0.2;
export const ROSTER_BONUS_MAX = 1.6;
export const FEED_SPILLOVER_RATIO = 0.4;
export const PET_HUNGER_WARNING_THRESHOLD = 35;
export const PET_AFFINITY_WARNING_THRESHOLD = 45;
export const PET_AFFINITY_LOCKOUT_THRESHOLD = 15;
export const PET_INACTIVITY_GRACE_HOURS = 12;
export const PET_AFFINITY_DECAY_PER_HOUR = 0.85;
export const PET_STARVATION_AFFINITY_DECAY_PER_HOUR = 0.75;

export type PetWarningLevel = "none" | "caution" | "critical" | "locked";
export type PetWarningReason =
  | "hungry"
  | "starving"
  | "inactive"
  | "low_affinity"
  | "locked";

export interface PetLockState {
  isLocked: boolean;
  lockedAt: string | null;
  offlineDurationMs: number;
  lockedUntil: string | null;
  remainingLockMs: number;
  recoveryStreakTarget: number;
  recoveryStreakDays: number;
  lastRecoveryDay: string | null;
  reason: "starvation_or_inactivity" | null;
}

export const PET_STAGES = ["egg", "hatchling", "scholar", "guardian"] as const;
export type PetStage = (typeof PET_STAGES)[number];

export const PET_MOODS = ["thriving", "content", "hungry", "sleepy"] as const;
export type PetMood = (typeof PET_MOODS)[number];

export const FOOD_KINDS = ["star_kibble", "ink_biscuit", "prism_nectar"] as const;
export type FoodKind = (typeof FOOD_KINDS)[number];

export type MissionCadence = "daily" | "weekly";
export type PetActivityKind = "writing_sprint";

export interface PetFoodSpec {
  kind: FoodKind;
  hungerDelta: number;
  moodDelta: number;
  bondXpDelta: number;
  label: Record<"vi" | "en" | "zh", string>;
}

export const FOOD_CATALOG: Record<FoodKind, PetFoodSpec> = {
  star_kibble: {
    kind: "star_kibble",
    hungerDelta: 24,
    moodDelta: 10,
    bondXpDelta: 25,
    label: { vi: "Hạt Sao", en: "Star Kibble", zh: "星辰脆粮" },
  },
  ink_biscuit: {
    kind: "ink_biscuit",
    hungerDelta: 18,
    moodDelta: 18,
    bondXpDelta: 18,
    label: { vi: "Bánh Mực", en: "Ink Biscuit", zh: "墨香饼干" },
  },
  prism_nectar: {
    kind: "prism_nectar",
    hungerDelta: 35,
    moodDelta: 28,
    bondXpDelta: 60,
    label: { vi: "Mật Lăng Kính", en: "Prism Nectar", zh: "棱镜琼浆" },
  },
};

export interface PetMissionReward {
  foodKind: FoodKind;
  quantity: number;
}

export interface PetMissionDefinition {
  id: string;
  cadence: MissionCadence;
  target: number;
  rewards: PetMissionReward[];
  title: Record<"vi" | "en" | "zh", string>;
  description: Record<"vi" | "en" | "zh", string>;
}

export const PET_MISSIONS: readonly PetMissionDefinition[] = [
  {
    id: "daily_lesson_or_review",
    cadence: "daily",
    target: 1,
    rewards: [{ foodKind: "star_kibble", quantity: 2 }],
    title: {
      vi: "Hoàn thành bài học hoặc ôn thẻ",
      en: "Finish a lesson or SRS review",
      zh: "完成1节课程或卡片复习",
    },
    description: {
      vi: "Đạt ≥ 70% một bài học hoặc ôn thẻ SRS đến hạn.",
      en: "Pass a lesson (≥ 70%) or complete an SRS card review.",
      zh: "通过一节课程（≥ 70%）或完成到期记忆卡复习。",
    },
  },
  {
    id: "daily_writing_sprint",
    cadence: "daily",
    target: 1,
    rewards: [{ foodKind: "ink_biscuit", quantity: 1 }],
    title: {
      vi: "Hoàn thành vòng Đấu trường Từ vựng",
      en: "Complete a Vocabulary Arena round",
      zh: "完成1轮词汇竞技挑战",
    },
    description: {
      vi: "Chơi trọn 1 vòng tại Xưởng viết & Đấu trường từ vựng.",
      en: "Finish 1 full round in the Writing & Game Arena.",
      zh: "在书写与词汇竞技场完成1轮有效挑战。",
    },
  },
  {
    id: "daily_study_share",
    cadence: "daily",
    target: 1,
    rewards: [{ foodKind: "prism_nectar", quantity: 1 }],
    title: {
      vi: "Chia sẻ cột mốc học tập",
      en: "Share study milestone",
      zh: "分享今日学习里程碑",
    },
    description: {
      vi: "Tạo thẻ chia sẻ tiến độ bảo mật mỗi ngày.",
      en: "Generate your privacy-safe daily study milestone card.",
      zh: "生成每日隐私安全的学习里程碑分享卡。",
    },
  },
  {
    id: "weekly_five_lessons",
    cadence: "weekly",
    target: 5,
    rewards: [
      { foodKind: "star_kibble", quantity: 2 },
      { foodKind: "prism_nectar", quantity: 1 },
    ],
    title: {
      vi: "Đạt 5 bài học trong tuần",
      en: "Pass 5 lessons this week",
      zh: "本周通过5节课程",
    },
    description: {
      vi: "Hoàn thành 5 lượt bài học đạt ≥ 70% trong tuần ISO hiện tại.",
      en: "Pass 5 lesson attempts (≥ 70%) during the current ISO week.",
      zh: "在本自然周内完成5次及格（≥ 70%）课程学习。",
    },
  },
  {
    id: "weekly_three_day_streak",
    cadence: "weekly",
    target: 3,
    rewards: [
      { foodKind: "prism_nectar", quantity: 1 },
      { foodKind: "ink_biscuit", quantity: 1 },
    ],
    title: {
      vi: "Học 3 ngày khác nhau trong tuần",
      en: "Study on 3 days this week",
      zh: "本周累计学习3天",
    },
    description: {
      vi: "Ghi nhận hoạt động học tập qua 3 ngày khác nhau trong tuần.",
      en: "Record study credit across 3 distinct days in the current week.",
      zh: "在本周内于3个不同日期完成学习打卡。",
    },
  },
  {
    id: "weekly_share_two",
    cadence: "weekly",
    target: 2,
    rewards: [{ foodKind: "ink_biscuit", quantity: 1 }],
    title: {
      vi: "Chia sẻ tiến độ 2 lần trong tuần",
      en: "Share progress 2 times this week",
      zh: "本周分享进度2次",
    },
    description: {
      vi: "Chia sẻ thẻ thành tích học tập trong 2 ngày khác nhau.",
      en: "Share your study milestone card on 2 distinct days this week.",
      zh: "本周在不同日期分享2次学习里程碑卡片。",
    },
  },
] as const;

export interface PetMissionProgress extends PetMissionDefinition {
  periodKey: string;
  progress: number;
  claimedAt: string | null;
  claimable: boolean;
}

export type PetInventory = Record<FoodKind, number>;

export interface PetProfile {
  id: string;
  species: PetSpecies;
  petName: string;
  isActive: boolean;
  hunger: number;
  moodScore: number;
  mood: PetMood;
  affinity: number;
  bondXp: number;
  stage: PetStage;
  nextStageXp: number | null;
  vitalsAt: string;
  lastActiveAt: string;
  lastFedAt: string;
  warningLevel: PetWarningLevel;
  warningReasons: PetWarningReason[];
  lockState: PetLockState;
  createdAt: string;
}

export interface PetSnapshot {
  adopted: boolean;
  pet: PetProfile | null;
  pets: PetProfile[];
  activePetId: string | null;
  ownedSpecies: PetSpecies[];
  availableSpecies: PetSpecies[];
  rosterBonusMultiplier: number;
  inventory: PetInventory;
  missions: PetMissionProgress[];
  serverTime: string;
  day: string;
  weekKey: string;
  timezone: string;
}

export interface PetShareCard {
  shareId: string;
  shareDay: string;
  species: PetSpecies | null;
  petName: string | null;
  stage: PetStage | null;
  bondXp: number;
  streak: number;
  courseLanguage: string;
  createdAt: string;
}

export const PET_STAGE_THRESHOLDS: Record<PetStage, number> = {
  egg: 0,
  hatchling: 100,
  scholar: 450,
  guardian: 1200,
};

export function moodFromVitals(hunger: number, moodScore: number): PetMood {
  if (hunger <= 0) return "sleepy";
  if (hunger < 30 || moodScore < 30) return "hungry";
  if (moodScore >= 75 && hunger >= 65) return "thriving";
  return "content";
}

export function computeRosterBonusMultiplier(ownedCount: number): number {
  const count = Math.max(1, Math.trunc(ownedCount));
  return Number(Math.min(ROSTER_BONUS_MAX, 1 + (count - 1) * ROSTER_BONUS_STEP).toFixed(2));
}

export function scaleRewardQuantity(quantity: number, rosterMultiplier: number): number {
  return Math.max(1, Math.round(quantity * Math.max(1, rosterMultiplier)));
}

export function computeDecayedVitals(input: {
  hunger: number;
  moodScore: number;
  lastUpdatedAt: Date | string;
  now: Date | string;
  isActive?: boolean;
}): { hunger: number; moodScore: number; mood: PetMood } {
  const lastMs =
    input.lastUpdatedAt instanceof Date
      ? input.lastUpdatedAt.getTime()
      : new Date(input.lastUpdatedAt).getTime();
  const nowMs =
    input.now instanceof Date ? input.now.getTime() : new Date(input.now).getTime();
  const elapsedHours =
    Number.isFinite(lastMs) && Number.isFinite(nowMs)
      ? Math.max(0, (nowMs - lastMs) / 3_600_000)
      : 0;
  const isActive = input.isActive !== false;
  const decayMultiplier = isActive ? 1 : RESTING_DECAY_MULTIPLIER;
  const protectFloor = !isActive && input.hunger > 15;
  const hungerFloor = protectFloor ? Math.min(input.hunger, RESTING_VITALS_FLOOR) : 0;
  const moodFloor = protectFloor ? Math.min(input.moodScore, RESTING_VITALS_FLOOR) : 0;
  const hunger = Math.max(
    hungerFloor,
    Math.min(100, Math.round(input.hunger - elapsedHours * 2.2 * decayMultiplier)),
  );
  const moodScore = Math.max(
    moodFloor,
    Math.min(100, Math.round(input.moodScore - elapsedHours * 1.6 * decayMultiplier)),
  );
  return {
    hunger,
    moodScore,
    mood: moodFromVitals(hunger, moodScore),
  };
}

export function computePetStage(bondXp: number): {
  stage: PetStage;
  nextStageXp: number | null;
} {
  const xp = Math.max(0, Math.floor(bondXp));
  if (xp >= PET_STAGE_THRESHOLDS.guardian) {
    return { stage: "guardian", nextStageXp: null };
  }
  if (xp >= PET_STAGE_THRESHOLDS.scholar) {
    return { stage: "scholar", nextStageXp: PET_STAGE_THRESHOLDS.guardian };
  }
  if (xp >= PET_STAGE_THRESHOLDS.hatchling) {
    return { stage: "hatchling", nextStageXp: PET_STAGE_THRESHOLDS.scholar };
  }
  return { stage: "egg", nextStageXp: PET_STAGE_THRESHOLDS.hatchling };
}

export function isoWeekKey(dayYmd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayYmd.trim());
  if (!match) throw new Error(`Invalid YYYY-MM-DD date: ${dayYmd}`);
  const d = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${dayYmd}`);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function isoWeekBounds(dayYmd: string): {
  weekKey: string;
  startDay: string;
  endDay: string;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayYmd.trim());
  if (!match) throw new Error(`Invalid YYYY-MM-DD date: ${dayYmd}`);
  const monday = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  const dayNum = monday.getUTCDay() || 7;
  monday.setUTCDate(monday.getUTCDate() - (dayNum - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return {
    weekKey: isoWeekKey(dayYmd),
    startDay: monday.toISOString().slice(0, 10),
    endDay: sunday.toISOString().slice(0, 10),
  };
}

export function applyFeedToVitals(
  vitals: { hunger: number; moodScore: number; bondXp: number },
  foodKind: FoodKind,
  rosterMultiplier = 1,
): {
  hunger: number;
  moodScore: number;
  mood: PetMood;
  bondXp: number;
  stage: PetStage;
  nextStageXp: number | null;
} {
  const spec = FOOD_CATALOG[foodKind];
  const hunger = Math.max(0, Math.min(100, Math.round(vitals.hunger) + spec.hungerDelta));
  const moodScore = Math.max(
    0,
    Math.min(100, Math.round(vitals.moodScore) + spec.moodDelta),
  );
  const bondXpGain = Math.round(spec.bondXpDelta * Math.max(1, rosterMultiplier));
  const bondXp = Math.max(0, Math.round(vitals.bondXp) + bondXpGain);
  const { stage, nextStageXp } = computePetStage(bondXp);
  return {
    hunger,
    moodScore,
    mood: moodFromVitals(hunger, moodScore),
    bondXp,
    stage,
    nextStageXp,
  };
}

function toTimestampMs(value: Date | string | null | undefined, fallbackMs: number): number {
  if (!value) return fallbackMs;
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(ms) ? ms : fallbackMs;
}

function parseYmdUtcDay(dayYmd: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayYmd.trim());
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function computePetAffinityAndLock(input: {
  hunger: number;
  moodScore: number;
  affinity: number;
  vitalsAt: Date | string;
  lastActiveAt: Date | string;
  now: Date | string;
  isActive?: boolean;
  lockedAt?: Date | string | null;
  offlineDurationMs?: number | null;
  lockedUntil?: Date | string | null;
  recoveryStreakDays?: number | null;
  recoveryStreakTarget?: number | null;
  lastRecoveryDay?: string | null;
}): {
  hunger: number;
  moodScore: number;
  mood: PetMood;
  affinity: number;
  offlineDurationMs: number;
  warningLevel: PetWarningLevel;
  warningReasons: PetWarningReason[];
  lockState: PetLockState;
  justLocked: boolean;
} {
  const nowMs = toTimestampMs(input.now, Date.now());
  const isActive = input.isActive !== false;
  const decayMultiplier = isActive ? 1 : RESTING_DECAY_MULTIPLIER;
  const decayed = computeDecayedVitals({
    hunger: input.hunger,
    moodScore: input.moodScore,
    lastUpdatedAt: input.vitalsAt,
    now: new Date(nowMs),
    isActive,
  });
  const lastActiveMs = toTimestampMs(input.lastActiveAt, nowMs);
  const offlineDurationMs = Math.max(0, nowMs - lastActiveMs);
  const offlineHours = offlineDurationMs / 3_600_000;
  const decayHours = Math.max(0, offlineHours - PET_INACTIVITY_GRACE_HOURS);
  const starvationHours =
    decayed.hunger === 0
      ? Math.max(0, offlineHours - PET_INACTIVITY_GRACE_HOURS * 0.5)
      : 0;
  const protectFloor = !isActive && input.hunger > 15;
  const affinityFloor = protectFloor ? Math.min(input.affinity, RESTING_VITALS_FLOOR) : 0;
  const computedAffinity = Math.max(
    affinityFloor,
    Math.min(
      100,
      Math.round(
        input.affinity -
          (decayHours * PET_AFFINITY_DECAY_PER_HOUR +
            starvationHours * PET_STARVATION_AFFINITY_DECAY_PER_HOUR) *
            decayMultiplier,
      ),
    ),
  );

  const targetDays = Math.min(
    PET_HIBERNATION_WAKE_DAYS,
    Math.max(1, Math.trunc(input.recoveryStreakTarget ?? PET_HIBERNATION_WAKE_DAYS)),
  );
  const streakDays = Math.max(0, Math.trunc(input.recoveryStreakDays ?? 0));
  const lastRecoveryDay = input.lastRecoveryDay ?? null;

  const existingLockedAtMs = input.lockedAt ? toTimestampMs(input.lockedAt, 0) : 0;
  const existingOfflineMs = Math.max(0, Math.trunc(input.offlineDurationMs ?? 0));
  const existingLockedUntilMs = input.lockedUntil
    ? toTimestampMs(input.lockedUntil, existingLockedAtMs + existingOfflineMs)
    : existingLockedAtMs + existingOfflineMs;

  if (existingLockedAtMs > 0) {
    const unlocked = streakDays >= targetDays && nowMs >= existingLockedUntilMs;
    if (!unlocked) {
      return {
        hunger: decayed.hunger,
        moodScore: decayed.moodScore,
        mood: decayed.mood,
        affinity: computedAffinity,
        offlineDurationMs: existingOfflineMs,
        warningLevel: "locked",
        warningReasons: ["locked"],
        lockState: {
          isLocked: true,
          lockedAt: new Date(existingLockedAtMs).toISOString(),
          offlineDurationMs: existingOfflineMs,
          lockedUntil: new Date(existingLockedUntilMs).toISOString(),
          remainingLockMs: Math.max(0, existingLockedUntilMs - nowMs),
          recoveryStreakTarget: targetDays,
          recoveryStreakDays: streakDays,
          lastRecoveryDay,
          reason: "starvation_or_inactivity",
        },
        justLocked: false,
      };
    }
    return {
      hunger: decayed.hunger,
      moodScore: decayed.moodScore,
      mood: decayed.mood,
      affinity: Math.max(50, computedAffinity),
      offlineDurationMs: 0,
      warningLevel: "none",
      warningReasons: [],
      lockState: {
        isLocked: false,
        lockedAt: null,
        offlineDurationMs: 0,
        lockedUntil: null,
        remainingLockMs: 0,
        recoveryStreakTarget: targetDays,
        recoveryStreakDays: streakDays,
        lastRecoveryDay,
        reason: null,
      },
      justLocked: false,
    };
  }

  if (computedAffinity < PET_AFFINITY_LOCKOUT_THRESHOLD && offlineDurationMs > 0) {
    const lockedAtIso = new Date(nowMs).toISOString();
    const lockDurationMs = Math.min(offlineDurationMs, PET_HIBERNATION_MAX_LOCK_MS);
    const lockedUntilMs = nowMs + lockDurationMs;
    return {
      hunger: decayed.hunger,
      moodScore: decayed.moodScore,
      mood: decayed.mood,
      affinity: computedAffinity,
      offlineDurationMs,
      warningLevel: "locked",
      warningReasons: ["locked"],
      lockState: {
        isLocked: true,
        lockedAt: lockedAtIso,
        offlineDurationMs,
        lockedUntil: new Date(lockedUntilMs).toISOString(),
        remainingLockMs: lockDurationMs,
        recoveryStreakTarget: targetDays,
        recoveryStreakDays: streakDays,
        lastRecoveryDay,
        reason: "starvation_or_inactivity",
      },
      justLocked: true,
    };
  }

  const warningReasons: PetWarningReason[] = [];
  if (decayed.hunger <= 15) warningReasons.push("starving");
  else if (decayed.hunger < PET_HUNGER_WARNING_THRESHOLD) warningReasons.push("hungry");
  if (offlineHours >= 24) warningReasons.push("inactive");
  if (computedAffinity < PET_AFFINITY_WARNING_THRESHOLD) warningReasons.push("low_affinity");

  let warningLevel: PetWarningLevel = "none";
  if (
    decayed.hunger <= 15 ||
    computedAffinity < Math.max(PET_AFFINITY_LOCKOUT_THRESHOLD + 13, 28)
  ) {
    warningLevel = "critical";
  } else if (warningReasons.length > 0) {
    warningLevel = "caution";
  }

  return {
    hunger: decayed.hunger,
    moodScore: decayed.moodScore,
    mood: decayed.mood,
    affinity: computedAffinity,
    offlineDurationMs,
    warningLevel,
    warningReasons,
    lockState: {
      isLocked: false,
      lockedAt: null,
      offlineDurationMs: 0,
      lockedUntil: null,
      remainingLockMs: 0,
      recoveryStreakTarget: targetDays,
      recoveryStreakDays: streakDays,
      lastRecoveryDay,
      reason: null,
    },
    justLocked: false,
  };
}

export function advanceRecoveryStreak(input: {
  currentDays: number;
  lastRecoveryDay: string | null;
  studyDayYmd: string;
  targetDays?: number;
}): {
  recoveryStreakDays: number;
  lastRecoveryDay: string;
  incremented: boolean;
  reset: boolean;
  reachedTarget: boolean;
} {
  const target = Math.max(1, Math.trunc(input.targetDays ?? PET_RECOVERY_STREAK_TARGET));
  const current = Math.max(0, Math.trunc(input.currentDays));
  const studyDay = input.studyDayYmd.trim();
  const prevDay = input.lastRecoveryDay?.trim() || null;

  if (!prevDay) {
    return {
      recoveryStreakDays: 1,
      lastRecoveryDay: studyDay,
      incremented: true,
      reset: false,
      reachedTarget: 1 >= target,
    };
  }
  if (prevDay === studyDay) {
    return {
      recoveryStreakDays: current,
      lastRecoveryDay: studyDay,
      incremented: false,
      reset: false,
      reachedTarget: current >= target,
    };
  }

  const prevMs = parseYmdUtcDay(prevDay);
  const studyMs = parseYmdUtcDay(studyDay);
  if (prevMs !== null && studyMs !== null) {
    const diffDays = Math.round((studyMs - prevMs) / 86_400_000);
    if (diffDays <= 0) {
      return {
        recoveryStreakDays: current,
        lastRecoveryDay: prevDay,
        incremented: false,
        reset: false,
        reachedTarget: current >= target,
      };
    }
    if (diffDays === 1) {
      const next = current + 1;
      return {
        recoveryStreakDays: next,
        lastRecoveryDay: studyDay,
        incremented: true,
        reset: false,
        reachedTarget: next >= target,
      };
    }
  }

  // Missed >= 1 calendar day -> reset continuous recovery streak to day 1
  return {
    recoveryStreakDays: 1,
    lastRecoveryDay: studyDay,
    incremented: true,
    reset: true,
    reachedTarget: 1 >= target,
  };
}
