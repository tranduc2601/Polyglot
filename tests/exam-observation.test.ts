import test from "node:test";
import assert from "node:assert/strict";

async function core() {
  const module =
    await import("../packages/contracts/exam-observation.js").catch(() => null);
  assert.equal(
    typeof module?.summarizeObservations,
    "function",
    "A shared scope-bounded observation reducer is required",
  );
  assert.equal(
    typeof module?.validObservationBatch,
    "function",
    "A strict privacy-preserving batch contract is required",
  );
  return module!;
}
const uuid = (i: number) =>
  `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const kinds = [
  "visible",
  "question-enter",
  "question-leave",
  "question-enter",
  "hidden",
  "visible",
  "question-leave",
  "question-enter",
  "question-leave",
  "session-end",
] as const;
const times = [0, 0, 500, 500, 700, 1700, 2000, 2000, 2300, 2300];
const questions = [
  undefined,
  "q1",
  "q1",
  "q2",
  undefined,
  undefined,
  "q2",
  "q1",
  "q1",
  undefined,
];
const events = () =>
  kinds.map((kind, i) => ({
    eventId: uuid(i + 1),
    sequence: i + 1,
    kind,
    elapsedMs: times[i]!,
    ...(questions[i] ? { questionId: questions[i] } : {}),
  }));
const epoch = (list = events(), windowMs = 10000) => ({
  sessionEpoch: uuid(100),
  windowMs,
  events: list,
  droppedEvents: 0,
  takeover: false,
});

test("observation timing counts visible revisits, separates walltime and averages only server-answered questions", async () => {
  const { summarizeObservations } = await core();
  const summary = summarizeObservations(
    ["q1", "q2", "q3"],
    ["q1", "q2"],
    [epoch()],
  );
  assert.deepEqual(summary.questions, [
    { questionId: "q1", activeMs: 800, reliable: true },
    { questionId: "q2", activeMs: 500, reliable: true },
    { questionId: "q3", activeMs: null, reliable: false },
  ]);
  assert.equal(summary.meanAnswerMs, 650);
  assert.equal(summary.observedWallMs, 2300);
  assert.equal(summary.activeVisibleMs, 1300);
  assert.equal(summary.hiddenEpisodes, 1);
  assert.equal(summary.quality, "observed-estimate");
  assert.equal(summary.assurance, "client-reported");
});
test("observation reordering and exact retransmission do not add time or events", async () => {
  const { summarizeObservations } = await core();
  const input = events(),
    copy = structuredClone(input);
  assert.deepEqual(
    summarizeObservations(
      ["q1", "q2"],
      ["q1", "q2"],
      [epoch([...input].reverse().concat(input[2]!))],
    ),
    summarizeObservations(["q1", "q2"], ["q1", "q2"], [epoch(input)]),
  );
  assert.deepEqual(input, copy);
});
test("missing intervals, missing visibility, dropped events, takeover and unobserved answered questions never advertise reliable zeroes or a false mean", async () => {
  const { summarizeObservations } = await core();
  for (const input of [
    [epoch(events().filter((e) => e.sequence !== 5))],
    [epoch(events().filter((e) => e.kind !== "visible"))],
    [{ ...epoch(), droppedEvents: 3 }],
    [{ ...epoch(), takeover: true }],
    [],
  ]) {
    const summary = summarizeObservations(
      ["q1", "q2", "q3"],
      ["q1", "q2", "q3"],
      input,
    );
    assert.equal(summary.meanAnswerMs, null);
    assert.equal(summary.questions[2]!.activeMs, null);
    assert.equal(summary.quality, "partial");
  }
});
test("server epoch/deadline window clamps untrusted monotonic values and marks estimates partial", async () => {
  const { summarizeObservations } = await core();
  const summary = summarizeObservations(
    ["q1", "q2"],
    ["q1", "q2"],
    [epoch(events(), 1000)],
  );
  assert.ok(summary.activeVisibleMs <= 1000);
  assert.ok(summary.observedWallMs <= 1000);
  assert.equal(summary.quality, "partial");
  assert.equal(summary.meanAnswerMs, null);
  assert.ok(summary.flags.includes("clock-clamped"));
});

test("fullscreen and visibility episodes are debounced without pausing deadline or counting a fullscreen exit as hidden time", async () => {
  const { summarizeObservations } = await core();
  const list = [
    { kind: "visible", elapsedMs: 0 },
    { kind: "fullscreen-enter", elapsedMs: 0 },
    { kind: "question-enter", elapsedMs: 0, questionId: "q1" },
    { kind: "fullscreen-exit", elapsedMs: 100 },
    { kind: "fullscreen-exit", elapsedMs: 100 },
    { kind: "hidden", elapsedMs: 200 },
    { kind: "hidden", elapsedMs: 200 },
    { kind: "visible", elapsedMs: 500 },
    { kind: "question-leave", elapsedMs: 600, questionId: "q1" },
    { kind: "session-end", elapsedMs: 600 },
  ].map((e, i) => ({ ...e, eventId: uuid(i + 1), sequence: i + 1 }));
  const summary = summarizeObservations(
    ["q1"],
    ["q1"],
    [
      {
        ...epoch(),
        events: list as Parameters<
          typeof summarizeObservations
        >[2][number]["events"],
      },
    ],
  );
  assert.equal(summary.hiddenEpisodes, 1);
  assert.equal(summary.fullscreenExits, 1);
  assert.equal(summary.observedWallMs, 600);
  assert.equal(summary.questions[0]!.activeMs, 300);
  assert.equal(summary.meanAnswerMs, 300);
});

test("attempt storage cap spans every epoch and exact retries are deduplicated before that cap", async () => {
  const { summarizeObservations } = await core();
  const list = Array.from({ length: 256 }, (_, i) => ({
    eventId: uuid(i + 1),
    sequence: i + 1,
    kind: i === 255 ? ("session-end" as const) : ("heartbeat" as const),
    elapsedMs: i,
  }));
  assert.equal(
    summarizeObservations([], [], [{ ...epoch(), events: list.concat(list) }])
      .eventCount,
    256,
  );
  assert.throws(
    () =>
      summarizeObservations(
        [],
        [],
        [
          { ...epoch(), events: list },
          {
            ...epoch(),
            sessionEpoch: uuid(101),
            events: [{ ...list[0]!, kind: "session-end" }],
          },
        ],
      ),
    /quota/i,
  );
  assert.throws(
    () => summarizeObservations(["q1", "q2"], [], [epoch(), epoch()]),
    /epoch/i,
  );
});
test("an impossible sequence collision is rejected instead of silently choosing a conflicting observation", async () => {
  const { summarizeObservations } = await core();
  assert.throws(
    () =>
      summarizeObservations(
        ["q1", "q2"],
        ["q1"],
        [epoch([...events(), { ...events()[1]!, elapsedMs: 400 }])],
      ),
    /conflict/i,
  );
});
test("observation batch strictly bounds size and privacy fields without capturing typed answers, clipboard, URLs or unknown questions", async () => {
  const { validObservationBatch } = await core();
  const valid = {
    sessionEpoch: uuid(100),
    events: events(),
    reportedDroppedThrough: 0,
  };
  assert.equal(validObservationBatch(valid, ["q1", "q2"]), true);
  for (const change of [
    {
      ...valid,
      events: Array.from({ length: 21 }, (_, i) => ({
        ...events()[0]!,
        eventId: uuid(i + 1),
        sequence: i + 1,
      })),
    },
    { ...valid, events: [{ ...events()[1]!, answer: "private typed text" }] },
    {
      ...valid,
      events: [{ ...events()[1]!, questionId: "other-owner-question" }],
    },
    { ...valid, events: [{ ...events()[1]!, elapsedMs: Number.NaN }] },
    { ...valid, events: [{ ...events()[1]!, kind: "blur" }] },
    { ...valid, clipboard: "secret" },
    { ...valid, url: "https://private.invalid" },
    { ...valid, events: [{ ...events()[1]!, questionId: "x".repeat(17000) }] },
  ])
    assert.equal(validObservationBatch(change, ["q1", "q2"]), false);
  assert.equal(
    validObservationBatch(
      { ...valid, events: [], reportedDroppedThrough: 256 },
      ["q1", "q2"],
    ),
    true,
  );
});
