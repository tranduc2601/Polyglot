import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { promisify } from "node:util";
import { brotliCompress, constants as zlibConstants, gzip } from "node:zlib";
const brotliCompressAsync = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
import { createService, objectSchema, stringSchema } from "../../packages/runtime/http.js";
import {
  AppError,
  signAssertion,
  type Principal,
  type SessionProof,
} from "../../packages/runtime/security.js";
import type { User } from "../../packages/contracts/index.js";
import { buildSecurityHeaders } from "../../packages/runtime/security-headers.js";
import { installGatewayShield, normalizePath } from "./shield.js";
import { RedisRateLimitStore, type RateLimitStore } from "../../packages/runtime/rate-limit.js";
import type { RedisClient } from "../../packages/runtime/redis.js";
import { gatewayFingerprint } from "./fingerprint.js";
import { CircuitBreaker, resilientFetch } from "../../packages/runtime/resilience.js";
import { getTraceHeaders } from "../../packages/runtime/observability.js";
import { createFeatureFlags } from "../../packages/runtime/feature-flags.js";
import {
  appendVaryHeader as appendVary,
  createCorsOriginAllowlist,
  enforceEdgeCsrfAndCors,
} from "../../packages/runtime/edge-security.js";
import {
  isAiBlockerExemptPath,
  matchBlockedAiTrainingBot,
} from "../../packages/runtime/ai-crawler-policy.js";
import {
  assertTurnstileChallenge,
  isTurnstileEnabled,
  type TurnstileVerifier,
} from "../../packages/runtime/turnstile.js";
import {
  assertAdminNetworkAllowed,
  evaluateAdminNetworkAccess,
  isAdminApiPath,
} from "../../packages/runtime/admin-network-guard.js";
import type { FastifyRequest } from "fastify";

const ETAG_CACHEABLE_GET_RE =
  /^\/api\/v1\/(?:courses|capabilities|tutor\/product-help|lessons\/search|grammar(?:\/[^/?]+)?|lessons\/[^/?]+\/grammar)(?:$|\?)/;
const PUBLIC_CACHEABLE_CONTROL_RE =
  /^\/api\/v1\/(?:courses|tutor\/product-help|lessons\/search|grammar(?:\/[^/?]+)?|lessons\/[^/?]+\/grammar)(?:$|\?)/;
const EMPTY_RETRY_STATUSES: ReadonlySet<number> = new Set();
const STRIPPED_SSE_HEADERS: ReadonlySet<string> = new Set([
  "content-length",
  "content-encoding",
]);
const BUSY_ERROR_CODES: ReadonlySet<string> = new Set([
  "OBSERVATIONS_BUSY",
  "MEDIA_BUSY",
]);
const COMPRESSIBLE_CTYPE_RE =
  /json|text\/(?:plain|html|css|xml)|javascript|svg\+xml|application\/xml/i;
const SSE_CTYPE_RE = /text\/event-stream/i;
const ACCEPT_BR_RE = /\bbr\b/;
const ACCEPT_GZIP_RE = /\bgzip\b/;
const RETRY_AFTER_RE = /^\d{1,8}$/;
const TUTOR_AI_1_RE = /^\/v1\/tutor\/(?:help|chat|speaking|pronunciation)(?:\/|$)/;
const TUTOR_AI_2_RE = /^\/v1\/tutor\/rooms\/[^/]+\/captions\/(?:audio|translate)(?:\/|$)/;
const LEARNING_HEAVY_1_RE = /^\/v1\/(?:vault|mock-exams|mock-attempts|placement|lessons\/search)(?:\/|$)/;
const LEARNING_HEAVY_2_RE = /^\/v1\/attempts\/[^/]+\/placement(?:\/|$)/;
const LEARNING_HEAVY_3_RE = /^\/v1\/courses\/[^/]+\/checkpoint\/attempts(?:\/|$)/;
const COMMUNITY_RT_RE = /^\/v1\/rooms\/[^/]+\/(?:events|media)(?:\/|$)/;
const IDENTITY_AUTH_RE = /^\/v1\/auth\/(?:login|register)(?:\/|$)/;
const SPEAKING_PLACE_RE = /^\/v1\/attempts\/[^/]+\/placement\/speaking$/;
const USER_DOC_UPLOAD_RE = /^\/v1\/user-docs\/upload$/;
const USER_DOC_UPLOAD_MAX_BYTES = 15 * 1024 * 1024;
const MOCK_PATH_RE = /^\/v1\/mock-(?:exams|attempts)(?:\/|$)/;
const PUBLIC_COURSES_RE = /^\/courses(?:\/|$)/;
const PUBLIC_GRAMMAR_RE = /^\/grammar(?:\/[^/]+)?$/;
const PUBLIC_LESSON_GRAMMAR_RE = /^\/lessons\/[^/]+\/grammar$/;
const PUBLIC_LESSON_RE = /^\/lessons\/[^/]+$/;
const ADMIN_PATH_RE = /^\/admin(?:\/|$)/;
const COURSES_OR_LESSONS_RE = /^\/(?:courses|lessons)(?:\/|$)/;
const IDENTITY_ROUTE_RE = /^\/(?:me|feedback|admin\/(?:accounts|feedback))(?:\/|$)/;
const COMMUNITY_ROUTE_RE = /^\/(?:matchmaking|matches|rooms|rankings|blocks|reports|media|admin\/(?:reports|restrictions|ranked-observation-reviews))(?:\/|$)/;
const TUTOR_ROUTE_RE = /^\/(?:tutor|capabilities|library)(?:\/|$)/;
const SSE_EVENTS_RE = /^\/rooms\/[^/]+\/events$/;
const COOKIE_PREFIX = "polyglot_session=";
const CLIENT_ERROR_KINDS = ["error", "unhandledrejection", "boundary"] as const;
type ClientErrorKind = (typeof CLIENT_ERROR_KINDS)[number];
const CLIENT_EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const CLIENT_JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const CLIENT_BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const CLIENT_HEX_TOKEN_RE = /\b[a-f0-9]{24,}\b/gi;
const CLIENT_WIN_PATH_RE = /[A-Za-z]:\\[^\s)'"`]+/g;
const CLIENT_POSIX_PATH_RE = /\/(?:Users|home|var|tmp|etc|opt|srv|root)\/[^\s)'"`]+/g;
const CLIENT_CTRL_RE = /[\u0000-\u001f\u007f]+/g;

export function sanitizeClientTelemetryRoute(raw: string | undefined): string {
  if (!raw) return "/";
  const noQuery = raw.split("?")[0] ?? "/";
  return noQuery
    .replace(CLIENT_EMAIL_RE, "[redacted]")
    .replace(CLIENT_JWT_RE, "[redacted]")
    .replace(CLIENT_HEX_TOKEN_RE, "[id]")
    .replace(CLIENT_CTRL_RE, " ")
    .trim()
    .slice(0, 120) || "/";
}

export function sanitizeClientTelemetryMessage(raw: string): string {
  return raw
    .replace(CLIENT_EMAIL_RE, "[redacted-email]")
    .replace(CLIENT_BEARER_RE, "Bearer [redacted]")
    .replace(CLIENT_JWT_RE, "[redacted-token]")
    .replace(CLIENT_WIN_PATH_RE, "[redacted-path]")
    .replace(CLIENT_POSIX_PATH_RE, "[redacted-path]")
    .replace(/\?[^\s)]+/g, "")
    .replace(CLIENT_CTRL_RE, " ")
    .trim()
    .slice(0, 240);
}

export function sanitizeClientTelemetryRelease(raw: string | undefined): string {
  if (!raw) return "unknown";
  const cleaned = raw.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 40);
  return cleaned || "unknown";
}
const BROTLI_OPTS = { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } };
const GZIP_OPTS = { level: 5 };

export type ServiceUrls = Partial<
  Record<"identity" | "learning" | "community" | "tutor", string>
> & { identity: string };
type RemoteResponse = {
  data?: unknown;
  error?: { code: string; message: string };
};

export function createGatewayApp(options: {
  services: ServiceUrls;
  secret: string;
  origin: string;
  extraOrigins?: readonly string[];
  enableHttps?: boolean;
  secureCookies?: boolean;
  trustProxy?: boolean | string | string[];
  internalMetricsAuth?: boolean;
  breakerCooldownMs?: number;
  statusCacheTtlMs?: number;
  rateLimitStore?: RateLimitStore;
  redis?: RedisClient | null;
  turnstileVerifier?: TurnstileVerifier;
}) {
  const securityHeaderEntries = Object.entries(buildSecurityHeaders());
  const requireMetricsKey =
    options.internalMetricsAuth ??
    (process.env.NODE_ENV === "production" ||
      process.env.METRICS_REQUIRE_INTERNAL_KEY === "1");
  const upstreamBreakers = new Map<string, CircuitBreaker>();
  const activeSseControllers = new Set<AbortController>();
  const clientErrorCounts: Record<ClientErrorKind, number> = {
    error: 0,
    unhandledrejection: 0,
    boundary: 0,
  };
  const app = createService("gateway", undefined, 1400000, {
    trustProxy: options.trustProxy ?? false,
    requestTimeout: 35000,
    stripExternalHeaders: true,
    ...(requireMetricsKey ? { internalSecret: options.secret } : {}),
    metricsProviders: {
      circuitBreakers: () =>
        Array.from(upstreamBreakers, ([target, breaker]) => ({
          target,
          state: breaker.getState(),
        })),
      clientErrors: () => ({ ...clientErrorCounts }),
    },
    readinessCheck: async () => {
      const parsedTimeout = Number(process.env.POLYGLOT_READINESS_TIMEOUT_MS);
      const readinessTimeoutMs =
        Number.isFinite(parsedTimeout) && parsedTimeout >= 1000 && parsedTimeout <= 15000
          ? Math.round(parsedTimeout)
          : 3500;
      const checks = await Promise.all(
        Object.entries(options.services).map(async ([svc, base]) => {
          if (!base) return [svc, false] as const;
          const response = await fetch(`${base}/health/ready`, {
            signal: AbortSignal.timeout(readinessTimeoutMs),
            redirect: "error",
          });
          return [svc, response.ok] as const;
        }),
      );
      const down = checks.filter(([, ok]) => !ok).map(([svc]) => svc);
      if (down.length > 0) {
        throw new Error(`upstream readiness failed: ${down.join(", ")}`);
      }
    },
  });
  const origins = createCorsOriginAllowlist({
    primaryOrigin: options.origin,
    extraOrigins: options.extraOrigins,
    allowLocalhostSiblings: !options.secureCookies && !options.enableHttps,
  });
  const abortActiveSse = () => {
    for (const ctrl of [...activeSseControllers]) {
      ctrl.abort(new DOMException("Gateway shutting down", "AbortError"));
    }
    activeSseControllers.clear();
  };
  const ownedRateLimitStore =
    !options.rateLimitStore && options.redis
      ? new RedisRateLimitStore(options.redis)
      : undefined;
  const activeRateLimitStore = options.rateLimitStore ?? ownedRateLimitStore;
  app.addHook("preClose", async () => {
    abortActiveSse();
  });
  app.addHook("onClose", async () => {
    abortActiveSse();
    ownedRateLimitStore?.close();
  });
  const contexts = new WeakMap<FastifyRequest, ReturnType<typeof gatewayFingerprint>>();
  const verifiedSessions = new WeakMap<
    FastifyRequest,
    { principal: Principal; user: User; sessionProof?: SessionProof }
  >();
  app.addHook("onRequest", async (request, reply) => {
    for (let i = 0; i < securityHeaderEntries.length; i++) {
      const entry = securityHeaderEntries[i]!;
      reply.header(entry[0], entry[1]);
    }
    reply.header("cache-control", "no-store");
    const rawUrl = request.raw.url ?? request.url;
    const qIdx = rawUrl.indexOf("?");
    const rawPathname = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
    if (
      !isAiBlockerExemptPath(rawPathname, request.method) &&
      matchBlockedAiTrainingBot(request.headers["user-agent"])
    ) {
      reply.header("cdn-cache-control", "no-store");
      appendVary(reply, "User-Agent");
      return reply.status(403).send({
        error: {
          code: "AI_TRAINING_BLOCKED",
          message: "Automated AI training and bulk scraping crawlers are not permitted.",
          requestId: request.id,
        },
      });
    }
    const preflightHandled = enforceEdgeCsrfAndCors(request, reply, {
      origins,
      secureCookies: options.secureCookies ?? false,
      enableHttps: options.enableHttps,
    });
    if (preflightHandled) return reply;
    if (isAdminApiPath(normalizePath(request.url))) {
      assertAdminNetworkAllowed(request);
    }
    if (request.url.startsWith("/api/"))
      contexts.set(request, gatewayFingerprint(options.secret, request.ip, request.headers.cookie, options.secureCookies ?? false));
  });
  const shield = installGatewayShield(app, {
    ...(activeRateLimitStore ? { rateLimitStore: activeRateLimitStore } : {}),
    verifySession: async (request) => {
      const token = sessionToken(request.headers.cookie);
      if (!token || !options.services.identity) return false;
      try {
        const response = await fetch(`${options.services.identity}/v1/auth/session`, {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(1000),
          headers: {
            "content-type": "application/json",
            "x-internal-key": options.secret,
            "x-service-name": "gateway",
            "x-request-id": request.id,
          },
          body: JSON.stringify({ token }),
        });
        if (response.status !== 200) return false;
        const payload = (await response.json()) as RemoteResponse;
        const data = payload?.data as {
          principal?: { userId?: unknown; sessionId?: unknown; communityEligible?: unknown };
          user?: unknown;
        } | undefined;
        if (
          typeof data?.principal?.userId !== "string" ||
          !data.principal.userId ||
          typeof data?.principal?.sessionId !== "string" ||
          !data.principal.sessionId ||
          (data.principal.communityEligible !== undefined &&
            typeof data.principal.communityEligible !== "boolean")
        ) {
          return false;
        }
        verifiedSessions.set(
          request,
          data as { principal: Principal; user: User; sessionProof?: SessionProof },
        );
        return true;
      } catch {
        return false;
      }
    },
  });
  const breakerCooldown = options.breakerCooldownMs ?? 10_000;
  const breakerFor = (target: string) => {
    let b = upstreamBreakers.get(target);
    if (!b) {
      b = new CircuitBreaker({ failureThreshold: 5, cooldownMs: breakerCooldown });
      upstreamBreakers.set(target, b);
    }
    return b;
  };
  const isTutorAiPath = (pathname: string) =>
    TUTOR_AI_1_RE.test(pathname) || TUTOR_AI_2_RE.test(pathname);
  const upstreamLane = (service: keyof ServiceUrls, pathname: string): string => {
    if (service === "learning") {
      return LEARNING_HEAVY_1_RE.test(pathname) ||
        LEARNING_HEAVY_2_RE.test(pathname) ||
        LEARNING_HEAVY_3_RE.test(pathname)
        ? "heavy"
        : "light";
    }
    if (service === "tutor") return isTutorAiPath(pathname) ? "ai" : "light";
    if (service === "community") {
      return COMMUNITY_RT_RE.test(pathname) ? "realtime" : "light";
    }
    return IDENTITY_AUTH_RE.test(pathname) ? "auth" : "core";
  };
  app.addHook("onSend", async (req, reply, payload) => {
    const deviceCookie = contexts.get(req)?.setCookie;
    if (deviceCookie) {
      const cookies = reply.getHeader("set-cookie");
      reply.removeHeader("set-cookie");
      reply.header("set-cookie", [...(Array.isArray(cookies) ? cookies : cookies ? [String(cookies)] : []), deviceCookie]);
    }
    if (
      req.url.startsWith("/api/v1/rankings") ||
      req.url.startsWith("/api/v1/pet")
    )
      reply.header("cache-control", "private, no-store");

    let out = payload;
    if (
      reply.statusCode === 200 &&
      (typeof out === "string" || Buffer.isBuffer(out))
    ) {
      const isEtagCacheable = req.method === "GET" && ETAG_CACHEABLE_GET_RE.test(req.url);
      const aeHeader = typeof req.headers["accept-encoding"] === "string" ? req.headers["accept-encoding"] : "";
      const ctype = String(reply.getHeader("content-type") ?? "");
      const canCompress =
        !reply.hasHeader("content-encoding") &&
        aeHeader.length > 0 &&
        !SSE_CTYPE_RE.test(ctype) &&
        COMPRESSIBLE_CTYPE_RE.test(ctype);
      if (!isEtagCacheable) {
        if (!canCompress) return out;
        if (typeof out === "string" && out.length < 683) return out;
        if (Buffer.isBuffer(out) && (out.byteLength < 2048 || out.byteLength > 2 * 1024 * 1024)) {
          return out;
        }
      }
      const rawBuf = Buffer.isBuffer(out) ? out : Buffer.from(out, "utf8");
      if (isEtagCacheable) {
        if (PUBLIC_CACHEABLE_CONTROL_RE.test(req.url)) {
          if (req.headers.cookie || req.headers.authorization) {
            reply.header("cache-control", "private, no-store");
          } else {
            reply.header("cache-control", "public, max-age=60, stale-while-revalidate=300");
            reply.header("cdn-cache-control", "public, max-age=300, stale-while-revalidate=600");
            appendVary(reply, "Accept-Language");
          }
        }
        const etag = `W/"${createHash("sha256").update(rawBuf).digest("hex").slice(0, 16)}"`;
        reply.header("etag", etag);
        const inm = req.headers["if-none-match"];
        if (typeof inm === "string" && inm.includes(etag) && inm.split(",").some((t) => t.trim() === etag)) {
          reply.code(304);
          reply.removeHeader("content-length");
          return "";
        }
      }
      if (
        canCompress &&
        rawBuf.byteLength >= 2048 &&
        rawBuf.byteLength <= 2 * 1024 * 1024
      ) {
        const ae = aeHeader.toLowerCase();
        if (ACCEPT_BR_RE.test(ae)) {
          const br = await brotliCompressAsync(rawBuf, BROTLI_OPTS);
          if (br.byteLength < rawBuf.byteLength) {
            reply.header("content-encoding", "br");
            appendVary(reply, "Accept-Encoding");
            reply.removeHeader("content-length");
            out = br;
          }
        } else if (ACCEPT_GZIP_RE.test(ae)) {
          const gz = await gzipAsync(rawBuf, GZIP_OPTS);
          if (gz.byteLength < rawBuf.byteLength) {
            reply.header("content-encoding", "gzip");
            appendVary(reply, "Accept-Encoding");
            reply.removeHeader("content-length");
            out = gz;
          }
        }
      }
    }
    return out;
  });
  const cookieName = "polyglot_session";
  function sessionToken(cookie: string | undefined): string | null {
    if (!cookie) return null;
    const len = cookie.length;
    let pos = 0;
    while (pos < len) {
      while (pos < len && (cookie.charCodeAt(pos) === 32 || cookie.charCodeAt(pos) === 9)) pos++;
      let semi = cookie.indexOf(";", pos);
      if (semi === -1) semi = len;
      if (
        semi - pos >= COOKIE_PREFIX.length &&
        cookie.startsWith(COOKIE_PREFIX, pos)
      ) {
        let end = semi;
        while (end > pos + COOKIE_PREFIX.length && (cookie.charCodeAt(end - 1) === 32 || cookie.charCodeAt(end - 1) === 9)) {
          end--;
        }
        return cookie.slice(pos + COOKIE_PREFIX.length, end);
      }
      pos = semi + 1;
    }
    return null;
  }
  async function callRaw(
    service: keyof ServiceUrls,
    path: string,
    method = "GET",
    body?: unknown,
    headers: Record<string, string> = {},
    clientSignal?: AbortSignal,
    request?: FastifyRequest,
  ) {
    const base = options.services[service];
    if (!base)
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Chức năng này chưa sẵn sàng.",
      );
    const qIdx = path.indexOf("?");
    const pathname = qIdx === -1 ? path : path.slice(0, qIdx);
    const lane = upstreamLane(service, pathname);
    const breaker = breakerFor(`${service}:${lane}`);
    const completed = request ? shield.begin(request) : undefined;
    const timeoutMs =
      service === "tutor" && isTutorAiPath(pathname)
        ? 30000
        : service === "learning" && USER_DOC_UPLOAD_RE.test(pathname)
          ? 30000
          : service === "learning" && SPEAKING_PLACE_RE.test(pathname)
            ? 20000
            : service === "learning" && MOCK_PATH_RE.test(pathname)
              ? 10000
              : 5000;
    const outHeaders: Record<string, string> = { ...headers };
    if (request) outHeaders["x-request-id"] = request.id;
    let serializedBody: string | Uint8Array | undefined;
    if (Buffer.isBuffer(body)) {
      outHeaders["content-type"] = outHeaders["content-type"] ?? "application/octet-stream";
      serializedBody = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
    } else if (body !== undefined) {
      outHeaders["content-type"] = "application/json";
      serializedBody = JSON.stringify(body);
    }
    try {
      const response = await resilientFetch(
        `${base}${path}`,
        {
          method,
          signal: clientSignal,
          redirect: "error",
          headers: outHeaders,
          ...(serializedBody === undefined ? {} : { body: serializedBody as BodyInit }),
        },
        {
          timeoutMs,
          maxRetries: 1,
          baseDelayMs: 60,
          maxDelayMs: 180,
          breaker,
          idempotencyKey: headers["idempotency-key"],
          retryStatuses: EMPTY_RETRY_STATUSES,
        },
      );
      const contentType = response.headers.get("content-type") ?? "application/json; charset=utf-8";
      const bytes = await response.bytes();
      const rawBody = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return {
        status: response.status,
        retryAfter: response.headers.get("retry-after"),
        contentType,
        rawBody,
      };
    } catch (error) {
      app.log.warn(
        {
          service,
          path: pathname,
          requestId: request?.id,
          error: error instanceof Error ? error.message : String(error),
        },
        "upstream service request failed",
      );
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
      );
    } finally {
      if (completed) completed();
    }
  }
  async function streamSse(
    service: keyof ServiceUrls,
    path: string,
    headers: Record<string, string>,
    clientSignal: AbortSignal,
    request: FastifyRequest,
    reply: import("fastify").FastifyReply,
  ): Promise<
    | { handled: true }
    | {
        handled: false;
        response: {
          status: number;
          retryAfter: string | null;
          contentType: string;
          rawBody: Buffer;
        };
      }
  > {
    const base = options.services[service];
    if (!base)
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Chức năng này chưa sẵn sàng.",
      );
    const pathname = path.split("?")[0]!;
    const lane = upstreamLane(service, pathname);
    const breaker = breakerFor(`${service}:${lane}`);
    const completed = shield.begin(request);
    const upstreamController = new AbortController();
    activeSseControllers.add(upstreamController);
    const onClientAbort = () => upstreamController.abort(clientSignal.reason);
    clientSignal.addEventListener("abort", onClientAbort, { once: true });
    let timedOut = false;
    const connectTimer = setTimeout(() => {
      timedOut = true;
      upstreamController.abort(new DOMException("Upstream SSE connect timeout", "TimeoutError"));
    }, 5000);
    connectTimer.unref();
    let hijacked = false;
    try {
      let response: Response;
      try {
        if (!breaker.canAttempt()) {
          throw new AppError(
            503,
            "SERVICE_UNAVAILABLE",
            "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
          );
        }
        response = await fetch(`${base}${path}`, {
          method: "GET",
          signal: upstreamController.signal,
          redirect: "error",
          headers: {
            ...getTraceHeaders(),
            ...headers,
            "x-request-id": request.id,
          },
        });
      } catch (error) {
        clearTimeout(connectTimer);
        clientSignal.removeEventListener("abort", onClientAbort);
        if (clientSignal.aborted || request.raw.aborted || reply.raw.destroyed) {
          completed();
          return { handled: true };
        }
        if (timedOut || !(error instanceof AppError)) {
          breaker.recordFailure();
        }
        app.log.warn(
          {
            service,
            path: pathname,
            requestId: request.id,
            error: error instanceof Error ? error.message : String(error),
          },
          "upstream service request failed",
        );
        completed();
        throw new AppError(
          503,
          "SERVICE_UNAVAILABLE",
          "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
        );
      }
      clearTimeout(connectTimer);
      if (response.status === 502 || response.status === 503 || response.status === 504) {
        breaker.recordFailure();
      } else {
        breaker.recordSuccess();
      }
      const contentType = response.headers.get("content-type") ?? "application/json; charset=utf-8";
      if (!response.ok || !/text\/event-stream/i.test(contentType) || !response.body) {
        try {
          const rawBody = Buffer.from(await response.arrayBuffer());
          return {
            handled: false,
            response: {
              status: response.status,
              retryAfter: response.headers.get("retry-after"),
              contentType,
              rawBody,
            },
          };
        } catch (error) {
          if (clientSignal.aborted || request.raw.aborted || reply.raw.destroyed) {
            return { handled: true };
          }
          breaker.recordFailure();
          app.log.warn(
            {
              service,
              path: pathname,
              requestId: request.id,
              error: error instanceof Error ? error.message : String(error),
            },
            "upstream service request failed",
          );
          throw new AppError(
            503,
            "SERVICE_UNAVAILABLE",
            "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
          );
        } finally {
          clientSignal.removeEventListener("abort", onClientAbort);
          completed();
        }
      }
      if (clientSignal.aborted || request.raw.aborted || reply.raw.destroyed) {
        await response.body.cancel().catch(() => {});
        clientSignal.removeEventListener("abort", onClientAbort);
        completed();
        return { handled: true };
      }
      const sseHeaders: Record<string, string | number | string[]> = {};
      for (let i = 0; i < securityHeaderEntries.length; i++) {
        const entry = securityHeaderEntries[i]!;
        sseHeaders[entry[0]] = entry[1];
      }
      for (const [k, v] of Object.entries(reply.getHeaders())) {
        if (v !== undefined) {
          const lower = k.toLowerCase();
          if (!STRIPPED_SSE_HEADERS.has(lower)) sseHeaders[lower] = v;
        }
      }
      if (sseHeaders["x-request-id"] === undefined) sseHeaders["x-request-id"] = request.id;
      if (sseHeaders["x-api-version"] === undefined) sseHeaders["x-api-version"] = "1";
      const deviceCookie = contexts.get(request)?.setCookie;
      if (deviceCookie) {
        const existing = sseHeaders["set-cookie"];
        sseHeaders["set-cookie"] = [
          ...(Array.isArray(existing) ? existing : existing !== undefined ? [String(existing)] : []),
          deviceCookie,
        ];
      }
      sseHeaders["content-type"] = contentType;
      sseHeaders["cache-control"] = "no-cache, no-store";
      sseHeaders["connection"] = "keep-alive";
      sseHeaders["x-accel-buffering"] = "no";
      const onClose = () => {
        if (!reply.raw.writableEnded) upstreamController.abort();
      };
      request.raw.once("aborted", onClose);
      reply.raw.once("close", onClose);
      const reader = response.body.getReader();
      try {
        reply.hijack();
        hijacked = true;
        reply.raw.writeHead(response.status, sseHeaders);
        reply.raw.flushHeaders();
        while (!upstreamController.signal.aborted && !reply.raw.destroyed && !reply.raw.writableEnded) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0 && !reply.raw.destroyed && !reply.raw.writableEnded) {
            if (!reply.raw.write(value)) {
              await once(reply.raw, "drain", { signal: upstreamController.signal }).catch(() => {});
            }
          }
        }
      } catch (error) {
        if (!upstreamController.signal.aborted && !clientSignal.aborted && !reply.raw.destroyed) {
          app.log.warn(
            {
              service,
              path: pathname,
              requestId: request.id,
              error: error instanceof Error ? error.message : String(error),
            },
            "upstream sse stream failed",
          );
        }
      } finally {
        clientSignal.removeEventListener("abort", onClientAbort);
        request.raw.removeListener("aborted", onClose);
        reply.raw.removeListener("close", onClose);
        await reader.cancel().catch(() => {});
        if (hijacked && !reply.raw.writableEnded && !reply.raw.destroyed) {
          reply.raw.end();
        }
        completed();
      }
      return { handled: true };
    } finally {
      activeSseControllers.delete(upstreamController);
    }
  }
  async function call(
    service: keyof ServiceUrls,
    path: string,
    method = "GET",
    body?: unknown,
    headers: Record<string, string> = {},
    clientSignal?: AbortSignal,
    request?: FastifyRequest,
  ) {
    const res = await callRaw(service, path, method, body, headers, clientSignal, request);
    let payload: RemoteResponse;
    try {
      payload = JSON.parse(res.rawBody.toString("utf8")) as RemoteResponse;
    } catch {
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
      );
    }
    return {
      status: res.status,
      retryAfter: res.retryAfter,
      payload,
    };
  }
  const onlineActivitySalt = randomBytes(16).toString("hex");
  const onlineActivityWindowMs = 5 * 60 * 1000;
  const onlineActivityMaxEntries = 50000;
  const onlineActivitySeen = new Map<string, number>();
  function pruneOnlineActivity(nowMs: number) {
    const cutoff = nowMs - onlineActivityWindowMs;
    for (const [hash, ts] of onlineActivitySeen) {
      if (ts < cutoff) onlineActivitySeen.delete(hash);
    }
  }
  function recordAnonymousOnlineActivity(userId: string) {
    const nowMs = Date.now();
    const hashed = createHash("sha256")
      .update(`${onlineActivitySalt}:${userId}`)
      .digest("hex");
    onlineActivitySeen.set(hashed, nowMs);
    if (onlineActivitySeen.size > onlineActivityMaxEntries) {
      pruneOnlineActivity(nowMs);
      while (onlineActivitySeen.size > onlineActivityMaxEntries) {
        const oldest = onlineActivitySeen.keys().next().value;
        if (!oldest) break;
        onlineActivitySeen.delete(oldest);
      }
    }
  }
  function getAnonymousOnlineCount(): number {
    pruneOnlineActivity(Date.now());
    return onlineActivitySeen.size;
  }
  async function inspect(token: string, request: FastifyRequest) {
    const cached = verifiedSessions.get(request);
    if (cached) return cached;
    const response = await call(
      "identity",
      "/v1/auth/session",
      "POST",
      { token },
      { "x-internal-key": options.secret, "x-service-name": "gateway" },
      undefined,
      request,
    );
    if (response.status !== 200)
      throw new AppError(
        response.status,
        response.payload.error?.code ?? "UNAUTHENTICATED",
        response.payload.error?.message ?? "Vui lòng đăng nhập.",
      );
    const sessionData = response.payload.data as {
      principal: Principal;
      user: User;
      sessionProof?: SessionProof;
    };
    recordAnonymousOnlineActivity(sessionData.principal.userId);
    return sessionData;
  }
  function isMaintenanceModeEnabled(): boolean {
    const raw = process.env.POLYGLOT_MAINTENANCE_MODE?.trim().toLowerCase();
    return raw === "true" || raw === "1";
  }
  app.addHook("preHandler", async (request, reply) => {
    if (!isMaintenanceModeEnabled()) return;
    const normPath = normalizePath(request.url);
    if (!normPath.startsWith("/api/v1/") || normPath === "/api/v1/status") {
      return;
    }
    const token = sessionToken(request.headers.cookie);
    if (token) {
      try {
        const inspected = await inspect(token, request);
        verifiedSessions.set(request, inspected);
        if (inspected.principal.role === "admin") {
          return;
        }
      } catch {
      }
    }
    reply.header("retry-after", "60");
    throw new AppError(
      503,
      "MAINTENANCE_MODE",
      "Service is temporarily in maintenance mode.",
      { retryAfterSeconds: 60 },
    );
  });
  const flags = createFeatureFlags();
  app.get("/api/v1/flags", async () => ({
    data: { flags: await flags.evaluateAll() },
  }));
  app.get("/api/v1/time", async () => ({
    data: { serverTime: new Date().toISOString() },
  }));
  app.get("/api/v1/session", async (request, reply) => {
    reply.header("cache-control", "private, no-store");
    const token = sessionToken(request.headers.cookie);
    if (!token) {
      return { data: { authenticated: false, user: null } };
    }
    let inspected: {
      principal: Principal;
      user: User;
      sessionProof?: SessionProof;
    };
    try {
      inspected = await inspect(token, request);
    } catch (error) {
      if (error instanceof AppError && error.status === 401) {
        return { data: { authenticated: false, user: null } };
      }
      throw error;
    }
    await shield.user(request, reply, inspected.principal.userId);
    const adminNetworkAllowed =
      inspected.user.role !== "learner"
        ? evaluateAdminNetworkAccess(request).allowed
        : undefined;
    return {
      data: {
        authenticated: true,
        user: inspected.user,
        ...(adminNetworkAllowed !== undefined ? { adminNetworkAllowed } : {}),
      },
    };
  });
  app.post<{
    Body: {
      kind: ClientErrorKind;
      route?: string;
      message: string;
      release?: string;
    };
  }>(
    "/api/v1/client-errors",
    {
      bodyLimit: 4096,
      schema: {
        body: objectSchema(
          {
            kind: { type: "string", enum: [...CLIENT_ERROR_KINDS] },
            route: stringSchema(120),
            message: stringSchema(240),
            release: stringSchema(40),
          },
          ["kind", "message"],
        ),
      },
    },
    async (request, reply) => {
      const kind = request.body.kind;
      const route = sanitizeClientTelemetryRoute(request.body.route);
      const message = sanitizeClientTelemetryMessage(request.body.message);
      const release = sanitizeClientTelemetryRelease(request.body.release);
      clientErrorCounts[kind] += 1;
      app.log.warn(
        {
          event: "client_runtime_error",
          kind,
          route,
          message,
          release,
        },
        "client_runtime_error",
      );
      return reply.code(204).send();
    },
  );
  const statusCacheTtlMs = Math.max(0, options.statusCacheTtlMs ?? 2500);
  type StatusPayload = {
    data: {
      services: Record<string, string>;
      latenciesMs: Record<string, number>;
      healthy: boolean;
      degraded: string[];
      serverTime: string;
    };
  };
  let statusCache: { expiresAt: number; value: StatusPayload } | null = null;
  let statusInFlight: Promise<StatusPayload> | null = null;
  app.get("/api/v1/status", async (request) => {
    if (statusCacheTtlMs > 0 && statusCache && Date.now() < statusCache.expiresAt) {
      return statusCache.value;
    }
    const completed = shield.begin(request);
    try {
      if (!statusInFlight) {
        statusInFlight = (async () => {
          const probes = await Promise.all(
            Object.entries(options.services).map(async ([name, base]) => {
              const started = performance.now();
              try {
                const response = await fetch(`${base}/health/ready`, {
                  signal: AbortSignal.timeout(1000),
                  redirect: "error",
                  headers: {
                    ...getTraceHeaders(),
                    "x-request-id": request.id,
                  },
                });
                return {
                  name,
                  state: response.ok ? "ready" : "unavailable",
                  latencyMs: Math.round(performance.now() - started),
                };
              } catch {
                return {
                  name,
                  state: "unavailable",
                  latencyMs: Math.round(performance.now() - started),
                };
              }
            }),
          );
          const services = Object.fromEntries(probes.map((p) => [p.name, p.state]));
          const latenciesMs = Object.fromEntries(probes.map((p) => [p.name, p.latencyMs]));
          const degraded = probes.filter((p) => p.state !== "ready").map((p) => p.name);
          const payload: StatusPayload = {
            data: {
              services,
              latenciesMs,
              healthy: degraded.length === 0,
              degraded,
              serverTime: new Date().toISOString(),
            },
          };
          if (statusCacheTtlMs > 0) {
            statusCache = { expiresAt: Date.now() + statusCacheTtlMs, value: payload };
          }
          return payload;
        })().finally(() => {
          statusInFlight = null;
        });
      }
      return await statusInFlight;
    } finally {
      completed();
    }
  });
  app.delete<{ Body: { currentPassword: string } }>(
    "/api/v1/me",
    {
      schema: {
        body: objectSchema({ currentPassword: stringSchema(256, 1) }),
      },
    },
    async (request, reply) => {
      const token = sessionToken(request.headers.cookie);
      if (!token) {
        throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
      }
      const localeHeader =
        typeof request.headers["accept-language"] === "string"
          ? request.headers["accept-language"]
          : "vi";
      const { principal } = await inspect(token, request);
      await shield.user(request, reply, principal.userId);
      const internalHeaders = {
        "accept-language": localeHeader,
        "x-internal-key": options.secret,
        "x-service-name": "gateway",
      };
      const startRes = await call(
        "identity",
        `/v1/internal/users/${encodeURIComponent(principal.userId)}/erasure/start`,
        "POST",
        { currentPassword: request.body.currentPassword },
        internalHeaders,
        undefined,
        request,
      );
      if (startRes.status >= 300) {
        if (startRes.status === 429 && startRes.retryAfter && RETRY_AFTER_RE.test(startRes.retryAfter)) {
          reply.header("retry-after", startRes.retryAfter);
        }
        return reply.status(startRes.status).send(startRes.payload);
      }
      const tombstoneUserId = (startRes.payload.data as { tombstoneUserId?: string } | undefined)
        ?.tombstoneUserId;
      const downstreamServices: Array<"tutor" | "community" | "learning"> = [
        "tutor",
        "community",
        "learning",
      ];
      for (const svc of downstreamServices) {
        if (!options.services[svc]) continue;
        const suffix =
          svc === "community" && tombstoneUserId
            ? `?tombstoneUserId=${encodeURIComponent(tombstoneUserId)}`
            : "";
        const res = await call(
          svc,
          `/v1/internal/users/${encodeURIComponent(principal.userId)}${suffix}`,
          "DELETE",
          undefined,
          internalHeaders,
          undefined,
          request,
        );
        if (res.status >= 300) {
          throw new AppError(
            503,
            "SERVICE_UNAVAILABLE",
            "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
          );
        }
      }
      const finalizeRes = await call(
        "identity",
        `/v1/internal/users/${encodeURIComponent(principal.userId)}`,
        "DELETE",
        undefined,
        internalHeaders,
        undefined,
        request,
      );
      if (finalizeRes.status >= 300) {
        throw new AppError(
          503,
          "SERVICE_UNAVAILABLE",
          "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
        );
      }
      reply.header(
        "set-cookie",
        `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${options.secureCookies ? "; Secure" : ""}`,
      );
      return {
        data: {
          erased: true,
          userId: principal.userId,
          status: "deleted",
        },
      };
    },
  );
  const rawDocUploads = new WeakMap<FastifyRequest, Buffer>();
  void app.register(async (uploadScope) => {
    uploadScope.addContentTypeParser(
      "application/octet-stream",
      { parseAs: "buffer", bodyLimit: USER_DOC_UPLOAD_MAX_BYTES },
      (request, body, done) => {
        if (!Buffer.isBuffer(body)) {
          done(new AppError(400, "INVALID_DOCUMENT_FORMAT", "Binary payload required."));
          return;
        }
        rawDocUploads.set(request, body);
        done(null, undefined);
      },
    );
    uploadScope.post(
      "/api/v1/user-docs/upload",
      { bodyLimit: USER_DOC_UPLOAD_MAX_BYTES },
      async (request, reply) => {
        const token = sessionToken(request.headers.cookie);
        if (!token) {
          rawDocUploads.delete(request);
          throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
        }
        const { principal, sessionProof } = await inspect(token, request);
        await shield.user(request, reply, principal.userId);
        const context = contexts.get(request)!;
        const authorization = `Bearer ${signAssertion(
          {
            ...principal,
            deviceFingerprint: context.deviceFingerprint,
            ipFingerprint: context.ipFingerprint,
            ...(context.freshDevice ? { freshDevice: true } : {}),
          },
          options.secret,
          undefined,
          sessionProof ? { sessionProof } : undefined,
        )}`;
        const raw = rawDocUploads.get(request);
        const localeHeader =
          typeof request.headers["accept-language"] === "string"
            ? request.headers["accept-language"]
            : "vi";
        const headers: Record<string, string> = {
          "accept-language": localeHeader,
          authorization,
          "content-type": "application/octet-stream",
        };
        for (const name of ["x-doc-filename", "x-doc-title", "x-doc-language"] as const) {
          const val = request.headers[name];
          if (typeof val === "string") headers[name] = val;
        }
        const controller = new AbortController();
        const disconnected = () => {
          if (!reply.raw.writableEnded) controller.abort();
        };
        reply.raw.once("close", disconnected);
        try {
          if (!raw) {
            throw new AppError(400, "INVALID_DOCUMENT_FORMAT", "Binary payload required.");
          }
          const response = await callRaw(
            "learning",
            "/v1/user-docs/upload",
            "POST",
            raw,
            headers,
            controller.signal,
            request,
          );
          if (response.status === 429 && response.retryAfter && RETRY_AFTER_RE.test(response.retryAfter)) {
            reply.header("retry-after", response.retryAfter);
          }
          return reply.status(response.status).type(response.contentType).send(response.rawBody);
        } finally {
          rawDocUploads.delete(request);
          reply.raw.removeListener("close", disconnected);
        }
      },
    );
  });
  app.all<{ Params: { "*": string } }>("/api/v1/*", async (request, reply) => {
    const path = request.url.slice("/api/v1".length);
    const qIdx = path.indexOf("?");
    const pathname = qIdx === -1 ? path : path.slice(0, qIdx);
    const querySuffix = qIdx === -1 ? "" : path.slice(qIdx);
    const canonicalPathname = normalizePath(pathname);
    if (canonicalPathname === "/internal" || canonicalPathname.startsWith("/internal/")) {
      throw new AppError(403, "FORBIDDEN", "Internal access required.");
    }
    const upstreamPath = `/v1${canonicalPathname}${querySuffix}`;
    const token = sessionToken(request.headers.cookie);
    const localeHeader =
      typeof request.headers["accept-language"] === "string"
        ? request.headers["accept-language"]
        : "vi";
    if (
      ["/auth/register", "/auth/login"].includes(canonicalPathname) &&
      request.method === "POST"
    ) {
      if (canonicalPathname === "/auth/register" && isTurnstileEnabled()) {
        const bodyObj =
          request.body && typeof request.body === "object"
            ? (request.body as Record<string, unknown>)
            : null;
        const tokenVal =
          bodyObj && typeof bodyObj.turnstileToken === "string"
            ? bodyObj.turnstileToken.trim()
            : "";
        if (!tokenVal) {
          throw new AppError(403, "BOT_CHALLENGE_FAILED", "Bot verification failed. Please retry.");
        }
        if (options.turnstileVerifier) {
          await assertTurnstileChallenge({
            token: tokenVal,
            remoteIp: request.ip,
            verifier: options.turnstileVerifier,
          });
        }
      }
      const response = await call(
        "identity",
        upstreamPath,
        request.method,
        request.body,
        {
          "accept-language": localeHeader,
          "x-client-ip": request.ip,
          "x-internal-key": options.secret,
          "x-service-name": "gateway",
        },
        undefined,
        request,
      );
      if (response.status === 429 && response.retryAfter && /^\d{1,8}$/.test(response.retryAfter))
        reply.header("retry-after", response.retryAfter);
      if (response.status < 300 && response.payload.data) {
        const data = response.payload.data as {
          user: User;
          sessionToken: string;
        };
        try {
          await shield.user(request, reply, data.user.id);
        } catch (error) {
          const revoked = await call("identity", "/v1/auth/logout", "POST", { token: data.sessionToken }, { "x-internal-key": options.secret, "x-service-name": "gateway" }, undefined, request);
          if (revoked.status >= 300)
            throw new AppError(503, "SERVICE_UNAVAILABLE", "Session cleanup is temporarily unavailable.");
          throw error;
        }
        reply.header(
          "set-cookie",
          `${cookieName}=${data.sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${options.secureCookies ? "; Secure" : ""}`,
        );
        return reply
          .status(response.status)
          .send({ data: { user: data.user } });
      }
      return reply.status(response.status).send(response.payload);
    }
    if (canonicalPathname === "/auth/logout" && request.method === "POST") {
      if (token) {
        try {
          const { principal } = await inspect(token, request);
          await shield.user(request, reply, principal.userId);
        } catch (error) {
          if (!(error instanceof AppError && error.status === 401)) throw error;
        }
        await call("identity", "/v1/auth/logout", "POST", { token }, { "x-internal-key": options.secret, "x-service-name": "gateway" }, undefined, request);
      }
      reply.header(
        "set-cookie",
        `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${options.secureCookies ? "; Secure" : ""}`,
      );
      return { data: { loggedOut: true } };
    }
    const isPublic =
      request.method === "GET" &&
      (PUBLIC_COURSES_RE.test(canonicalPathname) ||
        PUBLIC_GRAMMAR_RE.test(canonicalPathname) ||
        PUBLIC_LESSON_GRAMMAR_RE.test(canonicalPathname) ||
        canonicalPathname === "/lessons/search" ||
        PUBLIC_LESSON_RE.test(canonicalPathname) ||
        canonicalPathname === "/tutor/product-help");
    let authorization: string | undefined;
    if (!isPublic) {
      if (!token)
        throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
      const { principal, sessionProof } = await inspect(token, request);
      await shield.user(request, reply, principal.userId);
      if (
        ADMIN_PATH_RE.test(canonicalPathname) &&
        principal.role !== "admin" &&
        principal.role !== "editor"
      ) {
        throw new AppError(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.");
      }
      const context = contexts.get(request)!;
      authorization = `Bearer ${signAssertion(
        {
          ...principal,
          deviceFingerprint: context.deviceFingerprint,
          ipFingerprint: context.ipFingerprint,
          ...(context.freshDevice ? { freshDevice: true } : {}),
        },
        options.secret,
        undefined,
        sessionProof ? { sessionProof } : undefined,
      )}`;
    } else if (token && COURSES_OR_LESSONS_RE.test(canonicalPathname)) {
      try {
        const { principal, sessionProof } = await inspect(token, request);
        await shield.user(request, reply, principal.userId);
        const context = contexts.get(request)!;
        authorization = `Bearer ${signAssertion(
          {
            ...principal,
            deviceFingerprint: context.deviceFingerprint,
            ipFingerprint: context.ipFingerprint,
            ...(context.freshDevice ? { freshDevice: true } : {}),
          },
          options.secret,
          undefined,
          sessionProof ? { sessionProof } : undefined,
        )}`;
      } catch (error) {
        if (!(error instanceof AppError && error.status === 401)) throw error;
      }
    }
    if (canonicalPathname === "/admin/online-activity" && request.method === "GET") {
      reply.header("cache-control", "private, no-store");
      return {
        data: {
          activeOnlineCount: getAnonymousOnlineCount(),
          windowMinutes: 5,
        },
      };
    }
    if (canonicalPathname === "/me/export" && request.method === "GET") {
      if (!token) {
        throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
      }
      const { principal } = await inspect(token, request);
      const internalHeaders = {
        "accept-language": localeHeader,
        "x-internal-key": options.secret,
        "x-service-name": "gateway",
      };
      const learningHeaders: Record<string, string> = { "accept-language": localeHeader };
      if (authorization) learningHeaders.authorization = authorization;
      const encodedUserId = encodeURIComponent(principal.userId);
      const [learningRes, identityRes, communityRes, tutorRes] = await Promise.all([
        options.services.learning
          ? call("learning", "/v1/me/export", "GET", undefined, learningHeaders, undefined, request)
          : Promise.resolve(null),
        call(
          "identity",
          `/v1/internal/users/${encodedUserId}/export`,
          "GET",
          undefined,
          internalHeaders,
          undefined,
          request,
        ),
        options.services.community
          ? call(
              "community",
              `/v1/internal/users/${encodedUserId}/export`,
              "GET",
              undefined,
              internalHeaders,
              undefined,
              request,
            )
          : Promise.resolve(null),
        options.services.tutor
          ? call(
              "tutor",
              `/v1/internal/users/${encodedUserId}/export`,
              "GET",
              undefined,
              internalHeaders,
              undefined,
              request,
            )
          : Promise.resolve(null),
      ]);
      for (const upstream of [learningRes, identityRes, communityRes, tutorRes]) {
        if (upstream && upstream.status >= 300) {
          return reply.status(upstream.status).send(upstream.payload);
        }
      }
      const learningData =
        (learningRes?.payload.data as Record<string, unknown> | undefined) ?? {
          exportedAt: new Date().toISOString(),
          userId: principal.userId,
          truncated: false,
          enrollments: [],
          history: [],
          notes: [],
          srsCards: [],
          pet: null,
        };
      return {
        data: {
          ...learningData,
          exportedAt: learningData.exportedAt ?? new Date().toISOString(),
          userId: principal.userId,
          truncated: learningData.truncated ?? false,
          identity: identityRes.payload.data ?? null,
          community: communityRes?.payload.data ?? null,
          tutor: tutorRes?.payload.data ?? null,
        },
      };
    }
    let service: keyof ServiceUrls;
    if (IDENTITY_ROUTE_RE.test(canonicalPathname)) {
      if (canonicalPathname === "/me/export" && request.method === "GET") {
        service = "learning";
      } else {
        service = "identity";
      }
    } else if (COMMUNITY_ROUTE_RE.test(canonicalPathname))
      service = "community";
    else if (TUTOR_ROUTE_RE.test(canonicalPathname))
      service = "tutor";
    else service = "learning";
    const headers: Record<string, string> = { "accept-language": localeHeader };
    if (authorization) headers.authorization = authorization;
    if (typeof request.headers["idempotency-key"] === "string")
      headers["idempotency-key"] = request.headers["idempotency-key"];
    const acceptHeader = typeof request.headers.accept === "string" ? request.headers.accept : "";
    if (acceptHeader.includes("text/event-stream"))
      headers.accept = acceptHeader;
    const queryMode = (request.query as Record<string, unknown> | undefined)?.mode;
    const wantsSse =
      service === "community" &&
      request.method === "GET" &&
      SSE_EVENTS_RE.test(canonicalPathname) &&
      (queryMode === "sse" || acceptHeader.includes("text/event-stream"));
    const controller = new AbortController();
    const disconnected = () => {
      if (!reply.raw.writableEnded) controller.abort();
    };
    reply.raw.once("close", disconnected);
    try {
      let response: {
        status: number;
        retryAfter: string | null;
        contentType: string;
        rawBody: Buffer;
      };
      if (wantsSse) {
        const sseResult = await streamSse(
          service,
          upstreamPath,
          headers,
          controller.signal,
          request,
          reply,
        );
        if (sseResult.handled) return;
        response = sseResult.response;
      } else {
        response = await callRaw(
          service,
          upstreamPath,
          request.method,
          request.body,
          headers,
          controller.signal,
          request,
        );
      }
      if (response.status === 429) {
        let errorCode = "";
        try {
          errorCode = (JSON.parse(response.rawBody.toString("utf8")) as RemoteResponse).error?.code ?? "";
        } catch {}
        if (BUSY_ERROR_CODES.has(errorCode))
          reply.header("retry-after", "1");
        if (response.retryAfter && RETRY_AFTER_RE.test(response.retryAfter))
          reply.header("retry-after", response.retryAfter);
      }
      return reply.status(response.status).type(response.contentType).send(response.rawBody);
    } finally {
      reply.raw.removeListener("close", disconnected);
    }
  });
  return app;
}
