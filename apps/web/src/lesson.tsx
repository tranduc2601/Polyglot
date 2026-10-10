import { useEffect, useState } from "react";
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
import { LessonNavigation } from "./lesson-navigation.js";
import {
  AssessmentWorkspace,
  type AttemptFormProps,
} from "./assessment-workspace.js";
import { assessmentCopy } from "./assessment-copy.js";
export function LessonPage({
  lessonId,
  courseId,
}: {
  lessonId?: string;
  courseId?: string;
}) {
  const { t, locale, go, refresh, revision, user } = useApp();
  const state = useData<Lesson>(
    lessonId ? `/lessons/${lessonId}` : `/courses/${courseId}`,
  );
  const enrolled = useData<Enrollment[]>("/enrollments", revision);
  const [attempt, setAttempt] = useState<Attempt | null>(null),
    [result, setResult] = useState<Grade | null>(null),
    [error, setError] = useState<DisplayError>(""),
    [busy, setBusy] = useState(false),
    [recovering, setRecovering] = useState(true),
    [secondary, setSecondary] = useState("");
  const enrollment = enrolled.data?.find(
    (e) => e.courseId === (courseId ?? state.data?.courseId),
  );
  const explain = enrollment?.explanationLocale ?? locale;
  const assessment = !!courseId || attempt?.mode === "exam";
  async function start(mode: "practice" | "exam") {
    setBusy(true);
    setError("");
    try {
      setResult(null);
      const issued = await api<Attempt>("/attempts", "POST", {
        lessonId,
        mode,
      });
      setAttempt(issued);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    setRecovering(true);
    const request = courseId
      ? api<Attempt>("/placement", "POST", { courseId })
      : api<Attempt | null>(
          `/attempts/active?lessonId=${encodeURIComponent(lessonId!)}`,
        );
    request
      .then((value) => {
        if (!cancelled) setAttempt(value);
      })
      .catch((e) => {
        if (!cancelled) setError(e);
      })
      .finally(() => {
        if (!cancelled) {
          setBusy(false);
          setRecovering(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, lessonId]);
  return (
    <>
      <LoadState {...state} />
      <Alert>{error}</Alert>
      {state.data && (
        <>
          <PageHeader title={text(state.data.title, locale)}>
            <button
              onClick={() => go(`courses/${courseId ?? state.data!.courseId}`)}
            >
              {t("backCourse")}
            </button>
          </PageHeader>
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
                <div className="target-text" lang={state.data.audioLocale}>
                  {state.data.text}
                </div>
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
              <Tutor lessonId={state.data.id} explanation={explain} />
            </div>
          )}
          {!recovering && !assessment && state.data.unit && (
            <LearningUnitView
              lesson={state.data}
              explanation={explain}
              secondary={secondary}
              showPinyin={!!enrollment?.showPinyin}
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
                      <p className="target-text" lang={passage.audioLocale}>
                        {passage.text}
                      </p>
                    </article>
                  ))}
                </section>
              ) : null}
              <AttemptForm
                key={attempt.id}
                attempt={attempt}
                targetLanguage={enrollment?.language}
                draftKey={`${user.id}:${attempt.id}`}
                onFinish={async () => {
                  const grade = await api<Grade>(
                    `/attempts/${attempt.id}/finish`,
                    "POST",
                    {},
                  );
                  setResult(grade);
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
            >
              <span className="eyebrow">{t("score")}</span>
              {result.outcome === "deadline" && (
                <p>{assessmentCopy(locale).deadlineResult}</p>
              )}
              <h2>{result.score}%</h2>
              <p>
                {result.correct} / {result.total}
              </p>
              {result.feedback.map((f) => (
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
            </section>
          )}
        </>
      )}
    </>
  );
}
export function AttemptForm(props: AttemptFormProps) {
  return props.attempt.mode === "placement" ? (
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
}: AttemptFormProps) {
  const { t, locale } = useApp();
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
  return (
    <ValidatedForm
      id="lesson-questions"
      data-lesson-section
      tabIndex={-1}
      className="card attempt-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (composing) return;
        setBusy(true);
        setError("");
        onSubmit(answers)
          .catch((e) => setError(e))
          .finally(() => setBusy(false));
      }}
    >
      <div className="attempt-heading">
        <h2>{t("lessonPractice")}</h2>
        <Badge>
          {left === null
            ? "—"
            : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
        </Badge>
      </div>
      {attempt.questions.map((q, i) => (
        <fieldset key={q.id}>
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
        <button className="primary" disabled={busy || composing || left === 0}>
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
function Tutor({
  lessonId,
  explanation,
}: {
  lessonId: string;
  explanation: string;
}) {
  const { t } = useApp();
  const [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState<{ answer: string; source: string } | null>(
      null,
    ),
    [error, setError] = useState<DisplayError>(""),
    [busy, setBusy] = useState(false);
  return (
    <aside id="lesson-help" className="card tutor-card">
      <Badge>STUDY HELP</Badge>
      <h2>{t("help")}</h2>
      <ValidatedForm
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const locale: Locale = /[\u4e00-\u9fff]/u.test(question)
            ? "zh"
            : /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/iu.test(
                  question,
                )
              ? "vi"
              : (explanation as Locale);
          api<{ answer: string; source: string }>("/tutor/help", "POST", {
            lessonId,
            question,
            locale,
          })
            .then(setAnswer)
            .catch((e) => setError(e))
            .finally(() => setBusy(false));
        }}
      >
        <label>
          {t("help")}
          <textarea
            required
            maxLength={2000}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </label>
        <button disabled={busy}>{busy ? t("loading") : t("ask")}</button>
      </ValidatedForm>
      <Alert>{error}</Alert>
      {answer && (
        <div className="tutor-response">
          <small>
            {t(answer.source === "remote_ai" ? "tutorAI" : "tutorStored")}
          </small>
          <p>{answer.answer}</p>
        </div>
      )}
      <SpeechPractice lessonId={lessonId} />
    </aside>
  );
}
