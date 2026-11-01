import React, { useEffect, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import type { summarizeObservations } from "../../../packages/contracts/exam-observation.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert } from "./ui.js";

export type ObservationSummary = ReturnType<typeof summarizeObservations>;
export function validObservationSummary(
  value: unknown,
): value is ObservationSummary {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const s = value as Record<string, unknown>;
  const duration = (n: unknown) =>
    typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 86400000 * 16;
  const count = (n: unknown, max: number) =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max;
  return (
    s.assurance === "client-reported" &&
    ["partial", "observed-estimate"].includes(String(s.quality)) &&
    duration(s.activeVisibleMs) &&
    duration(s.observedWallMs) &&
    (s.meanAnswerMs === null || duration(s.meanAnswerMs)) &&
    count(s.eventCount, 256) &&
    count(s.droppedEvents, 16000000) &&
    count(s.hiddenEpisodes, 256) &&
    count(s.fullscreenExits, 256) &&
    Array.isArray(s.flags) &&
    s.flags.length <= 20 &&
    s.flags.every((f) => typeof f === "string" && f.length <= 80) &&
    Array.isArray(s.questions) &&
    s.questions.length <= 300 &&
    new Set(s.questions.map((q) => q?.questionId)).size ===
      s.questions.length &&
    s.questions.every(
      (q) =>
        q &&
        typeof q === "object" &&
        typeof q.questionId === "string" &&
        q.questionId.length <= 100 &&
        q.questionId.length > 0 &&
        typeof q.reliable === "boolean" &&
        (q.activeMs === null || duration(q.activeMs)),
    )
  );
}
const copy = {
  en: {
    title: "Answering time",
    estimate: "Estimate",
    active: "Active time",
    wall: "Recorded elapsed time",
    mean: "Average per answered question",
    hidden: "Times the page was hidden",
    fullscreen: "Fullscreen exits",
    partial: "Some timing could not be recorded.",
    question: "Question",
    second: "s",
    retry: "Try again",
  },
  vi: {
    title: "Thời gian làm bài",
    estimate: "Ước tính",
    active: "Thời gian hoạt động",
    wall: "Thời gian đã ghi nhận",
    mean: "Trung bình mỗi câu đã trả lời",
    hidden: "Số lần ẩn trang",
    fullscreen: "Số lần thoát toàn màn hình",
    partial: "Một phần thời gian chưa được ghi nhận.",
    question: "Câu",
    second: "giây",
    retry: "Thử lại",
  },
  zh: {
    title: "答题时间",
    estimate: "估算",
    active: "有效答题时间",
    wall: "已记录的经过时间",
    mean: "已答题的平均用时",
    hidden: "页面隐藏次数",
    fullscreen: "退出全屏次数",
    partial: "部分计时未能记录。",
    question: "题目",
    second: "秒",
    retry: "重试",
  },
};
export function ObservationSummaryView({
  summary,
  locale,
}: {
  summary: ObservationSummary;
  locale: Locale;
}) {
  const c = copy[locale];
  const duration = (ms: number | null) =>
    ms === null
      ? "—"
      : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(ms / 1000)} ${c.second}`;
  return (
    <section className="observation-summary observation-summary-glass" aria-label={c.title}>
      <div className="observation-summary-header">
        <h3>
          {c.title} · {c.estimate}
        </h3>
      </div>
      {summary.quality === "partial" && <p role="status" className="observation-partial-notice">{c.partial}</p>}
      <dl className="observation-metrics">
        <div className="observation-metric-tile">
          <dt>{c.wall}</dt>
          <dd>
            {duration(summary.eventCount ? summary.observedWallMs : null)}
          </dd>
        </div>
        <div className="observation-metric-tile">
          <dt>{c.active}</dt>
          <dd>
            {duration(summary.eventCount ? summary.activeVisibleMs : null)}
          </dd>
        </div>
        <div className="observation-metric-tile">
          <dt>{c.mean}</dt>
          <dd>{duration(summary.meanAnswerMs)}</dd>
        </div>
        <div className="observation-metric-tile">
          <dt>{c.hidden}</dt>
          <dd>{summary.eventCount ? summary.hiddenEpisodes : "—"}</dd>
        </div>
        <div className="observation-metric-tile">
          <dt>{c.fullscreen}</dt>
          <dd>{summary.eventCount ? summary.fullscreenExits : "—"}</dd>
        </div>
      </dl>
      <ol className="observation-question-times">
        {summary.questions.map((question, index) => (
          <li key={question.questionId} className="question-timing-item">
            <span>
              {c.question} {index + 1}
            </span>
            <span className="question-time-val">{duration(question.activeMs)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ExamObservationSummary({
  resourceId,
  prefix = "attempts",
  ownerId,
}: {
  resourceId: string;
  prefix?: "attempts" | "matches";
  ownerId?: string;
}) {
  const { user, locale } = useApp();
  const [summary, setSummary] = useState<ObservationSummary | null>(null),
    [error, setError] = useState<DisplayError>(""),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setSummary(null);
    setError("");
    api<unknown>(
      `/${prefix}/${encodeURIComponent(resourceId)}/observations${ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : ""}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((value) => {
        if (!controller.signal.aborted) {
          if (!validObservationSummary(value))
            throw new ApiError(
              502,
              "SERVICE_UNAVAILABLE",
              "Timing summary unavailable.",
            );
          setSummary(value);
        }
      })
      .catch((e) => {
        if (
          !controller.signal.aborted &&
          !(
            e instanceof ApiError &&
            [
              "OBSERVATIONS_UNAVAILABLE",
              "OBSERVATION_START_UNKNOWN",
              "OBSERVATION_NOT_FORMAL",
            ].includes(e.code)
          )
        )
          setError(e);
      });
    return () => controller.abort();
  }, [resourceId, prefix, ownerId, user.id, revision]);
  return (
    <>
      {summary && <ObservationSummaryView summary={summary} locale={locale} />}
      <Alert>{error}</Alert>
      {error && (
        <button type="button" onClick={() => setRevision((n) => n + 1)}>
          {copy[locale].retry}
        </button>
      )}
    </>
  );
}
