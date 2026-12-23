import type { RootBridgeRecommendation } from "./mastery-graph.js";

export type SessionSlotKind = "consolidation" | "frontier" | "rescue";
export type AdaptiveSignalChannel =
  | "quiz"
  | "srs"
  | "dictation"
  | "shadowing"
  | "handwriting";

export interface AdaptiveSessionItem {
  slotKind: SessionSlotKind;
  id: string;
  title: string;
  subtitle?: string;
  lessonId?: string;
  courseId?: string;
  conceptId?: string;
  channel?: AdaptiveSignalChannel;
  prompt?: string;
  expectedAnswer?: string;
  estimatedSeconds: number;
}

export interface AdaptiveSessionInput {
  consolidationCandidates: readonly AdaptiveSessionItem[];
  frontierCandidates: readonly AdaptiveSessionItem[];
  rescueCandidates: readonly AdaptiveSessionItem[];
  totalSlots?: number;
}

export interface AdaptiveSessionPlan {
  totalSlots: number;
  requestedSlots: number;
  counts: Record<SessionSlotKind, number>;
  estimatedMinutes: number;
  slots: AdaptiveSessionItem[];
}

export interface ComprehensionCoverageSummary {
  language: "en" | "zh" | "vi";
  masteredCoreCount: number;
  coreSetSize: number;
  estimatedCoreCoveragePct: number;
  certifiedProficiency: false;
  basis: "local-core-frequency-estimate-v1";
}

export interface AdaptiveDailySessionPayload {
  language: "en" | "zh" | "vi";
  session: AdaptiveSessionPlan;
  coverage: ComprehensionCoverageSummary;
  activeBridges: RootBridgeRecommendation[];
  recoveryMode: boolean;
  deferredCount: number;
  completedToday: boolean;
}

// 300 high-frequency survival / A0-A2 English core vocabulary items
export const EN_CORE_300: readonly string[] = [
  "i", "you", "he", "she", "it", "we", "they", "me", "him", "her",
  "us", "them", "my", "your", "his", "our", "their", "this", "that", "these",
  "those", "who", "what", "where", "when", "why", "how", "which", "all", "some",
  "any", "no", "not", "yes", "hello", "hi", "bye", "goodbye", "please", "thank",
  "thanks", "sorry", "excuse", "welcome", "fine", "good", "bad", "great", "okay", "ok",
  "be", "am", "is", "are", "was", "were", "have", "has", "had", "do",
  "does", "did", "can", "could", "will", "would", "should", "must", "may", "need",
  "want", "like", "love", "know", "think", "see", "look", "watch", "hear", "listen",
  "say", "tell", "ask", "answer", "speak", "talk", "read", "write", "learn", "study",
  "work", "play", "live", "stay", "go", "come", "walk", "run", "stop", "start",
  "open", "close", "give", "take", "get", "make", "put", "keep", "bring", "buy",
  "pay", "sell", "cost", "eat", "drink", "cook", "sleep", "wake", "sit", "stand",
  "wait", "help", "try", "use", "find", "show", "call", "meet", "feel", "seem",
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "twenty", "thirty", "fifty", "hundred", "first", "next", "last",
  "time", "hour", "minute", "day", "today", "tomorrow", "yesterday", "morning", "afternoon", "evening",
  "night", "week", "month", "year", "now", "soon", "later", "always", "often", "sometimes",
  "never", "here", "there", "near", "far", "left", "right", "front", "back", "up",
  "down", "in", "on", "at", "to", "from", "with", "for", "of", "about",
  "name", "person", "people", "man", "woman", "child", "friend", "family", "mother", "father",
  "sister", "brother", "teacher", "student", "doctor", "nurse", "driver", "job", "office", "company",
  "school", "class", "room", "house", "home", "door", "window", "table", "chair", "bed",
  "book", "pen", "paper", "phone", "computer", "bag", "key", "money", "cash", "card",
  "price", "bill", "water", "tea", "coffee", "milk", "juice", "rice", "bread", "noodles",
  "egg", "meat", "fish", "fruit", "sugar", "ice", "hot", "cold", "warm", "cool",
  "food", "breakfast", "lunch", "dinner", "restaurant", "cafe", "shop", "market", "store", "hospital",
  "pharmacy", "bank", "hotel", "station", "airport", "bus", "train", "taxi", "car", "street",
  "road", "city", "country", "map", "ticket", "passport", "red", "blue", "green", "white",
  "black", "big", "small", "long", "short", "new", "old", "young", "easy", "hard",
  "fast", "slow", "high", "low", "clean", "happy", "tired", "sick", "pain", "cat",
];

// 300 high-frequency HSK 0-3 Mandarin core characters & survival words
export const ZH_CORE_300: readonly string[] = [
  "我", "你", "他", "她", "它", "我们", "你们", "他们", "这", "那",
  "哪", "哪里", "在哪儿", "谁", "什么", "怎么", "多少", "几", "为什么", "的",
  "了", "着", "过", "吗", "呢", "吧", "啊", "和", "跟", "但是",
  "因为", "所以", "如果", "虽然", "就", "才", "都", "也", "还", "很",
  "太", "最", "更", "非常", "真", "不", "没", "没有", "别", "要",
  "想", "会", "能", "可以", "应该", "必须", "愿意", "需要", "喜欢", "爱",
  "是", "有", "在", "做", "去", "来", "回", "到", "走", "跑",
  "坐", "站", "住", "工作", "学习", "学", "教", "看", "听", "说",
  "读", "写", "问", "回答", "叫", "告诉", "认识", "知道", "觉得", "希望",
  "买", "卖", "付", "找", "给", "拿", "送", "用", "帮", "帮忙",
  "开", "关", "进", "出", "起", "起床", "吃", "喝", "睡", "睡觉",
  "休息", "等", "玩", "笑", "哭", "生病", "疼", "药", "医院", "医生",
  "你好", "请问", "谢谢", "不客气", "对不起", "没关系", "再见", "欢迎", "早", "晚安",
  "零", "一", "二", "两", "三", "四", "五", "六", "七", "八",
  "九", "十", "百", "千", "第", "块", "元", "毛", "角", "多少钱",
  "年", "月", "日", "号", "星期", "今天", "明天", "昨天", "现在", "刚才",
  "以后", "时候", "点", "分", "小时", "分钟", "早上", "上午", "中午", "下午",
  "晚上", "天天", "经常", "有时", "已经", "正在", "马上", "先", "再", "最后",
  "人", "口", "手", "足", "心", "目", "耳", "头", "脸", "身体",
  "爸爸", "妈妈", "哥哥", "姐姐", "弟弟", "妹妹", "朋友", "同学", "老师", "学生",
  "名字", "国家", "中国", "越南", "汉语", "中文", "英语", "语言", "字", "词",
  "句子", "书", "本", "笔", "纸", "手机", "电脑", "包", "票", "钱",
  "门", "窗", "桌子", "椅子", "床", "家", "房间", "学校", "教室", "图书馆",
  "商店", "饭店", "公司", "车站", "火车", "公交", "出租车", "飞机", "路", "地图",
  "左边", "右边", "前面", "后面", "上", "下", "里", "外", "旁边", "对面",
  "水", "茶", "咖啡", "牛奶", "米", "饭", "面条", "菜", "水果", "鸡蛋",
  "热", "冷", "杯", "碗", "食品", "天", "风", "雨", "下雨", "晴",
  "山", "火", "木", "土", "金", "贝", "页", "言", "食", "刀",
  "力", "王", "大", "小", "多", "少", "长", "短", "高", "矮",
  "好", "坏", "新", "旧", "快", "慢", "远", "近", "红", "绿",
];

export const VI_CORE_100: readonly string[] = [
  "xin chào", "chào", "tạm biệt", "cảm ơn", "xin lỗi", "không sao", "vâng", "dạ", "không", "có",
  "tôi", "bạn", "anh", "chị", "em", "chúng tôi", "họ", "ai", "gì", "đâu",
  "khi nào", "tại sao", "thế nào", "bao nhiêu", "nào", "này", "đó", "kia", "đây", "ở đây",
  "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười",
  "hôm nay", "ngày mai", "hôm qua", "bây giờ", "sáng", "trưa", "chiều", "tối", "tuần", "tháng",
  "ăn", "uống", "đi", "đến", "về", "làm", "học", "đọc", "viết", "nói",
  "nghe", "xem", "hiểu", "biết", "muốn", "cần", "thích", "yêu", "giúp", "mua",
  "nước", "trà", "cà phê", "cơm", "phở", "bánh mì", "nhà", "trường", "phòng", "đường",
  "trái", "phải", "thẳng", "gần", "xa", "tốt", "đẹp", "ngon", "nhanh", "chậm",
  "nóng", "lạnh", "mới", "cũ", "lớn", "nhỏ", "nhiều", "ít", "vui", "khỏe",
];

const EN_CORE_SET = new Set(EN_CORE_300.map((w) => w.trim().toLowerCase()));
const ZH_CORE_SET = new Set(ZH_CORE_300.map((w) => w.trim()));
const VI_CORE_SET = new Set(VI_CORE_100.map((w) => w.trim().toLowerCase()));

export function buildAdaptiveDailySession(
  input: AdaptiveSessionInput,
): AdaptiveSessionPlan {
  const requestedSlots = Math.max(0, Math.min(30, Math.trunc(input.totalSlots ?? 10)));
  if (requestedSlots === 0) {
    return {
      totalSlots: 0,
      requestedSlots: 0,
      counts: { consolidation: 0, frontier: 0, rescue: 0 },
      estimatedMinutes: 0,
      slots: [],
    };
  }

  const targetRescue =
    requestedSlots >= 5 ? Math.max(1, Math.round(requestedSlots * 0.1)) : 0;
  const targetFrontier =
    requestedSlots >= 2 ? Math.round(requestedSlots * 0.2) : 0;
  const targetConsolidation = Math.max(0, requestedSlots - targetFrontier - targetRescue);

  const usedIds = new Set<string>();
  const picked: AdaptiveSessionItem[] = [];

  const take = (
    pool: readonly AdaptiveSessionItem[],
    slotKind: SessionSlotKind,
    limit: number,
  ): number => {
    let taken = 0;
    for (const item of pool) {
      if (taken >= limit || picked.length >= requestedSlots) break;
      if (usedIds.has(item.id)) continue;
      usedIds.add(item.id);
      picked.push({ ...item, slotKind });
      taken++;
    }
    return taken;
  };

  // Phase 1: fill canonical 70 / 20 / 10 targets
  take(input.consolidationCandidates, "consolidation", targetConsolidation);
  take(input.frontierCandidates, "frontier", targetFrontier);
  take(input.rescueCandidates, "rescue", targetRescue);

  // Phase 2: redistribute shortfall safely across remaining pools without zero-division
  if (picked.length < requestedSlots) {
    take(input.consolidationCandidates, "consolidation", requestedSlots - picked.length);
  }
  if (picked.length < requestedSlots) {
    take(input.frontierCandidates, "frontier", requestedSlots - picked.length);
  }
  if (picked.length < requestedSlots) {
    take(input.rescueCandidates, "rescue", requestedSlots - picked.length);
  }

  const counts: Record<SessionSlotKind, number> = {
    consolidation: 0,
    frontier: 0,
    rescue: 0,
  };
  let totalSeconds = 0;
  for (const item of picked) {
    counts[item.slotKind]++;
    totalSeconds += Math.max(15, item.estimatedSeconds || 45);
  }

  return {
    totalSlots: picked.length,
    requestedSlots,
    counts,
    estimatedMinutes: picked.length > 0 ? Math.max(1, Math.round(totalSeconds / 60)) : 0,
    slots: picked,
  };
}

export function computeComprehensionCoverage(
  masteredTerms: readonly string[],
  language: "en" | "zh" | "vi",
): ComprehensionCoverageSummary {
  const coreSet =
    language === "en" ? EN_CORE_SET : language === "zh" ? ZH_CORE_SET : VI_CORE_SET;
  const matched = new Set<string>();
  for (const raw of masteredTerms) {
    const normalized =
      language === "zh"
        ? raw.trim()
        : raw.trim().toLowerCase().replace(/[.,!?;:'"()]+/g, "");
    if (normalized && coreSet.has(normalized)) {
      matched.add(normalized);
    }
  }
  const coreSetSize = coreSet.size;
  const masteredCoreCount = matched.size;
  const estimatedCoreCoveragePct =
    coreSetSize > 0 ? Number(((masteredCoreCount / coreSetSize) * 100).toFixed(1)) : 0;

  return {
    language,
    masteredCoreCount,
    coreSetSize,
    estimatedCoreCoveragePct,
    certifiedProficiency: false,
    basis: "local-core-frequency-estimate-v1",
  };
}
