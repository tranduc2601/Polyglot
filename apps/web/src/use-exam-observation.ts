import { useEffect, useRef, useState } from "react";
import type { Grade, ExamIntegrity } from "../../../packages/contracts/index.js";
import { OBSERVATION_LIMITS } from "../../../packages/contracts/exam-observation.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { createExamObserver } from "./exam-observer.js";
import { discardAccountObservations } from "./exam-outbox.js";
import { installExamFlush } from "./exam-session.js";

export function useExamObservation({
  resourceId,
  questionIds,
  questionId,
  enabled,
  prefix = "attempts",
  initialIntegrity,
  onResult,
}: {
  resourceId: string;
  questionIds: string[];
  questionId?: string;
  enabled: boolean;
  prefix?: "attempts" | "matches";
  initialIntegrity?: ExamIntegrity;
  onResult?: (grade: Grade) => void;
}) {
  const { user } = useApp();
  const observer = useRef<ReturnType<typeof createExamObserver> | null>(null);
  const currentQuestion = useRef(questionId);
  const resultHandler = useRef(onResult);
  resultHandler.current = onResult;
  const [ready, setReady] = useState(!enabled);
  const [error, setError] = useState<DisplayError>("");
  const [integrity, setIntegrity] = useState(initialIntegrity);
  const currentOwner = useRef(user.id);
  currentOwner.current = user.id;
  currentQuestion.current = questionId;
  const scope = JSON.stringify(questionIds);
  useEffect(() => {
    if (!enabled) return;
    setReady(false);
    let active: ReturnType<typeof createExamObserver> | null = null;
    try {
      active = createExamObserver({
        ownerId: user.id,
        resourceId,
        prefix,
        questionIds: JSON.parse(scope),
        initialQuestionId: currentQuestion.current,
        document,
        storage: localStorage,
        onUpdate: (value) => {
          if (currentOwner.current !== user.id) return;
          setReady(true);
          setError("");
          const update = value as {integrity?: ExamIntegrity; result?: Grade};
          if (update.integrity) setIntegrity(update.integrity);
          if (update.result?.attemptId === resourceId) {
            resultHandler.current?.(update.result);
            window.dispatchEvent(new Event("polyglot.assessment-change"));
          }
        },
        onError: (error) => {
          if (currentOwner.current !== user.id) return;
          setReady(false);
          setError(error as Error);
          if (prefix === "attempts" && error instanceof ApiError && error.code === "OBSERVATION_CLOSED") {
            void api<{result?: Grade}>(`/attempts/${resourceId}`).then(current => {
              if (currentOwner.current === user.id && current.result?.attemptId === resourceId) {
                resultHandler.current?.(current.result);
                window.dispatchEvent(new Event("polyglot.assessment-change"));
              }
            }).catch(next => setError(next));
          }
        },
        transport: {
          claim: (sessionEpoch, signal) =>
            api(
              `/${prefix}/${resourceId}/observation-session`,
              "POST",
              { sessionEpoch },
              signal,
            ),
          append: (batch, signal) =>
            api(`/${prefix}/${resourceId}/observations`, "POST", batch, signal),
        },
      });
    } catch (error) {
      setError(error as Error);
      return;
    }
    observer.current = active;
    const releaseFlush = installExamFlush(resourceId, () => active!.tick());
    const start = () => {
      void active!.start().catch(() => {});
    };
    start();
    const timer = setInterval(() => {
      void active!.tick().catch(() => {});
    }, OBSERVATION_LIMITS.flushIntervalMs);
    const logout = () => {
      active!.dispose(true);
      discardAccountObservations(localStorage, user.id);
    };
    window.addEventListener("polyglot.account-leaving", logout);
    return () => {
      releaseFlush();
      clearInterval(timer);
      window.removeEventListener("polyglot.account-leaving", logout);
      const changedOwner = currentOwner.current !== user.id;
      active!.dispose(changedOwner);
      if (changedOwner) discardAccountObservations(localStorage, user.id);
      if (observer.current === active) observer.current = null;
    };
  }, [enabled, user.id, resourceId, prefix, scope]);
  useEffect(() => {
    observer.current?.setQuestion(questionId);
  }, [questionId]);
  return {
    ready: !enabled || ready,
    error,
    integrity,
    retry: () => observer.current?.tick(),
    setQuestion: (id: string) => observer.current?.setQuestion(id),
    finish: async (requireAcknowledgement = false) => {
      const acknowledged = await observer.current?.finish();
      if (requireAcknowledgement && enabled && acknowledged !== true)
        throw new ApiError(0, "CONNECTION_FAILED", "Exam events are not saved yet.");
    },
    resume: () => observer.current?.resume(),
  };
}
