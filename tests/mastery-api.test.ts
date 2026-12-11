import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";

test("adaptive mastery API tracks 3 consecutive failures, triggers root bridge, and persists preferences", async () => {
  const db = await openDatabase({ name: "mastery-api-test" });
  const secret = "mastery-api-secret-32chars-min!!";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    const server = await createLearningApp({ db, secret, authorize: async (p) => p });
    app = server;

    // Unauthenticated rejected
    assert.equal(
      (await server.inject({ method: "GET", url: "/v1/adaptive/mastery?language=zh" })).statusCode,
      401,
    );

    // Send 3 consecutive low-accuracy signals for root node zh:tone:pair-2-3
    for (let i = 0; i < 3; i++) {
      const sig = await server.inject({
        method: "POST",
        url: "/v1/adaptive/signals",
        headers,
        payload: {
          language: "zh",
          channel: "quiz",
          conceptId: "zh:tone:pair-2-3",
          accuracy: 0.25,
          latencyMs: 1400,
        },
      });
      assert.equal(sig.statusCode, 200);
      assert.equal(sig.headers["cache-control"], "private, no-store");
    }

    const masteryRes = await app.inject({
      method: "GET",
      url: "/v1/adaptive/mastery?language=zh",
      headers,
    });
    assert.equal(masteryRes.statusCode, 200);
    assert.equal(masteryRes.headers["cache-control"], "private, no-store");
    const body = masteryRes.json().data;
    assert.ok(Array.isArray(body.nodes) && body.nodes.length >= 8);
    assert.ok(Array.isArray(body.edges) && body.edges.length >= 6);
    assert.ok(body.states["zh:tone:pair-2-3"]);
    assert.equal(body.states["zh:tone:pair-2-3"].failStreak7d, 3);
    assert.ok(Array.isArray(body.activeBridges) && body.activeBridges.length >= 1);
    assert.equal(body.activeBridges[0].prerequisiteConceptId, "zh:tone:pair-2-3");
    assert.equal(body.activeBridges[0].bridgeLessonId, "zh-hsk0-01");
    assert.equal(body.activeBridges[0].reasonCode, "FAIL_STREAK_ROOT");

    // Persist preferences via /v1/adaptive/preferences
    const putPref = await app.inject({
      method: "PUT",
      url: "/v1/adaptive/preferences",
      headers,
      payload: { onboardingMode: "zero_start" },
    });
    assert.equal(putPref.statusCode, 200);
    assert.equal(putPref.json().data.onboardingMode, "zero_start");

    const getPref = await app.inject({
      method: "GET",
      url: "/v1/adaptive/preferences",
      headers,
    });
    assert.equal(getPref.statusCode, 200);
    assert.equal(getPref.json().data.onboardingMode, "zero_start");
  } finally {
    await app?.close();
    await db.close();
  }
});
