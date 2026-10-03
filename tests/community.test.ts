import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
const secret = "community-test-secret";
const account = (role: "learner" | "admin" = "learner") => {
  const id = randomUUID();
  return {
    id,
    headers: {
      authorization: `Bearer ${signAssertion({ userId: id, role, sessionId: randomUUID() }, secret)}`,
    },
  };
};

test("community: a Chinese ranked match uses the same target-language questions without answers or hints", async () => {
  const { createCommunityApp } = await import("../apps/community/app.js");
  const db = await openDatabase({ name: "chinese-ranked-bank" });
  const app = await createCommunityApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const a = account(),
    b = account();
  try {
    for (const u of [a, b])
      await app.inject({
        method: "POST",
        url: "/v1/matchmaking",
        headers: u.headers,
        payload: { mode: "ranked", language: "zh" },
      });
    const matches = await Promise.all(
      [a, b].map(
        async (u) =>
          (
            await app.inject({ url: "/v1/matchmaking", headers: u.headers })
          ).json().data.match,
      ),
    );
    assert.deepEqual(matches[0].questions, matches[1].questions);
    assert.equal(matches[0].language, "zh");
    assert.ok(matches[0].questions.length >= 3);
    for (const q of matches[0].questions) {
      assert.equal(q.answer, undefined);
      assert.equal(q.feedback, undefined);
      assert.ok(
        !/[a-z]/i.test([q.prompt, ...(q.options ?? [])].join(" ")),
        "Chinese ranked questions must not require English",
      );
    }
  } finally {
    await app.close();
    await db.close();
  }
});
test("community: duplicate queue, destructive cancellation and language boundaries preserve innocent waiting", async () => {
  const { createCommunityApp } = await import("../apps/community/app.js");
  const db = await openDatabase({ name: "queue" });
  const app = await createCommunityApp({
    authorize: async (p) => p,
    db,
    secret,
  });
  const a = account(),
    b = account(),
    c = account();
  const enqueue = (u: ReturnType<typeof account>, language = "en") =>
    app.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: u.headers,
      payload: { mode: "ranked", language },
    });
  try {
    const duplicates = await Promise.all([enqueue(a), enqueue(a), enqueue(a)]);
    assert.ok(duplicates.every((r) => r.statusCode === 200));
    assert.equal(
      (await db.query("SELECT * FROM queue_tickets WHERE state='queued'")).rows
        .length,
      1,
    );
    await enqueue(c, "zh");
    await enqueue(b);
    let state = (
      await app.inject({ url: "/v1/matchmaking", headers: a.headers })
    ).json().data;
    assert.equal(state.match.language, "en");
    assert.equal(state.match.questions[0].answer, undefined);
    for (let i = 0; i < 3; i++) {
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/matchmaking/cancel",
            headers: a.headers,
            payload: {},
          })
        ).statusCode,
        200,
      );
      const innocent = (
        await app.inject({ url: "/v1/matchmaking", headers: b.headers })
      ).json().data;
      assert.equal(innocent.ticket.state, "queued");
      if (i < 2) {
        await enqueue(a);
        state = (
          await app.inject({ url: "/v1/matchmaking", headers: a.headers })
        ).json().data;
        assert.equal(state.match.state, "offered");
      }
    }
    assert.equal((await enqueue(a)).statusCode, 429);
    assert.equal(
      (await app.inject({ url: "/v1/matchmaking", headers: c.headers })).json()
        .data.ticket.state,
      "queued",
    );
  } finally {
    await app.close();
    await db.close();
  }
});
test("community: ready race, private text, block/report and ranked settlement are authorized and idempotent", async () => {
  const { createCommunityApp } = await import("../apps/community/app.js");
  const db = await openDatabase({ name: "matches" });
  const app = await createCommunityApp({
    authorize: async (p) => p,
    db,
    secret,
  });
  const a = account(),
    b = account(),
    stranger = account(),
    admin = account("admin");
  const enqueue = (u: ReturnType<typeof account>) =>
    app.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: u.headers,
      payload: { mode: "ranked", language: "en" },
    });
  try {
    await enqueue(a);
    await enqueue(b);
    const offered = (
      await app.inject({ url: "/v1/matchmaking", headers: a.headers })
    ).json().data.match;
    await Promise.all(
      [a, b].map((u) =>
        app.inject({
          method: "POST",
          url: `/v1/matches/${offered.id}/ready`,
          headers: u.headers,
          payload: {},
        }),
      ),
    );
    const match = (
      await app.inject({ url: `/v1/matches/${offered.id}`, headers: a.headers })
    ).json().data;
    assert.equal(match.state, "active");
    assert.equal(
      (
        await app.inject({
          url: `/v1/rooms/${match.id}/messages`,
          headers: stranger.headers,
        })
      ).statusCode,
      404,
    );
    const send = () =>
      app.inject({
        method: "POST",
        url: `/v1/rooms/${match.id}/messages`,
        headers: a.headers,
        payload: { clientId: "message-123", text: "Hello!" },
      });
    const sends = await Promise.all([send(), send()]);
    assert.ok(sends.every((r) => r.statusCode === 200));
    assert.equal(
      (await db.query("SELECT * FROM room_messages")).rows.length,
      1,
    );
    const answers = {
      "en-introductions-q1": "am",
      "en-introductions-q2": "student",
      "en-introductions-q3": "I am a student",
    };
    const submit = (u: ReturnType<typeof account>) =>
      app.inject({
        method: "POST",
        url: `/v1/matches/${match.id}/submit`,
        headers: u.headers,
        payload: { answers },
      });
    await Promise.all([submit(a), submit(a), submit(b)]);
    assert.equal(
      (await db.query("SELECT * FROM ranked_results")).rows.length,
      2,
    );
    assert.equal(
      (
        await app.inject({ url: `/v1/matches/${match.id}`, headers: b.headers })
      ).json().data.state,
      "finished",
    );
    const report = await app.inject({
      method: "POST",
      url: "/v1/reports",
      headers: a.headers,
      payload: {
        targetId: b.id,
        matchId: match.id,
        reason: "Harassment concern",
      },
    });
    assert.equal(report.statusCode, 201);
    assert.equal(
      (await app.inject({ url: "/v1/admin/reports", headers: a.headers }))
        .statusCode,
      403,
    );
    const reports = (
      await app.inject({ url: "/v1/admin/reports", headers: admin.headers })
    ).json().data;
    assert.equal(reports.length, 1);
    assert.equal((await db.query("SELECT * FROM restrictions")).rows.length, 0);
    await app.inject({
      method: "POST",
      url: "/v1/blocks",
      headers: a.headers,
      payload: { targetId: b.id },
    });
    await enqueue(a);
    await enqueue(b);
    assert.equal(
      (await app.inject({ url: "/v1/matchmaking", headers: a.headers })).json()
        .data.match,
      null,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
