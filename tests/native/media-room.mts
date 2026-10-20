import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { openDatabase } from "../../packages/runtime/database.js";
import { createCommunityRepository } from "../../apps/community/repository.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { MEDIA_LIMITS } from "../../packages/contracts/media-consent.js";

test("native room media leases and directed signals preserve membership epochs retry budgets and actual match results", async (t) => {
  const module = await import("../../apps/community/room-media.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.createCommunityRoomMediaStore,
    "function",
    "Real room media must bind actual active Community matches rather than a cosmetic availability flag",
  );
  const url = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5449");
  assert.match(url.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "room-media-native",
    postgresUrl: url.href,
  });
  const a: Principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner",
    },
    b: Principal = { ...a, userId: randomUUID(), sessionId: randomUUID() },
    foreign: Principal = { ...a, userId: randomUUID(), role: "admin" };
  const code = (name: string) => (error: unknown) =>
    error instanceof AppError && error.code === name;
  try {
    const community = await createCommunityRepository(db);
    const media = await module!.createCommunityRoomMediaStore(db);
    for (const p of [a, b])
      await community.enqueue(p, { mode: "ranked", language: "en" });
    const historicalId = (await community.current(a)).match!.id;
    for (const p of [a, b]) await community.ready(p, historicalId);
    for (const p of [a, b]) await community.submit(p, historicalId, {});
    for (const p of [a, b])
      await community.enqueue(p, { mode: "practice", language: "en" });
    const id = (await community.current(a)).match!.id;
    await assert.rejects(
      media.claim(a, id, randomUUID()),
      code("MEDIA_ROOM_NOT_ACTIVE"),
    );
    for (const p of [a, b]) await community.ready(p, id);
    const snapshot = async () => ({
      match: (
        await db.query("SELECT to_jsonb(m) AS row FROM matches m WHERE id=$1", [
          id,
        ])
      ).rows,
      submissions: (
        await db.query(
          "SELECT * FROM match_submissions ORDER BY match_id,user_id",
        )
      ).rows,
      ranks: (
        await db.query("SELECT * FROM ranked_results ORDER BY match_id,user_id")
      ).rows,
      restrictions: (await db.query("SELECT * FROM restrictions ORDER BY id"))
        .rows,
    });
    const before = await snapshot();
    assert.equal(before.submissions.length, 2);
    assert.equal(before.ranks.length, 2);
    const epochs = [randomUUID(), randomUUID()];
    const claims = await Promise.allSettled(
      epochs.map((epoch) => media.claim(a, id, epoch)),
    );
    assert.equal(
      claims.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(
      claims.filter(
        (result) =>
          result.status === "rejected" &&
          code("MEDIA_WRITER_BUSY")(result.reason),
      ).length,
      1,
    );
    const first = claims.find((result) => result.status === "fulfilled")!;
    assert.equal(first.status, "fulfilled");
    const epochA = first.value.sessionEpoch;
    assert.equal(first.value.peer, null);
    const epochB = randomUUID();
    const peer = await media.claim(b, id, epochB);
    assert.equal(peer.peer?.sessionEpoch, epochA);
    const current = await media.state(a, id, epochA);
    assert.equal(current.peer?.sessionEpoch, epochB);
    assert.notEqual(current.polite, peer.polite);
    assert.ok(Date.parse(current.leaseUntil) > Date.parse(current.serverTime));
    assert.ok(
      Date.parse(current.leaseUntil) - Date.parse(current.serverTime) <=
        MEDIA_LIMITS.leaseSeconds * 1000,
    );
    await assert.rejects(
      media.claim(foreign, id, randomUUID()),
      code("ROOM_NOT_FOUND"),
    );
    await assert.rejects(
      media.state({ ...a, sessionId: randomUUID() }, id, epochA),
      code("MEDIA_SESSION_ENDED"),
    );
    const offer = {
      requestId: randomUUID(),
      toSessionEpoch: epochB,
      kind: "offer",
      data: { type: "offer", sdp: "v=0\r\ns=owned-private-offer\r\n" },
    };
    const simultaneous = await Promise.all([
      media.signal(a, id, epochA, offer),
      media.signal(a, id, epochA, offer),
    ]);
    const receipt = simultaneous[0];
    assert.deepEqual(simultaneous[1], receipt);
    assert.deepEqual(await media.signal(a, id, epochA, offer), receipt);
    await assert.rejects(
      media.signal(a, id, epochA, {
        ...offer,
        data: { ...offer.data, sdp: "v=0\r\ns=changed\r\n" },
      }),
      code("IDEMPOTENCY_CONFLICT"),
    );
    const received = await media.signals(b, id, epochB, 0);
    assert.equal(received.items.length, 1);
    assert.deepEqual(received.items[0].signal, offer);
    assert.equal(received.items[0].fromSessionEpoch, epochA);
    assert.equal((await media.signals(a, id, epochA, 0)).items.length, 0);
    assert.equal(
      (await media.signals(b, id, epochB, receipt.sequence)).items.length,
      0,
    );
    await assert.rejects(
      media.signals(foreign, id, randomUUID(), 0),
      code("ROOM_NOT_FOUND"),
    );
    await assert.rejects(
      media.signals(a, id, epochA, -1),
      code("INVALID_INPUT"),
    );
    await assert.rejects(
      media.signal(a, id, epochA, {
        ...offer,
        requestId: randomUUID(),
        toSessionEpoch: randomUUID(),
      }),
      code("MEDIA_PEER_CHANGED"),
    );
    const renewed = await media.claim(a, id, epochA);
    assert.equal(
      renewed.consentRevision,
      current.consentRevision,
      "Heartbeat renewal must not silently invalidate current consent",
    );
    assert.ok(Date.parse(renewed.leaseUntil) >= Date.parse(current.leaseUntil));
    t.mock.method(Date, "now", () => 4102444800000);
    assert.ok(
      Date.parse((await media.claim(a, id, epochA)).serverTime) < 2000000000000,
      "Client Date2099 cannot become lease authority",
    );
    t.mock.restoreAll();
    const previousConsent = renewed.consentRevision;
    await media.closeSession(a, id, epochA);
    await assert.rejects(
      media.claim(a, id, epochA),
      code("MEDIA_SESSION_ENDED"),
    );
    assert.equal((await media.state(b, id, epochB)).peer, null);
    let nextEpoch = randomUUID();
    const replaced = await media.claim(a, id, nextEpoch);
    assert.ok(replaced.consentRevision > previousConsent);
    await assert.rejects(
      media.claim(a, id, epochA),
      code("MEDIA_SESSION_ENDED"),
    );
    await assert.rejects(
      media.signal(a, id, epochA, offer),
      code("MEDIA_SESSION_ENDED"),
    );
    await media.claim(b, id, epochB);
    const candidate = {
      requestId: randomUUID(),
      toSessionEpoch: epochB,
      kind: "candidate",
      data: {
        candidate: "candidate:1 1 UDP 1 127.0.0.1 5000 typ host",
        sdpMid: "0",
        sdpMLineIndex: 0,
      },
    };
    let firstCandidate;
    for (let i = 0; i < MEDIA_LIMITS.signalsPerEpoch; i++) {
      if (i % 16 === 0) {
        await media.claim(a, id, nextEpoch);
        await media.claim(b, id, epochB);
      }
      const result = await media.signal(
        a,
        id,
        nextEpoch,
        i === 0 ? candidate : { ...candidate, requestId: randomUUID() },
      );
      firstCandidate ??= result;
    }
    await assert.rejects(
      media.signal(a, id, nextEpoch, { ...candidate, requestId: randomUUID() }),
      code("MEDIA_SIGNAL_LIMIT"),
    );
    assert.deepEqual(
      await media.signal(a, id, nextEpoch, candidate),
      firstCandidate,
      "Accepted duplicate is checked before the lifetime quota",
    );
    assert.deepEqual(
      await media.signal(a, id, nextEpoch.toUpperCase(), {
        ...candidate,
        requestId: candidate.requestId.toUpperCase(),
        toSessionEpoch: candidate.toSessionEpoch.toUpperCase(),
        data: { ...candidate.data, usernameFragment: null },
      }),
      firstCandidate,
    );
    const page = await media.signals(b, id, epochB, 0);
    assert.equal(page.items.length, MEDIA_LIMITS.signalPage);
    assert.ok(page.nextCursor > 0);
    await db.query(
      "UPDATE community_room_media_signals SET expires_at=clock_timestamp()-interval '1 second' WHERE room_id=$1",
      [id],
    );
    assert.equal((await media.signals(b, id, epochB, 0)).items.length, 0);
    assert.deepEqual(
      await media.signal(a, id, nextEpoch, candidate),
      firstCandidate,
      "Raw expiry does not delete the exact response receipt",
    );
    await assert.rejects(
      media.signal(a, id, nextEpoch, { ...candidate, requestId: randomUUID() }),
      code("MEDIA_SIGNAL_LIMIT"),
    );
    const reply = {
      requestId: randomUUID(),
      toSessionEpoch: nextEpoch,
      kind: "answer",
      data: { type: "answer", sdp: "v=0\r\ns=private-answer\r\n" },
    };
    let firstReply;
    for (let i = 0; i < MEDIA_LIMITS.descriptionsPerEpoch; i++) {
      const accepted = await media.signal(
        b,
        id,
        epochB,
        i === 0 ? reply : { ...reply, requestId: randomUUID() },
      );
      firstReply ??= accepted;
    }
    await assert.rejects(
      media.signal(b, id, epochB, { ...reply, requestId: randomUUID() }),
      code("MEDIA_SIGNAL_LIMIT"),
    );
    assert.deepEqual(await media.signal(b, id, epochB, reply), firstReply);
    assert.deepEqual(
      await snapshot(),
      before,
      "Media metadata cannot mutate actual match/grading/rank/restriction data",
    );
    for (let used = 2; used < 16; used++) {
      await media.closeSession(a, id, nextEpoch);
      nextEpoch = randomUUID();
      await media.claim(a, id, nextEpoch);
    }
    await media.closeSession(a, id, nextEpoch);
    await assert.rejects(
      media.claim(a, id, randomUUID()),
      code("MEDIA_SESSION_LIMIT"),
    );
    await db.query(
      "UPDATE matches SET deadline=clock_timestamp()-interval '1 second' WHERE id=$1",
      [id],
    );
    await assert.rejects(media.claim(b, id, epochB), code("MEDIA_ROOM_CLOSED"));
    for (const p of [a, b])
      await community.enqueue(p, { mode: "practice", language: "en" });
    const timedRoom = (await community.current(a)).match!.id;
    for (const p of [a, b]) await community.ready(p, timedRoom);
    const timedEpoch = randomUUID();
    await media.claim(a, timedRoom, timedEpoch);
    const restrictionId = randomUUID();
    await db.query(
      "INSERT INTO restrictions(id,user_id,actor,reason,until_at) VALUES($1,$2,$3,'fixture restriction',clock_timestamp()+interval '1 hour')",
      [restrictionId, b.userId, foreign.userId],
    );
    await assert.rejects(
      media.state(a, timedRoom, timedEpoch),
      code("COMMUNITY_RESTRICTED"),
    );
    await db.query("DELETE FROM restrictions WHERE id=$1", [restrictionId]);
    await db.query("INSERT INTO blocks(user_id,target_id) VALUES($1,$2)", [
      b.userId,
      a.userId,
    ]);
    await assert.rejects(
      media.state(a, timedRoom, timedEpoch),
      code("PARTNER_BLOCKED"),
    );
    await db.query("DELETE FROM blocks WHERE user_id=$1 AND target_id=$2", [
      b.userId,
      a.userId,
    ]);
    await db.query(
      "UPDATE matches SET deadline=clock_timestamp()+interval '2 seconds' WHERE id=$1",
      [timedRoom],
    );
    let locked!: () => void, unlock!: () => void;
    const holding = new Promise<void>((resolve) => {
      locked = resolve;
    });
    const release = new Promise<void>((resolve) => {
      unlock = resolve;
    });
    const blocker = db.transaction(async (tx) => {
      await tx.query(
        "SELECT 1 FROM community_room_media WHERE room_id=$1 FOR UPDATE",
        [timedRoom],
      );
      locked();
      await release;
    });
    try {
      await holding;
      const afterWait = media.claim(b, timedRoom, randomUUID()).then(
        (value) => ({ ok: true as const, value }),
        (error) => ({ ok: false as const, error }),
      );
      let confirmed = false;
      for (let i = 0; i < 100 && !confirmed; i++) {
        const waiting = await db.query<{
          waiting: boolean;
          before_deadline: boolean;
        }>(
          `SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE 'SELECT consent_revision,signal_sequence FROM community_room_media%') AS waiting,
          clock_timestamp()<deadline AS before_deadline FROM matches WHERE id=$1`,
          [timedRoom],
        );
        confirmed =
          waiting.rows[0]!.waiting && waiting.rows[0]!.before_deadline;
        if (!confirmed) await delay(10);
      }
      assert.ok(
        confirmed,
        "The media claim must be observed waiting on the actual room lock before expiry",
      );
      for (let i = 0; i < 200; i++) {
        if (
          (
            await db.query<{ expired: boolean }>(
              "SELECT clock_timestamp()>=deadline AS expired FROM matches WHERE id=$1",
              [timedRoom],
            )
          ).rows[0]!.expired
        )
          break;
        await delay(20);
      }
      unlock();
      await blocker;
      const result = await afterWait;
      assert.equal(
        result.ok,
        false,
        "Expiry must be checked after lock acquisition, not from a stale pre-wait clock",
      );
      if (!result.ok) assert.ok(code("MEDIA_ROOM_CLOSED")(result.error));
    } finally {
      unlock();
      await blocker;
    }
    const final = await snapshot();
    assert.deepEqual(final.submissions, before.submissions);
    assert.deepEqual(final.ranks, before.ranks);
  } finally {
    t.mock.restoreAll();
    await db.close();
  }
});
