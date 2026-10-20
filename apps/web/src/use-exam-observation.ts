import { useEffect, useRef } from "react";
import { OBSERVATION_LIMITS } from "../../../packages/contracts/exam-observation.js";
import { api } from "./api.js";
import { useApp } from "./context.js";
import { createExamObserver } from "./exam-observer.js";
import { discardAccountObservations } from "./exam-outbox.js";

export function useExamObservation({
  resourceId,
  questionIds,
  questionId,
  enabled,
  prefix = "attempts",
}: {
  resourceId: string;
  questionIds: string[];
  questionId?: string;
  enabled: boolean;
  prefix?: "attempts" | "matches";
}) {
  const { user } = useApp();
  const observer = useRef<ReturnType<typeof createExamObserver> | null>(null);
  const currentQuestion = useRef(questionId);
  const currentOwner = useRef(user.id);
  currentOwner.current = user.id;
  currentQuestion.current = questionId;
  const scope = JSON.stringify(questionIds);
  useEffect(() => {
    if (!enabled) return;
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
    } catch {
      return;
    }
    observer.current = active;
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
    setQuestion: (id: string) => observer.current?.setQuestion(id),
    finish: () => observer.current?.finish() ?? Promise.resolve(),
    resume: () => observer.current?.resume(),
  };
}
