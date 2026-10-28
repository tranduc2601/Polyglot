import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  unlink,
} from "node:fs/promises";
import { resolve, join, sep } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";
import { buildTestbankIndex } from "../scripts/build-testbank-index.mjs";

const module = await import("../apps/learning/testbank.js");

async function fixture(t: TestContext) {
  assert.equal(
    typeof module.registerTestbankRoutes,
    "function",
    "Mock-exam routes are missing",
  );
  const parent = resolve(".data"),
    scratch = await mkdtemp(join(parent, "mock-exam-test-"));
  assert.ok(scratch.startsWith(parent + sep));
  const sourceRoot = join(scratch, "source"),
    root = join(scratch, "compiled");
  await mkdir(sourceRoot);
  await writeFile(
    join(sourceRoot, "testbank-fixture.md"),
    "## Exam 01: Timed Cambridge C2 practice\n**Time Allocated:** 1 Minute\n### Section 1: Reading\nThe second word in the list is beta.\n1. Select the second word.\nA. alpha\nB. beta\nC. gamma\nD. delta\n### Section 2: Writing\n**Writing Task Prompt:** Explain your choice in a sentence.\n### Section 5: Answer Key\n1. **B** (PRIVATE RATIONALE: the text explicitly identifies beta.)\n## Exam 02: Outline\n- Tasks: four future questions.\n",
  );
  await buildTestbankIndex({ sourceRoot, outputRoot: root });
  const index = JSON.parse(await readFile(join(root, "index.json"), "utf8"));
  const form = index.forms[0],
    secret = randomBytes(32).toString("hex");
  const a = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner" as const,
    },
    b = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner" as const,
    };
  const db = await openDatabase({ name: "mock-" + randomUUID() });
  const app = createService("learning", db);
  authorizeRequests(app, secret, async (principal) => principal);
  await module.registerTestbankRoutes!(app, db, secret, { root });
  t.after(async () => {
    await app.close();
    await db.close();
    await rm(scratch, { recursive: true, force: true });
  });
  async function request(
    path: string,
    method = "GET",
    body?: unknown,
    user: typeof a | null = a,
    expected = 200,
  ) {
    const response = await app.inject({
      method: method as "GET" | "POST" | "PUT",
      url: "/v1" + path,
      headers: {
        ...(user
          ? { authorization: "Bearer " + signAssertion(user, secret) }
          : {}),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { payload: JSON.stringify(body) }),
    });
    assert.equal(response.statusCode, expected, path + " " + response.body);
    return response.json().data;
  }
  const issue = (requestId = randomUUID()) =>
    request(
      "/mock-exams/" + form.id + "/attempts",
      "POST",
      { requestId, revision: form.revision },
      a,
      201,
    );
  return { app, db, root, form, index, a, b, request, issue };
}

for (const completed of ["choices", "writing"] as const) {
  test(`mixed mock exam grants no streak when only ${completed} is completed`, async t => {
    const f = await fixture(t), attempt = await f.issue();
    assert.ok(attempt.questions.length && attempt.subjectiveTasks.length);
    const answers = completed === "choices"
      ? { [attempt.questions[0].id]: "B" }
      : { [attempt.subjectiveTasks[0].id]: "The source identifies beta as the second word." };
    await f.request(`/mock-attempts/${attempt.id}/submit`, "POST", {
      requestId: randomUUID(), answers, expectedRevision: 0,
    });
    const events = await f.db.query("SELECT source_id FROM learning_streak_events WHERE user_id=$1 AND kind='mock'", [f.a.userId]);
    assert.equal(events.rows.length, 0, "Every applicable exam section must be completed before streak credit");
  });
}

test("subjective rubric is owner-only after submission, durable on replay and available for legacy pinned attempts", async t => {
  const f = await fixture(t), attempt = await f.issue();
  const path = `/mock-attempts/${attempt.id}/rubric`;
  await f.request(path, "GET", undefined, f.a, 409);
  await f.request(path, "GET", undefined, f.b, 404);
  const answers = { [attempt.questions[0].id]: "B", [attempt.subjectiveTasks[0].id]: "The source explicitly identifies beta as the second word." };
  const command = { requestId: randomUUID(), answers, expectedRevision: 0 };
  const result = await f.request(`/mock-attempts/${attempt.id}/submit`, "POST", command);
  assert.equal(result.subjectiveFeedback?.length, 1, "Submission must evaluate every subjective task");
  assert.equal(result.subjectiveFeedback[0].basis, "rubric-keypoint-match");
  assert.equal(result.subjectiveFeedback[0].criteria.length, 4);
  assert.equal(result.subjectiveFeedback[0].rankingEligible, false);
  assert.equal(result.subjectiveFeedback[0].score, null);
  assert.equal(result.score, 100, "Objective score still uses only the real multiple-choice key");
  assert.equal(result.unassessedTasks, 1, "Rubric observations are not calibrated grading");
  assert.deepEqual(await f.request(`/mock-attempts/${attempt.id}/submit`, "POST", command), result);
  assert.deepEqual(await f.request(path), result.subjectiveFeedback);
  await f.db.query("UPDATE learning_mock_attempts SET result=result-'subjectiveFeedback' WHERE id=$1", [attempt.id]);
  await unlink(join(f.root, "forms", `${f.form.id}.${f.form.revision}.json`));
  assert.deepEqual(await f.request(path), result.subjectiveFeedback, "Legacy feedback uses the pinned snapshot even if source is unavailable");
});

test("mock exam HTTP discovery/issue are authenticated and reveal no key, rationale or model before submission", async (t) => {
  const f = await fixture(t);
  await f.request("/mock-exams", "GET", undefined, null, 401);
  const page = await f.request("/mock-exams?pageSize=1&q=Cambridge");
  assert.equal(page.total, 1);
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].questionCount, 1);
  assert.doesNotMatch(
    JSON.stringify(page),
    /correctOption|solutionMarkdown|PRIVATE RATIONALE|"questions"/,
  );
  const attempt = await f.issue();
  assert.equal(attempt.questions.length, 1);
  assert.equal(attempt.subjectiveTasks.length, 1);
  assert.ok(Date.parse(attempt.expiresAt) > Date.parse(attempt.serverTime));
  assert.doesNotMatch(
    JSON.stringify(attempt),
    /correctOption|solutionMarkdown|PRIVATE RATIONALE|"rationale"/,
  );
  await f.request("/mock-attempts/" + attempt.id, "GET", undefined, f.b, 404);
  await f.request(
    "/mock-exams/" + f.form.id + "/attempts",
    "POST",
    { requestId: randomUUID(), revision: "0".repeat(64) },
    f.a,
    409,
  );
  await f.request(
    "/mock-exams/" + f.index.forms[1].id + "/attempts",
    "POST",
    { requestId: randomUUID(), revision: f.index.forms[1].revision },
    f.a,
    409,
  );
});

test("mock exam issuance, draft CAS and grading are durable and replay-safe without extending deadlines or grading subjective work", async (t) => {
  const f = await fixture(t),
    requestId = randomUUID();
  const attempts = await Promise.all(
    Array.from({ length: 4 }, () => f.issue(requestId)),
  );
  assert.ok(
    attempts.every(
      (attempt) =>
        attempt.id === attempts[0].id &&
        attempt.expiresAt === attempts[0].expiresAt,
    ),
  );
  const attempt = attempts[0],
    q = attempt.questions[0],
    task = attempt.subjectiveTasks[0],
    answers = { [q.id]: "B", [task.id]: "I chose the second word." };
  const saved = await f.request(
    "/mock-attempts/" + attempt.id + "/answers",
    "PUT",
    { answers, expectedRevision: 0 },
  );
  assert.equal(saved.revision, 1);
  assert.equal(
    (
      await f.request("/mock-attempts/" + attempt.id + "/answers", "PUT", {
        answers,
        expectedRevision: 0,
      })
    ).revision,
    1,
  );
  await f.request(
    "/mock-attempts/" + attempt.id + "/answers",
    "PUT",
    { answers: { [q.id]: "A" }, expectedRevision: 0 },
    f.a,
    409,
  );
  await f.request(
    "/mock-attempts/" + attempt.id + "/answers",
    "PUT",
    { answers: { [q.id]: "Z" }, expectedRevision: 1 },
    f.a,
    400,
  );
  const input = { requestId: randomUUID(), answers, expectedRevision: 1 };
  const grades = await Promise.all(
    Array.from({ length: 4 }, () =>
      f.request("/mock-attempts/" + attempt.id + "/submit", "POST", input),
    ),
  );
  const grade = grades[0];
  for (const result of grades) assert.deepEqual(result, grade);
  assert.equal(grade.score, 100);
  assert.equal(grade.correct, 1);
  assert.equal(grade.total, 1);
  assert.equal(grade.unassessedTasks, 1);
  assert.equal(grade.questions[0].correctOption, "B");
  assert.match(grade.questions[0].rationale, /PRIVATE RATIONALE/);
  assert.equal(grade.independentlyCalibrated, false);
  const streakEvents = (await f.db.query<{ source_id: string; timezone: string }>(
    "SELECT source_id,timezone FROM learning_streak_events WHERE user_id=$1 AND kind='mock'", [f.a.userId])).rows;
  assert.equal(streakEvents.length, 1, "Concurrent completed submissions grant one server-confirmed streak event");
  assert.equal(streakEvents[0]!.source_id, attempt.id);
  const stored = await f.request("/mock-attempts/" + attempt.id);
  assert.deepEqual(stored.result, grade);
  assert.deepEqual(stored.answers, answers);
  await f.request(
    "/mock-attempts/" + attempt.id + "/submit",
    "POST",
    { ...input, answers: { [q.id]: "A" } },
    f.a,
    409,
  );
  assert.equal(
    Number(
      (
        await f.db.query(
          "SELECT count(*)::text AS n FROM learning_mock_attempts",
        )
      ).rows[0]!.n,
    ),
    1,
  );
});

test("expired mock exam grades only the last server-saved draft and a client cannot replace it after the deadline", async (t) => {
  const f = await fixture(t),
    attempt = await f.issue(),
    q = attempt.questions[0];
  await f.request("/mock-attempts/" + attempt.id + "/answers", "PUT", {
    answers: { [q.id]: "B" },
    expectedRevision: 0,
  });
  await f.db.query(
    "UPDATE learning_mock_attempts SET expires_at='2000-01-01T00:00:00Z' WHERE id=$1",
    [attempt.id],
  );
  const grade = await f.request(
    "/mock-attempts/" + attempt.id + "/submit",
    "POST",
    { requestId: randomUUID(), answers: { [q.id]: "A" }, expectedRevision: 1 },
  );
  assert.equal(grade.reason, "deadline");
  assert.equal(grade.score, 100);
  await f.request(
    "/mock-attempts/" + attempt.id + "/answers",
    "PUT",
    { answers: { [q.id]: "A" }, expectedRevision: 1 },
    f.a,
    409,
  );
  const saved = await f.request("/mock-attempts/" + attempt.id);
  assert.equal(saved.answers[q.id], "B");
  assert.deepEqual(saved.result, grade);
});

test("issued mock exams and post-submit explanations survive replacement or removal of compiled source forms", async (t) => {
  const f = await fixture(t),
    requestId = randomUUID(),
    attempt = await f.issue(requestId),
    q = attempt.questions[0];
  await unlink(join(f.root, "forms", `${f.form.id}.${f.form.revision}.json`));
  assert.equal((await f.issue(requestId)).id, attempt.id);
  const resumed = await f.request("/mock-attempts/" + attempt.id);
  assert.equal(resumed.questions[0].prompt, "Select the second word.");
  const grade = await f.request(
    "/mock-attempts/" + attempt.id + "/submit",
    "POST",
    { requestId: randomUUID(), answers: { [q.id]: "B" }, expectedRevision: 0 },
  );
  assert.equal(grade.score, 100);
  assert.match(grade.questions[0].rationale, /PRIVATE RATIONALE/);
});
