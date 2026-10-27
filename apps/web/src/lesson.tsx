import { useEffect, useRef, useState } from "react";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { ExamFullscreenNotice, useExamFullscreen } from "./exam-fullscreen-notice.js";
import { useExamObservation } from "./use-exam-observation.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";
import { ExamReviewPanel } from "./exam-review.js";
import { installExamSession, flushExamEvents } from "./exam-session.js";
import { OwnedAssessmentResultReview } from "./assessment-result.js";
import { examFeedbackCopy } from "./exam-feedback-copy.js";
import { readingParagraphs } from "./assessment-passage.js";
import type {
  Lesson,
  Attempt,
  Grade,
  Enrollment,
  Locale,
} from "../../../packages/contracts/index.js";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Alert, Badge, ValidatedForm } from "./ui.js";
import { SpeechPractice } from "./speech.js";
import { AudioSample } from "./audio-sample.js";
import { ChineseInput } from "./chinese-input.js";
import { LearningUnitView } from "./learning-unit.js";
import { unitCopy } from "./unit-copy.js";
import { LessonNavigation, focusLessonSection } from "./lesson-navigation.js";
import {
  AssessmentWorkspace,
  type AttemptFormProps,
} from "./assessment-workspace.js";
import { assessmentCopy } from "./assessment-copy.js";
import type {
  PlacementPreparation,
  PlacementPreview,
} from "../../../packages/contracts/placement.js";
export function LessonPage({
  lessonId,
  courseId,
}: {
  lessonId?: string;
  courseId?: string;
}) {
  const { t, locale, go, refresh, revision, user, setExamMode } = useApp();
  const state = useData<Lesson>(
    lessonId ? `/lessons/${lessonId}` : `/courses/${courseId}`,
  );
  const enrolled = useData<Enrollment[]>("/enrollments", revision);
  const [attempt, setAttempt] = useState<Attempt | null>(null),
    [result, setResult] = useState<Grade | null>(null),
    [unaccepted, setUnaccepted] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [busy, setBusy] = useState(false),
    [savingPhonetics, setSavingPhonetics] = useState(false),
    [phoneticChoice, setPhoneticChoice] = useState<{
      enrollmentId: string;
      value: boolean;
    } | null>(null),
    [recovering, setRecovering] = useState(true),
    [secondary, setSecondary] = useState("");
  const [preparation, setPreparation] = useState<PlacementPreview | null>(null);
  const placementRequest = useRef<AbortController | null>(null);
  const placementRetake = useRef<string | undefined>(undefined);
  const enrollment = enrolled.data?.find(
    (e) => e.courseId === (courseId ?? state.data?.courseId),
  );
  const explain = enrollment?.explanationLocale ?? locale;
  const showPhonetics =
    phoneticChoice && phoneticChoice.enrollmentId === enrollment?.id
      ? phoneticChoice!.value
      : (enrollment?.showPhonetics ?? enrollment?.showPinyin ?? false);
  const assessment = !!courseId || attempt?.mode === "exam";
  const examActive = !!attempt && attempt.mode === "placement" && !result;
  const leaveHandler = useRef<() => Promise<boolean>>(async () => false);
  leaveHandler.current = async () => {
    if (!attempt || !window.confirm(examFeedbackCopy(locale).confirm)) return false;
    await flushExamEvents(attempt.id);
    const grade = await api<Grade>(`/attempts/${attempt.id}/abandon`, "POST", {});
    setResult(grade);
    refresh();
    return true;
  };
  useEffect(() => {
    if (!examActive || !attempt) return;
    setExamMode?.(true);
    const release = installExamSession({id:attempt.id,leave:()=>leaveHandler.current()});
    const warn = (event: BeforeUnloadEvent) => {event.preventDefault();event.returnValue = "";};
    window.addEventListener("beforeunload", warn);
    return () => {release();setExamMode?.(false);window.removeEventListener("beforeunload", warn);};
  }, [examActive, attempt?.id, setExamMode]);
  const resultNode = useRef<HTMLElement>(null),
    errorNode = useRef<HTMLDivElement>(null);
  useEffect(() => {
    focusLessonSection(
      error ? errorNode.current : result ? resultNode.current : null,
    );
  }, [error, result]);
  async function start(mode: "practice" | "exam") {
    if (placementRequest.current) return;
    const controller = new AbortController();
    placementRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      if (mode === "exam") await requestExamFullscreen();
      if (controller.signal.aborted) return;
      setResult(null);
      const issued = await api<Attempt>(
        "/attempts",
        "POST",
        {
          lessonId,
          mode,
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setAttempt(issued);
    } catch (e) {
      if (!controller.signal.aborted) setError(e as Error);
    } finally {
      if (!controller.signal.aborted) {
        placementRequest.current = null;
        setBusy(false);
      }
    }
  }
  async function loadPlacement(signal: AbortSignal, retakeOf?: string) {
    if (!courseId) return;
    const loaded = await api<PlacementPreparation>(
      `/courses/${encodeURIComponent(courseId)}/placement/preparation${retakeOf ? `?retakeOf=${encodeURIComponent(retakeOf)}` : ""}`,
      "GET",
      undefined,
      signal,
    );
    if (signal.aborted) return;
    placementRetake.current = retakeOf;
    setPreparation(loaded.preview);
    setAttempt(loaded.attempt);
    setResult(loaded.attempt?.result ?? null);
    setUnaccepted(false);
  }
  async function preparePlacement(retakeOf?: string) {
    if (placementRequest.current || !courseId) return;
    const controller = new AbortController();
    placementRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      await loadPlacement(controller.signal, retakeOf);
    } catch (e) {
      if (!controller.signal.aborted) setError(e as Error);
    } finally {
      if (!controller.signal.aborted) {
        placementRequest.current = null;
        setBusy(false);
      }
    }
  }
  async function startPlacement() {
    if (!preparation || placementRequest.current) return;
    const controller = new AbortController();
    placementRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      await requestExamFullscreen();
      if (controller.signal.aborted) return;
      const issued = await api<Attempt>(
        "/placement",
        "POST",
        {
          courseId,
          previewId: preparation.id,
          ...(preparation.retakeOf ? { retakeOf: preparation.retakeOf } : {}),
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setAttempt(issued);
      setResult(issued.result ?? null);
      setPreparation(null);
      setUnaccepted(false);
      refresh();
    } catch (e) {
      if (!controller.signal.aborted) setError(e as Error);
    } finally {
      if (!controller.signal.aborted) {
        placementRequest.current = null;
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setRecovering(true);
    const request = courseId
      ? loadPlacement(controller.signal).then(() => undefined)
      : api<Attempt | null>(
          `/attempts/active?lessonId=${encodeURIComponent(lessonId!)}`,
          "GET",
          undefined,
          controller.signal,
        );
    request
      .then((value) => {
        if (!controller.signal.aborted && !courseId) {
          setAttempt(value ?? null);
          setResult(value?.result ?? null);
          setUnaccepted(false);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setBusy(false);
          setRecovering(false);
        }
      });
    return () => {
      controller.abort();
      placementRequest.current?.abort();
    };
  }, [courseId, lessonId]);
  return (
    <>
      <LoadState {...state} />
      {error && (
        <div ref={errorNode} tabIndex={-1}>
          <Alert>{error}</Alert>
        </div>
      )}
      {state.data && (
        <>
          <PageHeader title={text(state.data.title, locale)}>
            <button
              onClick={() => go(`courses/${courseId ?? state.data!.courseId}`)}
            >
              {t("backCourse")}
            </button>
          </PageHeader>
          {!recovering && courseId && preparation && (
            <section
              className="card placement-preparation"
              aria-label={assessmentCopy(locale).preparation}
            >
              <h2>{assessmentCopy(locale).preparation}</h2>
              <p>
                {assessmentCopy(locale).questions}: {preparation.questionCount}
              </p>
              <p>
                {assessmentCopy(locale).duration}:{" "}
                {Math.ceil(preparation.durationSeconds / 60)}{" "}
                {assessmentCopy(locale).minutes}
              </p>
              <p className="exam-policy">{examFeedbackCopy(locale).policy}</p>
              <button type="button" disabled={busy} onClick={() => go('mock-exams')}>
                {locale === 'vi' ? 'Làm đề thi thử' : locale === 'zh' ? '开始模拟练习' : 'Practice Test'}
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void startPlacement()}
              >
                {assessmentCopy(locale).start}
              </button>
            </section>
          )}
          {!recovering && courseId && error && (
            <button
              disabled={busy}
              onClick={() => void preparePlacement(placementRetake.current)}
            >
              {t("retry")}
            </button>
          )}
          {!recovering && !assessment && (
            <LessonNavigation lesson={state.data} />
          )}
          {recovering ? (
            <p>{t("loading")}</p>
          ) : assessment ? null : (
            <div className="lesson-layout">
              <section
                id="lesson-reading"
                data-lesson-section
                tabIndex={-1}
                className="card reading-card"
              >
                <AudioSample lesson={state.data} />
                <div className="explanation-panel">
                  <label>
                    {t("explanation")}
                    <select
                      value={explain}
                      onChange={(e) => {
                        if (enrollment)
                          void api(
                            `/enrollments/${enrollment.id}/preferences`,
                            "PATCH",
                            {
                              explanationLocale: e.target.value,
                            },
                          )
                            .then(refresh)
                            .catch((e) => setError(e));
                      }}
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="zh">中文</option>
                    </select>
                  </label>
                  <p>{text(state.data.explanation, explain)}</p>
                  <label>
                    {t("parallel")}
                    <select
                      value={secondary}
                      onChange={(e) => setSecondary(e.target.value)}
                    >
                      <option value="">—</option>
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="zh">中文</option>
                    </select>
                  </label>
                  {secondary && (
                    <p className="parallel">
                      {text(state.data.explanation, secondary)}
                    </p>
                  )}
                </div>
                <div className="vocabulary">
                  {state.data.vocabulary.map((v) => (
                    <div key={v.term}>
                      <strong>{v.term}</strong>
                      {enrollment?.showPinyin && v.pinyin && (
                        <small>{v.pinyin}</small>
                      )}
                      <span>{text(v.meaning, explain)}</span>
                    </div>
                  ))}
                </div>
              </section>
              <SpeechPractice lessonId={state.data.id} />
            </div>
          )}
          {!recovering && !assessment && state.data.unit && (
            <label className="check-label">
              <input
                type="checkbox"
                disabled={!enrollment || enrolled.loading || savingPhonetics}
                checked={showPhonetics}
                onChange={async (event) => {
                  if (!enrollment || savingPhonetics) return;
                  const showPhonetics = event.target.checked;
                  const previous = phoneticChoice;
                  setPhoneticChoice({
                    enrollmentId: enrollment.id,
                    value: showPhonetics,
                  });
                  setSavingPhonetics(true);
                  try {
                    await api(
                      `/enrollments/${enrollment.id}/preferences`,
                      "PATCH",
                      { showPhonetics },
                    );
                    refresh();
                  } catch (error) {
                    setPhoneticChoice(previous);
                    setError(error as Error);
                  } finally {
                    setSavingPhonetics(false);
                  }
                }}
              />
              {t("pinyin")}
            </label>
          )}
          {!recovering && !assessment && state.data.unit && (
            <LearningUnitView
              lesson={state.data}
              explanation={explain}
              secondary={secondary}
              showPinyin={showPhonetics}
              showPhonetics={showPhonetics}
              language={
                enrollment?.language ?? state.data.audioLocale.split("-")[0]!
              }
            />
          )}
          {!recovering && !courseId && !attempt && !result && (
            <div
              id="lesson-questions"
              data-lesson-section
              tabIndex={-1}
              className="action-row"
              aria-busy={busy}
            >
              <button
                className="primary"
                disabled={busy}
                onClick={() => void start("practice")}
              >
                {t("lessonPractice")}
              </button>
              <button disabled={busy} onClick={() => void start("exam")}>
                {t("exam")}
              </button>
              {busy && <span role="status">{t("loading")}</span>}
            </div>
          )}
          {attempt && !result && (
            <>
              {attempt.mode !== "placement" && attempt.passages?.length ? (
                <section
                  className="card assessment-reading"
                  aria-label={unitCopy(locale).assessmentReading}
                >
                  <h2>{unitCopy(locale).assessmentReading}</h2>
                  {attempt.passages.map((passage, i) => (
                    <article
                      id={`passage-${attempt.id}-${passage.id}`}
                      key={passage.id}
                    >
                      <h3>
                        {unitCopy(locale).passage} {i + 1}
                      </h3>
                      {readingParagraphs(passage.text ?? "").map((line,index)=><p className="target-text" lang={passage.audioLocale} key={index}>{line}</p>)}
                    </article>
                  ))}
                </section>
              ) : null}
              <AttemptForm
                key={attempt.id}
                attempt={attempt}
                targetLanguage={enrollment?.language}
                draftKey={`${user.id}:${attempt.id}`}
                onResult={(grade) => {setResult(grade);refresh();}}
                onFinish={async (unacceptedChanges) => {
                  const grade = await api<Grade>(
                    `/attempts/${attempt.id}/finish`,
                    "POST",
                    {},
                  );
                  setResult(grade);
                  setUnaccepted(!!unacceptedChanges);
                  refresh();
                }}
                onSubmit={async (answers) => {
                  const grade = await api<Grade>(
                    `/attempts/${attempt.id}/submit`,
                    "POST",
                    { answers },
                  );
                  setResult(grade);
                  localStorage.removeItem(
                    `polyglot.draft.${user.id}:${attempt.id}`,
                  );
                  refresh();
                }}
                onCancel={async () => {
                  if (attempt.mode === "placement") {await leaveHandler.current();return;}
                  await api(`/attempts/${attempt.id}/cancel`, "POST", {});
                  setAttempt(null);
                  go(`courses/${courseId ?? state.data!.courseId}`);
                }}
              />
            </>
          )}
          {result && (
            <section
              id="lesson-questions"
              data-lesson-section
              tabIndex={-1}
              className="card result-card"
              role="status"
              ref={resultNode}
            >
              <span className="eyebrow">{t("score")}</span>
              {result.outcome === "deadline" && (
                <p>{assessmentCopy(locale).deadlineResult}</p>
              )}
              {result.outcome === "tab-switch-limit" && <p role="alert">{examFeedbackCopy(locale).stopped}</p>}
              {result.outcome === "abandoned" && <p>{examFeedbackCopy(locale).abandoned}</p>}
              {result.integrity && <p>{examFeedbackCopy(locale).switches}: <strong>{result.integrity.tabSwitchCount} / 3</strong></p>}
              <h2>{result.score}%</h2>
              {attempt?.mode !== "practice" && (
                <ExamReviewPanel resourceId={result.attemptId} />
              )}
              {attempt?.mode !== "practice" && (
                <ExamObservationSummary
                  key={`${user.id}:${result.attemptId}`}
                  resourceId={result.attemptId}
                />
              )}
              {attempt?.mode === "placement" &&
                (unaccepted ||
                  (() => {
                    try {
                      return !!localStorage.getItem(
                        `polyglot.placement.${user.id}:${attempt.id}`,
                      );
                    } catch {
                      return false;
                    }
                  })()) && (
                  <p role="alert">{assessmentCopy(locale).retained}</p>
                )}
              <p>
                {result.correct} / {result.total}
              </p>
              {attempt?.mode === "placement" && <OwnedAssessmentResultReview result={result} locale={locale} />}
              {attempt?.mode !== "placement" && !result.review?.length && result.feedback.map((f) => (
                <p key={f.questionId}>
                  <Badge>{t(f.correct ? "correct" : "incorrect")}</Badge>{" "}
                  {f.explanation ??
                    attempt?.questions.find((q) => q.id === f.questionId)
                      ?.prompt}
                </p>
              ))}
              <button
                className="primary"
                onClick={() =>
                  go(`courses/${courseId ?? state.data!.courseId}`)
                }
              >
                {t("backCourse")}
              </button>
              {courseId && attempt && (
                <button
                  disabled={busy}
                  onClick={() => void preparePlacement(attempt.id)}
                >
                  {assessmentCopy(locale).retake}
                </button>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
export function AttemptForm(props: AttemptFormProps) {
  return props.attempt.mode === "placement" ||
    props.attempt.scope === "course-checkpoint" ? (
    <AssessmentWorkspace key={props.draftKey} {...props} />
  ) : (
    <LessonAttemptForm {...props} />
  );
}
function LessonAttemptForm({
  attempt,
  targetLanguage,
  draftKey,
  onSubmit,
  onCancel,
  observationPrefix,
}: AttemptFormProps) {
  const { t, locale } = useApp();
  const observation = useExamObservation({
    resourceId: attempt.id,
    questionIds: attempt.questions.map((q) => q.id),
    enabled: attempt.mode === "exam",
    prefix: observationPrefix,
  });
  const fullscreen = useExamFullscreen();
  const formNode = useRef<HTMLFormElement>(null);
  useEffect(() => {
    focusLessonSection(formNode.current);
  }, [attempt.id]);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
      try {
        return JSON.parse(
          localStorage.getItem(`polyglot.draft.${draftKey}`) ?? "{}",
        );
      } catch {
        return {};
      }
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [left, setLeft] = useState<number | null>(null),
    [composing, setComposing] = useState(false);
  useEffect(() => {
    localStorage.setItem(`polyglot.draft.${draftKey}`, JSON.stringify(answers));
  }, [answers, draftKey]);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    api<{ serverTime: string }>("/time")
      .then(({ serverTime }) => {
        if (cancelled) return;
        const start = performance.now(),
          server = Date.parse(serverTime);
        const update = () =>
          setLeft(
            Math.max(
              0,
              Math.ceil(
                (Date.parse(attempt.expiresAt) -
                  server -
                  (performance.now() - start)) /
                  1000,
              ),
            ),
          );
        update();
        timer = setInterval(update, 1000);
      })
      .catch(() => setError(t("retry")));
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [attempt.id, attempt.expiresAt]);
  const disabled = busy || left === 0 ||
    (attempt.mode === "exam" && !fullscreen);
  return (
    <ValidatedForm
      ref={formNode}
      id="lesson-questions"
      data-lesson-section
      tabIndex={-1}
      className="card attempt-card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (disabled || composing) return;
        setBusy(true);
        setError("");
        await observation.finish();
        onSubmit(answers)
          .catch((e) => {
            observation.resume();
            setError(e);
          })
          .finally(() => setBusy(false));
      }}
    >
      <ExamFullscreenNotice
        required={attempt.mode === "exam"}
        locale={locale}
      />
      <div className="attempt-heading">
        <h2>{t(attempt.mode === "exam" ? "exam" : "lessonPractice")}</h2>
        <Badge>
          {left === null
            ? "—"
            : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
        </Badge>
      </div>
      {attempt.questions.map((q, i) => (
        <fieldset
          key={q.id}
          disabled={disabled}
          onFocusCapture={() => observation.setQuestion(q.id)}
        >
          <legend>
            <span>{String(i + 1).padStart(2, "0")}</span>
            {q.prompt}
          </legend>
          {q.passageId &&
            attempt.passages?.some((passage) => passage.id === q.passageId) && (
              <a href={`#passage-${attempt.id}-${q.passageId}`}>
                {unitCopy(locale).passage}{" "}
                {attempt.passages.findIndex(
                  (passage) => passage.id === q.passageId,
                ) + 1}
              </a>
            )}
          {q.type === "choice" ? (
            <div className="answer-options">
              {q.options?.map((option) => (
                <button
                  type="button"
                  aria-pressed={answers[q.id] === option}
                  className={
                    answers[q.id] === option ? "answer selected" : "answer"
                  }
                  key={option}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: option }))}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <ChineseInput
              enabled={(targetLanguage ?? attempt.language) === "zh"}
              showHelp={attempt.mode === "practice"}
              locale={locale}
              aria-label={q.prompt}
              autoComplete="off"
              value={answers[q.id] ?? ""}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={(e) => {
                const value = e.currentTarget.value;
                setComposing(false);
                setAnswers((a) => ({ ...a, [q.id]: value }));
              }}
              onChange={(e) =>
                setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
              }
            />
          )}
        </fieldset>
      ))}
      <Alert>{error}</Alert>
      <div className="action-row">
        <button className="primary" disabled={disabled || composing}>
          {busy ? t("loading") : t("submit")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            onCancel()
              .catch((e) => setError(e))
              .finally(() => setBusy(false));
          }}
        >
          {t("cancel")}
        </button>
      </div>
    </ValidatedForm>
  );
}
