import type { Locale } from "./index.js";

export type MorphemeMasteryStatus = "mastered" | "learning" | "weak" | "new";

export interface MorphemeSeedEntry {
  term: string;
  traditional?: string;
  pinyin: string;
  sinoVietnamese: string;
  radical?: string;
  radicalName?: string;
  meaning: Partial<Record<Locale, string>>;
  compounds?: readonly string[];
}

export interface MorphemeMasterySnapshot {
  retrievability: number;
  reviewCount: number;
}

export interface MorphemeNode {
  id: string;
  label: string;
  traditional?: string;
  pinyin: string;
  sinoVietnamese: string;
  meaning: Partial<Record<Locale, string>>;
  kind: "center" | "radical" | "compound" | "cognate";
  masteryStatus: MorphemeMasteryStatus;
  x: number;
  y: number;
  ring: 0 | 1 | 2;
}

export interface MorphemeEdge {
  id: string;
  source: string;
  target: string;
  relation: "contains_radical" | "forms_compound" | "shared_cognate";
}

export interface MorphemeGraph {
  centerTerm: string;
  nodes: MorphemeNode[];
  edges: MorphemeEdge[];
  stats: {
    radicalCount: number;
    compoundCount: number;
    masteredCount: number;
    weakCount: number;
  };
}

export const CURATED_HAN_VIET_FAMILIES: Record<string, MorphemeSeedEntry> = {
  明: {
    term: "明",
    traditional: "明",
    pinyin: "míng",
    sinoVietnamese: "MINH",
    radical: "日",
    radicalName: "Nhật (mặt trời) + Nguyệt (mặt trăng)",
    meaning: { vi: "sáng suốt, rõ ràng", en: "bright, clear", zh: "明亮、清楚" },
    compounds: ["明天", "明白", "说明", "发明", "证明"],
  },
  明天: {
    term: "明天",
    pinyin: "míngtiān",
    sinoVietnamese: "MINH THIÊN",
    meaning: { vi: "ngày mai", en: "tomorrow", zh: "今天之后的一天" },
    compounds: ["明", "天"],
  },
  明白: {
    term: "明白",
    pinyin: "míngbai",
    sinoVietnamese: "MINH BẠCH",
    meaning: { vi: "hiểu rõ", en: "understand clearly", zh: "清楚、懂得" },
    compounds: ["明", "白"],
  },
  说明: {
    term: "说明",
    traditional: "說明",
    pinyin: "shuōmíng",
    sinoVietnamese: "THUYẾT MINH",
    meaning: { vi: "giải thích, thuyết minh", en: "explain, illustrate", zh: "解释清楚" },
    compounds: ["明", "说"],
  },
  发明: {
    term: "发明",
    traditional: "發明",
    pinyin: "fāmíng",
    sinoVietnamese: "PHÁT MINH",
    meaning: { vi: "phát minh", en: "invent", zh: "创造新事物" },
    compounds: ["发", "明"],
  },
  证明: {
    term: "证明",
    traditional: "證明",
    pinyin: "zhèngmíng",
    sinoVietnamese: "CHỨNG MINH",
    meaning: { vi: "chứng minh", en: "prove, certificate", zh: "用依据证实" },
    compounds: ["明"],
  },
  学: {
    term: "学",
    traditional: "學",
    pinyin: "xué",
    sinoVietnamese: "HỌC",
    radical: "子",
    radicalName: "Tử (đứa trẻ)",
    meaning: { vi: "học tập, học hỏi", en: "learn, study", zh: "学习、学问" },
    compounds: ["学习", "学生", "大学", "科学", "学期"],
  },
  习: {
    term: "习",
    traditional: "習",
    pinyin: "xí",
    sinoVietnamese: "TẬP",
    radical: "羽",
    radicalName: "Vũ (cánh chim)",
    meaning: { vi: "luyện tập", en: "practice, review", zh: "反复练习" },
    compounds: ["学习", "练习", "复习"],
  },
  学习: {
    term: "学习",
    traditional: "學習",
    pinyin: "xuéxí",
    sinoVietnamese: "HỌC TẬP",
    meaning: { vi: "học tập", en: "study, learn", zh: "获取知识技能" },
    compounds: ["学", "习", "学生"],
  },
  学生: {
    term: "学生",
    traditional: "學生",
    pinyin: "xuéshēng",
    sinoVietnamese: "HỌC SINH",
    meaning: { vi: "học sinh, sinh viên", en: "student", zh: "在学校学习的人" },
    compounds: ["学", "生"],
  },
  大学: {
    term: "大学",
    traditional: "大學",
    pinyin: "dàxué",
    sinoVietnamese: "ĐẠI HỌC",
    meaning: { vi: "đại học", en: "university", zh: "高等教育机构" },
    compounds: ["学", "学生"],
  },
  科学: {
    term: "科学",
    traditional: "科學",
    pinyin: "kēxué",
    sinoVietnamese: "KHOA HỌC",
    meaning: { vi: "khoa học", en: "science", zh: "系统知识体系" },
    compounds: ["学"],
  },
  语: {
    term: "语",
    traditional: "語",
    pinyin: "yǔ",
    sinoVietnamese: "NGỮ",
    radical: "讠",
    radicalName: "Ngôn (lời nói)",
    meaning: { vi: "ngôn ngữ, lời nói", en: "language, speech", zh: "语言、话语" },
    compounds: ["语言", "汉语", "英语", "语法"],
  },
  语言: {
    term: "语言",
    traditional: "語言",
    pinyin: "yǔyán",
    sinoVietnamese: "NGÔN NGỮ",
    meaning: { vi: "ngôn ngữ", en: "language", zh: "人类交流工具" },
    compounds: ["语", "汉语", "英语"],
  },
  汉语: {
    term: "汉语",
    traditional: "漢語",
    pinyin: "Hànyǔ",
    sinoVietnamese: "HÁN NGỮ",
    meaning: { vi: "tiếng Trung / Hán ngữ", en: "Chinese language", zh: "中文" },
    compounds: ["语", "语言"],
  },
  英语: {
    term: "英语",
    traditional: "英語",
    pinyin: "Yīngyǔ",
    sinoVietnamese: "ANH NGỮ",
    meaning: { vi: "tiếng Anh", en: "English language", zh: "英文" },
    compounds: ["语", "语言"],
  },
  电: {
    term: "电",
    traditional: "電",
    pinyin: "diàn",
    sinoVietnamese: "ĐIỆN",
    radical: "雨",
    radicalName: "Vũ (mưa, sấm sét)",
    meaning: { vi: "điện năng, điện tử", en: "electricity, electronic", zh: "电力、电子" },
    compounds: ["电脑", "电话", "电子", "电影"],
  },
  电脑: {
    term: "电脑",
    traditional: "電腦",
    pinyin: "diànnǎo",
    sinoVietnamese: "ĐIỆN NÃO",
    meaning: { vi: "máy vi tính", en: "computer", zh: "电子计算机" },
    compounds: ["电", "电子"],
  },
  电子: {
    term: "电子",
    traditional: "電子",
    pinyin: "diànzǐ",
    sinoVietnamese: "ĐIỆN TỬ",
    meaning: { vi: "điện tử", en: "electronic", zh: "电子技术" },
    compounds: ["电", "电脑"],
  },
  国: {
    term: "国",
    traditional: "國",
    pinyin: "guó",
    sinoVietnamese: "QUỐC",
    radical: "囗",
    radicalName: "Vi (vùng biên giới)",
    meaning: { vi: "đất nước, quốc gia", en: "country, nation", zh: "国家" },
    compounds: ["中国", "国际", "国家", "外国"],
  },
  中国: {
    term: "中国",
    traditional: "中國",
    pinyin: "Zhōngguó",
    sinoVietnamese: "TRUNG QUỐC",
    meaning: { vi: "Trung Quốc", en: "China", zh: "中华人民共和国" },
    compounds: ["国", "国家"],
  },
  生: {
    term: "生",
    pinyin: "shēng",
    sinoVietnamese: "SINH",
    radical: "生",
    radicalName: "Sinh (nảy mầm)",
    meaning: { vi: "sinh sống, sinh sản", en: "life, birth, student", zh: "生命、产生" },
    compounds: ["学生", "生活", "发生"],
  },
  发: {
    term: "发",
    traditional: "發",
    pinyin: "fā",
    sinoVietnamese: "PHÁT",
    radical: "又",
    radicalName: "Hựu (bàn tay)",
    meaning: { vi: "phát ra, phát triển", en: "emit, develop", zh: "发出、发展" },
    compounds: ["发明", "发展", "发生"],
  },
};

export function classifyMasteryStatus(snapshot?: MorphemeMasterySnapshot): MorphemeMasteryStatus {
  if (!snapshot || snapshot.reviewCount <= 0) return "new";
  if (snapshot.retrievability < 0.65) return "weak";
  if (snapshot.retrievability >= 0.85 && snapshot.reviewCount >= 2) return "mastered";
  return "learning";
}

function clampCoord(val: number, min: number, max: number): number {
  return Number(Math.min(max, Math.max(min, val)).toFixed(1));
}

export function buildMorphemeGraph(
  centerTerm: string,
  entries: Record<string, MorphemeSeedEntry>,
  masteryMap: Record<string, MorphemeMasterySnapshot> = {},
  options?: { maxNodes?: number },
): MorphemeGraph {
  const maxNodes = Math.max(4, Math.min(24, options?.maxNodes ?? 18));
  const cleanTerm = centerTerm.trim() || "明";
  const centerEntry = entries[cleanTerm];
  const centerX = 320;
  const centerY = 210;

  const nodes: MorphemeNode[] = [];
  const edges: MorphemeEdge[] = [];
  const addedLabels = new Set<string>();

  const makeNodeId = (kind: string, label: string) => `${kind}:${label}`;

  const centerNode: MorphemeNode = {
    id: makeNodeId("center", cleanTerm),
    label: cleanTerm,
    ...(centerEntry?.traditional ? { traditional: centerEntry.traditional } : {}),
    pinyin: centerEntry?.pinyin ?? "—",
    sinoVietnamese: centerEntry?.sinoVietnamese ?? "HÁN TỰ",
    meaning: centerEntry?.meaning ?? { vi: cleanTerm, en: cleanTerm, zh: cleanTerm },
    kind: "center",
    masteryStatus: classifyMasteryStatus(masteryMap[cleanTerm]),
    x: centerX,
    y: centerY,
    ring: 0,
  };
  nodes.push(centerNode);
  addedLabels.add(cleanTerm);

  // Ring 1: radicals + constituent characters (when multi-char)
  const ring1Candidates: { label: string; kind: "radical" | "cognate"; info?: MorphemeSeedEntry }[] = [];
  if (centerEntry?.radical && !addedLabels.has(centerEntry.radical)) {
    ring1Candidates.push({
      label: centerEntry.radical,
      kind: "radical",
      info: entries[centerEntry.radical] ?? {
        term: centerEntry.radical,
        pinyin: "—",
        sinoVietnamese: centerEntry.radicalName ?? "BỘ THỦ",
        meaning: { vi: centerEntry.radicalName ?? "Bộ thủ", en: centerEntry.radicalName ?? "Radical", zh: "部首" },
      },
    });
  }
  const chars = [...cleanTerm].filter((ch) => /\p{Script=Han}/u.test(ch));
  if (chars.length > 1) {
    for (const ch of chars) {
      if (!addedLabels.has(ch) && !ring1Candidates.some((c) => c.label === ch)) {
        ring1Candidates.push({ label: ch, kind: "radical", info: entries[ch] });
      }
    }
  }

  // Ring 2: compounds from centerEntry + entries referencing cleanTerm or its constituent chars
  const ring2Labels = new Set<string>(centerEntry?.compounds ?? []);
  for (const [key, item] of Object.entries(entries)) {
    if (key === cleanTerm) continue;
    if (key.includes(cleanTerm) || item.compounds?.includes(cleanTerm) || chars.some((ch) => key.includes(ch) && key.length > 1)) {
      ring2Labels.add(key);
    }
  }

  const ring1Slice = ring1Candidates.slice(0, Math.min(4, maxNodes - 1));
  ring1Slice.forEach((item, idx) => {
    const angle = (idx / Math.max(1, ring1Slice.length)) * Math.PI * 2 - Math.PI / 2;
    const x = clampCoord(centerX + Math.cos(angle) * 112, 56, 584);
    const y = clampCoord(centerY + Math.sin(angle) * 86, 44, 376);
    const id = makeNodeId(item.kind, item.label);
    addedLabels.add(item.label);
    nodes.push({
      id,
      label: item.label,
      ...(item.info?.traditional ? { traditional: item.info.traditional } : {}),
      pinyin: item.info?.pinyin ?? "—",
      sinoVietnamese: item.info?.sinoVietnamese ?? "BỘ",
      meaning: item.info?.meaning ?? { vi: item.label },
      kind: item.kind,
      masteryStatus: classifyMasteryStatus(masteryMap[item.label]),
      x,
      y,
      ring: 1,
    });
    edges.push({
      id: `${centerNode.id}->${id}`,
      source: centerNode.id,
      target: id,
      relation: "contains_radical",
    });
  });

  const remainingBudget = maxNodes - nodes.length;
  const ring2List = [...ring2Labels].filter((label) => !addedLabels.has(label)).slice(0, remainingBudget);
  ring2List.forEach((label, idx) => {
    const angle = (idx / Math.max(1, ring2List.length)) * Math.PI * 2 - Math.PI / 3;
    const x = clampCoord(centerX + Math.cos(angle) * 238, 60, 580);
    const y = clampCoord(centerY + Math.sin(angle) * 158, 40, 380);
    const entry = entries[label];
    const id = makeNodeId("compound", label);
    addedLabels.add(label);
    nodes.push({
      id,
      label,
      ...(entry?.traditional ? { traditional: entry.traditional } : {}),
      pinyin: entry?.pinyin ?? "—",
      sinoVietnamese: entry?.sinoVietnamese ?? "TỪ GHÉP",
      meaning: entry?.meaning ?? { vi: label, en: label, zh: label },
      kind: label.length === 1 ? "cognate" : "compound",
      masteryStatus: classifyMasteryStatus(masteryMap[label]),
      x,
      y,
      ring: 2,
    });
    edges.push({
      id: `${centerNode.id}->${id}`,
      source: centerNode.id,
      target: id,
      relation: label.length === 1 ? "shared_cognate" : "forms_compound",
    });
  });

  return {
    centerTerm: cleanTerm,
    nodes,
    edges,
    stats: {
      radicalCount: nodes.filter((n) => n.kind === "radical").length,
      compoundCount: nodes.filter((n) => n.kind === "compound").length,
      masteredCount: nodes.filter((n) => n.masteryStatus === "mastered").length,
      weakCount: nodes.filter((n) => n.masteryStatus === "weak").length,
    },
  };
}
