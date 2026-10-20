import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../../packages/runtime/database.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import { createLearningApp } from "../../apps/learning/app.js";
import { createLearningRepository } from "../../apps/learning/repository.js";
import { createLearningObservations } from "../../apps/learning/exam-observations.js";
import { publishFixtureCurriculum } from "../fixtures/curriculum-head.js";
import { lessons } from "../../apps/learning/content.js";

test("native manual observation review preserves ownership immutable retries appeal and grade independence", async () => {
  const module =
    await import("../../packages/runtime/observation-review.js").catch(
      () => null,
    );
  assert.equal(
    typeof module?.createObservationReviewStore,
    "function",
    "Manual review and learner explanation must be service-local and durable",
  );
  const url = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5449");
  assert.match(url.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "observation-review-native",
    postgresUrl: url.href,
  });
  const owner: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  const admin: Principal = { ...owner, userId: randomUUID(), role: "admin" },
    stranger = { ...owner, userId: randomUUID() };
  const isCode = (expected: string) => (error: unknown) =>
    error instanceof AppError && error.code === expected;
  try {
    const learning = await createLearningRepository(db);
    await publishFixtureCurriculum(
      db,
      "en-a1",
      lessons.filter((l) => l.courseId === "en-a1"),
    );
    await learning.enroll(owner, { courseId: "en-a1", goals: [] });
    const attempt = await learning.issuePlacement(owner, "en-a1");
    const observations = await createLearningObservations(db);
    const reviews = await module!.createObservationReviewStore(db, {
      migrationVersion: "learning-observation-review-001",
      observations,
    });
    const requestId = randomUUID(),
      input = {
        requestId,
        ownerId: owner.userId,
        note: "Please explain the interrupted timing record.",
      };
    await assert.rejects(
      reviews.open(owner, attempt.id, input),
      isCode("FORBIDDEN"),
    );
    await assert.rejects(
      reviews.open({ ...admin, role: "editor" }, attempt.id, input),
      isCode("FORBIDDEN"),
    );
    await assert.rejects(
      reviews.open(admin, attempt.id, input),
      isCode("REVIEW_REQUIRES_CLOSED"),
    );
    const epoch = randomUUID();
    await observations.claim(owner, attempt.id, epoch);
    await observations.append(owner, attempt.id, {
      sessionEpoch: epoch,
      reportedDroppedThrough: 0,
      events: [
        { eventId: randomUUID(), sequence: 1, kind: "visible", elapsedMs: 0 },
      ],
    });
    const grade = await learning.submit(owner, attempt.id, {});
    const opened = await reviews.open(admin, attempt.id, input);
    assert.equal(opened.case.revision, 1);
    assert.equal(opened.case.state, "open");
    assert.deepEqual(await reviews.open(admin, attempt.id, input), opened);
    await assert.rejects(
      reviews.open(admin, attempt.id, { ...input, note: "Different reason" }),
      isCode("IDEMPOTENCY_CONFLICT"),
    );
    await assert.rejects(
      reviews.get(stranger, attempt.id, owner.userId),
      isCode("FORBIDDEN"),
    );
    await assert.rejects(
      reviews.get(stranger, attempt.id),
      isCode("ATTEMPT_NOT_FOUND"),
    );
    const explanation = {
      requestId: randomUUID(),
      expectedRevision: 1,
      action: "explain" as const,
      note: "A permission prompt appeared; my answers were not lost.",
    };
    const explained = await reviews.act(owner, attempt.id, explanation);
    assert.equal(explained.case.state, "appealed");
    assert.equal(explained.case.revision, 2);
    assert.deepEqual(
      await reviews.act(owner, attempt.id, explanation),
      explained,
    );
    await assert.rejects(
      reviews.act(owner, attempt.id, {
        ...explanation,
        requestId: randomUUID(),
        action: "dismiss",
      }),
      isCode("FORBIDDEN"),
    );
    const outcomes = await Promise.allSettled([
      reviews.act(
        admin,
        attempt.id,
        {
          requestId: randomUUID(),
          expectedRevision: 2,
          action: "dismiss",
          note: "Insufficient evidence; no action is needed.",
        },
        owner.userId,
      ),
      reviews.act(
        admin,
        attempt.id,
        {
          requestId: randomUUID(),
          expectedRevision: 2,
          action: "clarify",
          note: "The learner explained the interruption.",
        },
        owner.userId,
      ),
    ]);
    assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
    assert.equal(
      outcomes.filter(
        (o) => o.status === "rejected" && isCode("REVIEW_CHANGED")(o.reason),
      ).length,
      1,
    );
    const view = await reviews.get(owner, attempt.id);
    assert.equal(view!.case.revision, 3);
    assert.equal(view!.actions.length, 3);
    assert.ok(view!.actions.some((a) => a.note === explanation.note));
    assert.deepEqual(
      (
        await db.query(
          "SELECT result FROM learning_results WHERE attempt_id=$1",
          [attempt.id],
        )
      ).rows[0]!.result,
      grade,
    );
    await assert.rejects(
      db.query(
        "UPDATE exam_observation_review_actions SET note='changed' WHERE resource_id=$1",
        [attempt.id],
      ),
    );
    assert.equal((await reviews.queue(admin)).length, 1);
    await assert.rejects(reviews.queue(owner), isCode("FORBIDDEN"));
    const targets: string[] = [];
    let previousId = attempt.id;
    for (let i = 0; i < 2; i++) {
      const next = await learning.issuePlacement(owner, "en-a1", previousId);
      await observations.claim(owner, next.id, randomUUID());
      await learning.submit(owner, next.id, {});
      targets.push(next.id);
      previousId = next.id;
    }
    await db.exec(`CREATE FUNCTION fixture_review_receipt_delay() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_sleep(0.1); RETURN NEW; END $$;
      CREATE TRIGGER fixture_delay BEFORE INSERT ON exam_observation_review_actions FOR EACH ROW EXECUTE FUNCTION fixture_review_receipt_delay();`);
    const reusedRequest = randomUUID();
    const competing = await Promise.allSettled(
      targets.map((id) =>
        reviews.open(admin, id, {
          requestId: reusedRequest,
          ownerId: owner.userId,
          note: "Same request accidentally sent for different exams.",
        }),
      ),
    );
    assert.equal(
      competing.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(
      competing.filter(
        (result) =>
          result.status === "rejected" &&
          isCode("IDEMPOTENCY_CONFLICT")(result.reason),
      ).length,
      1,
      "Concurrent UUID reuse must return an owned conflict rather than an internal SQL error or two cases",
    );
    const secret = "observation-review-http-fixture-secret";
    const app = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      courseCheckpoints: { enabled: false },
    });
    const headers = (p = owner) => ({
      authorization: `Bearer ${signAssertion(p, secret)}`,
    });
    try {
      const read = await app.inject({
        url: `/v1/attempts/${attempt.id}/observation-review`,
        headers: headers(),
      });
      assert.equal(
        read.statusCode,
        200,
        "Learners need an owned review and explanation route",
      );
      assert.equal(read.headers["cache-control"], "private, no-store");
      assert.equal(read.json().data.case.revision, 3);
      assert.equal(
        (
          await app.inject({
            url: `/v1/attempts/${attempt.id}/observation-review?ownerId=${owner.userId}`,
            headers: headers(stranger),
          })
        ).statusCode,
        403,
      );
      const appeal = await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/observation-review/actions`,
        headers: headers(),
        payload: {
          requestId: randomUUID(),
          expectedRevision: 3,
          action: "explain",
          note: "Please reconsider with this additional explanation.",
        },
      });
      assert.equal(appeal.statusCode, 200);
      assert.equal(appeal.json().data.case.state, "appealed");
      assert.equal(
        (
          await app.inject({
            url: "/v1/admin/exam-observation-reviews",
            headers: headers(),
          })
        ).statusCode,
        403,
      );
      const queue = await app.inject({
        url: "/v1/admin/exam-observation-reviews",
        headers: headers(admin),
      });
      assert.equal(queue.statusCode, 200);
      assert.equal(queue.headers["cache-control"], "private, no-store");
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: `/v1/attempts/${attempt.id}/observation-review/actions`,
            headers: headers(),
            payload: {
              requestId: randomUUID(),
              expectedRevision: 4,
              action: "explain",
              note: "text",
              clipboard: "private",
            },
          })
        ).statusCode,
        400,
      );
    } finally {
      await app.close();
    }
    await assert.rejects(
      db.query(
        "UPDATE exam_observation_reviews SET summary='{}'::jsonb WHERE resource_id=$1",
        [attempt.id],
      ),
      "The reviewed summary must remain bound to the original case",
    );
    const winner = competing.find((result) => result.status === "fulfilled")!;
    assert.equal(winner.status, "fulfilled");
    if (winner.status === "fulfilled") {
      const id = winner.value.case.resourceId;
      for (let revision = 1; revision < 15; revision++)
        await reviews.act(owner, id, {
          requestId: randomUUID(),
          expectedRevision: revision,
          action: "explain",
          note: "An additional bounded explanation.",
        });
      await assert.rejects(
        reviews.act(owner, id, {
          requestId: randomUUID(),
          expectedRevision: 15,
          action: "explain",
          note: "One too many actions.",
        }),
        isCode("REVIEW_LIMIT"),
      );
      await reviews.act(
        admin,
        id,
        {
          requestId: randomUUID(),
          expectedRevision: 15,
          action: "dismiss",
          note: "The final slot remains available to close the case.",
        },
        owner.userId,
      );
      assert.equal((await reviews.get(owner, id))!.actions.length, 16);
    }
    await db.query(
      "UPDATE learning_attempts SET expires_at=expires_at+interval '1 second' WHERE id=$1",
      [attempt.id],
    );
    await assert.rejects(
      reviews.get(owner, attempt.id),
      isCode("OBSERVATION_CONTEXT_CHANGED"),
      "A historical case cannot silently be rebound to a changed examination source",
    );
  } finally {
    await db.close();
  }
});
