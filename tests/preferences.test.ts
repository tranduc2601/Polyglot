import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";

test("learning: simultaneous independent preference changes preserve both fields and ownership", async () => {
  const db = await openDatabase({ name: "partial-preferences" });
  const secret = "preferences-test-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    const created = await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: ["reading"] },
    });
    assert.equal(created.statusCode, 201);
    const id = created.json().data.id;
    const responses = await Promise.all(
      [{ explanationLocale: "en" }, { showPinyin: false }].map((payload) =>
        app.inject({
          method: "PATCH",
          url: `/v1/enrollments/${id}/preferences`,
          headers,
          payload,
        }),
      ),
    );
    for (const response of responses) assert.equal(response.statusCode, 200);
    const enrollment = (
      await app.inject({ url: "/v1/enrollments", headers })
    ).json().data[0];
    assert.equal(enrollment.explanationLocale, "en");
    assert.equal(enrollment.showPinyin, false);
    assert.deepEqual(enrollment.goals, ["reading"]);
    const stranger = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
    };
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/v1/enrollments/${id}/preferences`,
          headers: stranger,
          payload: { showPinyin: true },
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/v1/enrollments/${id}/preferences`,
          headers,
          payload: {},
        })
      ).statusCode,
      400,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
