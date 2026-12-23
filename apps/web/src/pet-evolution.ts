import type { Locale } from "../../../packages/contracts/index.js";
import type { PetSpecies, PetStage } from "../../../packages/contracts/pet.js";

export interface EvolutionTierSpec {
  tierIndex: number;
  tierNumber: number;
  baseStage: PetStage;
  minXp: number;
  nextTierXp: number | null;
  labels: Record<Locale, string>;
  badgeCode: string;
}

export const PET_EVOLUTION_TIERS: readonly EvolutionTierSpec[] = [
  {
    tierIndex: 0,
    tierNumber: 1,
    baseStage: "egg",
    minXp: 0,
    nextTierXp: 50,
    badgeCode: "I · Egg",
    labels: {
      vi: "Cấp 1 · Trứng Ngủ Say",
      en: "Tier 1 · Dormant Star Egg",
      zh: "一阶 · 沉睡星卵",
    },
  },
  {
    tierIndex: 1,
    tierNumber: 2,
    baseStage: "egg",
    minXp: 50,
    nextTierXp: 100,
    badgeCode: "II · Fracture",
    labels: {
      vi: "Cấp 2 · Trứng Nứt Ánh Sao",
      en: "Tier 2 · Awakening Egg",
      zh: "二阶 · 星纹初裂",
    },
  },
  {
    tierIndex: 2,
    tierNumber: 3,
    baseStage: "hatchling",
    minXp: 100,
    nextTierXp: 250,
    badgeCode: "III · Sprout",
    labels: {
      vi: "Cấp 3 · Bé Con Mới Nở",
      en: "Tier 3 · Baby Hatchling",
      zh: "三阶 · 破壳幼崽",
    },
  },
  {
    tierIndex: 3,
    tierNumber: 4,
    baseStage: "hatchling",
    minXp: 250,
    nextTierXp: 450,
    badgeCode: "IV · Fledgling",
    labels: {
      vi: "Cấp 4 · Bé Con Tinh Nghịch",
      en: "Tier 4 · Curious Fledgling",
      zh: "四阶 · 灵动稚羽",
    },
  },
  {
    tierIndex: 4,
    tierNumber: 5,
    baseStage: "scholar",
    minXp: 450,
    nextTierXp: 800,
    badgeCode: "V · Scholar",
    labels: {
      vi: "Cấp 5 · Học Giả Tập Sự",
      en: "Tier 5 · Scholar Apprentice",
      zh: "五阶 · 初阶学者",
    },
  },
  {
    tierIndex: 5,
    tierNumber: 6,
    baseStage: "scholar",
    minXp: 800,
    nextTierXp: 1200,
    badgeCode: "VI · Luminary",
    labels: {
      vi: "Cấp 6 · Học Giả Thông Thái",
      en: "Tier 6 · Arcane Luminary",
      zh: "六阶 · 博闻贤者",
    },
  },
  {
    tierIndex: 6,
    tierNumber: 7,
    baseStage: "guardian",
    minXp: 1200,
    nextTierXp: 2400,
    badgeCode: "VII · Guardian",
    labels: {
      vi: "Cấp 7 · Hộ Vệ Thức Tỉnh",
      en: "Tier 7 · Awakened Guardian",
      zh: "七阶 · 觉醒守护灵",
    },
  },
  {
    tierIndex: 7,
    tierNumber: 8,
    baseStage: "guardian",
    minXp: 2400,
    nextTierXp: 4500,
    badgeCode: "VIII · Sovereign",
    labels: {
      vi: "Cấp 8 · Tinh Quân Hộ Vệ",
      en: "Tier 8 · Astral Sovereign",
      zh: "八阶 · 星穹灵君",
    },
  },
  {
    tierIndex: 8,
    tierNumber: 9,
    baseStage: "guardian",
    minXp: 4500,
    nextTierXp: null,
    badgeCode: "IX · Mythic",
    labels: {
      vi: "Cấp 9 · Linh Thú Chí Tôn",
      en: "Tier 9 · Mythic Avatar",
      zh: "九阶 · 至尊圣灵",
    },
  },
] as const;

export function defaultTierForStage(stage: PetStage): number {
  if (stage === "egg") return 0;
  if (stage === "hatchling") return 2;
  if (stage === "scholar") return 4;
  return 6;
}

export function computeEvolutionTier(
  bondXp: number,
  stage: PetStage,
): EvolutionTierSpec {
  const safeXp = Math.max(0, Number.isFinite(bondXp) ? bondXp : 0);
  let matched = PET_EVOLUTION_TIERS[defaultTierForStage(stage)]!;
  for (const tier of PET_EVOLUTION_TIERS) {
    if (safeXp >= tier.minXp) {
      matched = tier;
    }
  }
  return matched;
}

export function speciesLoreSubtitle(species: PetSpecies, tierIndex: number, locale: Locale): string {
  const tier = PET_EVOLUTION_TIERS[Math.max(0, Math.min(8, tierIndex))]!;
  if (species === "astra_fox") {
    return locale === "vi"
      ? `${tier.labels.vi} · Cáo Mây Tinh Tú`
      : locale === "zh"
        ? `${tier.labels.zh} · 星云灵狐`
        : `${tier.labels.en} · Cloud Fox`;
  }
  if (species === "ink_dragon") {
    return locale === "vi"
      ? `${tier.labels.vi} · Rồng Mặc Ngọc`
      : locale === "zh"
        ? `${tier.labels.zh} · 墨玉游龙`
        : `${tier.labels.en} · Jade Ink Dragon`;
  }
  if (species === "dark_emperor_dragon") {
    return locale === "vi"
      ? `${tier.labels.vi} · Hắc Đế Long`
      : locale === "zh"
        ? `${tier.labels.zh} · 暗黑帝龙`
        : `${tier.labels.en} · Dark Emperor Dragon`;
  }
  return locale === "vi"
    ? `${tier.labels.vi} · Cú Thiên Văn`
    : locale === "zh"
      ? `${tier.labels.zh} · 星穹夜枭`
      : `${tier.labels.en} · Starlight Owl`;
}
