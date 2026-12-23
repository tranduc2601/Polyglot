export type MasteryLanguage = "en" | "zh" | "vi";
export type MasteryTier = "zero" | "foundation" | "core" | "advanced";
export type OnboardingMode = "zero_start" | "standard";

export interface ConceptNode {
  id: string;
  language: MasteryLanguage;
  title: Record<"vi" | "en" | "zh", string>;
  bridgeLessonId: string;
  tier: MasteryTier;
}

export interface ConceptEdge {
  prerequisiteId: string;
  dependentId: string;
}

export interface ConceptMasteryState {
  conceptId: string;
  masteryScore: number;
  failStreak7d: number;
  totalAttempts: number;
  lastEventAt: string;
}

export interface RootBridgeRecommendation {
  blockedConceptId: string;
  prerequisiteConceptId: string;
  bridgeLessonId: string;
  reasonCode: "FAIL_STREAK_ROOT" | "LOW_PREREQ_MASTERY";
  enforcedInZeroStart: boolean;
  estimatedMinutes: 2;
}

export const ZERO_START_MASTERY_NODES: readonly ConceptNode[] = [
  {
    id: "en:phoneme:short-vowels",
    language: "en",
    title: {
      vi: "Nguyên âm ngắn tiếng Anh (/æ/, /ɛ/, /ɪ/)",
      en: "English short vowels (/æ/, /ɛ/, /ɪ/)",
      zh: "英语短元音（/æ/, /ɛ/, /ɪ/）",
    },
    bridgeLessonId: "en-a0-01",
    tier: "zero",
  },
  {
    id: "en:phoneme:final-stops",
    language: "en",
    title: {
      vi: "Âm bật cuối từ (/t/, /d/, /p/)",
      en: "Released final stops (/t/, /d/, /p/)",
      zh: "英语词尾爆破音（/t/, /d/, /p/）",
    },
    bridgeLessonId: "en-a0-01",
    tier: "zero",
  },
  {
    id: "en:grammar:pronouns-be",
    language: "en",
    title: {
      vi: "Đại từ & động từ to be (am/is/are)",
      en: "Subject pronouns & present-tense be",
      zh: "人称代词与 be 动词现在时",
    },
    bridgeLessonId: "en-a0-02",
    tier: "zero",
  },
  {
    id: "en:lexis:numbers-time",
    language: "en",
    title: {
      vi: "Số đếm 0–100 & Giờ cơ bản",
      en: "Numbers 0–100 & clock time",
      zh: "数字 0–100 与基础时间",
    },
    bridgeLessonId: "en-a0-03",
    tier: "zero",
  },
  {
    id: "en:pragmatics:polite-survival",
    language: "en",
    title: {
      vi: "Cụm giao tiếp lịch sự sinh tồn",
      en: "Polite survival exchanges",
      zh: "礼貌生存寒暄搭配",
    },
    bridgeLessonId: "en-a0-04",
    tier: "zero",
  },
  {
    id: "en:dialogue:ordering-transit",
    language: "en",
    title: {
      vi: "Gọi món, hỏi đường & thanh toán",
      en: "Ordering, directions & payment",
      zh: "点单、问路与付款",
    },
    bridgeLessonId: "en-a0-06",
    tier: "zero",
  },
  {
    id: "en:foundation:a1-greetings",
    language: "en",
    title: {
      vi: "Hội thoại A1 giới thiệu & nghề nghiệp",
      en: "A1 introductions & identity",
      zh: "A1 自我介绍与身份",
    },
    bridgeLessonId: "en-a0-04",
    tier: "foundation",
  },
  {
    id: "en:foundation:a1-routines",
    language: "en",
    title: {
      vi: "Nhịp sinh hoạt hằng ngày A1",
      en: "A1 daily routines & habits",
      zh: "A1 日常作息与习惯",
    },
    bridgeLessonId: "en-a0-09",
    tier: "foundation",
  },
  {
    id: "zh:tone:pair-2-3",
    language: "zh",
    title: {
      vi: "Cặp thanh điệu tiếng Trung (1–4 & 2/3)",
      en: "Mandarin four tones & 2/3 contrast",
      zh: "普通话四声及二声三声辨析",
    },
    bridgeLessonId: "zh-hsk0-01",
    tier: "zero",
  },
  {
    id: "zh:pinyin:aspirated-stops",
    language: "zh",
    title: {
      vi: "Âm bật hơi p/t/k đối lập b/d/g",
      en: "Aspirated vs unaspirated stops",
      zh: "送气音 p/t/k 与不送气音 b/d/g",
    },
    bridgeLessonId: "zh-hsk0-02",
    tier: "zero",
  },
  {
    id: "zh:pinyin:umlaut-u-finals",
    language: "zh",
    title: {
      vi: "Vận mẫu u vs ü và quy tắc bỏ dấu chấm",
      en: "Mandarin finals u vs ü & j/q/x rule",
      zh: "韵母 u 与 ü 及其省略两点规则",
    },
    bridgeLessonId: "zh-hsk0-03",
    tier: "zero",
  },
  {
    id: "zh:pragmatics:polite-survival",
    language: "zh",
    title: {
      vi: "Cặp lịch sự sinh tồn (你好/请问/谢谢/再见)",
      en: "Survival polite pairs in Mandarin",
      zh: "基础礼貌高频对话",
    },
    bridgeLessonId: "zh-hsk0-04",
    tier: "zero",
  },
  {
    id: "zh:lexis:numbers-dates",
    language: "zh",
    title: {
      vi: "Số đếm 0–100 & ngày giờ tiếng Trung",
      en: "Mandarin numbers 0–100, dates & time",
      zh: "中文数字 0–100 与日期时间",
    },
    bridgeLessonId: "zh-hsk0-05",
    tier: "zero",
  },
  {
    id: "zh:hanzi:core-radicals-30",
    language: "zh",
    title: {
      vi: "30 chữ/bộ thủ gốc sinh tồn giản thể",
      en: "30 foundational simplified radicals",
      zh: "三十核心简体部首基础字",
    },
    bridgeLessonId: "zh-hsk0-07",
    tier: "zero",
  },
  {
    id: "zh:dialogue:price-directions",
    language: "zh",
    title: {
      vi: "Hỏi giá 多少钱 & chỉ đường 左右",
      en: "Asking price & left/right directions",
      zh: "问价“多少钱”与问路左右方向",
    },
    bridgeLessonId: "zh-hsk0-09",
    tier: "zero",
  },
  {
    id: "zh:foundation:hsk1-strokes",
    language: "zh",
    title: {
      vi: "Nét viết cơ bản & cấu trúc Hán tự HSK1",
      en: "HSK1 strokes & character structure",
      zh: "HSK1 基础笔画与汉字结构",
    },
    bridgeLessonId: "zh-hsk0-07",
    tier: "foundation",
  },
  {
    id: "zh:foundation:hsk1-basics",
    language: "zh",
    title: {
      vi: "Hội thoại nền tảng HSK1",
      en: "HSK1 foundational dialogue",
      zh: "HSK1 基础综合对话",
    },
    bridgeLessonId: "zh-hsk0-10",
    tier: "foundation",
  },
];

export const ZERO_START_MASTERY_EDGES: readonly ConceptEdge[] = [
  { prerequisiteId: "en:phoneme:short-vowels", dependentId: "en:phoneme:final-stops" },
  { prerequisiteId: "en:phoneme:short-vowels", dependentId: "en:pragmatics:polite-survival" },
  { prerequisiteId: "en:phoneme:final-stops", dependentId: "en:grammar:pronouns-be" },
  { prerequisiteId: "en:grammar:pronouns-be", dependentId: "en:lexis:numbers-time" },
  { prerequisiteId: "en:pragmatics:polite-survival", dependentId: "en:dialogue:ordering-transit" },
  { prerequisiteId: "en:lexis:numbers-time", dependentId: "en:dialogue:ordering-transit" },
  { prerequisiteId: "en:grammar:pronouns-be", dependentId: "en:foundation:a1-greetings" },
  { prerequisiteId: "en:pragmatics:polite-survival", dependentId: "en:foundation:a1-greetings" },
  { prerequisiteId: "en:dialogue:ordering-transit", dependentId: "en:foundation:a1-routines" },
  { prerequisiteId: "zh:tone:pair-2-3", dependentId: "zh:pinyin:aspirated-stops" },
  { prerequisiteId: "zh:tone:pair-2-3", dependentId: "zh:pinyin:umlaut-u-finals" },
  { prerequisiteId: "zh:tone:pair-2-3", dependentId: "zh:pragmatics:polite-survival" },
  { prerequisiteId: "zh:pinyin:aspirated-stops", dependentId: "zh:pragmatics:polite-survival" },
  { prerequisiteId: "zh:pinyin:umlaut-u-finals", dependentId: "zh:lexis:numbers-dates" },
  { prerequisiteId: "zh:pragmatics:polite-survival", dependentId: "zh:dialogue:price-directions" },
  { prerequisiteId: "zh:lexis:numbers-dates", dependentId: "zh:dialogue:price-directions" },
  { prerequisiteId: "zh:hanzi:core-radicals-30", dependentId: "zh:foundation:hsk1-strokes" },
  { prerequisiteId: "zh:dialogue:price-directions", dependentId: "zh:foundation:hsk1-basics" },
  { prerequisiteId: "zh:foundation:hsk1-strokes", dependentId: "zh:foundation:hsk1-basics" },
];

const LESSON_CONCEPT_MAP: Record<string, readonly string[]> = {
  "en-a0-01": ["en:phoneme:short-vowels", "en:phoneme:final-stops"],
  "en-a0-02": ["en:grammar:pronouns-be"],
  "en-a0-03": ["en:lexis:numbers-time"],
  "en-a0-04": ["en:pragmatics:polite-survival"],
  "en-a0-05": ["en:pragmatics:polite-survival", "en:dialogue:ordering-transit"],
  "en-a0-06": ["en:dialogue:ordering-transit"],
  "en-a0-07": ["en:lexis:numbers-time", "en:dialogue:ordering-transit"],
  "en-a0-08": ["en:pragmatics:polite-survival", "en:dialogue:ordering-transit"],
  "en-a0-09": ["en:grammar:pronouns-be", "en:foundation:a1-routines"],
  "en-a0-10": ["en:dialogue:ordering-transit", "en:foundation:a1-greetings"],
  "zh-hsk0-01": ["zh:tone:pair-2-3"],
  "zh-hsk0-02": ["zh:pinyin:aspirated-stops"],
  "zh-hsk0-03": ["zh:pinyin:umlaut-u-finals"],
  "zh-hsk0-04": ["zh:pragmatics:polite-survival"],
  "zh-hsk0-05": ["zh:lexis:numbers-dates"],
  "zh-hsk0-06": ["zh:pragmatics:polite-survival", "zh:dialogue:price-directions"],
  "zh-hsk0-07": ["zh:hanzi:core-radicals-30"],
  "zh-hsk0-08": ["zh:hanzi:core-radicals-30", "zh:foundation:hsk1-strokes"],
  "zh-hsk0-09": ["zh:dialogue:price-directions"],
  "zh-hsk0-10": ["zh:dialogue:price-directions", "zh:foundation:hsk1-basics"],
};

export function lessonConceptIdsFor(lessonId: string): string[] {
  const mapped = LESSON_CONCEPT_MAP[lessonId];
  if (mapped) return [...mapped];
  if (lessonId.startsWith("en-a1")) {
    return ["en:foundation:a1-greetings", "en:foundation:a1-routines"];
  }
  if (lessonId.startsWith("zh-foundations") || lessonId.startsWith("zh-1")) {
    return ["zh:foundation:hsk1-strokes", "zh:foundation:hsk1-basics"];
  }
  if (lessonId.startsWith("en-")) {
    return ["en:foundation:a1-routines"];
  }
  if (lessonId.startsWith("zh-")) {
    return ["zh:foundation:hsk1-basics"];
  }
  return [];
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function validateMasteryDag(
  nodes: readonly ConceptNode[],
  edges: readonly ConceptEdge[],
): readonly string[] {
  const nodeIds = new Set<string>();
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of nodes) {
    nodeIds.add(node.id);
    adjacency.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (!nodeIds.has(edge.prerequisiteId) || !nodeIds.has(edge.dependentId)) {
      throw new Error(
        `MASTERY_GRAPH_INVALID_EDGE: ${edge.prerequisiteId} -> ${edge.dependentId}`,
      );
    }
    if (edge.prerequisiteId === edge.dependentId) {
      throw new Error(`MASTERY_GRAPH_CYCLE: self-loop on ${edge.prerequisiteId}`);
    }
    adjacency.get(edge.prerequisiteId)!.push(edge.dependentId);
    inDegree.set(edge.dependentId, (inDegree.get(edge.dependentId) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const order: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);
    for (const next of adjacency.get(current) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  if (order.length !== nodeIds.size) {
    throw new Error("MASTERY_GRAPH_CYCLE: topological sort failed");
  }
  return order;
}

export function computeUpdatedMastery(
  prev: ConceptMasteryState | undefined,
  rawOutcome: number | boolean,
  within7Days: boolean,
  eventAtIso = new Date().toISOString(),
): Omit<ConceptMasteryState, "conceptId"> {
  const outcome =
    typeof rawOutcome === "boolean"
      ? rawOutcome
        ? 1
        : 0
      : clamp(rawOutcome, 0, 1);
  const alpha = outcome >= 0.7 ? 0.3 : 0.4;
  const priorScore = prev ? clamp(prev.masteryScore, 0, 1) : 0.5;
  const masteryScore = clamp(alpha * outcome + (1 - alpha) * priorScore, 0, 1);
  const failStreak7d =
    outcome >= 0.7 ? 0 : within7Days && prev ? prev.failStreak7d + 1 : 1;
  return {
    masteryScore,
    failStreak7d,
    totalAttempts: (prev?.totalAttempts ?? 0) + 1,
    lastEventAt: eventAtIso,
  };
}

export function detectRootBridge(
  lessonConceptIds: readonly string[],
  edges: readonly ConceptEdge[],
  states: Readonly<Record<string, ConceptMasteryState>>,
  onboardingMode: OnboardingMode,
  nodes: readonly ConceptNode[] = ZERO_START_MASTERY_NODES,
): RootBridgeRecommendation[] {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const prereqsByDependent = new Map<string, string[]>();
  for (const edge of edges) {
    const list = prereqsByDependent.get(edge.dependentId) ?? [];
    list.push(edge.prerequisiteId);
    prereqsByDependent.set(edge.dependentId, list);
  }

  // Collect all direct and indirect prerequisite -> target paths using BFS, keeping max hop depth (root-first priority)
  const recommendations: Array<{ depth: number; rec: RootBridgeRecommendation }> = [];
  const seenPrereqs = new Set<string>();

  for (const targetId of lessonConceptIds) {
    const queue: Array<{ id: string; depth: number }> = [{ id: targetId, depth: 0 }];
    const visited = new Set<string>([targetId]);
    const ancestorDepth = new Map<string, number>();

    while (queue.length > 0) {
      const { id, depth } = queue.shift()!;
      for (const prereqId of prereqsByDependent.get(id) ?? []) {
        const nextDepth = depth + 1;
        const prevDepth = ancestorDepth.get(prereqId);
        if (prevDepth === undefined || nextDepth > prevDepth) {
          ancestorDepth.set(prereqId, nextDepth);
        }
        if (!visited.has(prereqId)) {
          visited.add(prereqId);
          queue.push({ id: prereqId, depth: nextDepth });
        }
      }
    }

    for (const [prereqId, depth] of ancestorDepth.entries()) {
      if (seenPrereqs.has(prereqId)) continue;
      const state = states[prereqId];
      const node = nodeById.get(prereqId);
      if (!state || !node) continue;
      let reasonCode: RootBridgeRecommendation["reasonCode"] | null = null;
      if (state.failStreak7d >= 3) reasonCode = "FAIL_STREAK_ROOT";
      else if (state.masteryScore < 0.55 && state.totalAttempts >= 2) {
        reasonCode = "LOW_PREREQ_MASTERY";
      }
      if (!reasonCode) continue;
      seenPrereqs.add(prereqId);
      recommendations.push({
        depth,
        rec: {
          blockedConceptId: targetId,
          prerequisiteConceptId: prereqId,
          bridgeLessonId: node.bridgeLessonId,
          reasonCode,
          enforcedInZeroStart: onboardingMode === "zero_start",
          estimatedMinutes: 2,
        },
      });
    }
  }

  // Surface deepest (root-most) prerequisites first, breaking ties deterministically
  recommendations.sort(
    (a, b) =>
      b.depth - a.depth ||
      a.rec.prerequisiteConceptId.localeCompare(b.rec.prerequisiteConceptId),
  );
  return recommendations.map((item) => item.rec);
}

validateMasteryDag(ZERO_START_MASTERY_NODES, ZERO_START_MASTERY_EDGES);
