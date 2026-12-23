import { createHash } from "node:crypto";
import { once } from "node:events";
import { promisify } from "node:util";
import { brotliCompress, constants as zlibConstants, gzip } from "node:zlib";
const brotliCompressAsync = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
import { createService } from "../../packages/runtime/http.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import type { User } from "../../packages/contracts/index.js";
import { SECURITY_HEADERS } from "../../packages/runtime/security-headers.js";
import { installGatewayShield, normalizePath } from "./shield.js";
import type { RateLimitStore } from "../../packages/runtime/rate-limit.js";
import { gatewayFingerprint } from "./fingerprint.js";
import { CircuitBreaker, resilientFetch } from "../../packages/runtime/resilience.js";
import { getTraceHeaders } from "../../packages/runtime/observability.js";
import { createFeatureFlags } from "../../packages/runtime/feature-flags.js";
import {
  appendVaryHeader as appendVary,
  createCorsOriginAllowlist,
  enforceEdgeCsrfAndCors,
} from "../../packages/runtime/edge-security.js";
import type { FastifyRequest } from "fastify";

const ETAG_CACHEABLE_GET_RE =
  /^\/api\/v1\/(?:courses|capabilities|tutor\/product-help|lessons\/search)(?:$|\?)/;
const PUBLIC_CACHEABLE_CONTROL_RE =
  /^\/api\/v1\/(?:courses|tutor\/product-help|lessons\/search)(?:$|\?)/;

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
}) {
  const requireMetricsKey =
    options.internalMetricsAuth ??
    (process.env.NODE_ENV === "production" ||
      process.env.METRICS_REQUIRE_INTERNAL_KEY === "1");
  const upstreamBreakers = new Map<string, CircuitBreaker>();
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
    },
    readinessCheck: async () => {
      const checks = await Promise.all(
        Object.entries(options.services).map(async ([svc, base]) => {
          if (!base) return [svc, false] as const;
          const response = await fetch(`${base}/health/ready`, {
            signal: AbortSignal.timeout(1500),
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
  const contexts = new WeakMap<FastifyRequest, ReturnType<typeof gatewayFingerprint>>();
  const verifiedSessions = new WeakMap<FastifyRequest, { principal: Principal; user: User }>();
  app.addHook("onRequest", async (request, reply) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.header(name, value);
    reply.header("cache-control", "no-store");
    const preflightHandled = enforceEdgeCsrfAndCors(request, reply, {
      origins,
      secureCookies: options.secureCookies ?? false,
      enableHttps: options.enableHttps,
    });
    if (preflightHandled) return reply;
    if (request.url.startsWith("/api/"))
      contexts.set(request, gatewayFingerprint(options.secret, request.ip, request.headers.cookie, options.secureCookies ?? false));
  });
  const shield = installGatewayShield(app, {
    ...(options.rateLimitStore ? { rateLimitStore: options.rateLimitStore } : {}),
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
        const data = payload?.data as { principal?: { userId?: unknown; sessionId?: unknown }; user?: unknown } | undefined;
        if (
          typeof data?.principal?.userId !== "string" ||
          !data.principal.userId ||
          typeof data?.principal?.sessionId !== "string" ||
          !data.principal.sessionId
        ) {
          return false;
        }
        verifiedSessions.set(request, data as { principal: Principal; user: User });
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
    /^\/v1\/tutor\/(?:help|chat|speaking|pronunciation)(?:\/|$)/.test(pathname) ||
    /^\/v1\/tutor\/rooms\/[^/]+\/captions\/(?:audio|translate)(?:\/|$)/.test(pathname);
  const upstreamLane = (service: keyof ServiceUrls, pathname: string): string => {
    if (service === "learning") {
      return /^\/v1\/(?:vault|mock-exams|mock-attempts|placement|lessons\/search)(?:\/|$)/.test(pathname) ||
        /^\/v1\/attempts\/[^/]+\/placement(?:\/|$)/.test(pathname) ||
        /^\/v1\/courses\/[^/]+\/checkpoint\/attempts(?:\/|$)/.test(pathname)
        ? "heavy"
        : "light";
    }
    if (service === "tutor") return isTutorAiPath(pathname) ? "ai" : "light";
    if (service === "community") {
      return /^\/v1\/rooms\/[^/]+\/(?:events|media)(?:\/|$)/.test(pathname) ? "realtime" : "light";
    }
    return /^\/v1\/auth\/(?:login|register)(?:\/|$)/.test(pathname) ? "auth" : "core";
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
      const rawBuf = Buffer.isBuffer(out) ? out : Buffer.from(out, "utf8");
      if (req.method === "GET" && ETAG_CACHEABLE_GET_RE.test(req.url)) {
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
        if (typeof inm === "string" && inm.split(",").some((t) => t.trim() === etag)) {
          reply.code(304);
          reply.removeHeader("content-length");
          return "";
        }
      }
      if (
        !reply.hasHeader("content-encoding") &&
        rawBuf.byteLength >= 2048 &&
        rawBuf.byteLength <= 2 * 1024 * 1024
      ) {
        const ctype = String(reply.getHeader("content-type") ?? "");
        if (/json|text\/plain|javascript/i.test(ctype)) {
          const ae = String(req.headers["accept-encoding"] ?? "").toLowerCase();
          if (/\bbr\b/.test(ae)) {
            const br = await brotliCompressAsync(rawBuf, {
              params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 },
            });
            if (br.byteLength < rawBuf.byteLength) {
              reply.header("content-encoding", "br");
              appendVary(reply, "Accept-Encoding");
              reply.removeHeader("content-length");
              out = br;
            }
          } else if (/\bgzip\b/.test(ae)) {
            const gz = await gzipAsync(rawBuf, { level: 5 });
            if (gz.byteLength < rawBuf.byteLength) {
              reply.header("content-encoding", "gzip");
              appendVary(reply, "Accept-Encoding");
              reply.removeHeader("content-length");
              out = gz;
            }
          }
        }
      }
    }
    return out;
  });
  const cookieName = "polyglot_session";
  function sessionToken(cookie: string | undefined): string | null {
    return (
      cookie
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${cookieName}=`))
        ?.slice(cookieName.length + 1) ?? null
    );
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
    const pathname = path.split("?")[0]!;
    const lane = upstreamLane(service, pathname);
    const breaker = breakerFor(`${service}:${lane}`);
    const completed = request ? shield.begin(request) : () => {};
    const timeoutMs =
      service === "tutor" && isTutorAiPath(pathname)
        ? 30000
        : service === "learning" && /^\/v1\/attempts\/[^/]+\/placement\/speaking$/.test(pathname)
          ? 20000
          : service === "learning" && /^\/v1\/mock-(?:exams|attempts)(?:\/|$)/.test(pathname)
            ? 10000
            : 5000;
    try {
      const response = await resilientFetch(
        `${base}${path}`,
        {
          method,
          signal: clientSignal,
          redirect: "error",
          headers: {
            ...getTraceHeaders(),
            ...headers,
            ...(request ? { "x-request-id": request.id } : {}),
            ...(body === undefined ? {} : { "content-type": "application/json" }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        },
        {
          timeoutMs,
          maxRetries: 1,
          baseDelayMs: 60,
          maxDelayMs: 180,
          breaker,
          idempotencyKey: headers["idempotency-key"],
          retryStatuses: new Set(),
        },
      );
      const contentType = response.headers.get("content-type") ?? "application/json; charset=utf-8";
      const rawBody = Buffer.from(await response.arrayBuffer());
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
    } finally { completed(); }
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
    const onClientAbort = () => upstreamController.abort(clientSignal.reason);
    clientSignal.addEventListener("abort", onClientAbort, { once: true });
    let timedOut = false;
    const connectTimer = setTimeout(() => {
      timedOut = true;
      upstreamController.abort(new DOMException("Upstream SSE connect timeout", "TimeoutError"));
    }, 5000);
    connectTimer.unref();
    let hijacked = false;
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
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) sseHeaders[k] = v;
    for (const [k, v] of Object.entries(reply.getHeaders())) {
      if (v !== undefined) sseHeaders[k.toLowerCase()] = v;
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
    delete sseHeaders["content-length"];
    delete sseHeaders["content-encoding"];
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
    return response.payload.data as { principal: Principal; user: User };
  }
  const flags = createFeatureFlags();
  app.get("/api/v1/flags", async () => ({
    data: { flags: await flags.evaluateAll() },
  }));
  app.get("/api/v1/time", async () => ({
    data: { serverTime: new Date().toISOString() },
  }));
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
  app.all<{ Params: { "*": string } }>("/api/v1/*", async (request, reply) => {
    const path = request.url.slice("/api/v1".length);
    const pathname = path.split("?")[0]!;
    const canonicalPathname = normalizePath(pathname);
    const token = sessionToken(request.headers.cookie);
    const localeHeader =
      typeof request.headers["accept-language"] === "string"
        ? request.headers["accept-language"]
        : "vi";
    if (
      ["/auth/register", "/auth/login"].includes(canonicalPathname) &&
      request.method === "POST"
    ) {
      const response = await call(
        "identity",
        `/v1${path}`,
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
      (/^\/courses(?:\/|$)/.test(canonicalPathname) ||
        canonicalPathname === "/lessons/search" ||
        /^\/lessons\/[^/]+$/.test(canonicalPathname) ||
        canonicalPathname === "/tutor/product-help");
    let authorization: string | undefined;
    if (!isPublic) {
      if (!token)
        throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
      const { principal } = await inspect(token, request);
      await shield.user(request, reply, principal.userId);
      if (
        /^\/admin(?:\/|$)/.test(canonicalPathname) &&
        principal.role !== "admin" &&
        principal.role !== "editor"
      ) {
        throw new AppError(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.");
      }
      const context = contexts.get(request)!;
      authorization = `Bearer ${signAssertion({ ...principal, deviceFingerprint: context.deviceFingerprint, ipFingerprint: context.ipFingerprint, ...(context.freshDevice ? { freshDevice: true } : {}) }, options.secret)}`;
    } else if (token && /^\/(courses|lessons)(?:\/|$)/.test(canonicalPathname)) {
      try {
        const { principal } = await inspect(token, request);
        await shield.user(request, reply, principal.userId);
        const context = contexts.get(request)!;
        authorization = `Bearer ${signAssertion({ ...principal, deviceFingerprint: context.deviceFingerprint, ipFingerprint: context.ipFingerprint, ...(context.freshDevice ? { freshDevice: true } : {}) }, options.secret)}`;
      } catch (error) {
        if (!(error instanceof AppError && error.status === 401)) throw error;
      }
    }
    let service: keyof ServiceUrls;
    if (
      /^\/me(?:\/|$)/.test(canonicalPathname) ||
      /^\/feedback(?:\/|$)/.test(canonicalPathname) ||
      /^\/admin\/(?:accounts|feedback)(?:\/|$)/.test(canonicalPathname)
    ) {
      if (canonicalPathname === "/me/export" && request.method === "GET") {
        service = "learning";
      } else {
        service = "identity";
      }
    }
    else if (
      /^\/(?:matchmaking|matches|rooms|rankings|blocks|reports|media)(?:\/|$)/.test(
        canonicalPathname,
      ) ||
      /^\/admin\/(?:reports|restrictions|ranked-observation-reviews)(?:\/|$)/.test(
        canonicalPathname,
      )
    )
      service = "community";
    else if (/^\/(?:tutor|capabilities|library)(?:\/|$)/.test(canonicalPathname))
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
      /^\/rooms\/[^/]+\/events$/.test(canonicalPathname) &&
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
          `/v1${path}`,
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
          `/v1${path}`,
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
        if (["OBSERVATIONS_BUSY", "MEDIA_BUSY"].includes(errorCode))
          reply.header("retry-after", "1");
        if (response.retryAfter && /^\d{1,8}$/.test(response.retryAfter))
          reply.header("retry-after", response.retryAfter);
      }
      return reply.status(response.status).type(response.contentType).send(response.rawBody);
    } finally {
      reply.raw.removeListener("close", disconnected);
    }
  });
  return app;
}
