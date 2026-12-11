import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import {
  EN_CORE_300,
  ZH_CORE_300,
  buildAdaptiveDailySession,
  computeComprehensionCoverage,
  type AdaptiveSessionItem,
} from "../packages/contracts/adaptive-session.js";

function makeItems(
  prefix: string,
  slotKind: AdaptiveSessionItem["slotKind"],
  count: number,
): AdaptiveSessionItem[] {
  return Array.from({ length: count }, (_, i) => ({
    slotKind,
    id: `${prefix}-${i + 1}`,
    title: `${prefix} item ${i + 1}`,
    estimatedSeconds: 45,
  }));
}

test("buildAdaptiveDailySession enforces 70/20/10 split and reallocates smoothly when buckets are sparse", () => {
  const full = buildAdaptiveDailySession({
    consolidationCandidates: makeItems("srs", "consolidation", 12),
    frontierCandidates: makeItems("new", "frontier", 5),
    rescueCandidates: makeItems("fix", "rescue", 4),
    totalSlots: 10,
  });
  assert.equal(full.totalSlots, 10);
  assert.equal(full.counts.consolidation, 7);
  assert.equal(full.counts.frontier, 2);
  assert.equal(full.counts.rescue, 1);

  // Sparse rescue (0 candidates) redistributes remaining 1 slot to consolidation/frontier to reach 10
  const noRescue = buildAdaptiveDailySession({
    consolidationCandidates: makeItems("srs", "consolidation", 9),
    frontierCandidates: makeItems("new", "frontier", 3),
    rescueCandidates: [],
    totalSlots: 10,
  });
  assert.equal(noRescue.totalSlots, 10);
  assert.equal(noRescue.counts.rescue, 0);
  assert.equal(noRescue.counts.consolidation + noRescue.counts.frontier, 10);

  // All sources empty must never divide by zero or throw
  const allEmpty = buildAdaptiveDailySession({
    consolidationCandidates: [],
    frontierCandidates: [],
    rescueCandidates: [],
    totalSlots: 10,
  });
  assert.equal(allEmpty.totalSlots, 0);
  assert.equal(allEmpty.estimatedMinutes, 0);
});

test("computeComprehensionCoverage uses bundled core sets and keeps certifiedProficiency=false", () => {
  assert.ok(EN_CORE_300.length >= 250);
  assert.ok(ZH_CORE_300.length >= 250);
  const covEn = computeComprehensionCoverage(["Hello", "water", "student", "student"], "en");
  assert.equal(covEn.language, "en");
  assert.equal(covEn.masteredCoreCount, 3);
  assert.ok(covEn.estimatedCoreCoveragePct > 0);
  assert.equal(covEn.certifiedProficiency, false);
  assert.equal(covEn.basis, "local-core-frequency-estimate-v1");

  const covZh = computeComprehensionCoverage(["你好", "谢谢", "水"], "zh");
  assert.equal(covZh.masteredCoreCount, 3);
  assert.equal(covZh.certifiedProficiency, false);
});

test("adaptive daily-session API serves 70/20/10 package and rewards Pet mission idempotently", async () => {
  const db = await openDatabase({ name: "adaptive-session-test" });
  const secret = "adaptive-session-secret-32chars!";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    app = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      zeroStart: { enabled: true },
    });

    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a0-survival", goals: [] },
    });

    const sessionRes = await app.inject({
      method: "GET",
      url: "/v1/adaptive/daily-session?language=en",
      headers,
    });
    assert.equal(sessionRes.statusCode, 200);
    assert.equal(sessionRes.headers["cache-control"], "private, no-store");
    const data = sessionRes.json().data;
    assert.ok(data.session.totalSlots > 0);
    assert.equal(data.coverage.language, "en");
    assert.equal(data.coverage.certifiedProficiency, false);

    // Complete session once -> Pet mission credited; replay same sessionId -> no double credit
    const sessionId = randomUUID();
    const firstComplete = await app.inject({
      method: "POST",
      url: "/v1/adaptive/daily-session/complete",
      headers,
      payload: { sessionId, language: "en", accuracy: 0.9 },
    });
    assert.equal(firstComplete.statusCode, 200);
    assert.equal(firstComplete.json().data.petCredited, true);

    const replayComplete = await app.inject({
      method: "POST",
      url: "/v1/adaptive/daily-session/complete",
      headers,
      payload: { sessionId, language: "en", accuracy: 0.9 },
    });
    assert.equal(replayComplete.statusCode, 200);
    assert.equal(replayComplete.json().data.petCredited, false);
  } finally {
    await app?.close();
    await db.close();
  }
});
