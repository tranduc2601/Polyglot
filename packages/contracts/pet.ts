export const PET_SPECIES = ["astra_fox", "ink_dragon", "celestial_owl"] as const;
export type PetSpecies = (typeof PET_SPECIES)[number];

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
    bondXpDelta: 35,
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
      vi: "Đạt >=70% một bài học hoặc ôn thẻ SRS đến hạn.",
      en: "Pass a lesson (>=70%) or complete an SRS card review.",
      zh: "通过一节课程（>=70%）或完成到期记忆卡复习。",
    },
  },
  {
    id: "daily_writing_sprint",
    cadence: "daily",
    target: 1,
    rewards: [{ foodKind: "ink_biscuit", quantity: 2 }],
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
      { foodKind: "star_kibble", quantity: 4 },
      { foodKind: "prism_nectar", quantity: 4 },
    ],
    title: {
      vi: "Đạt 5 bài học trong tuần",
      en: "Pass 5 lessons this week",
      zh: "本周通过5节课程",
    },
    description: {
      vi: "Hoàn thành 5 lượt bài học đạt >=70% trong tuần ISO hiện tại.",
      en: "Pass 5 lesson attempts (>=70%) during the current ISO week.",
      zh: "在本自然周内完成5次及格（>=70%）课程学习。",
    },
  },
  {
    id: "weekly_three_day_streak",
    cadence: "weekly",
    target: 3,
    rewards: [{ foodKind: "prism_nectar", quantity: 3 }],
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
    rewards: [
      { foodKind: "ink_biscuit", quantity: 2 },
      { foodKind: "prism_nectar", quantity: 2 },
    ],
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
  species: PetSpecies;
  petName: string;
  hunger: number;
  moodScore: number;
  mood: PetMood;
  bondXp: number;
  stage: PetStage;
  nextStageXp: number | null;
  vitalsAt: string;
  createdAt: string;
}

export interface PetSnapshot {
  adopted: boolean;
  pet: PetProfile | null;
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

export function computeDecayedVitals(input: {
  hunger: number;
  moodScore: number;
  lastUpdatedAt: Date | string;
  now: Date | string;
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
  const hunger = Math.max(0, Math.min(100, Math.round(input.hunger - elapsedHours * 2.2)));
  const moodScore = Math.max(
    0,
    Math.min(100, Math.round(input.moodScore - elapsedHours * 1.6)),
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
  const bondXp = Math.max(0, Math.round(vitals.bondXp) + spec.bondXpDelta);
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
