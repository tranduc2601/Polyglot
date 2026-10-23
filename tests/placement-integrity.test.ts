import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import type { ContentLesson } from "../apps/learning/content.js";
import type { ObservationKind } from "../packages/contracts/exam-observation.js";

test("placement integrity migration adds nullable metadata without rewriting prior attempts, results or migration checksums", async () => {
  const module = await import("../apps/learning/placement-integrity.js").catch(
    () => null,
  );
  assert.equal(typeof module?.migratePlacementIntegrity, "function");
  const db = await openDatabase({ name: "placement-integrity-migration" });
  try {
    await db.migrate(
      "legacy-placement-fixture",
      "CREATE TABLE learning_attempts(id UUID PRIMARY KEY, submitted_at TIMESTAMPTZ,content JSONB); CREATE TABLE learning_results(attempt_id UUID PRIMARY KEY,result JSONB);",
    );
    const id = randomUUID();
    await db.query(
      "INSERT INTO learning_attempts VALUES($1,clock_timestamp(),$2)",
      [id, JSON.stringify({ mode: "placement", questions: ["unchanged"] })],
    );
    await db.query("INSERT INTO learning_results VALUES($1,$2)", [
      id,
      JSON.stringify({ score: 90, correct: 9, total: 10 }),
    ]);
    const before = (await db.query("SELECT * FROM learning_attempts")).rows[0]!;
    const result = (await db.query("SELECT * FROM learning_results")).rows;
    const checksum = (
      await db.query("SELECT version,checksum FROM schema_migrations")
    ).rows;
    await module!.migratePlacementIntegrity(db);
    await module!.migratePlacementIntegrity(db);
    const { exam_integrity, ...after } = (
      await db.query("SELECT * FROM learning_attempts")
    ).rows[0]!;
    assert.equal(exam_integrity, null);
    assert.deepEqual(after, before);
    assert.deepEqual(
      (await db.query("SELECT * FROM learning_results")).rows,
      result,
    );
    assert.deepEqual(
      (
        await db.query(
          "SELECT version,checksum FROM schema_migrations WHERE version='legacy-placement-fixture'",
        )
      ).rows,
      checksum,
    );
  } finally {
    await db.close();
  }
});

test("placement stops at three accepted visibility transitions and preserves terminal zero on every replay", async () => {
  const db = await openDatabase({ name: "placement-integrity", postgresUrl: process.env.PLACEMENT_INTEGRITY_TEST_URL });
  const secret = "placement-integrity-test-secret";
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    examObservations: { enabled: true },
  });
  const owner = randomUUID();
  const headers = (userId = owner) => ({
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  });
  const request = async (
    method: "GET" | "POST",
    url: string,
    payload?: Record<string, unknown>,
    userId = owner,
  ) =>
    app.inject({
      method,
      url,
      headers: headers(userId),
      ...(payload === undefined ? {} : { payload }),
    });
  try {
    assert.equal(
      (
        await request("POST", "/v1/enrollments", {
          courseId: "en-a1",
          goals: [],
        })
      ).statusCode,
      201,
    );
    const issue = async (retakeOf?: string) =>
      (
        await request("POST", "/v1/placement", {
          courseId: "en-a1",
          ...(retakeOf ? { retakeOf } : {}),
        })
      ).json().data;
    const attempt = await issue();
    const snapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [attempt.id],
      )
    ).rows[0]!.content;
    const allCorrect = Object.fromEntries(
      snapshot.questions.map((q) => [q.id, q.answer]),
    );
    assert.equal(attempt.result, undefined);
    assert.equal(attempt.review, undefined);
    assert.ok(
      attempt.questions.every(
        (q: Record<string, unknown>) => !q.answer && !q.correctOption,
      ),
    );
    let epoch = randomUUID();
    assert.equal(
      (
        await request(
          "POST",
          `/v1/attempts/${attempt.id}/observation-session`,
          { sessionEpoch: epoch },
        )
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await request(
          "POST",
          `/v1/attempts/${attempt.id}/observation-session`,
          { sessionEpoch: randomUUID() },
        )
      ).statusCode,
      409,
    );
    let seq = 0;
    const event = (kind: ObservationKind) => ({
      eventId: randomUUID(),
      sequence: ++seq,
      kind,
      elapsedMs: 0,
    });
    const append = (events: ReturnType<typeof event>[], userId = owner) =>
      request(
        "POST",
        `/v1/attempts/${attempt.id}/observations`,
        { sessionEpoch: epoch, reportedDroppedThrough: 0, events },
        userId,
      );
    const two = [
      event("hidden"),
      event("visible"),
      event("fullscreen-exit"),
      event("fullscreen-exit"),
      event("hidden"),
      event("hidden"),
      event("visible"),
      event("hidden"),
    ];
    assert.equal((await append(two, randomUUID())).statusCode, 404);
    const first = await append([...two].reverse());
    assert.equal(first.statusCode, 200);
    assert.equal(
      first.json().data.integrity.tabSwitchCount,
      2,
      "Only observed visible->hidden transitions count, independent of ordering/fullscreen/duplicate hidden",
    );
    assert.equal(first.json().data.result, undefined);
    assert.equal((await append(two)).json().data.integrity.tabSwitchCount, 2);
    const reload = await issue();
    assert.equal(reload.id, attempt.id);
    assert.equal(reload.expiresAt, attempt.expiresAt);
    assert.equal(reload.integrity.tabSwitchCount, 2);
    const recovered = await request("GET", `/v1/attempts/${attempt.id}`);
    assert.equal(recovered.json().data.state, "open");
    assert.equal((await append([event("session-end")])).statusCode, 200);
    const previousEpoch = epoch;
    epoch = randomUUID();
    seq = 0;
    assert.equal(
      (
        await request(
          "POST",
          `/v1/attempts/${attempt.id}/observation-session`,
          { sessionEpoch: epoch },
        )
      ).statusCode,
      200,
    );
    const stale = await request(
      "POST",
      `/v1/attempts/${attempt.id}/observations`,
      {
        sessionEpoch: previousEpoch,
        reportedDroppedThrough: 0,
        events: [
          { eventId: randomUUID(), sequence: 10, kind: "hidden", elapsedMs: 0 },
        ],
      },
    );
    assert.equal(
      stale.statusCode,
      409,
      "Ended writer cannot forge the third transition",
    );
    const initialHidden = await append([event("hidden")]);
    assert.equal(
      initialHidden.json().data.integrity.tabSwitchCount,
      2,
      "A new epoch preserves count without charging its initial hidden state",
    );
    const third = [event("visible"), event("hidden")];
    const terminal = await append(third);
    assert.equal(terminal.statusCode, 200);
    const result = terminal.json().data.result;
    assert.equal(result.score, 0);
    assert.equal(result.correct, 0);
    assert.equal(result.outcome, "tab-switch-limit");
    assert.deepEqual(result.integrity, {
      policyRevision: "tab-switch-stop-v1",
      tabSwitchCount: 3,
      tabSwitchLimit: 3,
      terminationReason: "tab-switch-limit",
    });
    assert.equal(result.review.length, snapshot.questions.length);
    for (const review of result.review) {
      const original = snapshot.questions.find((q) => q.id === review.id)!;
      assert.equal(review.correctOption, original.answer);
      assert.equal(review.selectedOption, null);
      assert.deepEqual(review.options, original.options);
    }
    assert.deepEqual(
      (await append(third)).json().data.result,
      result,
      "Lost terminal ACK replay returns immutable outcome",
    );
    assert.equal(
      (await append([event("visible")])).statusCode,
      409,
      "Late new events cannot mutate history",
    );
    for (const action of ["submit", "finish", "abandon"]) {
      const payload = action === "submit" ? { answers: allCorrect } : {};
      const response = await request(
        "POST",
        `/v1/attempts/${attempt.id}/${action}`,
        payload,
      );
      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json().data, result);
    }
    assert.equal(
      (
        await request(
          "POST",
          `/v1/attempts/${attempt.id}/abandon`,
          {},
          randomUUID(),
        )
      ).statusCode,
      404,
    );
    const history = (await request("GET", "/v1/history")).json().data;
    assert.deepEqual(
      history.find((item: { id: string }) => item.id === attempt.id).result,
      result,
    );
    assert.equal(
      (
        await db.query("SELECT * FROM learning_results WHERE attempt_id=$1", [
          attempt.id,
        ])
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query("SELECT * FROM activity_events WHERE attempt_id=$1", [
          attempt.id,
        ])
      ).rows.length,
      0,
    );
    const second = await issue(attempt.id);
    assert.notEqual(second.id, attempt.id);
    const abandoned = await request(
      "POST",
      `/v1/attempts/${second.id}/abandon`,
      {},
    );
    assert.equal(abandoned.statusCode, 200);
    assert.equal(abandoned.json().data.score, 0);
    assert.equal(abandoned.json().data.outcome, "abandoned");
    assert.equal(abandoned.json().data.integrity.tabSwitchCount, 0);
    assert.deepEqual(
      (await issue()).result,
      abandoned.json().data,
      "Reload recovers voluntary abandonment, never new clock",
    );
    const thirdAttempt = await issue(second.id);
    const submitted = await request(
      "POST",
      `/v1/attempts/${thirdAttempt.id}/submit`,
      { answers: allCorrect },
    );
    assert.equal(submitted.statusCode, 200);
    assert.equal(submitted.json().data.score, 100);
    assert.equal(submitted.json().data.integrity.tabSwitchCount, 0);
    assert.deepEqual(
      (
        await request("POST", `/v1/attempts/${thirdAttempt.id}/abandon`, {})
      ).json().data,
      submitted.json().data,
      "Already submitted outcomes stay unchanged",
    );
    assert.equal(
      submitted.json().data.review[0].selectedOption,
      allCorrect[submitted.json().data.review[0].id],
    );
    const fourthAttempt = await issue(thirdAttempt.id);
    const cancelled = await request(
      "POST",
      `/v1/attempts/${fourthAttempt.id}/cancel`,
      {},
    );
    assert.equal(cancelled.statusCode, 200);
    assert.equal(cancelled.json().data.cancelled, true);
    assert.equal(
      (await issue()).result.outcome,
      "abandoned",
      "Legacy cancel cannot erase an active placement from history",
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("voluntary placement abandonment persists zero when observation collection is disabled", async () => {
  const db = await openDatabase({ name: "placement-abandon-no-observations" });
  const secret = "placement-abandon-test-secret";
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    examObservations: { enabled: false },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: [] },
    });
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-a1" },
      })
    ).json().data;
    const abandoned = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/abandon`,
      headers,
      payload: {},
    });
    assert.equal(abandoned.statusCode, 200);
    assert.equal(abandoned.json().data.score, 0);
    assert.equal(abandoned.json().data.outcome, "abandoned");
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version='learning-011'",
        )
      ).rows.length,
      0,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
test('older completed placement exposes its frozen key without rewriting the stored grade',async()=>{
 const db=await openDatabase({name:'legacy-placement-answer-review'}),secret='legacy-final-review-test-secret';
 const app=await createLegacyLearningApp({db,secret,authorize:async p=>p});
 const owner=randomUUID(),headers={authorization:`Bearer ${signAssertion({userId:owner,sessionId:randomUUID(),role:'learner'},secret)}`};
 try{
  await app.inject({method:'POST',url:'/v1/enrollments',headers,payload:{courseId:'en-a1',goals:[]}});
  const attempt=(await app.inject({method:'POST',url:'/v1/placement',headers,payload:{courseId:'en-a1'}})).json().data;
  assert.equal((await app.inject({method:'GET',url:`/v1/attempts/${attempt.id}/answer-review`,headers})).statusCode,409);
  const content=(await db.query<{content:ContentLesson}>('SELECT content FROM learning_attempts WHERE id=$1',[attempt.id])).rows[0]!.content;
  const submitted=(await app.inject({method:'POST',url:`/v1/attempts/${attempt.id}/submit`,headers,payload:{answers:{}}})).json().data;
  const {review,...legacy}=submitted;await db.query('UPDATE learning_results SET result=$2 WHERE attempt_id=$1',[attempt.id,JSON.stringify(legacy)]);
  const response=await app.inject({method:'GET',url:`/v1/attempts/${attempt.id}/answer-review`,headers});assert.equal(response.statusCode,200);
  assert.equal(response.json().data.length,content.questions.length);assert.equal(response.json().data[0].correctOption,content.questions[0]!.answer);
  assert.deepEqual((await db.query('SELECT result FROM learning_results WHERE attempt_id=$1',[attempt.id])).rows[0]!.result,legacy);
  const stranger={authorization:`Bearer ${signAssertion({userId:randomUUID(),sessionId:randomUUID(),role:'learner'},secret)}`};assert.equal((await app.inject({method:'GET',url:`/v1/attempts/${attempt.id}/answer-review`,headers:stranger})).statusCode,404);
 }finally{await app.close();await db.close();}
});
