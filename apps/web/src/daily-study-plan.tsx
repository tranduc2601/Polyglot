import { useState, useMemo, useEffect, useRef, useContext } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import type { StudyPlan, StudyPlanEnrollment } from "../../../packages/contracts/study-plan.js";
import { scheduleFsrs5Review, type FsrsScheduleResult } from "../../../packages/contracts/fsrs-engine.js";
import { AppContext, useApp } from "./context.js";
import { ApiError, useData, reviewSrsCard, undoSrsReview, setSrsCardState, completeAdaptiveDailySession, type DisplayError } from "./api.js";
import type { SrsCard as PersistentSrsCard, SrsDeck, SrsRating, SrsReview } from "../../../packages/contracts/srs.js";
import type { AdaptiveDailySessionPayload } from "../../../packages/contracts/adaptive-session.js";
import { createMinedCard, upsertMinedCard } from "../../../packages/contracts/sentence-mining.js";
import { readMinedCards, saveMinedCards } from "./click-to-mine.js";
import { text } from "./i18n.js";
import { unitCopy } from "./unit-copy.js";
import { Alert, Badge, LoadState, Empty, PageHeader } from "./ui.js";
import { checkpointCopy } from "./checkpoint-copy.js";
import { DialogueLine, playDialogueSpeech, stripSpeakerLabelsForSpeech } from "./dialogue-speech.js";
import { AppIcon } from "./app-icons.js";
import { LivingFlameEffect } from "./living-flame-effect.js";
import { FsrsRetentionPanel } from "./fsrs-retention-panel.js";
import { selectMicroSessionCards } from "./offline-srs-queue.js";

const copy = {
  en: {
    title: "Today's study suggestions",
    intro:
      "Review earlier mistakes, then continue at your reading placement. You choose what to practise.",
    recent: "Latest 20 enrolled courses",
    retry: "Try again",
    empty: "Select an enrolled course above or open Courses to begin placement.",
    placement: "Complete placement before choosing a starting lesson.",
    start: "Open placement",
    review: "Optional review",
    next: "Next lesson",
    course: "Suggested course",
    unavailable:
      "No published course currently matches your placement. You can choose optional revision.",
    complete:
      "All lessons in this course are complete. You can revisit any lesson.",
    weak: "Diagnostic skills to practise",
    note: "These are aggregate placement scores, not current proficiency or speaking scores.",
    reading: "Reading",
    typing: "Typing",
    listening: "Listening",
    speaking: "Speaking",
    writing: "Writing",
    placementRecsTitle: "Priority focus from placement",
    priorityPractice: "Priority",
    mistakes: "recorded mistakes",
    questions: "review questions",
    preferences: "Choose lessons",
  },
  vi: {
    title: "Gợi ý học hôm nay",
    intro:
      "Ôn lỗi trước đây rồi học tiếp theo trình độ đọc đầu vào. Bạn tự chọn nội dung luyện.",
    recent: "20 khóa đăng ký gần nhất",
    retry: "Thử lại",
    empty: "Chọn khóa đã đăng ký hoặc mở mục Khóa học để bắt đầu kiểm tra đầu vào.",
    placement: "Hoàn thành đầu vào trước khi chọn bài bắt đầu.",
    start: "Mở kiểm tra đầu vào",
    review: "Ôn tùy chọn",
    next: "Bài tiếp theo",
    course: "Khóa gợi ý",
    unavailable:
      "Chưa có khóa đã xuất bản phù hợp đầu vào. Bạn có thể chọn ôn bài cũ.",
    complete:
      "Đã hoàn thành các bài trong khóa này. Bạn có thể mở lại bất kỳ bài nào.",
    weak: "Kỹ năng cần luyện theo đầu vào",
    note: "Đây là điểm tổng hợp từ kiểm tra đầu vào, không là trình độ hiện tại hay điểm nói.",
    reading: "Đọc",
    typing: "Gõ",
    listening: "Nghe hiểu",
    speaking: "Phản xạ Nói",
    writing: "Viết & Cấu trúc",
    placementRecsTitle: "Ưu tiên ôn luyện từ Đánh giá đầu vào",
    priorityPractice: "Ưu tiên luyện",
    mistakes: "lỗi đã ghi",
    questions: "câu cần ôn",
    preferences: "Chọn bài",
  },
  zh: {
    title: "今日学习建议",
    intro: "先复习以前的错误，再按阅读分级继续学习。练习内容由你选择。",
    recent: "最近报名的20门课程",
    retry: "重试",
    empty: "请在上方选择课程或前往课程目录开始分级测试。",
    placement: "请先完成分级测试，再选择起点课程。",
    start: "打开分级测试",
    review: "自选复习",
    next: "下一课",
    course: "建议课程",
    unavailable: "目前没有符合分级结果的已发布课程。你可以自选复习。",
    complete: "本课程各课已完成。你可以重新学习任何一课。",
    weak: "分级测试中需要练习的技能",
    note: "这些是分级测试综合分数，不代表当前熟练度或口语成绩。",
    reading: "阅读",
    typing: "打字",
    listening: "听力理解",
    speaking: "口语反应",
    writing: "书写与结构",
    placementRecsTitle: "入学评测强化建议",
    priorityPractice: "优先强化",
    mistakes: "已记录的错误",
    questions: "复习题目",
    preferences: "选择课程内容",
  },
};

const srsCopy = {
  vi: {
    widgetEyebrow: "KHỞI ĐỘNG 60S",
    widgetTitle: "Khởi Động Trí Nhớ 60 Giây (Quick SRS & Word Reflex)",
    widgetDesc: "Lật thẻ ghi nhớ ngắt quãng (SRS 3D) và ghép câu phản xạ nhanh để kích hoạt tư duy ngôn ngữ đầu ngày.",
    tabFlashcards: "Thẻ Nhớ SRS (Flip)",
    tabReflex: "Ghép Câu Phản Xạ (60s)",
    cardOf: "Thẻ",
    tapToFlip: "Chạm hoặc bấm Space để xem nghĩa & phiên âm",
    tapToBack: "Chạm để quay lại mặt trước",
    listenPronunciation: "Nghe phát âm",
    ratingTitle: "Đánh giá mức độ nhớ của bạn:",
    again: "Lại",
    againSub: "< 1 phút",
    forgot: "Quên",
    forgotSub: "lặp lại",
    hard: "Khó",
    hardSub: "Ôn sớm",
    good: "Nhớ tốt",
    goodSub: "Đúng hạn",
    easy: "Rất dễ",
    easySub: "Giãn dài",
    autoAudioLabel: "Tự phát âm",
    cramLabel: "Ôn tổng hợp (Cram)",
    undoLabel: "Hoàn tác (Z)",
    buryLabel: "Ẩn hôm nay",
    suspendLabel: "Tạm dừng thẻ",
    leechBadge: "Thẻ hay quên",
    filterAll: "Tất cả",
    filterDue: "Đến hạn",
    filterMined: "Đã lưu câu",
    filterHanzi: "Chữ Hán",
    reDrillBtn: "Ôn lại thẻ khó/quên",
    roundComplete: "Hoàn Thành Khởi Động Trí Nhớ!",
    roundCompleteDesc: "Bạn đã kích hoạt xuất sắc toàn bộ thẻ nhớ của bài hôm nay.",
    reviewedCards: "Số thẻ đã ôn",
    masteryRate: "Tỷ lệ thuộc lòng",
    restartBtn: "Ôn lại đợt này",
    switchReflexBtn: "Thử thách Ghép câu 60s",
    reflexTitle: "Thử Thách Ghép Câu Phản Xạ",
    reflexTargetLabel: "Nghĩa cần dịch:",
    reflexSlotPlaceholder: "Chạm các từ bên dưới để ghép vào đây...",
    checkBtn: "Kiểm tra",
    clearBtn: "Làm lại câu",
    correctMsg: "Chính xác! +10 điểm phản xạ",
    wrongMsg: "Chưa đúng thứ tự, hãy thử sắp xếp lại nhé!",
    scoreLabel: "Điểm phản xạ:",
    timeLeft: "Thời gian còn:",
    reflexComplete: "Hoàn Thành Thử Thách Ghép Câu!",
    finalScore: "Điểm chung cuộc:",
    playAgain: "Chơi lại",
    courseSelectorLabel: "Khóa học:",
    categoryHanzi: "Chữ Hán",
    categoryVocab: "Từ vựng",
    categoryIdiom: "Thành ngữ",
  },
  en: {
    widgetEyebrow: "60S WARM-UP",
    widgetTitle: "60-Second Memory Warm-up (Quick SRS & Word Reflex)",
    widgetDesc: "Spaced repetition 3D flashcard flip and rapid sentence builder to activate language reflexes.",
    tabFlashcards: "SRS Flashcards (Flip)",
    tabReflex: "Word Reflex (60s)",
    cardOf: "Card",
    tapToFlip: "Tap or press Space to see meaning & pronunciation",
    tapToBack: "Tap to flip back to front",
    listenPronunciation: "Listen",
    ratingTitle: "Rate your recall quality:",
    again: "Again",
    againSub: "Reset",
    forgot: "Forgot",
    forgotSub: "repeat",
    hard: "Hard",
    hardSub: "Shorter gap",
    good: "Good",
    goodSub: "FSRS schedule",
    easy: "Easy",
    easySub: "Bonus interval",
    autoAudioLabel: "Auto audio",
    cramLabel: "Cram all",
    undoLabel: "Undo (Z)",
    buryLabel: "Bury today",
    suspendLabel: "Suspend",
    leechBadge: "Leech",
    filterAll: "All",
    filterDue: "Due",
    filterMined: "Mined",
    filterHanzi: "Hanzi",
    reDrillBtn: "Re-drill missed",
    roundComplete: "Memory Warm-up Complete!",
    roundCompleteDesc: "You have successfully activated all memory cards for today's lesson.",
    reviewedCards: "Cards reviewed",
    masteryRate: "Mastery rate",
    restartBtn: "Review again",
    switchReflexBtn: "Try 60s Word Reflex",
    reflexTitle: "Sentence Reflex Challenge",
    reflexTargetLabel: "Target meaning:",
    reflexSlotPlaceholder: "Tap words below to assemble sentence...",
    checkBtn: "Check",
    clearBtn: "Clear",
    correctMsg: "Spot on! +10 reflex points",
    wrongMsg: "Incorrect order, try re-arranging!",
    scoreLabel: "Reflex score:",
    timeLeft: "Time left:",
    reflexComplete: "Sentence Reflex Challenge Finished!",
    finalScore: "Final score:",
    playAgain: "Play again",
    courseSelectorLabel: "Course:",
    categoryHanzi: "Hanzi Character",
    categoryVocab: "Vocabulary",
    categoryIdiom: "Common Idiom",
  },
  zh: {
    widgetEyebrow: "60秒记忆热身",
    widgetTitle: "60秒记忆热身 (SRS 闪卡与词汇速记)",
    widgetDesc: "利用间隔重复 (SRS) 3D 翻转卡片与快速组句，唤醒每日语言肌肉记忆。",
    tabFlashcards: "SRS 翻转闪卡",
    tabReflex: "60秒语序速拼",
    cardOf: "卡片",
    tapToFlip: "点击或按空格键查看释义与发音",
    tapToBack: "点击返回正面",
    listenPronunciation: "朗读发音",
    ratingTitle: "评估你的记忆掌握度：",
    again: "重来",
    againSub: "重新记忆",
    forgot: "忘记",
    forgotSub: "重新复习",
    hard: "困难",
    hardSub: "缩短间隔",
    good: "记得",
    goodSub: "标准间隔",
    easy: "轻松",
    easySub: "延长间隔",
    autoAudioLabel: "自动朗读",
    cramLabel: "考前突击 (Cram)",
    undoLabel: "撤销 (Z)",
    buryLabel: "今日延后",
    suspendLabel: "暂停卡片",
    leechBadge: "难点卡",
    filterAll: "全部",
    filterDue: "到期",
    filterMined: "采词本",
    filterHanzi: "汉字",
    reDrillBtn: "重练遗忘/困难卡",
    roundComplete: "记忆热身顺利达成！",
    roundCompleteDesc: "你已成功激活今日课程的核心记忆卡片。",
    reviewedCards: "已复习卡片",
    masteryRate: "牢记率",
    restartBtn: "再次热身",
    switchReflexBtn: "挑战60秒语序速拼",
    reflexTitle: "语序速拼反应挑战",
    reflexTargetLabel: "目标释义：",
    reflexSlotPlaceholder: "点击下方词块组装完整句子...",
    checkBtn: "提交验证",
    clearBtn: "清空重选",
    correctMsg: "拼答正确！+10 反射积分",
    wrongMsg: "语序尚未正确，请重新排列！",
    scoreLabel: "反射得分：",
    timeLeft: "剩余时间：",
    reflexComplete: "语序速拼挑战完成！",
    finalScore: "最终得分：",
    playAgain: "再玩一次",
    courseSelectorLabel: "复习课程：",
    categoryHanzi: "汉字字形",
    categoryVocab: "核心词汇",
    categoryIdiom: "常用成语",
  },
};

interface SrsCard extends PersistentSrsCard {
  id: string;
  term: string;
  pinyin?: string;
  meaning: Record<string, string>;
  example: string;
  exampleTranslation: Record<string, string>;
  category: "hanzi" | "vocab" | "idiom";
  source?: "server" | "mined";
  fsrsState?: FsrsScheduleResult;
}

interface ReflexChallenge {
  id: string;
  targetMeaning: Record<string, string>;
  correctTokens: string[];
  bank: string[];
}

function readLocalMinedFsrsMap(userId: string): Record<string, FsrsScheduleResult> {
  try {
    const raw = localStorage.getItem(`polyglot.mined-fsrs.${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, FsrsScheduleResult>) : {};
  } catch {
    return {};
  }
}

function writeLocalMinedFsrsEntry(userId: string, cardId: string, result: FsrsScheduleResult) {
  try {
    const current = readLocalMinedFsrsMap(userId);
    localStorage.setItem(
      `polyglot.mined-fsrs.${userId}`,
      JSON.stringify({ ...current, [cardId]: result }),
    );
  } catch {
    /* Ignore localStorage failures cleanly. */
  }
}

function findLessonExample(
  term: string,
  lesson: Lesson | undefined | null,
): { example: string; exampleTranslation: Record<string, string> } {
  if (!term || !lesson) return { example: "", exampleTranslation: {} };
  const needle = term.trim().toLowerCase();
  for (const tp of lesson.unit?.teachingPoints ?? []) {
    for (const ex of tp.examples ?? []) {
      if (ex.text.toLowerCase().includes(needle)) {
        return { example: ex.text, exampleTranslation: ex.translation };
      }
    }
  }
  const sentences = (lesson.text || "")
    .split(/(?<=[。！？!?\.])\s*|\n+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const hit = sentences.find((s) => s.toLowerCase().includes(needle));
  if (hit) {
    return {
      example: hit,
      exampleTranslation: lesson.unit?.readingTranslation ?? {},
    };
  }
  return { example: "", exampleTranslation: {} };
}

function tokenizeReflexSentence(sentence: string, lang: string): string[] {
  const cleaned = sentence.trim().replace(/[。！？.!?]+$/u, "");
  if (!cleaned) return [];
  if (lang === "zh") {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
      return [...segmenter.segment(cleaned)]
        .filter((part) => part.isWordLike)
        .map((part) => part.segment.trim())
        .filter(Boolean);
    }
    return [...cleaned].filter((ch) => !/[\s，,、；;：:]/u.test(ch));
  }
  return cleaned
    .split(/\s+/)
    .map((tok) => tok.replace(/^[,;:]+|[,;:]+$/g, ""))
    .filter(Boolean);
}

function scrambleDeterministic(tokens: readonly string[]): string[] {
  return [...tokens]
    .map((tok, idx) => ({ tok, key: `${(idx * 7 + tok.length * 13) % 29}:${tok}` }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((item) => item.tok);
}

function buildLessonReflexChallenges(
  lesson: Lesson | undefined | null,
  activeLang: string,
): ReflexChallenge[] {
  if (!lesson) return [];
  const candidates: { id: string; text: string; translation: Record<string, string> }[] = [];

  for (const tp of lesson.unit?.teachingPoints ?? []) {
    for (const ex of tp.examples ?? []) {
      if (ex.text) {
        candidates.push({
          id: `ex-${candidates.length + 1}`,
          text: ex.text,
          translation: ex.translation,
        });
      }
    }
  }

  const readingLines = (lesson.text || "")
    .split(/(?<=[。！？!?\.])\s*|\n+/u)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 2);
  for (const line of readingLines) {
    candidates.push({
      id: `txt-${candidates.length + 1}`,
      text: line,
      translation: lesson.unit?.readingTranslation ?? { [activeLang]: line },
    });
  }

  const built: ReflexChallenge[] = [];
  const vocabDistractors = (lesson.vocabulary ?? []).map((v) => v.term.trim()).filter(Boolean);

  for (const cand of candidates) {
    if (built.length >= 3) break;
    const tokens = tokenizeReflexSentence(cand.text, activeLang);
    if (tokens.length < 3 || tokens.length > 8) continue;
    const tokenSet = new Set(tokens.map((t) => t.toLowerCase()));
    const distractors = vocabDistractors
      .filter((w) => !tokenSet.has(w.toLowerCase()))
      .slice(0, 2);
    built.push({
      id: `${lesson.id}-${cand.id}`,
      targetMeaning: cand.translation,
      correctTokens: tokens,
      bank: scrambleDeterministic([...tokens, ...distractors]),
    });
  }
  return built;
}

function playSrsSpeech(phrase: string, targetLang: string) {
  playDialogueSpeech(phrase, targetLang);
}

interface QuickSrsWarmupProps {
  enrollments: StudyPlanEnrollment[];
  locale: "vi" | "en" | "zh";
  revision?: number;
}

function QuickSrsWarmup(props: QuickSrsWarmupProps) {
  const ready = props.enrollments.filter(enrollment => !["placement-required", "course-access-required", "course-unavailable"].includes(enrollment.status));
  return ready.length ? <ReadyQuickSrsWarmup {...props} enrollments={ready} /> : null;
}

function ReadyQuickSrsWarmup({ enrollments, locale, revision = 0 }: QuickSrsWarmupProps) {
  const c = srsCopy[locale];
  const appCtx = useContext(AppContext);
  const [mode, setMode] = useState<"flashcards" | "reflex">("flashcards");
  
  // Selected course enrollment
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>(
    enrollments[0]?.enrollmentId || ""
  );

  const selectedEnrollment = useMemo(() => {
    return enrollments.find((e) => e.enrollmentId === selectedEnrollmentId) || enrollments[0];
  }, [enrollments, selectedEnrollmentId]);

  const activeLang = selectedEnrollment?.language || "zh";
  const activeLessonId =
    selectedEnrollment?.review?.[0]?.id ?? selectedEnrollment?.next?.id ?? "";
  const activeLessonState = useData<Lesson>(
    activeLessonId ? `/lessons/${encodeURIComponent(activeLessonId)}` : "",
    revision,
  );
  const currentUserId = appCtx?.user?.id || "guest";

  const [deckRevision, setDeckRevision] = useState(0);
  const [microCardIds, setMicroCardIds] = useState<string[] | null>(null);
  const [deckFilter, setDeckFilter] = useState<"all" | "due" | "mined" | "hanzi">("all");
  const [cramMode, setCramMode] = useState(false);
  const [reDrillIds, setReDrillIds] = useState<string[] | null>(null);
  const [canUndoLocal, setCanUndoLocal] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(() => {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem("polyglot.srs.autoplay") === "1";
    } catch {
      return false;
    }
  });
  const deckState = useData<SrsDeck>(
    selectedEnrollment?.courseId
      ? `/srs/deck?courseId=${encodeURIComponent(selectedEnrollment.courseId)}&limit=${cramMode ? 30 : 12}${cramMode ? "&cram=1" : ""}`
      : "",
    revision + deckRevision,
  );
  const cards: SrsCard[] = useMemo(() => {
    const raw = (deckState.data?.items ?? [])
      .filter(item => item.courseId === selectedEnrollment?.courseId);
    const serverCards: SrsCard[] = raw.map(item => {
      const ctx = findLessonExample(item.term, activeLessonState.data);
      return {
        ...item,
        id: item.itemId,
        example: ctx.example,
        exampleTranslation: ctx.exampleTranslation,
        category: item.language === "zh" ? "hanzi" : "vocab",
        source: "server",
      };
    });
    const minedFsrs = readLocalMinedFsrsMap(currentUserId);
    const nowMs = Date.now();
    const dueMined: SrsCard[] = deckState.data
      ? readMinedCards(currentUserId)
          .filter(m => m.language === activeLang)
          .filter(m => {
            if (cramMode) return true;
            const sched = minedFsrs[m.id];
            return !sched || Date.parse(sched.dueAt) <= nowMs;
          })
          .map(m => {
            const sched = minedFsrs[m.id];
            const meaning: Record<string, string> = {};
            if (m.meaningVi) meaning.vi = m.meaningVi;
            if (m.meaningEn) meaning.en = m.meaningEn;
            if (!meaning.vi && !meaning.en) meaning[locale] = m.term;
            return {
              itemId: m.id,
              id: m.id,
              courseId: selectedEnrollment?.courseId || m.language,
              lessonId: activeLessonId || m.language,
              lessonVersion: 1,
              language: m.language,
              term: m.term,
              meaning,
              example: m.sentence,
              exampleTranslation: {},
              intervalDays: sched?.intervalDays ?? 0,
              stability: sched?.stability ?? 0,
              difficulty: sched?.difficulty ?? 5,
              dueAt: sched?.dueAt ?? m.createdAt,
              reviewCount: sched?.reviewCount ?? 0,
              algorithm: "fsrs-lite-v1",
              category: m.language === "zh" ? "hanzi" : "vocab",
              source: "mined",
              fsrsState: sched,
            };
          })
      : [];
    let combined = [...serverCards, ...dueMined];
    if (deckFilter === "due") {
      combined = combined.filter((item) => Date.parse(item.dueAt) <= nowMs || item.reviewCount === 0);
    } else if (deckFilter === "mined") {
      combined = combined.filter((item) => item.source === "mined");
    } else if (deckFilter === "hanzi") {
      combined = combined.filter((item) => item.category === "hanzi");
    }
    if (reDrillIds && reDrillIds.length > 0) {
      const subset = combined.filter((item) => reDrillIds.includes(item.itemId));
      if (subset.length > 0) return subset;
    }
    const filtered = microCardIds
      ? combined.filter(item => microCardIds.includes(item.itemId))
      : combined;
    return filtered.length > 0 ? filtered : combined;
  }, [
    deckState.data,
    selectedEnrollment?.courseId,
    microCardIds,
    reDrillIds,
    deckFilter,
    cramMode,
    activeLessonState.data,
    activeLang,
    activeLessonId,
    currentUserId,
    locale,
  ]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<DisplayError>("");
  const pendingReview = useRef<SrsReview | null>(null);
  const saveLock = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  // Flashcards state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [ratings, setRatings] = useState<Record<string, SrsRating>>({});
  const [isComplete, setIsComplete] = useState(false);

  // Word Reflex Mini-game state (lesson-driven with fixed defaults fallback)
  const reflexChallenges: ReflexChallenge[] = useMemo(() => {
    const fromLesson = buildLessonReflexChallenges(activeLessonState.data, activeLang);
    if (fromLesson.length > 0) return fromLesson;
    if (activeLang === "zh") {
      return [
        {
          id: "zh-ref-1",
          targetMeaning: {
            vi: "Tôi rất vui khi được làm quen với bạn.",
            en: "I am very pleased to meet you.",
            zh: "我很高兴能够认识你。",
          },
          correctTokens: ["我", "很高兴", "认识", "你"],
          bank: ["认识", "他", "我", "你", "常常", "很高兴"],
        },
        {
          id: "zh-ref-2",
          targetMeaning: {
            vi: "Chúng tôi nỗ lực học tập chăm chỉ mỗi ngày.",
            en: "We study diligently and make progress every day.",
            zh: "我们每天都在认真努力学习。",
          },
          correctTokens: ["我们", "每天", "都在", "努力", "学习"],
          bank: ["昨天", "每天", "学习", "我们", "都在", "努力", "已经"],
        },
        {
          id: "zh-ref-3",
          targetMeaning: {
            vi: "Kiên trì luyện tập sẽ đem lại tiến bộ.",
            en: "Daily practice brings steady progress.",
            zh: "坚持每天练习就会取得进步。",
          },
          correctTokens: ["坚持", "练习", "就会", "取得", "进步"],
          bank: ["放弃", "进步", "练习", "就会", "坚持", "取得", "可能"],
        },
      ];
    }
    if (activeLang === "vi") {
      return [
        {
          id: "vi-ref-1",
          targetMeaning: {
            vi: "Cho tôi một ly cà phê sữa đá nhé.",
            en: "Please give me one iced milk coffee.",
            zh: "请给我一杯冰奶咖啡。",
          },
          correctTokens: ["Cho", "tôi", "một", "ly", "cà", "phê"],
          bank: ["ly", "Cho", "không", "tôi", "phê", "một", "cà"],
        },
        {
          id: "vi-ref-2",
          targetMeaning: {
            vi: "Hôm nay trời đẹp và rất mát mẻ.",
            en: "Today the weather is nice and very cool.",
            zh: "今天天气很好而且很凉爽。",
          },
          correctTokens: ["Hôm", "nay", "trời", "rất", "mát", "mẻ"],
          bank: ["mát", "Hôm", "hôm", "rất", "mẻ", "nay", "trời"],
        },
        {
          id: "vi-ref-3",
          targetMeaning: {
            vi: "Xin chào, rất vui được làm quen bạn.",
            en: "Hello, nice to get to know you.",
            zh: "你好，很高兴认识你。",
          },
          correctTokens: ["Xin", "chào", "rất", "vui", "gặp", "bạn"],
          bank: ["vui", "Xin", "quên", "chào", "bạn", "gặp", "rất"],
        },
      ];
    }
    return [
      {
        id: "en-ref-1",
        targetMeaning: {
          vi: "Sự kiên trì là chìa khóa của thành công.",
          en: "Perseverance is the key to success.",
          zh: "坚持不懈是成功的关键。",
        },
        correctTokens: ["Perseverance", "is", "the", "key", "to", "success"],
        bank: ["key", "Perseverance", "doubt", "is", "success", "the", "to", "always"],
      },
      {
        id: "en-ref-2",
        targetMeaning: {
          vi: "Luyện tập mỗi ngày giúp bạn nói lưu loát.",
          en: "Daily practice leads to natural fluency.",
          zh: "每日练习能带来自然的流利度。",
        },
        correctTokens: ["Daily", "practice", "leads", "to", "natural", "fluency"],
        bank: ["practice", "Daily", "never", "fluency", "leads", "natural", "to"],
      },
      {
        id: "en-ref-3",
        targetMeaning: {
          vi: "Hãy lắng nghe cẩn thận trước khi trả lời.",
          en: "Listen carefully before you answer.",
          zh: "在回答之前请先仔细倾听。",
        },
        correctTokens: ["Listen", "carefully", "before", "you", "answer"],
        bank: ["before", "Listen", "hurry", "carefully", "answer", "you"],
      },
    ];
  }, [activeLang, activeLessonState.data]);

  const [reflexIndex, setReflexIndex] = useState(0);
  const fallbackReflex: ReflexChallenge = reflexChallenges[0]!;
  const currentReflex: ReflexChallenge = reflexChallenges[reflexIndex] || fallbackReflex;
  const [placedWords, setPlacedWords] = useState<string[]>([]);
  const [bankWords, setBankWords] = useState<string[]>(currentReflex.bank);
  const [reflexScore, setReflexScore] = useState(0);
  const [reflexStatus, setReflexStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [timer, setTimer] = useState(60);
  const [timerActive, setTimerActive] = useState(true);
  const [reflexComplete, setReflexComplete] = useState(false);

  // Sync bank whenever reflex challenge changes
  useEffect(() => {
    if (currentReflex) {
      setPlacedWords([]);
      setBankWords(currentReflex.bank);
      setReflexStatus("idle");
    }
  }, [reflexIndex, currentReflex]);

  // 60-Second Countdown Timer
  useEffect(() => {
    if (mode !== "reflex" || reflexComplete || !timerActive) return;
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setReflexComplete(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [mode, reflexComplete, timerActive]);

  // Keyboard navigation for 3D card (prevent scroll; flip handled by window listener)
  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
    }
  };

  const toggleAutoPlayAudio = () => {
    setAutoPlayAudio((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("polyglot.srs.autoplay", next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  const rateCard = async (rating: SrsRating) => {
    const item = cards[currentIndex];
    if (!item || saveLock.current) return;
    const futureCramPreview = cramMode && item.reviewCount > 0 && Date.parse(item.dueAt) > Date.now();
    if (item.source === "mined" || futureCramPreview) {
      if (item.source === "mined") {
        const elapsedDays = item.fsrsState
          ? Math.max(0, (Date.now() - Date.parse(item.dueAt)) / 86_400_000 + item.intervalDays)
          : 0;
        const nextSched = scheduleFsrs5Review(item, rating, elapsedDays, new Date());
        writeLocalMinedFsrsEntry(currentUserId, item.itemId, nextSched);
      }
      setRatings(prev => ({ ...prev, [item.itemId]: rating }));
      setIsFlipped(false);
      if (currentIndex + 1 < cards.length) setCurrentIndex(currentIndex + 1);
      else setIsComplete(true);
      return;
    }
    const command = pendingReview.current ??= {
      itemId: item.itemId, courseId: item.courseId, lessonId: item.lessonId,
      rating,
      requestId: crypto.randomUUID(),
    };
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    try {
      await reviewSrsCard(command);
      if (!mounted.current) return;
      pendingReview.current = null;
      setCanUndoLocal(true);
      setActionNotice(null);
      setRatings(prev => ({ ...prev, [item.itemId]: rating }));
      setIsFlipped(false);
      if (currentIndex + 1 < cards.length) setCurrentIndex(currentIndex + 1);
      else setIsComplete(true);
      window.dispatchEvent(new Event("polyglot:review-change"));
    } catch (error) {
      if (mounted.current) {
        if (error instanceof ApiError && ["SRS_NOT_DUE", "SRS_ITEM_NOT_FOUND", "COURSE_ACCESS_REQUIRED", "ENROLLMENT_REQUIRED"].includes(error.code)) {
          pendingReview.current = null;
          setCurrentIndex(0);
          setIsFlipped(false);
          setDeckRevision(value => value + 1);
          window.dispatchEvent(new Event("polyglot:review-change"));
        } else setSaveError(error as Error);
      }
    } finally {
      saveLock.current = false;
      if (mounted.current) setSaving(false);
    }
  };

  const handleUndo = async () => {
    if (saveLock.current || !(canUndoLocal || deckState.data?.canUndo)) return;
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    try {
      await undoSrsReview();
      if (!mounted.current) return;
      setCanUndoLocal(false);
      setIsComplete(false);
      setIsFlipped(false);
      setCurrentIndex((prev) => Math.max(0, prev - 1));
      setDeckRevision((v) => v + 1);
      setActionNotice(c.undoLabel);
      window.dispatchEvent(new Event("polyglot:review-change"));
    } catch (error) {
      if (mounted.current) setSaveError(error as Error);
    } finally {
      saveLock.current = false;
      if (mounted.current) setSaving(false);
    }
  };

  const handleCardLifecycle = async (nextState: "buried" | "suspended") => {
    const item = cards[currentIndex];
    if (!item || item.source === "mined" || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    try {
      await setSrsCardState(item.itemId, nextState);
      if (!mounted.current) return;
      setIsFlipped(false);
      setDeckRevision((v) => v + 1);
      setActionNotice(nextState === "buried" ? c.buryLabel : c.suspendLabel);
    } catch (error) {
      if (mounted.current) setSaveError(error as Error);
    } finally {
      saveLock.current = false;
      if (mounted.current) setSaving(false);
    }
  };

  const restartFlashcards = () => {
    setReDrillIds(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setRatings({});
    setIsComplete(false);
    setDeckRevision(value => value + 1);
  };

  const currentCard = cards[currentIndex];

  const handleTileClick = (word: string, index: number) => {
    setBankWords((prev) => prev.filter((_, i) => i !== index));
    setPlacedWords((prev) => [...prev, word]);
    setReflexStatus("idle");
  };

  const handlePlacedTileClick = (word: string, index: number) => {
    setPlacedWords((prev) => prev.filter((_, i) => i !== index));
    setBankWords((prev) => [...prev, word]);
    setReflexStatus("idle");
  };

  const checkReflexAnswer = () => {
    const isMatched =
      placedWords.length === currentReflex.correctTokens.length &&
      placedWords.every((w, i) => w === currentReflex.correctTokens[i]);

    if (isMatched) {
      setReflexStatus("correct");
      setReflexScore((prev) => prev + 10);
      playSrsSpeech(currentReflex.correctTokens.join(activeLang === "zh" ? "" : " "), activeLang);
      setTimeout(() => {
        if (reflexIndex + 1 < reflexChallenges.length) {
          setReflexIndex((prev) => prev + 1);
        } else {
          setReflexComplete(true);
        }
      }, 1100);
    } else {
      setReflexStatus("wrong");
    }
  };

  const clearReflexWords = () => {
    setPlacedWords([]);
    setBankWords(currentReflex.bank);
    setReflexStatus("idle");
  };

  const restartReflexGame = () => {
    setReflexIndex(0);
    setPlacedWords([]);
    setBankWords(fallbackReflex.bank);
    setReflexScore(0);
    setReflexStatus("idle");
    setTimer(60);
    setTimerActive(true);
    setReflexComplete(false);
  };

  const ratingValues = Object.values(ratings);
  const againCount = ratingValues.filter((r) => r === "again").length;
  const hardCount = ratingValues.filter((r) => r === "hard").length;
  const goodCount = ratingValues.filter((r) => r === "good").length;
  const easyCount = ratingValues.filter((r) => r === "easy").length;
  const masteredCount = goodCount + easyCount;
  const masteryPercent = cards.length ? Math.round((masteredCount / cards.length) * 100) : 0;
  const missedCardIds = Object.entries(ratings)
    .filter(([, r]) => r === "again" || r === "hard")
    .map(([id]) => id);
  const app = useContext(AppContext);

  useEffect(() => {
    if (autoPlayAudio && mode === "flashcards" && !isComplete && isFlipped && currentCard) {
      playSrsSpeech(currentCard.term, activeLang);
    }
  }, [autoPlayAudio, mode, isComplete, isFlipped, currentCard?.itemId, activeLang]);

  useEffect(() => {
    if (mode !== "flashcards" || isComplete || !currentCard) return;
    const onWindowKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable)) return;
      if (target && ["BUTTON", "A"].includes(target.tagName) && !target.classList.contains("srs-card-perspective-box")) {
        if (e.key === " " || e.key === "Enter") return;
      }
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key.toLowerCase() === "a") {
        e.preventDefault();
        playSrsSpeech(currentCard.term, activeLang);
      } else if (e.key.toLowerCase() === "z") {
        e.preventDefault();
        void handleUndo();
      } else if (isFlipped) {
        if (e.key === "1") { e.preventDefault(); void rateCard("again"); }
        else if (e.key === "2") { e.preventDefault(); void rateCard("hard"); }
        else if (e.key === "3") { e.preventDefault(); void rateCard("good"); }
        else if (e.key === "4") { e.preventDefault(); void rateCard("easy"); }
      }
    };
    window.addEventListener("keydown", onWindowKey);
    return () => window.removeEventListener("keydown", onWindowKey);
  }, [mode, isComplete, currentCard?.itemId, isFlipped, activeLang, saving, canUndoLocal, deckState.data?.canUndo]);

  useEffect(() => {
    return () => {
      app?.setStudyFocus?.(false);
    };
  }, [app?.setStudyFocus]);

  return (
    <div className="quick-srs-widget decluttered-srs" data-testid="quick-srs-warmup">
      <div className="srs-bento-grid">
        <div className="srs-bento-col-header">
      <div className="srs-widget-header">
        <div className="srs-header-top-row">
          <span className="icon-chip">
            <AppIcon name="zap" tone="crimson" size={14} />
            <span>{c.widgetEyebrow}</span>
          </span>
          <div className="srs-mode-tabs" role="tablist" aria-label="Memory Warm-up Modes">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "flashcards"}
              className={`srs-mode-tab ${mode === "flashcards" ? "is-active" : ""}`}
              onClick={() => setMode("flashcards")}
            >
              {c.tabFlashcards}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "reflex"}
              className={`srs-mode-tab ${mode === "reflex" ? "is-active" : ""}`}
              onClick={() => setMode("reflex")}
            >
              {c.tabReflex}
            </button>
          </div>
          {app?.setStudyFocus && (() => {
            const focusLabel = app.studyFocus
              ? locale === "vi"
                ? "Thoát tập trung"
                : locale === "zh"
                  ? "退出专注"
                  : "Exit focus"
              : locale === "vi"
                ? "Tập trung"
                : locale === "zh"
                  ? "专注"
                  : "Focus";
            return (
              <button
                type="button"
                data-testid="srs-focus-toggle"
                className={`study-focus-btn ${app.studyFocus ? "is-active" : ""}`}
                aria-pressed={!!app.studyFocus}
                aria-label={focusLabel}
                title={focusLabel}
                onClick={() => app.setStudyFocus?.(!app.studyFocus)}
              >
                <AppIcon name="target" size={18} />
              </button>
            );
          })()}
        </div>

        <h3 className="srs-widget-title">{c.widgetTitle}</h3>
        <p className="srs-widget-desc">{c.widgetDesc}</p>

        {enrollments.length > 1 && (
          <div className="srs-course-pills">
            <span>{c.courseSelectorLabel}</span>
            {enrollments.map((e) => (
              <button
                key={e.enrollmentId}
                type="button"
                className={`srs-course-pill-btn ${e.enrollmentId === selectedEnrollment?.enrollmentId ? "is-active" : ""}`}
                disabled={saving || !!pendingReview.current}
                onClick={() => {
                  setSelectedEnrollmentId(e.enrollmentId);
                  setMicroCardIds(null);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                  setIsComplete(false);
                }}
              >
                {e.language.toUpperCase()} · {text(e.title, locale)}
              </button>
            ))}
          </div>
        )}
        <div className="srs-studio-controls" style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "10px", alignItems: "center" }}>
          {(["all", "due", "mined", ...(activeLang === "zh" ? ["hanzi" as const] : [])] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={`mini-pill ${deckFilter === f ? "active" : ""}`}
              aria-pressed={deckFilter === f}
              onClick={() => {
                setDeckFilter(f);
                setReDrillIds(null);
                setCurrentIndex(0);
                setIsFlipped(false);
                setIsComplete(false);
              }}
            >
              {f === "all" ? c.filterAll : f === "due" ? c.filterDue : f === "mined" ? c.filterMined : c.filterHanzi}
            </button>
          ))}
          <button
            type="button"
            data-testid="srs-cram-toggle"
            className={`mini-pill ${cramMode ? "active" : ""}`}
            aria-pressed={cramMode}
            onClick={() => {
              setCramMode((v) => !v);
              setCurrentIndex(0);
              setIsFlipped(false);
              setIsComplete(false);
            }}
          >
            {c.cramLabel}
          </button>
          <button
            type="button"
            data-testid="srs-autoplay-toggle"
            className={`mini-pill ${autoPlayAudio ? "active" : ""}`}
            aria-pressed={autoPlayAudio}
            onClick={toggleAutoPlayAudio}
          >
            <AppIcon name="volume" size={13} />
            <span>{c.autoAudioLabel}</span>
          </button>
          {(canUndoLocal || deckState.data?.canUndo) && (
            <button
              type="button"
              data-testid="srs-undo-btn"
              className="mini-pill"
              disabled={saving}
              onClick={() => void handleUndo()}
            >
              {c.undoLabel}
            </button>
          )}
        </div>
        {actionNotice && (
          <div role="status" className="muted" style={{ fontSize: "0.78rem", marginTop: "4px" }}>
            {actionNotice}
          </div>
        )}
      </div>
        </div>

        <div className="srs-bento-col-interactive">
      {mode === "flashcards" ? (
        <div className="srs-flashcard-area">
          <LoadState loading={deckState.loading} error={deckState.error} />
          {!deckState.loading && !deckState.error && !cards.length && (
            <div className="srs-empty-state" data-testid="srs-deck-empty">
              <p style={{ margin: 0 }}>
                {locale === "vi"
                  ? "Chưa có thẻ đến hạn. Học bài tiếp theo hoặc quay lại theo lịch ôn."
                  : locale === "zh"
                    ? "暂无到期卡片。请继续学习或按计划回来复习。"
                    : "No cards are due. Continue a lesson or return for your scheduled review."}
              </p>
              {appCtx && (
                <button
                  type="button"
                  className="primary"
                  onClick={() => appCtx.go("courses")}
                >
                  {locale === "vi" ? "Mở khóa học" : locale === "zh" ? "浏览课程" : "Open Courses"}
                </button>
              )}
            </div>
          )}
          {saveError && <div data-testid="srs-review-error"><Alert>{saveError}</Alert><button type="button" data-testid="srs-review-retry" disabled={saving} onClick={() => void rateCard("easy")}>{copy[locale].retry}</button></div>}
          {!deckState.loading && !deckState.error && cards.length > 0 && (!isComplete && currentCard ? (
            <>
              {microCardIds && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px", fontSize: "0.82rem" }}>
                  <span>
                    {locale === "vi" ? "Chế độ ôn nhanh 3 phút FSRS-5" : locale === "zh" ? "FSRS-5 3分钟极速复习模式" : "FSRS-5 3-min micro-session"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMicroCardIds(null);
                      setCurrentIndex(0);
                      setIsFlipped(false);
                      setIsComplete(false);
                    }}
                    style={{ padding: "3px 10px", borderRadius: "8px", border: "1px solid var(--border)", cursor: "pointer" }}
                  >
                    {locale === "vi" ? "Hiện tất cả thẻ" : locale === "zh" ? "显示全部卡片" : "All cards"}
                  </button>
                </div>
              )}
              <div className="srs-progress-row">
                <span>
                  {c.cardOf} {currentIndex + 1} / {cards.length}
                </span>
                <div className="srs-progress-bar-track">
                  <div
                    className="srs-progress-bar-fill"
                    style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
                  />
                </div>
                <span>{Math.round(((currentIndex + 1) / cards.length) * 100)}%</span>
              </div>

              <div
                className="srs-card-perspective-box"
                tabIndex={0}
                role="button"
                aria-label="Flashcard flip"
                onClick={() => setIsFlipped((prev) => !prev)}
                onKeyDown={handleCardKeyDown}
              >
                <div className={`srs-card-3d-inner ${isFlipped ? "is-flipped" : ""}`}>
                  {/* Front Face */}
                  <div className="srs-card-face srs-card-front">
                    <div className="srs-card-top-meta">
                      <span
                        className={`srs-category-tag ${
                          currentCard.category === "hanzi"
                            ? "category-hanzi"
                            : currentCard.category === "idiom"
                              ? "category-idiom"
                              : "category-vocab"
                        }`}
                      >
                        {currentCard.category === "hanzi"
                          ? c.categoryHanzi
                          : currentCard.category === "idiom"
                            ? c.categoryIdiom
                            : c.categoryVocab}
                      </span>
                      <span style={{ fontSize: "12px", color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        {currentCard.isLeech && (
                          <span data-testid="srs-leech-badge" className="badge" style={{ background: "rgba(244,63,94,0.16)", color: "#E11D48" }}>
                            {c.leechBadge}
                          </span>
                        )}
                        #{currentIndex + 1}
                      </span>
                    </div>

                    <div className="srs-card-center">
                      <div
                        className={`srs-main-term ${
                          activeLang === "zh" ? "is-hanzi" : ""
                        }`}
                      >
                        {currentCard.term}
                      </div>
                      {currentCard.example && (
                        <div className="srs-example-sentence">
                          <DialogueLine text={currentCard.example} />
                        </div>
                      )}
                    </div>

                    <div className="srs-card-hint">{c.tapToFlip}</div>
                  </div>

                  {/* Back Face */}
                  <div className="srs-card-face srs-card-back">
                    <div className="srs-card-top-meta">
                      {currentCard.pinyin && (
                        <span className="srs-phonetic-badge">
                          {currentCard.pinyin}
                        </span>
                      )}
                      <button
                        type="button"
                        className="srs-audio-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSrsSpeech(currentCard.term, activeLang);
                        }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}><AppIcon name="volume" size={15} />{c.listenPronunciation}</span>
                      </button>
                    </div>

                    <div className="srs-card-center">
                      <div className="srs-meaning-text">
                        {text(currentCard.meaning, locale) ||
                          Object.values(currentCard.meaning)[0]}
                      </div>
                      {currentCard.exampleTranslation && (
                        <div className="srs-example-trans">
                          {text(currentCard.exampleTranslation, locale) ||
                            Object.values(currentCard.exampleTranslation)[0]}
                        </div>
                      )}
                    </div>

                    <div className="srs-card-hint">{c.tapToBack}</div>
                  </div>
                </div>
              </div>

              {/* 4-Grade FSRS Rating Buttons */}
              <div className="srs-rating-container">
                <div className="srs-rating-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span>{c.ratingTitle}</span>
                  {currentCard.source === "server" && (
                    <span style={{ display: "inline-flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="mini-pill"
                        disabled={saving || !!pendingReview.current}
                        onClick={() => void handleCardLifecycle("buried")}
                      >
                        {c.buryLabel}
                      </button>
                      <button
                        type="button"
                        className="mini-pill"
                        disabled={saving || !!pendingReview.current}
                        onClick={() => void handleCardLifecycle("suspended")}
                      >
                        {c.suspendLabel}
                      </button>
                    </span>
                  )}
                </div>
                <div className="srs-rating-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
                  <button
                    type="button"
                    className="srs-rate-btn srs-rate-forgot"
                    disabled={saving || !!pendingReview.current}
                    onClick={() => void rateCard("again")}
                  >
                    <strong><span className="score-status-dot" style={{ backgroundColor: "#F87171" }} /> 1 · {c.again}</strong>
                    <span>({c.againSub})</span>
                  </button>
                  <button
                    type="button"
                    className="srs-rate-btn srs-rate-hard"
                    disabled={saving || !!pendingReview.current}
                    onClick={() => void rateCard("hard")}
                  >
                    <strong><span className="score-status-dot" style={{ backgroundColor: "#FB923C" }} /> 2 · {c.hard}</strong>
                    <span>({c.hardSub})</span>
                  </button>
                  <button
                    type="button"
                    className="srs-rate-btn srs-rate-good"
                    disabled={saving || !!pendingReview.current}
                    onClick={() => void rateCard("good")}
                  >
                    <strong><span className="score-status-dot" style={{ backgroundColor: "#38BDF8" }} /> 3 · {c.good}</strong>
                    <span>({c.goodSub})</span>
                  </button>
                  <button
                    type="button"
                    className="srs-rate-btn srs-rate-easy"
                    disabled={saving || !!pendingReview.current}
                    onClick={() => void rateCard("easy")}
                  >
                    <strong><span className="score-status-dot" style={{ backgroundColor: "#34D399" }} /> 4 · {c.easy}</strong>
                    <span>({c.easySub})</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="srs-complete-card">
              <div className="srs-celebrate-icon"><AppIcon name="trophy" size={38} tone="rose" /></div>
              <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1.4rem", color: "var(--accent-text)" }}>
                {c.roundComplete}
              </h4>
              <p style={{ margin: "0 0 1rem 0", color: "var(--text-secondary)" }}>
                {c.roundCompleteDesc}
              </p>

              <div className="srs-complete-stats">
                <div className="srs-stat-box">
                  <span className="metric">{cards.length}</span>
                  <span style={{ fontSize: "12.5px", color: "var(--muted)" }}>
                    {c.reviewedCards}
                  </span>
                </div>
                <div className="srs-stat-box">
                  <span className="metric">{masteryPercent}%</span>
                  <span style={{ fontSize: "12.5px", color: "var(--muted)" }}>
                    {c.masteryRate}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap", fontSize: "0.82rem", marginBottom: "12px" }}>
                <span>{c.again}: <strong>{againCount}</strong></span>
                <span>{c.hard}: <strong>{hardCount}</strong></span>
                <span>{c.good}: <strong>{goodCount}</strong></span>
                <span>{c.easy}: <strong>{easyCount}</strong></span>
              </div>

              <div className="srs-complete-actions">
                {missedCardIds.length > 0 && (
                  <button
                    type="button"
                    data-testid="srs-redrill-missed"
                    onClick={() => {
                      setReDrillIds(missedCardIds);
                      setCurrentIndex(0);
                      setIsFlipped(false);
                      setRatings({});
                      setIsComplete(false);
                    }}
                    style={{
                      background: "rgba(244, 63, 94, 0.16)",
                      color: "var(--ink)",
                      fontWeight: 700,
                      padding: "0.65rem 1.2rem",
                      borderRadius: "12px",
                      border: "1px solid rgba(244, 63, 94, 0.45)",
                      cursor: "pointer",
                    }}
                  >
                    {c.reDrillBtn} ({missedCardIds.length})
                  </button>
                )}
                <button
                  type="button"
                  style={{
                    background: "linear-gradient(135deg, #E11D48 0%, #BE123C 100%)",
                    color: "#FFFFFF",
                    fontWeight: 700,
                    padding: "0.65rem 1.4rem",
                    borderRadius: "12px",
                    border: "none",
                    cursor: "pointer",
                  }}
                  onClick={restartFlashcards}
                >
                  {c.restartBtn}
                </button>
                <button
                  type="button"
                  style={{
                    background: "rgba(56, 189, 248, 0.15)",
                    color: "#38BDF8",
                    fontWeight: 600,
                    padding: "0.65rem 1.4rem",
                    borderRadius: "12px",
                    border: "1px solid rgba(56, 189, 248, 0.35)",
                    cursor: "pointer",
                  }}
                  onClick={() => setMode("reflex")}
                >
                  {c.switchReflexBtn}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="reflex-game-container">
          {!reflexComplete ? (
            <>
              <div className="reflex-header-bar">
                <span className="reflex-timer-pill" style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}><AppIcon name="timer" size={14} tone="cyan" />{timer}s</span>
                <span style={{ fontSize: "13px", color: "var(--muted)" }}>
                  {c.cardOf} {reflexIndex + 1} / {reflexChallenges.length}
                </span>
                <span className="reflex-score-pill">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}><AppIcon name="star" size={14} tone="amber" />{c.scoreLabel} {reflexScore}</span>
                </span>
              </div>

              <div className="reflex-target-card">
                <span style={{ fontSize: "12px", color: "#38BDF8", fontWeight: 600 }}>
                  {c.reflexTargetLabel}
                </span>
                <div className="reflex-target-meaning">
                  „{text(currentReflex.targetMeaning, locale) ||
                    Object.values(currentReflex.targetMeaning)[0]}”
                </div>
              </div>

              <div
                className={`reflex-slot-zone ${
                  reflexStatus === "correct"
                    ? "is-correct"
                    : reflexStatus === "wrong"
                      ? "is-wrong"
                      : ""
                }`}
              >
                {placedWords.length === 0 ? (
                  <span className="reflex-slot-placeholder">
                    {c.reflexSlotPlaceholder}
                  </span>
                ) : (
                  placedWords.map((word, i) => (
                    <button
                      key={`${word}-${i}`}
                      type="button"
                      className="reflex-placed-tile"
                      onClick={() => handlePlacedTileClick(word, i)}
                      title="Tap to remove"
                    >
                      <span>{word}</span>
                      <AppIcon name="close" size={12} />
                    </button>
                  ))
                )}
              </div>

              <div className="reflex-bank-tiles">
                {bankWords.map((word, i) => (
                  <button
                    key={`${word}-${i}`}
                    type="button"
                    className="reflex-tile-btn"
                    onClick={() => handleTileClick(word, i)}
                  >
                    {word}
                  </button>
                ))}
              </div>

              <div
                className={`reflex-status-banner ${
                  reflexStatus === "correct"
                    ? "is-correct"
                    : reflexStatus === "wrong"
                      ? "is-wrong"
                      : ""
                }`}
              >
                {reflexStatus === "correct" && c.correctMsg}
                {reflexStatus === "wrong" && c.wrongMsg}
              </div>

              <div className="reflex-actions-row">
                <button
                  type="button"
                  style={{
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    color: "#CBD5E1",
                    padding: "0.6rem 1.2rem",
                    borderRadius: "12px",
                    cursor: "pointer",
                  }}
                  onClick={clearReflexWords}
                >
                  {c.clearBtn}
                </button>
                <button
                  type="button"
                  style={{
                    background: "linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)",
                    border: "none",
                    color: "#070B14",
                    fontWeight: 700,
                    padding: "0.6rem 1.6rem",
                    borderRadius: "12px",
                    cursor: "pointer",
                  }}
                  onClick={checkReflexAnswer}
                >
                  {c.checkBtn}
                </button>
              </div>
            </>
          ) : (
            <div className="srs-complete-card">
              <div className="srs-celebrate-icon"><AppIcon name="trophy" size={38} tone="cyan" /></div>
              <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1.4rem", color: "#38BDF8" }}>
                {c.reflexComplete}
              </h4>
              <p style={{ margin: "0 0 1rem 0", color: "#CBD5E1" }}>
                {c.finalScore} <strong style={{ color: "#F43F5E" }}>{reflexScore}</strong>
              </p>

              <div className="srs-complete-actions">
                <button
                  type="button"
                  style={{
                    background: "linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)",
                    color: "#070B14",
                    fontWeight: 700,
                    padding: "0.65rem 1.4rem",
                    borderRadius: "12px",
                    border: "none",
                    cursor: "pointer",
                  }}
                  onClick={restartReflexGame}
                >
                  {c.playAgain}
                </button>
                <button
                  type="button"
                  style={{
                    background: "rgba(225, 29, 72, 0.14)",
                    color: "#F43F5E",
                    fontWeight: 600,
                    padding: "0.65rem 1.4rem",
                    borderRadius: "12px",
                    border: "1px solid rgba(225, 29, 72, 0.35)",
                    cursor: "pointer",
                  }}
                  onClick={() => setMode("flashcards")}
                >
                  {c.tabFlashcards}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
        </div>
      </div>
      {deckState.data && deckState.data.items.length > 0 && (
        <div style={{ marginTop: "14px" }}>
          <FsrsRetentionPanel
            cards={deckState.data.items}
            locale={locale}
            onStartMicroSession={() => {
              if (!deckState.data) return;
              const selected = selectMicroSessionCards(deckState.data, 3);
              setMicroCardIds(selected.map((c) => c.itemId));
              setMode("flashcards");
              setCurrentIndex(0);
              setIsFlipped(false);
              setRatings({});
              setIsComplete(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

function AdaptiveDailyLoopCard({
  language,
  locale,
  revision,
  go,
}: {
  language: "en" | "zh" | "vi";
  locale: "vi" | "en" | "zh";
  revision: number;
  go: (route: string) => void;
}) {
  const [localRev, setLocalRev] = useState(0);
  const [saving, setSaving] = useState(false);
  const [doneBanner, setDoneBanner] = useState<string | null>(null);
  const adaptiveState = useData<AdaptiveDailySessionPayload>(
    `/adaptive/daily-session?language=${language}`,
    revision + localRev,
  );
  const payload = adaptiveState.data;
  if (!payload || !payload.session || !payload.session.counts || !payload.coverage || adaptiveState.loading || adaptiveState.error) return null;

  const t =
    locale === "vi"
      ? {
          title: "Phiên 7 Phút Hôm Nay (70 / 20 / 10)",
          est: "Ước tính",
          mins: "phút",
          consolidation: "Củng cố (70%)",
          frontier: "Mở rộng mới (20%)",
          rescue: "Vá lỗ hổng (10%)",
          recovery: "Chế độ Phục hồi chống quá tải",
          deferred: "tạm hoãn an toàn",
          bridgeTitle: "Cầu Vá Gốc 2 Phút",
          bridgeBtn: "Mở bài vá gốc",
          coverageTitle: "Độ Phủ Giao Tiếp Cốt Lõi",
          disclaimer:
            "Ước lượng theo vốn từ cốt lõi đã nắm — Không phải điểm chứng chỉ CEFR/HSK.",
          completeBtn: "Đánh dấu hoàn thành phiên",
          completedLabel: "Đã hoàn thành phiên hôm nay",
        }
      : locale === "zh"
        ? {
            title: "今日 7 分钟闭环练习 (70 / 20 / 10)",
            est: "预计",
            mins: "分钟",
            consolidation: "巩固 (70%)",
            frontier: "新知推进 (20%)",
            rescue: "微修复 (10%)",
            recovery: "防过载恢复模式",
            deferred: "已安全延后",
            bridgeTitle: "2 分钟前置根基修复",
            bridgeBtn: "进入修复课程",
            coverageTitle: "核心沟通词汇覆盖率",
            disclaimer: "基于核心词汇掌握估算 — 非官方 CEFR/HSK 等级证书成绩。",
            completeBtn: "打卡完成今日闭环",
            completedLabel: "今日闭环已完成",
          }
        : {
            title: "Today's 7-Minute Session (70 / 20 / 10)",
            est: "Estimated",
            mins: "min",
            consolidation: "Consolidation (70%)",
            frontier: "Frontier i+1 (20%)",
            rescue: "Rescue (10%)",
            recovery: "Anti-Avalanche Recovery Mode",
            deferred: "safely deferred",
            bridgeTitle: "2-Minute Root Bridge",
            bridgeBtn: "Open bridge lesson",
            coverageTitle: "Core Communication Coverage",
            disclaimer:
              "Estimated from local core vocabulary mastered — Not an official CEFR/HSK score.",
            completeBtn: "Complete daily session",
            completedLabel: "Daily session completed",
          };

  const handleComplete = async () => {
    if (saving || payload.completedToday) return;
    setSaving(true);
    try {
      const sessionId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-0000-4000-8000-000000000000`;
      const res = await completeAdaptiveDailySession({
        sessionId,
        language,
        accuracy: 0.9,
      });
      setDoneBanner(
        res.petCredited
          ? locale === "vi"
            ? "Đã ghi nhận hoàn thành và cộng tiến độ nhiệm vụ Pet!"
            : locale === "zh"
              ? "已记录完成并同步宠物任务进度！"
              : "Session completed and credited to Pet missions!"
          : t.completedLabel,
      );
      setLocalRev((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="card adaptive-daily-loop-card"
      data-testid="adaptive-daily-session-card"
      style={{ marginBottom: 0, padding: "20px", display: "grid", gap: "14px" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <h3 style={{ display: "inline-flex", alignItems: "center", gap: "8px", margin: 0 }}>
          <AppIcon name="target" size={18} />
          <span>{t.title}</span>
        </h3>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <Badge>
            {t.est}: {payload.session.estimatedMinutes} {t.mins}
          </Badge>
          {payload.recoveryMode && (
            <Badge>
              {t.recovery} ({payload.deferredCount} {t.deferred})
            </Badge>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <Badge>{t.consolidation}: {payload.session.counts.consolidation}</Badge>
        <Badge>{t.frontier}: {payload.session.counts.frontier}</Badge>
        <Badge>{t.rescue}: {payload.session.counts.rescue}</Badge>
      </div>

      {(payload.activeBridges ?? []).length > 0 && (
        <div className="adaptive-bridge-row">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <AppIcon name="zap" size={16} />
            <strong>{t.bridgeTitle}:</strong> {payload.activeBridges[0]!.prerequisiteConceptId}
          </span>
          <button
            type="button"
            className="ghost"
            onClick={() => go(`lesson/${payload.activeBridges[0]!.bridgeLessonId}`)}
          >
            {t.bridgeBtn}
          </button>
        </div>
      )}

      {(payload.session.slots ?? []).length > 0 && (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {(payload.session.slots ?? []).slice(0, 5).map((slot) => (
            <button
              key={slot.id}
              type="button"
              className="ghost"
              disabled={!slot.lessonId}
              onClick={() => slot.lessonId && go(`lesson/${slot.lessonId}`)}
            >
              {slot.title}
            </button>
          ))}
        </div>
      )}

      <div style={{ marginTop: "4px", paddingTop: "14px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <AppIcon name="star" size={15} />
            <strong>{t.coverageTitle}:</strong> {payload.coverage.masteredCoreCount} / {payload.coverage.coreSetSize} ({payload.coverage.estimatedCoreCoveragePct}%)
          </span>
          <button
            type="button"
            className="primary"
            disabled={saving || payload.completedToday}
            onClick={handleComplete}
          >
            {payload.completedToday ? t.completedLabel : t.completeBtn}
          </button>
        </div>
        <small style={{ display: "block", marginTop: "6px", opacity: 0.8 }}>
          {t.disclaimer}
        </small>
        {doneBanner && <p style={{ marginTop: "6px", marginBottom: 0 }}>{doneBanner}</p>}
      </div>
    </div>
  );
}

export function DailyStudyPlan({
  isRoute = false,
  hidePlacementRecs = false,
}: {
  isRoute?: boolean;
  hidePlacementRecs?: boolean;
}) {
  const { user } = useApp();
  return <AccountStudyPlan key={user.id} isRoute={isRoute} hidePlacementRecs={hidePlacementRecs} />;
}

function AccountStudyPlan({
  isRoute = false,
  hidePlacementRecs = false,
}: {
  isRoute?: boolean;
  hidePlacementRecs?: boolean;
}) {
  const { locale, go, revision } = useApp();
  const [retry, setRetry] = useState(0);
  const state = useData<StudyPlan>("/study-plan", revision + retry);
  const c = copy[locale];
  const enrollments = Array.isArray(state.data?.enrollments) ? state.data.enrollments : [];
  const content = (
    <section
      className="daily-plan-shell daily-plan"
      aria-label={c.title}
      style={{
        display: "grid",
        gap: isRoute ? "20px" : "14px",
        marginTop: isRoute ? "16px" : undefined,
      }}
    >
      {!isRoute && <p className="muted" style={{ margin: 0 }}>{c.intro}</p>}
      <LoadState {...state} />
      {state.error && (
        <div className="action-row">
          <button onClick={() => setRetry((n) => n + 1)}>{c.retry}</button>
        </div>
      )}
      {state.data && !state.loading && !state.error && (
        <>
          <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
            <time dateTime={state.data.day}>{state.data.day}</time> ·{" "}
            {state.data.timezone}
          </p>
          {!enrollments.length && (
            <div className="srs-empty-state">
              <Empty>{c.empty}</Empty>
              <button
                type="button"
                className="primary"
                onClick={() => go("courses")}
              >
                {locale === "vi" ? "Mở khóa học" : locale === "zh" ? "浏览课程" : "Open Courses"}
              </button>
            </div>
          )}

          {enrollments.length > 0 && (
            <AdaptiveDailyLoopCard
              language={
                enrollments[0]!.language === "zh"
                  ? "zh"
                  : enrollments[0]!.language === "vi"
                    ? "vi"
                    : "en"
              }
              locale={locale}
              revision={revision}
              go={go}
            />
          )}
          <QuickSrsWarmup
            enrollments={enrollments}
            locale={locale}
            revision={revision}
          />

          <div className="course-grid">
            {enrollments.map((e) => (
              <article key={e.enrollmentId}>
                <Badge>{e.language.toUpperCase()}</Badge>
                <h3>{text(e.title, locale)}</h3>
                {!!e.practice?.length && (
                  <div className="practice-next">
                    <h4>{c.review}</h4>
                    {e.practice.map((item) => (
                      <button
                        className="review-row"
                        key={`${item.lessonId}:${item.kind}`}
                        onClick={() => go(`lesson/${item.lessonId}`)}
                      >
                        <strong>
                          {text(item.title, locale)} ·{" "}
                          {item.kind === "writing"
                            ? unitCopy(locale).writing
                            : unitCopy(locale).speaking}
                        </strong>
                        <span>{text(item.issues[0]!.practice, locale)}</span>
                      </button>
                    ))}
                  </div>
                )}
                {!hidePlacementRecs &&
                e.placementRecommendations &&
                e.placementRecommendations.length > 0 ? (
                  <div className="placement-recommendations-section" data-testid="plan-placement-recommendations">
                    <h4>{c.placementRecsTitle}</h4>
                    <div className="placement-rec-chips">
                      {e.placementRecommendations
                        .filter((r) => r.score < 70)
                        .sort((a, b) => a.score - b.score)
                        .map((r, idx) => (
                          <span
                            key={idx}
                            className={`plan-rec-chip ${r.skill}`}
                          >
                            <strong>
                              {r.skill === "listening"
                                ? c.listening
                                : r.skill === "reading"
                                  ? c.reading
                                  : r.skill === "writing"
                                    ? c.writing
                                    : c.speaking}
                            </strong>
                            : {r.score}% ({c.priorityPractice})
                          </span>
                        ))}
                    </div>
                  </div>
                ) : (e.weakSkills ?? []).length > 0 ? (
                  <>
                    <h4>{c.weak}</h4>
                    <p>
                      {(e.weakSkills ?? [])
                        .map((s) => `${c[s.skill]} · ${s.score}%`)
                        .join(" / ")}
                    </p>
                  </>
                ) : null}
                {e.status === "placement-required" ||
                e.status === "course-access-required" ? (
                  <>
                    <p>
                      {e.status === "course-access-required"
                        ? checkpointCopy(locale).entryRequired
                        : c.placement}
                    </p>
                    <button onClick={() => go(`courses/${e.courseId}`)}>
                      {c.start}
                    </button>
                  </>
                ) : (
                  <>
                    {(e.review ?? []).length > 0 && (
                      <>
                        <h4>{c.review}</h4>
                        {(e.review ?? []).map((r) => (
                          <button
                            className="review-row"
                            key={r.id}
                            onClick={() => go(`lesson/${r.id}`)}
                          >
                            <strong>{text(r.title, locale)}</strong>
                            <span>
                              {r.mistakes} {c.mistakes} · {r.questionCount}{" "}
                              {c.questions}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                    {e.next && (
                      <button
                        className="course-row"
                        onClick={() => go(`lesson/${e.next!.id}`)}
                      >
                        {c.next} · {text(e.next.title, locale)}
                      </button>
                    )}
                    {e.suggestedCourse && (
                      <button
                        className="course-row"
                        onClick={() => go(`courses/${e.suggestedCourse!.id}`)}
                      >
                        {c.course} · {text(e.suggestedCourse.title, locale)} ·{" "}
                        {e.suggestedCourse.level}
                      </button>
                    )}
                    {e.status === "complete" && <p>{c.complete}</p>}
                    {e.status === "course-unavailable" && (
                      <p>{c.unavailable}</p>
                    )}
                  </>
                )}
                <button
                  type="button"
                  className="preferences-pill-btn"
                  onClick={() => go(`courses/${e.courseId}`)}
                  title={c.preferences}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}><AppIcon name="settings" size={16} />{c.preferences}</span>
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
  return (
    <>
      {isRoute && (
        <PageHeader
          title={locale === "vi" ? "Ôn tập SRS & Kế hoạch ngày" : locale === "zh" ? "SRS 间隔复习与学习计划" : "SRS Review & Daily Study Plan"}
          description={c.intro}
        />
      )}
      {isRoute ? (
        content
      ) : (
        <details className="home-secondary-details" data-testid="home-daily-plan-details">
          <summary className="home-details-summary">
            <span>{c.title}</span>
          </summary>
          <div className="home-secondary-details-body">{content}</div>
        </details>
      )}
    </>
  );
}
