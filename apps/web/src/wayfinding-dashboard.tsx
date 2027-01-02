import { useState } from "react";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/icons/ArrowRight";
import { CheckCircleIcon as CheckCircle } from "@phosphor-icons/react/dist/icons/CheckCircle";
import { ClockIcon as Clock } from "@phosphor-icons/react/dist/icons/Clock";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { PathIcon as Path } from "@phosphor-icons/react/dist/icons/Path";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { SlidersHorizontalIcon as SlidersHorizontal } from "@phosphor-icons/react/dist/icons/SlidersHorizontal";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import { SkipForwardIcon as SkipForward } from "@phosphor-icons/react/dist/icons/SkipForward";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  sendRecommendationFeedback,
  useData,
  type NextRecommendationsPayload,
  type OnboardingProfilePayload,
} from "./api.js";
import { useApp } from "./context.js";
import { OnboardingWizard } from "./onboarding-wizard.js";

const COPY: Record<
  Locale,
  {
    whereTitle: string;
    nowTitle: string;
    bestTitle: string;
    continueBtn: string;
    skipLabel: string;
    setupTrigger: string;
    masteryLabel: string;
    adaptiveBadge: string;
    fallbackBadge: string;
    emptyTrack: string;
    notStarted: string;
  }
> = {
  vi: {
    whereTitle: "Vị trí hiện tại",
    nowTitle: "Đang học lúc này",
    bestTitle: "Bước tiếp theo tối ưu",
    continueBtn: "Bắt đầu bước này",
    skipLabel: "Bỏ qua gợi ý này",
    setupTrigger: "Tùy chỉnh lộ trình",
    masteryLabel: "Thành thạo",
    adaptiveBadge: "Tự thích nghi",
    fallbackBadge: "Lộ trình chuẩn",
    emptyTrack: "Mở khóa học để xem các chặng tiếp theo.",
    notStarted: "Chưa bắt đầu khóa học",
  },
  en: {
    whereTitle: "Where I am",
    nowTitle: "Learning now",
    bestTitle: "Best next action",
    continueBtn: "Start next step",
    skipLabel: "Skip recommendation",
    setupTrigger: "Path setup",
    masteryLabel: "Mastery",
    adaptiveBadge: "Self-evolving",
    fallbackBadge: "Starter order",
    emptyTrack: "Open a course to view upcoming milestones.",
    notStarted: "No course started yet",
  },
  zh: {
    whereTitle: "当前定位",
    nowTitle: "正在学习",
    bestTitle: "最佳下一步",
    continueBtn: "立即开始",
    skipLabel: "跳过此推荐",
    setupTrigger: "定制路径",
    masteryLabel: "掌握度",
    adaptiveBadge: "自适应演进",
    fallbackBadge: "标准顺序",
    emptyTrack: "选择课程即可查看后续学习里程碑。",
    notStarted: "尚未开始课程",
  },
};

export function WayfindingDashboard({
  totalLessonsHint = 0,
}: {
  totalLessonsHint?: number;
} = {}) {
  const { locale, user, isGuest, go, revision, activeCourseLanguage } = useApp();
  const c = COPY[locale];
  const lang = activeCourseLanguage || "en";
  const [localRev, setLocalRev] = useState(0);
  const [showWizardOverride, setShowWizardOverride] = useState<boolean | null>(null);
  const [skipping, setSkipping] = useState(false);

  const onboardReq = useData<OnboardingProfilePayload>(
    user && !isGuest ? "/onboarding/profile" : "",
    revision + localRev,
  );
  const recReq = useData<NextRecommendationsPayload>(
    user && !isGuest ? `/recommendations/next?language=${encodeURIComponent(lang)}` : "",
    revision + localRev,
  );

  if (!user || isGuest) return null;

  const showWizard =
    showWizardOverride ?? Boolean(onboardReq.data?.needsOnboarding);

  const data = recReq.data;
  const best = data?.bestNextAction ?? null;
  const resolvedTotalLessons = data?.whereAmI
    ? data.whereAmI.totalLessons > 0
      ? data.whereAmI.totalLessons
      : Math.max(0, totalLessonsHint)
    : 0;

  const handleSkipBest = async () => {
    if (!best || skipping || !data) return;
    setSkipping(true);
    try {
      await sendRecommendationFeedback({
        language: data.language,
        arm: best.candidate.arm,
        itemId: best.candidate.id,
        completed: false,
        skipped: true,
        context: data.context,
      });
      setLocalRev((n) => n + 1);
    } catch {
      // Non-fatal UI skip refresh
    } finally {
      setSkipping(false);
    }
  };

  return (
    <div className="wayfinding-shell" data-testid="wayfinding-dashboard">
      {showWizard && (
        <OnboardingWizard
          initialProfile={onboardReq.data?.profile}
          onCompleted={() => {
            setShowWizardOverride(false);
            setLocalRev((n) => n + 1);
          }}
        />
      )}

      {data?.whereAmI && data?.activeTrack && (
        <section
          className="wayfinding-grid"
          aria-label={c.bestTitle}
        >
          {/* 1. Where I Am */}
          <article className="card wayfinding-card wayfinding-where" data-testid="wayfinding-where">
            <div className="wayfinding-card-head">
              <span className="wayfinding-eyebrow">
                <Compass size={15} weight="duotone" aria-hidden="true" />
                <span>{c.whereTitle}</span>
              </span>
              <span className="badge">{data.whereAmI.stageLabel}</span>
            </div>
            <div className="wayfinding-mastery-row">
              <strong className="wayfinding-metric">
                {data.whereAmI.overallMasteryPct}%
              </strong>
              <span className="muted">
                {resolvedTotalLessons > 0
                  ? `${c.masteryLabel} · ${data.whereAmI.completedLessons}/${resolvedTotalLessons}`
                  : c.notStarted}
              </span>
            </div>
            <progress
              className="polyglot-boot-progress"
              value={data.whereAmI.overallMasteryPct}
              max={100}
              aria-label={c.masteryLabel}
            />
            {(data.whereAmI.skills ?? []).length > 0 && (
              <div className="wayfinding-skills-bars">
                {(data.whereAmI.skills ?? []).slice(0, 4).map((s) => (
                  <div key={s.channel} className="wayfinding-skill-pill">
                    <span>{s.channel}</span>
                    <strong>{s.accuracyPct}%</strong>
                  </div>
                ))}
              </div>
            )}
          </article>

          {/* 2. What I Am Learning Now */}
          <article className="card wayfinding-card wayfinding-now" data-testid="wayfinding-now">
            <div className="wayfinding-card-head">
              <span className="wayfinding-eyebrow">
                <Path size={15} weight="duotone" aria-hidden="true" />
                <span>{c.nowTitle}</span>
              </span>
              <button
                type="button"
                className="wayfinding-icon-btn"
                onClick={() => setShowWizardOverride((v) => !v)}
                aria-label={c.setupTrigger}
                title={c.setupTrigger}
                data-testid="wayfinding-setup-btn"
              >
                <SlidersHorizontal size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>
            {(data.activeTrack.milestones ?? []).length > 0 ? (
              <div className="wayfinding-milestones">
                {(data.activeTrack.milestones ?? []).slice(0, 5).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`wayfinding-milestone-row ${m.current ? "is-current" : m.completed ? "is-done" : ""}`}
                    onClick={() => go(`lesson/${m.id}`)}
                  >
                    {m.completed ? (
                      <CheckCircle size={15} weight="fill" aria-hidden="true" />
                    ) : (
                      <Play size={14} weight={m.current ? "fill" : "regular"} aria-hidden="true" />
                    )}
                    <span className="wayfinding-milestone-title">
                      {m.title[locale] ?? m.title.en ?? m.id}
                    </span>
                    <span className="wayfinding-milestone-time">{m.minutes}m</span>
                  </button>
                ))}
              </div>
            ) : (
              <span className="muted">{c.emptyTrack}</span>
            )}
          </article>

          {/* 3. Best Next Action */}
          {best && (
            <article
              className="card wayfinding-card wayfinding-best"
              data-testid="wayfinding-best-action"
            >
              <div className="wayfinding-card-head">
                <span className="wayfinding-eyebrow">
                  <Sparkle size={15} weight="fill" aria-hidden="true" />
                  <span>{c.bestTitle}</span>
                </span>
                <div className="wayfinding-best-badges">
                  <span className="badge">
                    <Clock size={12} weight="bold" aria-hidden="true" />
                    <span>~{best.candidate.estimatedMinutes}m</span>
                  </span>
                  <span className="badge">
                    {data.policySummary?.mode === "self_evolving_bandit"
                      ? c.adaptiveBadge
                      : c.fallbackBadge}
                  </span>
                  <button
                    type="button"
                    className="wayfinding-icon-btn"
                    disabled={skipping}
                    onClick={() => void handleSkipBest()}
                    aria-label={c.skipLabel}
                    title={c.skipLabel}
                    data-testid="wayfinding-skip-btn"
                  >
                    <SkipForward size={18} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <strong className="wayfinding-best-title">
                {best.candidate.title[locale] ?? best.candidate.title.en}
              </strong>
              <span className="wayfinding-best-reason">
                {best.reason[locale] ?? best.reason.en}
              </span>
              <button
                type="button"
                className="primary wayfinding-best-cta"
                onClick={() => go(best.candidate.route)}
                data-testid="wayfinding-launch-btn"
              >
                <span>{c.continueBtn}</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </button>
            </article>
          )}
        </section>
      )}
    </div>
  );
}
