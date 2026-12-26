/** Clamps pagination limits to safe bounds to prevent unbounded query DoS. */
export function clampPageLimit(
  raw: unknown,
  options: { defaultLimit?: number; minLimit?: number; maxLimit?: number } = {},
): number {
  const defaultLimit = options.defaultLimit ?? 50;
  const minLimit = options.minLimit ?? 1;
  const maxLimit = options.maxLimit ?? 200;
  const parsed = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(parsed)) return Math.max(minLimit, Math.min(maxLimit, defaultLimit));
  return Math.max(minLimit, Math.min(maxLimit, Math.trunc(parsed)));
}

/**
 * Microtask-coalescing batch loader to eliminate N+1 query loops: concurrent single-key
 * lookups in the same tick coalesce into one batched `batchFn(keys)` call.
 */
export function createBatchLoader<K, V>(
  batchFn: (keys: readonly K[]) => Promise<ReadonlyMap<K, V>>,
  options: { maxBatchSize?: number } = {},
): {
  load(key: K): Promise<V | undefined>;
  loadMany(keys: readonly K[]): Promise<Array<V | undefined>>;
} {
  const maxBatchSize = Math.max(1, Math.min(1000, options.maxBatchSize ?? 100));
  let queue: Array<{
    key: K;
    resolve: (value: V | undefined) => void;
    reject: (reason: unknown) => void;
  }> = [];
  let scheduled = false;

  const flush = async () => {
    scheduled = false;
    const pending = queue;
    queue = [];
    for (let i = 0; i < pending.length; i += maxBatchSize) {
      const chunk = pending.slice(i, i + maxBatchSize);
      const uniqueKeys = [...new Set(chunk.map((item) => item.key))];
      try {
        const resultMap = await batchFn(uniqueKeys);
        for (const entry of chunk) {
          entry.resolve(resultMap.get(entry.key));
        }
      } catch (err) {
        for (const entry of chunk) {
          entry.reject(err);
        }
      }
    }
  };

  const load = (key: K): Promise<V | undefined> =>
    new Promise((resolve, reject) => {
      queue.push({ key, resolve, reject });
      if (!scheduled) {
        scheduled = true;
        queueMicrotask(() => {
          void flush();
        });
      }
    });

  return {
    load,
    loadMany: (keys) => Promise.all(keys.map(load)),
  };
}
