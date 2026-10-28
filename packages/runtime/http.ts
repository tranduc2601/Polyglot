import Fastify, { type FastifyRequest, type FastifyInstance } from "fastify";
import type { Database } from "./database.js";
import { AppError, verifyAssertion, type Principal } from "./security.js";
import { errorMessage, requestLocale } from "../contracts/errors.js";

export function createService(name: string, db?: Database, bodyLimit = 262144) {
  const app = Fastify({
    bodyLimit,
    logger: {
      level: process.env.LOG_LEVEL ?? "warn",
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers.set-cookie",
      ],
    },
    requestTimeout: 15000,
    ajv: { customOptions: { removeAdditional: false } },
  });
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
    return { data: { service: name, status: "ready" } };
  });
  const measurements = new Map<
    string,
    { requests: number; errors: number; totalMs: number; maxMs: number }
  >();
  app.addHook("onResponse", async (request, reply) => {
    const key = `${request.method} ${request.routeOptions.url ?? "unknown"}`;
    const row = measurements.get(key) ?? {
      requests: 0,
      errors: 0,
      totalMs: 0,
      maxMs: 0,
    };
    row.requests++;
    if (reply.statusCode >= 500) row.errors++;
    row.totalMs += reply.elapsedTime;
    row.maxMs = Math.max(row.maxMs, reply.elapsedTime);
    measurements.set(key, row);
  });
  app.get("/metrics", async () => ({
    data: {
      service: name,
      uptimeSeconds: Math.round(process.uptime()),
      routes: Array.from(measurements, ([route, m]) => ({
        route,
        requests: m.requests,
        serverErrors: m.errors,
        averageMs: Math.round(m.totalMs / m.requests),
        maxMs: Math.round(m.maxMs),
      })),
    },
  }));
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
  return async (p) => {
    const { signAssertion } = await import("./security.js");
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
    const validated = ((await response.json()) as { data: Principal }).data;
    return {
      ...validated,
      ...(p.deviceFingerprint ? { deviceFingerprint: p.deviceFingerprint } : {}),
      ...(p.ipFingerprint ? { ipFingerprint: p.ipFingerprint } : {}),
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
