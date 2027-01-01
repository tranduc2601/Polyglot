import { createHash } from "node:crypto";
import { advisoryLock, type Database, type SqlClient } from "./database.js";
import { AppError, type Principal } from "./security.js";
import type { createObservationStore } from "./observation-store.js";
import type { summarizeObservations } from "../contracts/exam-observation.js";

type State = "open" | "appealed" | "dismissed" | "clarified";
type Action = "open" | "explain" | "dismiss" | "clarify";
interface CaseRow {
  source_hash: string;
  resource_id: string;
  user_id: string;
  state: State;
  revision: number;
  summary: ReturnType<typeof summarizeObservations>;
  created_at: Date;
  updated_at: Date;
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail = (code: string, status = 409): never => {
  throw new AppError(status, code, "Unable to update the examination review.");
};
const view = (row: CaseRow) => ({
  resourceId: row.resource_id,
  ownerId: row.user_id,
  state: row.state,
  revision: row.revision,
  summary: row.summary,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});
function note(value: unknown) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 2000)
    return fail("INVALID_INPUT", 400);
  return value.trim();
}

export async function createObservationReviewStore(
  db: Database,
  options: {
    migrationVersion: string;
    observations: Awaited<ReturnType<typeof createObservationStore>>;
  },
) {
  if (!/^[a-z][a-z0-9-]{1,79}$/.test(options.migrationVersion))
    throw Error("Invalid review migration identity");
  await db.migrate(
    options.migrationVersion,
    `
  CREATE TABLE IF NOT EXISTS exam_observation_reviews (
   resource_id UUID NOT NULL,user_id UUID NOT NULL,source_hash TEXT NOT NULL,
   state TEXT NOT NULL CHECK(state IN ('open','appealed','dismissed','clarified')),
   revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 16),summary JSONB NOT NULL,
   created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
   PRIMARY KEY(resource_id,user_id),FOREIGN KEY(resource_id,user_id) REFERENCES exam_observation_subjects(resource_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS exam_observation_reviews_queue ON exam_observation_reviews(updated_at DESC,resource_id,user_id);
  CREATE TABLE IF NOT EXISTS exam_observation_review_actions (
   actor_id UUID NOT NULL,request_id UUID NOT NULL,resource_id UUID NOT NULL,user_id UUID NOT NULL,
   actor_role TEXT NOT NULL CHECK(actor_role IN ('learner','editor','admin')),
   action TEXT NOT NULL CHECK(action IN ('open','explain','dismiss','clarify')),note TEXT NOT NULL CHECK(length(note) BETWEEN 1 AND 2000),
   revision INTEGER NOT NULL,payload_hash TEXT NOT NULL,response JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
   PRIMARY KEY(actor_id,request_id),UNIQUE(resource_id,user_id,revision),
   FOREIGN KEY(resource_id,user_id) REFERENCES exam_observation_reviews(resource_id,user_id)
  );
  CREATE OR REPLACE FUNCTION immutable_observation_review_action() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN RAISE EXCEPTION 'Observation review history is immutable'; END $$;
  DROP TRIGGER IF EXISTS immutable_observation_review_history ON exam_observation_review_actions;
  CREATE TRIGGER immutable_observation_review_history BEFORE UPDATE OR DELETE ON exam_observation_review_actions
   FOR EACH ROW EXECUTE FUNCTION immutable_observation_review_action();
  CREATE OR REPLACE FUNCTION protect_observation_review_case() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN
    IF ROW(NEW.resource_id,NEW.user_id,NEW.source_hash,NEW.summary,NEW.created_at)
       IS DISTINCT FROM ROW(OLD.resource_id,OLD.user_id,OLD.source_hash,OLD.summary,OLD.created_at)
       OR NEW.revision<>OLD.revision+1 THEN RAISE EXCEPTION 'Review source and revision are protected'; END IF;
    RETURN NEW;
   END $$;
  DROP TRIGGER IF EXISTS protected_observation_review_case ON exam_observation_reviews;
  CREATE TRIGGER protected_observation_review_case BEFORE UPDATE ON exam_observation_reviews
   FOR EACH ROW EXECUTE FUNCTION protect_observation_review_case();
 `,
  );
  async function context(p: Principal, id: string, ownerId: string) {
    if (!uuid.test(ownerId)) return fail("INVALID_INPUT", 400);
    return options.observations.inspect(p, id, ownerId);
  }
  async function receipt(
    tx: SqlClient,
    p: Principal,
    requestId: string,
    payloadHash: string,
  ) {
    const prior = (
      await tx.query<{
        payload_hash: string;
        response: { case: ReturnType<typeof view> };
      }>(
        "SELECT payload_hash,response FROM exam_observation_review_actions WHERE actor_id=$1 AND request_id=$2",
        [p.userId, requestId],
      )
    ).rows[0];
    if (prior && prior.payload_hash !== payloadHash)
      return fail("IDEMPOTENCY_CONFLICT");
    return prior?.response ?? null;
  }
  async function lockRequest(tx: SqlClient, p: Principal, requestId: string) {
    await advisoryLock(tx, db.mode, `observation-review:${p.userId}:${requestId}`);
  }
  async function record(
    tx: SqlClient,
    p: Principal,
    id: string,
    ownerId: string,
    input: { requestId: string; action: Action; note: string },
    payloadHash: string,
    row: CaseRow,
  ) {
    const response = { case: view(row) };
    await tx.query(
      "INSERT INTO exam_observation_review_actions(actor_id,request_id,resource_id,user_id,actor_role,action,note,revision,payload_hash,response) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
      [
        p.userId,
        input.requestId,
        id,
        ownerId,
        p.role,
        input.action,
        input.note,
        row.revision,
        payloadHash,
        JSON.stringify(response),
      ],
    );
    return response;
  }
  return {
    async open(
      p: Principal,
      id: string,
      input: { requestId: string; ownerId: string; note: string },
    ) {
      if (p.role !== "admin") return fail("FORBIDDEN", 403);
      if (!uuid.test(input.requestId)) return fail("INVALID_INPUT", 400);
      const clean = note(input.note),
        subject = await context(p, id, input.ownerId);
      if (!subject.closed) return fail("REVIEW_REQUIRES_CLOSED");
      const summary = await options.observations.summary(p, id, input.ownerId);
      const payloadHash = createHash("sha256")
        .update(JSON.stringify([id, input.ownerId, "open", clean]))
        .digest("hex");
      return db.transaction(async (tx) => {
        await lockRequest(tx, p, input.requestId);
        const observed = (
          await tx.query<{ source_hash: string }>(
            "SELECT source_hash FROM exam_observation_subjects WHERE resource_id=$1 AND user_id=$2 FOR UPDATE",
            [id, input.ownerId],
          )
        ).rows[0];
        if (!observed || observed.source_hash !== subject.sourceHash)
          return fail("REVIEW_UNAVAILABLE");
        const prior = await receipt(tx, p, input.requestId, payloadHash);
        if (prior) return prior;
        if (
          (
            await tx.query(
              "SELECT 1 FROM exam_observation_reviews WHERE resource_id=$1 AND user_id=$2",
              [id, input.ownerId],
            )
          ).rows.length
        )
          return fail("REVIEW_ALREADY_EXISTS");
        const row = (
          await tx.query<CaseRow>(
            "INSERT INTO exam_observation_reviews(resource_id,user_id,source_hash,state,revision,summary) VALUES($1,$2,$3,'open',1,$4) RETURNING *",
            [id, input.ownerId, subject.sourceHash, JSON.stringify(summary)],
          )
        ).rows[0]!;
        return record(
          tx,
          p,
          id,
          input.ownerId,
          { requestId: input.requestId, action: "open", note: clean },
          payloadHash,
          row,
        );
      });
    },
    async act(
      p: Principal,
      id: string,
      input: {
        requestId: string;
        expectedRevision: number;
        action: "explain" | "dismiss" | "clarify";
        note: string;
      },
      ownerId = p.userId,
    ) {
      if (
        input.action === "explain" ? ownerId !== p.userId : p.role !== "admin"
      )
        return fail("FORBIDDEN", 403);
      if (
        !uuid.test(input.requestId) ||
        !Number.isInteger(input.expectedRevision) ||
        input.expectedRevision < 1 ||
        input.expectedRevision > 16 ||
        !["explain", "dismiss", "clarify"].includes(input.action)
      )
        return fail("INVALID_INPUT", 400);
      const clean = note(input.note),
        subject = await context(p, id, ownerId);
      if (!subject.closed) return fail("REVIEW_REQUIRES_CLOSED");
      const payloadHash = createHash("sha256")
        .update(
          JSON.stringify([
            id,
            ownerId,
            input.action,
            clean,
            input.expectedRevision,
          ]),
        )
        .digest("hex");
      return db.transaction(async (tx) => {
        await lockRequest(tx, p, input.requestId);
        const row = (
          await tx.query<CaseRow & { source_hash: string }>(
            "SELECT resource_id,user_id,source_hash,state,revision,summary,created_at,updated_at FROM exam_observation_reviews WHERE resource_id=$1 AND user_id=$2 FOR UPDATE",
            [id, ownerId],
          )
        ).rows[0];
        if (!row) return fail("REVIEW_NOT_FOUND", 404);
        if (row.source_hash !== subject.sourceHash)
          return fail("OBSERVATION_CONTEXT_CHANGED");
        const prior = await receipt(tx, p, input.requestId, payloadHash);
        if (prior) return prior;
        if (row.revision !== input.expectedRevision)
          return fail("REVIEW_CHANGED");
        if (
          row.revision >= 16 ||
          (row.revision >= 15 && input.action === "explain")
        )
          return fail("REVIEW_LIMIT", 429);
        const next = (
          await tx.query<CaseRow>(
            "UPDATE exam_observation_reviews SET state=$3,revision=revision+1,updated_at=clock_timestamp() WHERE resource_id=$1 AND user_id=$2 RETURNING *",
            [
              id,
              ownerId,
              input.action === "explain"
                ? "appealed"
                : input.action === "dismiss"
                  ? "dismissed"
                  : "clarified",
            ],
          )
        ).rows[0]!;
        return record(
          tx,
          p,
          id,
          ownerId,
          { ...input, note: clean },
          payloadHash,
          next,
        );
      });
    },
    async get(p: Principal, id: string, ownerId = p.userId) {
      const subject = await context(p, id, ownerId);
      return db.transaction(async (tx) => {
        const row = (
          await tx.query<CaseRow>(
            "SELECT resource_id,user_id,source_hash,state,revision,summary,created_at,updated_at FROM exam_observation_reviews WHERE resource_id=$1 AND user_id=$2 FOR SHARE",
            [id, ownerId],
          )
        ).rows[0];
        if (!row) return null;
        if (row.source_hash !== subject.sourceHash)
          return fail("OBSERVATION_CONTEXT_CHANGED");
        const actions = (
          await tx.query<{
            action: Action;
            note: string;
            revision: number;
            actor_role: Principal["role"];
            created_at: Date;
          }>(
            "SELECT action,note,revision,actor_role,created_at FROM exam_observation_review_actions WHERE resource_id=$1 AND user_id=$2 ORDER BY revision",
            [id, ownerId],
          )
        ).rows;
        return {
          case: view(row),
          actions: actions.map((a) => ({
            action: a.action,
            note: a.note,
            revision: a.revision,
            actorRole: a.actor_role,
            createdAt: new Date(a.created_at).toISOString(),
          })),
        };
      });
    },
    async queue(p: Principal) {
      if (p.role !== "admin") return fail("FORBIDDEN", 403);
      return (
        await db.query<Omit<CaseRow, "summary" | "source_hash">>(
          "SELECT resource_id,user_id,state,revision,created_at,updated_at FROM exam_observation_reviews ORDER BY updated_at DESC,resource_id,user_id LIMIT 50",
        )
      ).rows.map((row) => ({
        resourceId: row.resource_id,
        ownerId: row.user_id,
        state: row.state,
        revision: row.revision,
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      }));
    },
  };
}
