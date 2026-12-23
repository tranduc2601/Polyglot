import type { LessonSummary, Locale } from "./index.js";

export interface LearnerProgressionInput {
  completedLessons: number;
  studySessions: number;
  streak: number;
  miniQuizPasses: number;
}

export interface LearnerProgressionSummary {
  level: number;
  xp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPercent: number;
  tierLabel: string;
  certifiedProficiency: false;
}

const XP_PER_LEVEL = 150;

export function getLearnerTierLabel(level: number, locale: Locale): string {
  if (level >= 15) {
    return locale === "vi" ? "Bậc thầy" : locale === "zh" ? "大师学者" : "Master Scholar";
  }
  if (level >= 10) {
    return locale === "vi" ? "Thông thạo" : locale === "zh" ? "流利进阶" : "Fluent Explorer";
  }
  if (level >= 6) {
    return locale === "vi" ? "Vững nền tảng" : locale === "zh" ? "扎实进阶" : "Steady Builder";
  }
  if (level >= 3) {
    return locale === "vi" ? "Khởi động tốt" : locale === "zh" ? "稳步启航" : "Rising Starter";
  }
  return locale === "vi" ? "Người mới" : locale === "zh" ? "零基础起步" : "Fresh Starter";
}

export function computeLearnerProgression(
  input: LearnerProgressionInput,
  locale: Locale = "vi",
): LearnerProgressionSummary {
  const completedLessons = Math.max(0, Math.floor(input.completedLessons));
  const studySessions = Math.max(0, Math.floor(input.studySessions));
  const streak = Math.max(0, Math.floor(input.streak));
  const miniQuizPasses = Math.max(0, Math.floor(input.miniQuizPasses));

  const xp =
    completedLessons * 50 +
    studySessions * 20 +
    streak * 15 +
    miniQuizPasses * 30;
  const level = Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
  const xpIntoLevel = xp % XP_PER_LEVEL;
  const progressPercent = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100);

  return {
    level,
    xp,
    xpIntoLevel,
    xpForNextLevel: XP_PER_LEVEL,
    progressPercent,
    tierLabel: getLearnerTierLabel(level, locale),
    certifiedProficiency: false,
  };
}

export interface MiniQuizQuestion {
  id: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
}

const A0_DRILL_BANK: Record<
  string,
  Omit<MiniQuizQuestion, "id">
> = {
  "en-a0-01": {
    prompt: "Which word uses the short /æ/ vowel sound for letter A?",
    options: ["cat", "bed", "sit", "cup"],
    correctIndex: 0,
    explanation: "'cat' (/kæt/) uses short A, while bed (/ɛ/), sit (/ɪ/), cup (/ʌ/).",
  },
  "en-a0-02": {
    prompt: "Choose the correct form of 'be' for: 'She ___ my friend.'",
    options: ["am", "is", "are", "be"],
    correctIndex: 1,
    explanation: "'he / she / it' always takes 'is' in the present simple.",
  },
  "en-a0-03": {
    prompt: "What is the polite greeting when meeting someone in the morning?",
    options: ["Good night", "Good morning", "Goodbye", "See you"],
    correctIndex: 1,
    explanation: "'Good morning' greets someone in the morning hours.",
  },
  "en-a0-04": {
    prompt: "How do you ask politely for water in English?",
    options: ["Give water!", "Can I have some water, please?", "I water now.", "Where water?"],
    correctIndex: 1,
    explanation: "'Can I have ..., please?' is natural and polite for requests.",
  },
  "zh-hsk0-01": {
    prompt: "Which Mandarin tone starts high and stays flat [55]?",
    options: ["Tone 1 (mā)", "Tone 2 (má)", "Tone 3 (mǎ)", "Tone 4 (mà)"],
    correctIndex: 0,
    explanation: "Tone 1 [55] stays steady and high without rising or falling.",
  },
  "zh-hsk0-02": {
    prompt: "What does '你好 (nǐ hǎo)' mean?",
    options: ["Goodbye", "Thank you", "Hello", "Sorry"],
    correctIndex: 2,
    explanation: "'你好' is the standard greeting for 'Hello'.",
  },
  "vi-a0-01": {
    prompt: "Which tone mark on 'mạ' produces the low-glottal 'nặng' tone?",
    options: ["Dot below (mạ)", "Acute accent (má)", "Grave accent (mà)", "Tilde (mã)"],
    correctIndex: 0,
    explanation: "'mạ' (thanh nặng) has a dot below the vowel and drops sharply.",
  },
  "vi-a0-02": {
    prompt: "How do you say 'Hello' politely in Vietnamese?",
    options: ["Tạm biệt", "Xin chào", "Cảm ơn", "Xin lỗi"],
    correctIndex: 1,
    explanation: "'Xin chào' is the standard polite greeting in Vietnamese.",
  },
  "vi-a0-03": {
    prompt: "Complete the self-introduction: 'Tôi ___ là Minh.' (My name is Minh.)",
    options: ["nhà", "tên", "người", "bạn"],
    correctIndex: 1,
    explanation: "'Tôi tên là ...' means 'My name is ...'.",
  },
  "vi-a0-04": {
    prompt: "What does 'hôm nay' mean?",
    options: ["Yesterday", "Tomorrow", "Today", "Next week"],
    correctIndex: 2,
    explanation: "'hôm nay' means 'today' ('hôm qua' is yesterday, 'ngày mai' is tomorrow).",
  },
  "vi-a0-05": {
    prompt: "Which polite phrase starts an order for phở or coffee?",
    options: ["Cho tôi...", "Đi thẳng...", "Không sao...", "Tạm biệt..."],
    correctIndex: 0,
    explanation: "'Cho tôi...' ('Please give me...') is used when ordering food or drinks.",
  },
  "vi-a0-06": {
    prompt: "How do you say 'turn right' when asking for directions?",
    options: ["Đi thẳng", "Rẽ trái", "Rẽ phải", "Quay lại"],
    correctIndex: 2,
    explanation: "'rẽ phải' means turn right, while 'rẽ trái' means turn left.",
  },
  "vi-a0-07": {
    prompt: "What does 'Bao nhiêu tiền?' ask when shopping?",
    options: ["Where is it?", "What time is it?", "How much does it cost?", "Who are you?"],
    correctIndex: 2,
    explanation: "'Bao nhiêu tiền?' asks for the price of an item.",
  },
  "vi-a0-08": {
    prompt: "Which Vietnamese word means 'family'?",
    options: ["Bạn bè", "Gia đình", "Trường học", "Công việc"],
    correctIndex: 1,
    explanation: "'gia đình' means 'family'.",
  },
  "vi-a0-09": {
    prompt: "What does 'thức dậy' mean in daily routines?",
    options: ["Go to sleep", "Wake up", "Eat lunch", "Go to work"],
    correctIndex: 1,
    explanation: "'thức dậy' means 'wake up'.",
  },
  "vi-a0-10": {
    prompt: "What polite phrase calls for urgent help in Vietnamese?",
    options: ["Giúp tôi với!", "Chúc ngon miệng!", "Hẹn gặp lại!", "Không có gì!"],
    correctIndex: 0,
    explanation: "'Giúp tôi với!' means 'Help me please!' in urgent situations.",
  },
};

function localizedTitle(title: Record<string, string>, locale: Locale): string {
  return (
    title[locale]?.trim() ||
    title.en?.trim() ||
    title.vi?.trim() ||
    title.zh?.trim() ||
    "Lesson"
  );
}

function localizedSkill(skill: string, locale: Locale): string {
  const map: Record<string, Record<Locale, string>> = {
    listening: { vi: "Nghe", en: "Listening", zh: "听力" },
    reading: { vi: "Đọc hiểu", en: "Reading", zh: "阅读" },
    speaking: { vi: "Nói", en: "Speaking", zh: "口语" },
    typing: { vi: "Gõ & Chính tả", en: "Typing", zh: "打字" },
    handwriting: { vi: "Viết tay", en: "Handwriting", zh: "手写" },
  };
  return map[skill]?.[locale] ?? skill;
}

export function buildMiniQuizForLessons(
  pair: readonly LessonSummary[],
  locale: Locale,
  checkpointIndex: number,
): MiniQuizQuestion[] {
  if (pair.length === 0) return [];
  const first = pair[0]!;
  const second = pair[1] ?? first;
  const firstTitle = localizedTitle(first.title, locale);
  const secondTitle = localizedTitle(second.title, locale);

  const questions: MiniQuizQuestion[] = [];

  for (const lesson of pair) {
    const drill = A0_DRILL_BANK[lesson.id];
    if (drill) {
      questions.push({ id: `mq-${checkpointIndex}-${lesson.id}`, ...drill });
    }
  }

  const skillPrompt =
    locale === "vi"
      ? `Bài "${firstTitle}" tập trung rèn kỹ năng nào chính?`
      : locale === "zh"
        ? `课程《${firstTitle}》重点训练哪项核心技能？`
        : `Which primary skill does "${firstTitle}" focus on?`;
  const allSkills = ["listening", "reading", "speaking", "typing"] as const;
  const firstSkillIdx = Math.max(
    0,
    allSkills.indexOf(first.skill as (typeof allSkills)[number]),
  );
  const resolvedSkillOptions = allSkills.map((s) => localizedSkill(s, locale));
  if (!allSkills.includes(first.skill as (typeof allSkills)[number])) {
    resolvedSkillOptions[0] = localizedSkill(first.skill, locale);
  }
  questions.push({
    id: `mq-${checkpointIndex}-skill`,
    prompt: skillPrompt,
    options: resolvedSkillOptions,
    correctIndex: allSkills.includes(first.skill as (typeof allSkills)[number])
      ? firstSkillIdx
      : 0,
    explanation:
      locale === "vi"
        ? `Kỹ năng trọng tâm của bài này là ${localizedSkill(first.skill, locale)}.`
        : locale === "zh"
          ? `本课的核心技能是${localizedSkill(first.skill, locale)}。`
          : `The core skill of this lesson is ${localizedSkill(first.skill, locale)}.`,
  });

  if (second.id !== first.id) {
    const orderPrompt =
      locale === "vi"
        ? `Sau khi hoàn thành "${firstTitle}", bài học tiếp theo ngay sau đó là gì?`
        : locale === "zh"
          ? `学完《${firstTitle}》后，紧接着的下一课是哪一课？`
          : `After "${firstTitle}", which lesson comes immediately next?`;
    const distractors = [
      locale === "vi" ? "Ôn tập nâng cao cuối khóa" : locale === "zh" ? "课程末综合复习" : "Final Advanced Review",
      locale === "vi" ? "Bài kiểm tra tổng kết C1" : locale === "zh" ? "C1 综合能力测试" : "C1 Comprehensive Test",
      locale === "vi" ? "Tự chọn ngoài lộ trình" : locale === "zh" ? "路线外选修扩展" : "Optional Free Study",
    ];
    const correctSlot = checkpointIndex % 4;
    const opts = [...distractors];
    opts.splice(correctSlot, 0, secondTitle);
    questions.push({
      id: `mq-${checkpointIndex}-order`,
      prompt: orderPrompt,
      options: opts.slice(0, 4),
      correctIndex: correctSlot,
      explanation: `${secondTitle} (#${second.position})`,
    });
  }

  return questions.slice(0, 4);
}
