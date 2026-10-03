import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import { lessons } from "../apps/learning/content.js";
if (existsSync(".env")) loadEnvFile(".env");
if (!process.env.LOCAL_DB_PASSWORD)
  throw new Error("Run npm run dev to generate local .env first.");
const base = new URL("postgresql://postgres@127.0.0.1:5448/polyglot_test");
base.password = process.env.LOCAL_DB_PASSWORD;
const admin = await openDatabase({
  name: "pg-check",
  postgresUrl: base.toString(),
});
assert.equal(
  (await admin.query<{ name: string }>("SELECT current_database() AS name"))
    .rows[0]!.name,
  "polyglot_test",
);
const schema = `check_${randomUUID().replaceAll("-", "")}`;
assert.match(schema, /^check_[0-9a-f]{32}$/);
await admin.exec(`CREATE SCHEMA ${schema}`);
base.searchParams.set("options", `-c search_path=${schema}`);
const db = await openDatabase({
  name: "pg-domains",
  postgresUrl: base.toString(),
});
const secret = "postgres-integration-secret";
const user = () => {
  const id = randomUUID();
  return {
    id,
    headers: {
      authorization: `Bearer ${signAssertion({ userId: id, role: "learner", sessionId: randomUUID() }, secret)}`,
    },
  };
};
try {
  const learning = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret,
  });
  const community = await createCommunityApp({
    authorize: async (p) => p,
    db,
    secret,
  });
  try {
    const a = user(),
      b = user();
    const queues = await Promise.all(
      Array.from({ length: 12 }, () =>
        community.inject({
          method: "POST",
          url: "/v1/matchmaking",
          headers: a.headers,
          payload: { mode: "ranked", language: "en" },
        }),
      ),
    );
    assert.ok(queues.every((r) => r.statusCode === 200));
    assert.equal(
      (await db.query("SELECT * FROM queue_tickets")).rows.length,
      1,
    );
    await community.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: b.headers,
      payload: { mode: "ranked", language: "en" },
    });
    const offered = (
      await community.inject({ url: "/v1/matchmaking", headers: a.headers })
    ).json().data.match;
    const readyCancel = await Promise.all([
      community.inject({
        method: "POST",
        url: `/v1/matches/${offered.id}/ready`,
        headers: a.headers,
        payload: {},
      }),
      community.inject({
        method: "POST",
        url: "/v1/matchmaking/cancel",
        headers: b.headers,
        payload: {},
      }),
    ]);
    assert.ok(readyCancel.every((r) => [200, 409].includes(r.statusCode)));
    const match = (
      await db.query<{ state: string }>(
        "SELECT state FROM matches WHERE id=$1",
        [offered.id],
      )
    ).rows[0]!;
    assert.equal(match.state, "cancelled");
    await learning.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: a.headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const enrollment = (
      await learning.inject({ url: "/v1/enrollments", headers: a.headers })
    ).json().data[0];
    const preferences = await Promise.all(
      [{ explanationLocale: "zh" }, { showPinyin: false }].map((payload) =>
        learning.inject({
          method: "PATCH",
          url: `/v1/enrollments/${enrollment.id}/preferences`,
          headers: a.headers,
          payload,
        }),
      ),
    );
    assert.ok(preferences.every((response) => response.statusCode === 200));
    const preserved = (
      await learning.inject({ url: "/v1/enrollments", headers: a.headers })
    ).json().data[0];
    assert.equal(preserved.explanationLocale, "zh");
    assert.equal(preserved.showPinyin, false);
    assert.deepEqual(preserved.goals, []);
    const issuedPlacements = await Promise.all(
      Array.from({ length: 12 }, () =>
        learning.inject({
          method: "POST",
          url: "/v1/placement",
          headers: a.headers,
          payload: { courseId: "en-everyday" },
        }),
      ),
    );
    assert.ok(issuedPlacements.every((r) => r.statusCode === 201));
    assert.equal(
      new Set(issuedPlacements.map((r) => r.json().data.id)).size,
      1,
    );
    const placement = issuedPlacements[0]!.json().data;
    const answers = {
      "en-introductions-q1": "am",
      "en-introductions-q2": "student",
      "en-introductions-q3": "I am a student",
      "en-greetings-q1": "name",
      "en-greetings-q2": "meet",
      "en-greetings-q3": "My name is Lan",
    };
    assert.equal(
      (
        await learning.inject({
          method: "POST",
          url: `/v1/attempts/${placement.id}/submit`,
          headers: a.headers,
          payload: { answers },
        })
      ).statusCode,
      200,
    );
    const attempt = (
      await learning.inject({
        method: "POST",
        url: "/v1/attempts",
        headers: a.headers,
        payload: { lessonId: "en-introductions", mode: "practice" },
      })
    ).json().data;
    const submissions = await Promise.all(
      Array.from({ length: 12 }, () =>
        learning.inject({
          method: "POST",
          url: `/v1/attempts/${attempt.id}/submit`,
          headers: a.headers,
          payload: {
            answers: Object.fromEntries(Object.entries(answers).slice(0, 3)),
          },
        }),
      ),
    );
    assert.ok(submissions.every((r) => r.statusCode === 200));
    assert.equal(
      (await db.query("SELECT * FROM activity_events")).rows.length,
      1,
    );
    assert.equal(
      (await db.query("SELECT * FROM daily_credits")).rows.length,
      1,
    );
    const offer = (
      await community.inject({
        method: "POST",
        url: "/v1/matchmaking",
        headers: b.headers,
        payload: { mode: "ranked", language: "en" },
      })
    ).json().data.match;
    for (const u of [a, b])
      assert.equal(
        (
          await community.inject({
            method: "POST",
            url: `/v1/matches/${offer.id}/ready`,
            headers: u.headers,
            payload: {},
          })
        ).statusCode,
        200,
      );
    await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        community.inject(
          i % 3 === 0
            ? {
                method: "POST",
                url: `/v1/matches/${offer.id}/leave`,
                headers: a.headers,
                payload: {},
              }
            : i % 3 === 1
              ? {
                  method: "POST",
                  url: "/v1/blocks",
                  headers: a.headers,
                  payload: { targetId: b.id },
                }
              : {
                  method: "POST",
                  url: `/v1/matches/${offer.id}/submit`,
                  headers: b.headers,
                  payload: {
                    answers: Object.fromEntries(
                      Object.entries(answers).slice(0, 3),
                    ),
                  },
                },
        ),
      ),
    );
    const ranked = (
      await db.query<{ user_id: string; points: number }>(
        "SELECT * FROM ranked_results WHERE match_id=$1",
        [offer.id],
      )
    ).rows;
    assert.equal(ranked.length, 2);
    assert.equal(ranked.find((r) => r.user_id === a.id)!.points, 0);
    assert.equal(ranked.find((r) => r.user_id === b.id)!.points, 3);
    const ah = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "admin" }, secret)}`,
    };
    const authored = ["pg-owner-one", "pg-owner-two"].map((id) => ({
      ...structuredClone(lessons[0]!),
      id,
      questions: [{ ...lessons[0]!.questions[0]!, id: "pg-stable-question" }],
    }));
    const saves = await Promise.all(
      authored.map((lesson) =>
        learning.inject({
          method: "PUT",
          url: `/v1/admin/lessons/${lesson.id}`,
          headers: ah,
          payload: { expectedVersion: 0, lesson },
        }),
      ),
    );
    assert.deepEqual(saves.map((r) => r.statusCode).sort(), [200, 409]);
    const winner = saves.find((r) => r.statusCode === 200)!.json().data;
    const next = {
      ...winner,
      questions: [{ ...winner.questions[0], id: "pg-replacement" }],
    };
    assert.equal(
      (
        await learning.inject({
          method: "PUT",
          url: `/v1/admin/lessons/${winner.id}`,
          headers: ah,
          payload: { expectedVersion: 1, lesson: next },
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await learning.inject({
          method: "PUT",
          url: "/v1/admin/lessons/pg-new-owner",
          headers: ah,
          payload: {
            expectedVersion: 0,
            lesson: { ...winner, id: "pg-new-owner" },
          },
        })
      ).statusCode,
      409,
    );
    console.log(
      JSON.stringify({
        database: "PostgreSQL",
        queueConcurrent: 12,
        submitConcurrent: 12,
        queueTickets: 1,
        activities: 1,
        credits: 1,
        readyCancelRace: "consistent",
        placementIssueConcurrent: 12,
        placementAttempts: 1,
        leaveBlockSubmitConcurrent: 12,
        rankedResults: 2,
        concurrentQuestionIdentity: "unique",
        retiredQuestionIdentity: "protected",
        independentPreferences: "preserved",
      }),
    );
  } finally {
    await learning.close();
    await community.close();
  }
} finally {
  await db.close();
  await admin.exec(`DROP SCHEMA ${schema} CASCADE`);
  await admin.close();
}
