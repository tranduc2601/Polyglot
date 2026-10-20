import type { FastifyInstance } from "fastify";
import type { createObservationStore } from "./observation-store.js";
import { objectSchema, principalOf } from "./http.js";
import { AppError } from "./security.js";
import {
  OBSERVATION_LIMITS,
  type ObservationBatch,
} from "../contracts/exam-observation.js";

export function registerObservationRoutes(
  app: FastifyInstance,
  secret: string,
  prefix: "/v1/attempts" | "/v1/matches",
  resolveStore: () => Promise<Awaited<
    ReturnType<typeof createObservationStore>
  > | null>,
) {
  const uuid = { type: "string", format: "uuid" };
  const params = objectSchema({ id: uuid });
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
  app.addHook("onSend", async (request, reply, payload) => {
    if (
      request.url.startsWith(prefix + "/") &&
      /\/observation(?:s|\-session)(?:[?]|$)/.test(request.url)
    )
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  app.post<{ Params: { id: string }; Body: { sessionEpoch: string } }>(
    prefix + "/:id/observation-session",
    {
      bodyLimit: 1024,
      schema: { params, body: objectSchema({ sessionEpoch: uuid }) },
    },
    async (request) => ({
      data: await (
        await available()
      ).claim(
        principalOf(request, secret),
        request.params.id,
        request.body.sessionEpoch,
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
      data: await (
        await available()
      ).append(principalOf(request, secret), request.params.id, request.body),
    }),
  );
  app.get<{ Params: { id: string }; Querystring: { ownerId?: string } }>(
    prefix + "/:id/observations",
    {
      schema: { params, querystring: objectSchema({ ownerId: uuid }, []) },
    },
    async (request) => ({
      data: await (
        await available()
      ).summary(
        principalOf(request, secret),
        request.params.id,
        request.query.ownerId,
      ),
    }),
  );
}
