import { hasMigration, type Database } from "../../packages/runtime/database.js";
import {
  createService,
  authorizeRequests,
  identityValidator,
  type PrincipalValidator,
  principalOf,
  requireInternalServiceAccess,
  requireRole,
  objectSchema,
  stringSchema,
} from "../../packages/runtime/http.js";
import { createCommunityRepository } from "./repository.js";
import { mediaIceOptionsFromEnv } from "./media-ice.js";
import type { RankingPreferenceInput } from "../../packages/contracts/ranking.js";
import { createCommunityObservations } from "./exam-observations.js";
import { registerObservationRoutes } from "../../packages/runtime/observation-http.js";
import {
  createRealtimeHub,
  RedisRealtimeAdapter,
  type RealtimeFanoutAdapter,
} from "../../packages/runtime/realtime-webhooks.js";
import type { RedisClient } from "../../packages/runtime/redis.js";
import {
  createFeatureFlags,
  migrateFeatureFlags,
} from "../../packages/runtime/feature-flags.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  createCommunityMediaStore,
  identityMediaTimezone,
  registerCommunityMediaRoutes,
  type CommunityMediaOptions,
} from "./media.js";
export async function createCommunityApp({
  db,
  secret,
  services,
  authorize,
  redis,
  realtimeAdapter,
  examObservations = { enabled: process.env.EXAM_OBSERVATIONS_ENABLED === "1" },
  media = { enabled: process.env.COMMUNITY_MEDIA_ENABLED === "1" },
}: {
  db: Database;
  secret: string;
  services?: Record<string, string>;
  authorize?: PrincipalValidator;
  redis?: RedisClient | null;
  realtimeAdapter?: RealtimeFanoutAdapter;
  examObservations?: { enabled: boolean };
  media?: CommunityMediaOptions;
}) {
  const ice = media.enabled
    ? (media.ice ?? mediaIceOptionsFromEnv())
    : undefined;
  const adapter =
    realtimeAdapter ?? (redis ? new RedisRealtimeAdapter(redis) : undefined);
  const r = await createCommunityRepository(db),
    app = createService("community", db, 262144, { internalSecret: secret }),
    featureFlags = createFeatureFlags({ db }),
    realtimeHub = createRealtimeHub(adapter ? { adapter } : {});
  await migrateFeatureFlags(db);
  app.addHook("onClose", async () => {
    await realtimeHub.close();
  });
  const uuid = { type: "string", format: "uuid" };
  const mediaStore = media.enabled
    ? await createCommunityMediaStore(db, {
        timezoneFor:
          media.timezoneFor ??
          identityMediaTimezone(secret, services?.identity),
      })
    : null;
  app.addHook("onSend", async (req, reply, payload) => {
    if (req.url.startsWith("/v1/rankings"))
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  authorizeRequests(
    app,
    secret,
    authorize ?? identityValidator(secret, services?.identity),
  );
  const COMMUNITY_PEER_ROUTE_RE =
    /^\/v1\/(?:matchmaking|matches|rooms|media)(?:\/|$)/;
  app.addHook("preHandler", async (req) => {
    const routePath =
      req.routeOptions?.url ?? (req.url ?? "").split("?")[0] ?? "";
    if (!COMMUNITY_PEER_ROUTE_RE.test(routePath)) return;
    const principal = principalOf(req, secret);
    if (principal.role !== "admin" && principal.communityEligible === false) {
      throw new AppError(
        403,
        "COMMUNITY_AGE_RESTRICTED",
        "1:1 community features require age 16 or older.",
      );
    }
  });
  registerCommunityMediaRoutes(app, secret, async () => mediaStore, ice);
  const observationSchema =
    examObservations.enabled || (await hasMigration(db, "community-004"));
  let observationStore = observationSchema
    ? createCommunityObservations(db)
    : undefined;
  if (observationStore) await observationStore;
  registerObservationRoutes(app, secret, "/v1/matches", async () => {
    if (!observationStore && (await hasMigration(db, "community-004")))
      observationStore ??= createCommunityObservations(db);
    return observationStore ?? null;
  });
  app.get("/v1/rankings/preferences", async (req) => ({
    data: await r.readRankingPreference(principalOf(req, secret)),
  }));
  const params = { params: objectSchema({ id: uuid }) };
  app.get("/v1/matchmaking", async (req) => ({
    data: await r.current(principalOf(req, secret)),
  }));
  app.post<{ Body: { mode: "practice" | "ranked"; language: string | null } }>(
    "/v1/matchmaking",
    {
      schema: {
        body: objectSchema({
          mode: { type: "string", enum: ["practice", "ranked"] },
          language: { anyOf: [stringSchema(20), { type: "null" }] },
        }),
      },
    },
    async (req) => {
      const principal = principalOf(req, secret);
      if (!(await featureFlags.isEnabled("community_matchmaking", principal.userId))) {
        throw new AppError(
          503,
          "FEATURE_DISABLED",
          "Ghép cặp trực tiếp đang tạm tắt để bảo trì.",
        );
      }
      return { data: await r.enqueue(principal, req.body) };
    },
  );
  app.post("/v1/matchmaking/cancel", async (req) => ({
    data: await r.cancel(principalOf(req, secret)),
  }));
  app.get("/v1/matchmaking/policy", async (req) => ({
    data: await r.policy(principalOf(req, secret)),
  }));
  app.get<{ Params: { id: string } }>(
    "/v1/matches/:id",
    { schema: params },
    async (req) => ({
      data: await r.match(principalOf(req, secret), req.params.id),
    }),
  );
  app.post<{ Params: { id: string } }>(
    "/v1/matches/:id/ready",
    { schema: params },
    async (req) => ({
      data: await r.ready(principalOf(req, secret), req.params.id),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: { answers: Record<string, string> };
  }>(
    "/v1/matches/:id/submit",
    {
      schema: {
        ...params,
        body: objectSchema({
          answers: {
            type: "object",
            maxProperties: 30,
            additionalProperties: stringSchema(2000, 0),
          },
        }),
      },
    },
    async (req) => ({
      data: await r.submit(
        principalOf(req, secret),
        req.params.id,
        req.body.answers,
      ),
    }),
  );
  app.get<{ Params: { id: string }; Querystring: { after?: string } }>(
    "/v1/rooms/:id/messages",
    {
      schema: {
        ...params,
        querystring: objectSchema({ after: stringSchema(64) }, []),
      },
    },
    async (req) => ({
      data: await r.messages(principalOf(req, secret), req.params.id, req.query.after ?? null),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: { clientId: string; text: string };
  }>(
    "/v1/rooms/:id/messages",
    {
      schema: {
        ...params,
        body: objectSchema({
          clientId: stringSchema(100),
          text: stringSchema(2000),
        }),
      },
    },
    async (req) => {
      const sent = await r.send(principalOf(req, secret), req.params.id, req.body);
      await realtimeHub.broadcast(`room:${req.params.id}`, "room_message", sent);
      return { data: sent };
    },
  );
  app.get<{
    Params: { id: string };
    Querystring: { after?: string; mode?: "sse" | "poll"; timeoutMs?: number };
  }>(
    "/v1/rooms/:id/events",
    {
      schema: {
        ...params,
        querystring: objectSchema(
          {
            after: { type: "string", pattern: "^[0-9]{1,12}$" },
            mode: { type: "string", enum: ["sse", "poll"] },
            timeoutMs: { type: "integer", minimum: 20, maximum: 15000 },
          },
          [],
        ),
      },
    },
    async (req, reply) => {
      const principal = principalOf(req, secret);
      await r.match(principal, req.params.id);
      const afterSeq = req.query.after ? Number(req.query.after) : 0;
      const accept = String(req.headers.accept ?? "");
      if (req.query.mode === "sse" || accept.includes("text/event-stream")) {
        await realtimeHub.attachSseStream(req, reply, {
          channel: `room:${req.params.id}`,
          userId: principal.userId,
          afterSeq,
        });
        return;
      }
      const ac = new AbortController();
      req.raw.once("close", () => ac.abort());
      const events = await realtimeHub.waitForChannelEvents(
        `room:${req.params.id}`,
        {
          afterSeq,
          timeoutMs: req.query.timeoutMs ?? 1000,
          signal: ac.signal,
        },
      );
      return { data: { events } };
    },
  );
  app.post<{ Params: { id: string } }>(
    "/v1/rooms/:id/skip",
    { schema: params },
    async (req) => ({
      data: await r.skip(principalOf(req, secret), req.params.id),
    }),
  );
  app.post<{ Params: { id: string } }>(
    "/v1/rooms/:id/leave",
    { schema: params },
    async (req) => ({
      data: await r.leave(principalOf(req, secret), req.params.id),
    }),
  );
  app.get("/v1/blocks", async (req) => ({
    data: await r.blocks(principalOf(req, secret)),
  }));
  app.post<{ Body: { targetId: string } }>(
    "/v1/blocks",
    { schema: { body: objectSchema({ targetId: uuid }) } },
    async (req) => ({
      data: await r.block(principalOf(req, secret), req.body.targetId),
    }),
  );
  app.delete<{ Params: { id: string } }>(
    "/v1/blocks/:id",
    { schema: params },
    async (req) => ({
      data: await r.unblock(principalOf(req, secret), req.params.id),
    }),
  );
  app.post<{ Body: { targetId: string; matchId: string; reason: string } }>(
    "/v1/reports",
    {
      schema: {
        body: objectSchema({
          targetId: uuid,
          matchId: uuid,
          reason: stringSchema(2000, 5),
        }),
      },
    },
    async (req, reply) =>
      reply
        .status(201)
        .send({ data: await r.report(principalOf(req, secret), req.body) }),
  );
  app.get("/v1/admin/reports", async (req) => {
    requireRole(principalOf(req, secret), "admin");
    return { data: await r.reports() };
  });
  app.patch<{
    Params: { id: string };
    Body: { state: "resolved" | "dismissed" };
  }>(
    "/v1/admin/reports/:id",
    {
      schema: {
        ...params,
        body: objectSchema({
          state: { type: "string", enum: ["resolved", "dismissed"] },
        }),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      requireRole(p, "admin");
      return { data: await r.resolveReport(p, req.params.id, req.body.state) };
    },
  );
  app.post<{ Body: { userId: string; reason: string; hours: number } }>(
    "/v1/admin/restrictions",
    {
      schema: {
        body: objectSchema({
          userId: uuid,
          reason: stringSchema(2000, 5),
          hours: { type: "integer", minimum: 1, maximum: 168 },
        }),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      requireRole(p, "admin");
      return { data: await r.restrict(p, req.body) };
    },
  );
  app.get<{ Querystring: { language: string } }>(
    "/v1/rankings",
    {
      schema: {
        querystring: objectSchema({
          language: { type: "string", enum: ["en", "zh"] },
        }),
      },
    },
    async (req) => {
      principalOf(req, secret);
      return { data: await r.ranking(req.query.language) };
    },
  );
  app.get<{ Querystring: { language: "en" | "zh" } }>(
    "/v1/rankings/insights",
    {
      schema: {
        querystring: objectSchema({
          language: { type: "string", enum: ["en", "zh"] },
        }),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      return { data: await r.rankingInsights(p, req.query.language) };
    },
  );
  app.put<{ Body: RankingPreferenceInput }>(
    "/v1/rankings/preferences",
    {
      schema: {
        body: objectSchema(
          {
            optIn: { type: "boolean" },
            displayName: stringSchema(60, 1),
            displayMode: { type: "string", enum: ["named", "anonymous"] },
            expectedRevision: { type: "integer", minimum: 0 },
          },
          ["optIn"],
        ),
      },
    },
    async (req) => ({
      data: await r.rankingPreference(principalOf(req, secret), req.body),
    }),
  );
  app.delete<{ Params: { userId: string }; Querystring: { tombstoneUserId?: string } }>(
    "/v1/internal/users/:userId",
    {
      schema: {
        params: objectSchema({ userId: uuid }),
        querystring: objectSchema({ tombstoneUserId: uuid }, []),
      },
    },
    async (req) => {
      requireInternalServiceAccess(req.headers, secret, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      return {
        data: await r.eraseUserData(req.params.userId, req.query.tombstoneUserId),
      };
    },
  );
  app.get<{ Params: { userId: string } }>(
    "/v1/internal/users/:userId/export",
    {
      schema: {
        params: objectSchema({ userId: uuid }),
      },
    },
    async (req) => {
      requireInternalServiceAccess(req.headers, secret, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      return { data: await r.exportUserData(req.params.userId) };
    },
  );
  return app;
}
