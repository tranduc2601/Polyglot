import { BoundedLruCache } from "./runtime-safety.js";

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
  const backend = (env.CACHE_BACKEND ?? "memory").toLowerCase();
  if ((backend === "external" || backend === "redis" || backend === "valkey") && registeredExternalStoreFactory) {
    return registeredExternalStoreFactory({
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
  const store =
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
  };
}

export type AppCache = ReturnType<typeof createAppCache>;
