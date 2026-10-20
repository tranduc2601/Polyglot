import React from "react";
import type { Grade, Locale } from "../../../packages/contracts/index.js";
import type {
  CheckpointReadiness,
  CheckpointScore,
} from "../../../packages/contracts/course-checkpoint.js";
import { checkpointCopy } from "./checkpoint-copy.js";

export function CheckpointPreparation({
  readiness,
  locale,
  busy,
  onStart,
}: {
  readiness: CheckpointReadiness;
  locale: Locale;
  busy: boolean;
  onStart: () => void;
}) {
  const c = checkpointCopy(locale),
    preview = readiness.preview;
  const allowed = readiness.eligible && !readiness.blockers.length && !!preview;
  return (
    <section className="card checkpoint-preparation" aria-label={c.preparation}>
      <h2>{preview?.assisted ? c.assisted : c.title}</h2>
      <p>{c.scope}</p>
      <dl className="checkpoint-facts">
        <div>
          <dt>{c.progress}</dt>
          <dd>
            {readiness.completed} / {readiness.required}
          </dd>
        </div>
        <div>
          <dt>{c.threshold}</dt>
          <dd>{readiness.minimumRequired}</dd>
        </div>
        {preview && (
          <>
            <div>
              <dt>{c.duration}</dt>
              <dd>
                {Math.ceil(preview.durationSeconds / 60)} {c.minutes}
              </dd>
            </div>
            <div>
              <dt>{c.passThreshold}</dt>
              <dd>{preview.passPolicy.minimumScore} / 100</dd>
            </div>
          </>
        )}
      </dl>
      {readiness.blockers.map((blocker) => (
        <p key={blocker} role="status">
          {
            {
              "placement-required": c.placement,
              "active-attempt": c.active,
              "insufficient-completions": c.incomplete,
              "assessment-paused": c.paused,
            }[blocker]
          }
        </p>
      ))}
      <button
        className="primary"
        data-checkpoint-start="true"
        disabled={busy || !allowed}
        onClick={onStart}
      >
        {c.start}
      </button>
    </section>
  );
}

export function CheckpointSkills({
  skills,
  locale,
}: {
  skills: CheckpointScore["skills"];
  locale: Locale;
}) {
  const c = checkpointCopy(locale);
  return (
    <dl className="checkpoint-skills">
      {(
        [
          "reading",
          "listening",
          "writing",
          "speaking",
          "typing",
          "handwriting",
        ] as const
      ).map((skill) => {
        const evidence = skills[skill];
        return (
          <div key={skill}>
            <dt>{c[skill]}</dt>
            <dd>
              {evidence.status === "assessed"
                ? `${evidence.score}% · ${evidence.correct}/${evidence.total}`
                : c.unassessed}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function CheckpointResult({
  result,
  locale,
  onCourse,
  onRetake,
  onPractice,
  onRemediate,
}: {
  result: Grade;
  locale: Locale;
  onCourse: (id?: string) => void;
  onRetake: () => void;
  onPractice: () => void;
  onRemediate?: (
    source: NonNullable<Grade["checkpoint"]>["remediation"][number],
  ) => void;
}) {
  const c = checkpointCopy(locale),
    outcome = result.checkpoint!;
  return (
    <section
      className="card result-card checkpoint-result"
      aria-label={c.result}
      tabIndex={-1}
    >
      <h2>
        {result.assisted
          ? c.assisted
          : outcome.meetsThreshold
            ? c.passed
            : c.failed}
      </h2>
      <p className="checkpoint-score">{result.score}%</p>
      <p>
        {result.correct} / {result.total}
      </p>
      <CheckpointSkills skills={outcome.skills} locale={locale} />
      <p>
        {c.assessedOn}:{" "}
        <time dateTime={outcome.assessedAt}>
          {new Date(outcome.assessedAt).toLocaleString(locale)}
        </time>
      </p>
      {!!outcome.remediation.length && (
        <div className="checkpoint-remediation">
          <h3>{c.review}</h3>
          {outcome.remediation.map((source) => (
            <button
              key={`${source.lessonId}:${source.skill}`}
              data-remediation-lesson={source.lessonId}
              onClick={() => onRemediate?.(source)}
            >
              {c[source.skill]} · {c.objective} {source.objectiveIndex + 1}
            </button>
          ))}
        </div>
      )}
      {result.assisted &&
        result.feedback
          .filter((f) => f.explanation)
          .map((f) => <p key={f.questionId}>{f.explanation}</p>)}
      <div className="action-row">
        {!result.assisted && outcome.grant && (
          <button
            className="primary"
            onClick={() => onCourse(outcome.grant!.targetCourseId)}
          >
            {c.next}
          </button>
        )}
        <button onClick={onRetake}>{c.retake}</button>
        <button onClick={onPractice}>{c.practice}</button>
        <button onClick={() => onCourse()}>{c.back}</button>
      </div>
    </section>
  );
}
