import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { signAssertion } from "../packages/runtime/security.js";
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
  const learning = await createLearningApp({ db, secret });
  const community = await createCommunityApp({ db, secret });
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
    const placement = (
      await learning.inject({
        method: "POST",
        url: "/v1/placement",
        headers: a.headers,
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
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
    console.log(
      JSON.stringify({
        database: "PostgreSQL",
        queueConcurrent: 12,
        submitConcurrent: 12,
        queueTickets: 1,
        activities: 1,
        credits: 1,
        readyCancelRace: "consistent",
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
