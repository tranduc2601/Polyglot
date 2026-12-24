import { randomBytes, randomUUID } from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";
import type { AppCacheStats } from "./cache.js";
import type { PoolStats } from "./database.js";
import { getRequestContext } from "./runtime-safety.js";

const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;
const ALL_ZERO_TRACE = /^0{32}$/;
const ALL_ZERO_SPAN = /^0{16}$/;

export interface ParsedTraceparent {
  version: "00";
  traceId: string;
  spanId: string;
  traceFlags: string;
}

/** Parses a W3C `traceparent` header, rejecting malformed or all-zero IDs. */
export function parseTraceparent(header?: string | null): ParsedTraceparent | null {
  if (!header || typeof header !== "string") return null;
  const trimmed = header.trim();
  const m = TRACEPARENT_RE.exec(trimmed);
  if (!m) return null;
  const traceId = m[1]!.toLowerCase();
  const spanId = m[2]!.toLowerCase();
  const traceFlags = m[3]!.toLowerCase();
  if (ALL_ZERO_TRACE.test(traceId) || ALL_ZERO_SPAN.test(spanId)) return null;
  return { version: "00", traceId, spanId, traceFlags };
}

export function formatTraceparent(
  traceId: string,
  spanId: string,
  traceFlags = "01",
): string {
  return `00-${traceId}-${spanId}-${traceFlags}`;
}

export function newTraceIdHex(): string {
  return randomBytes(16).toString("hex");
}

export function newSpanIdHex(): string {
  return randomBytes(8).toString("hex");
}

/**
 * Extracts W3C `traceparent`/`tracestate` or falls back to `x-trace-id` (or generates fresh IDs),
 * allocating a fresh local `spanId` for the current service hop.
 */
export function createTraceContextFromHeaders(headers: IncomingHttpHeaders) {
  const rawTp = Array.isArray(headers.traceparent)
    ? headers.traceparent[0]
    : headers.traceparent;
  const parsed = parseTraceparent(rawTp);
  const rawTraceHeader = Array.isArray(headers["x-trace-id"])
    ? headers["x-trace-id"][0]
    : headers["x-trace-id"];
  const rawState = Array.isArray(headers.tracestate)
    ? headers.tracestate[0]
    : headers.tracestate;

  let traceId: string;
  let parentSpanId: string | undefined;
  let traceFlags = "01";
  if (parsed) {
    traceId = parsed.traceId;
    parentSpanId = parsed.spanId;
    traceFlags = parsed.traceFlags;
  } else if (
    typeof rawTraceHeader === "string" &&
    /^[0-9a-f]{32}$/i.test(rawTraceHeader.trim()) &&
    !ALL_ZERO_TRACE.test(rawTraceHeader.trim())
  ) {
    traceId = rawTraceHeader.trim().toLowerCase();
  } else {
    traceId = newTraceIdHex();
  }

  const spanId = newSpanIdHex();
  const tracestate =
    typeof rawState === "string" && rawState.trim().length > 0 && rawState.length <= 512
      ? rawState.trim()
      : undefined;

  return {
    traceId,
    spanId,
    parentSpanId,
    traceFlags,
    tracestate,
    traceparent: formatTraceparent(traceId, spanId, traceFlags),
  };
}

/** Returns outbound propagation headers (`traceparent`, `x-trace-id`, `x-request-id`, `tracestate`) for the active request. */
export function getTraceHeaders(): Record<string, string> {
  const ctx = getRequestContext();
  if (!ctx) return {};
  const headers: Record<string, string> = {};
  if (/^[0-9a-f]{32}$/i.test(ctx.traceId)) {
    const spanId =
      ctx.spanId && /^[0-9a-f]{16}$/i.test(ctx.spanId) ? ctx.spanId : newSpanIdHex();
    headers.traceparent = formatTraceparent(ctx.traceId, spanId, ctx.traceFlags ?? "01");
  }
  headers["x-trace-id"] = ctx.traceId || randomUUID();
  if (ctx.requestId) headers["x-request-id"] = ctx.requestId;
  if (ctx.tracestate) headers.tracestate = ctx.tracestate;
  return headers;
}

export const LOG_REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-internal-key"]',
  'req.headers["x-api-key"]',
  'req.headers["x-goog-api-key"]',
  "res.headers.set-cookie",
  "*.password",
  "*.currentPassword",
  "*.newPassword",
  "*.token",
  "*.sessionToken",
  "*.refreshToken",
  "*.apiKey",
  "*.secret",
  "*.email",
  "*.dateOfBirth",
  "*.phone",
] as const;

/** Standardized Pino/Fastify JSON logger config with automatic request/trace correlation and PII/secret redaction. */
export function buildLoggerConfig(serviceName: string, extraRedactPaths: readonly string[] = []) {
  return {
    level:
      process.env.LOG_LEVEL ??
      (process.env.NODE_ENV === "production" ? "info" : "warn"),
    base: { service: serviceName },
    mixin() {
      const ctx = getRequestContext();
      if (!ctx) return {};
      return {
        requestId: ctx.requestId,
        traceId: ctx.traceId,
        ...(ctx.spanId ? { spanId: ctx.spanId } : {}),
      };
    },
    redact: {
      paths: Array.from(new Set([...LOG_REDACT_PATHS, ...extraRedactPaths])),
      censor: "[REDACTED]",
    },
  };
}

export interface RecordedSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  service: string;
  name: string;
  kind: "db" | "http" | "internal";
  durationMs: number;
  status: "ok" | "error";
  recordedAt: string;
}

export type OtlpSpanExporter = (spans: readonly RecordedSpan[]) => void | Promise<void>;

let activeOtlpExporter: OtlpSpanExporter | null = null;

/** Registers an optional OpenTelemetry/OTLP span receiver (zero runtime work when unset and no endpoint configured). */
export function registerOtlpSpanExporter(exporter: OtlpSpanExporter | null): void {
  activeOtlpExporter = exporter;
}

export function isTracingExporterActive(): boolean {
  return Boolean(activeOtlpExporter || process.env.OTEL_EXPORTER_OTLP_ENDPOINT);
}

/** Emits a finished span only when OTLP exporting is explicitly enabled via env or hook. */
export function recordTraceSpan(span: {
  name: string;
  kind: "db" | "http" | "internal";
  durationMs: number;
  status?: "ok" | "error";
}): void {
  if (!isTracingExporterActive()) return;
  const ctx = getRequestContext();
  if (!ctx) return;
  const entry: RecordedSpan = {
    traceId: ctx.traceId,
    spanId: newSpanIdHex(),
    parentSpanId: ctx.spanId,
    service: ctx.service,
    name: span.name,
    kind: span.kind,
    durationMs: Number(Math.max(0, span.durationMs).toFixed(2)),
    status: span.status ?? "ok",
    recordedAt: new Date().toISOString(),
  };
  if (activeOtlpExporter) {
    try {
      void activeOtlpExporter([entry]);
    } catch {
      // Telemetry export must never disrupt request execution.
    }
  }
}

export interface ObservabilityMetricsProviders {
  caches?: () => readonly AppCacheStats[];
  circuitBreakers?: () => readonly { target: string; state: "closed" | "half_open" | "open" }[];
  queueDepth?: () => Promise<readonly { queue: string; status: string; count: number }[]> | readonly { queue: string; status: string; count: number }[];
}

const escProm = (value: string) =>
  value.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\n", " ");

/** Formats extra runtime, DB pool, cache, circuit-breaker, and queue gauges in Prometheus exposition format. */
export async function formatExtraPrometheusMetrics(input: {
  service: string;
  runtime: {
    heapUsedBytes: number;
    heapTotalBytes: number;
    rssBytes: number;
    eventLoopLagMs: number;
    eventLoopLagP99Ms?: number;
    inFlight: number;
    shedCount: number;
  };
  dbPool?: PoolStats;
  providers?: ObservabilityMetricsProviders;
}): Promise<string[]> {
  const svc = escProm(input.service);
  const lines: string[] = [
    "# HELP polyglot_process_heap_used_bytes Node.js V8 heap used in bytes.",
    "# TYPE polyglot_process_heap_used_bytes gauge",
    `polyglot_process_heap_used_bytes{service="${svc}"} ${input.runtime.heapUsedBytes}`,
    "# HELP polyglot_process_heap_total_bytes Node.js V8 heap total in bytes.",
    "# TYPE polyglot_process_heap_total_bytes gauge",
    `polyglot_process_heap_total_bytes{service="${svc}"} ${input.runtime.heapTotalBytes}`,
    "# HELP polyglot_process_rss_bytes Node.js resident set size in bytes.",
    "# TYPE polyglot_process_rss_bytes gauge",
    `polyglot_process_rss_bytes{service="${svc}"} ${input.runtime.rssBytes}`,
    "# HELP polyglot_event_loop_lag_ms Rolling event loop p99 lag in milliseconds.",
    "# TYPE polyglot_event_loop_lag_ms gauge",
    `polyglot_event_loop_lag_ms{service="${svc}"} ${input.runtime.eventLoopLagMs}`,
    "# HELP polyglot_event_loop_lag_p99_ms Rolling event loop p99 delay in milliseconds.",
    "# TYPE polyglot_event_loop_lag_p99_ms gauge",
    `polyglot_event_loop_lag_p99_ms{service="${svc}"} ${input.runtime.eventLoopLagP99Ms ?? input.runtime.eventLoopLagMs}`,
    "# HELP polyglot_in_flight_requests Currently executing requests.",
    "# TYPE polyglot_in_flight_requests gauge",
    `polyglot_in_flight_requests{service="${svc}"} ${input.runtime.inFlight}`,
    "# HELP polyglot_backpressure_shed_total Total requests rejected due to overload.",
    "# TYPE polyglot_backpressure_shed_total counter",
    `polyglot_backpressure_shed_total{service="${svc}"} ${input.runtime.shedCount}`,
  ];

  if (input.dbPool) {
    lines.push(
      "# HELP polyglot_db_pool_connections PostgreSQL pool connection counts by state.",
      "# TYPE polyglot_db_pool_connections gauge",
      `polyglot_db_pool_connections{service="${svc}",state="total"} ${input.dbPool.total}`,
      `polyglot_db_pool_connections{service="${svc}",state="idle"} ${input.dbPool.idle}`,
      `polyglot_db_pool_connections{service="${svc}",state="waiting"} ${input.dbPool.waiting}`,
    );
  }

  const caches = input.providers?.caches?.() ?? [];
  if (caches.length > 0) {
    lines.push(
      "# HELP polyglot_cache_hits_total Application cache hits.",
      "# TYPE polyglot_cache_hits_total counter",
      "# HELP polyglot_cache_misses_total Application cache misses.",
      "# TYPE polyglot_cache_misses_total counter",
      "# HELP polyglot_cache_entries Current number of cached keys.",
      "# TYPE polyglot_cache_entries gauge",
    );
    for (const c of caches) {
      const cname = escProm(c.name);
      lines.push(`polyglot_cache_hits_total{service="${svc}",cache="${cname}"} ${c.hits}`);
      lines.push(`polyglot_cache_misses_total{service="${svc}",cache="${cname}"} ${c.misses}`);
      if (typeof c.size === "number") {
        lines.push(`polyglot_cache_entries{service="${svc}",cache="${cname}"} ${c.size}`);
      }
    }
  }

  const breakers = input.providers?.circuitBreakers?.() ?? [];
  if (breakers.length > 0) {
    lines.push(
      "# HELP polyglot_circuit_breaker_state Circuit breaker state (0=closed, 1=half_open, 2=open).",
      "# TYPE polyglot_circuit_breaker_state gauge",
    );
    for (const b of breakers) {
      const code = b.state === "closed" ? 0 : b.state === "half_open" ? 1 : 2;
      lines.push(
        `polyglot_circuit_breaker_state{service="${svc}",target="${escProm(b.target)}"} ${code}`,
      );
    }
  }

  if (input.providers?.queueDepth) {
    const depths = await input.providers.queueDepth();
    if (depths.length > 0) {
      lines.push(
        "# HELP polyglot_queue_depth Background job queue depth by status.",
        "# TYPE polyglot_queue_depth gauge",
      );
      for (const d of depths) {
        lines.push(
          `polyglot_queue_depth{service="${svc}",queue="${escProm(d.queue)}",status="${escProm(d.status)}"} ${d.count}`,
        );
      }
    }
  }

  return lines;
}

const SENSITIVE_KEY_RE =
  /(secret|password|passwd|token|api[_-]?key|private[_-]?key|encryption[_-]?key|authorization|cookie|connection[_-]?string|database_url|pgpassword|credential|salt|dsn)/i;

/** Recursively redacts secret/credential keys and embedded credential URLs before incident bundle output. */
export function redactDiagnosticSnapshot<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.replace(/([a-z]+:\/\/[^:\s/]+:)([^@\s/]+)(@)/gi, "$1[REDACTED]$3") as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactDiagnosticSnapshot(item)) as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactDiagnosticSnapshot(v);
      }
    }
    return out as T;
  }
  return value;
}
