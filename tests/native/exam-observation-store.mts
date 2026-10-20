import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import type { Principal } from "../../packages/runtime/security.js";

test("native observation store: owner scope, single writer, durable replay, global quotas and partial timing remain independent of grading", async (t) => {
  const module =
    await import("../../packages/runtime/observation-store.js").catch(
      () => null,
    );
  assert.equal(
    typeof module?.createObservationStore,
    "function",
    "Durable service-local observation storage is required",
  );
  const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(target.hostname, "127.0.0.1");
  assert.equal(target.port, "5449");
  assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "exam-observation-native",
    postgresUrl: target.href,
  });
  const owner: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  const stranger: Principal = { ...owner, userId: randomUUID() };
  const resourceId = randomUUID();
  const code = (expected: string) => (error: unknown) =>
    error instanceof AppError && error.code === expected;
  try {
    await db.exec(
      "CREATE TABLE fixture_exam_subjects(id UUID PRIMARY KEY,user_id UUID NOT NULL,issued_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),expires_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()+interval '10 minutes',closed BOOLEAN NOT NULL DEFAULT false,grade INTEGER NOT NULL DEFAULT 17)",
    );
    await db.query(
      "INSERT INTO fixture_exam_subjects(id,user_id) VALUES($1,$2)",
      [resourceId, owner.userId],
    );
    const store = await module!.createObservationStore(db, {
      migrationVersion: "observation-fixture-001",
      loadSubject: async (tx, p, id) => {
        const row = (
          await tx.query<{
            issued_at: Date;
            expires_at: Date;
            closed: boolean;
          }>(
            "SELECT issued_at,expires_at,closed FROM fixture_exam_subjects WHERE id=$1 AND user_id=$2 FOR SHARE",
            [id, p.userId],
          )
        ).rows[0];
        if (!row)
          throw new AppError(404, "ATTEMPT_NOT_FOUND", "Fixture owner denied");
        return {
          scope: "course-checkpoint",
          questionIds: ["q1", "q2"],
          answeredIds: ["q1"],
          issuedAt: row.issued_at,
          expiresAt: row.expires_at,
          closed: row.closed,
        };
      },
    });
    const epochs = [randomUUID(), randomUUID()];
    let winner!: string;
    await t.test(
      "only one of two concurrent tabs claims the live writer; another learner cannot claim or read",
      async () => {
        const result = await Promise.allSettled(
          epochs.map((epoch) => store.claim(owner, resourceId, epoch)),
        );
        assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
        const success = result.findIndex((r) => r.status === "fulfilled");
        winner = epochs[success]!;
        const rejected = result[1 - success]!;
        assert.ok(rejected.status === "rejected");
        assert.equal(rejected.reason.code, "OBSERVATION_WRITER_BUSY");
        assert.equal(
          (await store.claim(owner, resourceId, winner)).sessionEpoch,
          winner,
        );
        await assert.rejects(
          store.claim(stranger, resourceId, randomUUID()),
          code("ATTEMPT_NOT_FOUND"),
        );
        await assert.rejects(
          store.summary(stranger, resourceId),
          code("ATTEMPT_NOT_FOUND"),
        );
        await assert.rejects(
          store.summary(stranger, resourceId, owner.userId),
          code("FORBIDDEN"),
        );
      },
    );
    const eventId = randomUUID();
    const first = {
      eventId,
      sequence: 1,
      kind: "visible" as const,
      elapsedMs: 0,
    };
    await t.test(
      "concurrent same-payload retries commit once, conflicts409, unknown question/private fields400",
      async () => {
        const batch = {
          sessionEpoch: winner,
          events: [first],
          reportedDroppedThrough: 0,
        };
        const saved = await Promise.all([
          store.append(owner, resourceId, batch),
          store.append(owner, resourceId, batch),
        ]);
        assert.deepEqual(saved[0], saved[1]);
        assert.equal((await store.summary(owner, resourceId)).eventCount, 1);
        await assert.rejects(
          store.append(owner, resourceId, {
            ...batch,
            events: [{ ...first, elapsedMs: 20 }],
          }),
          code("OBSERVATION_CONFLICT"),
        );
        await assert.rejects(
          store.append(owner, resourceId, {
            ...batch,
            events: [
              {
                ...first,
                eventId: randomUUID(),
                sequence: 2,
                kind: "question-enter",
                questionId: "foreign-question",
              },
            ],
          }),
          code("INVALID_OBSERVATION"),
        );
        await assert.rejects(
          store.append(owner, resourceId, {
            ...batch,
            answer: "must not persist",
          }),
          code("INVALID_OBSERVATION"),
        );
      },
    );
    await t.test(
      "accepted elapsed is clamped at ingestion, later walltime cannot turn a fake future timestamp into a reliable interval",
      async () => {
        const batch = {
          sessionEpoch: winner,
          events: [
            {
              eventId: randomUUID(),
              sequence: 2,
              kind: "question-enter" as const,
              questionId: "q1",
              elapsedMs: 50000,
            },
            {
              eventId: randomUUID(),
              sequence: 3,
              kind: "question-leave" as const,
              questionId: "q1",
              elapsedMs: 50001,
            },
          ],
          reportedDroppedThrough: 2,
        };
        await store.append(owner, resourceId, batch);
        await store.append(owner, resourceId, batch);
        const summary = await store.summary(owner, resourceId);
        assert.equal(summary.droppedEvents, 2);
        assert.ok(summary.flags.includes("clock-clamped"));
        assert.equal(summary.quality, "partial");
        assert.equal(summary.meanAnswerMs, null);
        assert.ok(summary.activeVisibleMs < 50000);
      },
    );
    await t.test(
      "close and expiry permit exact stored replay but never new data or a new deadline",
      async () => {
        await db.query(
          "UPDATE fixture_exam_subjects SET closed=true WHERE id=$1",
          [resourceId],
        );
        await store.append(owner, resourceId, {
          sessionEpoch: winner,
          events: [first],
          reportedDroppedThrough: 2,
        });
        await assert.rejects(
          store.append(owner, resourceId, {
            sessionEpoch: winner,
            events: [{ ...first, eventId: randomUUID(), sequence: 4 }],
            reportedDroppedThrough: 2,
          }),
          code("OBSERVATION_CLOSED"),
        );
        await assert.rejects(
          store.claim(owner, resourceId, randomUUID()),
          code("OBSERVATION_CLOSED"),
        );
        assert.equal(
          (
            await db.query(
              "SELECT grade FROM fixture_exam_subjects WHERE id=$1",
              [resourceId],
            )
          ).rows[0]!.grade,
          17,
        );
        const admin = { ...stranger, role: "admin" as const };
        assert.equal(
          (await store.summary(admin, resourceId, owner.userId)).eventCount,
          3,
        );
      },
    );
    await t.test(
      "256event ceiling is per owned attempt across all epochs; exact retries consume no new quota",
      async () => {
        const id = randomUUID(),
          epoch = randomUUID();
        await db.query(
          "INSERT INTO fixture_exam_subjects(id,user_id) VALUES($1,$2)",
          [id, owner.userId],
        );
        await store.claim(owner, id, epoch);
        const events = Array.from({ length: 256 }, (_, index) => ({
          eventId: randomUUID(),
          sequence: index + 1,
          kind:
            index === 255 ? ("session-end" as const) : ("heartbeat" as const),
          elapsedMs: 0,
        }));
        for (let i = 0; i < events.length; i += 20)
          await store.append(owner, id, {
            sessionEpoch: epoch,
            events: events.slice(i, i + 20),
            reportedDroppedThrough: 0,
          });
        await store.append(owner, id, {
          sessionEpoch: epoch,
          events: events.slice(-16),
          reportedDroppedThrough: 0,
        });
        assert.equal((await store.summary(owner, id)).eventCount, 256);
        const anotherEpoch = randomUUID();
        await store.claim(owner, id, anotherEpoch);
        await assert.rejects(
          store.append(owner, id, {
            sessionEpoch: anotherEpoch,
            events: [{ ...first, eventId: randomUUID() }],
            reportedDroppedThrough: 0,
          }),
          code("OBSERVATION_LIMIT"),
        );
      },
    );
    await t.test(
      "expired writer can be replaced, old writer cannot append and empty writer epochs remain globally bounded",
      async () => {
        const id = randomUUID();
        await db.query(
          "INSERT INTO fixture_exam_subjects(id,user_id) VALUES($1,$2)",
          [id, owner.userId],
        );
        const oldEpoch = randomUUID();
        await store.claim(owner, id, oldEpoch);
        await store.append(owner, id, {
          sessionEpoch: oldEpoch,
          events: [first],
          reportedDroppedThrough: 0,
        });
        // Advance only the fresh fixture's lease deadline to its issued start, without altering any learner attempt or clock.
        await db.query(
          "UPDATE exam_observation_epochs SET lease_until=started_at WHERE resource_id=$1 AND user_id=$2",
          [id, owner.userId],
        );
        const next = randomUUID();
        await store.claim(owner, id, next);
        await assert.rejects(
          store.append(owner, id, {
            sessionEpoch: oldEpoch,
            events: [{ ...first, eventId: randomUUID(), sequence: 2 }],
            reportedDroppedThrough: 0,
          }),
          code("OBSERVATION_EPOCH_ENDED"),
        );
        await store.append(owner, id, {
          sessionEpoch: oldEpoch,
          events: [first],
          reportedDroppedThrough: 0,
        });
        assert.ok(
          (await store.summary(owner, id)).flags.includes("writer-takeover"),
        );
        for (let i = 2; i < 16; i++) {
          await db.query(
            "UPDATE exam_observation_epochs SET lease_until=started_at WHERE resource_id=$1 AND user_id=$2 AND ended_at IS NULL",
            [id, owner.userId],
          );
          await store.claim(owner, id, randomUUID());
        }
        await db.query(
          "UPDATE exam_observation_epochs SET lease_until=started_at WHERE resource_id=$1 AND user_id=$2 AND ended_at IS NULL",
          [id, owner.userId],
        );
        await assert.rejects(
          store.claim(owner, id, randomUUID()),
          code("OBSERVATION_LIMIT"),
        );
        assert.equal(
          Number(
            (
              await db.query(
                "SELECT count(*) AS count FROM exam_observation_epochs WHERE resource_id=$1 AND user_id=$2",
                [id, owner.userId],
              )
            ).rows[0]!.count,
          ),
          16,
        );
      },
    );
    await t.test(
      "actual resource deadline rejects new observations while earlier accepted payload replay stays available",
      async () => {
        const id = randomUUID(),
          epoch = randomUUID();
        await db.query(
          "INSERT INTO fixture_exam_subjects(id,user_id,expires_at) VALUES($1,$2,clock_timestamp()+interval '400 milliseconds')",
          [id, owner.userId],
        );
        await store.claim(owner, id, epoch);
        const batch = {
          sessionEpoch: epoch,
          events: [first],
          reportedDroppedThrough: 0,
        };
        await store.append(owner, id, batch);
        await db.query("SELECT pg_sleep(0.5)");
        await store.append(owner, id, batch);
        await assert.rejects(
          store.append(owner, id, {
            ...batch,
            events: [{ ...first, eventId: randomUUID(), sequence: 2 }],
          }),
          code("OBSERVATION_CLOSED"),
        );
        await assert.rejects(
          store.claim(owner, id, randomUUID()),
          code("OBSERVATION_CLOSED"),
        );
        assert.equal((await store.summary(owner, id)).eventCount, 1);
      },
    );
    await t.test(
      "reordered batches can fill a missing sequence before closing without double-counting or leaking another question",
      async () => {
        const id = randomUUID(),
          epoch = randomUUID();
        await db.query(
          "INSERT INTO fixture_exam_subjects(id,user_id) VALUES($1,$2)",
          [id, owner.userId],
        );
        await store.claim(owner, id, epoch);
        const enter = {
          eventId: randomUUID(),
          sequence: 2,
          kind: "question-enter" as const,
          questionId: "q1",
          elapsedMs: 0,
        };
        const leave = {
          eventId: randomUUID(),
          sequence: 3,
          kind: "question-leave" as const,
          questionId: "q1",
          elapsedMs: 0,
        };
        await store.append(owner, id, {
          sessionEpoch: epoch,
          events: [first, leave],
          reportedDroppedThrough: 0,
        });
        assert.equal((await store.summary(owner, id)).meanAnswerMs, null);
        await store.append(owner, id, {
          sessionEpoch: epoch,
          events: [
            enter,
            {
              eventId: randomUUID(),
              sequence: 4,
              kind: "session-end",
              elapsedMs: 0,
            },
          ],
          reportedDroppedThrough: 0,
        });
        const summary = await store.summary(owner, id);
        assert.equal(summary.eventCount, 4);
        assert.equal(summary.meanAnswerMs, 0);
        assert.deepEqual(summary.questions[1], {
          questionId: "q2",
          activeMs: null,
          reliable: false,
        });
        assert.equal(summary.quality, "observed-estimate");
      },
    );
  } finally {
    await db.close();
  }
});
