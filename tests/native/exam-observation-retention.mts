import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { openDatabase } from "../../packages/runtime/database.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import {
  createService,
  authorizeRequests,
} from "../../packages/runtime/http.js";
import { registerObservationRoutes } from "../../packages/runtime/observation-http.js";
import { createObservationStore } from "../../packages/runtime/observation-store.js";
import { createObservationReviewStore } from "../../packages/runtime/observation-review.js";

test("native raw retention is server-dated closed-only paged and held by pending review while final timing and grades survive", async () => {
  const url = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5449");
  assert.match(url.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "observation-retention-native",
    postgresUrl: url.href,
  });
  const owner: Principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner",
    },
    admin: Principal = {
      ...{ userId: randomUUID(), sessionId: randomUUID() },
      role: "admin",
    };
  const isCode = (expected: string) => (error: unknown) =>
    error instanceof AppError && error.code === expected;
  try {
    await db.exec(
      "CREATE TABLE fixture_retained_exams(id UUID PRIMARY KEY,user_id UUID NOT NULL,issued_at TIMESTAMPTZ NOT NULL,expires_at TIMESTAMPTZ NOT NULL,closed BOOLEAN NOT NULL,grade INTEGER NOT NULL DEFAULT 17)",
    );
    const observations = await createObservationStore(db, {
      migrationVersion: "retention-fixture-001",
      loadSubject: async (tx, p, id) => {
        const row = (
          await tx.query<{
            issued_at: Date;
            expires_at: Date;
            closed: boolean;
          }>(
            "SELECT * FROM fixture_retained_exams WHERE id=$1 AND user_id=$2 FOR SHARE",
            [id, p.userId],
          )
        ).rows[0];
        if (!row)
          throw new AppError(404, "ATTEMPT_NOT_FOUND", "Owned fixture missing");
        return {
          scope: "lesson-exam",
          questionIds: ["q1"],
          answeredIds: ["q1"],
          issuedAt: row.issued_at,
          expiresAt: row.expires_at,
          closed: row.closed,
        };
      },
    });
    assert.equal(
      typeof observations.retire,
      "function",
      "Expired raw telemetry needs bounded retention and a durable summary tombstone",
    );
    const reviews = await createObservationReviewStore(db, {
      migrationVersion: "retention-review-001",
      observations,
    });
    const eligible = randomUUID(),
      held = randomUUID(),
      active = randomUUID(),
      recent = randomUUID();
    const packets = new Map<
      string,
      {
        sessionEpoch: string;
        reportedDroppedThrough: number;
        events: {
          eventId: string;
          sequence: number;
          kind: string;
          elapsedMs: number;
          questionId?: string;
        }[];
      }
    >();
    for (const id of [eligible, held, active, recent]) {
      const days = id === recent ? 2 : 110;
      await db.query(
        "INSERT INTO fixture_retained_exams(id,user_id,issued_at,expires_at,closed) VALUES($1,$2,clock_timestamp()-make_interval(days=>$3::int),clock_timestamp()-make_interval(days=>$3::int)+interval '10 minutes',$4)",
        [id, owner.userId, days, id !== active],
      );
      const context = await observations.inspect(owner, id),
        epoch = randomUUID();
      await db.query(
        "INSERT INTO exam_observation_subjects(resource_id,user_id,source_hash,current_epoch,event_count) VALUES($1,$2,$3,$4,4)",
        [id, owner.userId, context.sourceHash, epoch],
      );
      await db.query(
        "INSERT INTO exam_observation_epochs(resource_id,user_id,session_epoch,started_at,lease_until,ended_at) VALUES($1,$2,$3,$4::timestamptz+interval '1 second',$4::timestamptz+interval '31 seconds',$4::timestamptz+interval '2.001 seconds')",
        [id, owner.userId, epoch, context.issuedAt],
      );
      const events = [
        { eventId: randomUUID(), sequence: 1, kind: "visible", elapsedMs: 0 },
        {
          eventId: randomUUID(),
          sequence: 2,
          kind: "question-enter",
          elapsedMs: 1,
          questionId: "q1",
        },
        {
          eventId: randomUUID(),
          sequence: 3,
          kind: "question-leave",
          elapsedMs: 1000,
          questionId: "q1",
        },
        {
          eventId: randomUUID(),
          sequence: 4,
          kind: "session-end",
          elapsedMs: 1001,
        },
      ];
      packets.set(id, {
        sessionEpoch: epoch,
        reportedDroppedThrough: 0,
        events,
      });
      for (const event of events) {
        const inputHash = createHash("sha256")
          .update(
            JSON.stringify([
              event.eventId,
              event.sequence,
              event.kind,
              event.elapsedMs,
              event.questionId ?? null,
            ]),
          )
          .digest("hex");
        await db.query(
          "INSERT INTO exam_observation_events(resource_id,user_id,session_epoch,event_id,sequence,input_hash,payload,clock_clamped,received_at) VALUES($1,$2,$3,$4,$5,$6,$7,false,$8)",
          [
            id,
            owner.userId,
            epoch,
            event.eventId,
            event.sequence,
            inputHash,
            JSON.stringify(event),
            context.issuedAt,
          ],
        );
      }
    }
    const before = await observations.summary(owner, eligible);
    assert.equal(before.meanAnswerMs, 999);
    await reviews.open(admin, held, {
      requestId: randomUUID(),
      ownerId: owner.userId,
      note: "Pending explanation must retain its raw event record.",
    });
    await assert.rejects(
      observations.retire(owner, { limit: 2 }),
      isCode("FORBIDDEN"),
    );
    let after: { resourceId: string; ownerId: string } | undefined;
    let retired = 0;
    for (let i = 0; i < 5; i++) {
      const page = await observations.retire(admin, { limit: 2, after });
      assert.ok(page.examined <= 2);
      retired += page.retired;
      if (!page.nextCursor) break;
      after = page.nextCursor;
    }
    assert.equal(retired, 1);
    const summary = await observations.summary(owner, eligible);
    assert.equal(summary.meanAnswerMs, before.meanAnswerMs);
    assert.deepEqual(summary.questions, before.questions);
    assert.equal(summary.rawRetained, false);
    assert.equal(
      (
        await db.query(
          "SELECT retained_by FROM exam_observation_retained_summaries WHERE resource_id=$1",
          [eligible],
        )
      ).rows[0]!.retained_by,
      admin.userId,
    );
    assert.ok(Date.parse(summary.retainedAt!));
    for (const id of [held, active, recent])
      assert.equal(
        (
          await db.query(
            "SELECT count(*)::int AS count FROM exam_observation_events WHERE resource_id=$1",
            [id],
          )
        ).rows[0]!.count,
        4,
      );
    assert.equal(
      (
        await db.query(
          "SELECT count(*)::int AS count FROM exam_observation_events WHERE resource_id=$1",
          [eligible],
        )
      ).rows[0]!.count,
      0,
    );
    await assert.rejects(
      observations.append(owner, eligible, packets.get(eligible)),
      isCode("OBSERVATION_RETAINED"),
    );
    await assert.rejects(
      observations.claim(owner, eligible, randomUUID()),
      isCode("OBSERVATION_RETAINED"),
    );
    await assert.rejects(
      db.query(
        "UPDATE exam_observation_retained_summaries SET summary='{}'::jsonb WHERE resource_id=$1",
        [eligible],
      ),
    );
    await reviews.act(
      admin,
      held,
      {
        requestId: randomUUID(),
        expectedRevision: 1,
        action: "dismiss",
        note: "Closed without any grade or restriction action.",
      },
      owner.userId,
    );
    const concurrent = await Promise.all([
      observations.retire(admin, { limit: 20 }),
      observations.retire(admin, { limit: 20 }),
    ]);
    assert.equal(
      concurrent.reduce((sum, page) => sum + page.retired, 0),
      1,
    );
    assert.equal((await observations.summary(owner, held)).rawRetained, false);
    assert.deepEqual(
      (await db.query("SELECT DISTINCT grade FROM fixture_retained_exams"))
        .rows,
      [{ grade: 17 }],
    );
    await db.query(
      "UPDATE fixture_retained_exams SET expires_at=expires_at+interval '1 second' WHERE id=$1",
      [eligible],
    );
    await assert.rejects(
      observations.summary(owner, eligible),
      isCode("OBSERVATION_CONTEXT_CHANGED"),
    );
    const secret = "retention-http-fixture-secret";
    const app = createService("retention-fixture", db);
    authorizeRequests(app, secret, async (p) => p);
    registerObservationRoutes(app, secret, "/v1/attempts", async () => ({
      ...observations,
      reviews,
    }));
    const headers = (p = admin) => ({
      authorization: `Bearer ${signAssertion(p, secret)}`,
    });
    try {
      const response = await app.inject({
        method: "POST",
        url: "/v1/admin/exam-observation-reviews/retention",
        headers: headers(),
        payload: { limit: 1 },
      });
      assert.equal(
        response.statusCode,
        200,
        "Retention requires an explicit admin-only bounded maintenance route",
      );
      assert.equal(response.headers["cache-control"], "private, no-store");
      assert.ok(response.json().data.examined <= 1);
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/admin/exam-observation-reviews/retention",
            headers: headers(owner),
            payload: { limit: 1 },
          })
        ).statusCode,
        403,
      );
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/admin/exam-observation-reviews/retention",
            headers: headers(),
            payload: { limit: 100 },
          })
        ).statusCode,
        400,
      );
    } finally {
      await app.close();
    }
  } finally {
    await db.close();
  }
});
