import { useEffect, useRef, useState } from "react";
import { ApiError } from "./api.js";
import {
  getMockAttempt,
  saveMockAnswers,
  submitMockExam,
  advanceMockStage,
  type MockExamAttempt,
} from "./mock-exam-api.js";

export function useMockExamState(id: string, userId: string) {
  const [attempt, setAttempt] = useState<MockExamAttempt | null>(null),
    [answers, setAnswers] = useState<Record<string, string>>({}),
    [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<"saved" | "saving" | "pending">("saved"),
    [left, setLeft] = useState(0),
    [busy, setBusy] = useState(false),
    [conflict, setConflict] = useState<MockExamAttempt | null>(null),
    [localUnavailable, setLocalUnavailable] = useState(false);
  const [stageMoved,setStageMoved]=useState(false);
  const advanceIntent=useRef<{requestId:string;expectedStage:number;expectedRevision:number}|null>(null);
  const alive = useRef(false),
    controller = useRef<AbortController | null>(null),
    current = useRef<MockExamAttempt | null>(null),
    draft = useRef<Record<string, string>>({}),
    version = useRef(0),
    generation = useRef(0),
    ack = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve()),
    saving = useRef(false),
    blocked = useRef(false),
    anchor = useRef({ server: 0, received: 0, expires: 0 }),
    saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const storageKey = `polyglot.mock-draft:${userId}:${id}`;
  function storeDraft() {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ answers: draft.current, revision: version.current, stage: current.current?.adaptive?.currentStage ?? null }),
      );
    } catch {
      if (alive.current) setLocalUnavailable(true);
    }
  }
  function clearDraft() {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      if (alive.current) setLocalUnavailable(true);
    }
  }
  function outdated(data: MockExamAttempt) {
    return data.revision < version.current ||
      (!!current.current?.result && !data.result) ||
      (data.adaptive && current.current?.adaptive &&
        data.adaptive.currentStage < current.current.adaptive.currentStage);
  }
  function receive(data: MockExamAttempt) {
    if (!alive.current || outdated(data)) return;
    const stageChanged=current.current?.adaptive&&data.adaptive&&current.current.adaptive.currentStage!==data.adaptive.currentStage;
    if(stageChanged){draft.current=data.answers;version.current=data.revision;setAnswers(data.answers);ack.current=generation.current;setStatus('saved');setConflict(null);blocked.current=false;clearDraft();advanceIntent.current=null;setStageMoved(true);}
    current.current = data;
    setAttempt(data);
    anchor.current = {
      server: Date.parse(data.serverTime),
      received: performance.now(),
      expires: Date.parse(data.expiresAt),
    };
    setLeft(
      Math.max(
        0,
        Math.ceil((anchor.current.expires - anchor.current.server) / 1000),
      ),
    );
    if (data.result) {
      clearTimeout(saveTimer.current);
      draft.current = data.answers;
      setAnswers(data.answers);
      clearDraft();
      ack.current = generation.current;
      setStatus("saved");
      setConflict(null);
      blocked.current = false;
    }
  }
  async function sync() {
    const data = await getMockAttempt(id, controller.current?.signal);
    if (!alive.current || outdated(data)) return;
    if (!data.result && data.revision > version.current && !saving.current) {
      if (generation.current > ack.current) {
        blocked.current = true;
        setConflict(data);
      } else {
        version.current = data.revision;
        draft.current = data.answers;
        setAnswers(data.answers);
      }
    }
    receive(data);
  }
  function save() {
    const run = queue.current
      .catch(() => {})
      .then(async () => {
        if (
          !alive.current ||
          current.current?.result ||
          generation.current <= ack.current
        )
          return;
        if (blocked.current)
          throw new ApiError(
            409,
            "MOCK_ANSWER_CONFLICT",
            "Conflicting saved answers",
          );
      const stageAtSave=current.current?.adaptive?.currentStage;
      const token = generation.current,
          snapshot = { ...draft.current };
        saving.current = true;
        setStatus("saving");
        try {
          const result = await saveMockAnswers(
            id,
            { answers: snapshot, expectedRevision: version.current },
            controller.current?.signal,
          );
          if (!alive.current) return;
        if(current.current?.adaptive?.currentStage!==stageAtSave)return;
        version.current = result.revision;
          ack.current = token;
          setStatus(generation.current === token ? "saved" : "pending");
          setError(null);
          storeDraft();
        } catch (cause) {
          if (alive.current && (cause as Error).name !== "AbortError") {
            setStatus("pending");
            setError(cause as Error);
            if ((cause as ApiError).code === "MOCK_ANSWER_CONFLICT") {
              blocked.current = true;
              const remote = await getMockAttempt(
                id,
                controller.current?.signal,
              );
              if (alive.current) {
                setConflict(remote);
                receive(remote);
              }
            }
            if ((cause as ApiError).code === "MOCK_ATTEMPT_EXPIRED")
              await sync();
          }
          throw cause;
        } finally {
          saving.current = false;
        }
      });
    queue.current = run;
    return run;
  }
  function edit(questionId: string, value: string) {
    if (current.current?.result || busy) return;
    draft.current = { ...draft.current, [questionId]: value };
    generation.current++;
    setAnswers(draft.current);
    setStatus("pending");
    setError(null);
    storeDraft();
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void save().catch(() => {});
    }, 500);
  }
  async function submit() {
    if (busy || current.current?.result) return;
    setBusy(true);
    setError(null);
    clearTimeout(saveTimer.current);
    try {
      await save();
      if (current.current?.result) return;
      await submitMockExam(
        id,
        {
          requestId: crypto.randomUUID(),
          answers: draft.current,
          expectedRevision: version.current,
        },
        controller.current?.signal,
      );
      await sync();
    } catch (cause) {
      if (alive.current && (cause as Error).name !== "AbortError")
        setError(cause as Error);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function advance(){
    if(busy||current.current?.result||!current.current?.adaptive)return;
    const intendedStage=current.current.adaptive.currentStage;
    setBusy(true);setError(null);clearTimeout(saveTimer.current);
    try{
      await save();const attempt=current.current;if(!attempt?.adaptive||attempt.result)return;
      if(attempt.adaptive.currentStage!==intendedStage)return;
      if(advanceIntent.current &&
        (advanceIntent.current.expectedStage!==intendedStage ||
          advanceIntent.current.expectedRevision!==version.current))advanceIntent.current=null;
      advanceIntent.current??={requestId:crypto.randomUUID(),expectedStage:attempt.adaptive.currentStage,expectedRevision:version.current};
      const data=await advanceMockStage(id,advanceIntent.current,controller.current?.signal);
      if(alive.current){advanceIntent.current=null;receive(data);}
    }catch(cause){if(alive.current&&(cause as Error).name!=='AbortError'){setError(cause as Error);if((cause as ApiError).code==='MOCK_STAGE_CONFLICT')await sync().catch(error=>setError(error));}}
    finally{if(alive.current)setBusy(false);}
  }
  function resolveConflict(keep: boolean) {
    if (!conflict) return;
    version.current = conflict.revision;
    blocked.current = false;
    setConflict(null);
    setError(null);
    if (keep) {
      generation.current++;
      storeDraft();
      void save().catch(() => {});
    } else {
      draft.current = conflict.answers;
      setAnswers(conflict.answers);
      ack.current = generation.current;
      setStatus("saved");
      storeDraft();
    }
  }
  useEffect(() => {
    alive.current = true;
    controller.current = new AbortController();
    let checking = false;
    void getMockAttempt(id, controller.current.signal)
      .then((data) => {
        if (!alive.current) return;
        version.current = data.revision;
        draft.current = data.answers;
        if (!data.result) {
          try {
            const raw = sessionStorage.getItem(storageKey),
              local = raw ? JSON.parse(raw) : null;
            if (
              local &&
              typeof local.answers === "object" &&
              local.answers &&
              !Array.isArray(local.answers)
            ) {
              const activeIds = new Set([...data.questions, ...data.subjectiveTasks].map(item => item.id));
              const validStage = local.stage === undefined || local.stage === (data.adaptive?.currentStage ?? null);
              const validAnswers = Object.entries(local.answers).every(([key,value]) => activeIds.has(key) && typeof value === 'string');
              if (!validStage || !validAnswers) {
                clearDraft();
                if (data.adaptive) setStageMoved(true);
              } else {
              draft.current = local.answers;
              if (
                JSON.stringify(local.answers) !== JSON.stringify(data.answers)
              ) {
                generation.current++;
                setStatus("pending");
                if (local.revision !== data.revision) {
                  blocked.current = true;
                  setConflict(data);
                }
              }
              }
            }
          } catch {
            setLocalUnavailable(true);
          }
        }
        setAnswers(draft.current);
        receive(data);
        if (generation.current > ack.current && !blocked.current)
          void save().catch(() => {});
      })
      .catch((cause) => {
        if (alive.current && cause.name !== "AbortError") setError(cause);
      });
    const timer = setInterval(() => {
      if (!current.current || current.current.result) return;
      const remaining = Math.max(
        0,
        Math.ceil(
          (anchor.current.expires -
            anchor.current.server -
            (performance.now() - anchor.current.received)) /
            1000,
        ),
      );
      setLeft(remaining);
      if (remaining === 0 && !checking) {
        checking = true;
        void sync()
          .catch((cause) => {
            if (alive.current && cause.name !== "AbortError") setError(cause);
          })
          .finally(() => {
            checking = false;
          });
      }
    }, 250);
    const poll = setInterval(() => {
      if (current.current && !current.current.result && !checking) {
        checking = true;
        void sync()
          .catch((cause) => {
            if (alive.current && cause.name !== "AbortError") setError(cause);
          })
          .finally(() => {
            checking = false;
          });
      }
    }, 5000);
    const warn = (event: BeforeUnloadEvent) => {
      if (generation.current > ack.current && !current.current?.result) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      alive.current = false;
      controller.current?.abort();
      clearInterval(timer);
      clearInterval(poll);
      clearTimeout(saveTimer.current);
      window.removeEventListener("beforeunload", warn);
    };
  }, [id, userId]);
  return {
    attempt,
    answers,
    error,
    status,
    left,
    busy,
    conflict,
    localUnavailable,
    edit,
    save,
    submit,
    resolveConflict,
    retry: sync,
    advance,stageMoved,
  };
}
