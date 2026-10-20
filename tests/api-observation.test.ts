import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../apps/web/src/api.js";

test("observation heartbeats do not trigger assessment/Tutor policy reloads while actual grade mutations still do", async (t) => {
  const docDescriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
  const winDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  const events: Event[] = [];
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: { lang: "vi" } },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      dispatchEvent: (event: Event) => {
        events.push(event);
        return true;
      },
    },
  });
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }),
  );
  try {
    for (const path of [
      "/attempts/id/observations",
      "/attempts/id/observation-session",
      "/matches/id/observations",
      "/attempts/id/observation-review",
      "/attempts/id/observation-review/actions",
      "/matches/id/observation-review/actions",
    ])
      await api(path, "POST", {});
    assert.equal(
      events.length,
      0,
      "A telemetry heartbeat cannot change assessment or AI policy state",
    );
    for (const path of [
      "/attempts/id/submit",
      "/placement",
      "/matches/id/ready",
      "/courses/test/checkpoint/attempts",
    ])
      await api(path, "POST", {});
    assert.equal(events.length, 4);
    assert.ok(
      events.every((event) => event.type === "polyglot.assessment-change"),
    );
  } finally {
    if (docDescriptor)
      Object.defineProperty(globalThis, "document", docDescriptor);
    else Reflect.deleteProperty(globalThis, "document");
    if (winDescriptor)
      Object.defineProperty(globalThis, "window", winDescriptor);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
