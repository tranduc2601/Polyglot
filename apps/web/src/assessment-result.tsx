import React, { useContext, useEffect, useState } from "react";
import type { Grade, Locale } from "../../../packages/contracts/index.js";
import type { SkillAssessment } from "../../../packages/contracts/placement.js";
import { examFeedbackCopy } from "./exam-feedback-copy.js";
import { api, type DisplayError } from "./api.js";
import { AppContext } from "./context.js";
import { Alert } from "./ui.js";
import { AppIcon } from "./app-icons.js";

type IconProps = { size?: number; color?: string; weight?: string; className?: string };
const HeadphonesIcon = ({ size = 15, color }: IconProps) => <AppIcon name="headphones" size={size} color={color} />;
const BookOpenIcon = ({ size = 15, color }: IconProps) => <AppIcon name="book-open" size={size} color={color} />;
const PencilLineIcon = ({ size = 15, color }: IconProps) => <AppIcon name="pencil" size={size} color={color} />;
const MicrophoneIcon = ({ size = 15, color }: IconProps) => <AppIcon name="mic" size={size} color={color} />;
const SparkleIcon = ({ size = 18, color }: IconProps) => <AppIcon name="target" size={size} color={color} />;
const ArrowRightIcon = ({ size = 18, color }: IconProps) => <AppIcon name="arrow-right" size={size} color={color} />;
const WarningCircleIcon = ({ size = 14, color = "#F43F5E" }: IconProps) => <AppIcon name="warning" size={size} color={color} />;

const placementCopy = {
  vi: {
    breakdownTitle: "Bảng Kết Quả Năng Lực Đầu Vào Đa Chiều",
    breakdownDesc:
      "Phân tích chi tiết mức độ thuần thục 4 kỹ năng ngôn ngữ từ bài kiểm tra đầu vào chuẩn hóa.",
    listening: "Nghe hiểu (Listening)",
    reading: "Đọc hiểu (Reading)",
    writing: "Viết & Cấu trúc (Writing)",
    speaking: "Phản xạ Nói (Speaking)",
    unassessed: "Chưa đánh giá",
    unassessedOrSkipped: "Chưa đo lường / Đã bỏ qua",
    unmeasuredLabel: "Chưa đo lường",
    skippedLabel: "Đã tạm bỏ qua",
    skippedMicro: "Đã tạm bỏ qua (Chưa có Micro)",
    assessedCount: (count: number) => `${count} câu đã đánh giá`,
    typingBasis: "Cấu trúc & Ngữ pháp",
    typedStructureBasis: "Cơ sở tính điểm: Cấu trúc gõ phím (basis: 'typed-structure')",
    handwriting: "Nét chữ viết tay",
    acousticCalibration:
      "* Điểm âm học nhận diện thử nghiệm (ASR recognition-only / Cần hiệu chuẩn thiết bị & chuyên gia)",
    recommendations: "Gợi ý lộ trình trọng tâm cho bạn:",
    startPersonalizedPath: "Bắt đầu lộ trình học cá nhân hóa ➔",
    recommendedFocus: "Trọng tâm cần rèn luyện:",
  },
  en: {
    breakdownTitle: "Multi-Dimensional Skill Competency Breakdown",
    breakdownDesc:
      "Comprehensive evaluation across 4 language skills from your standardized placement test.",
    listening: "Listening Comprehension",
    reading: "Reading Comprehension",
    writing: "Writing & Structure",
    speaking: "Speaking & Pronunciation",
    unassessed: "Unassessed",
    unassessedOrSkipped: "Unmeasured / Skipped",
    unmeasuredLabel: "Unmeasured",
    skippedLabel: "Skipped",
    skippedMicro: "Skipped (No microphone)",
    assessedCount: (count: number) => `${count} items assessed`,
    typingBasis: "Structure & Grammar",
    typedStructureBasis: "Scoring basis: Typed structure (basis: 'typed-structure')",
    handwriting: "Handwriting strokes",
    acousticCalibration:
      "* Experimental acoustic recognition score (ASR recognition-only / Requires human calibration)",
    recommendations: "Targeted recommendations for your path:",
    startPersonalizedPath: "Start Personalized Learning Path ➔",
    recommendedFocus: "Recommended focus area:",
  },
  zh: {
    breakdownTitle: "四维入学能力评测图谱",
    breakdownDesc: "基于标准化入学评测，全面解析听、说、读、写四大核心语言能力维度。",
    listening: "听力理解 (Listening)",
    reading: "阅读理解 (Reading)",
    writing: "书写与结构 (Writing)",
    speaking: "口语反应 (Speaking)",
    unassessed: "未评估",
    unassessedOrSkipped: "未测量 / 已跳过",
    unmeasuredLabel: "未测量",
    skippedLabel: "已跳过",
    skippedMicro: "已暂跳过（无麦克风）",
    assessedCount: (count: number) => `已评估 ${count} 道题目`,
    typingBasis: "语法与句子结构",
    typedStructureBasis: "评分依据：打字句式结构 (basis: 'typed-structure')",
    handwriting: "汉字手写笔画",
    acousticCalibration:
      "* 实验性声学识别评分 (ASR recognition-only / 需要人工校准)",
    recommendations: "为您推荐的重点突破方向：",
    startPersonalizedPath: "开启个性化定制学习路径 ➔",
    recommendedFocus: "建议重点提升：",
  },
};

export function PlacementSkillBreakdown({
  result,
  locale,
}: {
  result: Grade;
  locale: Locale;
}) {
  const c = placementCopy[locale] || placementCopy.vi;
  const breakdown = result.skillBreakdown;
  if (!breakdown) return null;

  const renderSkillRow = (
    key: "listening" | "reading" | "writing" | "speaking",
    label: string,
    icon: React.ReactNode,
    skill: SkillAssessment,
    extraContent?: React.ReactNode,
  ) => {
    const isSkipped = skill.status === "skipped";
    const isUnmeasured = skill.score === null || skill.status === "unassessed";
    const hasScore = typeof skill.score === "number" && !isSkipped;
    const scoreVal = hasScore ? skill.score : null;

    let pillLabel = `${scoreVal}%`;
    let pillClass = `skill-score-pill ${key}`;
    if (isSkipped) {
      pillLabel = c.skippedLabel;
      pillClass = "skill-score-pill skipped";
    } else if (isUnmeasured) {
      pillLabel = c.unassessedOrSkipped;
      pillClass = "skill-score-pill unmeasured";
    }

    return (
      <div className="skill-meter-row" data-testid={`skill-meter-${key}`}>
        <div className="skill-meter-info">
          <span className="skill-meter-label">
            {icon}
            <strong>{label}</strong>
          </span>
          <div className="skill-meter-stats">
            <span className={pillClass}>{pillLabel}</span>
            {skill.assessedItems > 0 && (
              <small>{c.assessedCount(skill.assessedItems)}</small>
            )}
          </div>
        </div>
        <div className="skill-meter-track">
          <div
            className={`skill-meter-fill ${
              isSkipped
                ? "skipped-fill"
                : isUnmeasured
                  ? "unmeasured-fill"
                  : `${key}-fill`
            }`}
            style={{
              width: hasScore ? `${Math.min(100, Math.max(0, scoreVal!))}%` : "0%",
            }}
          />
        </div>
        {extraContent}
      </div>
    );
  };

  return (
    <section className="card placement-breakdown-card" aria-label={c.breakdownTitle}>
      <div className="breakdown-header">
        <div className="breakdown-badge-tag">
          <SparkleIcon size={13} color="#F43F5E" />
          <span>{c.breakdownTitle}</span>
        </div>
        <p className="breakdown-desc">{c.breakdownDesc}</p>
      </div>

      <div className="skills-bars-grid">
        {/* 1. Listening */}
        {renderSkillRow(
          "listening",
          c.listening,
          <HeadphonesIcon size={16} color="#38BDF8" />,
          breakdown.listening,
        )}

        {/* 2. Reading */}
        {renderSkillRow(
          "reading",
          c.reading,
          <BookOpenIcon size={16} color="#10B981" />,
          breakdown.reading,
        )}

        {/* 3. Writing */}
        {renderSkillRow(
          "writing",
          c.writing,
          <PencilLineIcon size={16} color="#F43F5E" />,
          breakdown.writing,
          <div className="writing-subskills">
            {breakdown.writing.basis === "typed-structure" && (
              <span className="writing-basis-pill" data-testid="writing-basis-pill">
                {c.typedStructureBasis}
              </span>
            )}
            {breakdown.writing.typing && (
              <span>
                {c.typingBasis}:{" "}
                <strong>
                  {breakdown.writing.typing.score !== null
                    ? `${breakdown.writing.typing.score}%`
                    : c.unmeasuredLabel}
                </strong>
              </span>
            )}
            {breakdown.writing.handwriting && (
              <span>
                · {c.handwriting}:{" "}
                <strong>
                  {breakdown.writing.handwriting.status === "unassessed" ||
                  breakdown.writing.handwriting.score === null
                    ? c.unassessed
                    : `${breakdown.writing.handwriting.score}%`}
                </strong>
              </span>
            )}
          </div>,
        )}

        {/* 4. Speaking */}
        {renderSkillRow(
          "speaking",
          c.speaking,
          <MicrophoneIcon size={16} color="#60A5FA" />,
          breakdown.speaking,
          breakdown.speaking.requiresHumanCalibration ? (
            <div
              className="acoustic-calibration-notice"
              data-testid="acoustic-calibration-notice"
            >
              <WarningCircleIcon size={14} color="#F43F5E" />
              <span>{c.acousticCalibration}</span>
            </div>
          ) : null,
        )}
      </div>

      {/* Recommendations */}
      {result.recommendations && result.recommendations.length > 0 && (
        <div className="placement-recommendations-box">
          <h4>{c.recommendations}</h4>
          <ul>
            {result.recommendations.map((rec, i) => {
              const recAny = rec as unknown as Record<string, unknown> | string;
              const skillName = typeof recAny === "string" ? recAny : recAny?.skill ? String(recAny.skill) : "general";
              const scoreText = typeof recAny === "object" && recAny?.score != null ? ` (${recAny.score}%)` : "";
              return (
                <li key={i}>
                  <WarningCircleIcon size={14} color="#F43F5E" />
                  <span>
                    {c.recommendedFocus}{" "}
                    <strong>{skillName.toUpperCase()}</strong>{scoreText} —{" "}
                    Lộ trình học sẽ bổ sung bài luyện nhằm củng cố kỹ năng này.
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Personalized Learning CTA */}
      <div className="placement-cta-footer">
        <a
          href="#study"
          className="start-personalized-study-btn"
          data-testid="start-personalized-study-cta"
        >
          <SparkleIcon size={18} color="#0B132B" />
          <span>{c.startPersonalizedPath}</span>
          <ArrowRightIcon size={18} color="#0B132B" />
        </a>
      </div>
    </section>
  );
}

export function OwnedAssessmentResultReview({
  result,
  locale,
}: {
  result: Grade;
  locale: Locale;
}) {
  const [review, setReview] = useState(result.review),
    [error, setError] = useState<DisplayError>(""),
    [retry, setRetry] = useState(0);

  useEffect(() => {
    if (result.review?.length) {
      setReview(result.review);
      return;
    }
    const controller = new AbortController();
    api<NonNullable<Grade["review"]>>(
      `/attempts/${result.attemptId}/answer-review`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((value) => {
        if (!controller.signal.aborted) {
          setReview(value);
          setError("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error);
      });
    return () => controller.abort();
  }, [result.attemptId, result.review, retry]);

  return (
    <>
      <Alert>{error}</Alert>
      {error && (
        <button onClick={() => setRetry((n) => n + 1)}>
          {locale === "vi"
            ? "Tải lại đáp án"
            : locale === "zh"
              ? "重试"
              : "Retry answer review"}
        </button>
      )}
      <AssessmentResultReview result={{ ...result, review }} locale={locale} />
    </>
  );
}

export function AssessmentResultReview({
  result,
  locale,
}: {
  result: Grade;
  locale: Locale;
}) {
  const c = examFeedbackCopy(locale);
  const app = useContext(AppContext);

  useEffect(() => {
    if (result?.recommendations?.length || result?.skillBreakdown) {
      try {
        const key = app?.user?.id
          ? `polyglot.last_placement_grade:${app.user.id}`
          : "polyglot.last_placement_grade";
        sessionStorage.setItem(
          key,
          JSON.stringify({
            recommendations: result.recommendations,
            skillBreakdown: result.skillBreakdown,
          }),
        );
      } catch {}
    }
  }, [result, app?.user?.id]);

  return (
    <>
      {/* 4-Skill Placement Breakdown Bars */}
      <PlacementSkillBreakdown result={result} locale={locale} />

      {/* Question-by-question Review */}
      {result.review && result.review.length > 0 && (
        <section className="assessment-result-review" aria-label={c.review}>
          <h3>{c.review}</h3>
          <ol>
            {result.review.map((question, index) => (
              <li key={question.id}>
                <h4>
                  {index + 1}. {question.prompt}
                </h4>
                <p
                  className={
                    question.correct
                      ? "review-verdict correct"
                      : "review-verdict missed"
                  }
                >
                  {question.correct ? c.right : c.missed}
                </p>
                {question.options?.length ? (
                  <ul className="review-options">
                    {question.options.map((option, i) => (
                      <li
                        key={option}
                        className={
                          option === question.correctOption
                            ? `review-option correct-answer ${
                                question.correct ? "correct" : "missed"
                              }`
                            : "review-option"
                        }
                      >
                        <span aria-hidden="true">{String.fromCharCode(65 + i)}.</span>{" "}
                        {option}
                        {option === question.correctOption && (
                          <strong>{c.correct}</strong>
                        )}
                        {option === question.selectedOption && (
                          <small>{c.selected}</small>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p
                    className={`correct-answer ${
                      question.correct ? "correct" : "missed"
                    }`}
                  >
                    {c.correct}: {question.correctOption}
                  </p>
                )}
                {question.selectionKnown === false ? (
                  <p>
                    {locale === "vi"
                      ? "Bài cũ không lưu được đáp án đã chọn."
                      : locale === "zh"
                        ? "旧记录未保存所选答案。"
                        : "The selected answer was not stored for this older attempt."}
                  </p>
                ) : (
                  !question.selectedOption && <p>{c.unanswered}</p>
                )}
                {question.explanation && <p>{question.explanation}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
