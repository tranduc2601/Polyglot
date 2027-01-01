import { createRequire } from "node:module";
import Fastify, {
  type FastifyReply,
  type FastifyRequest,
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import type {
  FastifyRouteSchemaDef,
  FastifySchemaCompiler,
  FastifySchemaControllerOptions,
} from "fastify/types/schema.js";
import type { Database } from "./database.js";
import {
  AppError,
  constantTimeEqual,
  matchesVerifiedSessionProof,
  signAssertion,
  verifyAssertion,
  type Principal,
} from "./security.js";
import { errorMessage, requestLocale } from "../contracts/errors.js";
import { getReleaseMetadata } from "../contracts/release.js";
import { installEdgeWaf } from "./edge-security.js";
import { SECURITY_HEADERS } from "./security-headers.js";
import {
  assertResourceOwnership,
  assertRoomMembership,
  requireInternalServiceAccess,
  requireRoles,
} from "./iam.js";
import {
  getRequestContext,
  installBackpressureGuard,
  requestContextStore,
  type BackpressureOptions,
} from "./runtime-safety.js";
import {
  buildLoggerConfig,
  createTraceContextFromHeaders,
  formatExtraPrometheusMetrics,
  getTraceHeaders,
  type ObservabilityMetricsProviders,
} from "./observability.js";

const RUNTIME_ERROR_MESSAGES: Record<string, readonly [string, string, string]> = {
  COMMUNITY_AGE_RESTRICTED: [
    "Tính năng ghép cặp và phòng 1:1 chỉ dành cho người học từ 16 tuổi trở lên. Bạn vẫn có thể học các khóa tự học, Thư viện và SRS.",
    "1:1 practice rooms and matchmaking are available for learners aged 16 and older. Self-study courses, Vault, and SRS remain available.",
    "1对1练习室和匹配功能仅限16岁及以上学员使用。您仍可正常使用自学课程、资料库和SRS复习。",
  ],
};

export interface ServiceOptions {
  trustProxy?: FastifyServerOptions["trustProxy"];
  readinessCheck?: () => Promise<void>;
  requestTimeout?: number;
  internalSecret?: string;
  stripExternalHeaders?: boolean;
  backpressure?: BackpressureOptions;
  metricsProviders?: ObservabilityMetricsProviders;
  serverTimingLoopLag?: boolean;
}

export { getRequestContext };

/** Marks a versioned HTTP route deprecated using standard RFC Deprecation & Sunset headers. */
export function markRouteDeprecated(
  reply: FastifyReply,
  options: { sunsetIso: string; successorPath?: string },
): void {
  reply.header("deprecation", "true");
  reply.header("sunset", new Date(options.sunsetIso).toUTCString());
  if (options.successorPath) {
    reply.header("link", `<${options.successorPath}>; rel="successor-version"`);
  }
}

type ValidatorFactory = NonNullable<
  NonNullable<FastifySchemaControllerOptions["compilersFactory"]>["buildValidator"]
>;

type AjvValidatorOptions = Record<string, unknown> & {
  customOptions?: Record<string, unknown>;
};

type AjvValidatorBuilder = (
  externalSchemas: Record<string, unknown>,
  ajvOptions?: AjvValidatorOptions,
) => FastifySchemaCompiler<unknown>;

const fastifyRequire = createRequire(createRequire(import.meta.url).resolve("fastify"));
const buildAjvValidator = fastifyRequire("@fastify/ajv-compiler")() as AjvValidatorBuilder;

const buildStrictBodyValidator: AjvValidatorBuilder = (externalSchemas, ajvOptions) => {
  const coerceValidator = buildAjvValidator(externalSchemas, ajvOptions);
  const customOptions = ajvOptions?.customOptions ?? {};
  const strictBodyValidator = buildAjvValidator(externalSchemas, {
    ...ajvOptions,
    customOptions: {
      ...customOptions,
      coerceTypes: false,
    },
  });
  return (routeSchema: FastifyRouteSchemaDef<unknown>) =>
    routeSchema.httpPart === "body"
      ? strictBodyValidator(routeSchema)
      : coerceValidator(routeSchema);
};

export function createService(
  name: string,
  db?: Database,
  bodyLimit = 262144,
  options: ServiceOptions = {},
): FastifyInstance {
  const fastifyOptions: FastifyServerOptions = {
    bodyLimit,
    requestIdHeader: "x-request-id",
    ...(options.trustProxy !== undefined ? { trustProxy: options.trustProxy } : {}),
    logger: buildLoggerConfig(name, [
      "*.password",
      "*.token",
      "*.sessionToken",
      "*.apiKey",
      "*.secret",
      "*.email",
    ]),
    requestTimeout: options.requestTimeout ?? 15000,
    ajv: { customOptions: { removeAdditional: false } },
    schemaController: {
      compilersFactory: {
        buildValidator: buildStrictBodyValidator as unknown as ValidatorFactory,
      },
    },
  };
  const app = Fastify(fastifyOptions);
  app.addHook("onRequest", async (request) => {
    const trace = createTraceContextFromHeaders(request.headers);
    requestContextStore.enterWith({
      requestId: request.id,
      traceId: trace.traceId,
      spanId: trace.spanId,
      parentSpanId: trace.parentSpanId,
      traceFlags: trace.traceFlags,
      tracestate: trace.tracestate,
      service: name,
      startedAt: performance.now(),
      dbMs: 0,
      dbQueries: 0,
    });
  });
  const backpressureGuard = installBackpressureGuard(app, options.backpressure, {
    isEmbeddedDb: db?.mode === "embedded",
  });
  installEdgeWaf(app, { stripExternalHeaders: options.stripExternalHeaders });
  app.setErrorHandler((error, request, reply) => {
    const locale = requestLocale(request.headers["accept-language"]);
    if (error instanceof AppError) {
      if (error.status === 429 && error.details?.retryAfterSeconds)
        reply.header("retry-after", String(error.details.retryAfterSeconds));
      if (error.status === 429 || error.status >= 500) {
        app.log.warn(
          {
            event: "http_app_error",
            status: error.status,
            code: error.code,
            route: request.routeOptions.url,
            requestId: request.id,
          },
          "request rejected",
        );
      }
      const runtimeMessage =
        RUNTIME_ERROR_MESSAGES[error.code]?.[{ vi: 0, en: 1, zh: 2 }[locale]];
      return reply.status(error.status).send({
        error: {
          code: error.code,
          message: runtimeMessage ?? errorMessage(error.code, locale),
          requestId: request.id,
          ...error.details,
        },
      });
    }
    if (
      error &&
      typeof error === "object" &&
      "statusCode" in error &&
      [400, 413, 415].includes(Number(error.statusCode))
    )
      return reply.status(Number(error.statusCode)).send({
        error: {
          code: Number(error.statusCode) === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_INPUT",
          message: errorMessage(Number(error.statusCode) === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_INPUT", locale),
          requestId: request.id,
        },
      });
    if (
      error &&
      typeof error === "object" &&
      "validation" in error &&
      error.validation
    ) {
      const rawValidation = Array.isArray(error.validation) ? error.validation : [];
      const fields = rawValidation.slice(0, 12).map((item) => {
        const entry = item as { instancePath?: string; keyword?: string; params?: { missingProperty?: string } };
        const basePath = entry.instancePath ? entry.instancePath.replace(/^\//, "").replaceAll("/", ".") : "";
        const path = entry.params?.missingProperty
          ? basePath ? `${basePath}.${entry.params.missingProperty}` : entry.params.missingProperty
          : basePath || "body";
        return { path, keyword: String(entry.keyword ?? "invalid") };
      });
      return reply.status(400).send({
        error: {
          code: "INVALID_INPUT",
          message: errorMessage("INVALID_INPUT", locale),
          requestId: request.id,
          ...(fields.length ? { fields } : {}),
        },
      });
    }
    app.log.error(
      {
        code:
          error && typeof error === "object" && "code" in error
            ? String(error.code)
            : "INTERNAL_ERROR",
        errorName: error instanceof Error ? error.name : typeof error,
        errorMessage: error instanceof Error ? error.message.slice(0, 500) : undefined,
        ...(error instanceof Error && error.stack ? { stack: error.stack } : {}),
        requestId: request.id,
        route: request.routeOptions.url,
      },
      "request failed",
    );
    return reply.status(500).send({
      error: {
        code: "INTERNAL_ERROR",
        message: errorMessage("INTERNAL_ERROR", locale),
        requestId: request.id,
      },
    });
  });
  const release = getReleaseMetadata();
  const healthReleaseSchema = {
    type: "object",
    properties: {
      version: { type: "string" },
      commit: { type: "string" },
      buildTime: { type: ["string", "null"] },
    },
  } as const;
  const healthLiveResponseSchema = {
    type: "object",
    properties: {
      data: {
        type: "object",
        properties: {
          service: { type: "string" },
          status: { type: "string" },
          release: healthReleaseSchema,
          uptimeSeconds: { type: "number" },
        },
      },
    },
  } as const;
  app.get("/health/live", { schema: { response: { 200: healthLiveResponseSchema } } }, async () => ({
    data: {
      service: name,
      status: "alive",
      release,
      uptimeSeconds: Math.round(process.uptime()),
    },
  }));
  const readinessHandler = async (request: FastifyRequest, reply: import("fastify").FastifyReply) => {
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      let migrationsApplied: number | undefined;
      await Promise.race([
        (async () => {
          if (db) {
            await db.query("SELECT 1");
            const migRow = await db
              .query<{ n: number }>("SELECT count(*)::int AS n FROM schema_migrations")
              .catch(() => ({ rows: [{ n: 0 }] }));
            migrationsApplied = Number(migRow.rows[0]?.n ?? 0);
          }
          if (options.readinessCheck) await options.readinessCheck();
        })(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Readiness probe timeout")), 2000);
          timer.unref();
        }),
      ]);
      const latencyMs = Math.round(performance.now() - started);
      return reply.status(200).send({
        data: {
          service: name,
          status: "ready",
          release,
          latencyMs,
          uptimeSeconds: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
          checks: {
            ...(db ? { db: "ok", migrations: migrationsApplied ?? 0 } : {}),
            ...(db?.poolStats ? { dbPool: db.poolStats() } : {}),
          },
        },
      });
    } catch (err) {
      const latencyMs = Math.round(performance.now() - started);
      app.log.error(
        {
          event: "readiness_failed",
          service: name,
          requestId: request.id,
          latencyMs,
          reason: err instanceof Error ? err.message : String(err),
        },
        "readiness probe failed",
      );
      return reply.status(503).send({
        error: {
          code: "NOT_READY",
          message: "Service is not ready.",
          requestId: request.id,
        },
        data: {
          service: name,
          status: "degraded",
          latencyMs,
          timestamp: new Date().toISOString(),
        },
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
  for (const healthPath of ["/health/ready", "/health", "/readyz"]) {
    app.get(healthPath, readinessHandler);
  }
  const MAX_LATENCY_SAMPLES = 256;
  const measurements = new Map<
    string,
    {
      requests: number;
      errors: number;
      totalMs: number;
      maxMs: number;
      totalDbMs: number;
      totalDbQueries: number;
      samples: number[];
      sampleCursor: number;
      buckets: [number, number, number, number, number];
    }
  >();
  const rawSlowRequestMs = Number(process.env.SLOW_REQUEST_MS ?? 1000);
  const slowRequestThresholdMs = Number.isFinite(rawSlowRequestMs) && rawSlowRequestMs >= 50 ? rawSlowRequestMs : 1000;
  app.addHook("onResponse", async (request, reply) => {
    const rawKey = `${request.method} ${request.routeOptions.url ?? "unknown"}`;
    const key = measurements.has(rawKey) || measurements.size < 512 ? rawKey : "OTHER";
    const row = measurements.get(key) ?? {
      requests: 0,
      errors: 0,
      totalMs: 0,
      maxMs: 0,
      totalDbMs: 0,
      totalDbQueries: 0,
      samples: [],
      sampleCursor: 0,
      buckets: [0, 0, 0, 0, 0],
    };
    row.requests++;
    if (reply.statusCode >= 500) row.errors++;
    const ms = reply.elapsedTime;
    const ctx = getRequestContext();
    const dbMs = ctx?.dbMs ?? 0;
    const dbQueries = ctx?.dbQueries ?? 0;
    row.totalMs += ms;
    row.maxMs = Math.max(row.maxMs, ms);
    row.totalDbMs += dbMs;
    row.totalDbQueries += dbQueries;
    if (row.samples.length < MAX_LATENCY_SAMPLES) {
      row.samples.push(ms);
    } else {
      row.samples[row.sampleCursor] = ms;
      row.sampleCursor = (row.sampleCursor + 1) % MAX_LATENCY_SAMPLES;
    }
    if (ms <= 25) row.buckets[0]++;
    else if (ms <= 100) row.buckets[1]++;
    else if (ms <= 250) row.buckets[2]++;
    else if (ms <= 1000) row.buckets[3]++;
    else row.buckets[4]++;
    measurements.set(key, row);
    if (ms >= slowRequestThresholdMs) {
      app.log.warn(
        {
          event: "http_slow_request",
          requestId: request.id,
          method: request.method,
          route: request.routeOptions.url ?? "unknown",
          statusCode: reply.statusCode,
          durationMs: Math.round(ms),
          dbMs: Math.round(dbMs),
          dbQueries,
        },
        "slow request",
      );
    }
  });
  app.addHook("onSend", async (request, reply, payload) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      if (!reply.hasHeader(name)) reply.header(name, value);
    }
    const rawPath = (request.raw.url ?? request.url).split("?")[0] ?? "/";
    if ((rawPath.startsWith("/api/v1/") || rawPath.startsWith("/v1/")) && !reply.hasHeader("x-api-version")) {
      reply.header("x-api-version", "1");
    }
    if (!reply.hasHeader("x-request-id")) reply.header("x-request-id", request.id);
    const traceOut = getRequestContext();
    if (traceOut?.traceId) {
      if (!reply.hasHeader("x-trace-id")) reply.header("x-trace-id", traceOut.traceId);
      if (traceOut.spanId && /^[0-9a-f]{32}$/i.test(traceOut.traceId) && !reply.hasHeader("traceparent")) {
        reply.header(
          "traceparent",
          `00-${traceOut.traceId}-${traceOut.spanId}-${traceOut.traceFlags ?? "01"}`,
        );
      }
    }
    if (!reply.hasHeader("server-timing")) {
      const ctx = getRequestContext();
      const dbMs = ctx?.dbMs ?? 0;
      const dbQueries = ctx?.dbQueries ?? 0;
      const includeElp = options.serverTimingLoopLag === true;
      const elpSuffix = includeElp
        ? `, elp;dur=${backpressureGuard.metrics().eventLoopLagP99Ms.toFixed(1)}`
        : "";
      const timing =
        dbQueries > 0
          ? `app;dur=${reply.elapsedTime.toFixed(1)}, db;dur=${dbMs.toFixed(1)};desc="q=${dbQueries}"${elpSuffix}`
          : `app;dur=${reply.elapsedTime.toFixed(1)}${elpSuffix}`;
      reply.header("server-timing", timing);
    }
    return payload;
  });
  app.get<{ Querystring: { format?: string } }>("/metrics", async (request, reply) => {
    if (options.internalSecret !== undefined) {
      const internalKey = request.headers["x-internal-key"];
      if (
        !constantTimeEqual(
          typeof internalKey === "string" ? internalKey : undefined,
          options.internalSecret,
        )
      ) {
        throw new AppError(403, "FORBIDDEN", "Internal access required.");
      }
    }
    const uptimeSeconds = Math.round(process.uptime());
    const p95Estimate = (b: [number, number, number, number, number], reqs: number, maxMs: number) => {
      if (!reqs) return 0;
      const target = Math.ceil(reqs * 0.95);
      const limits = [25, 100, 250, 1000];
      let cum = 0;
      for (let i = 0; i < 4; i++) {
        cum += b[i]!;
        if (cum >= target) return limits[i]!;
      }
      return Math.round(maxMs);
    };
    const sampleQuantile = (samples: readonly number[], q: number) => {
      if (samples.length === 0) return 0;
      const sorted = [...samples].sort((a, b) => a - b);
      const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * q) - 1));
      return Number(sorted[idx]!.toFixed(2));
    };
    const rows = Array.from(measurements, ([route, m]) => ({
      route,
      requests: m.requests,
      serverErrors: m.errors,
      averageMs: Math.round(m.totalMs / m.requests),
      avgDbMs: Number((m.totalDbMs / m.requests).toFixed(2)),
      maxMs: Math.round(m.maxMs),
      p50Ms: sampleQuantile(m.samples, 0.5),
      p95Ms: sampleQuantile(m.samples, 0.95),
      p99Ms: sampleQuantile(m.samples, 0.99),
      p95ApproxMs: p95Estimate(m.buckets, m.requests, m.maxMs),
      latencyBuckets: {
        le25ms: m.buckets[0],
        le100ms: m.buckets[1],
        le250ms: m.buckets[2],
        le1000ms: m.buckets[3],
        gt1000ms: m.buckets[4],
      },
    }));
    const mem = process.memoryUsage();
    const bp = backpressureGuard.metrics();
    const dbPool = db?.poolStats ? db.poolStats() : undefined;
    const runtimeMetrics = {
      heapUsedBytes: mem.heapUsed,
      heapTotalBytes: mem.heapTotal,
      rssBytes: mem.rss,
      eventLoopLagMs: bp.eventLoopLagMs,
      eventLoopLagP99Ms: bp.eventLoopLagP99Ms,
      inFlight: bp.inFlight,
      shedCount: bp.shedCount,
    };
    const wantProm =
      request.query?.format === "prometheus" ||
      (typeof request.headers.accept === "string" &&
        request.headers.accept.includes("text/plain"));
    if (wantProm) {
      const esc = (s: string) => s.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\n", " ");
      const svc = esc(name);
      const lines = [
        "# HELP polyglot_uptime_seconds Service process uptime in seconds.",
        "# TYPE polyglot_uptime_seconds gauge",
        `polyglot_uptime_seconds{service="${svc}"} ${uptimeSeconds}`,
        "# HELP polyglot_http_requests_total Total HTTP requests handled.",
        "# TYPE polyglot_http_requests_total counter",
        "# HELP polyglot_http_errors_total Total HTTP 5xx responses.",
        "# TYPE polyglot_http_errors_total counter",
        "# HELP polyglot_http_request_duration_ms HTTP request latency histogram in milliseconds.",
        "# TYPE polyglot_http_request_duration_ms histogram",
      ];
      for (const r of rows) {
        const routeLabel = esc(r.route);
        const labels = `service="${svc}",route="${routeLabel}"`;
        lines.push(`polyglot_http_requests_total{${labels}} ${r.requests}`);
        lines.push(`polyglot_http_errors_total{${labels}} ${r.serverErrors}`);
        const b0 = r.latencyBuckets.le25ms;
        const b1 = b0 + r.latencyBuckets.le100ms;
        const b2 = b1 + r.latencyBuckets.le250ms;
        const b3 = b2 + r.latencyBuckets.le1000ms;
        lines.push(`polyglot_http_request_duration_ms_bucket{${labels},le="25"} ${b0}`);
        lines.push(`polyglot_http_request_duration_ms_bucket{${labels},le="100"} ${b1}`);
        lines.push(`polyglot_http_request_duration_ms_bucket{${labels},le="250"} ${b2}`);
        lines.push(`polyglot_http_request_duration_ms_bucket{${labels},le="1000"} ${b3}`);
        lines.push(`polyglot_http_request_duration_ms_bucket{${labels},le="+Inf"} ${r.requests}`);
        lines.push(`polyglot_http_request_duration_ms_sum{${labels}} ${Math.round(r.averageMs * r.requests)}`);
        lines.push(`polyglot_http_request_duration_ms_count{${labels}} ${r.requests}`);
      }
      const extraLines = await formatExtraPrometheusMetrics({
        service: name,
        runtime: runtimeMetrics,
        dbPool,
        providers: options.metricsProviders,
      });
      lines.push(...extraLines);
      reply.header("content-type", "text/plain; version=0.0.4; charset=utf-8");
      return lines.join("\n") + "\n";
    }
    const caches = options.metricsProviders?.caches?.();
    const circuitBreakers = options.metricsProviders?.circuitBreakers?.();
    const queueDepth = options.metricsProviders?.queueDepth
      ? await options.metricsProviders.queueDepth()
      : undefined;
    const clientErrors = options.metricsProviders?.clientErrors?.();
    return {
      data: {
        service: name,
        release,
        uptimeSeconds,
        runtime: runtimeMetrics,
        ...(dbPool ? { dbPool } : {}),
        ...(caches && caches.length > 0 ? { caches } : {}),
        ...(circuitBreakers && circuitBreakers.length > 0 ? { circuitBreakers } : {}),
        ...(queueDepth && queueDepth.length > 0 ? { queueDepth } : {}),
        ...(clientErrors ? { clientErrors } : {}),
        routes: rows,
      },
    };
  });
  return app;
}
const authorized = new WeakMap<FastifyRequest, Principal>();
export type PrincipalValidator = (
  principal: Principal,
  requestId?: string,
  authorizationHeader?: string,
  request?: FastifyRequest,
) => Promise<Principal>;
export function authorizeRequests(
  app: FastifyInstance,
  secret: string,
  validate: PrincipalValidator,
) {
  app.addHook("preHandler", async (request) => {
    const header = request.headers.authorization;
    if (!header) return;
    const p = principalOf(request, secret);
    authorized.set(request, await validate(p, request.id, header, request));
  });
}
export function identityValidator(
  secret: string,
  url = "http://127.0.0.1:4101",
): PrincipalValidator {
  const inflight = new Map<string, Promise<Principal>>();
  const consumedProofs = new Map<string, number>();
  const MAX_CONSUMED_PROOFS = 20000;

  function pruneExpiredProofs(nowMs: number) {
    for (const [jti, expMs] of consumedProofs) {
      if (expMs <= nowMs) consumedProofs.delete(jti);
    }
  }

  return async (p, requestId, authorizationHeader) => {
    const nowMs = Date.now();
    const verified = matchesVerifiedSessionProof(authorizationHeader, p, secret, nowMs);
    if (verified) {
      if (consumedProofs.size >= 1024) pruneExpiredProofs(nowMs);
      if (!consumedProofs.has(verified.proof.jti) && consumedProofs.size < MAX_CONSUMED_PROOFS) {
        consumedProofs.set(verified.proof.jti, verified.proof.expMs);
        return {
          ...verified.principal,
          ...(p.deviceFingerprint ? { deviceFingerprint: p.deviceFingerprint } : {}),
          ...(p.ipFingerprint ? { ipFingerprint: p.ipFingerprint } : {}),
          ...(p.freshDevice ? { freshDevice: p.freshDevice } : {}),
        };
      }
    }
    const key = `${p.sessionId}:${p.userId}:${p.role}:${p.communityEligible ?? ""}`;
    let pending = inflight.get(key);
    if (!pending) {
      pending = (async () => {
        let response: Response;
        try {
          response = await fetch(`${url}/v1/auth/assertion`, {
            signal: AbortSignal.timeout(1000),
            redirect: "error",
            headers: {
              ...getTraceHeaders(),
              authorization: `Bearer ${signAssertion(p, secret)}`,
              ...(requestId ? { "x-request-id": requestId } : {}),
            },
          });
        } catch {
          throw new AppError(
            503,
            "AUTHORITY_UNAVAILABLE",
            "Chưa xác minh được phiên đăng nhập.",
          );
        }
        if (response.status === 401) {
          const error = (await response.json().catch(() => null)) as {
            error?: { code?: string };
          } | null;
          if (error?.error?.code === "SESSION_EXPIRED")
            throw new AppError(
              401,
              "SESSION_EXPIRED",
              "Phiên đăng nhập đã hết hạn.",
            );
          throw new AppError(
            503,
            "AUTHORITY_UNAVAILABLE",
            "Chưa xác minh được phiên đăng nhập.",
          );
        }
        if (!response.ok)
          throw new AppError(
            503,
            "AUTHORITY_UNAVAILABLE",
            "Chưa xác minh được phiên đăng nhập.",
          );
        return ((await response.json()) as { data: Principal }).data;
      })();
      inflight.set(key, pending);
      void pending.finally(() => inflight.delete(key)).catch(() => {});
    }
    const validated = await pending;
    return {
      ...validated,
      ...(p.deviceFingerprint ? { deviceFingerprint: p.deviceFingerprint } : {}),
      ...(p.ipFingerprint ? { ipFingerprint: p.ipFingerprint } : {}),
      ...(p.freshDevice ? { freshDevice: p.freshDevice } : {}),
    };
  };
}
export function principalOf(
  request: FastifyRequest,
  secret: string | readonly string[],
): Principal {
  const current = authorized.get(request);
  if (current) return current;
  const header = request.headers.authorization;
  const principal =
    typeof header === "string" && header.startsWith("Bearer ")
      ? verifyAssertion(header.slice(7), secret)
      : null;
  if (!principal)
    throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
  return principal;
}
export {
  assertResourceOwnership,
  assertRoomMembership,
  requireInternalServiceAccess,
  requireRoles,
};
export function requireRole(
  principal: Principal,
  role: "admin" | "editor",
): void {
  requireRoles(principal, role);
}
export const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const UUID_SCHEMA = { type: "string", format: "uuid" } as const;

export async function assertUpstreamServicesReady(
  services: Record<string, string | undefined>,
  timeoutMs: number,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<void> {
  const checks = await Promise.all(
    Object.entries(services).map(async ([svc, base]) => {
      if (!base) return [svc, false] as const;
      const response = await fetchImpl(`${base}/health/ready`, {
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "error",
      });
      return [svc, response.ok] as const;
    }),
  );
  const down = checks.filter(([, ok]) => !ok).map(([svc]) => svc);
  if (down.length > 0) {
    throw new Error(`upstream readiness failed: ${down.join(", ")}`);
  }
}

export const objectSchema = (
  properties: Record<string, unknown>,
  required = Object.keys(properties),
) => ({ type: "object", additionalProperties: false, properties, required });
export const stringSchema = (maxLength = 2000, minLength = 1) => ({
  type: "string",
  minLength,
  maxLength,
});
