import { useEffect, useState } from "react";
import type {
  Lesson,
  Attempt,
  Grade,
  Enrollment,
  Locale,
} from "../../../packages/contracts/index.js";
import { api, useData } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Alert, Badge } from "./ui.js";
import { SpeechPractice } from "./speech.js";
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
    [error, setError] = useState(""),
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
      setError((e as Error).message);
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
        if (!cancelled) setError(e.message);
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
          <PageHeader
            title={text(state.data.title, locale)}
            description={courseId ? t("placementNotice") : undefined}
          >
            <button
              onClick={() => go(`courses/${courseId ?? state.data!.courseId}`)}
            >
              {t("backCourse")}
            </button>
          </PageHeader>
          {recovering ? (
            <p>{t("loading")}</p>
          ) : assessment ? (
            <div className="notice">{t("examNotice")}</div>
          ) : (
            <div className="lesson-layout">
              <section className="card reading-card">
                <Badge>
                  {state.data.audioLocale} · {t("version")} {state.data.version}
                </Badge>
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
                              showPinyin: enrollment.showPinyin,
                              goals: enrollment.goals,
                            },
                          )
                            .then(refresh)
                            .catch((e) => setError(e.message));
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
          {!recovering && !courseId && !attempt && !result && (
            <div className="action-row">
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
            <AttemptForm
              key={attempt.id}
              attempt={attempt}
              draftKey={`${user.id}:${attempt.id}`}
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
          )}
          {result && (
            <section className="card result-card" role="status">
              <span className="eyebrow">{t("score")}</span>
              <h2>{result.score}%</h2>
              <p>
                {result.correct} / {result.total}
              </p>
              {result.feedback.map((f) => (
                <p key={f.questionId}>
                  <Badge>{t(f.correct ? "correct" : "incorrect")}</Badge>{" "}
                  {f.explanation ?? f.questionId}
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
export function AttemptForm({
  attempt,
  draftKey,
  onSubmit,
  onCancel,
}: {
  attempt: Attempt;
  draftKey: string;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
  onCancel: () => Promise<void>;
}) {
  const { t } = useApp();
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
    [error, setError] = useState(""),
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
    <form
      className="card attempt-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (composing) return;
        setBusy(true);
        setError("");
        onSubmit(answers)
          .catch((e) => setError(e.message))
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
            <input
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
            onCancel().catch((e) => {
              setError(e.message);
              setBusy(false);
            });
          }}
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
function AudioSample({ lesson }: { lesson: Lesson }) {
  const { t } = useApp();
  const [available, setAvailable] = useState(false),
    [speaking, setSpeaking] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const check = () =>
      setAvailable(
        speechSynthesis
          .getVoices()
          .some((v) =>
            v.lang
              .toLowerCase()
              .startsWith(lesson.audioLocale.slice(0, 2).toLowerCase()),
          ),
      );
    check();
    speechSynthesis.addEventListener("voiceschanged", check);
    return () => {
      speechSynthesis.removeEventListener("voiceschanged", check);
      speechSynthesis.cancel();
    };
  }, [lesson.audioLocale]);
  return (
    <div className="audio-sample">
      <button
        onClick={() => {
          if (speaking) {
            speechSynthesis.cancel();
            setSpeaking(false);
            return;
          }
          if (!available) {
            setFailed(true);
            return;
          }
          const utterance = new SpeechSynthesisUtterance(lesson.text);
          utterance.lang = lesson.audioLocale;
          utterance.rate = 0.8;
          utterance.voice =
            speechSynthesis
              .getVoices()
              .find((v) =>
                v.lang
                  .toLowerCase()
                  .startsWith(lesson.audioLocale.slice(0, 2).toLowerCase()),
              ) ?? null;
          utterance.onend = () => setSpeaking(false);
          utterance.onerror = () => {
            setSpeaking(false);
            setFailed(true);
          };
          setSpeaking(true);
          speechSynthesis.speak(utterance);
        }}
      >
        {t(speaking ? "stopAudio" : "listen")}
      </button>
      <small>{available ? t("audioSource") : t("audioUnavailable")}</small>
      {failed && <Alert>{t("audioUnavailable")}</Alert>}
    </div>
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
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <aside id="lesson-help" className="card tutor-card">
      <Badge>STUDY HELP</Badge>
      <h2>{t("help")}</h2>
      <form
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
            .catch((e) => setError(e.message))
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
      </form>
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
