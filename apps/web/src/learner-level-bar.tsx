import { Trophy, Fire, Lightning } from "@phosphor-icons/react";
import type { Locale } from "../../../packages/contracts/index.js";
import { computeLearnerProgression } from "../../../packages/contracts/learner-progression.js";

const MINI_QUIZ_KEY_PREFIX = "polyglot_mini_quiz_passed:";

export function readPassedMiniQuizzes(userId?: string): number[] {
  if (!userId || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${MINI_QUIZ_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n > 0)
      : [];
  } catch {
    return [];
  }
}

export function recordPassedMiniQuiz(userId: string, checkpointIndex: number): number[] {
  const existing = readPassedMiniQuizzes(userId);
  if (existing.includes(checkpointIndex)) return existing;
  const next = [...existing, checkpointIndex].sort((a, b) => a - b);
  try {
    window.localStorage.setItem(`${MINI_QUIZ_KEY_PREFIX}${userId}`, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("polyglot:mini-quiz-updated"));
  } catch {}
  return next;
}

export function LearnerLevelBar({
  completedLessons,
  studySessions,
  streak,
  miniQuizPasses,
  locale,
}: {
  completedLessons: number;
  studySessions: number;
  streak: number;
  miniQuizPasses: number;
  locale: Locale;
}) {
  const summary = computeLearnerProgression(
    { completedLessons, studySessions, streak, miniQuizPasses },
    locale,
  );

  const labelLevel =
    locale === "vi" ? `Cấp ${summary.level}` : locale === "zh" ? `等级 ${summary.level}` : `Level ${summary.level}`;
  const xpLabel = `${summary.xpIntoLevel} / ${summary.xpForNextLevel} XP`;
  const streakText =
    locale === "vi"
      ? `${streak} ngày liên tiếp`
      : locale === "zh"
        ? `连续 ${streak} 天`
        : `${streak}-day streak`;
  const quizText =
    locale === "vi"
      ? `${miniQuizPasses} kiểm tra nhỏ`
      : locale === "zh"
        ? `${miniQuizPasses} 次随堂小测`
        : `${miniQuizPasses} mini-quizzes`;

  return (
    <section
      className="card learner-level-card"
      data-testid="learner-level-bar"
      aria-label={labelLevel}
      style={{
        display: "grid",
        gap: "10px",
        padding: "14px 18px",
        marginBottom: "14px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <Trophy size={20} weight="duotone" aria-hidden="true" />
          <strong>{labelLevel}</strong>
          <span className="badge">{summary.tierLabel}</span>
        </div>
        <div
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "12px",
            fontSize: "13px",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
            <Lightning size={15} weight="fill" aria-hidden="true" />
            <span>{summary.xp} XP</span>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
            <Fire size={15} weight="duotone" aria-hidden="true" />
            <span>{streakText}</span>
          </span>
          <span>{quizText}</span>
        </div>
      </div>
      <div style={{ display: "grid", gap: "4px" }}>
        <progress
          value={summary.xpIntoLevel}
          max={summary.xpForNextLevel}
          aria-label={xpLabel}
          style={{ width: "100%", height: "10px" }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "12px",
            color: "var(--muted)",
          }}
        >
          <span>{xpLabel}</span>
          <span>{summary.progressPercent}%</span>
        </div>
      </div>
    </section>
  );
}
