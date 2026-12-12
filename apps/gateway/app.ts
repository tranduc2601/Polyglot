import { createHash } from "node:crypto";
import { brotliCompressSync, constants as zlibConstants, gzipSync } from "node:zlib";
import { createService } from "../../packages/runtime/http.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import type { User } from "../../packages/contracts/index.js";
import { SECURITY_HEADERS } from "../../packages/runtime/security-headers.js";
import { installGatewayShield } from "./shield.js";
import { gatewayFingerprint } from "./fingerprint.js";
import type { FastifyRequest } from "fastify";

class UpstreamBreaker {
  private failures = 0;
  private openUntil = 0;
  constructor(
    private readonly failureThreshold = 5,
    private readonly cooldownMs = 10_000,
  ) {}
  canAttempt(now = Date.now()): boolean {
    return this.failures < this.failureThreshold || now >= this.openUntil;
  }
  recordSuccess(): void {
    this.failures = 0;
    this.openUntil = 0;
  }
  recordFailure(now = Date.now()): void {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.openUntil = now + this.cooldownMs;
    }
  }
}

const ETAG_CACHEABLE_GET_RE =
  /^\/api\/v1\/(?:courses|capabilities|tutor\/product-help)(?:$|\?)/;

export type ServiceUrls = Partial<
  Record<"identity" | "learning" | "community" | "tutor", string>
> & { identity: string };
type RemoteResponse = {
  data?: unknown;
  error?: { code: string; message: string };
};

function hasUnsafePath(url: string): boolean {
  const rawPath = url.split("?")[0] ?? "/";
  if (
    rawPath.includes("\\") ||
    rawPath.includes("//") ||
    rawPath.includes("\0") ||
    /%(?:2e|2f|5c|00)/i.test(rawPath) ||
    rawPath.split("/").some((segment) => segment === "." || segment === "..")
  )
    return true;
  try {
    const decoded = decodeURIComponent(rawPath);
    return (
      decoded.includes("\\") ||
      decoded.includes("//") ||
      decoded.includes("\0") ||
      decoded.split("/").some((segment) => segment === "." || segment === "..")
    );
  } catch {
    return true;
  }
}

export function createGatewayApp(options: {
  services: ServiceUrls;
  secret: string;
  origin: string;
  secureCookies?: boolean;
  trustProxy?: boolean | string | string[];
  internalMetricsAuth?: boolean;
  breakerCooldownMs?: number;
}) {
  const requireMetricsKey =
    options.internalMetricsAuth ??
    (process.env.NODE_ENV === "production" ||
      process.env.METRICS_REQUIRE_INTERNAL_KEY === "1");
  const app = createService("gateway", undefined, 1400000, {
    trustProxy: options.trustProxy ?? false,
    requestTimeout: 35000,
    ...(requireMetricsKey ? { internalSecret: options.secret } : {}),
    readinessCheck: async () => {
      const response = await fetch(`${options.services.identity}/health/ready`, {
        signal: AbortSignal.timeout(1500),
        redirect: "error",
      });
      if (!response.ok)
        throw new Error(`identity readiness returned ${response.status}`);
    },
  });
  const origins = new Set([new URL(options.origin).origin]);
  const configuredOrigin = new URL(options.origin);
  if (
    !options.secureCookies &&
    ["localhost", "127.0.0.1"].includes(configuredOrigin.hostname)
  ) {
    configuredOrigin.hostname =
      configuredOrigin.hostname === "localhost" ? "127.0.0.1" : "localhost";
    origins.add(configuredOrigin.origin);
  }
  const contexts = new WeakMap<FastifyRequest, ReturnType<typeof gatewayFingerprint>>();
  app.addHook("onRequest", async (request, reply) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.header(name, value);
    reply.header("cache-control", "no-store");
    if (hasUnsafePath(request.raw.url ?? request.url))
      throw new AppError(400, "INVALID_INPUT", "Đường dẫn yêu cầu không hợp lệ.");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
      !origins.has(request.headers.origin ?? "")
    ) {
      throw new AppError(
        403,
        "INVALID_ORIGIN",
        "Nguồn yêu cầu chưa được cho phép.",
      );
    }
    if (request.url.startsWith("/api/"))
      contexts.set(request, gatewayFingerprint(options.secret, request.ip, request.headers.cookie, options.secureCookies ?? false));
  });
  const shield = installGatewayShield(app);
  const breakerCooldown = options.breakerCooldownMs ?? 10_000;
  const upstreamBreakers = new Map<string, UpstreamBreaker>();
  const breakerFor = (service: string) => {
    let b = upstreamBreakers.get(service);
    if (!b) {
      b = new UpstreamBreaker(5, breakerCooldown);
      upstreamBreakers.set(service, b);
    }
    return b;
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
        const etag = `W/"${createHash("sha256").update(rawBuf).digest("hex").slice(0, 16)}"`;
        reply.header("etag", etag);
        const inm = req.headers["if-none-match"];
        if (typeof inm === "string" && inm.split(",").some((t) => t.trim() === etag)) {
          reply.code(304);
          reply.removeHeader("content-length");
          return "";
        }
      }
      if (!reply.hasHeader("content-encoding") && rawBuf.byteLength >= 2048) {
        const ctype = String(reply.getHeader("content-type") ?? "");
        if (/json|text\/plain|javascript/i.test(ctype)) {
          const ae = String(req.headers["accept-encoding"] ?? "").toLowerCase();
          if (/\bbr\b/.test(ae)) {
            const br = brotliCompressSync(rawBuf, {
              params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 },
            });
            if (br.byteLength < rawBuf.byteLength) {
              reply.header("content-encoding", "br");
              reply.header("vary", "accept-encoding");
              reply.removeHeader("content-length");
              out = br;
            }
          } else if (/\bgzip\b/.test(ae)) {
            const gz = gzipSync(rawBuf, { level: 5 });
            if (gz.byteLength < rawBuf.byteLength) {
              reply.header("content-encoding", "gzip");
              reply.header("vary", "accept-encoding");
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
    const breaker = breakerFor(String(service));
    if (!breaker.canAttempt()) {
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
      );
    }
    const completed = request ? shield.begin(request) : () => {};
    const pathname = path.split("?")[0]!;
    const timeoutMs =
      (service === "tutor" &&
        ([
          "/v1/tutor/help",
          "/v1/tutor/chat",
          "/v1/tutor/speaking",
          "/v1/tutor/pronunciation",
        ].includes(pathname) ||
          /^\/v1\/tutor\/rooms\/[^/]+\/captions\/(?:audio|translate)$/.test(pathname)))
        ? 30000
        : service === "learning" && /^\/v1\/attempts\/[^/]+\/placement\/speaking$/.test(pathname)
          ? 20000
          : service === "learning" && /^\/v1\/mock-(?:exams|attempts)(?:\/|$)/.test(pathname)
            ? 10000
            : 5000;
    try {
      const response = await fetch(`${base}${path}`, {
        method,
        signal: AbortSignal.any([
          AbortSignal.timeout(timeoutMs),
          ...(clientSignal ? [clientSignal] : []),
        ]),
        redirect: "error",
        headers: {
          ...headers,
          ...(request ? { "x-request-id": request.id } : {}),
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      if (response.status === 503) breaker.recordFailure();
      else breaker.recordSuccess();
      const contentType = response.headers.get("content-type") ?? "application/json; charset=utf-8";
      const rawBody = Buffer.from(await response.arrayBuffer());
      return {
        status: response.status,
        retryAfter: response.headers.get("retry-after"),
        contentType,
        rawBody,
      };
    } catch (error) {
      if (!clientSignal?.aborted) breaker.recordFailure();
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
    return {
      status: res.status,
      retryAfter: res.retryAfter,
      payload: JSON.parse(res.rawBody.toString("utf8")) as RemoteResponse,
    };
  }
  async function inspect(token: string, request: FastifyRequest) {
    const response = await call(
      "identity",
      "/v1/auth/session",
      "POST",
      { token },
      { "x-internal-key": options.secret },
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
  app.get("/api/v1/time", async () => ({
    data: { serverTime: new Date().toISOString() },
  }));
  app.get("/api/v1/status", async (request) => {
    const completed = shield.begin(request);
    try {
      const statuses = await Promise.all(
        Object.entries(options.services).map(async ([name, base]) => {
          try {
            const response = await fetch(`${base}/health/ready`, {
              signal: AbortSignal.timeout(1000),
              headers: { "x-request-id": request.id },
            });
            return [name, response.ok ? "ready" : "unavailable"];
          } catch {
            return [name, "unavailable"];
          }
        }),
      );
      return {
        data: {
          services: Object.fromEntries(statuses),
          serverTime: new Date().toISOString(),
        },
      };
    } finally {
      completed();
    }
  });
  app.all<{ Params: { "*": string } }>("/api/v1/*", async (request, reply) => {
    const path = request.url.slice("/api/v1".length);
    const pathname = path.split("?")[0]!;
    const token = sessionToken(request.headers.cookie);
    const localeHeader =
      typeof request.headers["accept-language"] === "string"
        ? request.headers["accept-language"]
        : "vi";
    if (
      ["/auth/register", "/auth/login"].includes(pathname) &&
      request.method === "POST"
    ) {
      const response = await call(
        "identity",
        `/v1${path}`,
        request.method,
        request.body,
        {
          "accept-language": localeHeader,
          ...(pathname === "/auth/login"
            ? {
                "x-client-ip": request.ip,
                "x-internal-key": options.secret,
              }
            : {}),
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
          shield.user(request, reply, data.user.id);
        } catch (error) {
          const revoked = await call("identity", "/v1/auth/logout", "POST", { token: data.sessionToken }, { "x-internal-key": options.secret }, undefined, request);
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
    if (pathname === "/auth/logout" && request.method === "POST") {
      if (token) {
        try {
          const { principal } = await inspect(token, request);
          shield.user(request, reply, principal.userId);
        } catch (error) {
          if (!(error instanceof AppError && error.status === 401)) throw error;
        }
        await call("identity", "/v1/auth/logout", "POST", { token }, { "x-internal-key": options.secret }, undefined, request);
      }
      reply.header(
        "set-cookie",
        `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${options.secureCookies ? "; Secure" : ""}`,
      );
      return { data: { loggedOut: true } };
    }
    const isPublic =
      request.method === "GET" &&
      (/^\/courses(?:\/|$)/.test(pathname) ||
        pathname === "/lessons/search" ||
        /^\/lessons\/[^/]+$/.test(pathname) ||
        pathname === "/tutor/product-help");
    let authorization: string | undefined;
    if (!isPublic) {
      if (!token)
        throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
      const { principal } = await inspect(token, request);
      shield.user(request, reply, principal.userId);
      const context = contexts.get(request)!;
      authorization = `Bearer ${signAssertion({ ...principal, deviceFingerprint: context.deviceFingerprint, ipFingerprint: context.ipFingerprint, ...(context.freshDevice ? { freshDevice: true } : {}) }, options.secret)}`;
    } else if (token && /^\/(courses|lessons)(?:\/|$)/.test(pathname)) {
      try {
        const { principal } = await inspect(token, request);
        shield.user(request, reply, principal.userId);
        const context = contexts.get(request)!;
        authorization = `Bearer ${signAssertion({ ...principal, deviceFingerprint: context.deviceFingerprint, ipFingerprint: context.ipFingerprint, ...(context.freshDevice ? { freshDevice: true } : {}) }, options.secret)}`;
      } catch (error) {
        if (!(error instanceof AppError && error.status === 401)) throw error;
      }
    }
    let service: keyof ServiceUrls;
    if (
      /^\/me(?:\/|$)/.test(pathname) ||
      /^\/feedback(?:\/|$)/.test(pathname) ||
      /^\/admin\/(?:accounts|feedback)(?:\/|$)/.test(pathname)
    )
      service = "identity";
    else if (
      /^\/(?:matchmaking|matches|rooms|rankings|blocks|reports|media)(?:\/|$)/.test(
        pathname,
      ) ||
      /^\/admin\/(?:reports|restrictions|ranked-observation-reviews)(?:\/|$)/.test(
        pathname,
      )
    )
      service = "community";
    else if (/^\/(?:tutor|capabilities|library)(?:\/|$)/.test(pathname))
      service = "tutor";
    else service = "learning";
    const headers: Record<string, string> = { "accept-language": localeHeader };
    if (authorization) headers.authorization = authorization;
    if (typeof request.headers["idempotency-key"] === "string")
      headers["idempotency-key"] = request.headers["idempotency-key"];
    const controller = new AbortController();
    const disconnected = () => {
      if (!reply.raw.writableEnded) controller.abort();
    };
    reply.raw.once("close", disconnected);
    try {
      const response = await callRaw(
        service,
        `/v1${path}`,
        request.method,
        request.body,
        headers,
        controller.signal,
        request,
      );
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
