import { randomUUID } from "node:crypto";
import type { Database } from "./database.js";
import { withDistributedLock } from "./concurrency.js";

export interface LeaseAcquisition {
  acquired: boolean;
  holderId: string;
  fencingToken: number;
  expiresAt: string;
}

/** Creates the singleton coordinator lease table and expiration index. */
export async function migrateLeaderLeases(db: Database): Promise<void> {
  await db.migrate(
    "runtime-leader-leases-001",
    `
    CREATE TABLE IF NOT EXISTS leader_leases (
      lease_name TEXT PRIMARY KEY,
      holder_id TEXT NOT NULL,
      fencing_token BIGINT NOT NULL DEFAULT 1,
      acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      renewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      expires_at TIMESTAMPTZ NOT NULL
    );
    CREATE INDEX IF NOT EXISTS leader_leases_expires_idx
      ON leader_leases(expires_at);
    `,
  );
}

/**
 * Lightweight PostgreSQL lease-table + advisory-lock leader elector with fencing tokens,
 * heartbeat renewal, bounded TTL, and graceful step-down for singleton workers.
 */
export function createLeaderElector(
  db: Database,
  options: {
    leaseName: string;
    holderId?: string;
    ttlMs?: number;
    renewIntervalMs?: number;
    onLeaderLost?: (err?: unknown) => void;
  },
) {
  const leaseName = options.leaseName.trim();
  if (!leaseName) throw new Error("leaseName is required.");
  const holderId = options.holderId?.trim() || `${leaseName}-${randomUUID()}`;
  const ttlMs = Math.max(500, Math.min(300_000, options.ttlMs ?? 15_000));
  const renewIntervalMs = Math.max(100, Math.min(ttlMs / 2, options.renewIntervalMs ?? Math.floor(ttlMs / 3)));

  let active = false;
  let fencingToken = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  let migrated = false;

  async function ensureTable() {
    if (migrated) return;
    await migrateLeaderLeases(db);
    migrated = true;
  }

  async function tryAcquire(nowMs = Date.now()): Promise<LeaseAcquisition> {
    await ensureTable();
    const nowIso = new Date(nowMs).toISOString();
    const expiresIso = new Date(nowMs + ttlMs).toISOString();

    return withDistributedLock(db, `leader:${leaseName}`, async (tx) => {
      const existing = (
        await tx.query<{
          holder_id: string;
          fencing_token: string | number;
          expires_at: Date;
        }>(
          "SELECT holder_id, fencing_token, expires_at FROM leader_leases WHERE lease_name=$1",
          [leaseName],
        )
      ).rows[0];

      if (!existing) {
        const inserted = (
          await tx.query<{ fencing_token: string | number; expires_at: Date }>(
            `INSERT INTO leader_leases(lease_name, holder_id, fencing_token, acquired_at, renewed_at, expires_at)
             VALUES ($1, $2, 1, $3::timestamptz, $3::timestamptz, $4::timestamptz)
             RETURNING fencing_token, expires_at`,
            [leaseName, holderId, nowIso, expiresIso],
          )
        ).rows[0]!;
        active = true;
        fencingToken = Number(inserted.fencing_token);
        return {
          acquired: true,
          holderId,
          fencingToken,
          expiresAt: new Date(inserted.expires_at).toISOString(),
        };
      }

      const existingExpiresMs = new Date(existing.expires_at).getTime();
      if (existing.holder_id === holderId) {
        const renewed = (
          await tx.query<{ fencing_token: string | number; expires_at: Date }>(
            `UPDATE leader_leases
             SET renewed_at = $3::timestamptz, expires_at = $4::timestamptz
             WHERE lease_name = $1 AND holder_id = $2
             RETURNING fencing_token, expires_at`,
            [leaseName, holderId, nowIso, expiresIso],
          )
        ).rows[0]!;
        active = true;
        fencingToken = Number(renewed.fencing_token);
        return {
          acquired: true,
          holderId,
          fencingToken,
          expiresAt: new Date(renewed.expires_at).toISOString(),
        };
      }

      if (existingExpiresMs <= nowMs) {
        // Lease expired: take over leadership and increment monotonic fencing token
        const taken = (
          await tx.query<{ fencing_token: string | number; expires_at: Date }>(
            `UPDATE leader_leases
             SET holder_id = $2,
                 fencing_token = fencing_token + 1,
                 acquired_at = $3::timestamptz,
                 renewed_at = $3::timestamptz,
                 expires_at = $4::timestamptz
             WHERE lease_name = $1
             RETURNING fencing_token, expires_at`,
            [leaseName, holderId, nowIso, expiresIso],
          )
        ).rows[0]!;
        active = true;
        fencingToken = Number(taken.fencing_token);
        return {
          acquired: true,
          holderId,
          fencingToken,
          expiresAt: new Date(taken.expires_at).toISOString(),
        };
      }

      active = false;
      return {
        acquired: false,
        holderId: existing.holder_id,
        fencingToken: Number(existing.fencing_token),
        expiresAt: new Date(existing.expires_at).toISOString(),
      };
    });
  }

  async function renew(nowMs = Date.now()): Promise<boolean> {
    await ensureTable();
    const nowIso = new Date(nowMs).toISOString();
    const expiresIso = new Date(nowMs + ttlMs).toISOString();
    const res = await db.query<{ fencing_token: string | number }>(
      `UPDATE leader_leases
       SET renewed_at = $3::timestamptz, expires_at = $4::timestamptz
       WHERE lease_name = $1 AND holder_id = $2 AND expires_at > $3::timestamptz
       RETURNING fencing_token`,
      [leaseName, holderId, nowIso, expiresIso],
    );
    if (!res.rows.length) {
      const wasActive = active;
      active = false;
      if (wasActive) options.onLeaderLost?.();
      return false;
    }
    active = true;
    fencingToken = Number(res.rows[0]!.fencing_token);
    return true;
  }

  async function stepDown(): Promise<void> {
    await ensureTable();
    active = false;
    await db.query(
      "DELETE FROM leader_leases WHERE lease_name=$1 AND holder_id=$2",
      [leaseName, holderId],
    );
  }

  async function start(): Promise<LeaseAcquisition> {
    const res = await tryAcquire();
    if (!timer) {
      timer = setInterval(() => {
        const op = active ? renew() : tryAcquire();
        void op.catch((err) => {
          active = false;
          options.onLeaderLost?.(err);
        });
      }, renewIntervalMs);
      timer.unref();
    }
    return res;
  }

  async function stop(): Promise<void> {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    await stepDown();
  }

  return {
    holderId,
    leaseName,
    tryAcquire,
    renew,
    stepDown,
    start,
    stop,
    isLeader: () => active,
    currentToken: () => fencingToken,
  };
}
