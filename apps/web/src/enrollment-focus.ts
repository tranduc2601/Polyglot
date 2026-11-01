/**
 * REPAIRED MODULE: enrollment-focus.ts
 * Location: outputs/polyglot-platform/polyglot-workspace/a-forensic-v4/repaired-modules/enrollment-focus.ts
 * Fixes:
 * 1. Exports prioritizeAdaptiveRecommendations() with full input fuzzing protection (handles null, undefined, NaN, negative scores, strings).
 * 2. Accepts measured recommendation objects; unscored labels do not imply a score.
 * 3. Complete trilingual ENROLLMENT_FOCUS_CONFIG.
 */

export type EnrollmentFocus =
  | "smart_auto"
  | "communication"
  | "academic"
  | "exam"
  | "workplace";

export interface EnrollmentFocusOption {
  id: EnrollmentFocus;
  icon: string;
  label: string;
  sub: string;
  desc: string;
}

export interface AdaptiveRecommendationItem {
  skill: string;
  score: number;
  reason?: string;
}

export const ENROLLMENT_FOCUS_CONFIG: Record<
  "vi" | "en" | "zh",
  { title: string; options: EnrollmentFocusOption[] }
> = {
  vi: {
    title: "Mục tiêu ưu tiên khóa học:",
    options: [
      {
        id: "smart_auto",
        icon: "zap",
        label: "Tự động tối ưu",
        sub: "Kỹ năng yếu < 70%",
        desc: "Hệ thống tự động ưu tiên bài ôn cho các kỹ năng có điểm < 70% từ đánh giá đầu vào.",
      },
      {
        id: "communication",
        icon: "communication",
        label: "Giao tiếp thực tế",
        sub: "Phản xạ Nghe - Nói",
        desc: "Tập trung rèn luyện phát âm chuẩn, sơ đồ khẩu hình và giao tiếp đàm thoại đời sống.",
      },
      {
        id: "academic",
        icon: "academic",
        label: "Đọc & Viết học thuật",
        sub: "Văn bản & Viết 3 bước",
        desc: "Tập trung phân tích cấu trúc câu, luyện viết đoạn văn và tích lũy vốn từ học thuật.",
      },
      {
        id: "exam",
        icon: "exam",
        label: "Luyện thi chứng chỉ",
        sub: "IELTS / HSK / VSTEP",
        desc: "Tập trung luyện đề thi thử trắc nghiệm, giải đề bấm giờ và nhận diện bẫy đề thi.",
      },
      {
        id: "workplace",
        icon: "workplace",
        label: "Ứng dụng công việc",
        sub: "Chuyên ngành & Email",
        desc: "Tập trung trau dồi thuật ngữ kỹ thuật, viết email công việc và báo cáo chuyên nghiệp.",
      },
    ],
  },
  en: {
    title: "Course Learning Focus:",
    options: [
      {
        id: "smart_auto",
        icon: "zap",
        label: "Smart Auto",
        sub: "Weak Skills < 70%",
        desc: "Automatically prioritizes review lessons for placement skills scoring below 70%.",
      },
      {
        id: "communication",
        icon: "communication",
        label: "Communication",
        sub: "Speaking & Listening",
        desc: "Focus on conversational fluency, pronunciation guides, and real-life dialogue.",
      },
      {
        id: "academic",
        icon: "academic",
        label: "Academic Reading & Writing",
        sub: "Texts & 3-Step Writing",
        desc: "Focus on in-depth text comprehension, grammatical structures, and essay writing.",
      },
      {
        id: "exam",
        icon: "exam",
        label: "Exam Prep",
        sub: "IELTS / HSK / VSTEP",
        desc: "Focus on timed mock exams, objective test drills, and time management.",
      },
      {
        id: "workplace",
        icon: "workplace",
        label: "Workplace & Career",
        sub: "Professional & Business",
        desc: "Focus on domain terminology, professional correspondence, and technical reports.",
      },
    ],
  },
  zh: {
    title: "课程重点强化方向：",
    options: [
      {
        id: "smart_auto",
        icon: "zap",
        label: "智能自适应",
        sub: "薄弱项 < 70% 优先",
        desc: "系统根据入学测评诊断，自动将得分低于70%的薄弱技能排在首位强化。",
      },
      {
        id: "communication",
        icon: "communication",
        label: "实用情景交流",
        sub: "听说反应与口语",
        desc: "侧重口语发音口型、声调语调与日常情景对话表达。",
      },
      {
        id: "academic",
        icon: "academic",
        label: "学术读写进阶",
        sub: "深度阅读与三步写作",
        desc: "侧重篇章阅读分析、核心句型仿写与段落写作表达。",
      },
      {
        id: "exam",
        icon: "exam",
        label: "考级冲刺备考",
        sub: "HSK / IELTS / VSTEP",
        desc: "侧重全真模拟考场、客观题排雷与考试时间管理。",
      },
      {
        id: "workplace",
        icon: "workplace",
        label: "职场与专业应用",
        sub: "商务沟通与行业词汇",
        desc: "侧重专业术语积累、工作邮件书写与实战沟通。",
      },
    ],
  },
};

/**
 * Hardened Recommendation Prioritization Engine:
 * Safely digests plan recommendations and grade recommendations.
 * 1. Handles null, undefined, empty arrays gracefully.
 * 2. Filters out invalid scores: NaN, Infinity, negative numbers (< 0), numbers > 100.
 * 3. Ignores unscored labels instead of fabricating diagnostic percentages.
 * 4. Merges unique skills and sorts strictly ascending by score (weakest first).
 */
export function prioritizeAdaptiveRecommendations(
  planRecommendations?: any[] | null,
  gradeRecommendations?: any[] | null,
): AdaptiveRecommendationItem[] {
  const map = new Map<string, AdaptiveRecommendationItem>();

  const safePlan = Array.isArray(planRecommendations) ? planRecommendations : [];
  for (const item of safePlan) {
    if (!item || typeof item !== "object") continue;
    const skill = typeof item.skill === "string" ? item.skill.trim() : "";
    const score = item.score;

    if (
      skill &&
      typeof score === "number" &&
      !Number.isNaN(score) &&
      Number.isFinite(score) &&
      score >= 0 &&
      score <= 100 &&
      score < 70
    ) {
      map.set(skill, { skill, score, reason: item.reason || "plan-diagnostic" });
    }
  }

  const safeGrade = Array.isArray(gradeRecommendations) ? gradeRecommendations : [];
  for (const item of safeGrade) {
    if (!item) continue;

    // Unscored labels are not evidence of a numeric diagnostic result.
    if (typeof item === "string") {
      continue;
    }

    // Handle object format: { skill: "writing", score: 55 }
    if (typeof item === "object") {
      const skill = typeof item.skill === "string" ? item.skill.trim() : "";
      const score = item.score;
      if (
        skill &&
        typeof score === "number" &&
        !Number.isNaN(score) &&
        Number.isFinite(score) &&
        score >= 0 &&
        score <= 100 &&
        score < 70 &&
        !map.has(skill)
      ) {
        map.set(skill, { skill, score, reason: item.reason || "grade-diagnostic" });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.score - b.score);
}
