import type { Locale } from "./index.js";

export type VoiceProfileId = "en-US" | "en-GB" | "en-AU" | "zh-CN" | "zh-TW" | "vi-VN";

export interface VoiceProfileMeta {
  id: VoiceProfileId;
  baseLanguage: "en" | "zh" | "vi";
  label: Record<Locale, string>;
  keywords: readonly string[];
}

export interface SpeechVoiceLike {
  name: string;
  lang: string;
}

export interface SavedVoiceProfiles {
  en: "en-US" | "en-GB" | "en-AU";
  zh: "zh-CN" | "zh-TW";
}

export const DEFAULT_VOICE_PROFILES: SavedVoiceProfiles = {
  en: "en-US",
  zh: "zh-CN",
};

export const VOICE_PROFILES: readonly VoiceProfileMeta[] = [
  {
    id: "en-US",
    baseLanguage: "en",
    label: { vi: "Anh – Mỹ (US)", en: "American English (US)", zh: "美式英语 (US)" },
    keywords: ["united states", "us", "american", "david", "aria", "jenny", "samantha"],
  },
  {
    id: "en-GB",
    baseLanguage: "en",
    label: { vi: "Anh – Anh (UK)", en: "British English (UK)", zh: "英式英语 (UK)" },
    keywords: ["united kingdom", "uk", "british", "england", "daniel", "libby", "ryan"],
  },
  {
    id: "en-AU",
    baseLanguage: "en",
    label: { vi: "Anh – Úc (AU)", en: "Australian English (AU)", zh: "澳式英语 (AU)" },
    keywords: ["australia", "australian", "natasha", "karen", "william"],
  },
  {
    id: "zh-CN",
    baseLanguage: "zh",
    label: { vi: "Trung – Phổ thông Bắc Kinh (CN)", en: "Mainland Putonghua (CN)", zh: "中国大陆普通话 (CN)" },
    keywords: ["mainland", "china", "putonghua", "xiaoxiao", "yunxi", "ting-ting"],
  },
  {
    id: "zh-TW",
    baseLanguage: "zh",
    label: { vi: "Trung – Đài Loan (TW)", en: "Taiwanese Mandarin (TW)", zh: "台湾国语 (TW)" },
    keywords: ["taiwan", "taiwanese", "臺灣", "台灣", "hsiaochen", "yunjhe", "meijia"],
  },
  {
    id: "vi-VN",
    baseLanguage: "vi",
    label: { vi: "Tiếng Việt (VN)", en: "Vietnamese (VN)", zh: "越南语 (VN)" },
    keywords: ["vietnam", "vietnamese", "hoaimy", "namminh", "linh"],
  },
];

const VOICE_STORAGE_KEY = "polyglot.voice-profiles.v1";

export function readSavedVoiceProfiles(): SavedVoiceProfiles {
  if (typeof localStorage === "undefined") return { ...DEFAULT_VOICE_PROFILES };
  try {
    const raw = localStorage.getItem(VOICE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_PROFILES };
    const parsed = JSON.parse(raw) as Partial<SavedVoiceProfiles>;
    return {
      en: parsed.en === "en-GB" || parsed.en === "en-AU" || parsed.en === "en-US" ? parsed.en : "en-US",
      zh: parsed.zh === "zh-TW" || parsed.zh === "zh-CN" ? parsed.zh : "zh-CN",
    };
  } catch {
    return { ...DEFAULT_VOICE_PROFILES };
  }
}

export function saveVoiceProfiles(next: SavedVoiceProfiles): SavedVoiceProfiles {
  const safe: SavedVoiceProfiles = {
    en: next.en === "en-GB" || next.en === "en-AU" ? next.en : "en-US",
    zh: next.zh === "zh-TW" ? "zh-TW" : "zh-CN",
  };
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(safe));
    } catch {
      // ignore storage errors
    }
  }
  return safe;
}

export function resolvePreferredSpeechLocale(
  languageOrLocale: string | undefined,
  saved: SavedVoiceProfiles = readSavedVoiceProfiles(),
): VoiceProfileId {
  const raw = (languageOrLocale ?? "").toLowerCase();
  if (raw.startsWith("zh")) return saved.zh;
  if (raw.startsWith("vi")) return "vi-VN";
  return saved.en;
}

export function matchBestSpeechVoice<T extends SpeechVoiceLike>(
  voices: readonly T[],
  profileId: VoiceProfileId,
): T | null {
  if (!voices.length) return null;
  const meta = VOICE_PROFILES.find((p) => p.id === profileId);
  const basePrefix = profileId.slice(0, 2).toLowerCase();
  const targetNorm = profileId.replace("_", "-").toLowerCase();

  let best: T | null = null;
  let bestScore = -1;

  for (const v of voices) {
    const langNorm = (v.lang || "").replace("_", "-").toLowerCase();
    const nameNorm = (v.name || "").toLowerCase();
    let score = 0;

    if (langNorm === targetNorm) score += 100;
    else if (langNorm.startsWith(basePrefix)) score += 30;

    if (meta && meta.keywords.some((kw) => nameNorm.includes(kw))) {
      score += 40;
    }

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return bestScore > 0 ? best : null;
}
