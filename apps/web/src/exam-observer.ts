import type { ObservationBatch } from "../../../packages/contracts/exam-observation.js";
import { createExamOutbox, examOutboxPrefix } from "./exam-outbox.js";

interface Options {
  ownerId: string;
  resourceId: string;
  prefix: "attempts" | "matches";
  questionIds: string[];
  initialQuestionId?: string;
  storage: Pick<
    Storage,
    "length" | "key" | "getItem" | "setItem" | "removeItem"
  >;
  document: EventTarget & {
    visibilityState: string;
    fullscreenElement: unknown;
    documentElement: unknown;
  };
  transport: {
    claim(epoch: string, signal: AbortSignal): Promise<unknown>;
    append(batch: ObservationBatch, signal: AbortSignal): Promise<unknown>;
  };
  onUpdate?: (value: unknown) => void;
  onError?: (error: unknown) => void;
  now?: () => number;
  uuid?: () => string;
}
const code = (error: unknown) =>
  error && typeof error === "object" && "code" in error
    ? String(error.code)
    : "";

export function createExamObserver(options: Options) {
  const now = options.now ?? (() => performance.now()),
    uuid = options.uuid ?? (() => crypto.randomUUID());
  const lifecycle = new AbortController();
  let epoch = uuid(),
    box: ReturnType<typeof createExamOutbox> | null = null;
  let question = options.initialQuestionId,
    visible = false,
    fullscreen = false,
    lastHeartbeat = 0;
  let disposed = false,
    closing = false,
    halted = false,
    started = false,
    recovered = false;
  let flight: Promise<void> | null = null;
  const signal = () =>
    AbortSignal.any([lifecycle.signal, AbortSignal.timeout(5000)]);
  async function send(batch: ObservationBatch, target: AbortSignal) {
    const result = await options.transport.append(batch, target);
    if (
      !result ||
      typeof result !== "object" ||
      !("sessionEpoch" in result) ||
      result.sessionEpoch !== batch.sessionEpoch ||
      !("acknowledged" in result) ||
      JSON.stringify(result.acknowledged) !==
        JSON.stringify(batch.events.map((e) => e.sequence))
    )
      throw Object.assign(Error("Invalid observation acknowledgement"), {code:"OBSERVATION_INVALID_ACK"});
    if (!disposed) options.onUpdate?.(result);
  }
  async function drain(
    targetBox: ReturnType<typeof createExamOutbox>,
    target: AbortSignal,
  ) {
    if (!targetBox.pendingCount && !targetBox.peek().reportedDroppedThrough)
      return;
    for (let i = 0; i < 13; i++) {
      if (target.aborted) return;
      await targetBox.flush((batch) => send(batch, target));
      if (!targetBox.pendingCount) return;
    }
  }
  async function recover() {
    if (recovered) return;
    recovered = true;
    const prefix = examOutboxPrefix(
        options.ownerId,
        options.prefix,
        options.resourceId,
      ),
      keys: string[] = [];
    try {
      for (
        let i = 0;
        i < Math.min(options.storage.length, 1000) && keys.length < 16;
        i++
      ) {
        const key = options.storage.key(i);
        if (key?.startsWith(prefix) && key !== prefix + epoch) keys.push(key);
      }
    } catch {
      return;
    }
    for (const key of keys) {
      if (disposed) return;
      const old = createExamOutbox({
        ...options,
        sessionEpoch: key.slice(prefix.length),
        storedEvents: 0,
        now,
        uuid,
      });
      if (!old.restored) continue;
      try {
        await drain(old, signal());
        old.clear();
      } catch (error) {
        if (
          [
            "ATTEMPT_NOT_FOUND",
            "OBSERVATION_CLOSED",
            "OBSERVATION_RETAINED",
            "OBSERVATION_EPOCH_ENDED",
          ].includes(code(error))
        )
          old.clear();
        else recovered = false;
      }
    }
  }
  const visibility = () => {
    if (!box || disposed || closing || halted) return;
    const next = options.document.visibilityState === "visible";
    if (next !== visible) {
      visible = next;
      box.record(visible ? "visible" : "hidden");
      void tick().catch(() => {});
    }
  };
  const fullscreenChange = () => {
    if (!box || disposed || closing || halted) return;
    const next =
      options.document.fullscreenElement === options.document.documentElement;
    if (next !== fullscreen) {
      fullscreen = next;
      box.record(fullscreen ? "fullscreen-enter" : "fullscreen-exit");
    }
  };
  function tick(): Promise<void> {
    if (disposed || closing || halted) return Promise.resolve();
    if (flight) return flight;
    flight = (async () => {
      await recover();
      if (disposed || closing) return;
      const lease = await options.transport.claim(epoch, signal());
      if (disposed || closing) return;
      if (
        !lease ||
        typeof lease !== "object" ||
        !("sessionEpoch" in lease) ||
        lease.sessionEpoch !== epoch ||
        !("resourceId" in lease) ||
        lease.resourceId !== options.resourceId ||
        !("storedEvents" in lease) ||
        typeof lease.storedEvents !== "number"
      )
        throw Object.assign(Error("Invalid observation lease"), {code:"OBSERVATION_INVALID_ACK"});
      options.onUpdate?.(lease);
      if (!box) {
        box = createExamOutbox({
          ...options,
          sessionEpoch: epoch,
          storedEvents: lease.storedEvents,
          now,
          uuid,
        });
        visible = options.document.visibilityState === "visible";
        fullscreen =
          options.document.fullscreenElement ===
          options.document.documentElement;
        box.record(visible ? "visible" : "hidden");
        box.record(fullscreen ? "fullscreen-enter" : "gap");
        if (question) box.record("question-enter", question);
        lastHeartbeat = now();
      } else if (now() - lastHeartbeat >= 60000) {
        box.record("heartbeat");
        lastHeartbeat = now();
      }
      await drain(box, signal());
    })()
      .catch((error) => {
        if (code(error) === "OBSERVATION_RETAINED") box?.clear();
        if (["OBSERVATION_EPOCH_ENDED"].includes(code(error))) {
          box?.close();
          box = null;
          epoch = uuid();
        } else if (
          [
            "OBSERVATIONS_UNAVAILABLE",
            "OBSERVATION_RETAINED",
            "OBSERVATION_CLOSED",
            "ATTEMPT_NOT_FOUND",
            "UNAUTHORIZED",
            "FORBIDDEN",
            "OBSERVATION_LIMIT",
            "OBSERVATION_INVALID_ACK",
          ].includes(code(error))
        )
          halted = true;
        if (!disposed) options.onError?.(error);
        throw error;
      })
      .finally(() => {
        flight = null;
      });
    return flight;
  }
  return {
    start() {
      if (disposed) return Promise.resolve();
      if (!started) {
        started = true;
        options.document.addEventListener("visibilitychange", visibility);
        options.document.addEventListener("fullscreenchange", fullscreenChange);
      }
      return tick();
    },
    tick,
    setQuestion(next?: string) {
      if (next && !options.questionIds.includes(next))
        throw Error("Unknown examination question");
      if (question === next) return;
      if (box && !disposed && !closing && !halted) {
        if (question) box.record("question-leave", question);
        if (next) box.record("question-enter", next);
      }
      question = next;
    },
    async finish(budgetMs = 800) {
      closing = true;
      box?.close();
      if (!box || disposed || halted) return !box?.pendingCount;
      const budget = new AbortController();
      const timeout = setTimeout(
        () => budget.abort(),
        Math.min(800, Math.max(1, budgetMs)),
      );
      const target = AbortSignal.any([lifecycle.signal, budget.signal]);
      try {
        await Promise.race([
          drain(box, target).catch(() => {}),
          new Promise<void>((resolve) =>
            target.addEventListener("abort", () => resolve(), { once: true }),
          ),
        ]);
      } finally {
        clearTimeout(timeout);
        budget.abort();
      }
      return box.pendingCount === 0;
    },
    resume() {
      if (disposed) return;
      if (box && !box.pendingCount) box.clear();
      box = null;
      epoch = uuid();
      closing = false;
      halted = false;
    },
    dispose(discard = false) {
      if (discard) box?.clear();
      else box?.close();
      disposed = true;
      lifecycle.abort();
      options.document.removeEventListener("visibilitychange", visibility);
      options.document.removeEventListener(
        "fullscreenchange",
        fullscreenChange,
      );
    },
  };
}
