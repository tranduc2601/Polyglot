import { preserveExistingCurricula } from "../apps/learning/curriculum-releases.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";

test("daily plan uses owned progress and reading placement, aggregates optional review and never grants activity", async () => {
  const db = await openDatabase({
    name: "daily-study-plan",
    postgresUrl: process.env.CORE_STUDY_PLAN_TEST_URL,
  });
  const secret = "daily-study-test-secret",
    owner = randomUUID();
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: owner, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const get = () => app.inject({ url: "/v1/study-plan", headers });
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: ["typing"] },
    });
    let response = await get();
    assert.equal(response.statusCode, 200);
    assert.equal(
      response.json().data.enrollments[0].status,
      "placement-required",
    );
    assert.equal(response.json().data.enrollments[0].next, null);
    await db.query(
      "UPDATE enrollments SET placement_level=3,skill_profile=$1 WHERE user_id=$2",
      [
        JSON.stringify({
          reading: { score: 80, status: "assessed" },
          typing: { score: 20, status: "assessed" },
          speaking: { status: "unassessed" },
        }),
        owner,
      ],
    );
    response = await get();
    let plan = response.json().data.enrollments[0];
    assert.equal(plan.status, "course-suggested");
    assert.equal(plan.suggestedCourse.id, "en-b1");
    assert.deepEqual(plan.weakSkills, [{ skill: "typing", score: 20 }]);
    assert.deepEqual(plan.goals, ["typing"]);
    assert.equal(
      plan.next,
      null,
      "advanced reading placement must not suggest a new A1 lesson",
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-b1", goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=3, completed_lessons='[\"en-b1-01\"]' WHERE user_id=$1 AND course_id='en-b1'",
      [owner],
    );
    for (const [lesson, question, mistakes, due] of [
      ["en-a1-01", "q1", 2, "now()-interval '3 days'"],
      ["en-a1-01", "q2", 4, "now()-interval '2 days'"],
      ["en-a1-02", "q3", 7, "now()-interval '1 day'"],
      ["en-a1-03", "future", 100, "now()+interval '1 day'"],
    ] as const)
      await db.query(
        `INSERT INTO review_items(id,user_id,course_id,lesson_id,question_id,mistakes,due_at) VALUES ($1,$2,'en-a1',$3,$4,$5,${due})`,
        [randomUUID(), owner, lesson, question, mistakes],
      );
    response = await get();
    const data = response.json().data;
    plan = data.enrollments.find(
      (e: { courseId: string }) => e.courseId === "en-b1",
    );
    assert.equal(plan.status, "ready");
    assert.equal(plan.next.id, "en-b1-02");
    assert.equal(plan.next.questions, undefined);
    assert.equal(plan.next.unit, undefined);
    const review = data.enrollments.find(
      (e: { courseId: string }) => e.courseId === "en-a1",
    ).review;
    assert.deepEqual(
      review.map((r: { id: string; mistakes: number }) => [r.id, r.mistakes]),
      [
        ["en-a1-02", 7],
        ["en-a1-01", 6],
      ],
    );
    assert.equal(review[1].questionCount, 2);
    assert.equal(review[1].question, undefined);
    assert.equal(data.timezone, "Asia/Saigon");
    const clock = (
      await db.query<{ day: string }>(
        "SELECT to_char(now() AT TIME ZONE 'Asia/Saigon','YYYY-MM-DD') AS day",
      )
    ).rows[0]!;
    assert.equal(data.day, clock.day);
    assert.ok(Math.abs(Date.now() - Date.parse(data.serverTime)) < 10000);
    const stranger = await app.inject({
      url: "/v1/study-plan",
      headers: {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
      },
    });
    assert.deepEqual(stranger.json().data.enrollments, []);
    await db.query(
      "UPDATE enrollments SET completed_lessons=(SELECT jsonb_agg(id) FROM lessons WHERE course_id='en-b1') WHERE user_id=$1 AND course_id='en-b1'",
      [owner],
    );
    plan = (await get())
      .json()
      .data.enrollments.find(
        (e: { courseId: string }) => e.courseId === "en-b1",
      );
    assert.equal(plan.status, "course-suggested");
    assert.equal(plan.suggestedCourse.id, "en-b2");
    await db.query(
      "UPDATE courses SET published=false WHERE id IN ('en-b1','en-b2')",
    );
    response = await get();
    assert.ok(
      !response
        .json()
        .data.enrollments.some(
          (e: { courseId: string }) => e.courseId === "en-b1",
        ),
    );
    assert.equal(
      response.json().data.enrollments[0].suggestedCourse.id,
      "en-c1",
    );
    await db.query(
      "UPDATE courses SET published=false WHERE id IN ('en-c1','en-c2')",
    );
    const unavailable = (await get()).json().data.enrollments[0];
    assert.equal(unavailable.status, "course-unavailable");
    assert.equal(unavailable.next, null);
    for (const table of [
      "activity_events",
      "learning_attempts",
      "daily_credits",
    ])
      assert.equal(
        Number(
          (
            await db.query<{ count: string }>(
              `SELECT count(*)::text AS count FROM ${table}`,
            )
          ).rows[0]!.count,
        ),
        0,
      );
    assert.ok(response.rawPayload.length < 10000);
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "zh-9", goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=9,completed_lessons=(SELECT jsonb_agg(id) FROM lessons WHERE course_id='zh-9') WHERE user_id=$1 AND course_id='zh-9'",
      [owner],
    );
    plan = (await get())
      .json()
      .data.enrollments.find(
        (e: { courseId: string }) => e.courseId === "zh-9",
      );
    assert.equal(plan.status, "complete");
    assert.equal(plan.suggestedCourse, null);
    assert.equal(plan.next, null);
    assert.equal((await app.inject({ url: "/v1/study-plan" })).statusCode, 401);
    // Course metadata may grow; only the latest twenty enrollments are returned.
    for (let i = 0; i < 22; i++) {
      const id = "qa-extra-" + i;
      await db.query(
        "INSERT INTO courses(id,language,content) SELECT $1,'zh',jsonb_set(content,'{id}',to_jsonb($1::text)) FROM courses WHERE id='zh-9'",
        [id],
      );
      await db.query(
        "INSERT INTO lessons(id,course_id,version,content) SELECT $1,$2,1,jsonb_set(jsonb_set(content,'{id}',to_jsonb($1::text)),'{courseId}',to_jsonb($2::text)) FROM lessons WHERE id='zh-9-01'",
        [id + "-01", id],
      );
      await db.query(
        "INSERT INTO enrollments(id,user_id,course_id,language,created_at) VALUES($1,$2,$3,'zh',now()+($4::int*interval '1 second'))",
        [randomUUID(), owner, id, i + 1],
      );
    }
    await db.transaction(preserveExistingCurricula);
    const bounded = (await get()).json().data;
    assert.equal(bounded.enrollmentLimit, 20);
    assert.equal(bounded.enrollments.length, 20);
    assert.equal(bounded.enrollments[0].courseId, "qa-extra-21");
    assert.equal(bounded.enrollments[19].courseId, "qa-extra-2");
  } finally {
    await app.close();
    await db.close();
  }
});
