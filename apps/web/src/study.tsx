import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SpeakerHigh,
  Play,
  BookOpen,
  Compass,
  Target,
  ArrowRight,
  Gear,
  PawPrint,
  MagnifyingGlass,
  SignOut,
} from "@phosphor-icons/react";
import type { PetSnapshot } from "../../../packages/contracts/pet.js";
import type { LessonSearchResponse } from "../../../packages/contracts/multilingual-search.js";
import type {
  Course,
  Lesson,
  LessonSummary,
  Enrollment,
  Grade,
  Locale,
  PlacementRecommendation,
} from "../../../packages/contracts/index.js";
import type { StudyPlan } from "../../../packages/contracts/study-plan.js";
import {
  api,
  ApiError,
  changeMyPassword,
  deleteAccount,
  exportMyData,
  getMySessions,
  getStudyAnalytics,
  revokeMySession,
  searchLessons,
  useData,
  type DisplayError,
  type StudyAnalyticsPayload,
} from "./api.js";
import { computeAchievements } from "../../../packages/contracts/achievements.js";
import { formatExportSummaryCsv, formatSrsAsAnkiTsv, triggerTextDownload } from "./data-export.js";
import { isValidBirthDate } from "../../../packages/contracts/age.js";
import type { User } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Empty, Badge, Alert } from "./ui.js";
import { WayfindingDashboard } from "./wayfinding-dashboard.js";
import { DailyStudyPlan } from "./daily-study-plan.js";
import { CourseProgress } from "./course-progress.js";
import { learnerCopy } from "./learner-copy.js";
import { DAILY_GOAL_LESSONS, heatmapLevelColor, studyDays } from "./study-calendar.js";
import { ThemePicker } from "./theme-picker.js";
import {
  LearnerLevelBar,
  readPassedMiniQuizzes,
  recordPassedMiniQuiz,
} from "./learner-level-bar.js";
import { MiniQuizModal } from "./mini-quiz-modal.js";
import { ThemePresetPicker } from "./theme-preset-picker.js";
import { PresentationPicker } from "./presentation-picker.js";
import { ProductFeedbackForm } from "./product-feedback.js";
import { CourseCurriculum, SupplementalLessonsSection } from "./course-curriculum.js";
import { curriculumCopy } from "./curriculum-copy.js";
import type { CurriculumRelease } from "../../../packages/contracts/curriculum-release.js";
import { checkpointCopy } from "./checkpoint-copy.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import {
  type EnrollmentFocus,
  ENROLLMENT_FOCUS_CONFIG,
  prioritizeAdaptiveRecommendations,
} from "./enrollment-focus.js";
import { AppIcon } from "./app-icons.js";
import { LivingFlameEffect } from "./living-flame-effect.js";
import { TimezoneSettings } from "./timezone-settings.js";
import { VoiceProfilePicker } from "./voice-profile-picker.js";
import {
  countCompletedZeroStartLessons,
  unlockAllFeaturesLabel,
  ZERO_START_COURSE_IDS,
} from "./onboarding-state.js";
export { type EnrollmentFocus, ENROLLMENT_FOCUS_CONFIG };
const EMPTY_RECOMMENDATIONS: never[] = [];

function courseLevelRank(level: string): number {
  const norm = level.trim().toLowerCase();
  if (norm === "a0" || norm === "hsk 0" || norm === "hsk0") return -1;
  if (norm === "foundation") return 0;
  if (norm === "a1") return 1;
  if (norm === "a2") return 2;
  if (norm === "b1") return 3;
  if (norm === "b2") return 4;
  if (norm === "c1") return 5;
  if (norm === "c2") return 6;
  const hskRange = norm.match(/(?:hsk|chinese)\s*(\d+)/i);
  if (hskRange) return Number(hskRange[1]);
  return 99;
}

function formatCourseLevelLabel(level: string, locale: Locale): string {
  const norm = level.trim();
  if (norm.toLowerCase() === "foundation") {
    return locale === "vi" ? "Nền tảng" : locale === "zh" ? "基础入门" : "Foundation";
  }
  const chMatch = norm.match(/^Chinese\s+(\d+(?:-\d+)?)$/i);
  if (chMatch) return `HSK ${chMatch[1]}`;
  return norm;
}

function formatMasteryStepTitle(course: Course, locale: Locale): string {
  const raw = text(course.title, locale).trim();
  if (raw.includes(":") || raw.includes("：")) return raw;
  const lvl = course.level.trim().toUpperCase();
  if (lvl === "B1") {
    return locale === "vi"
      ? `${raw}: giao tiếp tự tin`
      : locale === "zh"
        ? `${raw}：流利对话与核心表达`
        : `${raw}: confident conversation`;
  }
  if (lvl === "B2") {
    return locale === "vi"
      ? `${raw}: tranh luận & đọc hiểu`
      : locale === "zh"
        ? `${raw}：深度阅读与观点讨论`
        : `${raw}: debate & critical reading`;
  }
  return raw;
}

const renderFocusIcon = (id: EnrollmentFocus) => {
  switch (id) {
    case "smart_auto":
      return <AppIcon name="zap" tone="sapphire" size={15} />;
    case "communication":
      return <AppIcon name="mic" tone="rose" size={15} />;
    case "academic":
      return <AppIcon name="book-open" tone="sapphire" size={15} />;
    case "exam":
      return <AppIcon name="target" tone="rose" size={15} />;
    case "workplace":
      return <AppIcon name="briefcase" tone="sapphire" size={15} />;
    default:
      return <AppIcon name="sparkles" tone="sapphire" size={15} />;
  }
};

type DashboardData = {
  enrollments: Enrollment[];
  completed: number;
  studySessions: number;
  streak: number;
  dueReview: number;
  streakTimezone: string;
  activeDays: string[];
  serverTime: string;
};
function DirectActionDeck({
  state,
  catalog,
}: {
  state: ReturnType<typeof useData<DashboardData>>;
  catalog: ReturnType<typeof useData<Course[]>>;
}) {
  const {
    locale,
    go,
    revision,
    activeCourseLanguage,
    user,
    beginnerDisclosureActive,
    changeOnboardingMode,
  } = useApp();
  const lang = activeCourseLanguage || "en";
  const studyPlan = useData<StudyPlan>("/study-plan", revision);

  const dashboardEnrollments = Array.isArray(state.data?.enrollments)
    ? state.data.enrollments
    : [];
  const planEnrollments = Array.isArray(studyPlan.data?.enrollments)
    ? studyPlan.data.enrollments
    : [];
  const enrollment =
    dashboardEnrollments.find((e) => e.language === lang) ||
    dashboardEnrollments[0];

  const plan =
    planEnrollments.find((p) => p.courseId === enrollment?.courseId) ||
    planEnrollments.find((p) => p.language === lang) ||
    planEnrollments[0];

  // Priority recommendations from study plan enrollment or recent assessment grade
  const recentGrade = useMemo<Grade | null>(() => {
    try {
      const scopedKey = user?.id ? `polyglot.last_placement_grade:${user.id}` : "";
      const saved = (scopedKey && sessionStorage.getItem(scopedKey)) || sessionStorage.getItem("polyglot.last_placement_grade");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, [user?.id]);

  const planRecommendations = plan?.placementRecommendations ?? EMPTY_RECOMMENDATIONS;
  const gradeRecommendations = recentGrade?.recommendations ?? EMPTY_RECOMMENDATIONS;
  // Merge and prioritize skills with score < 70
  const priorityRecommendations = useMemo(() => prioritizeAdaptiveRecommendations(planRecommendations, gradeRecommendations), [planRecommendations, gradeRecommendations]);

  // Target lesson ID
  const targetLessonId =
    plan && !["placement-required", "course-access-required", "course-unavailable"].includes(plan.status)
      ? plan.next?.id || plan.review[0]?.id || enrollment?.completedLessons.at(-1)
      : undefined;

  // Fetch target lesson details
  const lessonData = useData<Lesson>(
    targetLessonId ? `/lessons/${encodeURIComponent(targetLessonId)}` : "",
    revision,
  );

  // Audio sample playback state & function
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    return () => {
      cancelSpeechRef.current?.();
      cancelSpeechRef.current = null;
    };
  }, []);
  const playSample = (textToSpeak: string, speakLang = lang) => {
    cancelSpeechRef.current?.();
    setPlayingAudio(textToSpeak);
    cancelSpeechRef.current = playDialogueSpeech(
      textToSpeak,
      speakLang,
      () => {
        setPlayingAudio(null);
        cancelSpeechRef.current = null;
      },
      () => {
        setPlayingAudio(null);
        cancelSpeechRef.current = null;
      },
    );
  };

  // Quick settings state (compact 1-line pill)
  const [showSettingsPopover, setShowSettingsPopover] = useState(false);
  const settingsPopoverRef = useRef<HTMLDivElement | null>(null);
  const [pinyinEnabled, setPinyinEnabled] = useState(() => {
    try {
      return localStorage.getItem(`polyglot.pinyin.${user.id}`) !== "false";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!showSettingsPopover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSettingsPopover(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (settingsPopoverRef.current && !settingsPopoverRef.current.contains(e.target as Node)) {
        setShowSettingsPopover(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [showSettingsPopover]);

  const togglePinyin = () => {
    const next = !pinyinEnabled;
    setPinyinEnabled(next);
    try {
      localStorage.setItem(`polyglot.pinyin.${user.id}`, String(next));
    } catch {}
  };

  // Focus sentence
  const focusSentence =
    lessonData.data?.text ||
    (lang === "zh"
      ? "你好，很高兴认识你！每天进步一点点。"
      : lang === "vi"
        ? "Xin chào, rất vui được gặp bạn! Mỗi ngày tiến bộ một chút."
        : "Hello, nice to meet you. Step by step every day.");

  // Focus vocabulary (top 5 words)
  type VocabItem = { term: string; pinyin?: string; meaning: string };
  const rawVocab = lessonData.data?.vocabulary?.slice(0, 5);
  const vocabList: VocabItem[] = rawVocab?.length
    ? rawVocab.map((v) => ({
        term: v.term,
        pinyin: v.pinyin,
        meaning: text(v.meaning, locale) || Object.values(v.meaning)[0] || "",
      }))
    : lang === "zh"
      ? [
          { term: "你好", pinyin: "Nǐ hǎo", meaning: locale === "zh" ? "你好（常用问候语）" : (locale === "vi" ? "Xin chào" : "Hello") },
          { term: "很高兴", pinyin: "Hěn gāoxìng", meaning: locale === "zh" ? "很高兴，心情愉悦" : (locale === "vi" ? "Rất vui mừng" : "Very glad") },
          { term: "认识", pinyin: "Rènshi", meaning: locale === "zh" ? "相识，认得" : (locale === "vi" ? "Quen biết" : "To know") },
          { term: "每天", pinyin: "Měitiān", meaning: locale === "zh" ? "每日，天天" : (locale === "vi" ? "Mỗi ngày" : "Every day") },
          { term: "进步", pinyin: "Jìnbù", meaning: locale === "zh" ? "进步，向前发展" : (locale === "vi" ? "Tiến bộ" : "Progress") },
        ]
      : lang === "vi"
        ? [
            { term: "Xin chào", meaning: locale === "zh" ? "你好" : locale === "vi" ? "Lời chào lịch sự" : "Hello" },
            { term: "Cảm ơn", meaning: locale === "zh" ? "谢谢" : locale === "vi" ? "Lời cảm ơn" : "Thank you" },
            { term: "Rất vui", meaning: locale === "zh" ? "很高兴" : locale === "vi" ? "Rất vui mừng" : "Very glad" },
            { term: "Học tập", meaning: locale === "zh" ? "学习" : locale === "vi" ? "Rèn luyện mỗi ngày" : "Study" },
            { term: "Tiến bộ", meaning: locale === "zh" ? "进步" : locale === "vi" ? "Phát triển tốt hơn" : "Progress" },
          ]
        : [
          { term: "Hello", meaning: locale === "zh" ? "你好（问候）" : (locale === "vi" ? "Xin chào" : "Greeting") },
          {
            term: "Nice to meet you",
            meaning:
              locale === "zh"
                ? "很高兴认识你"
                : locale === "vi"
                  ? "Rất vui được gặp bạn"
                  : "Pleased to meet you",
          },
          { term: "Meet", meaning: locale === "zh" ? "相见，结识" : (locale === "vi" ? "Gặp gỡ" : "Encounter") },
          { term: "Learn", meaning: locale === "zh" ? "学习，掌握知识" : (locale === "vi" ? "Học tập" : "Acquire knowledge") },
          { term: "Daily", meaning: locale === "zh" ? "每日的，日常" : (locale === "vi" ? "Hàng ngày" : "Every day") },
        ];

  // Lesson Title
  const lessonTitle = lessonData.data
    ? text(lessonData.data.title, locale)
    : lang === "zh"
      ? (locale === "vi" ? "Thanh mẫu & Thanh điệu cơ bản" : "Basics of Initials & Tones")
      : lang === "vi"
        ? (locale === "zh" ? "越南语六声调与问候" : locale === "vi" ? "6 thanh điệu & Chào hỏi cơ bản" : "Six Tones & Basic Greetings")
        : (locale === "zh" ? "自我介绍与日常问候" : (locale === "vi" ? "Giới thiệu bản thân & Chào hỏi" : "Self-Introductions & Greetings"));

  // Daily Goal text
  const dailyGoal =
    enrollment?.goals.length
      ? enrollment.goals.join(" · ")
      : locale === "vi"
        ? "Hoàn thành 1 bài đọc và ôn 5 từ khóa."
        : locale === "zh"
          ? "完成 1 篇阅读并复习 5 个核心词。"
          : "Complete 1 reading and review 5 key words.";

  const activeCourse = catalog.data?.find((c) => c.id === enrollment?.courseId);
  const trackLevelLabel =
    activeCourse?.level || (lang === "zh" ? "HSK" : lang === "vi" ? "A0" : "CEFR");
  const trackBadgeLabel =
    locale === "vi"
      ? lang === "zh"
        ? `TIẾNG TRUNG (${trackLevelLabel})`
        : lang === "vi"
          ? `TIẾNG VIỆT (${trackLevelLabel})`
          : `TIẾNG ANH (${trackLevelLabel})`
      : locale === "zh"
        ? lang === "zh"
          ? `中文 (${trackLevelLabel})`
          : lang === "vi"
            ? `越南语 (${trackLevelLabel})`
            : `英语 (${trackLevelLabel})`
        : lang === "zh"
          ? `CHINESE (${trackLevelLabel})`
          : lang === "vi"
            ? `VIETNAMESE (${trackLevelLabel})`
            : `ENGLISH (${trackLevelLabel})`;

  // Enrollment focus state (Câu 21 & 22)
  const focusStorageKey = `polyglot.enrollment_focus.${user.id}.${enrollment?.courseId || lang}`;
  const [selectedFocus, setSelectedFocus] = useState<EnrollmentFocus>(() => {
    try {
      const saved = localStorage.getItem(focusStorageKey);
      if (saved && ["smart_auto", "communication", "academic", "exam", "workplace"].includes(saved)) {
        return saved as EnrollmentFocus;
      }
    } catch {}
    return "smart_auto";
  });

  const handleSelectFocus = (f: EnrollmentFocus) => {
    setSelectedFocus(f);
    try {
      localStorage.setItem(focusStorageKey, f);
    } catch {}
  };

  const focusConfig = ENROLLMENT_FOCUS_CONFIG[locale] || ENROLLMENT_FOCUS_CONFIG.vi;
  const visibleFocusOptions = beginnerDisclosureActive
    ? focusConfig.options.filter((o) => o.id !== "exam" && o.id !== "workplace")
    : focusConfig.options;
  const effectiveFocus: EnrollmentFocus =
    beginnerDisclosureActive &&
    (selectedFocus === "exam" || selectedFocus === "workplace")
      ? "smart_auto"
      : selectedFocus;
  const currentFocusOption =
    visibleFocusOptions.find((o) => o.id === effectiveFocus) ||
    visibleFocusOptions[0] ||
    focusConfig.options[0]!;
  const topPriorityRec = priorityRecommendations.length > 0 ? priorityRecommendations[0]! : null;

  // Dynamic primary CTA destination, label, and action strictly bound to effectiveFocus
  let primaryCtaTarget = `lesson/${targetLessonId}`;
  let primaryCtaLabel =
    locale === "vi"
      ? `Vào học ngay: ${lessonTitle}`
      : locale === "zh"
        ? `进入学习: ${lessonTitle}`
        : `Start Learning: ${lessonTitle}`;
  let primaryCtaIcon = <Play size={20} weight="fill" />;

  if (effectiveFocus === "exam") {
    primaryCtaTarget = "mock-exams";
    primaryCtaLabel =
      locale === "vi"
        ? "Vào Ngân hàng Đề thi thử (Mock Exams)"
        : locale === "zh"
          ? "进入全真模拟考场 (Mock Exams)"
          : "Enter Mock Exams Bank";
    primaryCtaIcon = <Target size={20} weight="fill" />;
  } else if (effectiveFocus === "communication") {
    primaryCtaTarget = `lesson/${targetLessonId}#lesson-pronunciation`;
    primaryCtaLabel =
      locale === "vi"
        ? `Luyện phát âm & Khẩu hình: ${lessonTitle}`
        : locale === "zh"
          ? `语音与口型强化: ${lessonTitle}`
          : `Phonetics & Pronunciation: ${lessonTitle}`;
    primaryCtaIcon = <SpeakerHigh size={20} weight="fill" />;
  } else if (effectiveFocus === "academic") {
    primaryCtaTarget = `lesson/${targetLessonId}#lesson-writing`;
    primaryCtaLabel =
      locale === "vi"
        ? `Luyện viết học thuật 3 bước: ${lessonTitle}`
        : locale === "zh"
          ? `学术三步写作训练: ${lessonTitle}`
          : `3-Step Academic Writing: ${lessonTitle}`;
    primaryCtaIcon = <BookOpen size={20} weight="fill" />;
  } else if (effectiveFocus === "workplace") {
    primaryCtaTarget = "library";
    primaryCtaLabel =
      locale === "vi"
        ? "Mở Kho Học liệu Chuyên đề (Vault)"
        : locale === "zh"
          ? "进入专业主题资源库 (Vault)"
          : "Open Topic Vault";
    primaryCtaIcon = <Compass size={20} weight="fill" />;
  } else if (effectiveFocus === "smart_auto" && topPriorityRec) {
    if (topPriorityRec.skill === "speaking") {
      primaryCtaTarget = `lesson/${targetLessonId}#lesson-pronunciation`;
      primaryCtaLabel =
        locale === "vi"
          ? `Ôn phản xạ Nói (${topPriorityRec.score}%): ${lessonTitle}`
          : locale === "zh"
            ? `口语反应突破 (${topPriorityRec.score}%): ${lessonTitle}`
            : `Speaking Priority (${topPriorityRec.score}%): ${lessonTitle}`;
      primaryCtaIcon = <SpeakerHigh size={20} weight="fill" />;
    } else if (topPriorityRec.skill === "writing") {
      primaryCtaTarget = `lesson/${targetLessonId}#lesson-writing`;
      primaryCtaLabel =
        locale === "vi"
          ? `Khắc phục kỹ năng Viết (${topPriorityRec.score}%): ${lessonTitle}`
          : locale === "zh"
            ? `书写专项改错 (${topPriorityRec.score}%): ${lessonTitle}`
            : `Writing Priority (${topPriorityRec.score}%): ${lessonTitle}`;
      primaryCtaIcon = <BookOpen size={20} weight="fill" />;
    }
  }

  if (!targetLessonId && effectiveFocus !== "exam" && effectiveFocus !== "workplace") {
    const zeroStartCourse =
      beginnerDisclosureActive && !enrollment
        ? catalog.data?.find(
            (c) => ZERO_START_COURSE_IDS.has(c.id) && c.language === lang,
          )
        : undefined;
    primaryCtaTarget = enrollment
      ? `courses/${enrollment.courseId}`
      : zeroStartCourse
        ? `courses/${zeroStartCourse.id}`
        : "courses";
    primaryCtaLabel = enrollment
      ? locale === "vi"
        ? "Mở khóa học hiện tại"
        : locale === "zh"
          ? "打开当前课程"
          : "Open current course"
      : zeroStartCourse
        ? locale === "vi"
          ? `Bắt đầu từ số 0 (${zeroStartCourse.level})`
          : locale === "zh"
            ? `零基础快速入门 (${zeroStartCourse.level})`
            : `Zero-Start Survival (${zeroStartCourse.level})`
        : locale === "vi"
          ? "Chọn hoặc mở khóa học"
          : locale === "zh"
            ? "选择或打开课程"
            : "Choose or open a course";
  }

  const quickSettingsLabel =
    lang === "zh"
      ? pinyinEnabled
        ? locale === "vi"
          ? "Thiết lập nhanh (Pinyin: Bật)"
          : locale === "zh"
            ? "快捷偏好设置（拼音: 开）"
            : "Quick settings (Pinyin: ON)"
        : locale === "vi"
          ? "Thiết lập nhanh (Pinyin: Tắt)"
          : locale === "zh"
            ? "快捷偏好设置（拼音: 关）"
            : "Quick settings (Pinyin: OFF)"
      : locale === "vi"
        ? "Thiết lập nhanh (15 phút/ngày)"
        : locale === "zh"
          ? "快捷偏好设置（15 分钟/天）"
          : "Quick settings (15m/day)";
  const deckDetailsLabel =
    locale === "vi"
      ? "Mục tiêu ưu tiên, câu mẫu & từ vựng"
      : locale === "zh"
        ? "课程重点、例句与核心词汇"
        : "Learning focus, sample & vocabulary";
  const listenBtnLabel =
    playingAudio === focusSentence
      ? locale === "zh"
        ? "正在播放…"
        : locale === "vi"
          ? "Đang phát…"
          : "Playing…"
      : locale === "zh"
        ? "试听例句发音"
        : locale === "vi"
          ? "Nghe câu mẫu"
          : "Listen to sample sentence";

  return (
    <section
      className="card glass-card direct-action-deck decluttered-deck"
      data-liquid-glass="slab"
      aria-label={locale === "zh" ? "一触即学工作站" : (locale === "vi" ? "Trạm học nhanh 1-chạm" : "1-Tap Direct Action Station")}
    >
      <div className="deck-header-row">
        <div className="deck-track-badges">
          <Badge>{trackBadgeLabel}</Badge>
          <span className="streak-pill" data-testid="streak-pill">
            {(state.data?.streak ?? 0) > 0 ? (
              <LivingFlameEffect
                streakDays={state.data!.streak}
                label={locale === "zh" ? "天打卡" : locale === "vi" ? "ngày" : "days"}
                size="sm"
              />
            ) : (
              <span>
                {locale === "zh"
                  ? "开启今日打卡"
                  : locale === "vi"
                    ? "Khởi đầu chuỗi mới"
                    : "Start today"}
              </span>
            )}
          </span>
        </div>

        <div className="deck-header-actions">
          <button
            type="button"
            className="inline-audio-play-btn deck-icon-btn"
            onClick={() => playSample(focusSentence)}
            title={listenBtnLabel}
            aria-label={listenBtnLabel}
          >
            <SpeakerHigh size={18} weight="bold" aria-hidden="true" />
          </button>
          <div className="hero-quick-settings-pill" ref={settingsPopoverRef}>
            <button
              type="button"
              className="quick-settings-btn deck-icon-btn"
              aria-expanded={showSettingsPopover}
              aria-label={quickSettingsLabel}
              onClick={() => setShowSettingsPopover(!showSettingsPopover)}
              title={quickSettingsLabel}
            >
              <Gear size={18} weight="bold" aria-hidden="true" />
            </button>
            {showSettingsPopover && (
              <div className="quick-settings-popover card glass-card">
                <div className="popover-row">
                  <span>{locale === "zh" ? "语音拼音标注：" : (locale === "vi" ? "Phiên âm / Pinyin:" : "Phonetics / Pinyin:")}</span>
                  <button
                    type="button"
                    className={`mini-pill ${pinyinEnabled ? "active" : ""}`}
                    onClick={togglePinyin}
                  >
                    {pinyinEnabled ? (locale === "zh" ? "已开启" : (locale === "vi" ? "Đang Bật" : "ON")) : (locale === "zh" ? "已关闭" : (locale === "vi" ? "Đang Tắt" : "OFF"))}
                  </button>
                </div>
                <div className="popover-row">
                  <span>{locale === "zh" ? "完整偏好设置：" : (locale === "vi" ? "Toàn bộ cài đặt:" : "Full Settings:")}</span>
                  <button
                    type="button"
                    className="mini-pill"
                    onClick={() => go("settings")}
                  >
                    <AppIcon name="external-link" size={16} /> {locale === "zh" ? "打开设置" : (locale === "vi" ? "Mở Cài đặt" : "Open Settings")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="deck-compact-summary-row">
        <div className="deck-compact-meta">
          <h2 className="deck-compact-title">{lessonTitle}</h2>
          <p className="deck-compact-sentence">{focusSentence}</p>
        </div>
        <div className="deck-actions-row">
          <button
            type="button"
            className="secondary-btn primary-hero-cta"
            onClick={() => go(primaryCtaTarget)}
            data-testid="primary-hero-cta"
            data-focus-target={primaryCtaTarget}
          >
            {primaryCtaIcon}
            <span>{primaryCtaLabel}</span>
            <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </button>
          {beginnerDisclosureActive && changeOnboardingMode && (
            <button
              type="button"
              className="secondary-btn"
              data-testid="study-unlock-all-btn"
              onClick={() => changeOnboardingMode("standard")}
            >
              {unlockAllFeaturesLabel(locale)}
            </button>
          )}
        </div>
      </div>

      {priorityRecommendations.length > 0 && (
        <div
          className="deck-recommendations-banner"
          data-testid="deck-recommendations-banner"
        >
          <div className="recommendations-banner-title">
            <Target size={16} weight="fill" className="focus-rec-sparkle" aria-hidden="true" />
            <span>
              {locale === "vi"
                ? "Ưu tiên ôn luyện theo kết quả Đánh giá đầu vào:"
                : locale === "zh"
                  ? "基于入学评测的优先强化建议："
                  : "Priority Practice from Placement Assessment:"}
            </span>
          </div>
          <div className="recommendations-pills-list">
            {priorityRecommendations.map((rec) => (
              <div
                key={rec.skill}
                className={`priority-rec-pill skill-${rec.skill}`}
              >
                <span className="skill-rec-name">
                  {rec.skill === "listening"
                    ? (locale === "vi" ? "Nghe hiểu" : locale === "zh" ? "听力" : "Listening")
                    : rec.skill === "reading"
                      ? (locale === "vi" ? "Đọc hiểu" : locale === "zh" ? "阅读" : "Reading")
                      : rec.skill === "writing"
                        ? (locale === "vi" ? "Viết & Cấu trúc" : locale === "zh" ? "书写" : "Writing")
                        : (locale === "vi" ? "Phản xạ Nói" : locale === "zh" ? "口语" : "Speaking")}
                </span>
                <span className="skill-rec-score">{rec.score}%</span>
                <span className="skill-rec-badge">
                  {locale === "vi"
                    ? "Cần củng cố"
                    : locale === "zh"
                      ? "重点提升"
                      : "Focus area"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <details className="home-deck-details" data-testid="home-focus-vocab-details">
        <summary className="home-details-summary">
          <Compass size={18} weight="bold" aria-hidden="true" />
          <span>{deckDetailsLabel}</span>
        </summary>
        <div className="home-deck-details-body">
          <div className="enrollment-focus-selector" data-testid="enrollment-focus-selector">
            <div className="focus-selector-header">
              <span className="focus-selector-title">
                <strong>{focusConfig.title}</strong>
              </span>
            </div>

            <div className="focus-pills-track" role="tablist" aria-label={focusConfig.title}>
              {visibleFocusOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={effectiveFocus === opt.id}
                  className={`focus-pill-btn ${effectiveFocus === opt.id ? "active" : ""}`}
                  onClick={() => handleSelectFocus(opt.id)}
                  data-testid={`focus-pill-${opt.id}`}
                  title={opt.desc}
                >
                  <span className="focus-pill-icon">{renderFocusIcon(opt.id)}</span>
                  <span className="focus-pill-label">{opt.label}</span>
                  <span className="focus-pill-sub">{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="deck-focus-content">
            {selectedFocus === "smart_auto" && topPriorityRec ? (
              <div className="deck-goal-banner smart-auto-highlight">
                <AppIcon name="zap" tone="rose" size={16} />
                <span>
                  {locale === "vi"
                    ? `Tự động tối ưu: Ưu tiên củng cố kỹ năng ${
                        topPriorityRec.skill === "listening"
                          ? "Nghe hiểu"
                          : topPriorityRec.skill === "reading"
                            ? "Đọc hiểu"
                            : topPriorityRec.skill === "writing"
                              ? "Viết & Cấu trúc"
                              : "Phản xạ Nói"
                      } (${topPriorityRec.score}% < 70%)`
                    : locale === "zh"
                      ? `智能自适应：优先强化 ${topPriorityRec.skill}（${topPriorityRec.score}% < 70%）`
                      : `Smart Auto: Prioritizing ${topPriorityRec.skill} (${topPriorityRec.score}% < 70%)`}
                </span>
              </div>
            ) : selectedFocus === "communication" ? (
              <div className="deck-goal-banner communication-highlight">
                <AppIcon name="mic" tone="cyan" size={16} />
                <span>
                  {locale === "vi"
                    ? "Mục tiêu: Giao tiếp thực tế — Rèn luyện Nghe & Phát âm khẩu hình chuẩn"
                    : locale === "zh"
                      ? "重点：实用情景交流 — 强化听力理解与发音口型"
                      : "Target: Practical Communication — Focus on Listening & Pronunciation"}
                </span>
              </div>
            ) : selectedFocus === "academic" ? (
              <div className="deck-goal-banner academic-highlight">
                <AppIcon name="book-open" tone="emerald" size={16} />
                <span>
                  {locale === "vi"
                    ? "Mục tiêu: Đọc & Viết học thuật — Cấu trúc câu & Luyện viết 3 bước"
                    : locale === "zh"
                      ? "重点：学术读写进阶 — 掌握核心句型与三步写作"
                      : "Target: Academic Reading & Writing — Deep Comprehension & 3-Step Writing"}
                </span>
              </div>
            ) : selectedFocus === "exam" ? (
              <div className="deck-goal-banner exam-highlight">
                <AppIcon name="target" tone="indigo" size={16} />
                <span>
                  {locale === "vi"
                    ? "Mục tiêu: Luyện thi chứng chỉ — Bẫy đề thi & Ngân hàng Đề thi thử"
                    : locale === "zh"
                      ? "重点：考级冲刺备考 — 全真客观题与模拟考场"
                      : "Target: Exam Certification — Master Timed Mock Exams"}
                </span>
              </div>
            ) : selectedFocus === "workplace" ? (
              <div className="deck-goal-banner workplace-highlight">
                <AppIcon name="briefcase" tone="rose" size={16} />
                <span>
                  {locale === "vi"
                    ? "Mục tiêu: Ứng dụng công việc — Thuật ngữ thực chiến & Email chuyên môn"
                    : locale === "zh"
                      ? "重点：职场与专业应用 — 掌握行业词汇与工作邮件"
                      : "Target: Workplace & Career — Domain Terminology & Communication"}
                </span>
              </div>
            ) : (
              <div className="deck-goal-banner">
                <Target size={16} weight="fill" aria-hidden="true" />
                <span>{locale === "zh" ? "今日学习目标: " : (locale === "vi" ? "Mục tiêu hôm nay: " : "Today's Target: ")}{dailyGoal}</span>
              </div>
            )}

            <div className="action-deck-vocab-row">
              <span className="vocab-row-title">{locale === "zh" ? "核心重点词汇：" : (locale === "vi" ? "Từ vựng trọng tâm:" : "Key Vocabulary:")}</span>
              <div className="vocab-chips-list">
                {vocabList.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="vocab-chip"
                    onClick={() => playSample(item.term)}
                    title={`${item.term}: ${item.meaning}`}
                  >
                    <span className="vocab-term">{item.term}</span>
                    {pinyinEnabled && item.pinyin && <span className="vocab-pinyin">({item.pinyin})</span>}
                    <span className="vocab-meaning">· {item.meaning}</span>
                    <SpeakerHigh size={16} weight="bold" className="vocab-audio-icon" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </details>
    </section>
  );
}

function PetVitalChip() {
  const { t, locale, user, go, revision } = useApp();
  const petReq = useData<PetSnapshot>(user ? "/pet" : "", revision);
  const snapshot = petReq.data;
  if (!snapshot) return null;

  return (
    <button
      type="button"
      className="dashboard-pet-chip"
      data-testid="dashboard-pet-chip"
      onClick={() => go("pet")}
    >
      <PawPrint size={16} weight="duotone" />
      <span>
        {snapshot.adopted && snapshot.pet
          ? `${snapshot.pet.petName} · ${snapshot.pet.hunger}% · ${snapshot.pet.bondXp} XP`
          : locale === "vi"
            ? "Nhận nuôi bạn đồng hành"
            : locale === "zh"
              ? "领养学习伙伴"
              : t("pet")}
      </span>
    </button>
  );
}

export function Dashboard() {
  const {
    t,
    locale,
    user,
    go,
    revision,
    setCompletedZeroStartLessons,
  } = useApp();

  const state = useData<DashboardData>(user ? "/dashboard" : "", revision),
    catalog = useData<Course[]>("/courses");
  const analytics = useData<StudyAnalyticsPayload>(user ? "/analytics/study?range=90d" : "", revision);
  const review = useData<
    {
      id: string;
      title: Record<string, string>;
      lessonId: string;
      mistakes: number;
    }[]
  >(user ? "/review" : "", revision);

  useEffect(() => {
    if (state.data?.enrollments) {
      setCompletedZeroStartLessons?.(
        countCompletedZeroStartLessons(state.data.enrollments),
      );
    }
  }, [state.data?.enrollments, setCompletedZeroStartLessons]);

  useEffect(() => {
    if (typeof state.data?.streak === "number") {
      window.dispatchEvent(
        new CustomEvent("polyglot:streak-updated", { detail: { streak: state.data.streak } }),
      );
    }
  }, [state.data?.streak]);
  const reorderedEnrollments = useMemo(() => {
    if (!state.data?.enrollments) return [];
    return [...state.data.enrollments];
  }, [state.data?.enrollments]);
  const [miniQuizPasses, setMiniQuizPasses] = useState(() =>
    readPassedMiniQuizzes(user?.id).length,
  );
  useEffect(() => {
    const syncMiniQuiz = () =>
      setMiniQuizPasses(readPassedMiniQuizzes(user?.id).length);
    syncMiniQuiz();
    window.addEventListener("polyglot:mini-quiz-updated", syncMiniQuiz);
    return () =>
      window.removeEventListener("polyglot:mini-quiz-updated", syncMiniQuiz);
  }, [user?.id]);
  return (
    <>
      <PageHeader
        title={t("welcome")}
        description={`${user.name} — ${t("intro")}`}
      >
        <PetVitalChip />
      </PageHeader>
      <LoadState {...state} />
      <WayfindingDashboard />
      <DirectActionDeck state={state} catalog={catalog} />
      <DailyStudyPlan hidePlacementRecs />
      {state.data && (
        <details className="home-secondary-details" data-testid="home-stats-details">
          <summary className="home-details-summary">
            <span>
              {locale === "vi"
                ? "Thống kê, khóa học & ôn tập"
                : locale === "zh"
                  ? "学习统计、课程与复习"
                  : "Stats, courses & review"}
            </span>
          </summary>
          <div className="home-secondary-details-body">
          <LearnerLevelBar
            completedLessons={state.data.completed}
            studySessions={state.data.studySessions}
            streak={state.data.streak}
            miniQuizPasses={miniQuizPasses}
            locale={locale}
          />
          <div className="stats-row">
            {(
              [
                ["completed", state.data.completed, "check-circle", "emerald"],
                ["sessions", state.data.studySessions, "clock", "sapphire"],
              ] as const
            ).map(([label, value, iconName, tone]) => (
              <div key={label} className="stat-card" data-liquid-glass="card">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                  <span className="metric">{value}</span>
                  <AppIcon name={iconName} tone={tone} size={22} />
                </div>
                <span>{t(label)}</span>
              </div>
            ))}
          </div>
          <div className="dashboard-grid">
            <section className="card continue-card" data-liquid-glass="card">
              <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <AppIcon name="compass" tone="sapphire" size={20} />
                <span>{t("start")}</span>
              </h2>
              {reorderedEnrollments.length ? (
                <div className="course-rows-list">
                  {reorderedEnrollments.map((e) => (
                    <button
                      className="course-row"
                      key={e.id}
                      onClick={() => go(`courses/${e.courseId}`)}
                    >
                      <div>
                        <Badge>{e.language.toUpperCase()}</Badge>
                        <h3>
                          {text(
                            (Array.isArray(catalog.data)
                              ? catalog.data.find((c) => c.id === e.courseId)?.title
                              : undefined) ?? {},
                            locale,
                          )}
                        </h3>
                        <CourseProgress
                          completed={Array.isArray(e.completedLessons) ? e.completedLessons.length : 0}
                          total={
                            (Array.isArray(catalog.data)
                              ? catalog.data.find((c) => c.id === e.courseId)?.lessonCount
                              : undefined) ?? 0
                          }
                        />
                      </div>
                      <span style={{ display: "inline-flex", alignItems: "center" }}>
                        <AppIcon name="external-link" size={14} tone="cyan" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <p>{t("noCourse")}</p>
                  <button className="primary" onClick={() => go("courses")}>
                    {t("chooseCourse")}
                  </button>
                </>
              )}
            </section>
            <section className="card review-card" data-liquid-glass="card">
              <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <AppIcon name="rotate-ccw" tone="crimson" size={20} />
                <span>{t("review")}</span>
              </h2>
              <p>{t("reviewIntro")}</p>
              {review.data?.length ? (
                <div className="review-rows-list">
                  {review.data.map((r) => (
                    <button
                      className="review-row"
                      key={r.id}
                      onClick={() => go(`lesson/${r.lessonId}`)}
                    >
                      <strong>{text(r.title, locale)}</strong>
                      <span>{r.mistakes} ×</span>
                    </button>
                  ))}
                </div>
              ) : (
                <Empty>{t("emptyReview")}</Empty>
              )}
            </section>
            <section className="card calendar-card" data-liquid-glass="card">
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <AppIcon name="flame" tone="rose" size={18} />
                <span>{t("streak")}</span>
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", marginBottom: "10px" }}>
                {(() => {
                  const todayStamp = (state.data.serverTime ?? "").slice(0, 10);
                  const heatmapList = Array.isArray(analytics.data?.heatmap) ? analytics.data.heatmap : [];
                  const activeDaysList = Array.isArray(state.data.activeDays) ? state.data.activeDays : [];
                  const todayCount = heatmapList.find((h) => h.day === todayStamp)?.count ?? (activeDaysList.includes(todayStamp) ? 1 : 0);
                  const pct = Math.min(1, todayCount / DAILY_GOAL_LESSONS);
                  const r = 20;
                  const circ = 2 * Math.PI * r;
                  return (
                    <div data-testid="daily-goal-ring" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
                        <circle cx="26" cy="26" r={r} fill="none" stroke="var(--border)" strokeWidth="5" />
                        <circle
                          cx="26"
                          cy="26"
                          r={r}
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={circ * (1 - pct)}
                          transform="rotate(-90 26 26)"
                        />
                        <text x="26" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
                          {todayCount}/{DAILY_GOAL_LESSONS}
                        </text>
                      </svg>
                      <span style={{ fontSize: "0.82rem" }}>
                        {locale === "vi" ? "Mục tiêu ngày" : locale === "zh" ? "每日目标" : "Daily Goal"}
                      </span>
                    </div>
                  );
                })()}
                {analytics.data && (
                  <span className="badge" data-testid="study-freeze-badge">
                    {locale === "vi" ? `Khiên chuỗi: ${analytics.data.freezeAvailable}` : locale === "zh" ? `连胜盾: ${analytics.data.freezeAvailable}` : `Shields: ${analytics.data.freezeAvailable}`}
                  </span>
                )}
              </div>
              <div className="activity-grid" data-testid="study-heatmap-90d">
                {Array.isArray(analytics.data?.heatmap) && analytics.data.heatmap.length
                  ? analytics.data.heatmap.slice(-90).map((cell) => (
                      <span
                        key={cell.day}
                        title={`${cell.day}: ${cell.count}`}
                        className={cell.intensity > 0 ? "day studied" : "day"}
                        style={{ backgroundColor: heatmapLevelColor(cell.intensity) }}
                      />
                    ))
                  : studyDays(
                      state.data.serverTime ?? new Date().toISOString(),
                      state.data.streakTimezone,
                    ).map((stamp) => (
                      <span
                        key={stamp}
                        title={stamp}
                        className={
                          Array.isArray(state.data!.activeDays) && state.data!.activeDays.includes(stamp)
                            ? "day studied"
                            : "day"
                        }
                      />
                    ))}
              </div>
              {analytics.data?.skills && (
                <div data-testid="skill-radar-summary" style={{ display: "grid", gap: "8px", marginTop: "12px" }}>
                  <strong style={{ fontSize: "0.86rem" }}>
                    {locale === "vi" ? "Biểu đồ 5 kỹ năng" : locale === "zh" ? "五项技能雷达" : "5-Skill Mastery Radar"}
                  </strong>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <svg width="130" height="130" viewBox="0 0 130 130" aria-label="Skill radar">
                      {(() => {
                        const skillNames = ["reading", "listening", "speaking", "writing", "typing"];
                        const cx = 65, cy = 65, maxR = 48;
                        const pts = skillNames.map((sk, idx) => {
                          const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / skillNames.length;
                          const acc = Math.max(20, analytics.data?.skills?.[sk]?.accuracy ?? 55);
                          const radius = (acc / 100) * maxR;
                          return `${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`;
                        });
                        const outer = skillNames.map((_, idx) => {
                          const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / skillNames.length;
                          return `${(cx + Math.cos(angle) * maxR).toFixed(1)},${(cy + Math.sin(angle) * maxR).toFixed(1)}`;
                        });
                        return (
                          <>
                            <polygon points={outer.join(" ")} fill="none" stroke="var(--border)" strokeWidth="1" />
                            <polygon points={pts.join(" ")} fill="rgba(56, 189, 248, 0.25)" stroke="#38BDF8" strokeWidth="2" />
                          </>
                        );
                      })()}
                    </svg>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", fontSize: "0.78rem" }}>
                      {(["reading", "listening", "speaking", "writing", "typing"] as const).map((sk) => (
                        <span key={sk} className="badge">
                          {sk}: {analytics.data?.skills?.[sk]?.accuracy ?? 0}%
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div data-testid="dashboard-achievements" style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "10px" }}>
                {computeAchievements({
                  completedLessons: state.data.completed,
                  studySessions: state.data.studySessions,
                  streak: state.data.streak,
                  miniQuizPasses,
                }).map((a) => (
                  <span
                    key={a.id}
                    className="badge"
                    style={{ opacity: a.unlocked ? 1 : 0.5 }}
                    title={a.description[locale]}
                  >
                    {a.unlocked ? "★ " : ""}{a.title[locale]} ({a.progress}/{a.target})
                  </span>
                ))}
              </div>
            </section>
          </div>
          </div>
        </details>
      )}
    </>
  );
}
export function Catalog() {
  const {
    t,
    locale,
    go,
    user,
    revision,
    activeCourseLanguage,
    setActiveCourseLanguage,
    beginnerDisclosureActive,
    changeOnboardingMode,
    setCompletedZeroStartLessons,
  } = useApp();
  const state = useData<Course[]>("/courses");
  const enrolled = useData<Enrollment[]>(user ? "/enrollments" : "", revision);

  useEffect(() => {
    if (enrolled.data) {
      setCompletedZeroStartLessons?.(
        countCompletedZeroStartLessons(enrolled.data),
      );
    }
  }, [enrolled.data, setCompletedZeroStartLessons]);
  const c = learnerCopy(locale);
  const [language, setLanguage] = useState(() => {
    if (
      activeCourseLanguage === "en" ||
      activeCourseLanguage === "zh" ||
      activeCourseLanguage === "vi"
    ) {
      return activeCourseLanguage;
    }
    try {
      return localStorage.getItem(`polyglot.catalog.${user.id}`) ?? "en";
    } catch {
      return "en";
    }
  });
  const [lessonQuery, setLessonQuery] = useState("");
  const [lessonSearchResult, setLessonSearchResult] =
    useState<LessonSearchResponse | null>(null);
  const [searchingLessons, setSearchingLessons] = useState(false);
  const [lessonSearchError, setLessonSearchError] = useState<DisplayError>("");

  useEffect(() => {
    if (activeCourseLanguage && activeCourseLanguage !== language) {
      setLanguage(activeCourseLanguage);
    }
  }, [activeCourseLanguage]);

  useEffect(() => {
    const trimmed = lessonQuery.trim();
    if (!trimmed) {
      setLessonSearchResult(null);
      setSearchingLessons(false);
      setLessonSearchError("");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearchingLessons(true);
      setLessonSearchError("");
      searchLessons(trimmed, undefined, 12, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) setLessonSearchResult(res);
        })
        .catch((err) => {
          if (!controller.signal.aborted) {
            setLessonSearchResult(null);
            setLessonSearchError(err instanceof Error ? err : new Error("Search failed"));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchingLessons(false);
        });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [lessonQuery]);

  const languages = [
    ...new Set(state.data?.map((course) => course.language) ?? []),
  ];
  const selected = languages.includes(language) ? language : languages[0];
  const searchPlaceholder =
    locale === "vi"
      ? "Tìm bài học (Việt, Anh, 中文, Pinyin)..."
      : locale === "zh"
        ? "搜索课程（中文 / Pinyin / EN / VI）..."
        : "Search lessons (VI, EN, 中文, Pinyin)...";
  const studyHitLabel =
    locale === "vi" ? "Học ngay" : locale === "zh" ? "开始学习" : "Study";

  return (
    <>
      <PageHeader title={t("courses")} />
      <WayfindingDashboard />
      <LoadState {...state} />
      <div className="lesson-search-bar-panel" data-testid="lesson-search-panel">
        <div className="lesson-search-input-row">
          <MagnifyingGlass size={18} weight="bold" aria-hidden="true" />
          <input
            type="search"
            value={lessonQuery}
            onChange={(e) => setLessonQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            data-testid="lesson-search-input"
          />
          {searchingLessons && <span className="muted">{t("loading")}</span>}
        </div>
        <Alert>{lessonSearchError}</Alert>
        {lessonQuery.trim() && lessonSearchResult && (
          <div className="lesson-search-output">
            {lessonSearchResult.items.length > 0 ? (
              <div className="lesson-search-results">
                {lessonSearchResult.items.map((hit) => {
                  const isEnrolled = Boolean(
                    (Array.isArray(enrolled.data) ? enrolled.data : []).some((e) => e.courseId === hit.courseId),
                  );
                  return (
                    <button
                      key={hit.lessonId}
                      type="button"
                      className="lesson-search-hit"
                      onClick={() =>
                        go(isEnrolled ? `lesson/${hit.lessonId}` : `courses/${hit.courseId}`)
                      }
                    >
                      <div className="lesson-search-hit-head">
                        <Badge>{hit.courseLanguage.toUpperCase()}</Badge>
                        <Badge>{hit.courseLevel}</Badge>
                        <span className="lesson-search-hit-cta">{studyHitLabel}</span>
                      </div>
                      <strong>{text(hit.title, locale)}</strong>
                      <span className="lesson-search-hit-meta">
                        {text(hit.courseTitle, locale)} · {hit.minutes}m
                      </span>
                      {hit.snippet && <span className="muted">{hit.snippet}</span>}
                    </button>
                  );
                })}
              </div>
            ) : lessonSearchResult.fallbackSuggestions.length > 0 ? (
              <div>
                <p className="muted">
                  {locale === "vi"
                    ? "Bài học gợi ý"
                    : locale === "zh"
                      ? "推荐课程"
                      : "Suggested lessons"}
                </p>
                <div className="lesson-search-results">
                  {lessonSearchResult.fallbackSuggestions.map((hit) => {
                    const isEnrolled = Boolean(
                      (Array.isArray(enrolled.data) ? enrolled.data : []).some((e) => e.courseId === hit.courseId),
                    );
                    return (
                      <button
                        key={hit.lessonId}
                        type="button"
                        className="lesson-search-hit"
                        onClick={() =>
                          go(isEnrolled ? `lesson/${hit.lessonId}` : `courses/${hit.courseId}`)
                        }
                      >
                        <div className="lesson-search-hit-head">
                          <Badge>{hit.courseLanguage.toUpperCase()}</Badge>
                          <Badge>{hit.courseLevel}</Badge>
                          <span className="lesson-search-hit-cta">{studyHitLabel}</span>
                        </div>
                        <strong>{text(hit.title, locale)}</strong>
                        <span className="lesson-search-hit-meta">
                          {text(hit.courseTitle, locale)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="muted">
                {locale === "vi"
                  ? "Không tìm thấy bài học phù hợp."
                  : locale === "zh"
                    ? "未找到匹配的课程。"
                    : "No matching lessons found."}
              </p>
            )}
          </div>
        )}
      </div>
      <div
        className="course-language-picker"
        role="group"
        aria-label={c.language}
      >
        {languages.map((code) => (
          <button
            key={code}
            type="button"
            className={selected === code ? "active" : undefined}
            aria-pressed={selected === code}
            onClick={() => {
              setLanguage(code);
              setActiveCourseLanguage?.(code);
              try {
                localStorage.setItem(`polyglot.catalog.${user.id}`, code);
              } catch {
                /* Selection still works without storage. */
              }
            }}
          >
            {code === "en" ? c.en : code === "zh" ? c.zh : code === "vi" ? c.vi : code.toUpperCase()}
          </button>
        ))}
      </div>
      {(selected === "en" || selected === "zh" || selected === "vi") && (state.data?.some((course) => course.language === selected) ?? false) && (
        <section className="card catalog-mastery-path" data-liquid-glass="card">
          <div className="mastery-path-header">
            <div>
              <h2>
                {selected === "zh"
                  ? locale === "vi"
                    ? "Lộ trình tự học Tiếng Trung (HSK 0–6+)"
                    : locale === "zh"
                      ? "中文自学进阶路线（HSK 0–6+）"
                      : "Chinese Self-Study Path (HSK 0–6+)"
                  : selected === "vi"
                    ? locale === "vi"
                      ? "Lộ trình tự học Tiếng Việt (Thanh điệu & Sinh tồn A0)"
                      : locale === "zh"
                        ? "越南语零基础路线（声调与日常 A0）"
                        : "Vietnamese Self-Study Path (Tones & Survival A0)"
                    : locale === "vi"
                      ? "Lộ trình tự học Tiếng Anh (A0 → CEFR C2)"
                      : locale === "zh"
                        ? "英语自学进阶路线（零基础 A0 → CEFR C2）"
                        : "English Self-Study Path (Zero-Start A0 → CEFR C2)"}
              </h2>
              <p className="muted">
                {locale === "vi"
                  ? "Chọn chặng phù hợp năng lực hiện tại; hoàn thành từng bài cốt lõi kết hợp luyện nghe, nhại câu và đặt câu tự do."
                  : locale === "zh"
                    ? "按当前水平选择阶段，逐课结合听力、跟读、主动回忆测验与自由造句稳步提升。"
                    : "Start at your current band and pair core readings with listening, shadowing, active recall quizzes, and free sentence practice."}
              </p>
            </div>
            {beginnerDisclosureActive && changeOnboardingMode && (
              <button
                type="button"
                className="secondary-btn"
                data-testid="catalog-unlock-all-btn"
                onClick={() => changeOnboardingMode("standard")}
              >
                {unlockAllFeaturesLabel(locale)}
              </button>
            )}
          </div>
          <div className="mastery-path-steps">
            {(state.data ?? [])
              .filter((course) => course.language === selected)
              .slice()
              .sort((a, b) => courseLevelRank(a.level) - courseLevelRank(b.level))
              .map((course) => {
                const match = (Array.isArray(enrolled.data) ? enrolled.data : []).find((e) => e.courseId === course.id);
                const doneCount = match?.completedLessons.length ?? 0;
                const total = course.lessonCount || 1;
                const completedCourse = Boolean(match && doneCount >= total);
                return (
                  <button
                    key={`path-${course.id}`}
                    type="button"
                    className={`mastery-step-node ${completedCourse ? "is-complete" : match ? "is-active" : ""}`}
                    onClick={() => go(`courses/${course.id}`)}
                  >
                    <span className="mastery-step-level">
                      {formatCourseLevelLabel(course.level, locale)}
                    </span>
                    <strong className="mastery-step-title">{formatMasteryStepTitle(course, locale)}</strong>
                    <span className="mastery-step-meta">
                      {match
                        ? `${doneCount}/${total}`
                        : `${course.lessonCount} ${locale === "vi" ? "bài" : locale === "zh" ? "课" : "lessons"}`}
                    </span>
                  </button>
                );
              })}
          </div>
          <details className="self-study-routine-details">
            <summary className="clean-details-summary">
              <AppIcon name="chevron-right" size={14} className="details-chevron" />
              <span>
                {locale === "vi"
                  ? "Gợi ý chu trình tự học 30 phút/ngày (Miễn phí)"
                  : locale === "zh"
                    ? "每日 30 分钟免费高效自学节奏建议"
                    : "Suggested 30-Minute Daily Self-Study Routine"}
              </span>
            </summary>
            <ol className="self-study-routine-list">
              <li>
                {locale === "vi"
                  ? "5 phút — Ôn thẻ nhớ FSRS đến hạn tại Trạm ôn tập."
                  : locale === "zh"
                    ? "5 分钟 — 在复习站完成到期 FSRS 记忆卡片热身。"
                    : "5 min — Clear due FSRS cards in the SRS Review Deck."}
              </li>
              <li>
                {locale === "vi"
                  ? "10 phút — Nghe audio mẫu, đọc giải thích từ vựng và chép chính tả câu trọng tâm."
                  : locale === "zh"
                    ? "10 分钟 — 听课文示范音频、理解生词并完成句段听写。"
                    : "10 min — Listen to passage audio, review vocabulary, and practice dictation."}
              </li>
              <li>
                {locale === "vi"
                  ? "10 phút — Đọc nhại câu (Shadowing) rồi làm bài tập ở chế độ Active Recall ẩn bài đọc."
                  : locale === "zh"
                    ? "10 分钟 — 句段跟读并在“主动回忆”隐藏课文模式下完成练习。"
                    : "10 min — Shadow key sentences, then test memory with Active Recall passage masking."}
              </li>
              <li>
                {locale === "vi"
                  ? "5 phút — Đặt 1–2 câu tự do với từ khóa bài học và khai thác câu chưa chắc vào hàng đợi ôn."
                  : locale === "zh"
                    ? "5 分钟 — 用本课关键词自由造句，并把生疏词句采入复习队列。"
                    : "5 min — Write 1–2 original sentences using key terms and mine tricky phrases into SRS."}
              </li>
            </ol>
            <div className="routine-quick-links">
              <button type="button" className="secondary-btn" onClick={() => go("srs")}>
                {locale === "vi" ? "Mở Thẻ nhớ SRS" : locale === "zh" ? "前往 FSRS 记忆卡" : "Open SRS Deck"}
              </button>
              <button type="button" className="secondary-btn" onClick={() => go("workshop")}>
                {locale === "vi" ? "Mở Xưởng luyện tập" : locale === "zh" ? "打开练习工坊" : "Open Workshop"}
              </button>
            </div>
          </details>
        </section>
      )}
      <div className="course-grid">
        {(state.data ?? [])
          .filter((course) => course.language === selected)
          .slice()
          .sort((a, b) => courseLevelRank(a.level) - courseLevelRank(b.level))
          .map((course, i) => (
            <button
              className="card course-card"
              data-liquid-glass="card"
              aria-label={text(course.title, locale)}
              key={course.id}
              onClick={() => go(`courses/${course.id}`)}
            >
              <div className="course-card-head">
                <span className="course-crest" aria-hidden="true">
                  <AppIcon
                    name="book-open"
                    tone={
                      course.language === "zh"
                        ? "rose"
                        : course.language === "vi"
                          ? "emerald"
                          : "sapphire"
                    }
                    size={18}
                  />
                </span>
                <Badge>{formatCourseLevelLabel(course.level, locale)}</Badge>
              </div>
              <h2>{text(course.title, locale)}</h2>
              <p>{text(course.description, locale)}</p>
              <small>
                {course.lessonCount} {c.lessons}
              </small>
              {Array.isArray(enrolled.data) &&
                enrolled.data.some((e) => e.courseId === course.id) && (
                  <CourseProgress
                    completed={
                      enrolled.data.find((e) => e.courseId === course.id)!
                        .completedLessons.length
                    }
                    total={course.lessonCount}
                  />
                )}
            </button>
          ))}
      </div>
    </>
  );
}
export function CoursePage({ id }: { id: string }) {
  const { t, locale, go, refresh, revision, user } = useApp();
  const state = useData<
      Course & {
        release?: CurriculumRelease;
        lessons: (LessonSummary & { version: number })[];
      }
    >(id ? `/courses/${encodeURIComponent(id)}` : "", revision),
    enrolled = useData<Enrollment[]>(user ? "/enrollments" : "", revision);
  const [goals, setGoals] = useState<string[]>([]),
    [phoneticChoice, setPhoneticChoice] = useState<{
      enrollmentId: string;
      value: boolean;
    } | null>(null),
    [savingPhonetics, setSavingPhonetics] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const e = (Array.isArray(enrolled.data) ? enrolled.data : []).find((e) => e.courseId === id);
  const [reusingPlacement, setReusingPlacement] = useState(false);
  const [activeMiniQuiz, setActiveMiniQuiz] = useState<{
    checkpointIndex: number;
    lessons: LessonSummary[];
  } | null>(null);
  const [passedMiniQuizIds, setPassedMiniQuizIds] = useState<number[]>(() =>
    readPassedMiniQuizzes(user?.id),
  );
  useEffect(() => {
    setPassedMiniQuizIds(readPassedMiniQuizzes(user?.id));
  }, [user?.id]);
  const reuseRequest = useRef<AbortController | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      reuseRequest.current?.abort();
    };
  }, []);
  async function reusePlacement() {
    const source = state.data?.access?.reusablePlacement;
    if (!source || reuseRequest.current) return;
    const controller = new AbortController();
    reuseRequest.current = controller;
    setReusingPlacement(true);
    setError("");
    try {
      await api(
        `/courses/${encodeURIComponent(id)}/placement-access`,
        "POST",
        { attemptId: source.attemptId },
        controller.signal,
      );
      if (!controller.signal.aborted && alive.current) refresh();
    } catch (error) {
      if (!controller.signal.aborted && alive.current && (error as any)?.name !== "AbortError") {
        setError(error as Error);
        refresh();
      }
    } finally {
      if (!controller.signal.aborted && alive.current) {
        reuseRequest.current = null;
        setReusingPlacement(false);
      }
    }
  }
  const accessAllowed =
    !state.data?.access || state.data.access.state === "granted";
  const c = learnerCopy(locale);
  const curriculum = curriculumCopy(locale);
  const requiredIds = new Set(
    e?.requiredLessonIds ??
      state.data?.release?.requiredLessonIds ??
      state.data?.lessons.map((l) => l.id) ??
      [],
  );
  const requiredLessons =
    state.data?.lessons.filter((l) => requiredIds.has(l.id)) ?? [];
  const optionalLessons =
    state.data?.lessons.filter((l) => !requiredIds.has(l.id)) ?? [];
  async function preferences(patch: Partial<Enrollment>) {
    if (!e) return;
    try {
      await api(`/enrollments/${e.id}/preferences`, "PATCH", patch);
      if (alive.current) refresh();
      return true;
    } catch (e) {
      if (alive.current) setError(e as Error);
      return false;
    }
  }
  return (
    <>
      <LoadState loading={state.loading||enrolled.loading} error={state.error||enrolled.error} />
      {(state.error || enrolled.error) && !state.loading && !enrolled.loading && (
        <div className="course-error-actions" style={{ display: "flex", gap: "10px", marginTop: "12px", flexWrap: "wrap" }}>
          <button type="button" className="primary" onClick={() => go("courses")}>
            {t("courses")}
          </button>
          <button type="button" onClick={() => go("home")}>
            {t("home")}
          </button>
        </div>
      )}
      <Alert>{error}</Alert>
      {state.data && !enrolled.loading && !enrolled.error && (
        <>
          <PageHeader
            title={text(state.data.title, locale)}
            description={text(state.data.description, locale)}
          >
            <Badge>
              {state.data.language.toUpperCase()} · {state.data.level}
            </Badge>
          </PageHeader>
          <div className="course-detail-grid">
            <section className="course-main-column">
              {e && (
                <section className="card course-overview">
                  <CourseProgress
                    completed={
                      requiredLessons.filter((lesson) =>
                        e.completedLessons.includes(lesson.id),
                      ).length
                    }
                    total={requiredLessons.length}
                  />
                  <p>
                    {c.remaining}:{" "}
                    {
                      requiredLessons.filter(
                        (lesson) => !e.completedLessons.includes(lesson.id),
                      ).length
                    }
                  </p>
                  {accessAllowed &&
                    e.placementLevel !== null &&
                    (() => {
                      const next = requiredLessons.find(
                        (lesson) =>
                          !e.completedLessons.includes(lesson.id) &&
                          lesson.level >= e.placementLevel!,
                      );
                      return next ? (
                        <button
                          className="primary"
                          onClick={() => go(`lesson/${next.id}`)}
                        >
                          {c.next}: {text(next.title, locale)}
                        </button>
                      ) : null;
                    })()}
                  <CourseCurriculum
                    enrollment={e}
                    lessons={state.data.lessons}
                    courseId={id}
                    supplementalLessonCount={state.data.supplementalLessonCount}
                    initialSupplementalLessons={state.data.supplementalLessons}
                    accessAllowed={accessAllowed}
                  />
                  {accessAllowed && state.data.access?.recommendedCourseId && (
                    <button
                      className="primary"
                      onClick={() =>
                        go(`courses/${state.data!.access!.recommendedCourseId}`)
                      }
                    >
                      {checkpointCopy(locale).suggested}
                    </button>
                  )}
                  {accessAllowed && state.data.checkpointAvailable && (
                    <button onClick={() => go(`checkpoint/${id}`)}>
                      {checkpointCopy(locale).title}
                    </button>
                  )}
                </section>
              )}
              {!e ? (
                <div className="card">
                  <h3>{t("goals")}</h3>
                  <div className="goal-options">
                    {(
                      ["conversation", "reading", "work", "examGoal"] as const
                    ).map((g) => (
                      <label key={g}>
                        <input
                          type="checkbox"
                          checked={goals.includes(g)}
                          onChange={(event) =>
                            setGoals(
                              event.target.checked
                                ? [...goals, g]
                                : goals.filter((v) => v !== g),
                            )
                          }
                        />
                        {t(g)}
                      </label>
                    ))}
                  </div>
                  <button
                    className="primary"
                    onClick={() =>
                      void api("/enrollments", "POST", { courseId: id, goals })
                        .then(refresh)
                        .catch((e) => setError(e))
                    }
                  >
                    {t("enroll")}
                  </button>
                </div>
              ) : (
                <div className="card placement-card" data-liquid-glass="card">
                  <h2>{t("placement")}</h2>
                  <p>
                    {accessAllowed
                      ? t("placementNotice")
                      : checkpointCopy(locale).entryRequired}
                  </p>
                  <button
                    className="primary"
                    disabled={reusingPlacement}
                    onClick={() => go(`placement/${id}`)}
                  >
                    {t("placement")}
                  </button>
                  {state.data.access?.reusablePlacement && (
                    <button
                      disabled={reusingPlacement}
                      onClick={() => void reusePlacement()}
                    >
                      {checkpointCopy(locale).reusePlacement}
                      {" · "}
                      <time
                        dateTime={
                          state.data.access.reusablePlacement.assessedAt
                        }
                      >
                        {new Date(
                          state.data.access.reusablePlacement.assessedAt,
                        ).toLocaleDateString(locale)}
                      </time>
                    </button>
                  )}
                </div>
              )}
              {!!optionalLessons.length && (
                <h2>{curriculum.requiredHeading}</h2>
              )}
              <div className="lessons-list">
                {requiredLessons.flatMap((l, idx) => {
                  const row = (
                    <button
                      className={`lesson-row ${e?.placementLevel && l.level >= e.placementLevel ? "recommended" : ""}`}
                      key={l.id}
                      aria-label={text(l.title, locale)}
                      disabled={!accessAllowed}
                      onClick={() => go(`lesson/${l.id}`)}
                    >
                      <span className="lesson-number">
                        {String(l.position).padStart(2, "0")}
                      </span>
                      <div>
                        <h3>{text(l.title, locale)}</h3>
                        <small>{l.minutes} min</small>
                      </div>
                      <Badge>
                        {e?.completedLessons.includes(l.id) ? (
                          <AppIcon name="check" tone="emerald" size={14} />
                        ) : (
                          curriculum.skills[l.skill]
                        )}
                      </Badge>
                    </button>
                  );
                  if ((idx + 1) % 2 !== 0) return [row];
                  const checkpointIndex = Math.floor((idx + 1) / 2);
                  const pair = requiredLessons.slice(Math.max(0, idx - 1), idx + 1);
                  const isPassed = passedMiniQuizIds.includes(checkpointIndex);
                  return [
                    row,
                    <button
                      key={`mini-quiz-${checkpointIndex}`}
                      type="button"
                      className="lesson-row mini-quiz-checkpoint-row"
                      data-testid={`mini-quiz-btn-${checkpointIndex}`}
                      disabled={!accessAllowed}
                      onClick={() =>
                        setActiveMiniQuiz({ checkpointIndex, lessons: pair })
                      }
                    >
                      <span className="lesson-number">Q{checkpointIndex}</span>
                      <div>
                        <h3>
                          {locale === "vi"
                            ? `Kiểm tra nhanh #${checkpointIndex}`
                            : locale === "zh"
                              ? `随堂小测 #${checkpointIndex}`
                              : `Mini-Quiz #${checkpointIndex}`}
                        </h3>
                        <small>
                          {locale === "vi"
                            ? "Ôn nhanh 2 bài vừa học (+30 XP)"
                            : locale === "zh"
                              ? "巩固刚学的两课（+30 XP）"
                              : "Quick 2-lesson review (+30 XP)"}
                        </small>
                      </div>
                      <Badge>
                        {isPassed ? (
                          <AppIcon name="check" tone="emerald" size={14} />
                        ) : locale === "vi" ? (
                          "2 phút"
                        ) : locale === "zh" ? (
                          "2 分钟"
                        ) : (
                          "2 min"
                        )}
                      </Badge>
                    </button>,
                  ];
                })}
              </div>
              {activeMiniQuiz && (
                <MiniQuizModal
                  open
                  checkpointIndex={activeMiniQuiz.checkpointIndex}
                  lessons={activeMiniQuiz.lessons}
                  locale={locale}
                  onPass={(cpIdx) => {
                    if (user?.id) {
                      setPassedMiniQuizIds(recordPassedMiniQuiz(user.id, cpIdx));
                    }
                  }}
                  onClose={() => setActiveMiniQuiz(null)}
                />
              )}
              {!!optionalLessons.length && (
                <details className="course-optional-lessons">
                  <summary>
                    {curriculum.optional} ({optionalLessons.length})
                  </summary>
                  <div className="lessons-list">
                    {optionalLessons.map((l) => (
                      <button
                        className="lesson-row"
                        key={l.id}
                        aria-label={text(l.title, locale)}
                        disabled={!accessAllowed}
                        onClick={() => go(`lesson/${l.id}`)}
                      >
                        <span className="lesson-number">
                          {String(l.position).padStart(2, "0")}
                        </span>
                        <div>
                          <h3>{text(l.title, locale)}</h3>
                          <small>{l.minutes} min</small>
                        </div>
                        <Badge>
                          {e?.completedLessons.includes(l.id) ? (
                            <AppIcon name="check" tone="emerald" size={13} />
                          ) : (
                            curriculum.skills[l.skill]
                          )}
                        </Badge>
                      </button>
                    ))}
                  </div>
                </details>
              )}
              <SupplementalLessonsSection
                courseId={id}
                supplementalLessonCount={state.data.supplementalLessonCount}
                initialData={state.data.supplementalLessons}
                accessAllowed={accessAllowed}
              />
            </section>
            <div className="course-sidebar-column">
            <aside className="card course-settings">
              <h3>{t("settings")}</h3>
              {e ? (
                <>
                  <label>
                    {t("explanation")}
                    <select
                      value={e.explanationLocale}
                      onChange={(event) =>
                        void preferences({
                          explanationLocale: event.target.value,
                        })
                      }
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="zh">中文</option>
                    </select>
                  </label>
                  <label className="check-label">
                    <input
                      type="checkbox"
                      disabled={savingPhonetics}
                      checked={
                        phoneticChoice?.enrollmentId === e.id
                          ? phoneticChoice.value
                          : (e.showPhonetics ?? e.showPinyin)
                      }
                      onChange={async (event) => {
                        if (savingPhonetics) return;
                        const previous = phoneticChoice;
                        const showPhonetics = event.target.checked;
                        setPhoneticChoice({
                          enrollmentId: e.id,
                          value: showPhonetics,
                        });
                        setSavingPhonetics(true);
                        if (!(await preferences({ showPhonetics })))
                          setPhoneticChoice(previous);
                        setSavingPhonetics(false);
                      }}
                    />
                    {t("pinyin")}
                  </label>
                </>
              ) : (
                <p style={{ margin: "6px 0 0", color: "var(--muted)", lineHeight: 1.5 }}>
                  {locale === "vi"
                    ? `${requiredLessons.length} bài cốt lõi (${state.data.level}). ${accessAllowed ? "Đăng ký khóa học để tùy chỉnh ngôn ngữ giải thích và phiên âm." : checkpointCopy(locale).entryRequired}`
                    : locale === "zh"
                      ? `包含 ${requiredLessons.length} 节核心课（${state.data.level}）。${accessAllowed ? "报名后可自定义讲解语言与注音提示。" : checkpointCopy(locale).entryRequired}`
                      : `${requiredLessons.length} core lessons (${state.data.level}). ${accessAllowed ? "Enroll to customize explanation language and phonetic cues." : checkpointCopy(locale).entryRequired}`}
                </p>
              )}
            </aside>
            </div>
          </div>
        </>
      )}
    </>
  );
}
export { PrivateHistoryPage as History } from "./private-history.js";

export const CURSOR_TRAIL_STORAGE_KEY = "polyglot.cursor-trail";
export const CURSOR_TRAIL_CHANGE_EVENT = "polyglot:cursor-trail-change";

const CURSOR_TRAIL_COPY: Record<
  Locale,
  { label: string; description: string; on: string; off: string }
> = {
  vi: {
    label: "Hiệu ứng vệt sao con trỏ",
    description: "Hiển thị vệt sao sáng nhẹ theo con trỏ chuột khi di chuyển trên trang.",
    on: "Đang bật",
    off: "Đang tắt",
  },
  en: {
    label: "Star cursor trail",
    description: "Show a subtle stardust trail following your pointer across the page.",
    on: "On",
    off: "Off",
  },
  zh: {
    label: "鼠标星光拖尾效果",
    description: "移动鼠标时在页面上显示柔和的星光拖尾效果。",
    on: "已开启",
    off: "已关闭",
  },
};

export function readCursorTrailEnabled(): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) return true;
    return window.localStorage.getItem(CURSOR_TRAIL_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function writeCursorTrailEnabled(enabled: boolean): boolean {
  const value = enabled ? "on" : "off";
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(CURSOR_TRAIL_STORAGE_KEY, value);
    }
  } catch {}
  try {
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
      window.dispatchEvent(
        new CustomEvent(CURSOR_TRAIL_CHANGE_EVENT, { detail: { enabled } }),
      );
    }
  } catch {}
  return enabled;
}

export function CursorTrailToggle({ locale }: { locale: Locale }) {
  const [enabled, setEnabled] = useState<boolean>(() => readCursorTrailEnabled());
  const copy = CURSOR_TRAIL_COPY[locale] ?? CURSOR_TRAIL_COPY.en;

  useEffect(() => {
    setEnabled(readCursorTrailEnabled());
    const onExternalChange = (event: Event) => {
      const detail = (event as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        setEnabled(detail.enabled);
      } else {
        setEnabled(readCursorTrailEnabled());
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CURSOR_TRAIL_STORAGE_KEY) {
        setEnabled(readCursorTrailEnabled());
      }
    };
    window.addEventListener(CURSOR_TRAIL_CHANGE_EVENT, onExternalChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CURSOR_TRAIL_CHANGE_EVENT, onExternalChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    writeCursorTrailEnabled(next);
  };

  return (
    <div
      data-testid="settings-cursor-trail-row"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "10px 12px",
        borderRadius: "var(--radius-md, 10px)",
        border: "1px solid var(--border)",
        marginTop: "10px",
      }}
    >
      <div style={{ display: "grid", gap: "2px" }}>
        <strong style={{ fontSize: "0.95rem" }}>{copy.label}</strong>
        <small style={{ color: "var(--muted)" }}>{copy.description}</small>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={copy.label}
        data-testid="settings-cursor-trail-toggle"
        className={enabled ? "primary" : ""}
        onClick={toggle}
        style={{
          minWidth: "88px",
          flexShrink: 0,
        }}
      >
        {enabled ? copy.on : copy.off}
      </button>
    </div>
  );
}

export function AccountDeleteDisclosure({
  locale,
  onDeleted,
}: {
  locale: Locale;
  onDeleted?: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayError>("");
  const copy =
    locale === "vi"
      ? {
          summary: "Vùng nguy hiểm — Xóa tài khoản vĩnh viễn",
          warning:
            "Hành động này không thể hoàn tác. Tài khoản, phiên đăng nhập, ghi chú, thẻ SRS, lịch sử gia sư và dữ liệu cục bộ trên thiết bị này sẽ bị xóa vĩnh viễn.",
          passwordLabel: "Nhập mật khẩu hiện tại để xác nhận",
          confirmLabel:
            "Tôi hiểu hành động xóa tài khoản là vĩnh viễn và không thể khôi phục.",
          submit: "Xóa tài khoản vĩnh viễn",
          deleting: "Đang xóa tài khoản...",
        }
      : locale === "zh"
        ? {
            summary: "危险操作 — 永久删除账户",
            warning:
              "此操作不可撤销。您的账户、登录会话、学习笔记、SRS 卡片、助教历史及本设备上的本地数据将被永久删除。",
            passwordLabel: "请输入当前密码以确认",
            confirmLabel: "我已了解删除账户为永久操作且无法恢复。",
            submit: "永久删除我的账户",
            deleting: "正在删除账户...",
          }
        : {
            summary: "Danger Zone — Permanently Delete Account",
            warning:
              "This action cannot be undone. Your account, sessions, notes, SRS cards, tutor history, and local browser data on this device will be permanently erased.",
            passwordLabel: "Enter your current password to confirm",
            confirmLabel:
              "I understand that deleting my account is permanent and cannot be undone.",
            submit: "Delete my account permanently",
            deleting: "Deleting account...",
          };
  const canSubmit = !busy && confirmed && password.trim().length > 0;
  return (
    <section
      className="card settings-danger-zone"
      data-testid="settings-danger-zone"
    >
      <details
        className="settings-delete-disclosure"
        data-testid="settings-delete-disclosure"
      >
        <summary className="settings-delete-summary">{copy.summary}</summary>
        <div className="settings-delete-body">
          <p className="settings-delete-warning">{copy.warning}</p>
          <form
            noValidate
            className="settings-delete-form"
            data-testid="settings-delete-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSubmit) return;
              setBusy(true);
              setError("");
              void deleteAccount(password)
                .then(() => {
                  setPassword("");
                  setConfirmed(false);
                  onDeleted?.();
                })
                .catch((err) => setError(err as DisplayError))
                .finally(() => setBusy(false));
            }}
          >
            <label className="settings-delete-field">
              <span>{copy.passwordLabel}</span>
              <input
                type="password"
                name="deleteAccountPassword"
                autoComplete="current-password"
                required
                value={password}
                disabled={busy}
                onChange={(event) => setPassword(event.target.value)}
                data-testid="settings-delete-password"
              />
            </label>
            <label className="settings-delete-confirm">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={busy}
                onChange={(event) => setConfirmed(event.target.checked)}
                data-testid="settings-delete-confirm-checkbox"
              />
              <span>{copy.confirmLabel}</span>
            </label>
            <div className="settings-delete-actions">
              <button
                type="submit"
                className="settings-delete-btn"
                data-testid="settings-delete-submit"
                disabled={!canSubmit}
              >
                {busy ? copy.deleting : copy.submit}
              </button>
            </div>
            <Alert>{error}</Alert>
          </form>
        </div>
      </details>
    </section>
  );
}

export function Settings({
  onLogout,
  onAccountDeleted,
}: {
  onLogout?: () => void;
  onAccountDeleted?: () => void;
} = {}) {
  const {
    t,
    user,
    updateUser,
    locale,
    themeMode,
    changeTheme,
    themePreset,
    changeThemePreset,
    presentationMode,
    changePresentationMode,
    preferencesBusy,
    savePreferences,
  } = useApp();
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth ?? "");
  useEffect(() => {
    setDateOfBirth(user.dateOfBirth ?? "");
  }, [user.dateOfBirth]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<DisplayError>("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [sessionRev, setSessionRev] = useState(0);
  const sessions = useData<Array<{ id: string; createdAt: string; lastSeenAt?: string; userAgent?: string; current?: boolean }>>("/me/sessions", sessionRev);
  const handleExport = async (fmt: "tsv" | "csv" | "json") => {
    if (exportBusy) return;
    setExportBusy(true);
    setMessage("");
    try {
      const data = await exportMyData();
      if (fmt === "tsv") {
        triggerTextDownload("polyglot-srs-anki.tsv", formatSrsAsAnkiTsv(data.srsCards), "text/tab-separated-values;charset=utf-8");
      } else if (fmt === "csv") {
        triggerTextDownload("polyglot-study-export.csv", formatExportSummaryCsv(data), "text/csv;charset=utf-8");
      } else {
        triggerTextDownload("polyglot-backup.json", JSON.stringify(data, null, 2), "application/json;charset=utf-8");
      }
    } catch (err) {
      setMessage(err as DisplayError);
    } finally {
      setExportBusy(false);
    }
  };
  return (
    <>
      <PageHeader title={t("settings")} />
      <section className="card settings-card">
        <h3>{user.name}</h3>
        <p>{user.email}</p>
        <div className="settings-pickers">
          {themeMode && changeTheme && (
            <ThemePicker
              locale={locale}
              mode={themeMode}
              onChange={changeTheme}
              disabled={preferencesBusy}
            />
          )}
          {presentationMode && changePresentationMode && (
            <PresentationPicker
              locale={locale}
              mode={presentationMode}
              onChange={changePresentationMode}
              disabled={preferencesBusy}
            />
          )}
        </div>
        {changeThemePreset && (
          <ThemePresetPicker
            locale={locale}
            preset={themePreset ?? "noir-gold"}
            onChange={changeThemePreset}
          />
        )}
        <CursorTrailToggle locale={locale} />
        <TimezoneSettings
          user={user}
          locale={locale}
          onUpdateUser={updateUser}
        />
        <VoiceProfilePicker locale={locale} />
        <h3>{t("ageNotice")}</h3>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (saving) return;
            setMessage("");
            if (!isValidBirthDate(dateOfBirth)) {
              setMessage(
                new ApiError(400, "INVALID_BIRTH_DATE", "Invalid birth date"),
              );
              return;
            }
            setSaving(true);
            void (
              savePreferences
                ? savePreferences({ dateOfBirth })
                : api<User>("/me/preferences", "PATCH", { dateOfBirth }).then(
                    updateUser,
                  )
            )
              .catch((error) => setMessage(error))
              .finally(() => setSaving(false));
          }}
        >
          <label>
            {t("dateOfBirth")}
            <input
              type="date"
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={dateOfBirth}
              readOnly={user.ageAssurance === "verified"}
              aria-readonly={user.ageAssurance === "verified"}
              onChange={(event) => {
                if (user.ageAssurance !== "verified") {
                  setDateOfBirth(event.target.value);
                }
              }}
              required
            />
          </label>
          {user.ageAssurance === "verified" && (
            <small style={{ display: "block", color: "var(--muted)", marginTop: "4px" }}>
              {locale === "vi"
                ? "Ngày sinh đã xác minh và khóa thay đổi để bảo vệ an toàn tài khoản."
                : locale === "zh"
                  ? "已核验的出生日期已锁定，不可直接修改。"
                  : "Verified date of birth is locked for account assurance."}
            </small>
          )}
          <div className="action-row">
            <button className="primary" disabled={saving}>
              {saving ? t("loading") : t("save")}
            </button>
            <button
              type="button"
              onClick={() =>
                void api("/tutor/history", "DELETE")
                  .then(() => {
                    window.dispatchEvent(new Event("polyglot.clear-assistant"));
                    setMessage(t("clearTutor"));
                  })
                  .catch((e) => setMessage(e))
              }
            >
              {t("clearTutor")}
            </button>
          </div>
        </form>
        <Alert>{message}</Alert>
      </section>
      <section className="card settings-security-card" data-testid="settings-security-section" style={{ display: "grid", gap: "12px", marginTop: "14px" }}>
        <h3>{locale === "vi" ? "Bảo mật tài khoản & Xuất dữ liệu" : locale === "zh" ? "账户安全与数据导出" : "Account Security & Data Export"}</h3>
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            if (pwBusy || newPassword.length < 10 || !currentPassword) return;
            setPwBusy(true);
            setMessage("");
            void changeMyPassword({ currentPassword, newPassword })
              .then(() => {
                setCurrentPassword("");
                setNewPassword("");
                setMessage(locale === "vi" ? "Đã đổi mật khẩu thành công." : locale === "zh" ? "密码修改成功。" : "Password updated.");
              })
              .catch((err) => setMessage(err as DisplayError))
              .finally(() => setPwBusy(false));
          }}
          style={{ display: "grid", gap: "8px", maxWidth: "420px" }}
        >
          <label>
            {locale === "vi" ? "Mật khẩu hiện tại" : locale === "zh" ? "当前密码" : "Current password"}
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </label>
          <label>
            {locale === "vi" ? "Mật khẩu mới (tối thiểu 10 ký tự)" : locale === "zh" ? "新密码（至少10位）" : "New password (min 10 chars)"}
            <input type="password" required minLength={10} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </label>
          <button type="submit" disabled={pwBusy || newPassword.length < 10}>
            {locale === "vi" ? "Cập nhật mật khẩu" : locale === "zh" ? "更新密码" : "Update password"}
          </button>
        </form>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }} data-testid="settings-export-bar">
          <button type="button" disabled={exportBusy} onClick={() => void handleExport("tsv")}>
            {locale === "vi" ? "Xuất thẻ Anki (.tsv)" : locale === "zh" ? "导出 Anki 卡片 (.tsv)" : "Export Anki (.tsv)"}
          </button>
          <button type="button" disabled={exportBusy} onClick={() => void handleExport("csv")}>
            {locale === "vi" ? "Xuất CSV" : locale === "zh" ? "导出 CSV" : "Export CSV"}
          </button>
          <button type="button" disabled={exportBusy} onClick={() => void handleExport("json")}>
            {locale === "vi" ? "Sao lưu JSON" : locale === "zh" ? "完整备份 JSON" : "Export JSON Backup"}
          </button>
        </div>
        <div data-testid="settings-sessions-list" style={{ display: "grid", gap: "6px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>{locale === "vi" ? "Phiên đăng nhập hoạt động" : locale === "zh" ? "活跃登录会话" : "Active Sessions"}</strong>
            <button type="button" className="mini-pill" onClick={() => setSessionRev((n) => n + 1)}>
              {t("retry")}
            </button>
          </div>
          {(Array.isArray(sessions.data) ? sessions.data : []).map((s) => (
            <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border)" }}>
              <span style={{ fontSize: "0.82rem" }}>
                {s.userAgent || "Session"} · {new Date(s.createdAt).toLocaleString()} {s.current ? "(Current)" : ""}
              </span>
              {!s.current && (
                <button
                  type="button"
                  className="mini-pill"
                  onClick={() => void revokeMySession(s.id).then(() => setSessionRev((n) => n + 1)).catch((err) => setMessage(err as DisplayError))}
                >
                  {locale === "vi" ? "Thu hồi" : locale === "zh" ? "注销" : "Revoke"}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
      <ProductFeedbackForm key={user.id} />
      <section
        className="card settings-account-actions-card"
        data-testid="settings-account-actions"
      >
        <div className="settings-account-actions-meta">
          <h3>
            {locale === "vi"
              ? "Phiên đăng nhập & Tài khoản"
              : locale === "zh"
                ? "账户会话"
                : "Account Session"}
          </h3>
          <p className="muted">
            {locale === "vi"
              ? `Đang đăng nhập bằng ${user.email}. Đăng xuất để đóng phiên trên thiết bị này.`
              : locale === "zh"
                ? `当前登录账号：${user.email}。退出登录将结束当前设备会话。`
                : `Signed in as ${user.email}. Log out to end your session on this device.`}
          </p>
        </div>
        <button
          type="button"
          className="settings-logout-btn"
          data-testid="settings-logout-btn"
          onClick={() => onLogout?.()}
        >
          <SignOut size={16} weight="bold" aria-hidden="true" />
          <span>
            {locale === "vi" ? "Đăng xuất" : locale === "zh" ? "退出登录" : "Log out"}
          </span>
        </button>
      </section>
      <AccountDeleteDisclosure
        locale={locale}
        onDeleted={onAccountDeleted ?? onLogout}
      />
    </>
  );
}
