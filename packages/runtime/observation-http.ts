import type { FastifyInstance, FastifyRequest } from "fastify";
import type { createObservationStore } from "./observation-store.js";
import type { createObservationReviewStore } from "./observation-review.js";
import { objectSchema, principalOf } from "./http.js";
import { AppError, type Principal } from "./security.js";
import {
  OBSERVATION_LIMITS,
  type ObservationBatch,
} from "../contracts/exam-observation.js";

export function registerObservationRoutes(
  app: FastifyInstance,
  secret: string,
  prefix: "/v1/attempts" | "/v1/matches",
  resolveStore: () => Promise<
    | (Awaited<ReturnType<typeof createObservationStore>> & {
        reviews: Awaited<ReturnType<typeof createObservationReviewStore>>;
      })
    | null
  >,
) {
  const uuid = { type: "string", format: "uuid" };
  const params = objectSchema({ id: uuid });
  const queuePath =
    prefix === "/v1/attempts"
      ? "/v1/admin/exam-observation-reviews"
      : "/v1/admin/ranked-observation-reviews";
  const available = async () => {
    const store = await resolveStore();
    if (!store)
      throw new AppError(
        503,
        "OBSERVATIONS_UNAVAILABLE",
        "Examination observations are not available.",
      );
    return store;
  };
  const active = new Map<string, number>();
  const throttled = new WeakSet<FastifyRequest>();
  let total = 0;
  async function run<T>(
    request: FastifyRequest,
    work: (
      store: NonNullable<Awaited<ReturnType<typeof resolveStore>>>,
      principal: Principal,
    ) => Promise<T>,
  ): Promise<T> {
    const principal = principalOf(request, secret);
    const count = active.get(principal.userId) ?? 0;
    if (total >= 4 || count >= 2) {
      throttled.add(request);
      throw new AppError(
        429,
        "OBSERVATIONS_BUSY",
        "Session statistics are busy. Try again shortly.",
      );
    }
    total++;
    active.set(principal.userId, count + 1);
    try {
      return await work(await available(), principal);
    } finally {
      total--;
      const remaining = active.get(principal.userId)! - 1;
      if (remaining) active.set(principal.userId, remaining);
      else active.delete(principal.userId);
    }
  }
  app.addHook("onSend", async (request, reply, payload) => {
    if (
      (request.url.startsWith(prefix + "/") &&
        /\/observation(?:s|-session|-review(?:\/actions)?)(?:[?]|$)/.test(
          request.url,
        )) ||
      request.url.startsWith(queuePath)
    )
      reply.header("cache-control", "private, no-store");
    if (throttled.has(request)) reply.header("retry-after", "1");
    return payload;
  });
  app.post<{ Params: { id: string }; Body: { sessionEpoch: string } }>(
    prefix + "/:id/observation-session",
    {
      bodyLimit: 1024,
      schema: { params, body: objectSchema({ sessionEpoch: uuid }) },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.claim(principal, request.params.id, request.body.sessionEpoch),
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: ObservationBatch }>(
    prefix + "/:id/observations",
    {
      bodyLimit: OBSERVATION_LIMITS.maxBatchBytes,
      schema: {
        params,
        body: objectSchema({
          sessionEpoch: uuid,
          reportedDroppedThrough: {
            type: "integer",
            minimum: 0,
            maximum: OBSERVATION_LIMITS.maxReportedDropped,
          },
          events: {
            type: "array",
            maxItems: OBSERVATION_LIMITS.maxBatchEvents,
            items: objectSchema(
              {
                eventId: uuid,
                sequence: { type: "integer", minimum: 1, maximum: 1000000 },
                kind: {
                  type: "string",
                  enum: [
                    "visible",
                    "hidden",
                    "question-enter",
                    "question-leave",
                    "fullscreen-enter",
                    "fullscreen-exit",
                    "heartbeat",
                    "gap",
                    "session-end",
                  ],
                },
                elapsedMs: { type: "integer", minimum: 0, maximum: 86400000 },
                questionId: { type: "string", minLength: 1, maxLength: 100 },
              },
              ["eventId", "sequence", "kind", "elapsedMs"],
            ),
          },
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.append(principal, request.params.id, request.body),
      ),
    }),
  );
  app.get<{ Params: { id: string }; Querystring: { ownerId?: string } }>(
    prefix + "/:id/observations",
    {
      schema: { params, querystring: objectSchema({ ownerId: uuid }, []) },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.summary(principal, request.params.id, request.query.ownerId),
      ),
    }),
  );
  app.get<{ Params: { id: string }; Querystring: { ownerId?: string } }>(
    prefix + "/:id/observation-review",
    {
      schema: { params, querystring: objectSchema({ ownerId: uuid }, []) },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.reviews.get(principal, request.params.id, request.query.ownerId),
      ),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: { requestId: string; ownerId: string; note: string };
  }>(
    prefix + "/:id/observation-review",
    {
      bodyLimit: 8192,
      schema: {
        params,
        body: objectSchema({
          requestId: uuid,
          ownerId: uuid,
          note: { type: "string", minLength: 1, maxLength: 2000 },
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.reviews.open(principal, request.params.id, request.body),
      ),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: {
      requestId: string;
      ownerId?: string;
      expectedRevision: number;
      action: "explain" | "dismiss" | "clarify";
      note: string;
    };
  }>(
    prefix + "/:id/observation-review/actions",
    {
      bodyLimit: 8192,
      schema: {
        params,
        body: objectSchema(
          {
            requestId: uuid,
            ownerId: uuid,
            expectedRevision: { type: "integer", minimum: 1, maximum: 16 },
            action: { type: "string", enum: ["explain", "dismiss", "clarify"] },
            note: { type: "string", minLength: 1, maxLength: 2000 },
          },
          ["requestId", "expectedRevision", "action", "note"],
        ),
      },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.reviews.act(
          principal,
          request.params.id,
          request.body,
          request.body.ownerId,
        ),
      ),
    }),
  );
  app.get(
    queuePath,
    { schema: { querystring: objectSchema({}, []) } },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.reviews.queue(principal),
      ),
    }),
  );
  app.post<{
    Body: { limit: number; after?: { resourceId: string; ownerId: string } };
  }>(
    queuePath + "/retention",
    {
      bodyLimit: 1024,
      schema: {
        body: objectSchema(
          {
            limit: { type: "integer", minimum: 1, maximum: 20 },
            after: objectSchema({ resourceId: uuid, ownerId: uuid }),
          },
          ["limit"],
        ),
      },
    },
    async (request) => ({
      data: await run(request, (store, principal) =>
        store.retire(principal, request.body),
      ),
    }),
  );
}
