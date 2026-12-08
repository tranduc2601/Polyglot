import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";

export async function migrateAntiChurn(db: Database) {
  await db.migrate("community-anti-churn-v5a-001", `
    ALTER TABLE queue_tickets ADD COLUMN device_fingerprint TEXT, ADD COLUMN ip_fingerprint TEXT;
    ALTER TABLE cancellations ADD COLUMN device_fingerprint TEXT, ADD COLUMN ip_fingerprint TEXT;
    ALTER TABLE cooldowns ADD COLUMN level INTEGER NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 3),
      ADD COLUMN reason TEXT NOT NULL DEFAULT 'repeated_cancellation', ADD COLUMN last_triggered_at TIMESTAMPTZ;
    ALTER TABLE matches ADD COLUMN activated_at TIMESTAMPTZ;
    CREATE TABLE matchmaking_device_cooldowns(device_fingerprint TEXT PRIMARY KEY CHECK(device_fingerprint ~ '^[a-f0-9]{64}$'),until_at TIMESTAMPTZ NOT NULL,level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 3),reason TEXT NOT NULL,last_triggered_at TIMESTAMPTZ NOT NULL);
    CREATE INDEX cancellations_device_time ON cancellations(device_fingerprint,created_at);
  `);
  await db.migrate("community-anti-churn-v5c-001", `
    CREATE TABLE matchmaking_ip_cooldowns(
      ip_fingerprint TEXT PRIMARY KEY CHECK(ip_fingerprint ~ '^[a-f0-9]{64}$'),
      until_at TIMESTAMPTZ NOT NULL,
      level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 3),
      reason TEXT NOT NULL,
      last_triggered_at TIMESTAMPTZ NOT NULL
    );
    CREATE INDEX cancellations_ip_time ON cancellations(ip_fingerprint,created_at);
  `);
}

export async function matchmakingCooldown(tx: SqlClient, principal: Principal) {
  return (await tx.query<{ until_at: Date; reason: string; seconds: number }>(`
    SELECT until_at,reason,GREATEST(1,ceil(extract(epoch FROM until_at-clock_timestamp())))::int AS seconds FROM (
      SELECT until_at,reason FROM cooldowns WHERE user_id=$1
      UNION ALL SELECT until_at,reason FROM matchmaking_device_cooldowns WHERE device_fingerprint=$2
      UNION ALL SELECT until_at,reason FROM matchmaking_ip_cooldowns WHERE $3::boolean AND ip_fingerprint=$4
    ) AS limits WHERE until_at>clock_timestamp() ORDER BY until_at DESC LIMIT 1`,
    [principal.userId, principal.deviceFingerprint ?? "", Boolean(principal.freshDevice), principal.ipFingerprint ?? ""])).rows[0];
}

export async function requireMatchmakingAvailable(tx: SqlClient, principal: Principal) {
  const cooldown = await matchmakingCooldown(tx, principal);
  if (cooldown) throw new AppError(429, "MATCHMAKING_COOLDOWN", "Hãy chờ trước khi ghép lại.", {
    cooldownUntil: cooldown.until_at.toISOString(), reason: cooldown.reason, retryAfterSeconds: cooldown.seconds,
  });
}

export async function recordChurn(tx: SqlClient, userId: string) {
  const context = (await tx.query<{ device_fingerprint: string | null; ip_fingerprint: string | null }>(
    "SELECT device_fingerprint,ip_fingerprint FROM queue_tickets WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1", [userId])).rows[0];
  const device = context?.device_fingerprint ?? null;
  await tx.query("INSERT INTO cancellations(user_id,device_fingerprint,ip_fingerprint,created_at) VALUES($1,$2,$3,clock_timestamp())", [userId, device, context?.ip_fingerprint ?? null]);
  const counts = (await tx.query<{ own_count: string; device_count: string; level: number }>(`
    SELECT
    (SELECT count(*)::text FROM cancellations WHERE user_id=$1 AND created_at>clock_timestamp()-interval '5 minutes'
      AND created_at>COALESCE((SELECT last_triggered_at FROM cooldowns WHERE user_id=$1),'-infinity')) AS own_count,
    (SELECT count(*)::text FROM cancellations WHERE device_fingerprint=$2 AND created_at>clock_timestamp()-interval '5 minutes'
      AND created_at>COALESCE((SELECT last_triggered_at FROM matchmaking_device_cooldowns WHERE device_fingerprint=$2),'-infinity')) AS device_count,
    GREATEST(COALESCE((SELECT level FROM cooldowns WHERE user_id=$1),0),COALESCE((SELECT level FROM matchmaking_device_cooldowns WHERE device_fingerprint=$2),0))::int AS level`, [userId, device])).rows[0]!;
  if (Number(counts.own_count) < 3 && Number(counts.device_count) < 3) return;
  const level = Math.min(3, counts.level + 1), seconds = [60, 300, 900][level - 1]!;
  await tx.query(`INSERT INTO cooldowns(user_id,until_at,level,reason,last_triggered_at)
    VALUES($1,clock_timestamp()+$2*interval '1 second',$3,'repeated_cancellation',clock_timestamp())
    ON CONFLICT(user_id) DO UPDATE SET until_at=EXCLUDED.until_at,level=EXCLUDED.level,reason=EXCLUDED.reason,last_triggered_at=EXCLUDED.last_triggered_at`, [userId, seconds, level]);
  if (device) await tx.query(`INSERT INTO matchmaking_device_cooldowns(device_fingerprint,until_at,level,reason,last_triggered_at)
    VALUES($1,clock_timestamp()+$2*interval '1 second',$3,'repeated_cancellation',clock_timestamp())
    ON CONFLICT(device_fingerprint) DO UPDATE SET until_at=EXCLUDED.until_at,level=EXCLUDED.level,reason=EXCLUDED.reason,last_triggered_at=EXCLUDED.last_triggered_at`, [device, seconds, level]);
  if (context?.ip_fingerprint) await tx.query(`INSERT INTO matchmaking_ip_cooldowns(ip_fingerprint,until_at,level,reason,last_triggered_at)
    VALUES($1,clock_timestamp()+$2*interval '1 second',$3,'repeated_cancellation',clock_timestamp())
    ON CONFLICT(ip_fingerprint) DO UPDATE SET until_at=EXCLUDED.until_at,level=EXCLUDED.level,reason=EXCLUDED.reason,last_triggered_at=EXCLUDED.last_triggered_at`, [context.ip_fingerprint, seconds, level]);
  await tx.query("DELETE FROM cancellations WHERE user_id=$1 AND created_at<clock_timestamp()-interval '30 days'", [userId]);
}
