import { useEffect, useRef, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert, ValidatedForm } from "./ui.js";
import { assistantCopy, questionLocale } from "./assistant-copy.js";

type Answer = {
  answer: string;
  source: string;
  lessonId: string;
  lessonVersion: number;
};
type Entry = {
  id: string;
  lessonId: string;
  question: string;
  response: Answer;
};
export function LessonAssistant({
  lessonId,
  explanation,
}: {
  lessonId: string;
  explanation: Locale;
}) {
  const { locale } = useApp(),
    copy = assistantCopy(locale);
  const [open, setOpen] = useState(false),
    [question, setQuestion] = useState(""),
    [language, setLanguage] = useState<Locale | "auto">("auto"),
    [entries, setEntries] = useState<Entry[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [viewport, setViewport] = useState<{
      height: number;
      bottom: number;
    } | null>(null);
  const bubble = useRef<HTMLButtonElement>(null),
    field = useRef<HTMLTextAreaElement>(null),
    panel = useRef<HTMLDivElement>(null),
    request = useRef<AbortController | null>(null),
    active = useRef(true),
    revision = useRef(0),
    pending = useRef<{
      question: string;
      locale: Locale;
      requestId: string;
    } | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      request.current?.abort();
    };
  }, []);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () =>
      setViewport({
        height: view.height,
        bottom: Math.max(0, window.innerHeight - view.height - view.offsetTop),
      });
    update();
    view.addEventListener("resize", update);
    view.addEventListener("scroll", update);
    return () => {
      view.removeEventListener("resize", update);
      view.removeEventListener("scroll", update);
    };
  }, []);
  useEffect(() => {
    const log = panel.current?.querySelector(".assistant-messages");
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries, busy, open]);
  useEffect(() => {
    if (!open) return;
    field.current?.focus();
    const controller = new AbortController(),
      before = revision.current;
    api<Entry[]>("/tutor/history", "GET", undefined, controller.signal)
      .then((history) => {
        if (
          !controller.signal.aborted &&
          active.current &&
          revision.current === before
        )
          setEntries(history.filter((e) => e.lessonId === lessonId).reverse());
      })
      .catch((e) => {
        if (!controller.signal.aborted && active.current) {
          if (e instanceof ApiError && e.code === "EXAM_NO_HINTS")
            setEntries([]);
          setError(e);
        }
      });
    return () => controller.abort();
  }, [open, lessonId]);
  const close = () => {
    setOpen(false);
    bubble.current?.focus();
  };
  async function ask(retry = false) {
    if (busy || !question.trim()) return;
    const desiredLocale =
      language === "auto" ? questionLocale(question, explanation) : language;
    if (
      !retry ||
      !pending.current ||
      pending.current.question !== question.trim() ||
      pending.current.locale !== desiredLocale
    )
      pending.current = {
        question: question.trim(),
        locale: desiredLocale,
        requestId: crypto.randomUUID(),
      };
    const submitted = pending.current;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    const timeout = window.setTimeout(() => controller.abort(), 35000);
    try {
      const answer = await api<Answer>(
        "/tutor/help",
        "POST",
        { lessonId, ...submitted },
        controller.signal,
      );
      if (!active.current || controller.signal.aborted) return;
      revision.current++;
      setEntries((old) => [
        ...old.filter((e) => e.id !== submitted.requestId),
        {
          id: submitted.requestId,
          lessonId,
          question: submitted.question,
          response: answer,
        },
      ]);
      pending.current = null;
      setQuestion("");
    } catch (e) {
      if (active.current && !controller.signal.aborted) {
        if (e instanceof ApiError && e.code === "EXAM_NO_HINTS") setEntries([]);
        setError(e as Error);
      } else if (active.current && request.current === controller)
        setError(new ApiError(503, "HELP_DEADLINE", ""));
    } finally {
      window.clearTimeout(timeout);
      if (active.current && request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <>
      <button
        ref={bubble}
        type="button"
        className="assistant-bubble"
        aria-label={copy.title}
        aria-expanded={open}
        aria-controls="lesson-assistant"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
          <path
            d="M4 4h16v12H9l-5 4V4Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="10" r="1" fill="currentColor" />
          <circle cx="12" cy="10" r="1" fill="currentColor" />
          <circle cx="16" cy="10" r="1" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div
          ref={panel}
          id="lesson-assistant"
          className={`assistant-panel${viewport && viewport.bottom > 0 ? " assistant-keyboard" : ""}`}
          role="dialog"
          aria-label={copy.title}
          style={
            viewport && viewport.bottom > 0
              ? {
                  bottom: viewport.bottom + 12,
                  maxHeight: viewport.height - 24,
                }
              : undefined
          }
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            }
          }}
        >
          <header>
            <h2>{copy.title}</h2>
            <button type="button" aria-label={copy.close} onClick={close}>
              ×
            </button>
          </header>
          <div
            className="assistant-messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
          >
            {!entries.length && <p className="muted">{copy.empty}</p>}
            {entries.map((entry) => (
              <article key={entry.id}>
                <p className="assistant-question">{entry.question}</p>
                <small>
                  {entry.response.source === "curriculum"
                    ? copy.curriculum
                    : copy.ai}
                </small>
                <p className="assistant-answer">{entry.response.answer}</p>
              </article>
            ))}
            {busy && <p role="status">{copy.waiting}</p>}
          </div>
          <Alert>{error}</Alert>
          <ValidatedForm
            onSubmit={(e) => {
              e.preventDefault();
              void ask();
            }}
          >
            <label>
              {copy.language}
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Locale | "auto")}
                disabled={busy}
              >
                <option value="auto">{copy.auto}</option>
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
                <option value="zh">中文</option>
              </select>
            </label>
            <label>
              {copy.question}
              <textarea
                ref={field}
                required
                maxLength={2000}
                rows={3}
                value={question}
                disabled={busy}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </label>
            <div className="action-row">
              <button className="primary" disabled={busy}>
                {copy.send}
              </button>
              {error && pending.current && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void ask(true)}
                >
                  {copy.retry}
                </button>
              )}
              {busy && (
                <button
                  type="button"
                  onClick={() => {
                    const current = request.current;
                    request.current = null;
                    current?.abort();
                    setBusy(false);
                  }}
                >
                  {copy.cancel}
                </button>
              )}
            </div>
          </ValidatedForm>
        </div>
      )}
    </>
  );
}
