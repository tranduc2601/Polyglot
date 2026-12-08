import type { Database, SqlClient } from "../../packages/runtime/database.js";

export async function migrateRoomSafety(db: Database) {
  await db.migrate("community-room-safety-v5a-001", `
    CREATE TABLE match_safety_events(match_id UUID PRIMARY KEY REFERENCES matches(id),actor UUID NOT NULL,reason TEXT NOT NULL CHECK(reason IN ('report','camera_off')),snapshot JSONB NOT NULL CHECK(jsonb_typeof(snapshot)='object'),created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp());
    CREATE TABLE match_safety_pairs(user_low UUID NOT NULL,user_high UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(user_low,user_high),CHECK(user_low<user_high));
    CREATE FUNCTION immutable_match_safety_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Safety evidence is immutable'; END $$;
    CREATE TRIGGER immutable_match_safety_event BEFORE UPDATE OR DELETE ON match_safety_events FOR EACH ROW EXECUTE FUNCTION immutable_match_safety_event();
  `);
}

export async function freezeRoomSafety(tx: SqlClient, match: { id: string; user_a: string; user_b: string; state: string; mode: string }, actor: string, reason: "report" | "camera_off") {
  const events = (await tx.query("SELECT id,user_id,client_id,created_at FROM room_messages WHERE match_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1024", [match.id])).rows;
  const messageEventCount = Number((await tx.query<{ count: string }>("SELECT count(*)::text AS count FROM room_messages WHERE match_id=$1", [match.id])).rows[0]!.count);
  const mediaPresent = (await tx.query("SELECT 1 FROM schema_migrations WHERE version='community-media-room-001'")).rows.length > 0;
  const sessions = mediaPresent ? (await tx.query("SELECT user_id,session_epoch,lease_until,closed,signal_count,description_count FROM community_room_media_sessions WHERE room_id=$1 ORDER BY user_id", [match.id])).rows : [];
  const signalReceipts = mediaPresent ? (await tx.query("SELECT sender_id,sender_epoch,request_id,payload_hash,sequence,received_at FROM community_room_media_signal_receipts WHERE room_id=$1 ORDER BY sequence LIMIT 4096", [match.id])).rows : [];
  const room = { id: match.id, userA: match.user_a, userB: match.user_b, mode: match.mode, state: match.state };
  const activeRankedFreeze = match.mode === "ranked" && match.state === "active";
  await tx.query("INSERT INTO match_safety_events(match_id,actor,reason,snapshot) VALUES($1,$2,$3,$4) ON CONFLICT(match_id) DO NOTHING", [match.id, actor, reason, JSON.stringify({ match: room, events, messageEventCount, eventsTruncated: messageEventCount > events.length, sessions, signalReceipts, basis: "server-session-events", mediaRecorded: false, activeRankedFreeze })]);
  await tx.query("INSERT INTO match_safety_pairs(user_low,user_high) VALUES(LEAST($1::uuid,$2::uuid),GREATEST($1::uuid,$2::uuid)) ON CONFLICT DO NOTHING", [match.user_a, match.user_b]);
  if (activeRankedFreeze) {
    const recentFreezes = Number((await tx.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM match_safety_events WHERE actor=$1 AND created_at>clock_timestamp()-interval '24 hours' AND snapshot->>'activeRankedFreeze'='true'",
      [actor],
    )).rows[0]!.count);
    if (recentFreezes >= 3) {
      const minutes = Math.min(60, 15 * (recentFreezes - 2));
      const level = Math.min(3, recentFreezes - 2);
      await tx.query(
        `INSERT INTO cooldowns(user_id,until_at,level,reason,last_triggered_at)
         VALUES($1,clock_timestamp()+$2*interval '1 minute',$3,'ranked_safety_freeze_review',clock_timestamp())
         ON CONFLICT(user_id) DO UPDATE SET
           until_at=GREATEST(cooldowns.until_at, EXCLUDED.until_at),
           level=GREATEST(cooldowns.level, EXCLUDED.level),
           reason='ranked_safety_freeze_review',
           last_triggered_at=clock_timestamp()`,
        [actor, minutes, level],
      );
    }
  }
  if (mediaPresent) {
    await tx.query("UPDATE community_room_media_sessions SET closed=true,lease_until=LEAST(lease_until,clock_timestamp()) WHERE room_id=$1", [match.id]);
    await tx.query("UPDATE community_room_media SET consent_revision=consent_revision+1 WHERE room_id=$1 AND consent_revision<2147483647", [match.id]);
    await tx.query("DELETE FROM community_room_media_signals WHERE room_id=$1", [match.id]);
    if ((await tx.query("SELECT 1 FROM schema_migrations WHERE version='community-media-recording-001'")).rows.length)
      await tx.query("UPDATE community_room_recording_requests SET state='stopped',revision=revision+1 WHERE room_id=$1 AND state IN ('requested','approved','recording')", [match.id]);
  }
  await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1 AND state IN ('offered','active')", [match.id]);
  await tx.query("UPDATE queue_tickets SET state='cancelled' WHERE match_id=$1 AND state IN ('offered','accepted')", [match.id]);
  if (match.mode === "practice") {
    await tx.query("INSERT INTO purged_chat_usage(user_id,created_at) SELECT user_id,created_at FROM room_messages WHERE match_id=$1", [match.id]);
    await tx.query("DELETE FROM room_messages WHERE match_id=$1", [match.id]);
  }
}
