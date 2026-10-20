import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setImmediate as nextTurn } from "node:timers/promises";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { registerCommunityMediaRoutes } from "../apps/community/media.js";

type Store = NonNullable<
  Awaited<ReturnType<Parameters<typeof registerCommunityMediaRoutes>[2]>>
>;
test("media settings reads and acknowledgement share admission while blocked work cannot block unrelated grading", async () => {
  const app = createService("media-admission-fixture"),
    secret = "media-admission-fixture-secret";
  const principal: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  authorizeRequests(app, secret, async (p) => p);
  const release: (() => void)[] = [];
  let acknowledgements = 0;
  registerCommunityMediaRoutes(
    app,
    secret,
    async () =>
      ({
        preferences: async () => {
          await new Promise<void>((resolve) => release.push(resolve));
          return { revision: 0 };
        },
        acknowledgeWarning: async () => {
          acknowledgements++;
          return { suppressed: true };
        },
      }) as unknown as Store,
  );
  app.post("/v1/attempts/:id/submit", async () => ({ data: { score: 70 } }));
  const headers = {
    authorization: `Bearer ${signAssertion(principal, secret)}`,
  };
  const waiting = [0, 1].map(() =>
    app.inject({
      url: `/v1/media/preferences?deviceId=${randomUUID()}`,
      headers,
    }),
  );
  try {
    for (let i = 0; i < 100 && release.length < 2; i++) await nextTurn();
    assert.equal(release.length, 2);
    const busy = await app.inject({
      method: "POST",
      url: "/v1/media/warning-ack",
      headers,
      payload: {
        deviceId: randomUUID(),
        expectedDay: "2026-10-20",
        expectedTimezone: "UTC",
      },
    });
    assert.equal(
      busy.statusCode,
      429,
      "Two pending optional reads cannot allow more media work for the same account",
    );
    assert.equal(busy.json().error.code, "MEDIA_BUSY");
    assert.equal(busy.headers["retry-after"], "1");
    assert.equal(acknowledgements, 0);
    for (const [method, url, payload] of [
      ["POST", "/session", { sessionEpoch: randomUUID() }],
      ["GET", `/session?sessionEpoch=${randomUUID()}`, undefined],
      ["POST", "/session/close", { sessionEpoch: randomUUID() }],
      [
        "POST",
        "/signals",
        {
          sessionEpoch: randomUUID(),
          signal: {
            requestId: randomUUID(),
            toSessionEpoch: randomUUID(),
            kind: "candidate",
            data: { candidate: "" },
          },
        },
      ],
      ["GET", `/signals?sessionEpoch=${randomUUID()}&after=0`, undefined],
      [
        "POST",
        "/recordings/request",
        {
          sessionEpoch: randomUUID(),
          requestId: randomUUID(),
          expectedRevision: 1,
          kind: "audio",
        },
      ],
      [
        "POST",
        "/recordings/decision",
        {
          sessionEpoch: randomUUID(),
          requestId: randomUUID(),
          expectedRevision: 1,
          allow: false,
        },
      ],
      [
        "POST",
        "/recordings/start",
        {
          sessionEpoch: randomUUID(),
          requestId: randomUUID(),
          expectedRevision: 1,
        },
      ],
      [
        "POST",
        "/recordings/stop",
        { sessionEpoch: randomUUID(), requestId: randomUUID() },
      ],
    ] as const) {
      const roomBusy = await app.inject({
        method,
        url: `/v1/rooms/${randomUUID()}/media${url}`,
        headers,
        ...(payload === undefined ? {} : { payload }),
      });
      assert.equal(
        roomBusy.statusCode,
        429,
        "Room operations must share the two held preference-read slots",
      );
      assert.equal(roomBusy.json().error.code, "MEDIA_BUSY");
      assert.equal(roomBusy.headers["retry-after"], "1");
      assert.equal(roomBusy.headers["cache-control"], "private, no-store");
    }
    const grade = await app.inject({
      method: "POST",
      url: `/v1/attempts/${randomUUID()}/submit`,
      headers,
      payload: {},
    });
    assert.equal(grade.statusCode, 200);
    assert.equal(grade.json().data.score, 70);
    for (const finish of release) finish();
    await Promise.all(waiting);
    const ready = await app.inject({
      method: "POST",
      url: "/v1/media/warning-ack",
      headers,
      payload: {
        deviceId: randomUUID(),
        expectedDay: "2026-10-20",
        expectedTimezone: "UTC",
      },
    });
    assert.equal(ready.statusCode, 200);
    assert.equal(acknowledgements, 1);
  } finally {
    for (const finish of release) finish();
    await Promise.allSettled(waiting);
    await app.close();
  }
});
