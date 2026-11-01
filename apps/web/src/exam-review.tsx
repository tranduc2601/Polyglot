import React, { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  observationReviewCopy,
  type ObservationReview,
  type ReviewCommand,
} from "../../../packages/contracts/exam-observation-review.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert, ValidatedForm } from "./ui.js";
import {
  parsePendingReview,
  reviewPendingKey,
  discardAccountReviewRequests,
} from "./exam-review-pending.js";
import { validObservationSummary } from "./exam-observation-summary.js";

export function ObservationReviewView({
  review,
  locale,
}: {
  review: ObservationReview;
  locale: Locale;
}) {
  const c = observationReviewCopy(locale);
  return (
    <section className="observation-review observation-review-glass" aria-label={c.title}>
      <div className="review-header">
        <h3>{c.title}</h3>
        <p role="status" className={`review-state-pill state-${review.case.state}`}>{c[review.case.state]}</p>
      </div>
      <ol className="review-history">
        {review.actions.map((action) => (
          <li key={action.revision} className="review-action-item">
            <div className="action-meta">
              <strong>
                {action.actorRole === "admin" ? c.admin : c.learner}
              </strong>{" "}
              <time dateTime={action.createdAt}>
                {new Date(action.createdAt).toLocaleString(locale)}
              </time>
            </div>
            <p className="action-note">{action.note}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
export function ExamReviewPanel(props: {
  resourceId: string;
  prefix?: "attempts" | "matches";
  ownerId?: string;
  onChanged?: () => void;
}) {
  const { user } = useApp();
  return (
    <OwnedReviewPanel
      key={`${user.id}:${props.prefix ?? "attempts"}:${props.resourceId}:${props.ownerId ?? user.id}`}
      {...props}
    />
  );
}
function OwnedReviewPanel({
  resourceId,
  prefix = "attempts",
  ownerId,
  onChanged,
}: {
  resourceId: string;
  prefix?: "attempts" | "matches";
  ownerId?: string;
  onChanged?: () => void;
}) {
  const { user, locale } = useApp(),
    c = observationReviewCopy(locale),
    owner = ownerId ?? user.id,
    administrator = user.role === "admin" && !!ownerId;
  const scope = { userId: user.id, resourceId, ownerId: owner, prefix },
    storageKey = reviewPendingKey(scope);
  const noteId = useId();
  const [review, setReview] = useState<ObservationReview | null>(null),
    [loaded, setLoaded] = useState(false),
    [unavailable, setUnavailable] = useState(false),
    [revision, setRevision] = useState(0);
  const [error, setError] = useState<DisplayError>(""),
    [busy, setBusy] = useState(false),
    [storageFailed, setStorageFailed] = useState(false);
  const [pending, setPending] = useState<ReviewCommand | null>(() => {
    try {
      return parsePendingReview(localStorage.getItem(storageKey), scope);
    } catch {
      return null;
    }
  });
  const [note, setNote] = useState(pending?.note ?? "");
  const mounted = useRef(true),
    sending = useRef(false),
    requests = useRef(new Set<AbortController>());
  const path = `/${prefix}/${encodeURIComponent(resourceId)}/observation-review`;
  useEffect(() => {
    mounted.current = true;
    const logout = () => {
      for (const controller of requests.current) controller.abort();
      discardAccountReviewRequests(localStorage, user.id);
    };
    window.addEventListener("polyglot.account-leaving", logout);
    return () => {
      mounted.current = false;
      for (const controller of requests.current) controller.abort();
      window.removeEventListener("polyglot.account-leaving", logout);
    };
  }, [user.id]);
  useEffect(() => {
    const controller = new AbortController();
    requests.current.add(controller);
    setLoaded(false);
    setError("");
    api<ObservationReview | null>(
      `${path}${administrator ? `?ownerId=${encodeURIComponent(owner)}` : ""}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        if (
          data !== null &&
          (!data ||
            data.case?.resourceId !== resourceId ||
            data.case?.ownerId !== owner ||
            !Number.isInteger(data.case.revision) ||
            data.case.revision < 1 ||
            data.case.revision > 16 ||
            !["open", "appealed", "dismissed", "clarified"].includes(
              data.case.state,
            ) ||
            !validObservationSummary(data.case.summary) ||
            !Array.isArray(data.actions) ||
            data.actions.length > 16 ||
            data.actions.length !== data.case.revision ||
            data.actions.some(
              (action, index) =>
                !action ||
                typeof action.note !== "string" ||
                action.note.length > 2000 ||
                !Number.isInteger(action.revision) ||
                action.revision !== index + 1 ||
                !["open", "explain", "dismiss", "clarify"].includes(
                  action.action,
                ) ||
                !["learner", "editor", "admin"].includes(action.actorRole) ||
                !Number.isFinite(Date.parse(action.createdAt)),
            ))
        )
          throw new ApiError(502, "SERVICE_UNAVAILABLE", "Review unavailable.");
        setReview(data);
        setUnavailable(false);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          if (e instanceof ApiError && e.code === "OBSERVATIONS_UNAVAILABLE")
            setUnavailable(true);
          else setError(e);
        }
      })
      .finally(() => {
        requests.current.delete(controller);
        if (!controller.signal.aborted) setLoaded(true);
      });
    return () => controller.abort();
  }, [path, owner, administrator, resourceId, revision]);
  function clearPending() {
    setPending(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      setStorageFailed(true);
    }
  }
  async function send(action?: "explain" | "dismiss" | "clarify") {
    if (sending.current || !loaded || (!pending && !note.trim())) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    requests.current.add(controller);
    const command = pending ?? {
      requestId: crypto.randomUUID(),
      note: note.trim(),
      ...(review
        ? {
            expectedRevision: review.case.revision,
            action: action ?? "explain",
          }
        : {}),
      ...(administrator ? { ownerId: owner } : {}),
    };
    setPending(command);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ version: 1, ...scope, body: command }),
      );
    } catch {
      setStorageFailed(true);
    }
    try {
      const response = await api<{ case: ObservationReview["case"] }>(
        `${path}${command.action ? "/actions" : ""}`,
        "POST",
        command,
        controller.signal,
      );
      if (
        response?.case?.resourceId !== resourceId ||
        response.case.ownerId !== owner ||
        response.case.revision !==
          (command.action ? command.expectedRevision! + 1 : 1)
      )
        throw new ApiError(
          502,
          "SERVICE_UNAVAILABLE",
          "Unconfirmed review response.",
        );
      if (controller.signal.aborted || !mounted.current) return;
      clearPending();
      setNote("");
      setRevision((n) => n + 1);
      onChanged?.();
    } catch (e) {
      if (controller.signal.aborted || !mounted.current) return;
      if (
        e instanceof ApiError &&
        e.status >= 400 &&
        e.status < 500 &&
        (![408, 429].includes(e.status) || e.code === "REVIEW_LIMIT")
      ) {
        clearPending();
        if (e.code === "REVIEW_CHANGED" || e.code === "REVIEW_ALREADY_EXISTS")
          setRevision((n) => n + 1);
      }
      setError(e as Error);
    } finally {
      requests.current.delete(controller);
      sending.current = false;
      if (mounted.current && !controller.signal.aborted) setBusy(false);
    }
  }
  if (unavailable)
    return administrator ? (
      <Alert>
        {new ApiError(503, "OBSERVATIONS_UNAVAILABLE", "Review unavailable.")}
      </Alert>
    ) : null;
  if (!review && !administrator) return error ? <Alert>{error}</Alert> : null;
  return (
    <section className="review-panel">
      {review ? (
        <ObservationReviewView review={review} locale={locale} />
      ) : (
        <h3>{c.openCase}</h3>
      )}
      {!loaded && <p role="status">{c.loading}</p>}
      <Alert>{error}</Alert>
      {storageFailed && <Alert>{c.storage}</Alert>}
      {pending && <p role="status">{c.pending}</p>}
      {!pending &&
        review &&
        review.case.revision >= (administrator ? 16 : 15) && (
          <Alert>
            {new ApiError(429, "REVIEW_LIMIT", "Review limit reached.")}
          </Alert>
        )}
      <ValidatedForm
        onSubmit={(event) => {
          event.preventDefault();
          if (!administrator || !review || pending) void send();
        }}
      >
        <label htmlFor={noteId}>{administrator ? c.reason : c.note}</label>
        <textarea
          id={noteId}
          required
          maxLength={2000}
          rows={4}
          readOnly={!!pending}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="action-row">
          {pending ? (
            <button disabled={busy || !loaded}>{c.retry}</button>
          ) : administrator && review ? (
            <>
              <button
                type="button"
                disabled={
                  busy || !loaded || !note.trim() || review.case.revision >= 16
                }
                onClick={() => void send("dismiss")}
              >
                {c.dismiss}
              </button>
              <button
                type="button"
                disabled={
                  busy || !loaded || !note.trim() || review.case.revision >= 16
                }
                onClick={() => void send("clarify")}
              >
                {c.clarify}
              </button>
            </>
          ) : (
            <button
              disabled={
                busy ||
                !loaded ||
                (!administrator && !!review && review.case.revision >= 15)
              }
            >
              {administrator
                ? c.openCase
                : review?.case.state === "open"
                  ? c.explain
                  : c.appeal}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => setRevision((n) => n + 1)}
          >
            {c.refresh}
          </button>
        </div>
      </ValidatedForm>
    </section>
  );
}
