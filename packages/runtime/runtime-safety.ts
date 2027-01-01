import { AsyncLocalStorage } from "node:async_hooks";
import { monitorEventLoopDelay } from "node:perf_hooks";
import type { FastifyInstance } from "fastify";
import { AppError } from "./security.js";

export interface BoundedLruCacheStats {
  size: number;
  maxEntries: number;
  hits: number;
  misses: number;
  evictions: number;
  expirations: number;
}

/**
 * Bounded LRU + optional TTL in-memory cache using monotonic `performance.now()`
 * so clock jumps cannot extend or prematurely expire cached entries.
 */
export class BoundedLruCache<K, V> {
  private readonly entries = new Map<K, { value: V; expiresAt?: number }>();
  private readonly maxEntries: number;
  private readonly ttlMs?: number;
  private readonly now: () => number;
  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private expirations = 0;

  constructor(options: {
    maxEntries: number;
    ttlMs?: number;
    now?: () => number;
  }) {
    this.maxEntries = Math.max(1, Math.trunc(options.maxEntries));
    this.ttlMs =
      options.ttlMs !== undefined ? Math.max(1, Math.trunc(options.ttlMs)) : undefined;
    this.now = options.now ?? (() => performance.now());
  }

  get(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) {
      this.misses += 1;
      return undefined;
    }
    if (entry.expiresAt !== undefined && this.now() >= entry.expiresAt) {
      this.entries.delete(key);
      this.expirations += 1;
      this.misses += 1;
      return undefined;
    }
    this.entries.delete(key);
    this.entries.set(key, entry);
    this.hits += 1;
    return entry.value;
  }

  set(key: K, value: V, customTtlMs?: number): void {
    if (this.entries.has(key)) {
      this.entries.delete(key);
    } else if (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) {
        this.entries.delete(oldest);
        this.evictions += 1;
      }
    }
    const effectiveTtl = customTtlMs ?? this.ttlMs;
    const expiresAt =
      effectiveTtl !== undefined ? this.now() + Math.max(1, effectiveTtl) : undefined;
    this.entries.set(key, { value, expiresAt });
  }

  has(key: K): boolean {
    return this.get(key) !== undefined;
  }

  delete(key: K): boolean {
    return this.entries.delete(key);
  }

  clear(): void {
    this.entries.clear();
  }

  get size(): number {
    return this.entries.size;
  }

  stats(): BoundedLruCacheStats {
    return {
      size: this.entries.size,
      maxEntries: this.maxEntries,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      expirations: this.expirations,
    };
  }
}

export interface RequestContext {
  requestId: string;
  traceId: string;
  spanId?: string;
  parentSpanId?: string;
  traceFlags?: string;
  tracestate?: string;
  service: string;
  userId?: string;
  startedAt: number;
  dbMs?: number;
  dbQueries?: number;
}

export const requestContextStore = new AsyncLocalStorage<RequestContext>();

export function getRequestContext(): RequestContext | undefined {
  return requestContextStore.getStore();
}

export function runWithRequestContext<T>(
  ctx: RequestContext,
  fn: () => T,
): T {
  return requestContextStore.run(ctx, fn);
}

/** Records a completed database query duration onto the active request context if present. */
export function recordRequestDbTime(durationMs: number): void {
  const ctx = requestContextStore.getStore();
  if (!ctx || !Number.isFinite(durationMs) || durationMs < 0) return;
  ctx.dbMs = (ctx.dbMs ?? 0) + durationMs;
  ctx.dbQueries = (ctx.dbQueries ?? 0) + 1;
}

export interface BackpressureOptions {
  maxInFlight?: number;
  maxEventLoopLagMs?: number;
  maxHeapBytes?: number;
  retryAfterSeconds?: number;
  lagWindowMs?: number;
  enableLoopMonitor?: boolean;
  shedOnLoopLag?: boolean;
  heapUsageFn?: () => number;
  eventLoopLagFn?: () => number;
}

/**
 * Runtime load-shedding guard inspecting in-flight concurrency, rolling event-loop delay,
 * and V8 heap pressure before rejecting excess traffic with `503` + `Retry-After`.
 */
export function createBackpressureGuard(options: BackpressureOptions = {}) {
  const maxInFlight = Math.max(1, Math.trunc(options.maxInFlight ?? (Number(process.env.MAX_IN_FLIGHT) || 512)));
  const maxEventLoopLagMs = Math.max(5, Number(options.maxEventLoopLagMs ?? (Number(process.env.MAX_EVENT_LOOP_LAG_MS) || 2000)));
  const defaultHeapMb = Number(process.env.MAX_HEAP_MB) || 1536;
  const maxHeapBytes = Math.max(1024 * 1024, Math.trunc(options.maxHeapBytes ?? defaultHeapMb * 1024 * 1024));
  const retryAfterSeconds = Math.max(1, Math.trunc(options.retryAfterSeconds ?? 3));
  const lagWindowMs = Math.max(1000, Math.trunc(options.lagWindowMs ?? 5000));
  const heapUsageFn = options.heapUsageFn ?? (() => process.memoryUsage().heapUsed);
  const customLagFn = options.eventLoopLagFn;
  const shedOnLoopLag = options.shedOnLoopLag !== false;

  let inFlight = 0;
  let shedCount = 0;
  let windowStartedAt = performance.now();
  let lastWindowP99Ms = 0;
  let eld: ReturnType<typeof monitorEventLoopDelay> | null = null;
  if (options.enableLoopMonitor !== false && !customLagFn) {
    try {
      eld = monitorEventLoopDelay({ resolution: 20 });
      eld.enable();
    } catch {
      eld = null;
    }
  }

  function sampleLoopLag(): { p99Ms: number; meanMs: number; samples: number } {
    if (customLagFn) {
      const value = Math.max(0, Number(customLagFn()) || 0);
      return { p99Ms: value, meanMs: value, samples: 20 };
    }
    if (!eld) return { p99Ms: 0, meanMs: 0, samples: 0 };
    const now = performance.now();
    if (now - windowStartedAt >= lagWindowMs) {
      if (eld.count > 0) {
        const prevP99 = Number(eld.percentile(99)) / 1e6;
        if (Number.isFinite(prevP99)) lastWindowP99Ms = Math.max(0, prevP99);
      }
      eld.reset();
      windowStartedAt = now;
      return { p99Ms: lastWindowP99Ms, meanMs: 0, samples: 0 };
    }
    if (eld.count === 0) return { p99Ms: lastWindowP99Ms, meanMs: 0, samples: 0 };
    const p99 = Number(eld.percentile(99)) / 1e6;
    const mean = Number(eld.mean) / 1e6;
    const safeP99 = Number.isFinite(p99) ? Math.max(0, p99) : 0;
    lastWindowP99Ms = safeP99;
    return {
      p99Ms: safeP99,
      meanMs: Number.isFinite(mean) ? Math.max(0, mean) : 0,
      samples: eld.count,
    };
  }

  function eventLoopLagMs(): number {
    return sampleLoopLag().p99Ms;
  }

  function tryEnter():
    | { admitted: true; release: () => void }
    | { admitted: false; reason: string; retryAfterSeconds: number } {
    if (inFlight >= maxInFlight) {
      shedCount += 1;
      return { admitted: false, reason: "max_in_flight", retryAfterSeconds };
    }
    const heap = heapUsageFn();
    if (heap > maxHeapBytes) {
      shedCount += 1;
      return { admitted: false, reason: "heap_pressure", retryAfterSeconds };
    }
    if (shedOnLoopLag) {
      if (customLagFn) {
        if (sampleLoopLag().p99Ms > maxEventLoopLagMs) {
          shedCount += 1;
          return { admitted: false, reason: "event_loop_lag", retryAfterSeconds };
        }
      } else {
        const lag = sampleLoopLag();
        if (
          lag.samples >= 20 &&
          lag.p99Ms > maxEventLoopLagMs &&
          lag.meanMs >= maxEventLoopLagMs * 0.5
        ) {
          shedCount += 1;
          return { admitted: false, reason: "event_loop_lag", retryAfterSeconds };
        }
      }
    }
    inFlight += 1;
    let released = false;
    return {
      admitted: true,
      release: () => {
        if (released) return;
        released = true;
        inFlight = Math.max(0, inFlight - 1);
      },
    };
  }

  return {
    tryEnter,
    metrics: () => {
      const lagP99 = Number(eventLoopLagMs().toFixed(2));
      return {
        inFlight,
        shedCount,
        heapUsedBytes: heapUsageFn(),
        eventLoopLagMs: lagP99,
        eventLoopLagP99Ms: lagP99,
      };
    },
    close: () => {
      if (eld) {
        try {
          eld.disable();
        } catch (err) {
          console.warn(
            JSON.stringify({
              level: "warn",
              event: "eld_disable_failed",
              errorName: err instanceof Error ? err.name : "UnknownError",
            }),
          );
        }
        eld = null;
      }
    },
  };
}

/** Attaches Backpressure load shedding globally on Fastify (always bypassing `/health/*` probes). */
export const HEALTH_BYPASS_PATHS = new Set([
  "/health",
  "/health/live",
  "/health/ready",
  "/healthz",
  "/readyz",
]);

function parseBoundedIntEnv(
  raw: string | undefined,
  min: number,
  max: number,
): number | undefined {
  if (raw === undefined || raw.trim() === "") return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function resolveBackpressureOptions(
  overrides: BackpressureOptions | undefined,
  env: NodeJS.ProcessEnv = process.env,
  context?: { isEmbeddedDb?: boolean },
): BackpressureOptions {
  const rawMonitor = env.EVENT_LOOP_LAG_MONITOR_ENABLED?.trim().toLowerCase();
  const monitorDisabled = rawMonitor === "false" || rawMonitor === "0";
  const lagShedMs = parseBoundedIntEnv(env.EVENT_LOOP_LAG_SHED_MS, 5, 60000);
  const heapMb = parseBoundedIntEnv(env.MAX_HEAP_MB, 1, 65536);
  const retryAfterSec = parseBoundedIntEnv(env.LOAD_SHED_RETRY_AFTER_SEC, 1, 300);
  const enableLoopMonitor = !monitorDisabled;
  const shedOnLoopLag = monitorDisabled
    ? false
    : lagShedMs !== undefined
      ? true
      : context?.isEmbeddedDb !== true;
  return {
    enableLoopMonitor,
    shedOnLoopLag,
    maxHeapBytes: (heapMb ?? 1536) * 1024 * 1024,
    ...(lagShedMs !== undefined ? { maxEventLoopLagMs: lagShedMs } : {}),
    ...(retryAfterSec !== undefined ? { retryAfterSeconds: retryAfterSec } : {}),
    ...overrides,
  };
}

export function installBackpressureGuard(
  app: FastifyInstance,
  options: BackpressureOptions = {},
  context?: { env?: NodeJS.ProcessEnv; isEmbeddedDb?: boolean },
) {
  const guard = createBackpressureGuard(
    resolveBackpressureOptions(options, context?.env, context),
  );
  const activeReleases = new WeakMap<object, () => void>();

  app.addHook("onRequest", async (request, reply) => {
    const rawPath = (request.raw.url ?? request.url).split("?")[0] ?? "/";
    if (HEALTH_BYPASS_PATHS.has(rawPath)) {
      return;
    }
    const gate = guard.tryEnter();
    if (!gate.admitted) {
      reply.header("retry-after", String(gate.retryAfterSeconds));
      throw new AppError(
        503,
        "SERVICE_OVERLOADED",
        "Hệ thống đang quá tải tạm thời. Vui lòng thử lại sau.",
        { reason: gate.reason, retryAfterSeconds: gate.retryAfterSeconds },
      );
    }
    let released = false;
    const onRequestClose = () => {
      if (
        request.raw.aborted ||
        !request.raw.complete ||
        reply.raw.writableEnded ||
        reply.raw.destroyed
      ) {
        release();
      }
    };
    const release = () => {
      if (released) return;
      released = true;
      activeReleases.delete(request);
      request.raw.removeListener("close", onRequestClose);
      reply.raw.removeListener("close", release);
      gate.release();
    };
    activeReleases.set(request, release);
    request.raw.once("close", onRequestClose);
    reply.raw.once("close", release);
  });

  app.addHook("onResponse", async (request) => {
    activeReleases.get(request)?.();
  });

  app.addHook("onError", async (request) => {
    activeReleases.get(request)?.();
  });

  app.addHook("onClose", async () => {
    guard.close();
  });

  return guard;
}
