import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeObservations,
  type ObservationBatch,
} from "../packages/contracts/exam-observation.js";

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
function fixture() {
  const data = new Map<string, string>();
  const storage = {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
  const root = {};
  const document = Object.assign(new EventTarget(), {
    visibilityState: "visible",
    documentElement: root,
    fullscreenElement: root as unknown,
  });
  let now = 0,
    serial = 10,
    claims = 0;
  const packets: ObservationBatch[] = [];
  const transport = {
    claim: async (sessionEpoch: string): Promise<unknown> => {
      claims++;
      return { sessionEpoch, resourceId: id(1), storedEvents: 0 };
    },
    append: async (batch: ObservationBatch): Promise<unknown> => {
      packets.push(structuredClone(batch));
      return {
        sessionEpoch: batch.sessionEpoch,
        acknowledged: batch.events.map((e) => e.sequence),
      };
    },
  };
  return {
    data,
    storage,
    document,
    packets,
    transport,
    setNow: (value: number) => {
      now = value;
    },
    claims: () => claims,
    options: {
      ownerId: "owner",
      resourceId: id(1),
      prefix: "attempts" as const,
      questionIds: ["q1", "q2"],
      initialQuestionId: "q1",
      storage,
      document,
      transport,
      now: () => now,
      uuid: () => id(serial++),
    },
  };
}
async function factory() {
  const module = await import("../apps/web/src/exam-observer.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.createExamObserver,
    "function",
    "An owned lease and native-event observer is required",
  );
  return module!.createExamObserver;
}

test("observer records real visibility episodes revisits and fullscreen exits while blur alone captures nothing", async () => {
  const create = await factory();
  const f = fixture();
  const observer = create(f.options);
  await observer.start();
  f.document.dispatchEvent(new Event("blur"));
  f.setNow(100);
  observer.setQuestion("q2");
  f.setNow(200);
  f.document.visibilityState = "hidden";
  f.document.dispatchEvent(new Event("visibilitychange"));
  f.document.dispatchEvent(new Event("visibilitychange"));
  f.setNow(500);
  f.document.visibilityState = "visible";
  f.document.dispatchEvent(new Event("visibilitychange"));
  f.setNow(600);
  observer.setQuestion("q1");
  f.setNow(700);
  f.document.fullscreenElement = null;
  f.document.dispatchEvent(new Event("fullscreenchange"));
  f.document.dispatchEvent(new Event("fullscreenchange"));
  f.setNow(800);
  await observer.finish();
  const events = f.packets.flatMap((p) => p.events);
  const unique = [...new Map(events.map((e) => [e.eventId, e])).values()];
  const summary = summarizeObservations(
    ["q1", "q2"],
    ["q1", "q2"],
    [
      {
        sessionEpoch: unique.length ? f.packets[0]!.sessionEpoch : "",
        windowMs: 800,
        events: unique,
        droppedEvents: 0,
        takeover: false,
      },
    ],
  );
  assert.equal(summary.hiddenEpisodes, 1);
  assert.equal(summary.fullscreenExits, 1);
  assert.deepEqual(
    summary.questions.map((q) => q.activeMs),
    [300, 200],
  );
  assert.equal(summary.meanAnswerMs, 250);
  assert.ok(!JSON.stringify(events).includes("blur"));
  observer.dispose(true);
  assert.equal(f.data.size, 0);
});

test("idle lease renewal stays within the event budget rather than storing a heartbeat every ten seconds", async () => {
  const create = await factory();
  const f = fixture();
  const observer = create(f.options);
  await observer.start();
  for (let i = 1; i <= 6; i++) {
    f.setNow(i * 10000);
    await observer.tick();
  }
  assert.equal(
    f.claims(),
    7,
    "Empty append acknowledgements do not renew the server lease; the owned claim must renew it",
  );
  assert.equal(
    f.packets.flatMap((p) => p.events).filter((e) => e.kind === "heartbeat")
      .length,
    1,
  );
  observer.dispose(true);
});

test("a retention refusal after a lease was acquired clears the current local packet and stops new claims", async () => {
  const create = await factory();
  const f = fixture();
  const observer = create(f.options);
  await observer.start();
  assert.ok(f.data.size > 0);
  f.options.transport.append = async () => {
    throw Object.assign(new Error("Raw record retired"), {
      code: "OBSERVATION_RETAINED",
    });
  };
  f.setNow(60000);
  await assert.rejects(observer.tick());
  const claims = f.claims();
  await observer.tick();
  assert.equal(f.claims(), claims);
  assert.equal(f.data.size, 0);
  observer.dispose(true);
});

test("disposal during claim cannot recreate account storage or attach a late observer", async () => {
  const create = await factory();
  const f = fixture();
  let resolve!: (value: unknown) => void;
  f.options.transport.claim = () =>
    new Promise((done) => {
      resolve = done;
    });
  const observer = create(f.options);
  const started = observer.start();
  await Promise.resolve();
  observer.dispose(true);
  resolve({ sessionEpoch: id(10), resourceId: id(1), storedEvents: 0 });
  await started;
  f.document.dispatchEvent(new Event("visibilitychange"));
  observer.setQuestion("q2");
  assert.equal(f.data.size, 0);
  assert.equal(f.packets.length, 0);
});

test("a stalled telemetry send never holds submission beyond its bounded flush budget", async () => {
  const create = await factory();
  const f = fixture();
  const observer = create(f.options);
  await observer.start();
  f.options.transport.append = () => new Promise(() => {});
  f.setNow(200);
  observer.setQuestion("q2");
  const started = performance.now();
  await observer.finish(20);
  assert.ok(performance.now() - started < 300);
  observer.dispose(true);
});

test("logout while an older epoch is being replayed cannot recreate the discarded packet after a late ack", async () => {
  const create = await factory();
  const f = fixture();
  const outbox = await import("../apps/web/src/exam-outbox.js");
  const old = outbox.createExamOutbox({
    ...f.options,
    sessionEpoch: id(99),
    storedEvents: 0,
  });
  old.record("visible");
  let finish!: (value: unknown) => void;
  f.options.transport.append = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const observer = create(f.options);
  const started = observer.start();
  for (let i = 0; i < 10 && !finish; i++) await Promise.resolve();
  assert.ok(finish);
  observer.dispose(true);
  outbox.discardAccountObservations(f.storage, "owner");
  const packet = old.peek();
  finish({
    sessionEpoch: id(99),
    acknowledged: packet.events.map((event) => event.sequence),
  });
  await started;
  assert.equal(f.data.size, 0);
});

test("temporary observation admission pressure preserves pending identities and resumes on the next tick", async () => {
  const create = await factory();
  const f = fixture();
  const append = f.options.transport.append;
  let busy = true;
  f.options.transport.append = async (batch) => {
    if (busy)
      throw Object.assign(new Error("Busy observation budget"), {
        code: "OBSERVATIONS_BUSY",
        status: 429,
      });
    return append(batch);
  };
  const observer = create(f.options);
  try {
    await assert.rejects(observer.start());
    const snapshot = JSON.parse([...f.data.values()][0]!);
    assert.equal(snapshot.events.length, 3);
    busy = false;
    await observer.tick();
    assert.deepEqual(f.packets[0]!.events, snapshot.events);
    assert.equal(f.claims(), 2);
    assert.equal(JSON.parse([...f.data.values()][0]!).events.length, 0);
  } finally {
    observer.dispose(true);
  }
});

test("an older sealed packet refused during reload is retried on the next tick without resetting its event clock", async () => {
  const create = await factory();
  const f = fixture();
  const { createExamOutbox } = await import("../apps/web/src/exam-outbox.js");
  const oldEpoch = id(99);
  const old = createExamOutbox({
    ...f.options,
    sessionEpoch: oldEpoch,
    storedEvents: 0,
  });
  old.record("visible");
  f.setNow(70);
  old.record("question-enter", "q1");
  const exact = structuredClone(old.peek());
  const append = f.options.transport.append;
  let oldCalls = 0;
  f.options.transport.append = async (batch) => {
    if (batch.sessionEpoch === oldEpoch) {
      oldCalls++;
      if (oldCalls === 1)
        throw Object.assign(new Error("Temporary pressure during reload"), {
          code: "OBSERVATIONS_BUSY",
          status: 429,
        });
    }
    return append(batch);
  };
  const observer = create(f.options);
  try {
    await observer.start();
    assert.equal(oldCalls, 1);
    assert.ok(f.storage.getItem(old.key));
    f.setNow(10000);
    await observer.tick();
    assert.equal(
      oldCalls,
      2,
      "An unacknowledged old epoch must not require another page reload to retry",
    );
    assert.deepEqual(
      f.packets.find((batch) => batch.sessionEpoch === oldEpoch),
      exact,
    );
    assert.equal(f.storage.getItem(old.key), null);
  } finally {
    observer.dispose(true);
  }
});

test("retired raw telemetry stops lease retries and discards packets that can no longer be accepted", async () => {
  const create = await factory();
  const f = fixture();
  let claims = 0;
  f.options.transport.claim = async () => {
    claims++;
    throw Object.assign(new Error("Retired observation record"), {
      code: "OBSERVATION_RETAINED",
    });
  };
  const observer = create(f.options);
  await assert.rejects(observer.start());
  await observer.tick();
  await observer.tick();
  assert.equal(
    claims,
    1,
    "A retired record cannot keep polling or re-create raw events",
  );
  observer.dispose(true);
});
