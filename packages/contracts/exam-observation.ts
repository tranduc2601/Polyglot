import type { ExamIntegrity, Grade } from "./index.js";

export interface ObservationAppendAck {
  sessionEpoch: string;
  acknowledged: number[];
  integrity?: ExamIntegrity;
  result?: Grade;
}

export const OBSERVATION_LIMITS = Object.freeze({
  maxBatchBytes: 16 * 1024,
  maxBatchEvents: 20,
  maxAttemptEvents: 256,
  maxAttemptEpochs: 16,
  maxReportedDropped: 1_000_000,
  leaseSeconds: 30,
  flushIntervalMs: 10_000,
});
export type ObservationKind =
  | "question-enter"
  | "question-leave"
  | "visible"
  | "hidden"
  | "fullscreen-enter"
  | "fullscreen-exit"
  | "heartbeat"
  | "gap"
  | "session-end";
export interface ExamObservation {
  eventId: string;
  sequence: number;
  kind: ObservationKind;
  elapsedMs: number;
  questionId?: string;
}
export interface ObservationBatch {
  sessionEpoch: string;
  events: ExamObservation[];
  reportedDroppedThrough: number;
}
export interface ObservationEpoch {
  sessionEpoch: string;
  /** Server-selected elapsed window: epoch start through min(now, lease end, attempt expiry). */
  windowMs: number;
  events: ExamObservation[];
  droppedEvents: number;
  takeover: boolean;
  clockClamped?: boolean;
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const kinds = new Set<ObservationKind>([
  "question-enter",
  "question-leave",
  "visible",
  "hidden",
  "fullscreen-enter",
  "fullscreen-exit",
  "heartbeat",
  "gap",
  "session-end",
]);
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, allowed: string[]) =>
  Object.keys(value).every((key) => allowed.includes(key));
const integer = (value: unknown, max: number, min = 0): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= min &&
  value <= max;

export function validObservationBatch(
  value: unknown,
  questionIds: readonly string[],
): value is ObservationBatch {
  try {
    if (
      new TextEncoder().encode(JSON.stringify(value)).byteLength >
      OBSERVATION_LIMITS.maxBatchBytes
    )
      return false;
  } catch {
    return false;
  }
  if (
    !record(value) ||
    !keys(value, ["sessionEpoch", "events", "reportedDroppedThrough"]) ||
    typeof value.sessionEpoch !== "string" ||
    !uuid.test(value.sessionEpoch) ||
    !Array.isArray(value.events) ||
    value.events.length > OBSERVATION_LIMITS.maxBatchEvents ||
    !integer(
      value.reportedDroppedThrough,
      OBSERVATION_LIMITS.maxReportedDropped,
    )
  )
    return false;
  const known = new Set(questionIds);
  return value.events.every((event) => {
    if (
      !record(event) ||
      !keys(event, [
        "eventId",
        "sequence",
        "kind",
        "elapsedMs",
        "questionId",
      ]) ||
      typeof event.eventId !== "string" ||
      !uuid.test(event.eventId) ||
      !integer(event.sequence, 1_000_000, 1) ||
      !integer(event.elapsedMs, 86_400_000) ||
      !kinds.has(event.kind as ObservationKind)
    )
      return false;
    const scoped =
      event.kind === "question-enter" || event.kind === "question-leave";
    return scoped
      ? typeof event.questionId === "string" &&
          event.questionId.length <= 100 &&
          known.has(event.questionId)
      : !("questionId" in event);
  });
}

export function summarizeObservations(
  questionIds: readonly string[],
  answeredIds: readonly string[],
  epochs: readonly ObservationEpoch[],
) {
  const known = new Set(questionIds),
    answered = new Set(answeredIds);
  if (
    known.size !== questionIds.length ||
    [...answered].some((id) => !known.has(id))
  )
    throw Error("Invalid observation question scope");
  const active = new Map<string, number>(),
    closed = new Set<string>(),
    flags = new Set<string>();
  let activeVisibleMs = 0,
    observedWallMs = 0,
    hiddenEpisodes = 0,
    fullscreenExits = 0,
    eventCount = 0,
    droppedEvents = 0;
  const epochIds = new Set<string>();
  for (const epoch of epochs) {
    if (
      !uuid.test(epoch.sessionEpoch) ||
      epochIds.has(epoch.sessionEpoch) ||
      !integer(epoch.windowMs, 86_400_000) ||
      !integer(epoch.droppedEvents, OBSERVATION_LIMITS.maxReportedDropped)
    )
      throw Error("Invalid observation epoch window");
    epochIds.add(epoch.sessionEpoch);
    droppedEvents += epoch.droppedEvents;
    if (epoch.droppedEvents) flags.add("dropped-events");
    if (epoch.takeover) flags.add("writer-takeover");
    if (epoch.clockClamped) flags.add("clock-clamped");
    const ordered = new Map<number, ExamObservation>();
    for (const event of epoch.events) {
      if (
        !validObservationBatch(
          {
            sessionEpoch: epoch.sessionEpoch,
            events: [event],
            reportedDroppedThrough: 0,
          },
          questionIds,
        )
      )
        throw Error("Invalid stored observation");
      const previous = ordered.get(event.sequence);
      const identity = (item: ExamObservation) =>
        JSON.stringify([
          item.eventId,
          item.sequence,
          item.kind,
          item.elapsedMs,
          item.questionId ?? null,
        ]);
      if (previous && identity(previous) !== identity(event))
        throw Error("Conflicting observation sequence");
      ordered.set(event.sequence, event);
    }
    eventCount += ordered.size;
    if (eventCount > OBSERVATION_LIMITS.maxAttemptEvents)
      throw Error("Observation attempt quota exceeded");
    let current: string | null = null,
      visible: boolean | null = null,
      fullscreen: boolean | null = null;
    let sequence = 0,
      lastMs = 0,
      firstMs: number | null = null,
      ended = false;
    for (const event of [...ordered.values()].sort(
      (a, b) => a.sequence - b.sequence,
    )) {
      if (ended) {
        flags.add("events-after-end");
        continue;
      }
      let elapsed = Math.min(event.elapsedMs, epoch.windowMs);
      if (elapsed !== event.elapsedMs) flags.add("clock-clamped");
      if (elapsed < lastMs) {
        flags.add("nonmonotonic-clock");
        elapsed = lastMs;
      }
      if (event.sequence !== sequence + 1) {
        flags.add("missing-sequence");
        current = null;
        visible = null;
      }
      if (firstMs === null) firstMs = elapsed;
      if (current && visible === true) {
        const delta = elapsed - lastMs;
        active.set(current, (active.get(current) ?? 0) + delta);
        activeVisibleMs += delta;
      }
      switch (event.kind) {
        case "visible":
          visible = true;
          break;
        case "hidden":
          if (visible !== false) hiddenEpisodes++;
          visible = false;
          break;
        case "fullscreen-enter":
          fullscreen = true;
          break;
        case "fullscreen-exit":
          if (fullscreen !== false) fullscreenExits++;
          fullscreen = false;
          break;
        case "question-enter":
          if (current) flags.add("missing-question-leave");
          if (visible === null) flags.add("missing-visibility");
          current = event.questionId!;
          if (!active.has(current)) active.set(current, 0);
          break;
        case "question-leave":
          if (current !== event.questionId)
            flags.add("unmatched-question-leave");
          else closed.add(current);
          current = null;
          break;
        case "gap":
          flags.add("reported-gap");
          current = null;
          visible = null;
          break;
        case "session-end":
          if (current) closed.add(current);
          current = null;
          ended = true;
          break;
        case "heartbeat":
          break;
      }
      sequence = event.sequence;
      lastMs = elapsed;
    }
    if (current || !ended) flags.add("incomplete-epoch");
    observedWallMs += firstMs === null ? 0 : lastMs - firstMs;
  }
  if (!epochs.length) flags.add("missing-observations");
  const questions = questionIds.map((questionId) => ({
    questionId,
    activeMs: active.get(questionId) ?? null,
    reliable:
      flags.size === 0 && active.has(questionId) && closed.has(questionId),
  }));
  const completeAnswered =
    answered.size > 0 &&
    questions
      .filter((q) => answered.has(q.questionId))
      .every((q) => q.reliable);
  if (
    [...answered].some(
      (id) => !questions.find((q) => q.questionId === id)!.reliable,
    )
  )
    flags.add("incomplete-answered-timing");
  return {
    assurance: "client-reported" as const,
    quality: flags.size ? ("partial" as const) : ("observed-estimate" as const),
    questions,
    activeVisibleMs,
    observedWallMs,
    hiddenEpisodes,
    fullscreenExits,
    eventCount,
    droppedEvents,
    meanAnswerMs: completeAnswered
      ? questions
          .filter((q) => answered.has(q.questionId))
          .reduce((sum, q) => sum + q.activeMs!, 0) / answered.size
      : null,
    flags: [...flags].sort(),
  };
}
