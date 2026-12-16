import { createHash } from "node:crypto";

export interface ShardRouter {
  route(key: string): string;
  routeAll(): string[];
  shardCount(): number;
  isSingleShard(): boolean;
}

const SHARD_ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/i;

function hashRingPoint(input: string): number {
  const digest = createHash("sha256").update(input).digest();
  return digest.readUInt32BE(0);
}

/**
 * Consistent-hash shard router. Defaults to zero-overhead single-shard mode when <=1 shard
 * is configured, and uses a virtual-node SHA-256 hash ring when multiple shards exist.
 */
export function createConsistentHashShardRouter(
  shards: readonly string[],
  options: { virtualNodes?: number } = {},
): ShardRouter {
  const unique = [...new Set(shards.map((s) => s.trim()).filter(Boolean))];
  for (const s of unique) {
    if (!SHARD_ID_RE.test(s)) {
      throw new Error(`Invalid shard identifier: ${s}`);
    }
  }
  const normalized = unique.length > 0 ? unique : ["primary"];

  if (normalized.length === 1) {
    const single = normalized[0]!;
    return {
      route: () => single,
      routeAll: () => [single],
      shardCount: () => 1,
      isSingleShard: () => true,
    };
  }

  const vnodes = Math.max(8, Math.min(512, options.virtualNodes ?? 128));
  const ring: Array<{ point: number; shard: string }> = [];
  for (const shard of normalized) {
    for (let i = 0; i < vnodes; i++) {
      ring.push({ point: hashRingPoint(`${shard}#${i}`), shard });
    }
  }
  ring.sort((a, b) => a.point - b.point || (a.shard < b.shard ? -1 : 1));

  return {
    route(key: string): string {
      const target = hashRingPoint(key);
      let lo = 0;
      let hi = ring.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (ring[mid]!.point < target) lo = mid + 1;
        else hi = mid;
      }
      const chosen = ring[lo]!.point >= target ? ring[lo]! : ring[0]!;
      return chosen.shard;
    },
    routeAll: () => [...normalized],
    shardCount: () => normalized.length,
    isSingleShard: () => false,
  };
}

/** Builds a ShardRouter from `DB_SHARD_IDS` (defaults to single `"primary"` shard). */
export function createShardRouterFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  varName = "DB_SHARD_IDS",
): ShardRouter {
  const raw = env[varName]?.trim() ?? "";
  const shards = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return createConsistentHashShardRouter(shards.length ? shards : ["primary"]);
}
