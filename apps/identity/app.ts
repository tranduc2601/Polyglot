import type { FastifyRequest } from "fastify";
import type { Database } from "../../packages/runtime/database.js";
import {
  createService,
  authorizeRequests,
  objectSchema,
  principalOf,
  requireInternalServiceAccess,
  requireRole,
  stringSchema,
} from "../../packages/runtime/http.js";
import {
  AppError,
  constantTimeEqual,
  extractVerifiedSessionProof,
  hashToken,
  signSessionProof,
} from "../../packages/runtime/security.js";
import {
  createEncryptionKeyRingFromEnv,
  type EncryptionKeyRing,
} from "../../packages/runtime/crypto-at-rest.js";
import { createJwtKeyRingFromEnv, type JwtKeyRing } from "../../packages/runtime/jwt.js";
import {
  loadOAuthProvidersFromEnv,
  type OAuthCodeExchanger,
  type OAuthProviderConfig,
} from "../../packages/runtime/oauth.js";
import { createIdentityRepository } from "./repository.js";
import { createIdentityTokenStore } from "./tokens.js";
import { createIdentityOAuthStore } from "./oauth.js";
import { handleIdempotentRequest, migrateIdempotencyStore } from "../../packages/runtime/idempotency.js";
import {
  createAppCache,
  createCacheStoreFromEnv,
} from "../../packages/runtime/cache.js";
import {
  assertTurnstileChallenge,
  type TurnstileVerifier,
} from "../../packages/runtime/turnstile.js";
import type { User, ThemeMode, PresentationMode } from "../../packages/contracts/index.js";
import { registerProductFeedback } from "./product-feedback.js";

export async function createIdentityApp({
  db,
  secret,
  previousSecrets = [],
  requireInternalLogout,
  registerMaxPerWindow,
  jwtKeyRing,
  encryptionKeyRing,
  oauthProviders,
  oauthExchanger,
  turnstileVerifier,
}: {
  db: Database;
  secret: string;
  previousSecrets?: readonly string[];
  requireInternalLogout?: boolean;
  registerMaxPerWindow?: number;
  jwtKeyRing?: JwtKeyRing;
  encryptionKeyRing?: EncryptionKeyRing;
  oauthProviders?: ReadonlyMap<string, OAuthProviderConfig>;
  oauthExchanger?: OAuthCodeExchanger;
  turnstileVerifier?: TurnstileVerifier;
}) {
  const internalSecrets = [secret, ...previousSecrets].filter(Boolean);
  // shortcut: allow legacy unit-test fixtures passing short dummy `secret` in non-prod to derive a 64-hex dev fallback; production enforces full 32+ char entropy via validateServiceSecrets/createJwtKeyRingFromEnv.
  const devFallbacks =
    process.env.NODE_ENV === "production"
      ? internalSecrets
      : internalSecrets.map((s) => (s.length >= 32 ? s : hashToken(`polyglot-dev:${s}`)));
  const activeJwtRing =
    jwtKeyRing ?? createJwtKeyRingFromEnv(process.env, devFallbacks);
  const activeEncRing =
    encryptionKeyRing ?? createEncryptionKeyRingFromEnv(process.env, devFallbacks[0]);
  const activeOAuthProviders =
    oauthProviders ?? loadOAuthProvidersFromEnv(process.env);
  const repository = await createIdentityRepository(db, {
    registerMaxPerWindow,
    authLimitSecret: secret,
  });
  await migrateIdempotencyStore(db);
  const tokenStore = await createIdentityTokenStore(db);
  const oauthStore = await createIdentityOAuthStore(
    db,
    activeOAuthProviders,
    activeEncRing,
    oauthExchanger,
  );
  const oauthCache = createAppCache({
    name: "identity-oauth",
    maxEntries: 16,
    defaultTtlMs: 60_000,
    store: createCacheStoreFromEnv({
      name: "identity-oauth",
      maxEntries: 16,
      defaultTtlMs: 60_000,
    }),
  });
  const app = createService("identity", db, 262144, {
    internalSecret: secret,
    metricsProviders: { caches: () => [oauthCache.stats()] },
  });
  app.addHook("onClose", async () => {
    await oauthCache.close();
  });
  const authorizedUsers = new WeakMap<FastifyRequest, User>();
  const consumedIdentityProofs = new Map<string, number>();
  const verifiedUsersByProof = new Map<string, { user: User; expMs: number }>();
  const MAX_IDENTITY_PROOFS = 4096;

  function pruneIdentityProofs(nowMs: number) {
    for (const [jti, expMs] of consumedIdentityProofs) {
      if (expMs <= nowMs) consumedIdentityProofs.delete(jti);
    }
    for (const [jti, entry] of verifiedUsersByProof) {
      if (entry.expMs <= nowMs) verifiedUsersByProof.delete(jti);
    }
  }

  function evictProofUsersForAccount(userId: string) {
    for (const [jti, entry] of verifiedUsersByProof) {
      if (entry.user.id === userId) verifiedUsersByProof.delete(jti);
    }
  }

  const SENSITIVE_IDENTITY_ROUTE_RE =
    /^\/v1\/(?:me\/(?:sessions|preferences|password|mfa)|auth\/token\/issue|admin\/accounts)(?:\/|$)/;

  function trustedClientIp(request: FastifyRequest): string {
    const internalKey = request.headers["x-internal-key"];
    const internalTrusted = constantTimeEqual(
      typeof internalKey === "string" ? internalKey : undefined,
      secret,
    );
    const clientIp = request.headers["x-client-ip"];
    return internalTrusted &&
      typeof clientIp === "string" &&
      clientIp.length > 0 &&
      clientIp.length <= 64
      ? clientIp
      : request.ip;
  }

  authorizeRequests(app, internalSecrets as unknown as string, async (p, _requestId, authorizationHeader, request) => {
    const routePath = request?.routeOptions?.url ?? (request?.url ?? "").split("?")[0] ?? "";
    const requireLiveVerification = SENSITIVE_IDENTITY_ROUTE_RE.test(routePath);
    if (!requireLiveVerification && typeof authorizationHeader === "string" && authorizationHeader.startsWith("Bearer ")) {
      const nowMs = Date.now();
      const verified = extractVerifiedSessionProof(
        authorizationHeader.slice(7),
        internalSecrets,
        Math.floor(nowMs / 1000),
        nowMs,
      );
      if (
        verified &&
        verified.principal.userId === p.userId &&
        verified.principal.sessionId === p.sessionId &&
        verified.principal.role === p.role &&
        verified.principal.ianaTimezone === p.ianaTimezone &&
        verified.principal.timezoneRevision === p.timezoneRevision &&
        verified.principal.communityEligible === p.communityEligible
      ) {
        if (consumedIdentityProofs.size >= 512) pruneIdentityProofs(nowMs);
        if (
          !consumedIdentityProofs.has(verified.proof.jti) &&
          consumedIdentityProofs.size < MAX_IDENTITY_PROOFS
        ) {
          consumedIdentityProofs.set(verified.proof.jti, verified.proof.expMs);
          const handoff = verifiedUsersByProof.get(verified.proof.jti);
          verifiedUsersByProof.delete(verified.proof.jti);
          if (handoff && handoff.expMs > nowMs && request) {
            authorizedUsers.set(request, handoff.user);
          }
          return {
            ...p,
            role: verified.principal.role,
            ianaTimezone: verified.principal.ianaTimezone,
            timezoneRevision: verified.principal.timezoneRevision ?? 0,
            ...(typeof verified.principal.communityEligible === "boolean"
              ? { communityEligible: verified.principal.communityEligible }
              : {}),
          };
        }
      }
    }
    const { user, principal } = await repository.verifySessionPrincipal(p);
    if (request) authorizedUsers.set(request, user);
    return principal;
  });
  app.get("/v1/auth/assertion", async (request) => ({
    data: principalOf(request, internalSecrets),
  }));
  const credentials = objectSchema(
    {
      email: stringSchema(254),
      password: stringSchema(256, 10),
      totpCode: stringSchema(16),
    },
    ["email", "password"],
  );
  app.get("/v1/admin/accounts", async (request) => {
    requireRole(principalOf(request, internalSecrets), "admin");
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
      const p = principalOf(request, internalSecrets);
      requireRole(p, "admin");
      const updated = await repository.accountStatus(
        p,
        request.params.id,
        request.body.status,
      );
      evictProofUsersForAccount(request.params.id);
      return {
        data: updated,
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
      turnstileToken?: string;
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
            turnstileToken: stringSchema(2048),
          },
          ["name", "email", "password", "dateOfBirth"],
        ),
      },
    },
    async (request, reply) => {
      const effectiveIp = trustedClientIp(request);
      await assertTurnstileChallenge({
        token: request.body.turnstileToken,
        remoteIp: effectiveIp,
        verifier: turnstileVerifier,
      });
      const registrationInput = {
        name: request.body.name,
        email: request.body.email,
        password: request.body.password,
        ...(request.body.uiLocale !== undefined
          ? { uiLocale: request.body.uiLocale }
          : {}),
        dateOfBirth: request.body.dateOfBirth,
      };
      const data = await handleIdempotentRequest(
        db,
        request,
        reply,
        {
          userId: `register:${request.body.email.trim().toLowerCase()}`,
          scope: "POST:/v1/auth/register",
          payload: registrationInput,
          statusCode: 201,
        },
        () => repository.register(registrationInput, effectiveIp),
      );
      if (!reply.statusCode || reply.statusCode === 200) void reply.status(201);
      return reply.send({ data });
    },
  );
  app.post<{ Body: { email: string; password: string; totpCode?: string } }>(
    "/v1/auth/login",
    { schema: { body: credentials } },
    async (request) => {
      const effectiveIp = trustedClientIp(request);
      return {
        data: await repository.login(request.body, effectiveIp, activeEncRing),
      };
    },
  );
  app.post<{ Body: { token: string } }>(
    "/v1/auth/session",
    { schema: { body: objectSchema({ token: stringSchema(128) }) } },
    async (request) => {
      requireInternalServiceAccess(request.headers, internalSecrets, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      const inspected = await repository.inspect(request.body.token);
      const nowMs = Date.now();
      const sessionProof = signSessionProof(inspected.principal, secret, nowMs);
      if (verifiedUsersByProof.size >= MAX_IDENTITY_PROOFS) {
        pruneIdentityProofs(nowMs);
        if (verifiedUsersByProof.size >= MAX_IDENTITY_PROOFS) {
          const oldest = verifiedUsersByProof.keys().next().value;
          if (oldest !== undefined) verifiedUsersByProof.delete(oldest);
        }
      }
      verifiedUsersByProof.set(sessionProof.jti, {
        user: inspected.user,
        expMs: sessionProof.expMs,
      });
      return { data: { ...inspected, sessionProof } };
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
      if (enforceLogoutKey || internalKey !== undefined) {
        requireInternalServiceAccess(request.headers, internalSecrets, {
          allowedCallers: ["gateway"],
          requireCallerHeader: true,
        });
      }
      await repository.logout(request.body.token);
      verifiedUsersByProof.clear();
      return { data: { loggedOut: true } };
    },
  );
  app.post<{ Body: { ttlSeconds?: number } }>(
    "/v1/auth/token/issue",
    {
      schema: {
        body: {
          ...objectSchema({ ttlSeconds: { type: "integer", minimum: 60, maximum: 3600 } }, []),
        },
      },
    },
    async (request) => ({
      data: await tokenStore.issueTokenPair(principalOf(request, internalSecrets), activeJwtRing, {
        ttlSeconds: request.body?.ttlSeconds,
      }),
    }),
  );
  app.post<{ Body: { refreshToken: string; ttlSeconds?: number } }>(
    "/v1/auth/token/refresh",
    {
      schema: {
        body: objectSchema(
          {
            refreshToken: stringSchema(256, 16),
            ttlSeconds: { type: "integer", minimum: 60, maximum: 3600 },
          },
          ["refreshToken"],
        ),
      },
    },
    async (request) => ({
      data: await tokenStore.rotateRefreshToken(request.body.refreshToken, activeJwtRing, {
        ttlSeconds: request.body.ttlSeconds,
      }),
    }),
  );
  app.get("/v1/auth/oauth/providers", async () => ({
    data: await oauthCache.getOrSet("providers", async () => ({ providers: oauthStore.listProviders() })),
  }));
  app.post<{ Params: { provider: string } }>(
    "/v1/auth/oauth/:provider/start",
    { schema: { params: objectSchema({ provider: stringSchema(32, 2) }) } },
    async (request) => ({
      data: await oauthStore.startAuthorization(request.params.provider),
    }),
  );
  app.post<{
    Params: { provider: string };
    Body: { state: string; code: string };
  }>(
    "/v1/auth/oauth/:provider/callback",
    {
      schema: {
        params: objectSchema({ provider: stringSchema(32, 2) }),
        body: objectSchema({
          state: stringSchema(256, 8),
          code: stringSchema(512, 4),
        }),
      },
    },
    async (request) => ({
      data: await oauthStore.completeCallback({
        providerId: request.params.provider,
        state: request.body.state,
        code: request.body.code,
      }),
    }),
  );
  app.get("/v1/me", async (request) => ({
    data:
      authorizedUsers.get(request) ??
      (await repository.current(principalOf(request, internalSecrets))),
  }));
  app.get("/v1/me/sessions", async (request) => ({
    data: await repository.sessions(principalOf(request, internalSecrets)),
  }));
  app.delete<{ Params: { id: string } }>(
    "/v1/me/sessions/:id",
    { schema: { params: objectSchema({ id: { type: "string", format: "uuid" } }) } },
    async (request) => {
      const p = principalOf(request, internalSecrets);
      const revoked = await repository.revokeSession(p, request.params.id);
      evictProofUsersForAccount(p.userId);
      return { data: revoked };
    },
  );
  app.post<{ Body: { currentPassword: string; newPassword: string } }>(
    "/v1/me/password",
    {
      schema: {
        body: objectSchema({
          currentPassword: stringSchema(256, 1),
          newPassword: stringSchema(256, 10),
        }),
      },
    },
    async (request) => {
      const p = principalOf(request, internalSecrets);
      const result = await repository.changePassword(p, request.body);
      evictProofUsersForAccount(p.userId);
      return { data: result };
    },
  );
  app.post(
    "/v1/me/mfa/totp/setup",
    {
      schema: {
        body: {
          type: ["object", "null"],
          additionalProperties: false,
          properties: {},
          required: [],
        },
      },
    },
    async (request) => {
      const p = principalOf(request, internalSecrets);
      requireRole(p, "admin");
      const result = await repository.setupTotp(p, activeEncRing);
      evictProofUsersForAccount(p.userId);
      return { data: result };
    },
  );
  app.post<{ Body: { totpCode: string } }>(
    "/v1/me/mfa/totp/enable",
    {
      schema: {
        body: objectSchema({
          totpCode: stringSchema(16),
        }),
      },
    },
    async (request) => {
      const p = principalOf(request, internalSecrets);
      requireRole(p, "admin");
      const result = await repository.enableTotp(
        p,
        request.body.totpCode,
        activeEncRing,
      );
      evictProofUsersForAccount(p.userId);
      return { data: result };
    },
  );
  app.post<{ Body: { currentPassword: string; totpCode: string } }>(
    "/v1/me/mfa/totp/disable",
    {
      schema: {
        body: objectSchema({
          currentPassword: stringSchema(256, 1),
          totpCode: stringSchema(16),
        }),
      },
    },
    async (request) => {
      const p = principalOf(request, internalSecrets);
      requireRole(p, "admin");
      const result = await repository.disableTotp(p, request.body, activeEncRing);
      evictProofUsersForAccount(p.userId);
      return { data: result };
    },
  );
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
    async (request) => {
      const p = principalOf(request, internalSecrets);
      const updated = await repository.preferences(p, request.body);
      evictProofUsersForAccount(p.userId);
      return { data: updated };
    },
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
      requireInternalServiceAccess(request.headers, internalSecrets, {
        allowedCallers: ["learning", "gateway"],
        requireCallerHeader: true,
      });
      await repository.recordInternalAudit(
        request.body.actor,
        request.body.target,
        request.body.action,
      );
      return { data: { recorded: true } };
    },
  );
  app.post<{ Params: { userId: string }; Body: { currentPassword: string } }>(
    "/v1/internal/users/:userId/erasure/start",
    {
      schema: {
        params: objectSchema({ userId: { type: "string", format: "uuid" } }),
        body: objectSchema({ currentPassword: stringSchema(256, 1) }),
      },
    },
    async (request) => {
      requireInternalServiceAccess(request.headers, internalSecrets, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      const result = await repository.beginErasure(
        request.params.userId,
        request.body.currentPassword,
      );
      evictProofUsersForAccount(request.params.userId);
      return { data: result };
    },
  );
  app.delete<{ Params: { userId: string } }>(
    "/v1/internal/users/:userId",
    {
      schema: {
        params: objectSchema({ userId: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => {
      requireInternalServiceAccess(request.headers, internalSecrets, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      const result = await repository.finalizeErasure(request.params.userId);
      evictProofUsersForAccount(request.params.userId);
      return { data: result };
    },
  );
  app.get<{ Params: { userId: string } }>(
    "/v1/internal/users/:userId/export",
    {
      schema: {
        params: objectSchema({ userId: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => {
      requireInternalServiceAccess(request.headers, internalSecrets, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      return { data: await repository.exportUserData(request.params.userId) };
    },
  );
  return app;
}
