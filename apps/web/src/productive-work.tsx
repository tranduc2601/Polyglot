import { useEffect, useRef, useState } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import type { LearningUnit } from "../../../packages/contracts/learning-unit.js";
import {
  productiveLength,
  type ProductiveWork,
  type SaveProductiveWork,
  type WritingPractice,
  isWritingPractice,
  writingDrawingComplete,
} from "../../../packages/contracts/productive-work.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { Alert } from "./ui.js";
import { ChineseInput } from "./chinese-input.js";
import { AudioSample } from "./audio-sample.js";
import { unitCopy } from "./unit-copy.js";
import { LocalSpeaking } from "./local-speaking.js";
import { ResponseFeedback } from "./work-feedback.js";
import { WritingPad } from "./writing-pad.js";
import { writingCopy } from "./writing-copy.js";
import { GuidedWritingProgression } from "./guided-writing-progression.js";
import { AppIcon } from "./app-icons.js";
type Task = LearningUnit["tasks"][number];
type Draft = {
  practice?: WritingPractice | null;
  text: string;
  checks: boolean[];
  baseRevision: number;
  pending: SaveProductiveWork | null;
};
function readDraft(key: string, lesson: Lesson, task: Task): Draft | null {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null") as Draft | null;
    if (
      !raw ||
      typeof raw.text !== "string" ||
      raw.text.length > 20000 ||
      !Array.isArray(raw.checks) ||
      raw.checks.length > 8 ||
      raw.checks.some((item) => typeof item !== "boolean") ||
      (raw.practice != null && !isWritingPractice(raw.practice)) ||
      !Number.isSafeInteger(raw.baseRevision) ||
      raw.baseRevision < 0
    )
      return null;
    if (
      raw.pending &&
      (raw.pending.lessonId !== lesson.id ||
        raw.pending.lessonVersion !== lesson.version ||
        raw.pending.taskId !== task.id ||
        raw.pending.expectedRevision !== raw.baseRevision ||
        raw.pending.text !== raw.text ||
        JSON.stringify(raw.pending.practice ?? null) !==
          JSON.stringify(raw.practice ?? null) ||
        !/^[a-f0-9-]{36}$/i.test(raw.pending.requestId) ||
        !["save", "submit", "self-review"].includes(raw.pending.action) ||
        !Array.isArray(raw.pending.checks))
    )
      return null;
    return raw;
  } catch {
    return null;
  }
}
export function ProductiveTask({
  lesson,
  task,
  explanation,
  language,
}: {
  lesson: Lesson;
  task: Task;
  explanation: string;
  language: string;
}) {
  const { user, isGuest, locale, t } = useApp(),
    copy = unitCopy(locale);
  const writing = writingCopy(locale),
    shortWriting =
      task.kind === "writing" &&
      !!task.practiceTier &&
      task.practiceTier !== "paragraph";
  const cacheKey = `polyglot.work.${JSON.stringify([user.id, lesson.id, lesson.version, task.id])}`;
  const restored = useRef(readDraft(cacheKey, lesson, task));
  const [draft, setDraft] = useState<Draft>(
    () =>
      restored.current ?? {
        text: "",
        checks: [],
        baseRevision: 0,
        pending: null,
      },
  );
  const [saved, setSaved] = useState<ProductiveWork | null>(null),
    [previous, setPrevious] = useState<ProductiveWork[]>([]),
    [dirty, setDirty] = useState(!!restored.current),
    [loading, setLoading] = useState(true),
    [loadFailed, setLoadFailed] = useState(false),
    [busy, setBusy] = useState(false),
    [conflict, setConflict] = useState(false),
    [compared, setCompared] = useState(false),
    [storageFailed, setStorageFailed] = useState(false),
    [composing, setComposing] = useState(false),
    [writingStep, setWritingStep] = useState<1 | 2 | 3>(1),
    [error, setError] = useState<DisplayError>("");
  const alive = useRef(true),
    controllers = useRef(new Set<AbortController>());
  const target = language === "zh";
  async function fetchWork() {
    const controller = new AbortController();
    controllers.current.add(controller);
    try {
      return await api<ProductiveWork[]>(
        `/work?lessonId=${encodeURIComponent(lesson.id)}`,
        "GET",
        undefined,
        controller.signal,
      );
    } finally {
      controllers.current.delete(controller);
    }
  }
  function remember(next: Draft) {
    setDraft(next);
    setDirty(true);
    try {
      localStorage.setItem(cacheKey, JSON.stringify(next));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }
  function clearCache() {
    try {
      localStorage.removeItem(cacheKey);
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }
  async function load(initial: boolean) {
    if (isGuest) {
      setLoading(false);
      setLoadFailed(false);
      return;
    }
    setLoading(true);
    setLoadFailed(false);
    setError("");
    try {
      const records = await fetchWork();
      if (!alive.current) return;
      const current =
        records.find(
          (item) =>
            item.lessonVersion === lesson.version && item.taskId === task.id,
        ) ?? null;
      setSaved(current);
      setPrevious(
        records.filter(
          (item) =>
            item.lessonVersion !== lesson.version && item.kind === task.kind,
        ),
      );
      if ((initial || loadFailed) && !restored.current && !dirty)
        setDraft({
          text: current?.text ?? "",
          practice: current?.practice,
          checks: current?.checks ?? [],
          baseRevision: current?.revision ?? 0,
          pending: null,
        });
      else if (
        initial &&
        restored.current &&
        !restored.current.pending &&
        restored.current.baseRevision !== (current?.revision ?? 0)
      ) {
        setConflict(true);
        setCompared(true);
      }
      if (!initial) setCompared(true);
    } catch (e) {
      if (alive.current && (e as Error).name !== "AbortError") {
        setError(e as Error);
        setLoadFailed(true);
      }
    } finally {
      if (alive.current) setLoading(false);
    }
  }
  useEffect(() => {
    alive.current = true;
    void load(true);
    return () => {
      alive.current = false;
      for (const controller of controllers.current) controller.abort();
    };
  }, []);
  function adoptServer() {
    setDraft({
      text: saved?.text ?? "",
      practice: saved?.practice,
      checks: saved?.checks ?? [],
      baseRevision: saved?.revision ?? 0,
      pending: null,
    });
    setDirty(false);
    setConflict(false);
    setCompared(false);
    setError("");
    clearCache();
  }
  async function save(action: SaveProductiveWork["action"]) {
    if (busy || loading || loadFailed || conflict || composing) return;
    const command = draft.pending ?? {
      requestId: crypto.randomUUID(),
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      taskId: task.id,
      expectedRevision: draft.baseRevision,
      text: draft.text,
      checks:
        action === "self-review"
          ? task.rubric.map((_, i) => !!draft.checks[i])
          : [],
      action,
      ...(shortWriting
        ? { practice: draft.practice ?? { mode: "typing" as const } }
        : {}),
    };
    const next = {
      ...draft,
      practice: command.practice ?? draft.practice,
      pending: command,
    };
    remember(next);
    setBusy(true);
    setError("");
    const controller = new AbortController();
    controllers.current.add(controller);
    try {
      const result = await api<ProductiveWork>(
        "/work",
        "POST",
        command,
        controller.signal,
      );
      if (!alive.current) return;
      setSaved(result);
      setDraft({
        text: result.text,
        practice: result.practice,
        checks: result.checks,
        baseRevision: result.revision,
        pending: null,
      });
      setDirty(false);
      clearCache();
    } catch (e) {
      if (!alive.current || (e as Error).name === "AbortError") return;
      setError(e as Error);
      if (e instanceof ApiError && e.status > 0 && e.status < 500) {
        remember({ ...next, pending: null });
        if (e.code === "WORK_CONFLICT") {
          setConflict(true);
          setCompared(false);
        }
      }
    } finally {
      controllers.current.delete(controller);
      if (alive.current) setBusy(false);
    }
  }
  const frozen = loading || busy || !!draft.pending;
  const practice = draft.practice ?? { mode: "typing" as const };
  const samePractice =
    JSON.stringify(saved?.practice ?? null) ===
    JSON.stringify(draft.practice ?? null);
  const count = productiveLength(draft.text, task.lengthUnit),
    validLength =
      ((shortWriting && practice.mode === "drawing") ||
        (count >= task.minLength && count <= task.maxLength)) &&
      (!shortWriting ||
        practice.mode === "typing" ||
        writingDrawingComplete(practice, task.model));
  const canReview =
    saved &&
    saved.status !== "draft" &&
    saved.text === draft.text &&
    samePractice &&
    saved.revision === draft.baseRevision;
  const name = task.kind === "writing" ? copy.writing : copy.speaking;
  const status =
    saved?.status === "self-reviewed"
      ? copy.reviewed
      : saved?.status === "submitted"
        ? copy.submitted
        : saved
          ? copy.saved
          : "";
  function download() {
    const url = URL.createObjectURL(
      new Blob([draft.text], { type: "text/plain;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${lesson.id}-v${lesson.version}-${task.kind}.txt`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section
      id={`lesson-task-${task.id}`}
      data-lesson-section
      tabIndex={-1}
      className="card productive-task"
      aria-label={name}
    >
      <h2>{name}</h2>
      {task.practiceTier && (
        <p className="eyebrow">{writing[task.practiceTier]}</p>
      )}
      <p>{text(task.prompt, explanation)}</p>
      {shortWriting && (
        <div className="writing-mode-control-group">
          <div className="segmented-writing-mode-bar" role="radiogroup" aria-label={writing.mode}>
            <button
              type="button"
              role="radio"
              aria-checked={practice.mode === "typing"}
              className={`segmented-mode-btn ${practice.mode === "typing" ? "active" : ""}`}
              disabled={frozen || conflict || composing}
              onClick={() =>
                remember({
                  ...draft,
                  practice: {
                    ...practice,
                    mode: "typing",
                  },
                  checks: [],
                })
              }
            >
              <span className="mode-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                <AppIcon name="keyboard" tone="cyan" size={15} />
              </span>
              <span className="mode-label">{writing.typing}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={practice.mode === "drawing"}
              className={`segmented-mode-btn ${practice.mode === "drawing" ? "active" : ""}`}
              disabled={frozen || conflict || composing}
              onClick={() =>
                remember({
                  ...draft,
                  practice: {
                    ...practice,
                    mode: "drawing",
                  },
                  checks: [],
                })
              }
            >
              <span className="mode-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                <AppIcon name="pen" tone="amber" size={15} />
              </span>
              <span className="mode-label">{writing.drawing}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={practice.mode === "both"}
              className={`segmented-mode-btn ${practice.mode === "both" ? "active" : ""}`}
              disabled={frozen || conflict || composing}
              onClick={() =>
                remember({
                  ...draft,
                  practice: {
                    ...practice,
                    mode: "both",
                  },
                  checks: [],
                })
              }
            >
              <span className="mode-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                <AppIcon name="zap" tone="cyan" size={15} />
              </span>
              <span className="mode-label">{writing.both}</span>
            </button>
          </div>
          <label className="mode-select-fallback">
            <span className="visually-hidden">{writing.mode}</span>
            <select
              aria-label={writing.mode}
              value={practice.mode}
              disabled={frozen || conflict || composing}
              onChange={(event) =>
                remember({
                  ...draft,
                  practice: {
                    ...practice,
                    mode: event.target.value as WritingPractice["mode"],
                  },
                  checks: [],
                })
              }
            >
              <option value="typing">{writing.typing}</option>
              <option value="drawing">{writing.drawing}</option>
              <option value="both">{writing.both}</option>
            </select>
          </label>
          <div className="competency-measure-badge" role="status" aria-live="polite">
            <span className="competency-indicator-dot" aria-hidden="true" />
            <span className="competency-measure-text">
              {practice.mode === "typing" && writing.typingCompetency}
              {practice.mode === "drawing" && writing.drawingCompetency}
              {practice.mode === "both" && writing.bothCompetency}
            </span>
          </div>
        </div>
      )}
      {task.kind === "speaking" && (
        <LocalSpeaking
          explanation={explanation}
          key={`${user.id}:${lesson.id}:${lesson.version}:${task.id}`}
          lesson={lesson}
          taskId={task.id}
          onTranscript={
            frozen || conflict
              ? undefined
              : (value) => remember({ ...draft, text: value, checks: [] })
          }
        />
      )}
      {task.kind === "writing" && !shortWriting && (
        <GuidedWritingProgression
          lesson={lesson}
          task={task}
          explanation={explanation}
          language={language}
          locale={locale}
          userId={user.id}
          activeStep={writingStep}
          onStepChange={setWritingStep}
          onAdoptSentence={(sentenceText) => {
            const separator = draft.text ? (language === "zh" ? "" : " ") : "";
            remember({
              ...draft,
              text: draft.text + separator + sentenceText,
              checks: [],
            });
            setWritingStep(3);
          }}
        />
      )}
      {shortWriting ? (
        <p className="target-text" lang={lesson.audioLocale}>
          {task.model}
        </p>
      ) : (
        <details>
          <summary>{copy.model}</summary>
          {task.kind === "writing" ? (
            <p className="target-text" lang={lesson.audioLocale}>
              {task.model}
            </p>
          ) : (
            <AudioSample
              lesson={{ text: task.model, audioLocale: lesson.audioLocale }}
            />
          )}
        </details>
      )}
      {shortWriting && (
        <WritingPad
          practice={practice}
          model={task.model}
          language={language}
          userId={user.id}
          scope={`${lesson.id}:${lesson.version}:${task.id}`}
          locale={locale}
          disabled={frozen || conflict}
          onChange={(value) =>
            remember({ ...draft, practice: value, checks: [] })
          }
        />
      )}
      <div hidden={shortWriting && practice.mode === "drawing"}>
        <label>
          {task.kind === "writing" ? copy.writingDraft : copy.speakingDraft}
          <ChineseInput
            aria-label={
              task.kind === "writing" ? copy.writingDraft : copy.speakingDraft
            }
            enabled={target}
            locale={locale}
            showHelp
            multiline={!shortWriting || task.practiceTier === "sentence"}
            {...(!shortWriting || task.practiceTier === "sentence"
              ? { rows: shortWriting ? 3 : 7 }
              : {})}
            disabled={frozen}
            value={draft.text}
            maxLength={shortWriting ? 2048 : 20000}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onChange={(e) =>
              remember({ ...draft, text: e.target.value, checks: [] })
            }
          />
        </label>
        <p className="work-length">
          {count} / {task.minLength}–{task.maxLength}{" "}
          {task.lengthUnit === "words" ? copy.words : copy.characters}
        </p>
      </div>
      <p role="status">
        {status}
        {saved && (
          <>
            {" "}
            · {copy.revision} {saved.revision} ·{" "}
            <time dateTime={saved.updatedAt}>
              {new Date(saved.updatedAt).toLocaleString(locale)}
            </time>
          </>
        )}
      </p>
      {dirty && !draft.pending && (
        <p className="muted">
          {storageFailed ? copy.localFailure : copy.unsaved}
        </p>
      )}
      {storageFailed && !dirty && <p role="alert">{copy.localFailure}</p>}
      <Alert>{error}</Alert>
      {loadFailed && (
        <p>
          {copy.loadFailure}{" "}
          <button type="button" onClick={() => void load(false)}>
            {t("retry")}
          </button>
        </p>
      )}
      {draft.pending && (
        <div className="notice">
          <p>{copy.pending}</p>
          <button
            type="button"
            disabled={loading || busy || loadFailed}
            onClick={() => void save(draft.pending!.action)}
          >
            {copy.retrySave}
          </button>
        </div>
      )}
      {conflict && (
        <div className="notice">
          <p>{copy.conflict}</p>
          <button
            type="button"
            disabled={loading || busy}
            onClick={() => void load(false)}
          >
            {copy.serverCopy}
          </button>
          {compared && !loading && !loadFailed && (
            <>
              <pre>{saved?.text || copy.emptyServer}</pre>
              <div className="action-row">
                <button
                  type="button"
                  onClick={() => {
                    remember({
                      ...draft,
                      baseRevision: saved?.revision ?? 0,
                      pending: null,
                    });
                    setConflict(false);
                    setCompared(false);
                    setError("");
                  }}
                >
                  {copy.keepMine}
                </button>
                <button type="button" onClick={adoptServer}>
                  {copy.useServer}
                </button>
              </div>
            </>
          )}
        </div>
      )}
      <div className="action-row">
        <button
          type="button"
          disabled={frozen || loadFailed || conflict || composing}
          onClick={() => void save("save")}
        >
          {copy.save}
        </button>
        <button
          type="button"
          className="primary"
          disabled={
            frozen || loadFailed || conflict || composing || !validLength
          }
          onClick={() => void save("submit")}
        >
          {copy.submit}
        </button>
        <button type="button" disabled={!draft.text} onClick={download}>
          {copy.export}
        </button>
      </div>
      {saved?.feedback && saved.text === draft.text && samePractice && (
        <ResponseFeedback
          key={`${saved.id}:${saved.feedback.inputRevision}`}
          workId={saved.id}
          feedback={saved.feedback}
          explanation={explanation}
        />
      )}
      <details className="work-review" open={!shortWriting}>
        <summary>{copy.criteria}</summary>
        <fieldset disabled={frozen || !canReview || conflict || composing}>
          <legend>{copy.criteria}</legend>
          {task.rubric.map((criterion, i) => (
            <label key={i} className="work-criterion">
              <input
                type="checkbox"
                checked={!!draft.checks[i]}
                onChange={(e) => {
                  const checks = task.rubric.map((_, index) =>
                    index === i ? e.target.checked : !!draft.checks[index],
                  );
                  remember({ ...draft, checks });
                }}
              />
              {text(criterion, explanation)}
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          disabled={frozen || !canReview || conflict || composing}
          onClick={() => void save("self-review")}
        >
          {copy.selfReview}
        </button>
      </details>
      {previous.length > 0 && (
        <details>
          <summary>{copy.previous}</summary>
          {previous.map((item) => (
            <article key={item.id}>
              <h3>
                {t("version")} {item.lessonVersion} ·{" "}
                {item.status === "self-reviewed"
                  ? copy.reviewed
                  : item.status === "submitted"
                    ? copy.submitted
                    : copy.saved}
              </h3>
              <pre>{item.text}</pre>
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
