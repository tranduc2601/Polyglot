import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { signAssertion } from "../packages/runtime/security.js";

test("curriculum upgrade HTTP: preview and history are private; clients cannot submit credit lists or stale invalid revisions", async () => {
  const db = await openDatabase({ name: "curriculum-upgrade-http" }),
    secret = "curriculum-upgrade-http-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const p = {
    userId: randomUUID(),
    role: "learner" as const,
    sessionId: randomUUID(),
  };
  const headers = { authorization: `Bearer ${signAssertion(p, secret)}` };
  const foreign = {
    authorization: `Bearer ${signAssertion({ ...p, userId: randomUUID() }, secret)}`,
  };
  try {
    const enrollment = (
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId: "en-a1", goals: [] },
      })
    ).json().data;
    const url = `/v1/enrollments/${enrollment.id}/curriculum-upgrade`;
    const preview = await app.inject({ url, headers });
    assert.equal(preview.statusCode, 200);
    assert.equal(preview.json().data.canUpgrade, false);
    assert.equal(preview.json().data.currentRelease.id, enrollment.releaseId);
    assert.equal(preview.json().data.enrollmentRevision, 1);
    assert.match(preview.headers["cache-control"] ?? "", /no-store/);
    const command = {
      requestId: randomUUID(),
      fromReleaseId: enrollment.releaseId,
      targetReleaseId: randomUUID(),
      expectedEnrollmentRevision: 1,
    };
    assert.equal((await app.inject({ url })).statusCode, 401);
    assert.equal((await app.inject({ url, headers: foreign })).statusCode, 404);
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url,
          headers: foreign,
          payload: command,
        })
      ).statusCode,
      404,
    );
    const conflict = await app.inject({
      method: "POST",
      url,
      headers,
      payload: command,
    });
    assert.equal(conflict.statusCode, 409);
    assert.equal(conflict.json().error.code, "RELEASE_CONFLICT");
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url,
          headers,
          payload: { ...command, carriedCompletedLessonIds: ["fake-credit"] },
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url,
          headers,
          payload: { ...command, expectedEnrollmentRevision: 0 },
        })
      ).statusCode,
      400,
    );
    const history = await app.inject({ url: url + "/history", headers });
    assert.equal(history.statusCode, 200);
    assert.deepEqual(history.json().data.items, []);
    assert.equal(history.json().data.nextBeforeRevision, null);
    assert.equal(
      (await app.inject({ url: url + "/history", headers: foreign }))
        .statusCode,
      404,
    );
    assert.equal(
      (await app.inject({ url: url + "/history?beforeRevision=zero", headers }))
        .statusCode,
      400,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
