import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createCommunityApp } from "../apps/community/app.js";
import pg from "pg";

const secret = "practice-session-lifecycle-test";
function account(role: "learner" | "admin" = "learner") {
  const id = randomUUID();
  return {
    id,
    headers: {
      authorization: `Bearer ${signAssertion({ userId: id, role, sessionId: randomUUID() }, secret)}`,
    },
  };
}
async function fixture() {
  let postgresUrl = process.env.PRACTICE_SESSION_TEST_URL;
  let native: pg.Client | undefined;
  const schema = `practice_fixture_${randomUUID().replaceAll("-", "")}`;
  if (postgresUrl) {
    const url = new URL(postgresUrl);
    assert.equal(url.hostname, "127.0.0.1");
    assert.match(url.pathname, /^\/coreqa_p10_caption_[a-f0-9]{12}$/);
    native = new pg.Client({ connectionString: postgresUrl });
    await native.connect();
    await native.query(`CREATE SCHEMA ${native.escapeIdentifier(schema)}`);
    url.searchParams.set("options", `-c search_path=${schema}`);
    postgresUrl = url.href;
  }
  const db = await openDatabase({ name: "practice-session-lifecycle", postgresUrl });
  const app = await createCommunityApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const a = account(),
    b = account(),
    stranger = account(),
    admin = account("admin");
  const post = (u: ReturnType<typeof account>, url: string, payload = {}) =>
    app.inject({ method: "POST", url, headers: u.headers, payload });
  const current = async (u = a) =>
    (await app.inject({ url: "/v1/matchmaking", headers: u.headers })).json()
      .data;
  const enqueue = (u = a, mode = "practice", language = "zh") =>
    post(u, "/v1/matchmaking", { mode, language });
  async function match(mode = "practice", language = "zh") {
    assert.equal((await enqueue(a, mode, language)).statusCode, 200);
    assert.equal((await enqueue(b, mode, language)).statusCode, 200);
    const m = (await current()).match;
    for (const u of [a, b])
      assert.equal(
        (await post(u, `/v1/matches/${m.id}/ready`)).statusCode,
        200,
      );
    return m.id as string;
  }
  const send = (id: string, u = a, clientId = randomUUID()) =>
    post(u, `/v1/rooms/${id}/messages`, { clientId, text: `private-${u.id}` });
  const messages = (id: string, u = a) =>
    app.inject({ url: `/v1/rooms/${id}/messages`, headers: u.headers });
  async function empty(id: string) {
    for (const u of [a, b]) {
      const r = await messages(id, u);
      assert.equal(r.statusCode, 200);
      assert.deepEqual(r.json().data, []);
    }
    assert.equal(
      (await db.query("SELECT 1 FROM room_messages WHERE match_id=$1", [id]))
        .rows.length,
      0,
    );
  }
  return {
    db,
    app,
    a,
    b,
    stranger,
    admin,
    post,
    current,
    enqueue,
    match,
    send,
    messages,
    empty,
    close: async () => {
      await app.close();
      await db.close();
      if (native) {
        await native.query(`DROP SCHEMA ${native.escapeIdentifier(schema)} CASCADE`);
        await native.end();
      }
    },
  };
}

test("practice leave purges both owners' messages and a consecutive same-pair session starts empty", async () => {
  const f = await fixture();
  try {
    const old = await f.match();
    await f.send(old);
    await f.send(old, f.b);
    assert.equal((await f.messages(old, f.stranger)).statusCode, 404);
    assert.equal((await f.post(f.a, `/v1/rooms/${old}/leave`)).statusCode, 200);
    await f.empty(old);
    assert.equal((await f.send(old)).statusCode, 409);
    const fresh = await f.match();
    assert.notEqual(fresh, old);
    await f.empty(fresh);
    assert.equal((await f.send(fresh)).statusCode, 200);
    assert.equal((await f.messages(fresh)).json().data.length, 1);
  } finally {
    await f.close();
  }
});

test("practice skip is old-room idempotent, preserves language and queued-peer fairness without penalizing the peer", async () => {
  const f = await fixture();
  try {
    const old = await f.match();
    await f.send(old);
    await f.send(old, f.b);
    const waiting = account();
    await f.enqueue(waiting);
    assert.equal(
      (await f.post(f.stranger, `/v1/rooms/${old}/skip`)).statusCode,
      404,
    );
    const responses = await Promise.all(
      Array.from({ length: 3 }, () => f.post(f.a, `/v1/rooms/${old}/skip`)),
    );
    assert.ok(responses.every((r) => r.statusCode === 200));
    const next = responses[0]!.json().data;
    assert.equal(next.ticket.mode, "practice");
    assert.equal(next.ticket.language, "zh");
    assert.notEqual(next.match.id, old);
    assert.equal(next.match.partnerId, waiting.id);
    assert.ok(
      responses.every((r) => r.json().data.ticket.id === next.ticket.id),
    );
    await f.empty(old);
    assert.equal(
      (
        await f.db.query("SELECT 1 FROM cancellations WHERE user_id=$1", [
          f.b.id,
        ])
      ).rows.length,
      0,
    );
    assert.equal(
      (
        await f.db.query("SELECT 1 FROM cancellations WHERE user_id=$1", [
          f.a.id,
        ])
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await f.db.query("SELECT 1 FROM queue_tickets WHERE user_id=$1", [
          f.a.id,
        ])
      ).rows.length,
      2,
    );
    await f.post(f.a, "/v1/matchmaking/cancel");
    await f.post(f.a, `/v1/rooms/${old}/skip`);
    assert.equal(
      (
        await f.db.query(
          "SELECT 1 FROM queue_tickets WHERE user_id=$1 AND state IN ('queued','offered','accepted')",
          [f.a.id],
        )
      ).rows.length,
      0,
    );
  } finally {
    await f.close();
  }
});

test("three destructive skips commit cooldown and session closure, and ranked skip cannot bypass settlement", async () => {
  const f = await fixture();
  try {
    for (let i = 0; i < 3; i++) {
      const id = await f.match();
      await f.send(id);
      const r = await f.post(f.a, `/v1/rooms/${id}/skip`);
      assert.equal(r.statusCode, 200);
      await f.empty(id);
      assert.equal((await f.current(f.b)).cooldownUntil, null);
      if (i === 2) {
        assert.ok(r.json().data.cooldownUntil);
        assert.equal(r.json().data.ticket.state, "cancelled");
      }
    }
    assert.equal((await f.enqueue()).statusCode, 429);
    await f.db.query("DELETE FROM cooldowns");
    const ranked = await f.match("ranked", "en");
    assert.equal(
      (await f.post(f.a, `/v1/rooms/${ranked}/skip`)).statusCode,
      409,
    );
    assert.equal((await f.current()).match.state, "active");
    await f.post(f.a, `/v1/rooms/${ranked}/leave`);
    assert.equal(
      (
        await f.db.query("SELECT 1 FROM ranked_results WHERE match_id=$1", [
          ranked,
        ])
      ).rows.length,
      2,
    );
  } finally {
    await f.close();
  }
});

test("practice closure through block, restriction or expiry purges messages while preserving other active rooms", async () => {
  const f = await fixture();
  try {
    const otherA = account(),
      otherB = account();
    await f.enqueue(otherA, "practice", "en");
    await f.enqueue(otherB, "practice", "en");
    const other = (await f.current(otherA)).match.id;
    for (const u of [otherA, otherB])
      await f.post(u, `/v1/matches/${other}/ready`);
    await f.send(other, otherA);
    let id = await f.match();
    await f.send(id);
    await f.post(f.a, "/v1/blocks", { targetId: f.b.id });
    await f.empty(id);
    await f.app.inject({
      method: "DELETE",
      url: `/v1/blocks/${f.b.id}`,
      headers: f.a.headers,
    });
    id = await f.match();
    await f.send(id);
    await f.post(f.admin, "/v1/admin/restrictions", {
      userId: f.b.id,
      reason: "session moderation",
      hours: 1,
    });
    await f.empty(id);
    assert.equal((await f.post(f.b, `/v1/rooms/${id}/skip`)).statusCode, 403);
    await f.db.query("DELETE FROM restrictions");
    id = await f.match();
    await f.send(id);
    await f.db.query(
      "UPDATE matches SET deadline=now()-interval '1 second' WHERE id=$1",
      [id],
    );
    await f.empty(id);
    assert.equal((await f.messages(other, otherA)).json().data.length, 1);
  } finally {
    await f.close();
  }
});

test("purging and requeueing cannot reset the per-user chat quota; concurrent send/leave cannot resurrect messages", async () => {
  const f = await fixture();
  try {
    let id = await f.match();
    for (let i = 0; i < 30; i++)
      assert.equal((await f.send(id)).statusCode, 200);
    await f.post(f.a, `/v1/rooms/${id}/leave`);
    await f.empty(id);
    id = await f.match();
    assert.equal((await f.send(id)).statusCode, 429);
    assert.equal((await f.send(id, f.b)).statusCode, 200);
    const race = await Promise.all([
      f.send(id, f.b),
      f.post(f.a, `/v1/rooms/${id}/leave`),
      f.send(id, f.b),
    ]);
    assert.equal(race[1].statusCode, 200);
    assert.ok([200, 409].includes(race[0].statusCode));
    assert.ok([200, 409].includes(race[2].statusCode));
    await f.empty(id);
    assert.equal((await f.send(id, f.b)).statusCode, 409);
  } finally {
    await f.close();
  }
});
