import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { lessons, type ContentLesson } from "../apps/learning/content.js";
import type { CheckpointForm } from "../apps/learning/checkpoint-form.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  checkpointMediaFixture,
  cleanupCheckpointMedia,
} from "./fixtures/checkpoint-media.js";

test("checkpoint HTTP: gated activation, authenticated scoped protocol and recovery through an updated paused node", async () => {
  const db = await openDatabase({ name: "checkpoint-http-source" });
  const units = lessons.filter((l) => l.courseId === "en-everyday");
  const media = await checkpointMediaFixture(units);
  const secret = "checkpoint-http-fixture-secret-32chars";
  const owner = randomUUID();
  const headers = (userId = owner) => ({
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  });
  const start = (enabled: boolean) =>
    createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      courseCheckpoints: { enabled, publicRoot: media.root },
    });
  const paused = await start(false);
  let enabled: Awaited<ReturnType<typeof start>> | undefined;
  try {
    const releaseId = await publishFixtureCurriculum(db, "en-everyday", units);
    assert.equal(
      (
        await paused.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(),
          payload: { courseId: "en-everyday", goals: [] },
        })
      ).statusCode,
      201,
    );
    const placement = (
      await paused.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(),
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    const placementSnapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [placement.id],
      )
    ).rows[0]!.content;
    assert.equal(
      (
        await paused.inject({
          method: "POST",
          url: `/v1/attempts/${placement.id}/submit`,
          headers: headers(),
          payload: {
            answers: Object.fromEntries(
              placementSnapshot.questions.map((q) => [q.id, q.answer]),
            ),
          },
        })
      ).statusCode,
      200,
    );
    await db.query(
      "UPDATE enrollments SET completed_lessons=$2 WHERE user_id=$1",
      [
        owner,
        JSON.stringify([
          ...units.slice(0, 13).map((l) => l.id),
          units[0]!.id,
          "optional-not-required",
        ]),
      ],
    );
    const before = await paused.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/checkpoint/eligibility",
      headers: headers(),
    });
    assert.equal(before.statusCode, 503);
    assert.equal(before.json().error.code, "CHECKPOINTS_UNAVAILABLE");
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version='learning-010'",
        )
      ).rows.length,
      0,
      "Disabled startup cannot apply010duringP07",
    );
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: "/v1/courses/en-everyday",
          headers: headers(),
        })
      ).json().data.checkpointAvailable,
      false,
    );

    enabled = await start(true);
    const getEligibility = () =>
      enabled!.inject({
        method: "GET",
        url: "/v1/courses/en-everyday/checkpoint/eligibility",
        headers: headers(),
      });
    assert.equal((await getEligibility()).json().data.completed, 13);
    const ineligible = await enabled.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: {
        requestId: randomUUID(),
        releaseId,
        previewId: "0".repeat(64),
      },
    });
    assert.equal(ineligible.statusCode, 409);
    assert.equal(ineligible.json().error.code, "CHECKPOINT_INELIGIBLE");
    await db.query(
      "UPDATE enrollments SET completed_lessons=$2 WHERE user_id=$1",
      [owner, JSON.stringify(units.slice(0, 14).map((l) => l.id))],
    );
    const eligibility = await getEligibility();
    assert.equal(eligibility.statusCode, 200);
    assert.equal(eligibility.headers["cache-control"], "private, no-store");
    const ready = eligibility.json().data;
    assert.equal(ready.eligible, true);
    const input = {
      requestId: randomUUID(),
      releaseId,
      previewId: ready.preview.id,
      mode: "exam",
    };
    assert.equal(
      (
        await enabled.inject({
          method: "POST",
          url: "/v1/courses/en-everyday/checkpoint/attempts",
          headers: headers(),
          payload: { ...input, eligible: true, serverTime: "2099-01-01" },
        })
      ).statusCode,
      400,
    );
    const issued = await enabled.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: input,
    });
    assert.equal(issued.statusCode, 201);
    const attempt = issued.json().data;
    assert.equal(attempt.scope, "course-checkpoint");
    assert.equal(attempt.questions.length, 20);
    assert.ok(!("lessonId" in attempt));
    assert.ok(
      attempt.questions.every(
        (q: Record<string, unknown>) => !("answer" in q) && !("feedback" in q),
      ),
    );
    const activeUrl =
      "/v1/attempts/active?scope=course-checkpoint&courseId=en-everyday";
    const active = await enabled.inject({
      method: "GET",
      url: activeUrl,
      headers: headers(),
    });
    assert.equal(active.statusCode, 200);
    assert.equal(active.json().data.id, attempt.id);
    assert.equal(active.headers["cache-control"], "private, no-store");
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: "/v1/attempts/active?courseId=en-everyday",
          headers: headers(),
        })
      ).json().data,
      null,
      "Legacy query still means placement",
    );
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: "/v1/attempts/active?scope=course-checkpoint",
          headers: headers(),
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: `/v1/attempts/${attempt.id}`,
          headers: headers(randomUUID()),
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: "/v1/learning-policy",
          headers: headers(),
        })
      ).json().data.examActive,
      true,
    );

    // This app started before010. Updated paused nodes must discover its read/settlement protocol.
    const resumed = await paused.inject({
      method: "GET",
      url: activeUrl,
      headers: headers(),
    });
    assert.equal(resumed.statusCode, 200);
    assert.equal(resumed.json().data.id, attempt.id);
    const pausedEligibility = await paused.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/checkpoint/eligibility",
      headers: headers(),
    });
    assert.ok(
      pausedEligibility.json().data.blockers.includes("assessment-paused"),
    );
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: "/v1/courses/en-everyday",
          headers: headers(),
        })
      ).json().data.checkpointAvailable,
      true,
      "Paused migrated nodes keep the learner recovery entry visible",
    );
    const snapshot = (
      await db.query<{ content: { form: CheckpointForm } }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [attempt.id],
      )
    ).rows[0]!.content;
    const answers = Object.fromEntries(
      snapshot.form.questions.slice(0, 14).map((q) => [q.id, q.answer]),
    );
    const saved = await paused.inject({
      method: "PUT",
      url: `/v1/attempts/${attempt.id}/answers`,
      headers: headers(),
      payload: { answers, expectedRevision: 0 },
    });
    assert.equal(saved.statusCode, 200);
    const restored = await paused.inject({
      method: "GET",
      url: `/v1/attempts/${attempt.id}`,
      headers: headers(),
    });
    assert.deepEqual(restored.json().data.savedAnswers, answers);
    const submitted = await paused.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/submit`,
      headers: headers(),
      payload: { answers },
    });
    assert.equal(submitted.statusCode, 200);
    const result = submitted.json().data;
    assert.equal(result.score, 70);
    assert.equal(result.checkpoint.grant.targetCourseId, "en-a1");
    assert.deepEqual(
      (
        await paused.inject({
          method: "POST",
          url: `/v1/attempts/${attempt.id}/submit`,
          headers: headers(),
          payload: { answers },
        })
      ).json().data,
      result,
    );
    const newWhilePaused = await paused.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: { ...input, requestId: randomUUID(), retakeOf: attempt.id },
    });
    assert.equal(newWhilePaused.statusCode, 503);
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: `/v1/attempts/${attempt.id}`,
          headers: headers(),
        })
      ).json().data.result.score,
      70,
    );
    const profile = await paused.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/skill-profile",
      headers: headers(),
    });
    assert.equal(profile.statusCode, 200);
    assert.equal(profile.json().data.formal.attemptId, attempt.id);
    assert.equal(profile.headers["cache-control"], "private, no-store");
    const history = (
      await paused.inject({
        method: "GET",
        url: "/v1/history",
        headers: headers(),
      })
    ).json().data;
    const record = history.find((r: { id: string }) => r.id === attempt.id);
    assert.equal(record.scope, "course-checkpoint");
    assert.ok(record.title.vi);
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: "/v1/learning-policy",
          headers: headers(),
        })
      ).json().data.examActive,
      false,
    );
  } finally {
    if (enabled) await enabled.close();
    await paused.close();
    await db.close();
    await cleanupCheckpointMedia(media.root);
  }
});
