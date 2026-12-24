import {
  OBSERVATION_LIMITS,
  validObservationBatch,
  type ExamObservation,
  type ObservationBatch,
  type ObservationKind,
} from "../../../packages/contracts/exam-observation.js";

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;
interface Options {
  ownerId: string;
  resourceId: string;
  prefix: "attempts" | "matches";
  sessionEpoch: string;
  questionIds: string[];
  storedEvents: number;
  storage: Storage;
  now?: () => number;
  uuid?: () => string;
}
interface Snapshot {
  version: 1;
  ownerId: string;
  resourceId: string;
  prefix: string;
  sessionEpoch: string;
  questionIds: string[];
  events: ExamObservation[];
  nextSequence: number;
  spent: number;
  dropped: number;
  lastElapsed: number;
}
export const examOutboxPrefix = (
  ownerId: string,
  prefix: string,
  resourceId: string,
) =>
  `polyglot.exam-observation.${encodeURIComponent(ownerId)}.${prefix}.${resourceId}.`;

export function discardAccountObservations(
  storage: Pick<globalThis.Storage, "length" | "key" | "removeItem">,
  ownerId: string,
) {
  const prefix = `polyglot.exam-observation.${encodeURIComponent(ownerId)}.`;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(prefix)) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch {
    /* Storage can be disabled without affecting accepted answers. */
  }
}

export function createExamOutbox(options: Options) {
  if (
    !Number.isInteger(options.storedEvents) ||
    options.storedEvents < 0 ||
    options.storedEvents > OBSERVATION_LIMITS.maxAttemptEvents
  )
    throw Error("Invalid server observation capacity");
  const { ownerId, resourceId, prefix, sessionEpoch, questionIds, storage } =
    options;
  const key = examOutboxPrefix(ownerId, prefix, resourceId) + sessionEpoch;
  const now = options.now ?? (() => performance.now()),
    uuid = options.uuid ?? (() => crypto.randomUUID());
  const anchor = now(),
    budget = Math.max(
      0,
      OBSERVATION_LIMITS.maxAttemptEvents - options.storedEvents,
    );
  let events: ExamObservation[] = [],
    nextSequence = 1,
    spent = 0,
    dropped = 0,
    lastElapsed = 0;
  let restored = false,
    sealed = false,
    storageFailed = false,
    discarded = false;
  let flight: Promise<void> | null = null;
  const packet = (items: ExamObservation[]): ObservationBatch => ({
    sessionEpoch,
    events: structuredClone(items),
    reportedDroppedThrough: dropped,
  });
  function persist() {
    if (discarded) return;
    const snapshot: Snapshot = {
      version: 1,
      ownerId,
      resourceId,
      prefix,
      sessionEpoch,
      questionIds,
      events,
      nextSequence,
      spent,
      dropped,
      lastElapsed,
    };
    try {
      storage.setItem(key, JSON.stringify(snapshot));
    } catch {
      storageFailed = true;
    }
  }
  try {
    const raw = storage.getItem(key);
    if (raw) {
      if (new TextEncoder().encode(raw).length > 96 * 1024)
        throw Error("Oversized observation outbox");
      const snapshot = JSON.parse(raw) as Snapshot;
      const allowed = new Set([
        "version",
        "ownerId",
        "resourceId",
        "prefix",
        "sessionEpoch",
        "questionIds",
        "events",
        "nextSequence",
        "spent",
        "dropped",
        "lastElapsed",
      ]);
      if (
        Object.keys(snapshot).some((k) => !allowed.has(k)) ||
        snapshot.version !== 1 ||
        snapshot.ownerId !== ownerId ||
        snapshot.resourceId !== resourceId ||
        snapshot.prefix !== prefix ||
        snapshot.sessionEpoch !== sessionEpoch ||
        JSON.stringify(snapshot.questionIds) !== JSON.stringify(questionIds) ||
        !Array.isArray(snapshot.events) ||
        snapshot.events.length > 256 ||
        !Number.isInteger(snapshot.nextSequence) ||
        snapshot.nextSequence < 1 ||
        snapshot.nextSequence > 1000001 ||
        !Number.isInteger(snapshot.spent) ||
        snapshot.spent < snapshot.events.length ||
        snapshot.spent > 256 ||
        !Number.isInteger(snapshot.dropped) ||
        snapshot.dropped < 0 ||
        snapshot.dropped > 1000000 ||
        !Number.isInteger(snapshot.lastElapsed) ||
        snapshot.lastElapsed < 0 ||
        snapshot.lastElapsed > 86400000
      )
        throw Error("Invalid observation outbox");
      for (let i = 0; i < snapshot.events.length; i += 20)
        if (
          !validObservationBatch(
            {
              sessionEpoch,
              events: snapshot.events.slice(i, i + 20),
              reportedDroppedThrough: snapshot.dropped,
            },
            questionIds,
          )
        )
          throw Error("Invalid observation event");
      if (
        new Set(snapshot.events.map((e) => e.eventId)).size !==
          snapshot.events.length ||
        snapshot.events.some(
          (e, i) =>
            e.sequence >= snapshot.nextSequence ||
            (i > 0 && e.sequence <= snapshot.events[i - 1]!.sequence),
        )
      )
        throw Error("Invalid observation order");
      ({ events, nextSequence, spent, dropped, lastElapsed } = snapshot);
      restored = true;
      sealed = true;
    }
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      storageFailed = true;
    }
  }
  function record(kind: ObservationKind, questionId?: string) {
    if (sealed) return;
    const elapsedMs = Math.floor(now() - anchor);
    const event = {
      eventId: uuid(),
      sequence: Math.min(nextSequence, 1000000),
      kind,
      elapsedMs,
      ...(questionId === undefined ? {} : { questionId }),
    };
    if (
      !validObservationBatch(
        packet([{ ...event, elapsedMs: lastElapsed }]),
        questionIds,
      )
    )
      throw Error("Invalid observation event");
    nextSequence = Math.min(1000001, nextSequence + 1);
    if (
      spent >= budget ||
      event.sequence === 1000000 ||
      !Number.isInteger(elapsedMs) ||
      elapsedMs > 86400000 ||
      elapsedMs < lastElapsed
    )
      dropped = Math.min(1000000, dropped + 1);
    else {
      events.push(event);
      spent++;
      lastElapsed = elapsedMs;
    }
    persist();
  }
  const peek = () => packet(events.slice(0, OBSERVATION_LIMITS.maxBatchEvents));
  function acknowledge(batch: ObservationBatch) {
    if (discarded) return;
    if (batch.sessionEpoch !== sessionEpoch)
      throw Error("Foreign observation acknowledgement");
    const acknowledged = new Map(
      batch.events.map((e) => [e.eventId, JSON.stringify(e)]),
    );
    events = events.filter(
      (e) => acknowledged.get(e.eventId) !== JSON.stringify(e),
    );
    persist();
  }
  return {
    key,
    restored,
    record,
    peek,
    acknowledge,
    get pendingCount() {
      return events.length;
    },
    get storageFailed() {
      return storageFailed;
    },
    close() {
      if (!sealed) {
        record("session-end");
        sealed = true;
      }
    },
    clear() {
      discarded = true;
      sealed = true;
      events = [];
      try {
        storage.removeItem(key);
      } catch {
        storageFailed = true;
      }
    },
    flush(send: (batch: ObservationBatch) => Promise<unknown>) {
      if (discarded) return Promise.resolve();
      if (flight) return flight;
      const batch = peek();
      flight = (async () => {
        await send(batch);
        acknowledge(batch);
      })().finally(() => {
        flight = null;
      });
      return flight;
    },
  };
}
