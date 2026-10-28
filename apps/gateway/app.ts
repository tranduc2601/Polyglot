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
  secureCookies?: boolean;
}) {
  const app = createService("gateway", undefined, 1400000);
  const contexts = new WeakMap<FastifyRequest, ReturnType<typeof gatewayFingerprint>>();
  app.addHook("onRequest", async (_request, reply) => {
    contexts.set(_request, gatewayFingerprint(options.secret, _request.ip, _request.headers.cookie, options.secureCookies ?? false));
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.header(name, value);
    reply.header("cache-control", "no-store");
  });
  const shield = installGatewayShield(app);
  app.addHook("onSend", async (req, reply, payload) => {
    const deviceCookie = contexts.get(req)?.setCookie;
    if (deviceCookie) {
      const cookies = reply.getHeader("set-cookie");
      reply.removeHeader("set-cookie");
      reply.header("set-cookie", [...(Array.isArray(cookies) ? cookies : cookies ? [String(cookies)] : []), deviceCookie]);
    }
    if (req.url.startsWith("/api/v1/rankings"))
      reply.header("cache-control", "private, no-store");
    return payload;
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
  async function call(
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
    const completed = request ? shield.begin(request) : () => {};
    try {
      const response = await fetch(`${base}${path}`, {
        method,
        signal: AbortSignal.any([
          AbortSignal.timeout(
            (service === "tutor" &&
              [
                "/v1/tutor/help",
                "/v1/tutor/chat",
                "/v1/tutor/speaking",
              ].includes(path.split("?")[0]!)) ||
              (service === "tutor" &&
                /^\/v1\/tutor\/rooms\/[^/]+\/captions\/(?:audio|translate)$/.test(
                  path.split("?")[0]!,
                ))
              ? 30000
              : 5000,
          ),
          ...(clientSignal ? [clientSignal] : []),
        ]),
        redirect: "error",
        headers: {
          ...headers,
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return {
        status: response.status,
        retryAfter: response.headers.get("retry-after"),
        payload: (await response.json()) as RemoteResponse,
      };
    } catch {
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
      );
    } finally { completed(); }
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
  app.addHook("onRequest", async (request, reply) => {
    reply
      .header("x-content-type-options", "nosniff")
      .header("cache-control", "no-store");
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
  });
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
    } finally { completed(); }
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
        { "accept-language": localeHeader },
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
          const revoked = await call("identity", "/v1/auth/logout", "POST", { token: data.sessionToken }, {}, undefined, request);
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
        await call("identity", "/v1/auth/logout", "POST", { token }, {}, undefined, request);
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
        /^\/lessons\/[^/]+$/.test(pathname) ||
        pathname === "/tutor/product-help");
    let authorization: string | undefined;
    if (!isPublic || (token && /^\/(courses|lessons)(?:\/|$)/.test(pathname))) {
      if (!token)
        throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
      const { principal } = await inspect(token, request);
      shield.user(request, reply, principal.userId);
      const context = contexts.get(request)!;
      authorization = `Bearer ${signAssertion({ ...principal, deviceFingerprint: context.deviceFingerprint, ipFingerprint: context.ipFingerprint }, options.secret)}`;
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
      const response = await call(
        service,
        `/v1${path}`,
        request.method,
        request.body,
        headers,
        controller.signal,
        request,
      );
      if (
        response.status === 429 &&
        ["OBSERVATIONS_BUSY", "MEDIA_BUSY"].includes(
          response.payload.error?.code ?? "",
        )
      )
        reply.header("retry-after", "1");
      if (response.status === 429 && response.retryAfter && /^\d{1,8}$/.test(response.retryAfter))
        reply.header("retry-after", response.retryAfter);
      return reply.status(response.status).send(response.payload);
    } finally {
      reply.raw.removeListener("close", disconnected);
    }
  });
  return app;
}
