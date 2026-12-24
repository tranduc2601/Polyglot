import type { FastifyReply } from "fastify";
import { advisoryLock, type Database } from "./database.js";
import type { RedisClient } from "./redis.js";

export interface RateLimitPolicy {
  burst: number;
  perSecond: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

export interface RateLimitStore {
  take(
    key: string,
    policy: RateLimitPolicy,
    now?: number,
  ): RateLimitResult | Promise<RateLimitResult>;
}

/**
 * Bounded in-memory token bucket store (default for single-node & PGlite dev).
 * Fail-closed when saturated: expired entries are pruned first, never active keys.
 */
export class MemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, { at: number; policy: RateLimitPolicy }>();
  private readonly sweeper: ReturnType<typeof setInterval>;

  constructor(private readonly capacity = 20_000) {
    this.sweeper = setInterval(() => {
      const now = performance.now();
      for (const [id, value] of this.buckets) {
        if (now >= value.at) this.buckets.delete(id);
      }
    }, 60_000);
    this.sweeper.unref();
  }

  take(key: string, policy: RateLimitPolicy, now = performance.now()): RateLimitResult {
    let row = this.buckets.get(key);
    if (row) {
      this.buckets.delete(key);
      this.buckets.set(key, row);
    } else {
      if (this.buckets.size >= this.capacity) {
        for (const [id, value] of this.buckets) {
          if (now >= value.at) this.buckets.delete(id);
        }
        if (this.buckets.size >= this.capacity) {
          return {
            allowed: false,
            retryAfterSeconds: 1,
            limit: policy.burst,
            remaining: 0,
            resetSeconds: 1,
          };
        }
      }
      row = { at: now, policy };
      this.buckets.set(key, row);
    }

    const interval = 1000 / policy.perSecond;
    const availableAt = row.at - (policy.burst - 1) * interval;
    if (now < availableAt) {
      const retryAfterSeconds = Math.max(1, Math.ceil((availableAt - now) / 1000));
      const resetSeconds = Math.max(1, Math.ceil((row.at - now) / 1000));
      return {
        allowed: false,
        retryAfterSeconds,
        limit: policy.burst,
        remaining: 0,
        resetSeconds,
      };
    }

    row.at = Math.max(now, row.at) + interval;
    const usedSlots = Math.ceil((row.at - now) / interval);
    const remaining = Math.max(0, policy.burst - usedSlots);
    const resetSeconds = Math.max(1, Math.ceil((row.at - now) / 1000));
    return {
      allowed: true,
      retryAfterSeconds: 0,
      limit: policy.burst,
      remaining,
      resetSeconds,
    };
  }

  close(): void {
    clearInterval(this.sweeper);
  }
}

/**
 * Shared DB-backed token bucket store for multi-replica Docker PostgreSQL deployments.
 * Works identically on both PG18 and local PGlite for testing.
 */
// shortcut: process-local MemoryRateLimitStore stays default for single-node/PGlite gateway; wire PostgresRateLimitStore when running >1 gateway replica.
export class PostgresRateLimitStore implements RateLimitStore {
  private migrated = false;

  constructor(private readonly db: Database) {}

  async migrate(): Promise<void> {
    if (this.migrated) return;
    await this.db.migrate(
      "runtime-rate-limit-001",
      `
      CREATE TABLE IF NOT EXISTS rate_limit_buckets (
        key TEXT PRIMARY KEY,
        available_at_ms DOUBLE PRECISION NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS rate_limit_buckets_updated_idx
        ON rate_limit_buckets(updated_at);
      `,
    );
    this.migrated = true;
  }

  async take(
    key: string,
    policy: RateLimitPolicy,
    now = Date.now(),
  ): Promise<RateLimitResult> {
    await this.migrate();
    const interval = 1000 / policy.perSecond;
    const windowMs = (policy.burst - 1) * interval;

    return this.db.transaction(async (tx) => {
      await advisoryLock(tx, this.db.mode, `rl:${key}`);
      const existing = (
        await tx.query<{ available_at_ms: number }>(
          "SELECT available_at_ms FROM rate_limit_buckets WHERE key=$1",
          [key],
        )
      ).rows[0];

      const rowAt = existing ? Number(existing.available_at_ms) : now;
      const availableAt = rowAt - windowMs;
      if (now < availableAt) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((availableAt - now) / 1000)),
          limit: policy.burst,
          remaining: 0,
          resetSeconds: Math.max(1, Math.ceil((rowAt - now) / 1000)),
        };
      }

      const nextAt = Math.max(now, rowAt) + interval;
      await tx.query(
        `INSERT INTO rate_limit_buckets(key, available_at_ms, updated_at)
         VALUES ($1, $2, now())
         ON CONFLICT (key) DO UPDATE SET
           available_at_ms = EXCLUDED.available_at_ms,
           updated_at = now()`,
        [key, nextAt],
      );
      const usedSlots = Math.ceil((nextAt - now) / interval);
      return {
        allowed: true,
        retryAfterSeconds: 0,
        limit: policy.burst,
        remaining: Math.max(0, policy.burst - usedSlots),
        resetSeconds: Math.max(1, Math.ceil((nextAt - now) / 1000)),
      };
    });
  }
}

const REDIS_GCRA_LUA = [
  "local t = redis.call('TIME')",
  "local now = (tonumber(t[1]) * 1000) + math.floor(tonumber(t[2]) / 1000)",
  "local burst = tonumber(ARGV[1])",
  "local interval = 1000.0 / tonumber(ARGV[2])",
  "local windowMs = (burst - 1) * interval",
  "local cur = tonumber(redis.call('GET', KEYS[1])) or now",
  "local availableAt = cur - windowMs",
  "if now < availableAt then",
  "  local retry = math.max(1, math.ceil((availableAt - now) / 1000))",
  "  local reset = math.max(1, math.ceil((cur - now) / 1000))",
  "  return {0, retry, 0, reset}",
  "end",
  "local nextAt = math.max(now, cur) + interval",
  "local ttlMs = math.max(5000, math.ceil(nextAt - now) + 5000)",
  "redis.call('SET', KEYS[1], string.format('%.3f', nextAt), 'PX', ttlMs)",
  "local used = math.ceil((nextAt - now) / interval)",
  "local rem = math.max(0, burst - used)",
  "local reset = math.max(1, math.ceil((nextAt - now) / 1000))",
  "return {1, 0, rem, reset}",
].join("\n");

export class RedisRateLimitStore implements RateLimitStore {
  private readonly fallback: MemoryRateLimitStore;
  private readonly keyPrefix: string;
  private readonly failClosed: boolean;

  constructor(
    private readonly redis: RedisClient,
    options: {
      keyPrefix?: string;
      fallbackCapacity?: number;
      failClosed?: boolean;
    } = {},
  ) {
    this.keyPrefix = options.keyPrefix ?? "pg:rl:";
    this.fallback = new MemoryRateLimitStore(options.fallbackCapacity ?? 10_000);
    this.failClosed = options.failClosed ?? false;
  }

  async take(
    key: string,
    policy: RateLimitPolicy,
    now?: number,
  ): Promise<RateLimitResult> {
    try {
      const raw = await this.redis.eval<unknown[]>(
        REDIS_GCRA_LUA,
        [`${this.keyPrefix}${key}`],
        [policy.burst, policy.perSecond],
      );
      if (Array.isArray(raw) && raw.length >= 4) {
        return {
          allowed: Number(raw[0]) === 1,
          retryAfterSeconds: Number(raw[1]),
          limit: policy.burst,
          remaining: Number(raw[2]),
          resetSeconds: Number(raw[3]),
        };
      }
      throw new Error("Unexpected GCRA Lua reply");
    } catch {
      if (this.failClosed) {
        return {
          allowed: false,
          retryAfterSeconds: 1,
          limit: policy.burst,
          remaining: 0,
          resetSeconds: 1,
        };
      }
      const reduced: RateLimitPolicy = {
        burst: Math.max(1, Math.ceil(policy.burst / 4)),
        perSecond: Math.max(0.1, policy.perSecond / 4),
      };
      return this.fallback.take(key, reduced, now);
    }
  }

  close(): void {
    this.fallback.close();
  }
}

/** Emits RFC-aligned RateLimit headers (plus Retry-After when throttled). */
export function applyRateLimitHeaders(
  reply: FastifyReply,
  result: RateLimitResult,
): void {
  reply.header("ratelimit-limit", String(result.limit));
  reply.header("ratelimit-remaining", String(result.remaining));
  reply.header("ratelimit-reset", String(result.resetSeconds));
  if (!result.allowed && result.retryAfterSeconds > 0) {
    reply.header("retry-after", String(result.retryAfterSeconds));
  }
}
