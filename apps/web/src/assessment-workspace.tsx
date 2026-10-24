import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Attempt, Question, Grade } from "../../../packages/contracts/index.js";
import { ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert, ValidatedForm } from "./ui.js";
import { unitCopy } from "./unit-copy.js";
import { assessmentCopy } from "./assessment-copy.js";
import { ChineseInput } from "./chinese-input.js";
import { usePlacementState } from "./placement-state.js";
import { AssessmentPassageView } from "./assessment-passage.js";
import { ExamFullscreenNotice } from "./exam-fullscreen-notice.js";
import { useExamObservation } from "./use-exam-observation.js";
import { examFeedbackCopy } from "./exam-feedback-copy.js";

export type AttemptFormProps = {
  attempt: Attempt;
  targetLanguage?: string;
  draftKey: string;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
  onCancel: () => Promise<void>;
  onFinish?: (unacceptedChanges?: boolean) => Promise<void>;
  renderAssistance?: (question: Question) => ReactNode;
  observationPrefix?: "attempts" | "matches";
  onResult?: (grade: Grade) => void;
};
export function AssessmentWorkspace({
  attempt,
  targetLanguage,
  draftKey,
  onSubmit,
  onCancel,
  onFinish,
  renderAssistance,
  observationPrefix,
  onResult,
}: AttemptFormProps) {
  const { t, locale } = useApp(),
    c = assessmentCopy(locale),
    unit = unitCopy(locale);
  const [index, setIndex] = useState(0),
    [busy, setBusy] = useState(false),
    [composing, setComposing] = useState(false);
  const [error, setError] = useState<DisplayError>("");
  const [fullscreen, setFullscreen] = useState(() => typeof document !== "undefined" && document.fullscreenElement === document.documentElement);
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === document.documentElement);
    document.addEventListener("fullscreenchange",update);
    return () => document.removeEventListener("fullscreenchange",update);
  }, []);
  const state = usePlacementState(attempt, draftKey, busy);
  const observation = useExamObservation({
    resourceId: attempt.id,
    questionIds: attempt.questions.map((q) => q.id),
    questionId: attempt.questions[index]?.id,
    enabled: attempt.mode !== "practice",
    prefix: observationPrefix,
    initialIntegrity: attempt.integrity,
    onResult,
  });
  const alive = useRef(true),
    finished = useRef(false);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function finish() {
    if (finished.current || !finishRef.current) return;
    finished.current = true;
    setBusy(true);
    setError("");
    try {
      await state.settle();
      await observation.finish(attempt.mode === "placement" && state.left !== 0);
      await finishRef.current(state.hasUnaccepted());
      state.clearDraft();
    } catch (error) {
      observation.resume();
      if (alive.current) {
        setError(error as Error);
        finished.current = false;
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  useEffect(() => {
    if (state.left === 0 && !busy && !error) void finish();
  }, [state.left, busy, error]);
  const q = attempt.questions[index]!;
  const passage = attempt.passages?.find((p) => p.id === q.passageId);
  const disabled =
    busy || state.left === null || state.left === 0 || state.conflict ||
    (attempt.mode === "placement" && (!fullscreen || !observation.ready));
  const answered = Object.values(state.answers).filter((value) =>
    value.trim(),
  ).length;
  return (
    <div className="assessment-workspace">
      <ExamFullscreenNotice
        required={attempt.mode !== "practice"}
        locale={locale}
      />
      {attempt.mode === "practice" && renderAssistance?.(q)}
      <div className="assessment-header">
        {attempt.mode === "placement" && <div className="exam-integrity-status" role="status">
          <span>{examFeedbackCopy(locale).switches}: <strong>{observation.integrity?.tabSwitchCount ?? attempt.integrity?.tabSwitchCount ?? 0} / 3</strong></span>
          <small>{examFeedbackCopy(locale).policy}</small>
          {!observation.ready && <span>{examFeedbackCopy(locale).monitor}</span>}
        </div>}
        <div className="assessment-toolbar">
          <span>
            {c.answered}{" "}
            <strong>
              {answered} / {attempt.questions.length}
            </strong>
          </span>
          <div
            className={
              state.left !== null && state.left < 120
                ? "assessment-timer urgent"
                : "assessment-timer"
            }
            role="timer"
            aria-label={c.time}
          >
            <span>{c.time}</span>
            <strong>
              {state.left === null
                ? "—"
                : `${Math.floor(state.left / 60)}:${String(state.left % 60).padStart(2, "0")}`}
            </strong>
          </div>
        </div>
        <nav className="question-navigation" aria-label={c.navigation}>
          {attempt.questions.map((q, i) => (
            <button
              type="button"
              key={q.id}
              aria-label={`${c.question} ${i + 1}`}
              aria-current={i === index ? "step" : undefined}
              disabled={composing}
              className={state.answers[q.id]?.trim() ? "answered" : ""}
              onClick={() => setIndex(i)}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      </div>
      <Alert>{state.clockError}</Alert>
      <Alert>{observation.error}</Alert>
      {observation.error && <button type="button" onClick={() => void observation.retry()?.catch(()=>{})}>{t("retry")}</button>}
      {state.clockError && (
        <button type="button" onClick={state.retry}>
          {t("retry")}
        </button>
      )}
      <div className="assessment-columns">
        <AssessmentPassageView
          passage={passage}
          readingLabel={unit.assessmentReading}
          listeningLabel={unit.assessmentListening}
        />
        <ValidatedForm
          className="card attempt-card"
          onSubmit={async (event) => {
            event.preventDefault();
            if (disabled || composing) return;
            setBusy(true);
            setError("");
            try {
              await observation.finish(attempt.mode === "placement");
              await onSubmit(state.answers);
              state.clearDraft(true);
            } catch (error) {
              observation.resume();
              if (!alive.current) return;
              if (
                error instanceof ApiError &&
                error.code === "ATTEMPT_EXPIRED"
              ) {
                setBusy(false);
                void finish();
                return;
              }
              setError(error as Error);
            } finally {
              if (alive.current) setBusy(false);
            }
          }}
        >
          <span className="question-position">
            {c.question} {index + 1} / {attempt.questions.length}
          </span>
          <fieldset disabled={disabled}>
            <legend>{q.prompt}</legend>
            {q.type === "choice" ? (
              <div className="answer-options">
                {q.options?.map((option, i) => (
                  <button
                    type="button"
                    className={
                      state.answers[q.id] === option
                        ? "answer selected"
                        : "answer"
                    }
                    aria-label={option}
                    aria-pressed={state.answers[q.id] === option}
                    key={option}
                    onClick={() =>
                      state.setAnswers((answers) => ({
                        ...answers,
                        [q.id]: option,
                      }))
                    }
                  >
                    <span className="choice-letter" aria-hidden="true">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{option}</span>
                  </button>
                ))}
              </div>
            ) : (
              <ChineseInput
                key={q.id}
                enabled={(targetLanguage ?? attempt.language) === "zh"}
                showHelp={false}
                locale={locale}
                aria-label={q.prompt}
                value={state.answers[q.id] ?? ""}
                autoComplete="off"
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={(event) => {
                  setComposing(false);
                  const value = event.currentTarget.value;
                  state.setAnswers((answers) => ({
                    ...answers,
                    [q.id]: value,
                  }));
                }}
                onChange={(event) => {
                  const value = event.target.value;
                  state.setAnswers((answers) => ({
                    ...answers,
                    [q.id]: value,
                  }));
                }}
              />
            )}
          </fieldset>
          <div className="assessment-step-controls">
            <button
              type="button"
              disabled={index === 0 || composing}
              onClick={() => setIndex((i) => i - 1)}
            >
              {c.previous}
            </button>
            <button
              type="button"
              disabled={index === attempt.questions.length - 1 || composing}
              onClick={() => setIndex((i) => i + 1)}
            >
              {c.next}
            </button>
          </div>
          <p role="status">
            {state.saving ? c.saving : state.dirty ? c.unsaved : c.saved}
          </p>
          {state.storageFailed && <Alert>{c.storage}</Alert>}
          <Alert>{state.error || error}</Alert>
          {state.error && !state.conflict && (
            <button type="button" onClick={state.retry}>
              {t("retry")}
            </button>
          )}
          {state.conflict && (
            <div className="notice">
              <p>{c.conflict}</p>
              <button type="button" onClick={() => void state.compare()}>
                {c.loadSaved}
              </button>
              {state.comparison && (
                <>
                  <dl>
                    {attempt.questions
                      .filter(
                        (q) =>
                          (state.answers[q.id] ?? "") !==
                          (state.comparison!.answers[q.id] ?? ""),
                      )
                      .map((q) => (
                        <div key={q.id}>
                          <dt>{q.prompt}</dt>
                          <dd>
                            {c.savedCopy}:{" "}
                            {state.comparison!.answers[q.id] ?? "—"}
                          </dd>
                          <dd>
                            {c.localCopy}: {state.answers[q.id] ?? "—"}
                          </dd>
                        </div>
                      ))}
                  </dl>
                  <button type="button" onClick={() => state.resolve(true)}>
                    {c.useSaved}
                  </button>
                  <button type="button" onClick={() => state.resolve(false)}>
                    {c.keepDraft}
                  </button>
                </>
              )}
            </div>
          )}
          {state.left === 0 && (
            <div className="notice">
              <strong>{c.expired}</strong>
              <p>{busy ? c.finishing : ""}</p>
              {error && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void finish()}
                >
                  {c.result}
                </button>
              )}
            </div>
          )}
          <div className="action-row">
            <button className="primary" disabled={disabled || composing}>
              {busy ? t("loading") : t("submit")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onCancel();
                } catch (error) {
                  if (alive.current) setError(error as Error);
                } finally {
                  if (alive.current) setBusy(false);
                }
              }}
            >
              {attempt.mode === "placement" ? examFeedbackCopy(locale).leave : t("cancel")}
            </button>
          </div>
        </ValidatedForm>
      </div>
    </div>
  );
}
