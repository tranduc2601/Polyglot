import type { Database, SqlClient } from "../../packages/runtime/database.js";
import type { Principal } from "../../packages/runtime/security.js";
import { ianaTimezone, streakDate } from "../../packages/runtime/iana-timezone.js";

export async function migrateStreaks(db: Database) {
  await db.migrate("learning-streak-v5a-001", `
    CREATE TABLE learning_streak_accounts(user_id UUID PRIMARY KEY,timezone TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0));
    CREATE TABLE learning_streak_events(user_id UUID NOT NULL REFERENCES learning_streak_accounts(user_id),kind TEXT NOT NULL CHECK(kind IN ('lesson','checkpoint','srs','mock')),source_id UUID NOT NULL,server_time TIMESTAMPTZ NOT NULL,timezone TEXT NOT NULL,credit_day TEXT NOT NULL CHECK(credit_day ~ '^\\d{4}-\\d{2}-\\d{2}$'),PRIMARY KEY(user_id,kind,source_id));
    CREATE INDEX learning_streak_day ON learning_streak_events(user_id,credit_day);
  `);
}

export async function streakClock(tx: SqlClient, p: Principal) {
  const zone = ianaTimezone(p.ianaTimezone ?? "Asia/Saigon");
  if (p.ianaTimezone)
    await tx.query(`INSERT INTO learning_streak_accounts(user_id,timezone,revision) VALUES($1,$2,$3)
      ON CONFLICT(user_id) DO UPDATE SET timezone=EXCLUDED.timezone,revision=EXCLUDED.revision
      WHERE learning_streak_accounts.revision<=EXCLUDED.revision`, [p.userId, zone, p.timezoneRevision ?? 0]);
  else await tx.query("INSERT INTO learning_streak_accounts(user_id,timezone) VALUES($1,$2) ON CONFLICT DO NOTHING", [p.userId, zone]);
  const row = (await tx.query<{ timezone: string; revision: number }>("SELECT timezone,revision FROM learning_streak_accounts WHERE user_id=$1 FOR UPDATE", [p.userId])).rows[0]!;
  const now = (await tx.query<{ at: Date }>("SELECT clock_timestamp() AS at")).rows[0]!.at;
  return { now, timezone: row.timezone, revision: row.revision, day: streakDate(now, row.timezone) };
}

export async function readStreakClock(client: SqlClient, p: Principal) {
  const row = (
    await client.query<{ timezone: string; revision: number; at: Date }>(
      "SELECT timezone,revision,clock_timestamp() AS at FROM learning_streak_accounts WHERE user_id=$1",
      [p.userId],
    )
  ).rows[0];
  if (row) {
    const incomingZone = p.ianaTimezone ? ianaTimezone(p.ianaTimezone) : null;
    const incomingRev = p.timezoneRevision ?? 0;
    const timezone =
      incomingZone !== null && incomingRev >= row.revision ? incomingZone : row.timezone;
    const revision = incomingZone !== null && incomingRev > row.revision ? incomingRev : row.revision;
    return { now: row.at, timezone, revision, day: streakDate(row.at, timezone) };
  }
  const now = (await client.query<{ at: Date }>("SELECT clock_timestamp() AS at")).rows[0]!.at;
  const timezone = ianaTimezone(p.ianaTimezone ?? "Asia/Saigon");
  return { now, timezone, revision: p.timezoneRevision ?? 0, day: streakDate(now, timezone) };
}

export async function recordStreakActivity(tx: SqlClient, principal: Principal, kind: "lesson" | "checkpoint" | "srs" | "mock", sourceId: string,
  options: { legacyActivityId?: string; acceptedAt?: Date; acceptedTimezone?: string } = {}) {
  const clock = await streakClock(tx, principal);
  const at = options.acceptedAt ?? clock.now;
  const zone = ianaTimezone(options.acceptedTimezone ?? clock.timezone);
  const day = streakDate(at, zone);
  await tx.query("INSERT INTO learning_streak_events(user_id,kind,source_id,server_time,timezone,credit_day) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(user_id,kind,source_id) DO NOTHING", [principal.userId, kind, sourceId, at, zone, day]);
  if (options.legacyActivityId)
    await tx.query("INSERT INTO daily_credits(user_id,day,activity_id) VALUES($1,$2,$3) ON CONFLICT(user_id,day) DO NOTHING", [principal.userId, day, options.legacyActivityId]);
}

export async function streakCalendar(db: Database, principal: Principal) {
  const incomingZone = principal.ianaTimezone
    ? ianaTimezone(principal.ianaTimezone)
    : null;
  const incomingRevision = principal.timezoneRevision ?? 0;
  let existing = (
    await db.query<{ timezone: string; revision: number }>(
      "SELECT timezone,revision FROM learning_streak_accounts WHERE user_id=$1",
      [principal.userId],
    )
  ).rows[0];
  if (
    !existing ||
    (incomingZone !== null &&
      (incomingRevision > existing.revision ||
        (incomingRevision === existing.revision &&
          incomingZone !== existing.timezone)))
  ) {
    const zone = incomingZone ?? "Asia/Saigon";
    if (incomingZone !== null) {
      await db.query(
        `INSERT INTO learning_streak_accounts(user_id,timezone,revision) VALUES($1,$2,$3)
         ON CONFLICT(user_id) DO UPDATE SET timezone=EXCLUDED.timezone,revision=EXCLUDED.revision
         WHERE learning_streak_accounts.revision<=EXCLUDED.revision`,
        [principal.userId, zone, incomingRevision],
      );
    } else {
      await db.query(
        "INSERT INTO learning_streak_accounts(user_id,timezone) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [principal.userId, zone],
      );
    }
    existing = (
      await db.query<{ timezone: string; revision: number }>(
        "SELECT timezone,revision FROM learning_streak_accounts WHERE user_id=$1",
        [principal.userId],
      )
    ).rows[0]!;
  }
  const now = (await db.query<{ at: Date }>("SELECT clock_timestamp() AS at"))
    .rows[0]!.at;
  const today = streakDate(now, existing.timezone);
  const days = (
    await db.query<{ day: string }>(
      `SELECT day FROM daily_credits WHERE user_id=$1 UNION
       SELECT credit_day AS day FROM learning_streak_events WHERE user_id=$1 ORDER BY day DESC LIMIT 366`,
      [principal.userId],
    )
  ).rows.map((row) => row.day);
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!days.includes(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  for (const day of days) {
    if (day > today) continue;
    if (day !== cursor.toISOString().slice(0, 10)) break;
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return {
    streak,
    days,
    timezone: existing.timezone,
    serverTime: now.toISOString(),
  };
}
