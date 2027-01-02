import type { Locale } from "./index.js";
import { CURATED_HAN_VIET_FAMILIES } from "./morpheme-graph.js";
import { foldTraditionalChinese, normalizeSearchText } from "./multilingual-search.js";

export interface GlobalCommandItem {
  kind: "command";
  id: string;
  route: string;
  label: string;
  subtitle: string;
  keywords: string[];
}

export interface HanziQuickHit {
  kind: "hanzi";
  char: string;
  traditional?: string;
  pinyin: string;
  sinoVietnamese: string;
  meaning: string;
  radical?: string;
  compounds: string[];
}

export interface EnglishMorphPart {
  kind: "prefix" | "root" | "suffix";
  affix: string;
  meaning: Record<Locale, string>;
}

export interface EnglishMorphNote {
  kind: "morphology";
  term: string;
  parts: EnglishMorphPart[];
  summary: Record<Locale, string>;
}

export type GlobalLookupHit = GlobalCommandItem | HanziQuickHit | EnglishMorphNote;

const PREFIXES: ReadonlyArray<{ affix: string; meaning: Record<Locale, string> }> = [
  { affix: "trans-", meaning: { vi: "vượt qua / chuyển đổi", en: "across / beyond", zh: "跨越 / 转换" } },
  { affix: "inter-", meaning: { vi: "giữa / tương tác", en: "between / among", zh: "在…之间 / 相互" } },
  { affix: "under-", meaning: { vi: "dưới / chưa đủ", en: "beneath / insufficient", zh: "在下面 / 不足" } },
  { affix: "over-", meaning: { vi: "quá mức / vượt trên", en: "excessive / above", zh: "过度 / 在上" } },
  { affix: "anti-", meaning: { vi: "chống lại / ngược", en: "against / opposite", zh: "反对 / 抗" } },
  { affix: "auto-", meaning: { vi: "tự động / tự thân", en: "self / automatic", zh: "自动 / 自我" } },
  { affix: "mis-", meaning: { vi: "sai / nhầm lẫn", en: "wrongly / badly", zh: "错误 / 不当" } },
  { affix: "dis-", meaning: { vi: "phủ định / tách rời", en: "not / reverse", zh: "否定 / 分离" } },
  { affix: "pre-", meaning: { vi: "trước / tiền", en: "before", zh: "在…之前 / 预" } },
  { affix: "non-", meaning: { vi: "không / phi", en: "not / without", zh: "非 / 无" } },
  { affix: "sub-", meaning: { vi: "bên dưới / phụ", en: "under / secondary", zh: "在下面 / 次级" } },
  { affix: "un-", meaning: { vi: "không / đảo ngược", en: "not / undo", zh: "不 / 相反" } },
  { affix: "re-", meaning: { vi: "lại / tái lập", en: "again / back", zh: "再 / 重新" } },
  { affix: "co-", meaning: { vi: "cùng nhau / đồng", en: "together / joint", zh: "共同 / 协作" } },
  { affix: "de-", meaning: { vi: "giảm / loại bỏ", en: "down / remove", zh: "去除 / 向下" } },
  { affix: "im-", meaning: { vi: "không / vào trong", en: "not / into", zh: "不 / 进入" } },
  { affix: "in-", meaning: { vi: "không / bên trong", en: "not / inside", zh: "不 / 在内" } },
  { affix: "ir-", meaning: { vi: "không / trái quy tắc", en: "not", zh: "不 / 非" } },
];

const SUFFIXES: ReadonlyArray<{ affix: string; meaning: Record<Locale, string> }> = [
  { affix: "-ology", meaning: { vi: "ngành học / học thuyết", en: "study or science of", zh: "…学 / 学科" } },
  { affix: "-tion", meaning: { vi: "danh từ hành động/trạng thái", en: "noun: action or condition", zh: "名词后缀：行为/结果" } },
  { affix: "-sion", meaning: { vi: "danh từ hành động/trạng thái", en: "noun: state or act", zh: "名词后缀：动作/状态" } },
  { affix: "-ment", meaning: { vi: "kết quả / phương tiện", en: "noun: result or means", zh: "名词后缀：结果/行为" } },
  { affix: "-ness", meaning: { vi: "tính chất / trạng thái", en: "noun: quality or state", zh: "名词后缀：性质/程度" } },
  { affix: "-able", meaning: { vi: "tính từ: có thể được", en: "adjective: capable of / worthy", zh: "形容词后缀：能够…的" } },
  { affix: "-ible", meaning: { vi: "tính từ: có thể / đáng", en: "adjective: able to be", zh: "形容词后缀：可…的" } },
  { affix: "-less", meaning: { vi: "tính từ: không có", en: "adjective: without", zh: "形容词后缀：无…的" } },
  { affix: "-ship", meaning: { vi: "cương vị / mối quan hệ", en: "noun: status or skill", zh: "名词后缀：身份/关系" } },
  { affix: "-hood", meaning: { vi: "trạng thái / cộng đồng", en: "noun: state or group", zh: "名词后缀：状态/时期" } },
  { affix: "-ize", meaning: { vi: "động từ: hóa / làm cho", en: "verb: cause to become", zh: "动词后缀：使…化" } },
  { affix: "-ise", meaning: { vi: "động từ: hóa / thực hiện", en: "verb: make or treat", zh: "动词后缀：使…化" } },
  { affix: "-ful", meaning: { vi: "tính từ: đầy / mang tính", en: "adjective: full of", zh: "形容词后缀：充满…的" } },
  { affix: "-ous", meaning: { vi: "tính từ: có tính chất", en: "adjective: characterized by", zh: "形容词后缀：具有…特征" } },
  { affix: "-ive", meaning: { vi: "tính từ: có xu hướng", en: "adjective: tending to", zh: "形容词后缀：有…倾向" } },
  { affix: "-ity", meaning: { vi: "danh từ trừu tượng", en: "noun: quality/state", zh: "抽象名词后缀" } },
  { affix: "-ify", meaning: { vi: "động từ: làm cho thành", en: "verb: make / cause", zh: "动词后缀：使成为" } },
  { affix: "-ing", meaning: { vi: "hiện tại phân từ / danh động từ", en: "participle / gerund", zh: "进行时/动名词" } },
  { affix: "-ly", meaning: { vi: "trạng từ chỉ cách thức", en: "adverb: in a manner", zh: "副词后缀：…地" } },
  { affix: "-er", meaning: { vi: "người / vật thực hiện / hơn", en: "agent / comparative", zh: "施事者 / 比较级" } },
  { affix: "-or", meaning: { vi: "người / thiết bị thực hiện", en: "agent / doer", zh: "做…的人或物" } },
];

/**
 * Extracts and sanitizes a short selected text span for inline lookup pills.
 */
export function extractLookupSelection(rawText: string): string | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  if (!trimmed || /[\r\n]/u.test(trimmed)) return null;
  const clean = trimmed.replace(/\s+/g, " ");
  if (!clean || clean.length > 60) return null;
  return clean;
}

/**
 * Builds valid trilingual navigation commands for the Ctrl+K palette.
 */
export function buildGlobalCommands(locale: Locale): GlobalCommandItem[] {
  if (locale === "zh") {
    return [
      { kind: "command", id: "cmd-home", route: "home", label: "总览首页", subtitle: "返回学习总览与今日计划", keywords: ["home", "overview", "首页"] },
      { kind: "command", id: "cmd-courses", route: "courses", label: "课程中心", subtitle: "浏览英文与中文课程目录", keywords: ["courses", "lessons", "课程"] },
      { kind: "command", id: "cmd-review", route: "review", label: "SRS 间隔复习", subtitle: "进入今日记忆卡片与 FSRS 复习队列", keywords: ["review", "srs", "flashcard", "复习"] },
      { kind: "command", id: "cmd-clinic", route: "clinic", label: "错题诊所", subtitle: "查看历史错题并启动 3 分钟急救包", keywords: ["clinic", "mistakes", "rescue", "错题"] },
      { kind: "command", id: "cmd-workshop", route: "workshop", label: "实验室 · 听写与音高跟读", subtitle: "语音跟读、交互式听写、汉字图谱与情景对话", keywords: ["workshop", "dictation", "shadowing", "听写", "跟读"] },
      { kind: "command", id: "cmd-community", route: "community", label: "双语共学房间", subtitle: "1 对 1 对话练习与提示卡", keywords: ["community", "chat", "cue", "社区"] },
      { kind: "command", id: "cmd-history", route: "history", label: "学习记录", subtitle: "查看作业与模拟考历次反馈", keywords: ["history", "records", "历史"] },
      { kind: "command", id: "cmd-settings", route: "settings", label: "个人设置与声线", subtitle: "界面语言、字形偏好、地区口音", keywords: ["settings", "preferences", "voice", "设置"] },
    ];
  }
  if (locale === "en") {
    return [
      { kind: "command", id: "cmd-home", route: "home", label: "Home Dashboard", subtitle: "Return to today's study overview", keywords: ["home", "dashboard", "today"] },
      { kind: "command", id: "cmd-courses", route: "courses", label: "Course Catalog", subtitle: "Browse English and Mandarin courses", keywords: ["courses", "lessons", "curriculum"] },
      { kind: "command", id: "cmd-review", route: "review", label: "SRS Review Queue", subtitle: "Study spaced repetition cards & retention stats", keywords: ["review", "srs", "flashcards", "fsrs"] },
      { kind: "command", id: "cmd-clinic", route: "clinic", label: "Mistake Clinic", subtitle: "Review errors & launch 3-Min Rescue Pack", keywords: ["clinic", "mistakes", "errors", "rescue"] },
      { kind: "command", id: "cmd-workshop", route: "workshop", label: "Workshop · Shadowing & Dictation", subtitle: "YIN pitch studio, MFA dictation, Hanzi graph & roleplay", keywords: ["workshop", "dictation", "shadowing", "studio", "hanzi"] },
      { kind: "command", id: "cmd-community", route: "community", label: "Community 1:1 Practice", subtitle: "Peer chat rooms with bilingual cue cards", keywords: ["community", "chat", "partner", "cue cards"] },
      { kind: "command", id: "cmd-history", route: "history", label: "Study History", subtitle: "Inspect past submissions and mock attempts", keywords: ["history", "records", "submissions"] },
      { kind: "command", id: "cmd-settings", route: "settings", label: "Settings & Voice Profiles", subtitle: "Locale, accent presets, script & theme controls", keywords: ["settings", "preferences", "voice", "theme"] },
    ];
  }
  return [
    { kind: "command", id: "cmd-home", route: "home", label: "Trang chủ", subtitle: "Quay lại kế hoạch học hôm nay", keywords: ["home", "trang chu", "hom nay"] },
    { kind: "command", id: "cmd-courses", route: "courses", label: "Khóa học", subtitle: "Danh mục khóa tiếng Anh & tiếng Trung", keywords: ["courses", "khoa hoc", "bai hoc"] },
    { kind: "command", id: "cmd-review", route: "review", label: "Ôn tập SRS", subtitle: "Thẻ ghi nhớ ngắt quãng & chỉ số duy trì FSRS", keywords: ["review", "srs", "on tap", "flashcard"] },
    { kind: "command", id: "cmd-clinic", route: "clinic", label: "Trạm khắc phục lỗi sai", subtitle: "Xem lại lỗi sai & mở Gói Giải Cứu 3 Phút", keywords: ["clinic", "tram loi", "giai cuu", "mistake"] },
    { kind: "command", id: "cmd-workshop", route: "workshop", label: "Luyện viết · Chép chính tả & Nói nhại", subtitle: "Luyện viết chữ Hán, Nói nhại YIN, Chép chính tả MFA, Đồ thị Hán-Việt, Nhập vai", keywords: ["workshop", "luyen viet", "luyện viết", "chinh ta", "dictation", "shadowing"] },
    { kind: "command", id: "cmd-community", route: "community", label: "Phòng luyện nói 1:1", subtitle: "Ghép đôi giao tiếp kèm thẻ gợi ý song ngữ", keywords: ["community", "cong dong", "1:1", "the goi y"] },
    { kind: "command", id: "cmd-history", route: "history", label: "Lịch sử học tập", subtitle: "Xem bài đã nộp & kết quả thi thử", keywords: ["history", "lich su"] },
    { kind: "command", id: "cmd-settings", route: "settings", label: "Cài đặt & Giọng vùng", subtitle: "Ngôn ngữ giao diện, chữ Hán, vùng giọng đọc", keywords: ["settings", "cai dat", "giong vung"] },
  ];
}

/**
 * Rule-based English affix/root breakdown for rapid morphology inspection.
 */
export function analyzeEnglishMorphology(rawWord: string): EnglishMorphNote | null {
  const clean = rawWord.trim();
  if (!/^[a-zA-Z]{4,36}$/.test(clean)) return null;
  const lower = clean.toLowerCase();

  let remaining = lower;
  const parts: EnglishMorphPart[] = [];

  for (const pre of PREFIXES) {
    const bare = pre.affix.slice(0, -1);
    if (remaining.startsWith(bare) && remaining.length - bare.length >= 3) {
      parts.push({ kind: "prefix", affix: pre.affix, meaning: pre.meaning });
      remaining = remaining.slice(bare.length);
      break;
    }
  }

  let matchedSuffix: EnglishMorphPart | null = null;
  for (const suf of SUFFIXES) {
    const bare = suf.affix.slice(1);
    if (remaining.endsWith(bare) && remaining.length - bare.length >= 2) {
      matchedSuffix = { kind: "suffix", affix: suf.affix, meaning: suf.meaning };
      remaining = remaining.slice(0, -bare.length);
      break;
    }
  }

  if (parts.length === 0 && !matchedSuffix) return null;

  if (remaining) {
    parts.push({
      kind: "root",
      affix: remaining,
      meaning: {
        vi: `gốc từ "${remaining}"`,
        en: `core stem "${remaining}"`,
        zh: `词根 "${remaining}"`,
      },
    });
  }
  if (matchedSuffix) parts.push(matchedSuffix);

  return {
    kind: "morphology",
    term: clean,
    parts,
    summary: {
      vi: parts.map((p) => `${p.affix} (${p.meaning.vi})`).join(" + "),
      en: parts.map((p) => `${p.affix} (${p.meaning.en})`).join(" + "),
      zh: parts.map((p) => `${p.affix} (${p.meaning.zh})`).join(" + "),
    },
  };
}

/**
 * Searches navigation commands, Hán-Việt lexicon seeds (Traditional/Simplified tolerant), and EN morphology.
 */
export function searchGlobalLookup(input: {
  query: string;
  locale: Locale;
  extraHanzi?: readonly HanziQuickHit[];
}): GlobalLookupHit[] {
  const raw = input.query.trim();
  const commands = buildGlobalCommands(input.locale);
  const poolMap = new Map<string, HanziQuickHit>();

  for (const [key, seed] of Object.entries(CURATED_HAN_VIET_FAMILIES)) {
    poolMap.set(key, {
      kind: "hanzi",
      char: seed.term,
      traditional: seed.traditional,
      pinyin: seed.pinyin,
      sinoVietnamese: seed.sinoVietnamese,
      meaning: seed.meaning[input.locale] || seed.meaning.vi || seed.meaning.en || "",
      radical: seed.radical,
      compounds: [...(seed.compounds ?? [])],
    });
  }
  for (const extra of input.extraHanzi ?? []) {
    poolMap.set(extra.char, extra);
  }

  if (!raw) {
    return [...commands, ...Array.from(poolMap.values()).slice(0, 6)];
  }

  const normalizedQuery = normalizeSearchText(raw);
  const foldedRaw = foldTraditionalChinese(raw);
  const results: GlobalLookupHit[] = [];

  for (const cmd of commands) {
    const haystack = normalizeSearchText(
      `${cmd.route} ${cmd.label} ${cmd.subtitle} ${cmd.keywords.join(" ")}`,
    );
    if (haystack.includes(normalizedQuery)) {
      results.push(cmd);
    }
  }

  const seenHanzi = new Set<string>();
  const addHanziHit = (hit: HanziQuickHit) => {
    if (seenHanzi.has(hit.char)) return;
    seenHanzi.add(hit.char);
    results.push(hit);
  };

  for (const ch of Array.from(foldedRaw)) {
    if (/\p{Script=Han}/u.test(ch)) {
      const exact = poolMap.get(ch);
      if (exact) addHanziHit(exact);
    }
  }

  const exactWord = poolMap.get(foldedRaw) ?? poolMap.get(raw);
  if (exactWord) addHanziHit(exactWord);

  for (const entry of poolMap.values()) {
    const hay = normalizeSearchText(
      `${entry.char} ${entry.traditional ?? ""} ${entry.pinyin} ${entry.sinoVietnamese} ${entry.meaning}`,
    );
    if (hay.includes(normalizedQuery) || entry.char.includes(foldedRaw)) {
      addHanziHit(entry);
    }
  }

  const morph = analyzeEnglishMorphology(raw);
  if (morph) results.push(morph);

  return results.slice(0, 20);
}
