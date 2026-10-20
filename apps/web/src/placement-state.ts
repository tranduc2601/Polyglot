import { useEffect, useRef, useState } from "react";
import type { Attempt } from "../../../packages/contracts/index.js";
import { api, ApiError, type DisplayError } from "./api.js";

type Answers = Record<string, string>;
type Saved = { answers: Answers; revision: number };
const same = (a: Answers, b: Answers) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    (key) => (a[key] ?? "") === (b[key] ?? ""),
  );

function restore(attempt: Attempt, key: string) {
  const saved = {
    answers: attempt.savedAnswers ?? {},
    revision: attempt.answerRevision ?? 0,
  };
  try {
    const cached = JSON.parse(
      localStorage.getItem(key) ?? "null",
    ) as Saved | null;
    if (
      cached &&
      Number.isInteger(cached.revision) &&
      cached.revision >= 0 &&
      cached.answers &&
      !Array.isArray(cached.answers) &&
      Object.entries(cached.answers).every(
        ([id, value]) =>
          attempt.questions.some((q) => q.id === id) &&
          typeof value === "string" &&
          value.length <= 2000,
      )
    )
      return {
        saved,
        answers: cached.answers,
        conflict:
          cached.revision !== saved.revision &&
          !same(cached.answers, saved.answers),
      };
  } catch {
    /* The server copy remains available if local storage cannot be read. */
  }
  return { saved, answers: saved.answers, conflict: false };
}

export function usePlacementState(
  attempt: Attempt,
  draftKey: string,
  closed: boolean,
) {
  const key =
    attempt.scope === "course-checkpoint"
      ? `polyglot.course-checkpoint.${draftKey}.${attempt.checkpoint.releaseId}`
      : `polyglot.placement.${draftKey}`;
  const [initial] = useState(() => restore(attempt, key));
  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [saved, setSaved] = useState<Saved>(initial.saved);
  const [conflict, setConflict] = useState(initial.conflict);
  const [comparison, setComparison] = useState<Saved | null>(
    initial.conflict ? initial.saved : null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<DisplayError>("");
  const [clockError, setClockError] = useState<DisplayError>("");
  const [storageFailed, setStorageFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const alive = useRef(true),
    requests = useRef(new Set<AbortController>());
  const latest = useRef(answers),
    accepted = useRef(saved);
  latest.current = answers;
  accepted.current = saved;
  const lastSend = useRef(-Infinity),
    inFlight = useRef<Promise<void> | null>(null);
  const syncClock = useRef<() => void>(() => {});
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      for (const controller of requests.current) controller.abort();
    };
  }, []);
  useEffect(() => {
    let active = true,
      syncing = false;
    let baseline: { server: number; monotonic: number } | null = null;
    const tick = () => {
      if (active && baseline)
        setLeft(
          Math.max(
            0,
            Math.ceil(
              (Date.parse(attempt.expiresAt) -
                baseline.server -
                (performance.now() - baseline.monotonic)) /
                1000,
            ),
          ),
        );
    };
    async function sync() {
      if (syncing || !active) return;
      syncing = true;
      const controller = new AbortController();
      const sent = performance.now();
      requests.current.add(controller);
      try {
        const data = await api<{ serverTime: string }>(
          "/time",
          "GET",
          undefined,
          AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
        );
        if (!active) return;
        const server = Date.parse(data.serverTime);
        if (!Number.isFinite(server)) throw new Error("Invalid server time");
        const received = performance.now();
        const conservativeNow = Math.max(
          server + received - sent,
          baseline
            ? baseline.server + received - baseline.monotonic
            : -Infinity,
        );
        baseline = { server: conservativeNow, monotonic: received };
        setClockError("");
        tick();
      } catch (error) {
        if (active) setClockError(error as Error);
      } finally {
        syncing = false;
        requests.current.delete(controller);
      }
    }
    syncClock.current = () => void sync();
    void sync();
    const timer = setInterval(tick, 250),
      resync = setInterval(() => void sync(), 30000);
    const resume = () => {
      if (!document.hidden) void sync();
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(resync);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
    };
  }, [attempt.expiresAt]);
  useEffect(() => {
    if (closed) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ answers, revision: saved.revision }),
      );
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }, [answers, saved.revision, key, closed]);
  const dirty = !same(answers, saved.answers);
  useEffect(() => {
    if (
      closed ||
      conflict ||
      saving ||
      error ||
      left === null ||
      left === 0 ||
      !dirty
    )
      return;
    const timer = setTimeout(
      () => {
        const snapshot = latest.current;
        lastSend.current = performance.now();
        inFlight.current = (async () => {
          const controller = new AbortController();
          requests.current.add(controller);
          setSaving(true);
          setError("");
          try {
            const result = await api<Saved>(
              `/attempts/${attempt.id}/answers`,
              "PUT",
              {
                answers: snapshot,
                expectedRevision: accepted.current.revision,
              },
              AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]),
            );
            if (alive.current) {
              accepted.current = result;
              setSaved(result);
            }
          } catch (error) {
            if (!alive.current) return;
            setError(error as Error);
            if (error instanceof ApiError && error.code === "ANSWER_CONFLICT") {
              setConflict(true);
              setComparison(null);
            }
            if (
              error instanceof ApiError &&
              (error.code === "ATTEMPT_EXPIRED" ||
                error.code === "ATTEMPT_CLOSED")
            )
              syncClock.current();
          } finally {
            requests.current.delete(controller);
            if (alive.current) setSaving(false);
          }
        })();
      },
      Math.max(0, 100 - (performance.now() - lastSend.current)),
    );
    return () => clearTimeout(timer);
  }, [
    saved,
    conflict,
    saving,
    error,
    dirty,
    left === null,
    left === 0,
    closed,
    retry,
    attempt.id,
  ]);
  async function compare() {
    const controller = new AbortController();
    requests.current.add(controller);
    try {
      const current = await api<Attempt | null>(
        `/attempts/active?courseId=${encodeURIComponent(attempt.courseId!)}${attempt.scope === "course-checkpoint" ? "&scope=course-checkpoint" : ""}`,
        "GET",
        undefined,
        controller.signal,
      );
      if (!alive.current) return;
      if (!current || current.id !== attempt.id)
        throw new ApiError(409, "ATTEMPT_CLOSED", "Assessment ended");
      setComparison({
        answers: current.savedAnswers ?? {},
        revision: current.answerRevision ?? 0,
      });
      setError("");
    } catch (error) {
      if (alive.current) setError(error as Error);
    } finally {
      requests.current.delete(controller);
    }
  }
  function resolve(useServer: boolean) {
    if (!comparison) return;
    setSaved(comparison);
    if (useServer) setAnswers(comparison.answers);
    setConflict(false);
    setComparison(null);
    setError("");
  }
  return {
    answers,
    setAnswers,
    saved,
    comparison,
    conflict,
    saving,
    dirty,
    error,
    clockError,
    storageFailed,
    left,
    compare,
    resolve,
    retry: () => {
      setError("");
      setRetry((n) => n + 1);
      syncClock.current();
    },
    settle: async () => {
      await inFlight.current;
    },
    hasUnaccepted: () => !same(latest.current, accepted.current.answers),
    clearDraft: (submitted = false) => {
      if (!submitted && !same(latest.current, accepted.current.answers)) return;
      try {
        localStorage.removeItem(key);
      } catch {}
    },
  };
}
