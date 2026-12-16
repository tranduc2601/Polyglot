import { AppError } from "./security.js";
import { getTraceHeaders } from "./observability.js";

export interface RetryOptions<T> {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
  shouldRetry: (result: T | undefined, error: unknown, attempt: number) => boolean;
}

const SAFE_IDEMPOTENT_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const DEFAULT_RETRY_STATUSES = new Set([408, 429, 502, 503, 504]);

/**
 * Only safe read methods or mutations carrying an explicit Idempotency-Key header
 * may be retried across transient upstream failures.
 */
export function isSafeToRetryMethod(
  method: string,
  hasIdempotencyKey = false,
): boolean {
  const upper = method.trim().toUpperCase();
  return SAFE_IDEMPOTENT_METHODS.has(upper) || hasIdempotencyKey;
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Executes `fn` with bounded exponential backoff + jitter (0.5x..1.0x) on
 * caller-approved transient failures.
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions<T>,
): Promise<T> {
  const maxRetries = Math.max(0, Math.min(5, options.maxRetries ?? 1));
  const baseDelayMs = Math.max(5, options.baseDelayMs ?? 50);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 500);

  let attempt = 0;
  while (true) {
    options.signal?.throwIfAborted();
    let result: T | undefined;
    let err: unknown;
    let succeeded = false;
    try {
      result = await fn(attempt);
      succeeded = true;
    } catch (caught) {
      err = caught;
    }

    if (
      attempt >= maxRetries ||
      options.signal?.aborted ||
      !options.shouldRetry(result, err, attempt)
    ) {
      if (succeeded) return result as T;
      throw err;
    }

    const exp = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
    const jittered = Math.round(exp * (0.5 + Math.random() * 0.5));
    attempt += 1;
    await sleepWithAbort(jittered, options.signal);
  }
}

export type CircuitState = "closed" | "open" | "half_open";

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  cooldownMs?: number;
  halfOpenSuccesses?: number;
  now?: () => number;
}

/**
 * 3-state Circuit Breaker (`closed` / `open` / `half_open`) backed by monotonic
 * `performance.now()` so wall-clock jumps cannot prematurely reopen or wedge circuits.
 */
export class CircuitBreaker {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly halfOpenSuccesses: number;
  private readonly now: () => number;
  private currentState: CircuitState = "closed";
  private failures = 0;
  private successesInHalfOpen = 0;
  private openUntil = 0;
  private halfOpenProbeActive = false;

  constructor(options: CircuitBreakerOptions = {}) {
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 5);
    this.cooldownMs = Math.max(10, options.cooldownMs ?? 10_000);
    this.halfOpenSuccesses = Math.max(1, options.halfOpenSuccesses ?? 1);
    this.now = options.now ?? (() => performance.now());
  }

  getState(): CircuitState {
    if (this.currentState === "open" && this.now() >= this.openUntil) {
      return "half_open";
    }
    return this.currentState;
  }

  state(): CircuitState {
    return this.getState();
  }

  canAttempt(): boolean {
    const current = this.getState();
    if (current === "closed") return true;
    if (current === "open") return false;
    if (this.halfOpenProbeActive) return false;
    this.currentState = "half_open";
    this.halfOpenProbeActive = true;
    return true;
  }

  recordSuccess(): void {
    this.halfOpenProbeActive = false;
    if (this.currentState === "half_open") {
      this.successesInHalfOpen += 1;
      if (this.successesInHalfOpen < this.halfOpenSuccesses) {
        return;
      }
    }
    this.currentState = "closed";
    this.failures = 0;
    this.successesInHalfOpen = 0;
    this.openUntil = 0;
  }

  recordFailure(): void {
    this.halfOpenProbeActive = false;
    this.successesInHalfOpen = 0;
    if (this.currentState === "half_open") {
      this.currentState = "open";
      this.openUntil = this.now() + this.cooldownMs;
      return;
    }
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.currentState = "open";
      this.openUntil = this.now() + this.cooldownMs;
    }
  }

  reset(): void {
    this.currentState = "closed";
    this.failures = 0;
    this.successesInHalfOpen = 0;
    this.openUntil = 0;
    this.halfOpenProbeActive = false;
  }
}

export interface ResilientFetchOptions {
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  breaker?: CircuitBreaker;
  idempotencyKey?: string;
  retryStatuses?: ReadonlySet<number>;
  fetcher?: typeof fetch;
}

/**
 * Shared resilient HTTP client enforcing per-call AbortController timeouts, bounded full-jitter
 * exponential backoff for idempotent requests, and 3-state Circuit Breaker isolation.
 */
export async function resilientFetch(
  url: string | URL,
  init: RequestInit = {},
  options: ResilientFetchOptions = {},
): Promise<Response> {
  const breaker = options.breaker;
  if (breaker && !breaker.canAttempt()) {
    throw new AppError(
      503,
      "CIRCUIT_OPEN",
      "Kết nối dịch vụ đang tạm ngắt để phục hồi.",
    );
  }

  const method = (init.method ?? "GET").toUpperCase();
  const canRetry = isSafeToRetryMethod(method, Boolean(options.idempotencyKey));
  const retryStatuses = options.retryStatuses ?? DEFAULT_RETRY_STATUSES;
  const timeoutMs = Math.max(50, options.timeoutMs ?? 5000);
  const fetcher = options.fetcher ?? fetch;
  const callerSignal = init.signal ?? undefined;

  try {
    const response = await withRetry<Response>(
      async () => {
        const timeoutSignal = AbortSignal.timeout(timeoutMs);
        const signal = callerSignal
          ? AbortSignal.any([timeoutSignal, callerSignal])
          : timeoutSignal;
        const traceHeaders = getTraceHeaders();
        const callerHeaders =
          init.headers && !Array.isArray(init.headers) && !(init.headers instanceof Headers)
            ? (init.headers as Record<string, string>)
            : init.headers instanceof Headers
              ? Object.fromEntries(init.headers.entries())
              : {};
        return fetcher(url, {
          ...init,
          headers: { ...traceHeaders, ...callerHeaders },
          signal,
        });
      },
      {
        maxRetries: canRetry ? (options.maxRetries ?? 1) : 0,
        baseDelayMs: options.baseDelayMs ?? 60,
        maxDelayMs: options.maxDelayMs ?? 400,
        signal: callerSignal,
        shouldRetry: (res, err) => {
          if (!canRetry || callerSignal?.aborted) return false;
          if (err !== undefined) return true;
          return res !== undefined && retryStatuses.has(res.status);
        },
      },
    );

    if (response.status === 502 || response.status === 503 || response.status === 504) {
      breaker?.recordFailure();
    } else {
      breaker?.recordSuccess();
    }
    return response;
  } catch (err) {
    if (!callerSignal?.aborted) {
      breaker?.recordFailure();
    }
    throw err;
  }
}
