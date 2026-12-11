import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { evaluateContentQuality } from "../packages/contracts/content-telemetry.js";

test("evaluateContentQuality resists small-sample noise and detects needs_review vs quarantined", () => {
  // Small sample noise resistance (< 20 attempts and < 3 user flags -> always "ok")
  const noisy = evaluateContentQuality({
    attempts: 19,
    completions: 0,
    abandons: 19,
    correctSum: 0,
    flagCount: 2,
  });
  assert.equal(noisy.status, "ok");
  assert.deepEqual(noisy.reasonCodes, []);

  // >= 20 attempts with high abandon rate (12/25 = 0.48) -> "needs_review"
  const review = evaluateContentQuality({
    attempts: 25,
    completions: 13,
    abandons: 12,
    correctSum: 10,
    flagCount: 0,
  });
  assert.equal(review.status, "needs_review");
  assert.ok(review.reasonCodes.includes("HIGH_ABANDON_RATE"));

  // Ceiling too easy (>= 99% accuracy with >= 20 attempts)
  const easy = evaluateContentQuality({
    attempts: 25,
    completions: 25,
    abandons: 0,
    correctSum: 25,
    flagCount: 0,
  });
  assert.equal(easy.status, "needs_review");
  assert.ok(easy.reasonCodes.includes("CEILING_TOO_EASY"));

  // Extreme low accuracy
  const brokenKey = evaluateContentQuality({
    attempts: 20,
    completions: 20,
    abandons: 0,
    correctSum: 2,
    flagCount: 0,
  });
  assert.equal(brokenKey.status, "needs_review");
  assert.ok(brokenKey.reasonCodes.includes("EXTREME_LOW_ACCURACY"));

  // >= 50 attempts and >= 65% abandon rate -> "quarantined"
  const quarantined = evaluateContentQuality({
    attempts: 60,
    completions: 18,
    abandons: 42,
    correctSum: 10,
    flagCount: 0,
  });
  assert.equal(quarantined.status, "quarantined");
  assert.ok(quarantined.reasonCodes.includes("HIGH_ABANDON_RATE"));
});

test("content quality API deduplicates learner reports and strictly enforces admin role on moderation routes", async () => {
  const db = await openDatabase({ name: "content-telemetry-test" });
  const secret = "content-telemetry-secret-32char!";
  const learnerHeaders = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const secondLearnerHeaders = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const thirdLearnerHeaders = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const adminHeaders = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "admin", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    const server = await createLearningApp({ db, secret, authorize: async (p) => p });
    app = server;

    // Same learner submitting twice must NOT double-increment flag_count
    const r1 = await server.inject({
      method: "POST",
      url: "/v1/content-quality/report",
      headers: learnerHeaders,
      payload: { contentKind: "question", contentId: "q-bad-1", reason: "Broken answer key" },
    });
    assert.equal(r1.statusCode, 200);
    assert.equal(r1.json().data.duplicate, false);

    const r1Dup = await server.inject({
      method: "POST",
      url: "/v1/content-quality/report",
      headers: learnerHeaders,
      payload: { contentKind: "question", contentId: "q-bad-1", reason: "Spam click" },
    });
    assert.equal(r1Dup.statusCode, 200);
    assert.equal(r1Dup.json().data.duplicate, true);

    // 2 additional distinct learners push flagCount to 3 -> triggers needs_review
    await server.inject({
      method: "POST",
      url: "/v1/content-quality/report",
      headers: secondLearnerHeaders,
      payload: { contentKind: "question", contentId: "q-bad-1", reason: "Typo in stem" },
    });
    const r3 = await server.inject({
      method: "POST",
      url: "/v1/content-quality/report",
      headers: thirdLearnerHeaders,
      payload: { contentKind: "question", contentId: "q-bad-1", reason: "No correct option" },
    });
    assert.equal(r3.statusCode, 200);
    assert.equal(r3.json().data.status, "needs_review");

    // Non-admin learner gets 403 FORBIDDEN on admin endpoints
    assert.equal(
      (await server.inject({ method: "GET", url: "/v1/admin/content-quality", headers: learnerHeaders })).statusCode,
      403,
    );
    assert.equal(
      (
        await server.inject({
          method: "POST",
          url: "/v1/admin/content-quality/question/q-bad-1/resolve",
          headers: learnerHeaders,
        })
      ).statusCode,
      403,
    );

    // Admin inspects queue and resolves to "ok"
    const adminQueue = await server.inject({
      method: "GET",
      url: "/v1/admin/content-quality",
      headers: adminHeaders,
    });
    assert.equal(adminQueue.statusCode, 200);
    assert.equal(adminQueue.headers["cache-control"], "private, no-store");
    const items = adminQueue.json().data.items as Array<{
      contentKind: string;
      contentId: string;
      editorialStatus: string;
      flagCount: number;
    }>;
    const found = items.find((item) => item.contentId === "q-bad-1");
    assert.ok(found);
    assert.equal(found.editorialStatus, "needs_review");
    assert.equal(found.flagCount, 3);

    const resolved = await server.inject({
      method: "POST",
      url: "/v1/admin/content-quality/question/q-bad-1/resolve",
      headers: adminHeaders,
    });
    assert.equal(resolved.statusCode, 200);
    assert.equal(resolved.json().data.status, "ok");

    const afterResolve = await server.inject({
      method: "GET",
      url: "/v1/admin/content-quality?status=needs_review",
      headers: adminHeaders,
    });
    assert.equal(afterResolve.statusCode, 200);
    assert.ok(
      !afterResolve.json().data.items.some((x: { contentId: string }) => x.contentId === "q-bad-1"),
    );
  } finally {
    await app?.close();
    await db.close();
  }
});
