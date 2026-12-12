import Fastify, {
  type FastifyRequest,
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import type { Database } from "./database.js";
import {
  AppError,
  constantTimeEqual,
  signAssertion,
  verifyAssertion,
  type Principal,
} from "./security.js";
import { errorMessage, requestLocale } from "../contracts/errors.js";

export interface ServiceOptions {
  trustProxy?: FastifyServerOptions["trustProxy"];
  readinessCheck?: () => Promise<void>;
  requestTimeout?: number;
  internalSecret?: string;
}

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
    logger: {
      level: process.env.LOG_LEVEL ?? "warn",
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        'req.headers["x-internal-key"]',
        "res.headers.set-cookie",
      ],
    },
    requestTimeout: options.requestTimeout ?? 15000,
    ajv: { customOptions: { removeAdditional: false } },
  };
  const app = Fastify(fastifyOptions);
  app.setErrorHandler((error, request, reply) => {
    const locale = requestLocale(request.headers["accept-language"]);
    if (error instanceof AppError) {
      if (error.status === 429 && error.details?.retryAfterSeconds)
        reply.header("retry-after", String(error.details.retryAfterSeconds));
      return reply.status(error.status).send({
        error: {
          code: error.code,
          message: errorMessage(error.code, locale),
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
    )
      return reply.status(400).send({
        error: {
          code: "INVALID_INPUT",
          message: errorMessage("INVALID_INPUT", locale),
          requestId: request.id,
        },
      });
    app.log.error(
      {
        code:
          error && typeof error === "object" && "code" in error
            ? String(error.code)
            : "INTERNAL_ERROR",
        errorName: error instanceof Error ? error.name : typeof error,
        errorMessage: error instanceof Error ? error.message.slice(0, 500) : undefined,
        ...(process.env.NODE_ENV !== "production" && error instanceof Error ? { stack: error.stack } : {}),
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
  app.get("/health/live", async () => ({
    data: { service: name, status: "alive" },
  }));
  app.get("/health/ready", async () => {
    if (db) await db.query("SELECT 1");
    if (options.readinessCheck) await options.readinessCheck();
    return { data: { service: name, status: "ready" } };
  });
  const measurements = new Map<
    string,
    {
      requests: number;
      errors: number;
      totalMs: number;
      maxMs: number;
      buckets: [number, number, number, number, number];
    }
  >();
  app.addHook("onResponse", async (request, reply) => {
    const rawKey = `${request.method} ${request.routeOptions.url ?? "unknown"}`;
    const key = measurements.has(rawKey) || measurements.size < 512 ? rawKey : "OTHER";
    const row = measurements.get(key) ?? {
      requests: 0,
      errors: 0,
      totalMs: 0,
      maxMs: 0,
      buckets: [0, 0, 0, 0, 0],
    };
    row.requests++;
    if (reply.statusCode >= 500) row.errors++;
    const ms = reply.elapsedTime;
    row.totalMs += ms;
    row.maxMs = Math.max(row.maxMs, ms);
    if (ms <= 25) row.buckets[0]++;
    else if (ms <= 100) row.buckets[1]++;
    else if (ms <= 250) row.buckets[2]++;
    else if (ms <= 1000) row.buckets[3]++;
    else row.buckets[4]++;
    measurements.set(key, row);
  });
  app.get("/metrics", async (request) => {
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
    return {
      data: {
        service: name,
        uptimeSeconds: Math.round(process.uptime()),
        routes: Array.from(measurements, ([route, m]) => ({
          route,
          requests: m.requests,
          serverErrors: m.errors,
          averageMs: Math.round(m.totalMs / m.requests),
          maxMs: Math.round(m.maxMs),
          latencyBuckets: {
            le25ms: m.buckets[0],
            le100ms: m.buckets[1],
            le250ms: m.buckets[2],
            le1000ms: m.buckets[3],
            gt1000ms: m.buckets[4],
          },
        })),
      },
    };
  });
  return app;
}
const authorized = new WeakMap<FastifyRequest, Principal>();
export type PrincipalValidator = (principal: Principal) => Promise<Principal>;
export function authorizeRequests(
  app: FastifyInstance,
  secret: string,
  validate: PrincipalValidator,
) {
  app.addHook("preHandler", async (request) => {
    if (!request.headers.authorization) return;
    const p = principalOf(request, secret);
    authorized.set(request, await validate(p));
  });
}
export function identityValidator(
  secret: string,
  url = "http://127.0.0.1:4101",
): PrincipalValidator {
  const inflight = new Map<string, Promise<Principal>>();
  return async (p) => {
    const key = `${p.sessionId}:${p.userId}:${p.role}`;
    let pending = inflight.get(key);
    if (!pending) {
      pending = (async () => {
        let response: Response;
        try {
          response = await fetch(`${url}/v1/auth/assertion`, {
            signal: AbortSignal.timeout(1000),
            headers: { authorization: `Bearer ${signAssertion(p, secret)}` },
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
  secret: string,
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
export function requireRole(
  principal: Principal,
  role: "admin" | "editor",
): void {
  if (principal.role !== "admin" && principal.role !== role)
    throw new AppError(
      403,
      "FORBIDDEN",
      "Bạn không có quyền thực hiện thao tác này.",
    );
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
