import type { Database } from "../../packages/runtime/database.js";
import {
  createService,
  authorizeRequests,
  identityValidator,
  type PrincipalValidator,
  principalOf,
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
  examObservations = { enabled: process.env.EXAM_OBSERVATIONS_ENABLED === "1" },
  media = { enabled: process.env.COMMUNITY_MEDIA_ENABLED === "1" },
}: {
  db: Database;
  secret: string;
  services?: Record<string, string>;
  authorize?: PrincipalValidator;
  examObservations?: { enabled: boolean };
  media?: CommunityMediaOptions;
}) {
  const ice = media.enabled
    ? (media.ice ?? mediaIceOptionsFromEnv())
    : undefined;
  const r = await createCommunityRepository(db),
    app = createService("community", db, 262144, { internalSecret: secret });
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
  registerCommunityMediaRoutes(app, secret, async () => mediaStore, ice);
  const observationSchema =
    examObservations.enabled ||
    (
      await db.query(
        "SELECT 1 FROM schema_migrations WHERE version='community-004'",
      )
    ).rows.length > 0;
  let observationStore = observationSchema
    ? createCommunityObservations(db)
    : undefined;
  if (observationStore) await observationStore;
  registerObservationRoutes(app, secret, "/v1/matches", async () => {
    if (
      !observationStore &&
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version='community-004'",
        )
      ).rows.length
    )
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
    async (req) => ({
      data: await r.enqueue(principalOf(req, secret), req.body),
    }),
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
  app.get<{ Params: { id: string } }>(
    "/v1/rooms/:id/messages",
    {
      schema: {
        ...params,
        querystring: objectSchema({}, []),
      },
    },
    async (req) => ({
      data: await r.messages(principalOf(req, secret), req.params.id, null),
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
    async (req) => ({
      data: await r.send(principalOf(req, secret), req.params.id, req.body),
    }),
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
  return app;
}
