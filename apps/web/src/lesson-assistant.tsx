import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "../../../packages/contracts/index.js";
import type {
  AssistantScope,
  AssistantChat,
  AssistantReply,
} from "../../../packages/contracts/assistant.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { Alert, ValidatedForm } from "./ui.js";
import { assistantCopy, questionLocale } from "./assistant-copy.js";
import { AppIcon } from "./app-icons.js";

type Entry = {
  id: string;
  question: string;
  response: Pick<AssistantReply, "answer" | "source" | "liveAI" | "citations">;
};
type History = {
  threadId: string | null;
  messages: { messageId: string; question: string; response: AssistantReply }[];
};
export function StudyAssistant({
  scope,
  explanation,
  locale,
  lessonMode = false,
  publicMode = false,
  locked: routeLocked = false,
  contextError,
  initialOpen = false,
  onEnsureStyles,
}: {
  scope: AssistantScope | null;
  explanation: Locale;
  locale: Locale;
  lessonMode?: boolean;
  publicMode?: boolean;
  locked?: boolean;
  contextError?: DisplayError;
  initialOpen?: boolean;
  onEnsureStyles?: () => void;
}) {
  const chatLangId = useId();
  const chatQuestionId = useId();
  const copy = assistantCopy(locale),
    title = lessonMode ? copy.title : copy.globalTitle;
  const [open, setOpen] = useState(initialOpen),
    [question, setQuestion] = useState(""),
    [language, setLanguage] = useState<Locale | "auto">("auto"),
    [entries, setEntries] = useState<Entry[]>([]),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [policyLocked, setPolicyLocked] = useState(false),
    [checkingPolicy, setCheckingPolicy] = useState(false),
    [historyRevision, setHistoryRevision] = useState(0),
    [viewport, setViewport] = useState<{
      height: number;
      bottom: number;
    } | null>(null);
  const locked = routeLocked || policyLocked || checkingPolicy;
  const scopeKey = JSON.stringify(scope);
  const bubble = useRef<HTMLButtonElement>(null),
    field = useRef<HTMLTextAreaElement>(null),
    panel = useRef<HTMLDivElement>(null),
    messagesEndRef = useRef<HTMLDivElement>(null),
    request = useRef<AbortController | null>(null),
    active = useRef(true),
    focusOnOpen = useRef(initialOpen),
    revision = useRef(0),
    threadId = useRef<string | null>(null),
    pending = useRef<AssistantChat | null>(null);
  const show = (ev?: Event) => {
    revision.current++;
    focusOnOpen.current = true;
    const prefill = (ev as CustomEvent<{ prompt?: string }> | undefined)?.detail?.prompt;
    if (typeof prefill === "string" && prefill.trim()) {
      setQuestion(prefill.trim().slice(0, 600));
    }
    setEntries([]);
    setLoading(!publicMode);
    setOpen(true);
  };
  useEffect(() => {
    if (open || !publicMode) {
      onEnsureStyles?.();
    }
  }, [open, publicMode, onEnsureStyles]);
  useEffect(() => {
    active.current = true;
    const reset = () => {
      revision.current++;
      request.current?.abort();
      request.current = null;
      pending.current = null;
      threadId.current = null;
      setEntries([]);
      setError("");
      setBusy(false);
      setHistoryRevision((value) => value + 1);
    };
    window.addEventListener("polyglot.open-assistant", show);
    window.addEventListener("polyglot.clear-assistant", reset);
    return () => {
      active.current = false;
      window.removeEventListener("polyglot.open-assistant", show);
      window.removeEventListener("polyglot.clear-assistant", reset);
      request.current?.abort();
    };
  }, []);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () =>
      setViewport({
        height: view.height,
        bottom: Math.max(0, innerHeight - view.height - view.offsetTop),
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
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries, busy, open]);
  useEffect(() => {
    if (!open || publicMode || !scope || routeLocked) return;
    const controller = new AbortController(),
      before = revision.current;
    setLoading(true);
    setError("");
    field.current?.focus();
    api<History>("/tutor/threads/resolve", "POST", { scope }, controller.signal)
      .then((history) => {
        if (
          !controller.signal.aborted &&
          active.current &&
          revision.current === before
        ) {
          threadId.current = history.threadId;
          setEntries(
            history.messages.map((m) => ({
              id: m.messageId,
              question: m.question,
              response: m.response,
            })),
          );
          setPolicyLocked(false);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && active.current) {
          setEntries([]);
          if (error instanceof ApiError && error.code === "EXAM_NO_HINTS")
            setPolicyLocked(true);
          setError(error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && active.current) setLoading(false);
      });
    return () => controller.abort();
  }, [open, scopeKey, publicMode, routeLocked, historyRevision]);
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    if (publicMode || locked) {
      focusOnOpen.current = false;
      panel.current?.querySelector<HTMLButtonElement>("header button")?.focus();
    } else if (!loading && scope) {
      focusOnOpen.current = false;
      field.current?.focus();
    }
  }, [open, loading, locked, publicMode, scopeKey]);
  useEffect(() => {
    if (!open || publicMode) return;
    let controller: AbortController | null = null;
    const stopRequest = () => {
      const pendingRequest = request.current;
      request.current = null;
      pendingRequest?.abort();
      setBusy(false);
    };
    const check = async (event: Event) => {
      revision.current++;
      setCheckingPolicy(true);
      if (event.type === "polyglot.assessment-change") stopRequest();
      controller?.abort();
      controller = new AbortController();
      const current = controller;
      try {
        const states = await Promise.all(
          ["/learning-policy", "/matchmaking/policy"].map((path) =>
            api<{ examActive: boolean }>(
              path,
              "GET",
              undefined,
              AbortSignal.any([current.signal, AbortSignal.timeout(3000)]),
            ),
          ),
        );
        if (active.current && !current.signal.aborted) {
          const blocked = states.some((s) => s.examActive);
          setPolicyLocked(blocked);
          if (blocked) {
            stopRequest();
            setEntries([]);
          } else setHistoryRevision((value) => value + 1);
        }
      } catch (error) {
        if (active.current && !current.signal.aborted) {
          setPolicyLocked(true);
          stopRequest();
          setEntries([]);
          setError(error as Error);
        }
      } finally {
        if (active.current && !current.signal.aborted) setCheckingPolicy(false);
      }
    };
    window.addEventListener("focus", check);
    window.addEventListener("polyglot.assessment-change", check);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", check);
      window.removeEventListener("polyglot.assessment-change", check);
    };
  }, [open, publicMode]);
  useEffect(() => {
    if (initialOpen) setOpen(true);
  }, [initialOpen]);
  useEffect(() => {
    if (!open) return;
    const onDocKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        focusOnOpen.current = false;
        setOpen(false);
        bubble.current?.focus();
      }
    };
    document.addEventListener("keydown", onDocKeyDown, true);
    return () => document.removeEventListener("keydown", onDocKeyDown, true);
  }, [open]);
  const close = () => {
    focusOnOpen.current = false;
    setOpen(false);
    bubble.current?.focus();
  };
  async function ask(promptText?: string) {
    const rawQuestion = (typeof promptText === "string" ? promptText : question).trim();
    if (busy || loading || locked || !scope || !rawQuestion) return;
    const locale =
      language === "auto" ? questionLocale(rawQuestion, explanation) : language;
    pending.current = {
      scope,
      question: rawQuestion,
      locale,
      requestId: crypto.randomUUID(),
      ...(threadId.current ? { threadId: threadId.current } : {}),
    };
    const submitted = pending.current,
      controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setQuestion("");
    setError("");
    revision.current++;
    const timeout = window.setTimeout(() => controller.abort(), 35000);
    try {
      const answer = await api<AssistantReply>(
        "/tutor/chat",
        "POST",
        submitted,
        controller.signal,
      );
      if (!active.current || controller.signal.aborted) return;
      revision.current++;
      threadId.current = answer.threadId;
      setEntries((old) => [
        ...old.filter((e) => e.id !== answer.messageId),
        {
          id: answer.messageId,
          question: submitted.question,
          response: answer,
        },
      ]);
      pending.current = null;
      setQuestion("");
    } catch (error) {
      if (active.current && !controller.signal.aborted) {
        if (error instanceof ApiError && error.code === "EXAM_NO_HINTS") {
          setEntries([]);
          setPolicyLocked(true);
        }
        setError(error as Error);
      } else if (active.current && request.current === controller)
        setError(new ApiError(503, "HELP_DEADLINE", ""));
    } finally {
      clearTimeout(timeout);
      if (active.current && request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  async function faq(topic: keyof typeof copy.topics) {
    if (busy) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const response = await api<Entry["response"]>(
        `/tutor/product-help?topic=${topic}&locale=${locale}`,
        "GET",
        undefined,
        controller.signal,
      );
      if (active.current && !controller.signal.aborted)
        setEntries((old) => [
          ...old,
          { id: crypto.randomUUID(), question: copy.topics[topic], response },
        ]);
    } catch (error) {
      if (active.current && !controller.signal.aborted)
        setError(error as Error);
    } finally {
      if (active.current && request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  async function clear() {
    if (busy || !threadId.current) return;
    setBusy(true);
    revision.current++;
    setError("");
    const controller = new AbortController();
    request.current = controller;
    try {
      await api(
        `/tutor/threads/${threadId.current}`,
        "DELETE",
        undefined,
        controller.signal,
      );
      if (active.current && !controller.signal.aborted) {
        threadId.current = null;
        pending.current = null;
        setEntries([]);
      }
    } catch (error) {
      if (active.current && !controller.signal.aborted)
        setError(error as Error);
    } finally {
      if (active.current && request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  const panelNode = open ? (
    <div
      ref={panel}
      id="lesson-assistant"
      className={`assistant-panel${viewport && viewport.bottom > 0 ? " assistant-keyboard" : ""}`}
      role="dialog"
      aria-label={title}
      style={
        viewport && viewport.bottom > 0
          ? {
              bottom: viewport.bottom + 12,
              maxHeight: Math.max(120, viewport.height - 24),
            }
          : undefined
      }
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
          <header className="chat-header">
            <div className="chat-header-info">
              <span className="chat-header-avatar" aria-hidden="true">
                <AppIcon name="message" size={18} color="currentColor" />
              </span>
              <div className="chat-header-meta">
                <h2>{title}</h2>
                <div className="chat-status-badge">
                  <span className="chat-online-dot" />
                  <span className="chat-status-text">Online</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="chat-close-btn"
              aria-label={copy.close}
              title={copy.close}
              onClick={close}
            >
              ×
            </button>
          </header>
          <div
            className="assistant-messages chat-messages-viewport"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
          >
            {locked || loading ? (
              <p role="status">
                {(checkingPolicy || loading) && !routeLocked && !policyLocked
                  ? copy.checking
                  : copy.locked}
              </p>
            ) : (
              <>
                {!entries.length && (
                  <p className="muted chat-empty-hint">
                    {lessonMode ? copy.empty : copy.globalEmpty}
                  </p>
                )}
                {entries.map((entry) => (
                  <article key={entry.id} className="chat-turn-group">
                    <div className="chat-bubble-user-wrap">
                      <p className="assistant-question">{entry.question}</p>
                    </div>
                    <div className="chat-bubble-assistant-wrap">
                      <div className="chat-assistant-avatar chat-icon-avatar" aria-hidden="true">
                        <AppIcon name="message" size={14} color="#FFFFFF" />
                      </div>
                      <div className="chat-bubble-assistant">
                        <small className="assistant-source-badge">
                          {entry.response.source === "product_guide"
                            ? copy.product
                            : entry.response.source === "course_guide"
                              ? copy.course
                              : entry.response.source === "saved_resource"
                                ? copy.resource
                                : entry.response.source === "ai_grounded_resource"
                                  ? copy.resourceAI
                                  : entry.response.liveAI
                                    ? copy.ai
                                    : copy.curriculum}
                        </small>
                        <p className="assistant-answer">{entry.response.answer}</p>
                        {entry.response.citations?.length && (
                          <details className="assistant-citations">
                            <summary>{copy.citations}</summary>
                            {entry.response.citations.map((citation, index) => (
                              <blockquote key={index}>
                                <strong>{citation.title}</strong>
                                <p>{citation.excerpt}</p>
                              </blockquote>
                            ))}
                          </details>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
                {busy && (
                  <div className="chat-turn-group is-pending">
                    <div className="chat-bubble-user-wrap">
                      <p className="assistant-question">
                        {pending.current?.question}
                      </p>
                    </div>
                    <div className="chat-bubble-assistant-wrap">
                      <div className="chat-assistant-avatar chat-icon-avatar" aria-hidden="true">
                        <AppIcon name="message" size={14} color="#FFFFFF" />
                      </div>
                      <div className="chat-bubble-assistant is-typing">
                        <div className="typing-indicator" aria-label="Đang soạn câu trả lời...">
                          <span className="typing-dot" />
                          <span className="typing-dot" />
                          <span className="typing-dot" />
                        </div>
                        <p role="status" className="typing-status-text">{copy.waiting}</p>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} className="chat-messages-bottom" />
              </>
            )}
          </div>
          <Alert>{error || contextError}</Alert>
          {error instanceof ApiError && error.code === "HELP_SCOPE_CHANGED" && (
            <button type="button" onClick={() => location.reload()}>
              {copy.reload}
            </button>
          )}
          {publicMode ? (
            <div className="assistant-topics">
              {(Object.keys(copy.topics) as (keyof typeof copy.topics)[]).map(
                (topic) => (
                  <button
                    key={topic}
                    type="button"
                    disabled={busy}
                    onClick={() => void faq(topic)}
                  >
                    {copy.topics[topic]}
                  </button>
                ),
              )}
            </div>
          ) : (
            !locked && (
              <div className="chat-bottom-dock">
                <div className="chat-prompt-chips" role="group" aria-label="Gợi ý câu hỏi nhanh">
                  {(locale === "vi"
                    ? ["Giải thích ngữ pháp này", "Cho ví dụ tương tự", "Phân tích từ vựng"]
                    : locale === "zh"
                      ? ["解释这个语法", "给个相似例子", "拆解核心词汇"]
                      : ["Explain this grammar", "Give similar examples", "Vocabulary breakdown"]
                  ).map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="chat-prompt-chip"
                      disabled={busy || loading || !scope}
                      onClick={() => {
                        setQuestion(chip);
                        field.current?.focus();
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <ValidatedForm
                  className="chat-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void ask();
                  }}
                >
                  <label className="chat-lang-label" htmlFor={chatLangId} title={copy.language}>
                    {copy.language}
                    <select
                      id={chatLangId}
                      name="assistantLanguage"
                      value={language}
                      onChange={(event) =>
                        setLanguage(event.target.value as Locale | "auto")
                      }
                      disabled={busy}
                    >
                      <option value="auto">{copy.auto}</option>
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="zh">中文</option>
                    </select>
                  </label>
                  <label className="chat-field-label" htmlFor={chatQuestionId}>
                    {copy.question}
                    <textarea
                      id={chatQuestionId}
                      name="assistantQuestion"
                      ref={field}
                      required
                      maxLength={2000}
                      rows={2}
                      value={question}
                      disabled={busy || loading || !scope}
                      onChange={(event) => setQuestion(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          void ask();
                        }
                      }}
                    />
                  </label>
                  <div className="action-row chat-action-row">
                    <button
                      className="primary chat-send-btn"
                      disabled={busy || loading || !scope}
                    >
                      <AppIcon name="send" size={16} />
                      {copy.send}
                    </button>
                    {error && pending.current && (
                      <button
                        type="button"
                        className="chat-action-btn chat-retry-btn"
                        disabled={busy || loading}
                        onClick={() => void ask()}
                      >
                        <AppIcon name="rotate-ccw" size={14} />
                        {copy.retry}
                      </button>
                    )}
                    {threadId.current && (
                      <button
                        type="button"
                        className="chat-action-btn chat-clear-btn"
                        disabled={busy || loading}
                        onClick={() => void clear()}
                      >
                        <AppIcon name="trash" size={14} />
                        {copy.clear}
                      </button>
                    )}
                    {busy && (
                      <button
                        type="button"
                        className="chat-action-btn chat-cancel-btn"
                        onClick={() => {
                          const current = request.current;
                          request.current = null;
                          current?.abort();
                          setBusy(false);
                        }}
                      >
                        <AppIcon name="close" size={14} />
                        {copy.cancel}
                      </button>
                    )}
                  </div>
                </ValidatedForm>
                <p
                  className="assistant-privacy-notice"
                  data-testid="assistant-privacy-notice"
                  role="note"
                  style={{
                    margin: 0,
                    padding: "6px 14px 10px",
                    borderTop: "1px solid var(--border)",
                    fontSize: "11px",
                    lineHeight: 1.45,
                    color: "var(--muted)",
                    overflowWrap: "anywhere",
                    maxWidth: "100%",
                    boxSizing: "border-box",
                  }}
                >
                  {copy.privacyNotice}
                </p>
              </div>
            )
          )}
    </div>
  ) : null;
  return (
    <>
      <button
        ref={bubble}
        type="button"
        className="assistant-bubble"
        aria-label={title}
        aria-expanded={open}
        aria-controls="lesson-assistant"
        onClick={() => (open ? close() : show())}
      >
        <AppIcon name="message" size={24} color="currentColor" aria-hidden="true" />
      </button>
      {panelNode &&
        (typeof document !== "undefined"
          ? createPortal(panelNode, document.body)
          : panelNode)}
    </>
  );
}
