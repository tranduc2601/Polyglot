import { createHash } from "node:crypto";
import type { Database, SqlClient } from "./database.js";
import { AppError, type Principal } from "./security.js";
import {
  OBSERVATION_LIMITS,
  summarizeObservations,
  validObservationBatch,
  type ExamObservation,
  type ObservationBatch,
  type ObservationAppendAck,
} from "../contracts/exam-observation.js";

interface Subject {
  scope: "placement" | "lesson-exam" | "course-checkpoint" | "ranked";
  questionIds: string[];
  answeredIds: string[];
  answeredIdsKnown?: boolean;
  issuedAt: Date;
  expiresAt: Date;
  closed: boolean;
}
interface StoredSubject {
  current_epoch: string | null;
  source_hash: string;
  event_count: number;
}
interface Epoch {
  session_epoch: string;
  started_at: Date;
  lease_until: Date;
  ended_at: Date | null;
  reported_dropped: number;
  takeover: boolean;
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const hash = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const fail = (code: string, status = 409): never => {
  throw new AppError(status, code, "Unable to save examination observations.");
};
const eventHash = (e: ExamObservation) =>
  hash([e.eventId, e.sequence, e.kind, e.elapsedMs, e.questionId ?? null]);
const answerQuality = (
  subject: Subject,
  summary: ReturnType<typeof summarizeObservations>,
) =>
  subject.answeredIdsKnown === false
    ? {
        ...summary,
        quality: "partial" as const,
        meanAnswerMs: null,
        flags: [
          ...new Set([...summary.flags, "missing-accepted-answers"]),
        ].sort(),
      }
    : summary;
const now = async (tx: SqlClient) =>
  new Date(
    (await tx.query<{ stamp: Date }>("SELECT clock_timestamp() AS stamp"))
      .rows[0]!.stamp,
  );

export async function createObservationStore(
  db: Database,
  options: {
    migrationVersion: string;
    loadSubject(
      tx: SqlClient,
      principal: Principal,
      resourceId: string,
    ): Promise<Subject>;
    afterAppend?(
      tx: SqlClient,
      principal: Principal,
      resourceId: string,
    ): Promise<Pick<ObservationAppendAck, "integrity" | "result">>;
  },
) {
  if (!/^[a-z][a-z0-9-]{1,79}$/.test(options.migrationVersion))
    throw Error("Invalid observation migration identity");
  await db.migrate(
    options.migrationVersion,
    `
    CREATE TABLE IF NOT EXISTS exam_observation_subjects (
      resource_id UUID NOT NULL,user_id UUID NOT NULL,source_hash TEXT NOT NULL,current_epoch UUID,
      event_count INTEGER NOT NULL DEFAULT 0 CHECK(event_count BETWEEN 0 AND 256),
      PRIMARY KEY(resource_id,user_id)
    );
    CREATE TABLE IF NOT EXISTS exam_observation_epochs (
      resource_id UUID NOT NULL,user_id UUID NOT NULL,session_epoch UUID NOT NULL,
      started_at TIMESTAMPTZ NOT NULL,lease_until TIMESTAMPTZ NOT NULL,ended_at TIMESTAMPTZ,
      reported_dropped INTEGER NOT NULL DEFAULT 0 CHECK(reported_dropped BETWEEN 0 AND 1000000),
      takeover BOOLEAN NOT NULL DEFAULT false,
      PRIMARY KEY(resource_id,user_id,session_epoch),
      FOREIGN KEY(resource_id,user_id) REFERENCES exam_observation_subjects(resource_id,user_id),
      CHECK(lease_until>=started_at AND (ended_at IS NULL OR ended_at>=started_at))
    );
    CREATE TABLE IF NOT EXISTS exam_observation_events (
      resource_id UUID NOT NULL,user_id UUID NOT NULL,session_epoch UUID NOT NULL,
      event_id UUID NOT NULL,sequence INTEGER NOT NULL CHECK(sequence BETWEEN 1 AND 1000000),
      input_hash TEXT NOT NULL,payload JSONB NOT NULL,clock_clamped BOOLEAN NOT NULL,
      received_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      PRIMARY KEY(resource_id,user_id,session_epoch,sequence),UNIQUE(resource_id,user_id,event_id),
      FOREIGN KEY(resource_id,user_id,session_epoch) REFERENCES exam_observation_epochs(resource_id,user_id,session_epoch)
    );
  `,
  );
  await db.migrate(
    options.migrationVersion + "-retention-001",
    `
    CREATE TABLE IF NOT EXISTS exam_observation_retained_summaries (
      resource_id UUID NOT NULL,user_id UUID NOT NULL,source_hash TEXT NOT NULL,summary JSONB NOT NULL,
      retained_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),retained_by UUID NOT NULL,policy TEXT NOT NULL CHECK(policy='raw-90-days-v1'),
      PRIMARY KEY(resource_id,user_id),FOREIGN KEY(resource_id,user_id) REFERENCES exam_observation_subjects(resource_id,user_id)
    );
    CREATE OR REPLACE FUNCTION immutable_retained_observation_summary() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'Retained observation summaries are immutable'; END $$;
    DROP TRIGGER IF EXISTS immutable_retained_observation ON exam_observation_retained_summaries;
    CREATE TRIGGER immutable_retained_observation BEFORE UPDATE OR DELETE ON exam_observation_retained_summaries
      FOR EACH ROW EXECUTE FUNCTION immutable_retained_observation_summary();
  `,
  );
  await db.migrate(
    `${options.migrationVersion}-indexes-v6`,
    `
    CREATE INDEX IF NOT EXISTS exam_observation_epochs_lookup_idx ON exam_observation_epochs(resource_id, user_id, started_at, session_epoch);
    CREATE INDEX IF NOT EXISTS exam_observation_epochs_started_idx ON exam_observation_epochs(started_at);
    `,
  );
  type Summary = ReturnType<typeof summarizeObservations> & {
    rawRetained: boolean;
    retainedAt: string | null;
  };
  async function retained(
    tx: SqlClient,
    id: string,
    ownerId: string,
    sourceHash: string,
  ) {
    const row = (
      await tx.query<{
        source_hash: string;
        summary: Summary;
        retained_at: Date;
      }>(
        "SELECT source_hash,summary,retained_at FROM exam_observation_retained_summaries WHERE resource_id=$1 AND user_id=$2",
        [id, ownerId],
      )
    ).rows[0];
    if (row && row.source_hash !== sourceHash)
      return fail("OBSERVATION_CONTEXT_CHANGED");
    return row;
  }
  async function readSummary(
    tx: SqlClient,
    subject: Subject,
    id: string,
    ownerId: string,
    sourceHash: string,
  ): Promise<Summary> {
    const row = (
      await tx.query<StoredSubject>(
        "SELECT current_epoch,source_hash,event_count FROM exam_observation_subjects WHERE resource_id=$1 AND user_id=$2 FOR SHARE",
        [id, ownerId],
      )
    ).rows[0];
    if (row && row.source_hash !== sourceHash)
      return fail("OBSERVATION_CONTEXT_CHANGED");
    const archived = await retained(tx, id, ownerId, sourceHash);
    if (archived)
      return {
        ...archived.summary,
        rawRetained: false,
        retainedAt: new Date(archived.retained_at).toISOString(),
      };
    if (!row)
      return {
        ...answerQuality(
          subject,
          summarizeObservations(subject.questionIds, subject.answeredIds, []),
        ),
        rawRetained: true,
        retainedAt: null,
      };
    const stamp = await now(tx);
    const epochs = (
      await tx.query<Epoch>(
        "SELECT session_epoch,started_at,lease_until,ended_at,reported_dropped,takeover FROM exam_observation_epochs WHERE resource_id=$1 AND user_id=$2 ORDER BY started_at,session_epoch LIMIT 500",
        [id, ownerId],
      )
    ).rows;
    const events = (
      await tx.query<{
        session_epoch: string;
        payload: ExamObservation;
        clock_clamped: boolean;
      }>(
        "SELECT session_epoch,payload,clock_clamped FROM exam_observation_events WHERE resource_id=$1 AND user_id=$2 ORDER BY session_epoch,sequence LIMIT 5000",
        [id, ownerId],
      )
    ).rows;
    const eventsByEpoch = new Map<
      string,
      { payloads: ExamObservation[]; clockClamped: boolean }
    >();
    for (const ev of events) {
      let bucket = eventsByEpoch.get(ev.session_epoch);
      if (!bucket) {
        bucket = { payloads: [], clockClamped: false };
        eventsByEpoch.set(ev.session_epoch, bucket);
      }
      bucket.payloads.push(ev.payload);
      if (ev.clock_clamped) bucket.clockClamped = true;
    }
    return {
      ...answerQuality(
        subject,
        summarizeObservations(
          subject.questionIds,
          subject.answeredIds,
          epochs.map((epoch) => {
            const bucket = eventsByEpoch.get(epoch.session_epoch);
            return {
              sessionEpoch: epoch.session_epoch,
              windowMs: Math.max(
                0,
                Math.floor(
                  Math.min(
                    +stamp,
                    +epoch.lease_until,
                    +subject.expiresAt,
                    epoch.ended_at ? +epoch.ended_at : Infinity,
                  ) - +epoch.started_at,
                ),
              ),
              events: bucket?.payloads ?? [],
              clockClamped: bucket?.clockClamped ?? false,
              droppedEvents: epoch.reported_dropped,
              takeover: epoch.takeover,
            };
          }),
        ),
      ),
      rawRetained: true,
      retainedAt: null,
    };
  }
  async function source(tx: SqlClient, p: Principal, id: string) {
    if (!uuid.test(id)) return fail("ATTEMPT_NOT_FOUND", 404);
    const subject = await options.loadSubject(tx, p, id);
    if (
      !["placement", "lesson-exam", "course-checkpoint", "ranked"].includes(
        subject.scope,
      ) ||
      !subject.questionIds.length ||
      subject.questionIds.length > 300 ||
      new Set(subject.questionIds).size !== subject.questionIds.length ||
      subject.questionIds.some((q) => !q || q.length > 100) ||
      subject.answeredIds.some((q) => !subject.questionIds.includes(q)) ||
      !Number.isFinite(+subject.issuedAt) ||
      !Number.isFinite(+subject.expiresAt) ||
      +subject.expiresAt <= +subject.issuedAt
    )
      return fail("OBSERVATION_CONTEXT_CHANGED");
    return {
      subject,
      sourceHash: hash([
        subject.scope,
        subject.questionIds,
        new Date(subject.issuedAt).toISOString(),
        new Date(subject.expiresAt).toISOString(),
      ]),
    };
  }
  const getEpoch = async (
    tx: SqlClient,
    p: Principal,
    id: string,
    epoch: string,
  ) =>
    (
      await tx.query<Epoch>(
        "SELECT session_epoch,started_at,lease_until,ended_at,reported_dropped,takeover FROM exam_observation_epochs WHERE resource_id=$1 AND user_id=$2 AND session_epoch=$3",
        [id, p.userId, epoch],
      )
    ).rows[0];
  async function locked(
    tx: SqlClient,
    p: Principal,
    id: string,
    expectedHash: string,
  ) {
    const row = (
      await tx.query<StoredSubject>(
        "SELECT current_epoch,source_hash,event_count FROM exam_observation_subjects WHERE resource_id=$1 AND user_id=$2 FOR UPDATE",
        [id, p.userId],
      )
    ).rows[0];
    if (!row || row.source_hash !== expectedHash)
      return fail("OBSERVATION_CONTEXT_CHANGED");
    return row;
  }
  return {
    async inspect(p: Principal, id: string, ownerId = p.userId) {
      if (ownerId !== p.userId && p.role !== "admin")
        return fail("FORBIDDEN", 403);
      return db.transaction(async (tx) => {
        const { subject, sourceHash } = await source(
          tx,
          { ...p, userId: ownerId, role: "learner" },
          id,
        );
        return {
          closed: subject.closed,
          issuedAt: subject.issuedAt,
          expiresAt: subject.expiresAt,
          sourceHash,
        };
      });
    },
    async claim(p: Principal, id: string, sessionEpoch: string) {
      if (!uuid.test(sessionEpoch)) return fail("INVALID_OBSERVATION", 400);
      return db.transaction(async (tx) => {
        const { subject, sourceHash } = await source(tx, p, id);
        await tx.query(
          "INSERT INTO exam_observation_subjects(resource_id,user_id,source_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
          [id, p.userId, sourceHash],
        );
        const row = await locked(tx, p, id, sourceHash),
          stamp = await now(tx);
        if (await retained(tx, id, p.userId, sourceHash))
          return fail("OBSERVATION_RETAINED");
        const current = row.current_epoch
          ? await getEpoch(tx, p, id, row.current_epoch)
          : undefined;
        if (subject.closed || +stamp >= +subject.expiresAt)
          return fail("OBSERVATION_CLOSED");
        const already = await getEpoch(tx, p, id, sessionEpoch);
        if (
          already &&
          (row.current_epoch !== sessionEpoch ||
            already.ended_at ||
            +already.lease_until <= +stamp)
        )
          return fail("OBSERVATION_EPOCH_ENDED");
        if (
          current &&
          row.current_epoch !== sessionEpoch &&
          !current.ended_at &&
          +current.lease_until > +stamp
        )
          return fail("OBSERVATION_WRITER_BUSY");
        const leaseUntil = new Date(
          Math.min(
            +subject.expiresAt,
            +stamp + OBSERVATION_LIMITS.leaseSeconds * 1000,
          ),
        );
        if (already)
          await tx.query(
            "UPDATE exam_observation_epochs SET lease_until=$4 WHERE resource_id=$1 AND user_id=$2 AND session_epoch=$3",
            [id, p.userId, sessionEpoch, leaseUntil],
          );
        else {
          const count = Number(
            (
              await tx.query<{ count: string }>(
                "SELECT count(*) AS count FROM exam_observation_epochs WHERE resource_id=$1 AND user_id=$2",
                [id, p.userId],
              )
            ).rows[0]!.count,
          );
          if (count >= OBSERVATION_LIMITS.maxAttemptEpochs)
            return fail("OBSERVATION_LIMIT", 429);
          await tx.query(
            "INSERT INTO exam_observation_epochs(resource_id,user_id,session_epoch,started_at,lease_until,takeover) VALUES($1,$2,$3,$4,$5,$6)",
            [id, p.userId, sessionEpoch, stamp, leaseUntil, !!current],
          );
          await tx.query(
            "UPDATE exam_observation_subjects SET current_epoch=$3 WHERE resource_id=$1 AND user_id=$2",
            [id, p.userId, sessionEpoch],
          );
        }
        return {
          resourceId: id,
          scope: subject.scope,
          sessionEpoch,
          startedAt: new Date(already?.started_at ?? stamp).toISOString(),
          leaseUntil: leaseUntil.toISOString(),
          serverTime: stamp.toISOString(),
          storedEvents: row.event_count,
        };
      });
    },
    async append(p: Principal, id: string, input: unknown) {
      return db.transaction(async (tx) => {
        const { subject, sourceHash } = await source(tx, p, id);
        if (!validObservationBatch(input, subject.questionIds))
          return fail("INVALID_OBSERVATION", 400);
        const batch: ObservationBatch = input,
          row = await locked(tx, p, id, sourceHash),
          stamp = await now(tx);
        if (await retained(tx, id, p.userId, sourceHash))
          return fail("OBSERVATION_RETAINED");
        const epoch = await getEpoch(tx, p, id, batch.sessionEpoch);
        if (!epoch) return fail("OBSERVATION_EPOCH_ENDED");
        const unique = new Map<number, ExamObservation>(),
          ids = new Map<string, ExamObservation>();
        for (const event of batch.events) {
          const prior = unique.get(event.sequence) ?? ids.get(event.eventId);
          if (prior && eventHash(prior) !== eventHash(event))
            return fail("OBSERVATION_CONFLICT");
          unique.set(event.sequence, event);
          ids.set(event.eventId, event);
        }
        const uniqueList = [...unique.values()];
        const newEvents: ExamObservation[] = [];
        if (uniqueList.length > 0) {
          const existingRows = (
            await tx.query<{
              session_epoch: string;
              sequence: number;
              event_id: string;
              input_hash: string;
            }>(
              "SELECT session_epoch,sequence,event_id,input_hash FROM exam_observation_events WHERE resource_id=$1 AND user_id=$2 AND ((session_epoch=$3 AND sequence=ANY($4::int[])) OR event_id=ANY($5::uuid[]))",
              [
                id,
                p.userId,
                batch.sessionEpoch,
                uniqueList.map((e) => e.sequence),
                uniqueList.map((e) => e.eventId),
              ],
            )
          ).rows;
          for (const event of uniqueList) {
            const hash = eventHash(event);
            let matched = false;
            for (const e of existingRows) {
              if (
                (e.session_epoch === batch.sessionEpoch && e.sequence === event.sequence) ||
                e.event_id === event.eventId
              ) {
                if (
                  e.session_epoch !== batch.sessionEpoch ||
                  e.sequence !== event.sequence ||
                  e.input_hash !== hash
                ) {
                  return fail("OBSERVATION_CONFLICT");
                }
                matched = true;
              }
            }
            if (!matched) newEvents.push(event);
          }
        }
        const ack = {
          sessionEpoch: batch.sessionEpoch,
          acknowledged: [...unique.keys()].sort((a, b) => a - b),
        };
        if (
          !newEvents.length &&
          batch.reportedDroppedThrough <= epoch.reported_dropped
        )
          return { ...ack, ...(await options.afterAppend?.(tx, p, id)) };
        if (subject.closed || +stamp >= +subject.expiresAt)
          return fail("OBSERVATION_CLOSED");
        if (
          row.current_epoch !== batch.sessionEpoch ||
          epoch.ended_at ||
          +epoch.lease_until <= +stamp
        )
          return fail("OBSERVATION_EPOCH_ENDED");
        if (
          row.event_count + newEvents.length >
          OBSERVATION_LIMITS.maxAttemptEvents
        )
          return fail("OBSERVATION_LIMIT", 429);
        const windowMs = Math.max(
          0,
          Math.floor(
            Math.min(+stamp, +epoch.lease_until, +subject.expiresAt) -
              +epoch.started_at,
          ),
        );
        if (newEvents.length > 0) {
          const eventIds: string[] = [];
          const sequences: number[] = [];
          const hashes: string[] = [];
          const payloads: string[] = [];
          const clamped: boolean[] = [];
          for (const event of newEvents) {
            const elapsedMs = Math.min(event.elapsedMs, windowMs);
            eventIds.push(event.eventId);
            sequences.push(event.sequence);
            hashes.push(eventHash(event));
            payloads.push(JSON.stringify({ ...event, elapsedMs }));
            clamped.push(elapsedMs !== event.elapsedMs);
          }
          await tx.query(
            `INSERT INTO exam_observation_events(resource_id,user_id,session_epoch,event_id,sequence,input_hash,payload,clock_clamped,received_at)
             SELECT $1,$2,$3,t.event_id,t.sequence,t.input_hash,t.payload,t.clock_clamped,$9
             FROM unnest($4::uuid[],$5::int[],$6::text[],$7::jsonb[],$8::boolean[]) AS t(event_id,sequence,input_hash,payload,clock_clamped)`,
            [id, p.userId, batch.sessionEpoch, eventIds, sequences, hashes, payloads, clamped, stamp],
          );
        }
        const ended = newEvents.some((e) => e.kind === "session-end");
        await tx.query(
          "UPDATE exam_observation_epochs SET reported_dropped=GREATEST(reported_dropped,$4),lease_until=$5,ended_at=CASE WHEN $6 THEN $7 ELSE ended_at END WHERE resource_id=$1 AND user_id=$2 AND session_epoch=$3",
          [
            id,
            p.userId,
            batch.sessionEpoch,
            batch.reportedDroppedThrough,
            new Date(
              Math.min(
                +subject.expiresAt,
                +stamp + OBSERVATION_LIMITS.leaseSeconds * 1000,
              ),
            ),
            ended,
            stamp,
          ],
        );
        await tx.query(
          "UPDATE exam_observation_subjects SET event_count=event_count+$3 WHERE resource_id=$1 AND user_id=$2",
          [id, p.userId, newEvents.length],
        );
        return { ...ack, ...(await options.afterAppend?.(tx, p, id)) };
      });
    },
    async summary(p: Principal, id: string, ownerId = p.userId) {
      if (ownerId !== p.userId && p.role !== "admin")
        return fail("FORBIDDEN", 403);
      return db.transaction(async (tx) => {
        const owner = { ...p, userId: ownerId, role: "learner" as const };
        const { subject, sourceHash } = await source(tx, owner, id);
        return readSummary(tx, subject, id, ownerId, sourceHash);
      });
    },
    async retire(
      p: Principal,
      input: { limit: number; after?: { resourceId: string; ownerId: string } },
    ) {
      if (p.role !== "admin") return fail("FORBIDDEN", 403);
      if (
        !Number.isInteger(input.limit) ||
        input.limit < 1 ||
        input.limit > 20 ||
        (input.after &&
          (!uuid.test(input.after.resourceId) ||
            !uuid.test(input.after.ownerId)))
      )
        return fail("INVALID_INPUT", 400);
      const cutoff = (
        await db.query<{ cutoff: Date }>(
          "SELECT clock_timestamp()-interval '90 days' AS cutoff",
        )
      ).rows[0]!.cutoff;
      const candidates = (
        await db.query<{ resource_id: string; user_id: string }>(
          `
        SELECT s.resource_id,s.user_id FROM exam_observation_subjects s
        WHERE NOT EXISTS(SELECT 1 FROM exam_observation_retained_summaries r WHERE r.resource_id=s.resource_id AND r.user_id=s.user_id)
        AND EXISTS(SELECT 1 FROM exam_observation_epochs e WHERE e.resource_id=s.resource_id AND e.user_id=s.user_id AND e.started_at<$1)
        AND ($2::uuid IS NULL OR (s.resource_id,s.user_id)>($2::uuid,$3::uuid))
        ORDER BY s.resource_id,s.user_id LIMIT $4`,
          [
            cutoff,
            input.after?.resourceId ?? null,
            input.after?.ownerId ?? null,
            input.limit + 1,
          ],
        )
      ).rows;
      const page = candidates.slice(0, input.limit);
      let retiredCount = 0;
      const hasReviews = !!(
        await db.query<{ name: string | null }>(
          "SELECT to_regclass('exam_observation_reviews') AS name",
        )
      ).rows[0]!.name;
      for (const candidate of page) {
        const retiredOne = await db.transaction(async (tx) => {
          const owner = {
            ...p,
            userId: candidate.user_id,
            role: "learner" as const,
          };
          const { subject, sourceHash } = await source(
            tx,
            owner,
            candidate.resource_id,
          );
          if (!subject.closed || +subject.expiresAt >= +cutoff) return false;
          await locked(tx, owner, candidate.resource_id, sourceHash);
          if (
            await retained(
              tx,
              candidate.resource_id,
              candidate.user_id,
              sourceHash,
            )
          )
            return false;
          if (hasReviews) {
            const review = (
              await tx.query<{ state: string }>(
                "SELECT state FROM exam_observation_reviews WHERE resource_id=$1 AND user_id=$2 FOR SHARE",
                [candidate.resource_id, candidate.user_id],
              )
            ).rows[0];
            if (review && ["open", "appealed"].includes(review.state))
              return false;
          }
          const summary = await readSummary(
            tx,
            subject,
            candidate.resource_id,
            candidate.user_id,
            sourceHash,
          );
          await tx.query(
            "INSERT INTO exam_observation_retained_summaries(resource_id,user_id,source_hash,summary,retained_by,policy) VALUES($1,$2,$3,$4,$5,'raw-90-days-v1')",
            [
              candidate.resource_id,
              candidate.user_id,
              sourceHash,
              JSON.stringify(summary),
              p.userId,
            ],
          );
          await tx.query(
            "DELETE FROM exam_observation_events WHERE resource_id=$1 AND user_id=$2",
            [candidate.resource_id, candidate.user_id],
          );
          await tx.query(
            "DELETE FROM exam_observation_epochs WHERE resource_id=$1 AND user_id=$2",
            [candidate.resource_id, candidate.user_id],
          );
          await tx.query(
            "UPDATE exam_observation_subjects SET current_epoch=NULL WHERE resource_id=$1 AND user_id=$2",
            [candidate.resource_id, candidate.user_id],
          );
          return true;
        });
        if (retiredOne) retiredCount++;
      }
      const last = page.at(-1);
      return {
        examined: page.length,
        retired: retiredCount,
        held: page.length - retiredCount,
        nextCursor:
          candidates.length > input.limit && last
            ? { resourceId: last.resource_id, ownerId: last.user_id }
            : null,
      };
    },
  };
}
