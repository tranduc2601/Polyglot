import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { AppError, type Principal } from "../packages/runtime/security.js";
import { createCommunityRepository } from "../apps/community/repository.js";
import { createCommunityMediaStore } from "../apps/community/media.js";

const principal = (): Principal => ({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" });
async function pair(repository: Awaited<ReturnType<typeof createCommunityRepository>>, a: Principal, b: Principal) {
  await repository.enqueue(a, { mode: "practice", language: "en" });
  const offered = await repository.enqueue(b, { mode: "practice", language: "en" });
  const id = offered.match!.id;
  await repository.ready(a, id);
  await repository.ready(b, id);
  return id;
}
async function sessionRows(db: Database, roomId: string) {
  return (await db.query<{ closed: boolean }>("SELECT closed FROM community_room_media_sessions WHERE room_id=$1 ORDER BY user_id", [roomId])).rows;
}

test("V5A churn: plain queue cancels are durable, replay safe and progress through60/300/900seconds", async () => {
  const db = await openDatabase({ name: "v5a-progressive-churn" });
  try {
    let repository = await createCommunityRepository(db);
    const user = principal();
    for (const seconds of [60, 300, 900]) {
      for (let index = 0; index < 3; index++) {
        await repository.enqueue(user, { mode: "practice", language: "en" });
        await Promise.all([repository.cancel(user), repository.cancel(user)]);
      }
      assert.ok((await repository.current(user)).cooldownUntil, "Three actual queue cancellations must start cooldown");
      repository = await createCommunityRepository(db);
      const denied = await repository.enqueue(user, { mode: "practice", language: "en" }).then(() => null, error => error);
      assert.ok(denied instanceof AppError);
      assert.equal(denied.code, "MATCHMAKING_COOLDOWN");
      const details = denied as AppError & { details: { cooldownUntil: string; reason: string; retryAfterSeconds: number } };
      assert.ok(Date.parse(details.details.cooldownUntil) > Date.now());
      assert.equal(details.details.reason, "repeated_cancellation");
      assert.ok(details.details.retryAfterSeconds <= seconds && details.details.retryAfterSeconds >= seconds - 2);
      await db.query("UPDATE cooldowns SET until_at=clock_timestamp()-interval '1 second' WHERE user_id=$1", [user.userId]);
    }
    assert.equal(Number((await db.query<{ count: string }>("SELECT count(*)::text AS count FROM cancellations WHERE user_id=$1", [user.userId])).rows[0]!.count), 9);
  } finally { await db.close(); }
});

test("V5A report: close both signaling sessions, freeze events and prevent re-pair without banning accounts", async () => {
  const db = await openDatabase({ name: "v5a-report-safety" });
  try {
    const repository = await createCommunityRepository(db), a = principal(), b = principal();
    const media = await createCommunityMediaStore(db, { timezoneFor: async () => "Asia/Saigon" });
    const id = await pair(repository, a, b);
    await media.room.claim(a, id, randomUUID());
    await media.room.claim(b, id, randomUUID());
    assert.deepEqual((await sessionRows(db, id)).map(row => row.closed), [false, false]);
    await repository.report(a, { targetId: b.userId, matchId: id, reason: "Harassment fixture" });
    assert.notEqual((await repository.current(a)).match!.state, "active");
    assert.deepEqual((await sessionRows(db, id)).map(row => row.closed), [true, true]);
    const frozen = (await db.query<{ reason: string; snapshot: unknown }>("SELECT reason,snapshot FROM match_safety_events WHERE match_id=$1", [id])).rows;
    assert.equal(frozen.length, 1);
    assert.equal(frozen[0]!.reason, "report");
    assert.ok(frozen[0]!.snapshot);
    await assert.rejects(db.query("UPDATE match_safety_events SET snapshot='{}'::jsonb WHERE match_id=$1", [id]), /immutable/);
    await assert.rejects(db.query("DELETE FROM match_safety_events WHERE match_id=$1", [id]), /immutable/);
    assert.equal((await db.query("SELECT 1 FROM restrictions")).rows.length, 0);
    assert.equal((await db.query("SELECT 1 FROM cancellations")).rows.length, 0, "A safety report is not churn");
    assert.equal((await repository.enqueue(a, { mode: "practice", language: "en" })).match, null);
    assert.equal((await repository.enqueue(b, { mode: "practice", language: "en" })).match, null);
  } finally { await db.close(); }
});

test("V5A camera withdrawal: camera off closes both sessions and freezes safety state", async () => {
  const db = await openDatabase({ name: "v5a-camera-safety" });
  try {
    const repository = await createCommunityRepository(db), a = principal(), b = principal();
    const media = await createCommunityMediaStore(db, { timezoneFor: async () => "Asia/Saigon" });
    const saved = await media.savePreferences(a, { requestId: randomUUID(), expectedRevision: 0,
      preferences: { sendCamera: true, receiveCamera: true, microphone: false, recordingRequested: false } });
    const id = await pair(repository, a, b);
    await media.room.claim(a, id, randomUUID());
    await media.room.claim(b, id, randomUUID());
    await db.query("INSERT INTO community_media_commands(user_id,request_id,payload_hash,response) SELECT $1,gen_random_uuid(),repeat('0',64),'{}'::jsonb FROM generate_series(1,127)", [a.userId]);
    await media.savePreferences(a, { requestId: randomUUID(), expectedRevision: saved.revision,
      preferences: { sendCamera: false, receiveCamera: false, microphone: false, recordingRequested: false } });
    assert.deepEqual((await sessionRows(db, id)).map(row => row.closed), [true, true]);
    assert.notEqual((await repository.current(a)).match!.state, "active");
    assert.equal((await db.query("SELECT 1 FROM match_safety_events WHERE match_id=$1 AND reason='camera_off'", [id])).rows.length, 1);
  } finally { await db.close(); }
});

test("V5A churn: signed device cooldown follows accounts while a shared IP never penalizes another device", async () => {
  const db = await openDatabase({ name: "v5a-device-cooldown" });
  try {
    const repository = await createCommunityRepository(db);
    const a = { ...principal(), deviceFingerprint: "a".repeat(64), ipFingerprint: "f".repeat(64) };
    const sameDevice = { ...principal(), deviceFingerprint: "a".repeat(64), ipFingerprint: "e".repeat(64) };
    const sharedIp = { ...principal(), deviceFingerprint: "b".repeat(64), ipFingerprint: "f".repeat(64) };
    for (let index = 0; index < 3; index++) {
      await repository.enqueue(a, { mode: "practice", language: "en" });
      await repository.cancel(a);
    }
    await assert.rejects(repository.enqueue(sameDevice, { mode: "practice", language: "en" }), error => error instanceof AppError && error.code === "MATCHMAKING_COOLDOWN");
    assert.ok((await repository.enqueue(sharedIp, { mode: "practice", language: "en" })).ticket);
    assert.equal((await db.query("SELECT 1 FROM cancellations WHERE device_fingerprint=$1 AND ip_fingerprint=$2", [a.deviceFingerprint, a.ipFingerprint])).rows.length, 3);
  } finally { await db.close(); }
});
