import { createHash } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import {
  budgetLimitsFromEnv,
  createOperationBudget,
} from "../../packages/runtime/operation-budget.js";
import { ianaTimezone } from "../../packages/runtime/iana-timezone.js";
import { advisoryLock, type Database, type SqlClient } from "../../packages/runtime/database.js";
import {
  failAppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import {
  UUID_RE,
  UUID_SCHEMA,
  objectSchema,
  principalOf,
} from "../../packages/runtime/http.js";
import {
  DEFAULT_MEDIA_PREFERENCES,
  MEDIA_LIMITS,
  validMediaPreferences,
  validMediaSignal,
  type MediaSignal,
  type MediaPreferences,
} from "../../packages/contracts/media-consent.js";
import { createCommunityRoomMediaStore } from "./room-media.js";
import { createMediaIceIssuer, type MediaIceOptions } from "./media-ice.js";
import { freezeRoomSafety, migrateRoomSafety } from "./safety.js";

export interface CommunityMediaOptions {
  enabled: boolean;
  timezoneFor?: (principal: Principal) => Promise<string>;
  ice?: MediaIceOptions;
}
const uuid = UUID_RE;
function rejectMedia(code: string, status = 409): never {
  return failAppError(status, code, "Media preferences unavailable.");
}
type PreferenceRow = { preferences: MediaPreferences; revision: number };
type Day = {
  day: string;
  timezone: string;
  serverTime: string;
  expiresAt: string;
};
type Ack = { day: string; timezone: string; expires_at: Date | string };

export async function createCommunityMediaStore(
  db: Database,
  options: { timezoneFor: (principal: Principal) => Promise<string> },
) {
  await db.migrate(
    "community-media-001",
    `
    CREATE TABLE community_media_preferences(user_id UUID PRIMARY KEY,preferences JSONB NOT NULL CHECK(jsonb_typeof(preferences)='object'),revision INTEGER NOT NULL CHECK(revision>0),updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp());
    CREATE TABLE community_media_warning_ack(user_id UUID NOT NULL,device_id UUID NOT NULL,day TEXT NOT NULL,timezone TEXT NOT NULL,expires_at TIMESTAMPTZ NOT NULL,PRIMARY KEY(user_id,device_id));
    CREATE TABLE community_media_commands(user_id UUID NOT NULL,request_id UUID NOT NULL,payload_hash TEXT NOT NULL CHECK(length(payload_hash)=64),response JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(user_id,request_id));
    CREATE INDEX community_media_commands_window ON community_media_commands(user_id,created_at);
  `,
  );
  const room = await createCommunityRoomMediaStore(db);
  await migrateRoomSafety(db);
  const accountLock = async (tx: SqlClient, p: Principal) => {
    await advisoryLock(tx, db.mode, "community-media-account:" + p.userId);
  };
  async function dayAt(tx: SqlClient, timezone: string): Promise<Day> {
    const row = (
      await tx.query<{
        day: string;
        server_time: Date | string;
        expires_at: Date | string;
      }>(
        `WITH stamp AS (SELECT clock_timestamp() AS at) SELECT to_char(stamp.at AT TIME ZONE $1,'YYYY-MM-DD') AS day,
       stamp.at AS server_time,((date_trunc('day',stamp.at AT TIME ZONE $1)+interval '1 day') AT TIME ZONE $1) AS expires_at FROM stamp`,
        [timezone],
      )
    ).rows[0]!;
    return {
      day: row.day,
      timezone,
      serverTime: new Date(row.server_time).toISOString(),
      expiresAt: new Date(row.expires_at).toISOString(),
    };
  }
  async function zone(p: Principal) {
    const timezone = await options.timezoneFor(p);
    try {
      if (typeof timezone !== "string" || timezone.length > 80)
        return rejectMedia("MEDIA_TIMEZONE_UNAVAILABLE", 503);
      new Intl.DateTimeFormat("en", { timeZone: timezone });
    } catch {
      return rejectMedia("MEDIA_TIMEZONE_UNAVAILABLE", 503);
    }
    return timezone;
  }
  async function preference(
    tx: SqlClient,
    p: Principal,
  ): Promise<PreferenceRow> {
    return (
      (
        await tx.query<PreferenceRow>(
          "SELECT preferences,revision FROM community_media_preferences WHERE user_id=$1",
          [p.userId],
        )
      ).rows[0] ?? {
        preferences: { ...DEFAULT_MEDIA_PREFERENCES },
        revision: 0,
      }
    );
  }
  async function warning(
    tx: SqlClient,
    p: Principal,
    deviceId: string,
    day: Day,
  ) {
    const ack = (
      await tx.query<Ack>(
        "SELECT day,timezone,expires_at FROM community_media_warning_ack WHERE user_id=$1 AND device_id=$2",
        [p.userId, deviceId],
      )
    ).rows[0];
    return {
      ...day,
      suppressed:
        !!ack &&
        ack.day === day.day &&
        ack.timezone === day.timezone &&
        new Date(ack.expires_at).toISOString() === day.expiresAt &&
        +new Date(ack.expires_at) > Date.parse(day.serverTime),
    };
  }
  return {
    room,
    async preferences(p: Principal, deviceId: string) {
      if (!uuid.test(deviceId)) return rejectMedia("INVALID_INPUT", 400);
      const timezone = await zone(p);
      return db.transaction(async (tx) => {
        const day = await dayAt(tx, timezone);
        return {
          ...(await preference(tx, p)),
          warning: await warning(tx, p, deviceId, day),
        };
      });
    },
    async savePreferences(
      p: Principal,
      input: {
        requestId: string;
        expectedRevision: number;
        preferences: MediaPreferences;
      },
    ) {
      if (
        !uuid.test(input.requestId) ||
        !Number.isInteger(input.expectedRevision) ||
        input.expectedRevision < 0 ||
        input.expectedRevision >= 2147483647 ||
        !validMediaPreferences(input.preferences)
      )
        return rejectMedia("INVALID_INPUT", 400);
      const choices = input.preferences;
      const digest = createHash("sha256")
        .update(
          JSON.stringify([
            input.expectedRevision,
            choices.sendCamera,
            choices.receiveCamera,
            choices.microphone,
            choices.recordingRequested,
          ]),
        )
        .digest("hex");
      return db.transaction(async (tx) => {
        await accountLock(tx, p);
        await tx.query(
          "DELETE FROM community_media_commands WHERE user_id=$1 AND created_at<clock_timestamp()-interval '7 days'",
          [p.userId],
        );
        const receipt = (
          await tx.query<{ payload_hash: string; response: PreferenceRow }>(
            "SELECT payload_hash,response FROM community_media_commands WHERE user_id=$1 AND request_id=$2",
            [p.userId, input.requestId],
          )
        ).rows[0];
        if (receipt) {
          if (receipt.payload_hash !== digest)
            return rejectMedia("IDEMPOTENCY_CONFLICT");
          return receipt.response;
        }
        const current = await preference(tx, p);
        if (current.revision !== input.expectedRevision)
          return rejectMedia("MEDIA_PREFERENCES_CHANGED");
        const withdrawingCamera = (current.preferences.sendCamera && !choices.sendCamera) ||
          (current.preferences.receiveCamera && !choices.receiveCamera);
        if (withdrawingCamera) {
          const matches = (await tx.query<{ id: string; user_a: string; user_b: string; state: string; mode: string }>(
            "SELECT id,user_a,user_b,state,mode FROM matches WHERE (user_a=$1 OR user_b=$1) AND state IN ('offered','active') ORDER BY id FOR UPDATE", [p.userId])).rows;
          for (const match of matches) await freezeRoomSafety(tx, match, p.userId, "camera_off");
        }
        const count = Number(
          (
            await tx.query<{ count: string }>(
              "SELECT count(*)::text AS count FROM community_media_commands WHERE user_id=$1 AND created_at>clock_timestamp()-interval '1 day'",
              [p.userId],
            )
          ).rows[0]!.count,
        );
        if (count >= 128 && !withdrawingCamera) return rejectMedia("MEDIA_PREFERENCE_LIMIT", 429);
        const saved = (
          await tx.query<PreferenceRow>(
            `INSERT INTO community_media_preferences(user_id,preferences,revision) VALUES($1,$2,1)
          ON CONFLICT(user_id) DO UPDATE SET preferences=EXCLUDED.preferences,revision=community_media_preferences.revision+1,updated_at=clock_timestamp() RETURNING preferences,revision`,
            [p.userId, JSON.stringify(choices)],
          )
        ).rows[0]!;
        await tx.query(
          "INSERT INTO community_media_commands(user_id,request_id,payload_hash,response) VALUES($1,$2,$3,$4)",
          [p.userId, input.requestId, digest, JSON.stringify(saved)],
        );
        return saved;
      });
    },
    async acknowledgeWarning(
      p: Principal,
      input: {
        deviceId: string;
        expectedDay: string;
        expectedTimezone: string;
      },
    ) {
      if (
        !uuid.test(input.deviceId) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(input.expectedDay)
      )
        return rejectMedia("INVALID_INPUT", 400);
      const timezone = await zone(p);
      return db.transaction(async (tx) => {
        await accountLock(tx, p);
        const day = await dayAt(tx, timezone);
        if (
          input.expectedDay !== day.day ||
          input.expectedTimezone !== timezone
        )
          return rejectMedia("MEDIA_DAY_CHANGED");
        await tx.query(
          "DELETE FROM community_media_warning_ack WHERE user_id=$1 AND expires_at<=$2",
          [p.userId, day.serverTime],
        );
        const prior = (
          await tx.query(
            "SELECT 1 FROM community_media_warning_ack WHERE user_id=$1 AND device_id=$2",
            [p.userId, input.deviceId],
          )
        ).rows.length;
        const count = Number(
          (
            await tx.query<{ count: string }>(
              "SELECT count(*)::text AS count FROM community_media_warning_ack WHERE user_id=$1",
              [p.userId],
            )
          ).rows[0]!.count,
        );
        if (!prior && count >= MEDIA_LIMITS.devicesPerDay)
          return rejectMedia("MEDIA_DEVICE_LIMIT", 429);
        await tx.query(
          `INSERT INTO community_media_warning_ack(user_id,device_id,day,timezone,expires_at) VALUES($1,$2,$3,$4,$5)
          ON CONFLICT(user_id,device_id) DO UPDATE SET day=EXCLUDED.day,timezone=EXCLUDED.timezone,expires_at=EXCLUDED.expires_at`,
          [p.userId, input.deviceId, day.day, timezone, day.expiresAt],
        );
        return { ...day, suppressed: true };
      });
    },
  };
}

export function identityMediaTimezone(
  secret: string,
  identityUrl = "http://127.0.0.1:4101",
) {
  return async (p: Principal) => {
    if (p.ianaTimezone) {
      try {
        return ianaTimezone(p.ianaTimezone);
      } catch {
        return rejectMedia("AUTHORITY_UNAVAILABLE", 503);
      }
    }
    try {
      const response = await fetch(`${identityUrl}/v1/me`, {
        redirect: "error",
        signal: AbortSignal.timeout(1000),
        headers: { authorization: `Bearer ${signAssertion(p, secret)}` },
      });
      if (!response.ok) return rejectMedia("AUTHORITY_UNAVAILABLE", 503);
      const payload = (await response.json()) as {
        data?: { id?: string; timezone?: string };
      };
      if (
        payload.data?.id !== p.userId ||
        typeof payload.data.timezone !== "string"
      )
        return rejectMedia("AUTHORITY_UNAVAILABLE", 503);
      return payload.data.timezone;
    } catch {
      return rejectMedia("AUTHORITY_UNAVAILABLE", 503);
    }
  };
}

export function registerCommunityMediaRoutes(
  app: FastifyInstance,
  secret: string,
  resolveStore: () => Promise<Awaited<
    ReturnType<typeof createCommunityMediaStore>
  > | null>,
  ice?: MediaIceOptions,
) {
  const issueIce = createMediaIceIssuer(ice);
  const uuidSchema = UUID_SCHEMA;
  const available = async () =>
    (await resolveStore()) ?? rejectMedia("MEDIA_UNAVAILABLE", 503);
  const budget = createOperationBudget(
    "MEDIA_BUSY",
    budgetLimitsFromEnv("MEDIA"),
  );
  const throttled = new WeakSet<FastifyRequest>();
  async function run<T>(
    request: FastifyRequest,
    work: (
      store: NonNullable<Awaited<ReturnType<typeof resolveStore>>>,
      principal: Principal,
    ) => Promise<T>,
  ): Promise<T> {
    const principal = principalOf(request, secret);
    return budget(
      principal.userId,
      async () => work(await available(), principal),
      () => throttled.add(request),
    );
  }
  app.addHook("onSend", async (request, reply, payload) => {
    if (
      request.url.startsWith("/v1/media/") ||
      /^\/v1\/rooms\/[^/?]+\/media(?:\/|\?)/.test(request.url)
    )
      reply.header("cache-control", "private, no-store");
    if (throttled.has(request)) reply.header("retry-after", "1");
    return payload;
  });
  app.get('/v1/media/capabilities', async request => {
    principalOf(request, secret);
    return { data: { enabled: (await resolveStore()) !== null } };
  });
  app.get<{ Querystring: { deviceId: string } }>(
    "/v1/media/preferences",
    { schema: { querystring: objectSchema({ deviceId: uuidSchema }) } },
    async (request) => {
      return {
        data: await run(request, (store, principal) =>
          store.preferences(principal, request.query.deviceId),
        ),
      };
    },
  );
  app.patch<{
    Body: {
      requestId: string;
      expectedRevision: number;
      preferences: MediaPreferences;
    };
  }>(
    "/v1/media/preferences",
    {
      bodyLimit: 1024,
      preValidation: async (request) => {
        if (
          !validMediaPreferences(request.body?.preferences) ||
          !Number.isInteger(request.body?.expectedRevision)
        )
          return rejectMedia("INVALID_INPUT", 400);
      },
      schema: {
        body: objectSchema({
          requestId: uuidSchema,
          expectedRevision: {
            type: "integer",
            minimum: 0,
            maximum: 2147483646,
          },
          preferences: objectSchema({
            sendCamera: { type: "boolean" },
            receiveCamera: { type: "boolean" },
            microphone: { type: "boolean" },
            recordingRequested: { type: "boolean" },
          }),
        }),
      },
    },
    async (request) => {
      return {
        data: await run(request, (store, principal) =>
          store.savePreferences(principal, request.body),
        ),
      };
    },
  );
  app.post<{
    Body: { deviceId: string; expectedDay: string; expectedTimezone: string };
  }>(
    "/v1/media/warning-ack",
    {
      bodyLimit: 1024,
      schema: {
        body: objectSchema({
          deviceId: uuidSchema,
          expectedDay: {
            type: "string",
            pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$",
          },
          expectedTimezone: { type: "string", minLength: 1, maxLength: 80 },
        }),
      },
    },
    async (request) => {
      return {
        data: await run(request, (store, principal) =>
          store.acknowledgeWarning(principal, request.body),
        ),
      };
    },
  );
  const params = objectSchema({ id: uuidSchema });
  const sessionBody = objectSchema({ sessionEpoch: uuidSchema });
  const recordingFields = { sessionEpoch: uuidSchema, requestId: uuidSchema };
  const revisionSchema = { type: "integer", minimum: 1, maximum: 2147483646 };
  const checkRevision = async (request: {
    body?: { expectedRevision?: unknown };
  }) => {
    if (!Number.isInteger(request.body?.expectedRevision))
      return rejectMedia("INVALID_INPUT", 400);
  };
  type RecordingCommand = {
    sessionEpoch: string;
    requestId: string;
    expectedRevision: number;
  };
  app.post<{
    Params: { id: string };
    Body: RecordingCommand & { kind: "audio" | "video" };
  }>(
    "/v1/rooms/:id/media/recordings/request",
    {
      bodyLimit: 1024,
      preValidation: checkRevision,
      schema: {
        params,
        body: objectSchema({
          ...recordingFields,
          expectedRevision: revisionSchema,
          kind: { type: "string", enum: ["audio", "video"] },
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.requestRecording(
          p,
          request.params.id,
          request.body.sessionEpoch,
          request.body,
        ),
      ),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: RecordingCommand & { allow: boolean };
  }>(
    "/v1/rooms/:id/media/recordings/decision",
    {
      bodyLimit: 1024,
      preValidation: async (request) => {
        await checkRevision(request);
        if (typeof request.body?.allow !== "boolean")
          return rejectMedia("INVALID_INPUT", 400);
      },
      schema: {
        params,
        body: objectSchema({
          ...recordingFields,
          expectedRevision: revisionSchema,
          allow: { type: "boolean" },
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.decideRecording(
          p,
          request.params.id,
          request.body.sessionEpoch,
          request.body,
        ),
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: RecordingCommand }>(
    "/v1/rooms/:id/media/recordings/start",
    {
      bodyLimit: 1024,
      preValidation: checkRevision,
      schema: {
        params,
        body: objectSchema({
          ...recordingFields,
          expectedRevision: revisionSchema,
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.startRecording(
          p,
          request.params.id,
          request.body.sessionEpoch,
          request.body,
        ),
      ),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: { sessionEpoch: string; requestId: string };
  }>(
    "/v1/rooms/:id/media/recordings/stop",
    {
      bodyLimit: 1024,
      schema: { params, body: objectSchema(recordingFields) },
    },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.stopRecording(
          p,
          request.params.id,
          request.body.sessionEpoch,
          request.body,
        ),
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: { sessionEpoch: string } }>(
    "/v1/rooms/:id/media/session",
    { bodyLimit: 1024, schema: { params, body: sessionBody } },
    async (request) => ({
      data: await run(request, async (store, p) => {
        const state = await store.room.claim(
          p,
          request.params.id,
          request.body.sessionEpoch,
        );
        return {
          ...state,
          ice: issueIce({
            userId: p.userId,
            roomId: request.params.id,
            sessionEpoch: request.body.sessionEpoch,
            serverTime: state.serverTime,
          }),
        };
      }),
    }),
  );
  app.get<{ Params: { id: string }; Querystring: { sessionEpoch: string } }>(
    "/v1/rooms/:id/media/session",
    { schema: { params, querystring: sessionBody } },
    async (request) => ({
      data: await run(request, async (store, p) => {
        const state = await store.room.state(
          p,
          request.params.id,
          request.query.sessionEpoch,
        );
        return {
          ...state,
          ice: issueIce({
            userId: p.userId,
            roomId: request.params.id,
            sessionEpoch: request.query.sessionEpoch,
            serverTime: state.serverTime,
          }),
        };
      }),
    }),
  );
  app.post<{ Params: { id: string }; Body: { sessionEpoch: string } }>(
    "/v1/rooms/:id/media/session/close",
    { bodyLimit: 1024, schema: { params, body: sessionBody } },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.closeSession(
          p,
          request.params.id,
          request.body.sessionEpoch,
        ),
      ),
    }),
  );
  app.post<{
    Params: { id: string };
    Body: { sessionEpoch: string; signal: MediaSignal };
  }>(
    "/v1/rooms/:id/media/signals",
    {
      bodyLimit: 128 * 1024,
      preValidation: async (request) => {
        if (!validMediaSignal(request.body?.signal))
          return rejectMedia("INVALID_INPUT", 400);
      },
      schema: {
        params,
        body: objectSchema({
          sessionEpoch: uuidSchema,
          signal: { type: "object" },
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.signal(
          p,
          request.params.id,
          request.body.sessionEpoch,
          request.body.signal,
        ),
      ),
    }),
  );
  app.get<{
    Params: { id: string };
    Querystring: { sessionEpoch: string; after: number };
  }>(
    "/v1/rooms/:id/media/signals",
    {
      schema: {
        params,
        querystring: objectSchema({
          sessionEpoch: uuidSchema,
          after: { type: "integer", minimum: 0, maximum: 1000000 },
        }),
      },
    },
    async (request) => ({
      data: await run(request, (store, p) =>
        store.room.signals(
          p,
          request.params.id,
          request.query.sessionEpoch,
          request.query.after,
        ),
      ),
    }),
  );
}
