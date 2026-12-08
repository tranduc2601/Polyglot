import type { Locale } from "./index.js";

export type TargetExamKind = "ielts" | "hsk" | "vstep";
export type ReadinessSkill = "reading" | "listening" | "writing" | "speaking";
export type ReadinessConfidence = "insufficient" | "low" | "moderate" | "high";

export interface ExamMockResultObservation {
  skill?: ReadinessSkill;
  scorePercent: number;
  completedAt: string;
  topic?: string;
}

export interface ExamReadinessInput {
  targetExam: TargetExamKind;
  mockResults: readonly ExamMockResultObservation[];
  srsSummary?: {
    avgRetention: number;
    dueCount: number;
    totalCount: number;
  };
  mistakeCountsBySkill?: Partial<Record<ReadinessSkill, number>>;
  enrollmentProfile?: Partial<Record<ReadinessSkill, { score?: number; status: "assessed" | "unassessed" }>>;
}

export interface SkillReadinessBreakdown {
  skill: ReadinessSkill;
  status: "assessed" | "unassessed";
  scorePercent: number | null;
  observationCount: number;
  mistakeCount: number;
}

export interface ScoreLiftAction {
  id: string;
  skill: ReadinessSkill | "srs";
  priorityScore: number;
  title: Record<Locale, string>;
  reason: Record<Locale, string>;
  route: "#mock-exams" | "#mistake-clinic" | "#workshop" | "#courses";
}

export interface ExamReadinessReport {
  targetExam: TargetExamKind;
  confidence: ReadinessConfidence;
  readinessPercent: number | null;
  estimatedBand: number | null;
  estimatedLabel: string | null;
  marginOfError: number | null;
  missingEvidence: string[];
  skillBreakdown: SkillReadinessBreakdown[];
  topLiftActions: ScoreLiftAction[];
}

const ALL_SKILLS: readonly ReadinessSkill[] = ["reading", "listening", "writing", "speaking"];

function skillRoute(skill: ReadinessSkill): ScoreLiftAction["route"] {
  if (skill === "writing" || skill === "speaking") return "#workshop";
  return "#mock-exams";
}

function skillDisplay(skill: ReadinessSkill, locale: Locale): string {
  const map: Record<ReadinessSkill, Record<Locale, string>> = {
    reading: { vi: "Đọc hiểu", en: "Reading", zh: "阅读" },
    listening: { vi: "Nghe hiểu", en: "Listening", zh: "听力" },
    writing: { vi: "Viết", en: "Writing", zh: "写作" },
    speaking: { vi: "Nói", en: "Speaking", zh: "口语" },
  };
  return map[skill][locale];
}

function bandForPercent(percent: number): number {
  const clamped = Math.min(100, Math.max(0, percent));
  const raw = 4.0 + (clamped / 100) * 5.0;
  return Number((Math.round(raw * 2) / 2).toFixed(1));
}

function examLabel(targetExam: TargetExamKind, percent: number, band: number): string {
  if (targetExam === "ielts") return `IELTS ~${band.toFixed(1)}`;
  if (targetExam === "hsk") {
    const hskTier = percent >= 88 ? "HSK 7–9" : percent >= 75 ? "HSK 5–6" : percent >= 60 ? "HSK 3–4" : "HSK 1–2";
    return `${hskTier} (${Math.round(percent)}%)`;
  }
  const vstepTier = percent >= 85 ? "VSTEP C1" : percent >= 68 ? "VSTEP B2" : "VSTEP B1";
  return `${vstepTier} (${Math.round(percent)}%)`;
}

export function computeExamReadiness(input: ExamReadinessInput): ExamReadinessReport {
  const mistakes = input.mistakeCountsBySkill ?? {};
  const bySkill = new Map<ReadinessSkill, number[]>();
  for (const sk of ALL_SKILLS) bySkill.set(sk, []);

  for (const obs of input.mockResults) {
    if (!Number.isFinite(obs.scorePercent)) continue;
    const sk = obs.skill ?? "reading";
    const list = bySkill.get(sk);
    if (list) list.push(Math.min(100, Math.max(0, obs.scorePercent)));
  }

  for (const sk of ALL_SKILLS) {
    const profileEntry = input.enrollmentProfile?.[sk];
    if (profileEntry?.status === "assessed" && typeof profileEntry.score === "number") {
      bySkill.get(sk)?.push(Math.min(100, Math.max(0, profileEntry.score)));
    }
  }

  const skillBreakdown: SkillReadinessBreakdown[] = ALL_SKILLS.map((skill) => {
    const scores = bySkill.get(skill) ?? [];
    const mistakeCount = Math.max(0, mistakes[skill] ?? 0);
    if (scores.length === 0) {
      return {
        skill,
        status: "unassessed",
        scorePercent: null,
        observationCount: 0,
        mistakeCount,
      };
    }
    const avg = scores.reduce((s, v) => s + v, 0) / scores.length;
    return {
      skill,
      status: "assessed",
      scorePercent: Number(avg.toFixed(1)),
      observationCount: scores.length,
      mistakeCount,
    };
  });

  const assessed = skillBreakdown.filter((s) => s.status === "assessed" && s.scorePercent !== null);
  const missingEvidence = skillBreakdown
    .filter((s) => s.status === "unassessed")
    .map((s) => `No assessed ${s.skill} observations`);

  const topLiftActions: ScoreLiftAction[] = [];

  for (const entry of skillBreakdown) {
    const gap = entry.status === "unassessed" ? 38 : Math.max(4, 95 - (entry.scorePercent ?? 0));
    const mistakeBoost = 1 + entry.mistakeCount * 0.25;
    const priorityScore = Number((gap * mistakeBoost).toFixed(2));
    const route = entry.mistakeCount >= 3 ? "#mistake-clinic" : skillRoute(entry.skill);

    topLiftActions.push({
      id: `lift-${entry.skill}`,
      skill: entry.skill,
      priorityScore,
      title:
        entry.status === "unassessed"
          ? {
              vi: `Đánh giá kỹ năng ${skillDisplay(entry.skill, "vi")} để mở dự báo`,
              en: `Assess ${skillDisplay(entry.skill, "en")} to unlock full calibration`,
              zh: `完成${skillDisplay(entry.skill, "zh")}测评以校准预测`,
            }
          : {
              vi: `Cải thiện ${skillDisplay(entry.skill, "vi")} (${entry.scorePercent}%)`,
              en: `Lift ${skillDisplay(entry.skill, "en")} (${entry.scorePercent}%)`,
              zh: `提升${skillDisplay(entry.skill, "zh")}表现 (${entry.scorePercent}%)`,
            },
      reason:
        entry.mistakeCount > 0
          ? {
              vi: `${entry.mistakeCount} lỗi sai đang tồn đọng — xử lý dứt điểm giúp tăng điểm nhanh nhất.`,
              en: `${entry.mistakeCount} unresolved errors offer immediate score recovery.`,
              zh: `仍有 ${entry.mistakeCount} 个待修复错题，优先攻克提分最快。`,
            }
          : {
              vi: "Hoàn thành thêm 1 lượt luyện chuyên sâu để thu hẹp sai số.",
              en: "Complete 1 targeted practice run to narrow your band margin.",
              zh: "完成 1 次专项练习以缩小预测误差。",
            },
      route,
    });
  }

  if (input.srsSummary && (input.srsSummary.dueCount > 0 || input.srsSummary.avgRetention < 85)) {
    const retentionGap = Math.max(5, 95 - input.srsSummary.avgRetention);
    topLiftActions.push({
      id: "lift-srs",
      skill: "srs",
      priorityScore: Number((retentionGap * 1.4 + input.srsSummary.dueCount * 2).toFixed(2)),
      title: {
        vi: `Ôn tập ${input.srsSummary.dueCount} thẻ SRS đến hạn (${input.srsSummary.avgRetention}% nhớ)`,
        en: `Clear ${input.srsSummary.dueCount} due SRS cards (${input.srsSummary.avgRetention}% retention)`,
        zh: `复习 ${input.srsSummary.dueCount} 张到期记忆卡 (${input.srsSummary.avgRetention}% 保留率)`,
      },
      reason: {
        vi: "Giữ độ bền từ vựng trên 88% giúp tăng tốc độ đọc và giảm lỗi bẫy ngữ cảnh.",
        en: "Keeping retention above 88% reduces context misreads during timed exams.",
        zh: "将记忆保留率保持在 88% 以上可显著降低考场误读率。",
      },
      route: "#courses",
    });
  }

  topLiftActions.sort((a, b) => b.priorityScore - a.priorityScore || a.id.localeCompare(b.id));
  const top3 = topLiftActions.slice(0, 3);

  if (assessed.length === 0) {
    return {
      targetExam: input.targetExam,
      confidence: "insufficient",
      readinessPercent: null,
      estimatedBand: null,
      estimatedLabel: null,
      marginOfError: null,
      missingEvidence,
      skillBreakdown,
      topLiftActions: top3,
    };
  }

  const baseMean = assessed.reduce((s, item) => s + (item.scorePercent ?? 0), 0) / assessed.length;
  const srsAdjustment = input.srsSummary
    ? (input.srsSummary.avgRetention - 80) * 0.12
    : 0;
  const totalMistakes = assessed.reduce((s, item) => s + item.mistakeCount, 0);
  const mistakePenalty = Math.min(8, totalMistakes * 0.45);
  const readinessPercent = Number(
    Math.min(100, Math.max(0, baseMean + srsAdjustment - mistakePenalty)).toFixed(1),
  );
  const estimatedBand = bandForPercent(readinessPercent);

  const confidence: ReadinessConfidence =
    assessed.length >= 4 && assessed.reduce((s, x) => s + x.observationCount, 0) >= 4
      ? "high"
      : assessed.length >= 2
        ? "moderate"
        : "low";

  const marginOfError = confidence === "high" ? 0.5 : confidence === "moderate" ? 0.75 : 1.0;

  return {
    targetExam: input.targetExam,
    confidence,
    readinessPercent,
    estimatedBand,
    estimatedLabel: examLabel(input.targetExam, readinessPercent, estimatedBand),
    marginOfError,
    missingEvidence,
    skillBreakdown,
    topLiftActions: top3,
  };
}
