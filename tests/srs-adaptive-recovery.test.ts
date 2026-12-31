import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";

test("SRS deck activates Anti-Avalanche Recovery Mode for 60 overdue cards and logs reviews", async () => {
  const db = await openDatabase({ name: "srs-adaptive-recovery" });
  const secret = "srs-recovery-secret-32chars-min!";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    app = await createLearningApp({ db, secret, authorize: async (p) => p });

    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "zh-foundations", goals: [] },
    });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [userId]);

    // Fetch unlocked items via limit=100 so we have real pinned card identities, then seed 60 overdue cards
    const fullDeckRes = await app.inject({
      url: "/v1/srs/deck?courseId=zh-foundations&limit=100",
      headers,
    });
    assert.equal(fullDeckRes.statusCode, 200);
    const baseItems = fullDeckRes.json().data.items as Array<{
      itemId: string;
      courseId: string;
      lessonId: string;
      lessonVersion: number;
      language: string;
      term: string;
      pinyin?: string;
      meaning: Record<string, string>;
    }>;

    // Unlock additional lessons or enroll en-a1 to ensure >= 60 distinct valid cards
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: [] },
    });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1 AND course_id='en-a1'", [userId]);
    // Open attempts in several en-a1 / zh-foundations lessons so `cards()` returns 60+ cards
    for (const lessonId of [
      "en-a1-01",
      "en-a1-02",
      "en-a1-03",
      "en-a1-04",
      "en-a1-05",
      "zh-foundations-01",
      "zh-foundations-02",
      "zh-foundations-03",
    ]) {
      await app.inject({
        method: "POST",
        url: "/v1/attempts",
        headers,
        payload: { lessonId, mode: "practice" },
      });
    }

    const wideDeckRes = await app.inject({
      url: "/v1/srs/deck?limit=100",
      headers,
    });
    const wideItems = wideDeckRes.json().data.items as typeof baseItems;
    assert.ok(wideItems.length >= 60, `Need >= 60 candidate cards, got ${wideItems.length}`);

    const timeRow = (
      await db.query<{ five_days_ago: Date; ten_days_ago: Date }>(
        "SELECT now() - interval '5 days' AS five_days_ago, now() - interval '10 days' AS ten_days_ago",
      )
    ).rows[0]!;
    const fiveDaysAgo = timeRow.five_days_ago.toISOString();
    const tenDaysAgo = timeRow.ten_days_ago.toISOString();
    for (let i = 0; i < 60; i++) {
      const c = wideItems[i]!;
      const cardJson = {
        ...c,
        intervalDays: 5,
        stability: 6 + (i % 5),
        difficulty: 5,
        dueAt: fiveDaysAgo,
        reviewCount: 2,
        algorithm: "fsrs-lite-v1",
      };
      await db.query(
        `INSERT INTO learning_srs_cards(user_id, item_id, course_id, lesson_id, card, due_at, last_reviewed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, item_id) DO UPDATE SET card=EXCLUDED.card, due_at=EXCLUDED.due_at, last_reviewed_at=EXCLUDED.last_reviewed_at`,
        [userId, c.itemId, c.courseId, c.lessonId, JSON.stringify(cardJson), fiveDaysAgo, tenDaysAgo],
      );
    }

    const recoveryRes = await app.inject({
      url: "/v1/srs/deck",
      headers,
    });
    assert.equal(recoveryRes.statusCode, 200);
    const recovery = recoveryRes.json().data;
    assert.equal(recovery.recoveryMode, true);
    assert.ok(recovery.items.length <= 10 && recovery.items.length > 0);
    assert.ok(recovery.deferredCount >= 50);

    // Submit 1 SRS review and verify audit log row inserted into learning_srs_review_log
    const picked = recovery.items[0]!;
    const revRes = await app.inject({
      method: "POST",
      url: "/v1/srs/review",
      headers,
      payload: {
        itemId: picked.itemId,
        courseId: picked.courseId,
        lessonId: picked.lessonId,
        rating: "good",
        requestId: randomUUID(),
      },
    });
    assert.equal(revRes.statusCode, 200);
    const logRows = (
      await db.query<{ item_id: string; rating: number; recalled: boolean }>(
        "SELECT item_id, rating, recalled FROM learning_srs_review_log WHERE user_id=$1",
        [userId],
      )
    ).rows;
    assert.equal(logRows.length, 1);
    assert.equal(logRows[0]!.item_id, picked.itemId);
    assert.equal(logRows[0]!.rating, 3);
    assert.equal(logRows[0]!.recalled, true);
    void createHash;
  } finally {
    await app?.close();
    await db.close();
  }
});
