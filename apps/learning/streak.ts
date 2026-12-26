import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { hasMigration } from "../../packages/runtime/database.js";
import type { Principal } from "../../packages/runtime/security.js";
import { ianaTimezone, streakDate, utcDayKey } from "../../packages/runtime/iana-timezone.js";
import {
  PET_RECOVERY_STREAK_TARGET,
  advanceRecoveryStreak,
} from "../../packages/contracts/pet.js";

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
  const row = (await tx.query<{ timezone: string; revision: number; at: Date }>(
    "SELECT timezone,revision,clock_timestamp() AS at FROM learning_streak_accounts WHERE user_id=$1 FOR UPDATE",
    [p.userId],
  )).rows[0]!;
  return { now: row.at, timezone: row.timezone, revision: row.revision, day: streakDate(row.at, row.timezone) };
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

export async function recordPetRecoveryStudyDay(
  tx: SqlClient,
  userId: string,
  studyDayYmd: string,
  now: Date,
): Promise<void> {
  if (!(await hasMigration(tx, "learning-pet-v2-multipet"))) return;
  const rows = (
    await tx.query<{
      id: string;
      hunger: number;
      mood_score: number;
      affinity: number;
      locked_at: Date | null;
      locked_until: Date | null;
      recovery_streak_target: number;
      recovery_streak_days: number;
      last_recovery_day: string | null;
    }>(
      `SELECT id, hunger, mood_score, affinity, locked_at, locked_until,
              recovery_streak_target, recovery_streak_days, last_recovery_day
       FROM learner_pet_collection
       WHERE user_id = $1
       FOR UPDATE`,
      [userId],
    )
  ).rows;
  if (!rows.length) return;
  const nowIso = now.toISOString();
  const nowMs = now.getTime();
  const updateIds: string[] = [];
  const updateOps: string[] = [];
  const updateRecoveryDays: number[] = [];
  const updateLastRecoveryDays: (string | null)[] = [];

  for (const row of rows) {
    if (row.locked_at) {
      const target = Math.min(
        PET_RECOVERY_STREAK_TARGET,
        Math.max(1, row.recovery_streak_target || PET_RECOVERY_STREAK_TARGET),
      );
      const step = advanceRecoveryStreak({
        currentDays: row.recovery_streak_days,
        lastRecoveryDay: row.last_recovery_day,
        studyDayYmd,
        targetDays: target,
      });
      const lockedUntilMs = row.locked_until ? new Date(row.locked_until).getTime() : nowMs;
      if (step.reachedTarget && nowMs >= lockedUntilMs) {
        updateIds.push(row.id);
        updateOps.push("unlock");
        updateRecoveryDays.push(0);
        updateLastRecoveryDays.push(null);
      } else if (step.incremented || step.reset) {
        updateIds.push(row.id);
        updateOps.push("progress");
        updateRecoveryDays.push(step.recoveryStreakDays);
        updateLastRecoveryDays.push(step.lastRecoveryDay);
      } else {
        updateIds.push(row.id);
        updateOps.push("touch");
        updateRecoveryDays.push(row.recovery_streak_days);
        updateLastRecoveryDays.push(row.last_recovery_day);
      }
    } else if (row.last_recovery_day !== studyDayYmd) {
      updateIds.push(row.id);
      updateOps.push("affinity");
      updateRecoveryDays.push(row.recovery_streak_days);
      updateLastRecoveryDays.push(studyDayYmd);
    } else {
      updateIds.push(row.id);
      updateOps.push("touch");
      updateRecoveryDays.push(row.recovery_streak_days);
      updateLastRecoveryDays.push(row.last_recovery_day);
    }
  }

  if (updateIds.length > 0) {
    await tx.query(
      `UPDATE learner_pet_collection AS p
       SET locked_at = CASE WHEN u.op = 'unlock' THEN NULL ELSE p.locked_at END,
           offline_duration_ms = CASE WHEN u.op = 'unlock' THEN 0 ELSE p.offline_duration_ms END,
           locked_until = CASE WHEN u.op = 'unlock' THEN NULL ELSE p.locked_until END,
           recovery_streak_days = CASE
             WHEN u.op = 'unlock' THEN 0
             WHEN u.op = 'progress' THEN u.recovery_streak_days
             ELSE p.recovery_streak_days
           END,
           last_recovery_day = CASE
             WHEN u.op = 'unlock' THEN NULL
             WHEN u.op IN ('progress', 'affinity') THEN u.last_recovery_day
             ELSE p.last_recovery_day
           END,
           hunger = CASE WHEN u.op = 'unlock' THEN GREATEST(p.hunger, 60) ELSE p.hunger END,
           mood_score = CASE WHEN u.op = 'unlock' THEN GREATEST(p.mood_score, 65) ELSE p.mood_score END,
           affinity = CASE
             WHEN u.op = 'unlock' THEN GREATEST(p.affinity, 50)
             WHEN u.op = 'affinity' THEN LEAST(100, p.affinity + 3)
             ELSE p.affinity
           END,
           vitals_at = CASE WHEN u.op = 'unlock' THEN $5::timestamptz ELSE p.vitals_at END,
           last_active_at = $5::timestamptz
       FROM unnest(
         $1::uuid[],
         $2::text[],
         $3::integer[],
         $4::text[]
       ) AS u(id, op, recovery_streak_days, last_recovery_day)
       WHERE p.id = u.id
         AND p.user_id = $6`,
      [updateIds, updateOps, updateRecoveryDays, updateLastRecoveryDays, nowIso, userId],
    );
  }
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
  await recordPetRecoveryStudyDay(tx, principal.userId, day, at);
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
  const cutoffDate = new Date(`${today}T00:00:00Z`);
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - 366);
  const minDay = utcDayKey(cutoffDate);
  const days = (
    await db.query<{ day: string }>(
      `SELECT day FROM daily_credits WHERE user_id=$1 AND day >= $2 UNION
       SELECT credit_day AS day FROM learning_streak_events WHERE user_id=$1 AND credit_day >= $2 ORDER BY day DESC LIMIT 366`,
      [principal.userId, minDay],
    )
  ).rows.map((row) => row.day);
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!days.includes(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  for (const day of days) {
    if (day > today) continue;
    if (day !== utcDayKey(cursor)) break;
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
