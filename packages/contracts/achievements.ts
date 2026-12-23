import type { Locale } from "./index.js";

export interface AchievementBadge {
  id: string;
  icon: "sparkles" | "flame" | "award" | "trophy" | "book" | "zap";
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface AchievementInput {
  completedLessons: number;
  studySessions: number;
  streak: number;
  miniQuizPasses: number;
  petBondXp?: number;
}

export function computeAchievements(input: AchievementInput): AchievementBadge[] {
  const specs: Array<{
    id: string;
    icon: AchievementBadge["icon"];
    metric: number;
    target: number;
    title: Record<Locale, string>;
    description: Record<Locale, string>;
  }> = [
    {
      id: "first_lesson",
      icon: "sparkles",
      metric: input.completedLessons,
      target: 1,
      title: { vi: "Bước Khởi Đầu", en: "First Step", zh: "迈出第一步" },
      description: {
        vi: "Hoàn thành bài học đầu tiên.",
        en: "Complete your first lesson.",
        zh: "完成第一节课程。",
      },
    },
    {
      id: "streak_3",
      icon: "flame",
      metric: input.streak,
      target: 3,
      title: { vi: "Ngọn Lửa 3 Ngày", en: "3-Day Spark", zh: "三日连学火花" },
      description: {
        vi: "Duy trì chuỗi học liên tiếp 3 ngày.",
        en: "Maintain a 3-day study streak.",
        zh: "连续学习保持3天。",
      },
    },
    {
      id: "streak_7",
      icon: "zap",
      metric: input.streak,
      target: 7,
      title: { vi: "Tuần Kiên Trì", en: "7-Day Rhythm", zh: "七日习惯养成" },
      description: {
        vi: "Giữ nhịp học đều đặn suốt 7 ngày.",
        en: "Reach a 7-day study streak.",
        zh: "连续学习达到7天。",
      },
    },
    {
      id: "scholar_10",
      icon: "book",
      metric: input.completedLessons,
      target: 10,
      title: { vi: "Học Giả 10 Bài", en: "Decade Scholar", zh: "十课学者" },
      description: {
        vi: "Hoàn thành 10 bài học trên lộ trình.",
        en: "Complete 10 curriculum lessons.",
        zh: "累计完成10节课程。",
      },
    },
    {
      id: "miniquiz_pro",
      icon: "trophy",
      metric: input.miniQuizPasses,
      target: 3,
      title: { vi: "Vượt Trạm Xuất Sắc", en: "Checkpoint Sprinter", zh: "关卡冲刺手" },
      description: {
        vi: "Vượt qua 3 bài kiểm tra nhanh chặng.",
        en: "Pass 3 checkpoint mini-quizzes.",
        zh: "通过3次阶段小测。",
      },
    },
    {
      id: "pet_bonded",
      icon: "award",
      metric: input.petBondXp ?? 0,
      target: 200,
      title: { vi: "Bạn Đồng Hành Thân Thiết", en: "Trusted Companion", zh: "默契伙伴" },
      description: {
        vi: "Đạt 200 XP gắn kết cùng thú cưng.",
        en: "Reach 200 Bond XP with your companion.",
        zh: "与学习伙伴达成200羁绊经验。",
      },
    },
  ];

  return specs.map((s) => {
    const val = Math.max(0, Math.floor(s.metric));
    return {
      id: s.id,
      icon: s.icon,
      title: s.title,
      description: s.description,
      unlocked: val >= s.target,
      progress: Math.min(s.target, val),
      target: s.target,
    };
  });
}
