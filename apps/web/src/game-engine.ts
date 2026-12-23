import type { Locale } from "../../../packages/contracts/index.js";

export type GameMode =
  | "match-blitz"
  | "reflex-sprint"
  | "memory-flip"
  | "typing-recall";

export type GameDifficulty = "chill" | "standard" | "master";
export type GameGrade = "S" | "A" | "B" | "C";

export type ArenaLanguage = "en" | "zh" | "vi";

export interface ArenaWord {
  term: string;
  meaning: string;
  pinyin?: string;
  language: ArenaLanguage;
}

export interface WordMasteryRecord {
  attempts: number;
  correct: number;
  streak: number;
  ease: number;
  lastSeenAt: number;
  lastMissedAt: number | null;
}

export interface ArenaProgress {
  bestScores: Record<string, number>;
  mastery: Record<string, WordMasteryRecord>;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

type StarterEntry = {
  term: string;
  pinyin?: string;
  language: ArenaLanguage;
  meanings: Record<Locale, string>;
};

export const STARTER_ARENA_WORDS: ReadonlyArray<StarterEntry> = [
  { term: "你好", pinyin: "nǐ hǎo", language: "zh", meanings: { vi: "xin chào", en: "hello", zh: "问候语：你好" } },
  { term: "谢谢", pinyin: "xiè xie", language: "zh", meanings: { vi: "cảm ơn", en: "thank you", zh: "表示感谢" } },
  { term: "学习", pinyin: "xué xí", language: "zh", meanings: { vi: "học tập", en: "to study", zh: "获取知识或技能" } },
  { term: "朋友", pinyin: "péng you", language: "zh", meanings: { vi: "bạn bè", en: "friend", zh: "交情好的人" } },
  { term: "老师", pinyin: "lǎo shī", language: "zh", meanings: { vi: "giáo viên", en: "teacher", zh: "传授知识的人" } },
  { term: "今天", pinyin: "jīn tiān", language: "zh", meanings: { vi: "hôm nay", en: "today", zh: "说话的这一天" } },
  { term: "坚持", pinyin: "jiān chí", language: "zh", meanings: { vi: "kiên trì", en: "persist", zh: "坚决保持下去" } },
  { term: "进步", pinyin: "jìn bù", language: "zh", meanings: { vi: "tiến bộ", en: "progress", zh: "向前发展提高" } },
  { term: "fluent", language: "en", meanings: { vi: "lưu loát", en: "smooth and effortless", zh: "流利的" } },
  { term: "practice", language: "en", meanings: { vi: "luyện tập", en: "repeated exercise", zh: "练习" } },
  { term: "clarity", language: "en", meanings: { vi: "sự rõ ràng", en: "clearness of expression", zh: "清晰度" } },
  { term: "routine", language: "en", meanings: { vi: "thói quen hằng ngày", en: "regular daily sequence", zh: "日常习惯" } },
  { term: "dialogue", language: "en", meanings: { vi: "hội thoại", en: "conversation between people", zh: "对话" } },
  { term: "memory", language: "en", meanings: { vi: "trí nhớ", en: "ability to recall", zh: "记忆力" } },
  { term: "focus", language: "en", meanings: { vi: "tập trung", en: "centered attention", zh: "专注" } },
  { term: "insight", language: "en", meanings: { vi: "hiểu biết sâu sắc", en: "deep understanding", zh: "洞察力" } },
  { term: "xin chào", language: "vi", meanings: { vi: "lời chào lịch sự", en: "hello", zh: "你好" } },
  { term: "cảm ơn", language: "vi", meanings: { vi: "lòng biết ơn", en: "thank you", zh: "谢谢" } },
  { term: "học tập", language: "vi", meanings: { vi: "rèn luyện kiến thức", en: "to study", zh: "学习" } },
  { term: "bạn bè", language: "vi", meanings: { vi: "người bạn thân thiết", en: "friends", zh: "朋友" } },
  { term: "giáo viên", language: "vi", meanings: { vi: "người giảng dạy", en: "teacher", zh: "老师" } },
  { term: "hôm nay", language: "vi", meanings: { vi: "ngày hiện tại", en: "today", zh: "今天" } },
  { term: "kiên trì", language: "vi", meanings: { vi: "bền bỉ không bỏ cuộc", en: "persevere", zh: "坚持" } },
  { term: "tiến bộ", language: "vi", meanings: { vi: "phát triển tốt hơn", en: "progress", zh: "进步" } },
];

export function starterArenaWords(language: ArenaLanguage, locale: Locale): ArenaWord[] {
  return STARTER_ARENA_WORDS.filter((w) => w.language === language).map((w) => ({
    term: w.term,
    pinyin: w.pinyin,
    language: w.language,
    meaning: w.meanings[locale] || w.meanings.en,
  }));
}

export function mergeArenaWords(
  lessonWords: Array<{ term: string; meaning: string; pinyin?: string }>,
  language: ArenaLanguage,
  locale: Locale,
  minCount = 6,
): ArenaWord[] {
  const seen = new Set<string>();
  const merged: ArenaWord[] = [];
  for (const w of lessonWords) {
    const key = w.term.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push({
      term: key,
      meaning: w.meaning,
      pinyin: w.pinyin,
      language,
    });
  }
  for (const starter of starterArenaWords(language, locale)) {
    if (merged.length >= minCount) break;
    if (!seen.has(starter.term)) {
      seen.add(starter.term);
      merged.push(starter);
    }
  }
  return merged;
}

export function wordPriorityWeight(
  record: WordMasteryRecord | undefined,
  nowMs = Date.now(),
): number {
  if (!record || record.attempts === 0) return 3.2;
  const accuracy = record.correct / record.attempts;
  const recentlyMissed =
    record.lastMissedAt !== null && nowMs - record.lastMissedAt < 86_400_000
      ? 2.2
      : 0;
  const streakPenalty = Math.max(0, 3 - record.streak) * 0.7;
  const lowEase = Math.max(0, 2.5 - record.ease) * 1.4;
  return Number((1 + (1 - accuracy) * 3 + recentlyMissed + streakPenalty + lowEase).toFixed(3));
}

export function dailyChallengeDateSeed(date = new Date()): number {
  const iso = date.toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < iso.length; i += 1) {
    h ^= iso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function selectArenaDeck(
  words: ArenaWord[],
  mastery: Record<string, WordMasteryRecord>,
  count: number,
  focusMissedTerms: string[] = [],
  nowMs = Date.now(),
  dailySeed?: number,
): ArenaWord[] {
  const focusSet = new Set(focusMissedTerms);
  const ranked = [...words].sort((a, b) => {
    const focusA = focusSet.has(a.term) ? 100 : 0;
    const focusB = focusSet.has(b.term) ? 100 : 0;
    if (dailySeed !== undefined && focusA === focusB) {
      const ha = ((dailySeed ^ a.term.charCodeAt(0) * 2654435761) >>> 0) % 997;
      const hb = ((dailySeed ^ b.term.charCodeAt(0) * 2654435761) >>> 0) % 997;
      if (hb !== ha) return hb - ha;
    }
    const weightA = focusA + wordPriorityWeight(mastery[a.term], nowMs);
    const weightB = focusB + wordPriorityWeight(mastery[b.term], nowMs);
    if (weightB !== weightA) return weightB - weightA;
    return a.term.localeCompare(b.term);
  });
  return ranked.slice(0, Math.min(count, ranked.length));
}

export function updateWordMastery(
  current: Record<string, WordMasteryRecord>,
  term: string,
  correct: boolean,
  nowMs = Date.now(),
): Record<string, WordMasteryRecord> {
  const prev = current[term] ?? {
    attempts: 0,
    correct: 0,
    streak: 0,
    ease: 2.2,
    lastSeenAt: 0,
    lastMissedAt: null,
  };
  const next: WordMasteryRecord = {
    attempts: prev.attempts + 1,
    correct: prev.correct + (correct ? 1 : 0),
    streak: correct ? prev.streak + 1 : 0,
    ease: Number(
      Math.min(3.0, Math.max(1.3, prev.ease + (correct ? 0.12 : -0.25))).toFixed(2),
    ),
    lastSeenAt: nowMs,
    lastMissedAt: correct ? prev.lastMissedAt : nowMs,
  };
  return { ...current, [term]: next };
}

export function difficultyConfig(difficulty: GameDifficulty): {
  timeLimitSec: number;
  targetMs: number;
  showPinyinHint: boolean;
  basePoints: number;
} {
  switch (difficulty) {
    case "chill":
      return { timeLimitSec: 0, targetMs: 6500, showPinyinHint: true, basePoints: 80 };
    case "master":
      return { timeLimitSec: 45, targetMs: 2600, showPinyinHint: false, basePoints: 140 };
    default:
      return { timeLimitSec: 75, targetMs: 4200, showPinyinHint: true, basePoints: 100 };
  }
}

export function comboMultiplier(combo: number): number {
  if (combo >= 6) return 4;
  if (combo >= 4) return 3;
  if (combo >= 2) return 2;
  return 1;
}

export function scoreArenaAction({
  correct,
  combo,
  responseMs,
  difficulty,
}: {
  correct: boolean;
  combo: number;
  responseMs: number;
  difficulty: GameDifficulty;
}): { delta: number; nextCombo: number; multiplier: number } {
  if (!correct) {
    return { delta: 0, nextCombo: 0, multiplier: 1 };
  }
  const nextCombo = combo + 1;
  const multiplier = comboMultiplier(nextCombo);
  const cfg = difficultyConfig(difficulty);
  const clampedMs = Math.max(300, responseMs);
  const speedBonus =
    clampedMs <= cfg.targetMs
      ? Math.round(((cfg.targetMs - clampedMs) / cfg.targetMs) * 40)
      : 0;
  return {
    delta: (cfg.basePoints + speedBonus) * multiplier,
    nextCombo,
    multiplier,
  };
}

export function computeArenaGrade(
  correctCount: number,
  totalCount: number,
  maxCombo: number,
  avgResponseMs: number,
): GameGrade {
  if (totalCount <= 0) return "C";
  const accuracy = correctCount / totalCount;
  if (accuracy >= 0.92 && maxCombo >= Math.min(4, totalCount) && avgResponseMs <= 4500) {
    return "S";
  }
  if (accuracy >= 0.8) return "A";
  if (accuracy >= 0.6) return "B";
  return "C";
}

export function normalizeArenaInput(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?。！？]+$/u, "")
    .toLowerCase();
}

export function buildDistractorOptions(
  target: ArenaWord,
  pool: ArenaWord[],
  count = 4,
): ArenaWord[] {
  const candidates = pool.filter((item) => item.term !== target.term);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j]!, candidates[i]!];
  }
  const distractors = candidates.slice(0, Math.max(0, count - 1));
  const combined = [target, ...distractors];
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j]!, combined[i]!];
  }
  return combined;
}

const arenaStorageKey = (userId: string) => `polyglot.arena.v1.${userId}`;

export function readArenaProgress(
  userId: string,
  storage?: StorageLike,
): ArenaProgress {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  if (!store) return { bestScores: {}, mastery: {} };
  try {
    const raw = store.getItem(arenaStorageKey(userId));
    if (!raw) return { bestScores: {}, mastery: {} };
    const parsed = JSON.parse(raw) as Partial<ArenaProgress>;
    return {
      bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
      mastery: parsed.mastery && typeof parsed.mastery === "object" ? parsed.mastery : {},
    };
  } catch {
    return { bestScores: {}, mastery: {} };
  }
}

export function writeArenaProgress(
  userId: string,
  progress: ArenaProgress,
  storage?: StorageLike,
): boolean {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  if (!store) return false;
  try {
    store.setItem(arenaStorageKey(userId), JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
