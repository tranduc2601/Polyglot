import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import type { ContentLesson } from "../apps/learning/content.js";
import pg from "pg";
import { setTimeout as delay } from "node:timers/promises";

test("placement saves owned versioned answers and finalizes only accepted answers at the server deadline", async () => {
  const db = await openDatabase({
    name: "learner-placement-deadline",
    postgresUrl: process.env.LEARNER_DEADLINE_TEST_URL,
  });
  const secret = "learner-deadline-test-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const userId = randomUUID();
  const headers = (owner = userId) => ({
    authorization: `Bearer ${signAssertion({ userId: owner, sessionId: randomUUID(), role: "learner" }, secret)}`,
  });
  try {
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(),
          payload: { courseId: "en-a1", goals: [] },
        })
      ).statusCode,
      201,
    );
    const issue = (retakeOf?: string) =>
      app.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(),
        payload: { courseId: "en-a1", ...(retakeOf ? { retakeOf } : {}) },
      });
    const attempt = (await issue()).json().data;
    const snapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [attempt.id],
      )
    ).rows[0]!.content;
    const q = snapshot.questions[0]!;
    const accepted = { [q.id]: q.answer };
    const save = (
      answers: Record<string, string>,
      expectedRevision: number,
      owner = userId,
      extra = {},
    ) =>
      app.inject({
        method: "PUT",
        url: `/v1/attempts/${attempt.id}/answers`,
        headers: headers(owner),
        payload: { answers, expectedRevision, ...extra },
      });
    const first = await save(accepted, 0);
    assert.equal(first.statusCode, 200, "Missing owned saved-answer endpoint");
    assert.equal(first.json().data.revision, 1);
    assert.deepEqual(first.json().data.answers, accepted);
    assert.ok(Date.parse(first.json().data.serverTime));
    assert.equal(
      (await save(accepted, 0)).json().data.revision,
      1,
      "Same revision/payload replay cannot duplicate a write",
    );
    assert.equal((await save({ [q.id]: "changed" }, 0)).statusCode, 409);
    assert.equal((await save(accepted, 1, randomUUID())).statusCode, 404);
    assert.equal((await save({ unknown: "answer" }, 1)).statusCode, 400);
    assert.equal(
      (await save(accepted, 1, userId, { serverTime: "2099-01-01" }))
        .statusCode,
      400,
    );
    const finish = () =>
      app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/finish`,
        headers: headers(),
        payload: {},
      });
    assert.equal(
      (await finish()).statusCode,
      409,
      "Deadline finalization cannot close an active placement early",
    );
    const resumed = (await issue()).json().data;
    assert.equal(resumed.id, attempt.id);
    assert.deepEqual(resumed.savedAnswers, accepted);
    assert.equal(resumed.answerRevision, 1);
    for (const question of resumed.questions) {
      assert.equal(question.answer, undefined);
      assert.equal(question.feedback, undefined);
    }
    await db.query(
      "UPDATE learning_attempts SET expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
      [attempt.id],
    );
    assert.equal(
      (await issue()).json().data.id,
      attempt.id,
      "Reload must resume expiry, not silently issue a new clock",
    );
    assert.equal(
      (
        await save(
          Object.fromEntries(snapshot.questions.map((q) => [q.id, q.answer])),
          1,
        )
      ).statusCode,
      409,
      "New answers after expiry cannot improve the result",
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: `/v1/attempts/${attempt.id}/submit`,
          headers: headers(),
          payload: { answers: accepted },
        })
      ).statusCode,
      409,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: `/v1/attempts/${attempt.id}/finish`,
          headers: headers(),
          payload: {
            answers: Object.fromEntries(
              snapshot.questions.map((q) => [q.id, q.answer]),
            ),
          },
        })
      ).statusCode,
      400,
    );
    const results = await Promise.all([finish(), finish(), finish()]);
    for (const result of results) {
      assert.equal(result.statusCode, 200);
      assert.equal(result.json().data.correct, 1);
      assert.equal(result.json().data.total, snapshot.questions.length);
      assert.equal(result.json().data.outcome, "deadline");
    }
    assert.equal(
      (
        await db.query("SELECT * FROM learning_results WHERE attempt_id=$1", [
          attempt.id,
        ])
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query("SELECT * FROM activity_events WHERE attempt_id=$1", [
          attempt.id,
        ])
      ).rows.length,
      0,
      "Placement must not grant lesson/streak credit",
    );
    assert.equal((await save(accepted, 1)).statusCode, 409);
    const enrollmentBefore = (
      await app.inject({
        method: "GET",
        url: "/v1/enrollments",
        headers: headers(),
      })
    ).json().data;
    for (let reload = 0; reload < 2; reload++) {
      const recovered = (await issue()).json().data;
      assert.equal(
        recovered.id,
        attempt.id,
        "Refresh after completion or a lost finish response must recover the result",
      );
      assert.deepEqual(recovered.result, results[0]!.json().data);
    }
    assert.equal(
      (
        await db.query("SELECT id FROM learning_attempts WHERE user_id=$1", [
          userId,
        ])
      ).rows.length,
      1,
    );
    assert.deepEqual(
      (
        await app.inject({
          method: "GET",
          url: "/v1/enrollments",
          headers: headers(),
        })
      ).json().data,
      enrollmentBefore,
    );
    const retaken = (await issue(attempt.id)).json().data;
    assert.notEqual(
      retaken.id,
      attempt.id,
      "A new attempt needs an explicit retake",
    );
    assert.equal(
      (await issue(attempt.id)).json().data.id,
      retaken.id,
      "Replaying retake cannot create another attempt",
    );
    if (process.env.LEARNER_DEADLINE_TEST_URL) {
      const next = (await issue()).json().data;
      const blocker = new pg.Client({
        connectionString: process.env.LEARNER_DEADLINE_TEST_URL,
      });
      await blocker.connect();
      try {
        await blocker.query("BEGIN");
        await blocker.query(
          "SELECT id FROM learning_attempts WHERE id=$1 FOR UPDATE",
          [next.id],
        );
        await blocker.query(
          "UPDATE learning_attempts SET expires_at=clock_timestamp()+interval '1 second' WHERE id=$1",
          [next.id],
        );
        const pending = app.inject({
          method: "PUT",
          url: `/v1/attempts/${next.id}/answers`,
          headers: headers(),
          payload: {
            answers: { [next.questions[0].id]: "late write" },
            expectedRevision: 0,
          },
        });
        // Start injection while the row is locked, before the DB deadline.
        const response = pending.then((reply) => reply);
        await delay(150);
        assert.equal(
          (
            await blocker.query(
              "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock' AND query LIKE 'SELECT * FROM learning_attempts WHERE id=%') AS blocked",
            )
          ).rows[0].blocked,
          true,
        );
        await delay(1000);
        await blocker.query("COMMIT");
        assert.equal(
          (await response).statusCode,
          409,
          "A transaction started before expiry must not save after waiting past the deadline",
        );
        const row = (
          await db.query<{
            saved_answers: Record<string, string>;
            answer_revision: number;
          }>(
            "SELECT saved_answers,answer_revision FROM learning_attempts WHERE id=$1",
            [next.id],
          )
        ).rows[0]!;
        assert.deepEqual(row.saved_answers, {});
        assert.equal(row.answer_revision, 0);
      } finally {
        await blocker.query("ROLLBACK");
        await blocker.end();
      }
    }
  } finally {
    await app.close();
    await db.close();
  }
});
