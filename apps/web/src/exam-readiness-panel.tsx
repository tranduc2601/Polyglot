import React, { useMemo, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  computeExamReadiness,
  type ExamMockResultObservation,
  type ReadinessSkill,
  type TargetExamKind,
} from "../../../packages/contracts/exam-readiness.js";
import { AppIcon } from "./app-icons.js";

function readinessCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "考试就绪度预测与提分路径",
      subtitle: "基于真实模考记录、SRS 记忆曲线与错题统计（缺失技能绝不伪造分数）",
      insufficient: "当前测评数据不足，暂不出具预估分数。请先完成至少 1 套模拟测试。",
      confidence: "预测置信度",
      top3: "本周最高性价比提分 3 步",
      unassessed: "未测评",
      disclaimer: "仅供学习参考，与 IELTS、HSK、VSTEP、Cambridge 或 CPE 官方机构无关。",
      skills: { reading: "阅读", listening: "听力", writing: "写作", speaking: "口语" } as Record<ReadinessSkill, string>,
    };
  }
  if (locale === "en") {
    return {
      title: "Exam Readiness Predictor & Top-3 Score Lifts",
      subtitle: "Calculated strictly from observed mocks, SRS retention, and errors (unassessed skills stay unrated)",
      insufficient: "Insufficient observed evidence to project a reliable score. Complete at least 1 mock exam first.",
      confidence: "Confidence",
      top3: "Top-3 Highest-ROI Score Lifts",
      unassessed: "Unassessed",
      disclaimer: "Study estimate only. Not affiliated with or endorsed by IELTS, HSK, VSTEP, Cambridge, or CPE.",
      skills: { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" } as Record<ReadinessSkill, string>,
    };
  }
  return {
    title: "Dự Báo Mức Sẵn Sàng Thi & 3 Bước Kéo Điểm Nhanh",
    subtitle: "Tính từ bài thi thử thật, độ bền SRS & lỗi sai (kỹ năng chưa thi giữ nguyên trạng thái chưa đánh giá)",
    insufficient: "Chưa đủ dữ liệu bài thi thật để dự báo điểm. Hãy hoàn thành ít nhất 1 đề thi thử trước.",
    confidence: "Độ tin cậy",
    top3: "3 lỗ hổng kéo điểm nhanh nhất tuần này",
    unassessed: "Chưa đánh giá",
    disclaimer: "Ước lượng tham khảo phục vụ tự học; Polyglot không liên kết hay đại diện cho IELTS, HSK, VSTEP, Cambridge hay CPE.",
    skills: { reading: "Đọc", listening: "Nghe", writing: "Viết", speaking: "Nói" } as Record<ReadinessSkill, string>,
  };
}

export interface ExamReadinessPanelProps {
  locale?: Locale;
  initialExam?: TargetExamKind;
  mockResults: readonly ExamMockResultObservation[];
  srsSummary?: { avgRetention: number; dueCount: number; totalCount: number };
  mistakeCountsBySkill?: Partial<Record<ReadinessSkill, number>>;
}

export function ExamReadinessPanel({
  locale = "vi",
  initialExam = "ielts",
  mockResults,
  srsSummary,
  mistakeCountsBySkill,
}: ExamReadinessPanelProps) {
  const copy = readinessCopy(locale);
  const [targetExam, setTargetExam] = useState<TargetExamKind>(initialExam);

  const report = useMemo(
    () =>
      computeExamReadiness({
        targetExam,
        mockResults,
        srsSummary,
        mistakeCountsBySkill,
      }),
    [targetExam, mockResults, srsSummary, mistakeCountsBySkill],
  );

  return (
    <section
      className="card exam-readiness-card"
      data-testid="exam-readiness-panel"
      data-liquid-glass="card"
      style={{
        display: "grid",
        gap: "14px",
        padding: "20px 24px",
        borderRadius: "16px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--ink)",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0, flex: "1 1 260px" }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: "10px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              background: "var(--accent-soft)",
              color: "var(--accent-text)",
            }}
          >
            <AppIcon name="target" size={18} />
          </span>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{copy.title}</h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.82rem", color: "var(--muted)" }}>{copy.subtitle}</p>
          </div>
        </div>

        <div className="exam-readiness-tabs" role="group" aria-label="Target Exam">
          {(["ielts", "hsk", "vstep"] as const).map((ex) => (
            <button
              key={ex}
              type="button"
              className={targetExam === ex ? "exam-tab-btn is-active" : "exam-tab-btn"}
              onClick={() => setTargetExam(ex)}
              aria-pressed={targetExam === ex}
            >
              {ex.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {report.confidence === "insufficient" ? (
        <div style={{ padding: "12px", borderRadius: "12px", border: "1px dashed var(--border)", fontSize: "0.88rem", color: "var(--muted)" }}>
          {copy.insufficient}
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#F43F5E", fontVariantNumeric: "tabular-nums" }}>
            {report.estimatedLabel}
          </div>
          <div style={{ fontSize: "0.84rem", color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
            {copy.confidence}: <strong style={{ color: "var(--ink)" }}>{report.confidence}</strong> (±{report.marginOfError})
          </div>
        </div>
      )}

      {/* 4-Skill Breakdown */}
      <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        {report.skillBreakdown.map((sk) => (
          <div
            key={sk.skill}
            style={{
              padding: "10px",
              borderRadius: "10px",
              border: "1px solid var(--border)",
              display: "grid",
              gap: "4px",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{copy.skills[sk.skill]}</div>
            <div style={{ fontWeight: 700, fontSize: "1rem" }}>
              {sk.status === "assessed" && sk.scorePercent !== null ? `${sk.scorePercent}%` : copy.unassessed}
            </div>
          </div>
        ))}
      </div>

      {/* Top 3 Score-Lift Actions */}
      <div style={{ display: "grid", gap: "6px" }}>
        <div style={{ fontSize: "0.84rem", fontWeight: 700 }}>{copy.top3}</div>
        {report.topLiftActions.map((act) => (
          <a
            key={act.id}
            href={act.route}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              color: "var(--ink)",
            }}
          >
            <div style={{ display: "grid", gap: "2px" }}>
              <strong style={{ fontSize: "0.88rem" }}>{act.title[locale]}</strong>
              <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{act.reason[locale]}</span>
            </div>
            <AppIcon name="chevron-right" tone="sapphire" size={16} />
          </a>
        ))}
      </div>
      <p
        className="exam-readiness-disclaimer"
        style={{ margin: 0, fontSize: "0.76rem", color: "var(--muted)", lineHeight: 1.45 }}
      >
        {copy.disclaimer}
      </p>
    </section>
  );
}
