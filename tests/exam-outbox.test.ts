import test from "node:test";
import assert from "node:assert/strict";
import { validObservationBatch } from "../packages/contracts/exam-observation.js";

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
function storage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}
async function factory() {
  const module = await import("../apps/web/src/exam-outbox.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.createExamOutbox,
    "function",
    "A bounded account-scoped observation outbox is required",
  );
  return module!.createExamOutbox;
}
const options = (saved = storage()) => ({
  ownerId: "owner",
  resourceId: id(1),
  prefix: "attempts" as const,
  sessionEpoch: id(2),
  questionIds: ["q1", "q2"],
  storedEvents: 0,
  storage: saved,
});

test("outbox snapshots retain exact events across lost acknowledgements and ack only the sent snapshot", async () => {
  const create = await factory();
  const saved = storage();
  let now = 100,
    serial = 10;
  const box = create({
    ...options(saved),
    now: () => now,
    uuid: () => id(serial++),
  });
  box.record("visible");
  box.record("question-enter", "q1");
  now = 500;
  box.record("question-leave", "q1");
  const pending = box.peek();
  assert.equal(pending.events[2]!.elapsedMs, 400);
  assert.ok(validObservationBatch(pending, ["q1", "q2"]));
  const mutable = box.peek();
  mutable.events[0]!.elapsedMs = 12345;
  assert.equal(box.peek().events[0]!.elapsedMs, 0);
  box.record("question-enter", "q2");
  box.acknowledge(pending);
  assert.equal(box.peek().events.length, 1);
  assert.equal(box.peek().events[0]!.sequence, 4);
  assert.ok(
    box.key.includes("owner") &&
      box.key.includes(id(1)) &&
      box.key.includes(id(2)),
  );
  assert.ok(!JSON.stringify([...saved.data]).includes("answer"));
});

test("outbox lifetime budget never refills after acknowledgements and reports bounded drops instead of leaking payloads", async () => {
  const create = await factory();
  let serial = 10,
    now = 0;
  const box = create({
    ...options(),
    storedEvents: 250,
    now: () => now++,
    uuid: () => id(serial++),
  });
  for (let i = 0; i < 300; i++) box.record("heartbeat");
  assert.equal(box.peek().events.length, 6);
  assert.equal(box.peek().reportedDroppedThrough, 294);
  assert.ok(Buffer.byteLength(JSON.stringify(box.peek())) <= 16384);
  box.acknowledge(box.peek());
  box.record("hidden");
  assert.equal(box.peek().events.length, 0);
  assert.equal(box.peek().reportedDroppedThrough, 295);
  assert.throws(() => box.record("question-enter", "foreign"));
});

test("concurrent flushes share one send and a failed acknowledgement retains the exact event IDs for retry", async () => {
  const create = await factory();
  let serial = 10,
    sends = 0;
  const box = create({ ...options(), now: () => 0, uuid: () => id(serial++) });
  box.record("visible");
  const before = box.peek();
  await assert.rejects(
    box.flush(async () => {
      throw Error("lost acknowledgement");
    }),
  );
  assert.deepEqual(box.peek(), before);
  let finish!: () => void;
  const send = async () => {
    sends++;
    await new Promise<void>((resolve) => {
      finish = resolve;
    });
  };
  const first = box.flush(send),
    second = box.flush(send);
  assert.equal(sends, 1);
  finish();
  await Promise.all([first, second]);
  assert.equal(box.peek().events.length, 0);
});

test("restoration is account attempt epoch and question bound and can retry but never resume a reset monotonic clock", async () => {
  const create = await factory();
  const saved = storage();
  let serial = 10;
  const box = create({
    ...options(saved),
    now: () => 900,
    uuid: () => id(serial++),
  });
  box.record("visible");
  box.record("question-enter", "q1");
  const old = box.peek();
  const restored = create({
    ...options(saved),
    now: () => 0,
    uuid: () => id(serial++),
  });
  assert.equal(restored.restored, true);
  restored.record("hidden");
  assert.deepEqual(restored.peek(), old);
  const foreign = create({
    ...options(saved),
    ownerId: "other",
    now: () => 0,
    uuid: () => id(serial++),
  });
  assert.equal(foreign.peek().events.length, 0);
  const changed = create({
    ...options(saved),
    questionIds: ["other-question"],
    now: () => 0,
    uuid: () => id(serial++),
  });
  assert.equal(changed.peek().events.length, 0);
  box.clear();
  box.record("hidden");
  assert.equal(saved.getItem(box.key), null);
});

test("logout discards an in-flight acknowledgement without recreating account storage", async () => {
  const create = await factory();
  const saved = storage();
  let serial = 10;
  const box = create({
    ...options(saved),
    now: () => 0,
    uuid: () => id(serial++),
  });
  box.record("visible");
  let finish!: () => void;
  const sending = box.flush(async () => {
    await new Promise<void>((resolve) => {
      finish = resolve;
    });
  });
  box.clear();
  finish();
  await sending;
  assert.equal(
    saved.getItem(box.key),
    null,
    "A late response cannot recreate another account's discarded outbox",
  );
  let sends = 0;
  await box.flush(async () => {
    sends++;
  });
  assert.equal(sends, 0);
});

test("invalid server capacity fails closed instead of producing an unbounded queue", async () => {
  const create = await factory();
  for (const storedEvents of [Number.NaN, -1, 257, Number.POSITIVE_INFINITY])
    assert.throws(() => create({ ...options(), storedEvents }));
});

test("cleanup after a long suspension drops an out-of-window observation without throwing or fabricating time", async () => {
  const create = await factory();
  let now = 0,
    serial = 10;
  const box = create({
    ...options(),
    now: () => now,
    uuid: () => id(serial++),
  });
  box.record("visible");
  now = 26 * 60 * 60 * 1000;
  assert.doesNotThrow(() => box.close());
  assert.equal(box.peek().events.length, 1);
  assert.equal(box.peek().reportedDroppedThrough, 1);
});

test("account cleanup removes all of that account's observation packets while keeping other accounts and answer drafts", async () => {
  const module = await import("../apps/web/src/exam-outbox.js");
  assert.equal(typeof module.discardAccountObservations, "function");
  const saved = storage();
  let serial = 10;
  for (const ownerId of ["owner", "other"])
    for (const resourceId of [id(1), id(3)])
      module
        .createExamOutbox({
          ...options(saved),
          ownerId,
          resourceId,
          now: () => 0,
          uuid: () => id(serial++),
        })
        .record("visible");
  saved.setItem("polyglot.draft.owner:attempt", "preserved-answer-draft");
  module.discardAccountObservations(
    {
      ...saved,
      get length() {
        return saved.data.size;
      },
      key: (index: number) => [...saved.data.keys()][index] ?? null,
    },
    "owner",
  );
  assert.equal(
    [...saved.data.keys()].filter((key) =>
      key.startsWith("polyglot.exam-observation.owner."),
    ).length,
    0,
  );
  assert.equal(
    [...saved.data.keys()].filter((key) =>
      key.startsWith("polyglot.exam-observation.other."),
    ).length,
    2,
  );
  assert.equal(
    saved.getItem("polyglot.draft.owner:attempt"),
    "preserved-answer-draft",
  );
});
