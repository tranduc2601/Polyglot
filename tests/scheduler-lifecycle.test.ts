import { test } from "node:test";
import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { FairScheduler } from "../apps/tutor/scheduler.js";

test("scheduler never starts work cancelled after admission but before its callback", async () => {
  const scheduler = new FairScheduler(1, 2);
  const controller = new AbortController();
  let calls = 0;
  const pending = scheduler.run(
    "cancelled",
    async () => {
      calls++;
      return "unexpected work";
    },
    { signal: controller.signal },
  );
  const rejected = assert.rejects(pending, { code: "HELP_DEADLINE" });
  controller.abort();
  await rejected;
  await setImmediate();
  assert.equal(calls, 0);
  assert.deepEqual(scheduler.stats(), {
    active: 0,
    queued: 0,
    concurrency: 1,
    queueLimit: 2,
  });
  assert.equal(await scheduler.run("cancelled", async () => "retry"), "retry");
});

test("cancellation of running work retains capacity and account ownership until it settles", async () => {
  const scheduler = new FairScheduler(1, 1);
  const controller = new AbortController();
  const sequence: string[] = [];
  let release!: () => void;
  const pending = scheduler.run(
    "running",
    () => {
      sequence.push("start");
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    },
    { signal: controller.signal },
  );
  const rejected = assert.rejects(pending, { code: "HELP_DEADLINE" });
  await Promise.resolve();
  controller.abort();
  await rejected;
  const next = scheduler.run("next", async () => {
    sequence.push("next");
    return "done";
  });
  try {
    assert.deepEqual(scheduler.stats(), {
      active: 1,
      queued: 1,
      concurrency: 1,
      queueLimit: 1,
    });
    await assert.rejects(
      scheduler.run("running", async () => "duplicate"),
      { code: "HELP_PENDING" },
    );
    await assert.rejects(
      scheduler.run("overflow", async () => "overflow"),
      { code: "HELP_BUSY" },
    );
    assert.deepEqual(sequence, ["start"]);
  } finally {
    release();
    await next;
  }
  await setImmediate();
  assert.deepEqual(sequence, ["start", "next"]);
  assert.deepEqual(scheduler.stats(), {
    active: 0,
    queued: 0,
    concurrency: 1,
    queueLimit: 1,
  });
  assert.equal(await scheduler.run("running", async () => "retry"), "retry");
});
