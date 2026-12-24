import { randomUUID } from "node:crypto";
import type { RedisClient } from "./redis.js";
import { BoundedLruCache } from "./runtime-safety.js";
import { readSecretEnv } from "./secrets.js";

export interface CacheInvalidationMessage {
  op: "key" | "tag" | "prefix" | "clear";
  target?: string;
  origin?: string;
}

export interface CacheStoreAdapter {
  get<T>(key: string): Promise<T | undefined> | T | undefined;
  set<T>(
    key: string,
    value: T,
    ttlMs: number,
    tags?: readonly string[],
  ): Promise<void> | void;
  delete(key: string): Promise<boolean> | boolean;
  deleteByTag(tag: string): Promise<number> | number;
  deleteByPrefix?(prefix: string): Promise<number> | number;
  clear(): Promise<void> | void;
  size?(): number;
  onRemoteInvalidate?(
    listener: (msg: CacheInvalidationMessage) => void,
  ): () => void;
  ready?(): Promise<void>;
  close?(): Promise<void> | void;
}

export type ExternalCacheStoreFactory = (options: {
  name: string;
  maxEntries: number;
  defaultTtlMs: number;
  env: Record<string, string | undefined>;
}) => CacheStoreAdapter;

let registeredExternalStoreFactory: ExternalCacheStoreFactory | null = null;

/** Registers a Redis/Valkey/Memcached backend factory for `CACHE_BACKEND=external` or `REDIS_URL`. */
export function registerExternalCacheStore(
  factory: ExternalCacheStoreFactory | null,
): void {
  registeredExternalStoreFactory = factory;
}

/** Bounded LRU+TTL in-memory cache store with reverse tag indexing. */
export class MemoryCacheStore implements CacheStoreAdapter {
  private readonly lru: BoundedLruCache<string, unknown>;
  private readonly keyTags = new Map<string, string[]>();
  private readonly tagKeys = new Map<string, Set<string>>();

  constructor(options: {
    maxEntries?: number;
    defaultTtlMs?: number;
    now?: () => number;
  } = {}) {
    this.lru = new BoundedLruCache<string, unknown>({
      maxEntries: options.maxEntries ?? 512,
      ttlMs: options.defaultTtlMs ?? 30_000,
      now: options.now,
    });
  }

  get<T>(key: string): T | undefined {
    const hit = this.lru.get(key) as T | undefined;
    if (hit === undefined && this.keyTags.has(key)) {
      this.detachKeyTags(key);
    }
    return hit;
  }

  set<T>(
    key: string,
    value: T,
    ttlMs: number,
    tags?: readonly string[],
  ): void {
    this.detachKeyTags(key);
    this.lru.set(key, value, ttlMs);
    if (tags && tags.length > 0) {
      const unique = [...new Set(tags)];
      this.keyTags.set(key, unique);
      for (const tag of unique) {
        let bucket = this.tagKeys.get(tag);
        if (!bucket) {
          bucket = new Set<string>();
          this.tagKeys.set(tag, bucket);
        }
        bucket.add(key);
      }
    }
  }

  delete(key: string): boolean {
    this.detachKeyTags(key);
    return this.lru.delete(key);
  }

  deleteByTag(tag: string): number {
    const keys = this.tagKeys.get(tag);
    if (!keys) return 0;
    let removed = 0;
    for (const key of [...keys]) {
      if (this.delete(key)) removed += 1;
    }
    this.tagKeys.delete(tag);
    return removed;
  }

  deleteByPrefix(prefix: string): number {
    let removed = 0;
    for (const key of [...this.keyTags.keys()]) {
      if (key.startsWith(prefix) && this.delete(key)) removed += 1;
    }
    return removed;
  }

  clear(): void {
    this.lru.clear();
    this.keyTags.clear();
    this.tagKeys.clear();
  }

  size(): number {
    return this.lru.size;
  }

  private detachKeyTags(key: string): void {
    const priorTags = this.keyTags.get(key);
    if (!priorTags) return;
    this.keyTags.delete(key);
    for (const tag of priorTags) {
      const bucket = this.tagKeys.get(tag);
      if (!bucket) continue;
      bucket.delete(key);
      if (bucket.size === 0) this.tagKeys.delete(tag);
    }
  }
}

const REDIS_CACHE_DELETE_TAG_LUA = [
  "local members = redis.call('SMEMBERS', KEYS[1])",
  "local deleted = 0",
  "for i = 1, #members do",
  "  deleted = deleted + redis.call('UNLINK', ARGV[1] .. members[i])",
  "end",
  "redis.call('UNLINK', KEYS[1])",
  "redis.call('PUBLISH', KEYS[2], ARGV[2])",
  "return deleted",
].join("\n");

function escapeScanGlob(value: string): string {
  return value.replace(/[\\*?\[\]]/g, (ch) => `\\${ch}`);
}

export class RedisCacheStore implements CacheStoreAdapter {
  private readonly name: string;
  private readonly keyPrefix: string;
  private readonly tagPrefix: string;
  private readonly invChannel: string;
  private readonly originId = randomUUID();
  private readonly listeners = new Set<(msg: CacheInvalidationMessage) => void>();
  private subClient: RedisClient | null = null;
  private subReady: Promise<void> | null = null;
  private closed = false;

  constructor(
    private readonly redis: RedisClient,
    options: { name?: string; defaultTtlMs?: number } = {},
  ) {
    this.name = options.name ?? "app";
    this.keyPrefix = `pg:cache:${this.name}:k:`;
    this.tagPrefix = `pg:cache:${this.name}:t:`;
    this.invChannel = `pg:cache:${this.name}:inv`;
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      const raw = await this.redis.cmd<string | null>("GET", `${this.keyPrefix}${key}`);
      if (raw === null || raw === undefined) return undefined;
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }

  async set<T>(
    key: string,
    value: T,
    ttlMs: number,
    tags?: readonly string[],
  ): Promise<void> {
    try {
      const ms = Math.max(1, Math.trunc(ttlMs));
      const payload = JSON.stringify(value);
      const cmds: (string | number)[][] = [
        ["SET", `${this.keyPrefix}${key}`, payload, "PX", ms],
      ];
      if (tags && tags.length > 0) {
        const tagTtl = ms + 5000;
        for (const tag of new Set(tags)) {
          const tagKey = `${this.tagPrefix}${tag}`;
          cmds.push(["SADD", tagKey, key]);
          cmds.push(["PEXPIRE", tagKey, tagTtl]);
        }
      }
      await this.redis.pipeline(cmds);
    } catch {
      return;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      const removed = Number(
        await this.redis.cmd<number>("UNLINK", `${this.keyPrefix}${key}`),
      );
      await this.publishInvalidation({ op: "key", target: key });
      return removed > 0;
    } catch {
      return false;
    }
  }

  async deleteByTag(tag: string): Promise<number> {
    try {
      const payload = JSON.stringify({
        op: "tag",
        target: tag,
        origin: this.originId,
      });
      const removed = await this.redis.eval<number>(
        REDIS_CACHE_DELETE_TAG_LUA,
        [`${this.tagPrefix}${tag}`, this.invChannel],
        [this.keyPrefix, payload],
      );
      return Number(removed ?? 0);
    } catch {
      return 0;
    }
  }

  async deleteByPrefix(prefix: string): Promise<number> {
    try {
      const removed = await this.scanAndUnlink(
        `${this.keyPrefix}${escapeScanGlob(prefix)}*`,
      );
      await this.publishInvalidation({ op: "prefix", target: prefix });
      return removed;
    } catch {
      return 0;
    }
  }

  async clear(): Promise<void> {
    try {
      await this.scanAndUnlink(`pg:cache:${this.name}:*`);
      await this.publishInvalidation({ op: "clear" });
    } catch {
      return;
    }
  }

  onRemoteInvalidate(
    listener: (msg: CacheInvalidationMessage) => void,
  ): () => void {
    this.listeners.add(listener);
    if (!this.subClient && !this.closed) {
      const client = this.redis.duplicate(`cache-inv-${this.name}`);
      this.subClient = client;
      this.subReady = client
        .subscribe([this.invChannel], (_ch, payload) => {
          this.handleInvalidation(payload);
        })
        .catch(() => {});
    }
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.subClient) {
        const client = this.subClient;
        this.subClient = null;
        this.subReady = null;
        void client.unsubscribe([this.invChannel]).catch(() => {}).finally(() => {
          void client.close().catch(() => {});
        });
      }
    };
  }

  async ready(): Promise<void> {
    if (this.subReady) await this.subReady;
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    this.listeners.clear();
    const client = this.subClient;
    this.subClient = null;
    this.subReady = null;
    if (client) {
      await client.unsubscribe([this.invChannel]).catch(() => {});
      await client.close().catch(() => {});
    }
  }

  private async publishInvalidation(
    msg: Omit<CacheInvalidationMessage, "origin">,
  ): Promise<void> {
    await this.redis.cmd(
      "PUBLISH",
      this.invChannel,
      JSON.stringify({ ...msg, origin: this.originId }),
    );
  }

  private handleInvalidation(payload: string): void {
    try {
      const msg = JSON.parse(payload) as CacheInvalidationMessage;
      if (!msg || msg.origin === this.originId) return;
      for (const fn of [...this.listeners]) fn(msg);
    } catch {
      return;
    }
  }

  private async scanAndUnlink(matchPattern: string): Promise<number> {
    let cursor = "0";
    let removed = 0;
    do {
      const reply = await this.redis.cmd<[string, string[]]>(
        "SCAN",
        cursor,
        "MATCH",
        matchPattern,
        "COUNT",
        100,
      );
      if (!Array.isArray(reply) || reply.length < 2) break;
      cursor = String(reply[0] ?? "0");
      const keys = Array.isArray(reply[1]) ? reply[1] : [];
      if (keys.length > 0) {
        removed += Number(await this.redis.cmd<number>("UNLINK", ...keys));
      }
    } while (cursor !== "0");
    return removed;
  }
}

export function createCacheStoreFromEnv(
  options: {
    name?: string;
    maxEntries?: number;
    defaultTtlMs?: number;
    env?: Record<string, string | undefined>;
  } = {},
): CacheStoreAdapter {
  const env = options.env ?? process.env;
  const maxEntries = options.maxEntries ?? 512;
  const defaultTtlMs = options.defaultTtlMs ?? 30_000;
  const rawBackend = env.CACHE_BACKEND?.trim().toLowerCase();
  const hasRedisEnv = Boolean(readSecretEnv("REDIS_URL", { env }));
  const useExternal =
    registeredExternalStoreFactory !== null &&
    (rawBackend === "external" ||
      rawBackend === "redis" ||
      rawBackend === "valkey" ||
      (!rawBackend && hasRedisEnv));
  if (useExternal) {
    return registeredExternalStoreFactory!({
      name: options.name ?? "app",
      maxEntries,
      defaultTtlMs,
      env,
    });
  }
  return new MemoryCacheStore({ maxEntries, defaultTtlMs });
}

export interface AppCacheOptions {
  name?: string;
  maxEntries?: number;
  defaultTtlMs?: number;
  store?: CacheStoreAdapter;
  now?: () => number;
}

export interface AppCacheStats {
  name: string;
  hits: number;
  misses: number;
  coalesced: number;
  invalidations: number;
  size: number | undefined;
}

/**
 * Shared read-through cache with single-flight stampede coalescing and
 * generation-fenced tag/key invalidation so concurrent writes never leave stale data.
 */
export function createAppCache(options: AppCacheOptions = {}) {
  const name = options.name ?? "default";
  const defaultTtlMs = Math.max(1, Math.trunc(options.defaultTtlMs ?? 30_000));
  const store: CacheStoreAdapter =
    options.store ??
    new MemoryCacheStore({
      maxEntries: options.maxEntries ?? 512,
      defaultTtlMs,
      now: options.now,
    });

  const inFlight = new Map<string, Promise<unknown>>();
  const keyEpochs = new Map<string, number>();
  const tagEpochs = new Map<string, number>();
  let globalEpoch = 0;
  let hits = 0;
  let misses = 0;
  let coalesced = 0;
  let invalidations = 0;

  function bumpKeyEpoch(key: string): void {
    keyEpochs.set(key, (keyEpochs.get(key) ?? 0) + 1);
  }

  const unsubRemote = store.onRemoteInvalidate?.((msg) => {
    if (msg.op === "key" && msg.target) {
      bumpKeyEpoch(msg.target);
      inFlight.delete(msg.target);
      invalidations += 1;
    } else if (msg.op === "tag" && msg.target) {
      tagEpochs.set(msg.target, (tagEpochs.get(msg.target) ?? 0) + 1);
      inFlight.clear();
      invalidations += 1;
    } else if (msg.op === "prefix" && msg.target) {
      globalEpoch += 1;
      for (const k of inFlight.keys()) {
        if (k.startsWith(msg.target)) inFlight.delete(k);
      }
      invalidations += 1;
    } else if (msg.op === "clear") {
      globalEpoch += 1;
      inFlight.clear();
      invalidations += 1;
    }
  });

  function snapshotEpochs(key: string, tags: readonly string[]) {
    return {
      global: globalEpoch,
      key: keyEpochs.get(key) ?? 0,
      tags: tags.map((tag) => [tag, tagEpochs.get(tag) ?? 0] as const),
    };
  }

  function isFenceIntact(
    key: string,
    snap: { global: number; key: number; tags: readonly (readonly [string, number])[] },
  ): boolean {
    if (globalEpoch !== snap.global) return false;
    if ((keyEpochs.get(key) ?? 0) !== snap.key) return false;
    for (const [tag, epoch] of snap.tags) {
      if ((tagEpochs.get(tag) ?? 0) !== epoch) return false;
    }
    return true;
  }

  async function get<T>(key: string): Promise<T | undefined> {
    const val = await store.get<T>(key);
    if (val !== undefined) hits += 1;
    else misses += 1;
    return val;
  }

  async function set<T>(
    key: string,
    value: T,
    opts?: { ttlMs?: number; tags?: readonly string[] },
  ): Promise<void> {
    const ttlMs = Math.max(1, Math.trunc(opts?.ttlMs ?? defaultTtlMs));
    await store.set(key, value, ttlMs, opts?.tags);
  }

  async function getOrSet<T>(
    key: string,
    loader: () => Promise<T>,
    opts?: { ttlMs?: number; tags?: readonly string[]; bypass?: boolean },
  ): Promise<T> {
    if (opts?.bypass) {
      misses += 1;
      return loader();
    }
    const existing = await store.get<T>(key);
    if (existing !== undefined) {
      hits += 1;
      return existing;
    }
    const running = inFlight.get(key) as Promise<T> | undefined;
    if (running) {
      coalesced += 1;
      return running;
    }
    misses += 1;
    const tags = opts?.tags ?? [];
    const ttlMs = Math.max(1, Math.trunc(opts?.ttlMs ?? defaultTtlMs));
    const snap = snapshotEpochs(key, tags);
    const promise = Promise.resolve()
      .then(loader)
      .then(async (value) => {
        if (isFenceIntact(key, snap)) {
          await store.set(key, value, ttlMs, tags);
        }
        return value;
      })
      .finally(() => {
        if (inFlight.get(key) === promise) inFlight.delete(key);
      });
    inFlight.set(key, promise);
    return promise;
  }

  async function invalidateKey(key: string): Promise<boolean> {
    bumpKeyEpoch(key);
    inFlight.delete(key);
    invalidations += 1;
    return store.delete(key);
  }

  async function invalidateTag(tag: string): Promise<number> {
    tagEpochs.set(tag, (tagEpochs.get(tag) ?? 0) + 1);
    inFlight.clear();
    invalidations += 1;
    return store.deleteByTag(tag);
  }

  async function invalidateTags(tags: readonly string[]): Promise<number> {
    let total = 0;
    for (const tag of new Set(tags)) {
      total += await invalidateTag(tag);
    }
    return total;
  }

  async function invalidatePrefix(prefix: string): Promise<number> {
    globalEpoch += 1;
    for (const key of inFlight.keys()) {
      if (key.startsWith(prefix)) inFlight.delete(key);
    }
    invalidations += 1;
    if (store.deleteByPrefix) return store.deleteByPrefix(prefix);
    return 0;
  }

  async function clear(): Promise<void> {
    globalEpoch += 1;
    inFlight.clear();
    invalidations += 1;
    await store.clear();
  }

  function stats(): AppCacheStats {
    return {
      name,
      hits,
      misses,
      coalesced,
      invalidations,
      size: store.size ? store.size() : undefined,
    };
  }

  async function ready(): Promise<void> {
    await store.ready?.();
  }

  async function close(): Promise<void> {
    unsubRemote?.();
    await store.close?.();
  }

  return {
    get,
    set,
    getOrSet,
    invalidateKey,
    invalidateTag,
    invalidateTags,
    invalidatePrefix,
    clear,
    stats,
    ready,
    close,
  };
}

export type AppCache = ReturnType<typeof createAppCache>;
