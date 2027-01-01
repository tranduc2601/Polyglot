import { useState } from "react";
import { BriefcaseIcon as Briefcase } from "@phosphor-icons/react/dist/icons/Briefcase";
import { ChatCircleTextIcon as ChatCircleText } from "@phosphor-icons/react/dist/icons/ChatCircleText";
import { CheckIcon as Check } from "@phosphor-icons/react/dist/icons/Check";
import { ClockIcon as Clock } from "@phosphor-icons/react/dist/icons/Clock";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { GraduationCapIcon as GraduationCap } from "@phosphor-icons/react/dist/icons/GraduationCap";
import { PathIcon as Path } from "@phosphor-icons/react/dist/icons/Path";
import { RocketLaunchIcon as RocketLaunch } from "@phosphor-icons/react/dist/icons/RocketLaunch";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import { TargetIcon as Target } from "@phosphor-icons/react/dist/icons/Target";
import type { Locale } from "../../../packages/contracts/index.js";
import type {
  OnboardingEntryPath,
  OnboardingGoal,
  OnboardingProfile,
  RecommenderLanguage,
} from "../../../packages/contracts/self-evolving-recommender.js";
import { saveOnboardingProfile, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { writeOnboardingMode } from "./onboarding-state.js";
import { Alert } from "./ui.js";

const COPY: Record<
  Locale,
  {
    title: string;
    stepLang: string;
    stepGoal: string;
    stepPath: string;
    zeroCta: string;
    zeroHint: string;
    placeCta: string;
    placeHint: string;
    save: string;
    saving: string;
    goals: Record<OnboardingGoal, string>;
    langs: Record<RecommenderLanguage, string>;
  }
> = {
  vi: {
    title: "Thiết lập lộ trình 1 chạm",
    stepLang: "Ngôn ngữ mục tiêu",
    stepGoal: "Mục tiêu & quỹ thời gian/ngày",
    stepPath: "Điểm xuất phát",
    zeroCta: "Bắt đầu từ số 0",
    zeroHint: "Lộ trình sinh tồn tối ưu",
    placeCta: "Kiểm tra đầu vào nhanh",
    placeHint: "Định vị trình độ hiện tại",
    save: "Bắt đầu ngay",
    saving: "Đang khởi tạo...",
    goals: {
      daily: "Hằng ngày",
      communication: "Giao tiếp",
      academic: "Học thuật",
      exam: "Luyện thi",
      workplace: "Công việc",
    },
    langs: { en: "English", zh: "中文", vi: "Tiếng Việt" },
  },
  en: {
    title: "1-Tap Path Setup",
    stepLang: "Target language",
    stepGoal: "Goal & daily budget",
    stepPath: "Starting point",
    zeroCta: "Start from Absolute Zero",
    zeroHint: "Curated starter track",
    placeCta: "Quick Diagnostic Placement",
    placeHint: "Jump to your true level",
    save: "Launch track",
    saving: "Preparing...",
    goals: {
      daily: "Daily",
      communication: "Speaking",
      academic: "Academic",
      exam: "Exam Prep",
      workplace: "Work",
    },
    langs: { en: "English", zh: "中文", vi: "Tiếng Việt" },
  },
  zh: {
    title: "一键路径定制",
    stepLang: "目标语言",
    stepGoal: "学习目标与每日时长",
    stepPath: "起点选择",
    zeroCta: "从零基础开始",
    zeroHint: "精选新手入门路径",
    placeCta: "快速水平定级",
    placeHint: "直达匹配等级",
    save: "立即开启",
    saving: "正在配置...",
    goals: {
      daily: "日常积累",
      communication: "口语交际",
      academic: "学术进阶",
      exam: "考级冲刺",
      workplace: "职场实用",
    },
    langs: { en: "English", zh: "中文", vi: "Tiếng Việt" },
  },
};

export function OnboardingWizard({
  initialProfile,
  onCompleted,
}: {
  initialProfile?: OnboardingProfile | null;
  onCompleted: (entryPath: OnboardingEntryPath, language: RecommenderLanguage) => void;
}) {
  const { locale, user, go, refresh, setActiveCourseLanguage, changeOnboardingMode } = useApp();
  const c = COPY[locale];

  const [language, setLanguage] = useState<RecommenderLanguage>(
    initialProfile?.targetLanguage === "zh" ? "zh" : "en",
  );
  const [goal, setGoal] = useState<OnboardingGoal>(initialProfile?.goal ?? "daily");
  const [dailyMinutes, setDailyMinutes] = useState<number>(initialProfile?.dailyMinutes ?? 10);
  const [entryPath, setEntryPath] = useState<OnboardingEntryPath>(
    initialProfile?.entryPath ?? "zero_start",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayError>("");

  const handleSubmit = async (chosenPath: OnboardingEntryPath) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await saveOnboardingProfile({
        targetLanguage: language,
        goal,
        dailyMinutes,
        entryPath: chosenPath,
      });
      setActiveCourseLanguage?.(language);
      writeOnboardingMode(user?.id, res.onboardingMode);
      changeOnboardingMode?.(res.onboardingMode);
      refresh();
      onCompleted(chosenPath, language);
      if (chosenPath === "placement") {
        go("courses");
      } else if (res.autoEnrolledCourseId) {
        go(`courses/${res.autoEnrolledCourseId}`);
      }
    } catch (err) {
      setError(err as DisplayError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="card onboarding-wizard-card"
      data-testid="onboarding-wizard"
      aria-label={c.title}
    >
      <div className="onboarding-wizard-head">
        <Sparkle size={18} weight="fill" aria-hidden="true" />
        <h2>{c.title}</h2>
      </div>
      <Alert>{error}</Alert>

      <div className="onboarding-step-block">
        <span className="onboarding-step-label">{c.stepLang}</span>
        <div className="onboarding-chip-row" role="radiogroup" aria-label={c.stepLang}>
          {(["en", "zh"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              role="radio"
              aria-checked={language === lang}
              className={`onboarding-chip ${language === lang ? "is-active" : ""}`}
              onClick={() => setLanguage(lang)}
              data-testid={`onboard-lang-${lang}`}
            >
              <span>{c.langs[lang]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="onboarding-step-block">
        <span className="onboarding-step-label">{c.stepGoal}</span>
        <div className="onboarding-chip-row">
          {(["daily", "communication", "academic", "exam", "workplace"] as const).map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={goal === g}
              className={`onboarding-chip ${goal === g ? "is-active" : ""}`}
              onClick={() => setGoal(g)}
              data-testid={`onboard-goal-${g}`}
            >
              {g === "communication" ? (
                <ChatCircleText size={14} weight="bold" aria-hidden="true" />
              ) : g === "academic" ? (
                <GraduationCap size={14} weight="bold" aria-hidden="true" />
              ) : g === "exam" ? (
                <Target size={14} weight="bold" aria-hidden="true" />
              ) : g === "workplace" ? (
                <Briefcase size={14} weight="bold" aria-hidden="true" />
              ) : (
                <Check size={14} weight="bold" aria-hidden="true" />
              )}
              <span>{c.goals[g]}</span>
            </button>
          ))}
        </div>
        <div className="onboarding-chip-row">
          {[5, 10, 15, 30].map((mins) => (
            <button
              key={mins}
              type="button"
              aria-pressed={dailyMinutes === mins}
              className={`onboarding-chip is-time ${dailyMinutes === mins ? "is-active" : ""}`}
              onClick={() => setDailyMinutes(mins)}
              data-testid={`onboard-mins-${mins}`}
            >
              <Clock size={13} weight="bold" aria-hidden="true" />
              <span>{mins}m</span>
            </button>
          ))}
        </div>
      </div>

      <div className="onboarding-step-block">
        <span className="onboarding-step-label">{c.stepPath}</span>
        <div className="onboarding-entry-grid">
          <button
            type="button"
            disabled={busy}
            className={`onboarding-entry-card ${entryPath === "zero_start" ? "is-active" : ""}`}
            onClick={() => {
              setEntryPath("zero_start");
              void handleSubmit("zero_start");
            }}
            data-testid="onboard-zero-start-btn"
          >
            <RocketLaunch size={20} weight="duotone" aria-hidden="true" />
            <strong>{c.zeroCta}</strong>
            <span>{c.zeroHint}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            className={`onboarding-entry-card ${entryPath === "placement" ? "is-active" : ""}`}
            onClick={() => {
              setEntryPath("placement");
              void handleSubmit("placement");
            }}
            data-testid="onboard-placement-btn"
          >
            <Compass size={20} weight="duotone" aria-hidden="true" />
            <strong>{c.placeCta}</strong>
            <span>{c.placeHint}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
