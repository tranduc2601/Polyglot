import type { FastifyRequest } from "fastify";
import type { Database } from "../../packages/runtime/database.js";
import {
  createService,
  authorizeRequests,
  objectSchema,
  principalOf,
  requireRole,
  stringSchema,
} from "../../packages/runtime/http.js";
import { AppError, constantTimeEqual } from "../../packages/runtime/security.js";
import { createIdentityRepository } from "./repository.js";
import type { ThemeMode, PresentationMode, User } from "../../packages/contracts/index.js";
import { registerProductFeedback } from "./product-feedback.js";

export async function createIdentityApp({
  db,
  secret,
  requireInternalLogout,
}: {
  db: Database;
  secret: string;
  requireInternalLogout?: boolean;
}) {
  const repository = await createIdentityRepository(db);
  const app = createService("identity", db, 262144, { internalSecret: secret });
  const requestUsers = new WeakMap<FastifyRequest, User>();
  app.addHook("preHandler", async (request) => {
    if (!request.headers.authorization) return;
    const p = principalOf(request, secret);
    const user = await repository.current(p);
    requestUsers.set(request, user);
  });
  authorizeRequests(app, secret, async (p) => {
    const user = await repository.current(p);
    return { ...p, role: user.role, ianaTimezone: user.timezone, timezoneRevision: user.timezoneRevision ?? 0 };
  });
  app.get("/v1/auth/assertion", async (request) => ({
    data: principalOf(request, secret),
  }));
  const credentials = objectSchema({
    email: stringSchema(254),
    password: stringSchema(256, 10),
  });
  app.get("/v1/admin/accounts", async (request) => {
    requireRole(principalOf(request, secret), "admin");
    return { data: await repository.accounts() };
  });
  app.patch<{
    Params: { id: string };
    Body: { status: "active" | "disabled" };
  }>(
    "/v1/admin/accounts/:id",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema({
          status: { type: "string", enum: ["active", "disabled"] },
        }),
      },
    },
    async (request) => {
      const p = principalOf(request, secret);
      requireRole(p, "admin");
      return {
        data: await repository.accountStatus(
          p,
          request.params.id,
          request.body.status,
        ),
      };
    },
  );
  app.post<{
    Body: {
      name: string;
      email: string;
      password: string;
      uiLocale?: string;
      dateOfBirth: string;
    };
  }>(
    "/v1/auth/register",
    {
      schema: {
        body: objectSchema(
          {
            name: stringSchema(80),
            email: stringSchema(254),
            password: stringSchema(256, 10),
            uiLocale: { type: "string", enum: ["vi", "en", "zh"] },
            dateOfBirth: {
              type: "string",
              pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$",
            },
          },
          ["name", "email", "password", "dateOfBirth"],
        ),
      },
    },
    async (request, reply) =>
      reply.status(201).send({ data: await repository.register(request.body) }),
  );
  app.post<{ Body: { email: string; password: string } }>(
    "/v1/auth/login",
    { schema: { body: credentials } },
    async (request) => {
      const internalKey = request.headers["x-internal-key"];
      const internalTrusted = constantTimeEqual(
        typeof internalKey === "string" ? internalKey : undefined,
        secret,
      );
      const clientIp = request.headers["x-client-ip"];
      const effectiveIp =
        internalTrusted &&
        typeof clientIp === "string" &&
        clientIp.length > 0 &&
        clientIp.length <= 64
          ? clientIp
          : request.ip;
      return {
        data: await repository.login(request.body, effectiveIp),
      };
    },
  );
  app.post<{ Body: { token: string } }>(
    "/v1/auth/session",
    { schema: { body: objectSchema({ token: stringSchema(128) }) } },
    async (request) => {
      const internalKey = request.headers["x-internal-key"];
      if (
        !constantTimeEqual(
          typeof internalKey === "string" ? internalKey : undefined,
          secret,
        )
      )
        throw new AppError(403, "FORBIDDEN", "Internal access required.");
      return { data: await repository.inspect(request.body.token) };
    },
  );
  app.post<{ Body: { token: string } }>(
    "/v1/auth/logout",
    { schema: { body: objectSchema({ token: stringSchema(128) }) } },
    async (request) => {
      const internalKey = request.headers["x-internal-key"];
      const enforceLogoutKey =
        requireInternalLogout ??
        (process.env.NODE_ENV === "production" ||
          process.env.IDENTITY_REQUIRE_INTERNAL_LOGOUT === "1");
      if (
        (enforceLogoutKey || internalKey !== undefined) &&
        !constantTimeEqual(
          typeof internalKey === "string" ? internalKey : undefined,
          secret,
        )
      ) {
        throw new AppError(403, "FORBIDDEN", "Internal access required.");
      }
      await repository.logout(request.body.token);
      return { data: { loggedOut: true } };
    },
  );
  app.get("/v1/me", async (request) => ({
    data: requestUsers.get(request) ?? (await repository.current(principalOf(request, secret))),
  }));
  app.patch<{
    Body: {
      uiLocale?: string;
      timezone?: string;
      ianaTimezone?: string;
      dateOfBirth?: string;
      themeMode?: ThemeMode;
      presentationMode?: PresentationMode;
    };
  }>(
    "/v1/me/preferences",
    {
      schema: {
        body: {
          ...objectSchema(
            {
              uiLocale: { type: "string", enum: ["vi", "en", "zh"] },
              themeMode: { type: "string", enum: ["light", "dark", "system"] },
              presentationMode: {
                type: "string",
                enum: ["basic", "cinematic"],
              },
              timezone: stringSchema(80),
              ianaTimezone: stringSchema(80),
              dateOfBirth: {
                type: "string",
                pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$",
              },
            },
            [],
          ),
          minProperties: 1,
        },
      },
    },
    async (request) => ({
      data: await repository.preferences(
        principalOf(request, secret),
        request.body,
      ),
    }),
  );
  await registerProductFeedback(app, db, secret);
  app.post<{ Body: { actor: string; target: string; action: string } }>(
    "/v1/internal/audit",
    {
      schema: {
        body: objectSchema(
          {
            actor: { type: "string", format: "uuid" },
            target: { type: "string", format: "uuid" },
            action: {
              type: "string",
              pattern: "^exam_devtools_signal:[a-z0-9_:-]{1,80}$",
              maxLength: 100,
            },
          },
          ["actor", "target", "action"],
        ),
      },
    },
    async (request) => {
      const internalKey = request.headers["x-internal-key"];
      if (
        !constantTimeEqual(
          typeof internalKey === "string" ? internalKey : undefined,
          secret,
        )
      ) {
        throw new AppError(403, "FORBIDDEN", "Internal access required.");
      }
      await repository.recordInternalAudit(
        request.body.actor,
        request.body.target,
        request.body.action,
      );
      return { data: { recorded: true } };
    },
  );
  return app;
}
