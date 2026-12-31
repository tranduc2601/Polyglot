import React, { useEffect, useMemo, useRef, useState } from "react";
import { SpeakerHighIcon as SpeakerHigh } from "@phosphor-icons/react/dist/icons/SpeakerHigh";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/dist/icons/BookOpen";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { TargetIcon as Target } from "@phosphor-icons/react/dist/icons/Target";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/icons/ArrowRight";
import { GearIcon as Gear } from "@phosphor-icons/react/dist/icons/Gear";
import { PawPrintIcon as PawPrint } from "@phosphor-icons/react/dist/icons/PawPrint";
import type { PetSnapshot } from "../../../../packages/contracts/pet.js";
import type {
  Course,
  Lesson,
  Grade,
} from "../../../../packages/contracts/index.js";
import type { StudyPlan } from "../../../../packages/contracts/study-plan.js";
import type { GrammarPoint } from "../../../../packages/contracts/grammar.js";
import {
  getGrammarPoints,
  getLessonGrammar,
  useData,
  type StudyAnalyticsPayload,
} from "../api.js";
import { computeAchievements } from "../../../../packages/contracts/achievements.js";
import { useApp } from "../context.js";
import { text } from "../i18n.js";
import { PageHeader, LoadState, Empty, Badge } from "../ui.js";
import { WayfindingDashboard } from "../wayfinding-dashboard.js";
import { DailyStudyPlan } from "../daily-study-plan.js";
import { CourseProgress } from "../course-progress.js";
import { DAILY_GOAL_LESSONS, heatmapLevelColor, studyDays } from "../study-calendar.js";
import {
  LearnerLevelBar,
  readPassedMiniQuizzes,
} from "../learner-level-bar.js";
import { playDialogueSpeech } from "../dialogue-speech.js";
import {
  type EnrollmentFocus,
  ENROLLMENT_FOCUS_CONFIG,
  prioritizeAdaptiveRecommendations,
} from "../enrollment-focus.js";
import { AppIcon } from "../app-icons.js";
import { LivingFlameEffect } from "../living-flame-effect.js";
import {
  countCompletedZeroStartLessons,
  unlockAllFeaturesLabel,
  ZERO_START_COURSE_IDS,
} from "../onboarding-state.js";
import {
  EMPTY_RECOMMENDATIONS,
  renderFocusIcon,
  type DashboardData,
} from "./shared.js";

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
  const priorityRecommendations = useMemo(() => prioritizeAdaptiveRecommendations(planRecommendations, gradeRecommendations), [planRecommendations, gradeRecommendations]);

  const targetLessonId =
    plan && !["placement-required", "course-access-required", "course-unavailable"].includes(plan.status)
      ? plan.next?.id || plan.review[0]?.id || enrollment?.completedLessons.at(-1)
      : undefined;

  const lessonData = useData<Lesson>(
    targetLessonId ? `/lessons/${encodeURIComponent(targetLessonId)}` : "",
    revision,
  );

  const [grammarPreview, setGrammarPreview] = useState<GrammarPoint | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const grammarLang = lang === "zh" ? "zh" : "en";
    const load = async () => {
      if (targetLessonId) {
        try {
          const res = await getLessonGrammar(targetLessonId, controller.signal);
          if (!controller.signal.aborted && res.items.length > 0) {
            setGrammarPreview(res.items[0]!);
            return;
          }
        } catch {}
      }
      try {
        const res = await getGrammarPoints({ language: grammarLang }, controller.signal);
        if (!controller.signal.aborted) {
          setGrammarPreview(res.items[0] ?? null);
        }
      } catch {
        if (!controller.signal.aborted) setGrammarPreview(null);
      }
    };
    void load();
    return () => controller.abort();
  }, [targetLessonId, lang]);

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

  const focusSentence =
    lessonData.data?.text ||
    (lang === "zh"
      ? "你好，很高兴认识你！每天进步一点点。"
      : lang === "vi"
        ? "Xin chào, rất vui được gặp bạn! Mỗi ngày tiến bộ một chút."
        : "Hello, nice to meet you. Step by step every day.");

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

  const lessonTitle = lessonData.data
    ? text(lessonData.data.title, locale)
    : lang === "zh"
      ? (locale === "vi" ? "Thanh mẫu & Thanh điệu cơ bản" : "Basics of Initials & Tones")
      : lang === "vi"
        ? (locale === "zh" ? "越南语六声调与问候" : locale === "vi" ? "6 thanh điệu & Chào hỏi cơ bản" : "Six Tones & Basic Greetings")
        : (locale === "zh" ? "自我介绍与日常问候" : (locale === "vi" ? "Giới thiệu bản thân & Chào hỏi" : "Self-Introductions & Greetings"));

  const dailyGoal =
    enrollment?.goals.length
      ? enrollment.goals.join(" · ")
      : locale === "vi"
        ? "Hoàn thành 1 bài đọc và ôn 5 từ khóa."
        : locale === "zh"
          ? "完成 1 篇阅读并复习 5 个核心词。"
          : "Complete 1 reading and review 5 key words.";

  const activeCourse = catalog.data?.find((c) => c.id === enrollment?.courseId);
  const completedCount = Array.isArray(enrollment?.completedLessons)
    ? enrollment.completedLessons.length
    : 0;
  const totalLessonsCount = activeCourse?.lessonCount ?? 0;
  const linearPct =
    totalLessonsCount > 0
      ? Math.min(100, Math.round((completedCount / totalLessonsCount) * 100))
      : 0;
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
  const topPriorityRec = priorityRecommendations.length > 0 ? priorityRecommendations[0]! : null;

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
      data-testid="hybrid-linear-path-card"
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
          <div className="hybrid-linear-progress" data-testid="hybrid-linear-progress">
            <div className="hybrid-linear-progress-meta">
              <span>
                {activeCourse
                  ? text(activeCourse.title, locale)
                  : locale === "vi"
                    ? "Lộ trình hiện tại"
                    : locale === "zh"
                      ? "当前学习路径"
                      : "Current Learning Track"}
              </span>
              <strong>
                {totalLessonsCount > 0
                  ? `${completedCount}/${totalLessonsCount} (${linearPct}%)`
                  : locale === "vi"
                    ? "Bước 1 sẵn sàng"
                    : locale === "zh"
                      ? "第 1 步就绪"
                      : "Step 1 ready"}
              </strong>
            </div>
            <div className="hybrid-linear-bar" role="progressbar" aria-valuenow={linearPct} aria-valuemin={0} aria-valuemax={100}>
              <span className="hybrid-linear-bar-fill" style={{ width: `${Math.max(linearPct, 6)}%` }} />
            </div>
          </div>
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

      {grammarPreview && (
        <div className="hybrid-grammar-preview" data-testid="hybrid-grammar-preview">
          <div className="hybrid-grammar-preview-copy">
            <Badge>{grammarPreview.level}</Badge>
            <strong>{grammarPreview.pattern}</strong>
            <code className="hybrid-grammar-preview-formula">{grammarPreview.formula}</code>
          </div>
          <button
            type="button"
            className="mini-pill"
            data-testid="hybrid-grammar-preview-cta"
            onClick={() => go(`grammar/${grammarPreview.id}`)}
          >
            <span>
              {locale === "vi"
                ? "Xem ngữ pháp"
                : locale === "zh"
                  ? "查看语法"
                  : "Grammar Spotlight"}
            </span>
            <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>
      )}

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

  return (
    <div className="dashboard-pet-chip-slot">
      {snapshot && (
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
      )}
    </div>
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
      <DirectActionDeck state={state} catalog={catalog} />
      <details
        className="home-secondary-details"
        data-testid="home-secondary-tools-details"
      >
        <summary className="home-details-summary">
          <span>
            {locale === "vi"
              ? "Lộ trình chi tiết & Ôn tập SRS hôm nay"
              : locale === "zh"
                ? "详细路线与今日 SRS 复习"
                : "Detailed roadmap & Today's SRS review"}
          </span>
        </summary>
        <div className="home-secondary-details-body">
          <div className="dashboard-wayfinding-slot">
            <WayfindingDashboard />
          </div>
          <DailyStudyPlan hidePlacementRecs />
        </div>
      </details>
      <LoadState {...state} />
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
