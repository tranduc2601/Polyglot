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

test("legacy pinned attempts do not expose inline answers in their task prompts", async t => {
  const f = await fixture(t), attempt = await f.issue();
  await f.db.query("UPDATE learning_mock_attempts SET content=jsonb_set(content, '{subjectiveTasks,0,prompt}', to_jsonb($2::text)) WHERE id=$1", [attempt.id, "Explain the event.\n*Answer*: The lantern fell.\nThe lamp broke."]);
  const resumed = await f.request(`/mock-attempts/${attempt.id}`);
  assert.equal(resumed.subjectiveTasks[0].prompt, "Explain the event.");
  assert.doesNotMatch(JSON.stringify(resumed), /The lantern fell|The lamp broke/);
  await f.db.query("UPDATE learning_mock_attempts SET content=jsonb_set(content, '{subjectiveTasks,0,prompt}', to_jsonb($2::text)) WHERE id=$1", [attempt.id, "Examiner 1: Explain.\nCandidate Defense: PRIVATE ORAL MODEL\nMore private detail."]);
  const oral = await f.request(`/mock-attempts/${attempt.id}`);
  assert.equal(oral.subjectiveTasks[0].prompt, "Examiner 1: Explain.");
  assert.doesNotMatch(JSON.stringify(oral), /PRIVATE ORAL MODEL|More private detail/);
  await f.db.query("UPDATE learning_mock_attempts SET content=jsonb_set(content, '{subjectiveTasks,0,prompt}', to_jsonb($2::text)) WHERE id=$1", [attempt.id, "Defense Question 1: Explain.\nCandidate Model Answer 1:\nPRIVATE NUMBERED MODEL\nDefense Question 2: Explain another topic."]);
  const numbered = await f.request(`/mock-attempts/${attempt.id}`);
  assert.equal(numbered.subjectiveTasks[0].prompt, "Defense Question 1: Explain.");
  assert.doesNotMatch(JSON.stringify(numbered), /PRIVATE NUMBERED MODEL/);
});

test("legacy pinned attempts do not expose a candidate model accidentally parsed as a task", async t => {
  const f = await fixture(t), attempt = await f.issue();
  const row = (await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1", [attempt.id])).rows[0]!;
  const content = row.content;
  content.solutionMarkdown += "\n#### Candidate Model Defense Response\nPRIVATE DEFENSE ANSWER\n1. PRIVATE NUMBERED DEFENSE\n### Section 5: Answer Key\n";
  content.solutionMarkdown += "\n#### Exemplary Candidate Defense Response\nPRIVATE EXEMPLARY DEFENSE\n### Section 6: End\n";
  content.solutionMarkdown += "\n#### Candidate Exemplary Response\nPRIVATE EXEMPLARY RESPONSE\n#### Model Candidate Viva Defense (Exemplary Academic Performance)\nPRIVATE VIVA DEFENSE\n#### 考生模范答辩陈述 (Exemplary Defense Response)\nPRIVATE CHINESE DEFENSE\n### Section 7: End\n";
  content.subjectiveTasks.push({ id: "legacy-model", kind: "speaking", sourceNumber: "1", prompt: "PRIVATE NUMBERED DEFENSE", assessed: false });
  content.subjectiveTasks.push({ id: "legacy-exemplary", kind: "speaking", sourceNumber: "2", prompt: "PRIVATE EXEMPLARY DEFENSE", assessed: false });
  content.subjectiveTasks.push({ id: "legacy-response", kind: "speaking", sourceNumber: "3", prompt: "PRIVATE EXEMPLARY RESPONSE", assessed: false });
  content.subjectiveTasks.push({ id: "legacy-viva", kind: "speaking", sourceNumber: "4", prompt: "PRIVATE VIVA DEFENSE", assessed: false });
  content.subjectiveTasks.push({ id: "legacy-zh", kind: "speaking", sourceNumber: "5", prompt: "PRIVATE CHINESE DEFENSE", assessed: false });
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1", [attempt.id, JSON.stringify(content)]);
  const resumed = await f.request(`/mock-attempts/${attempt.id}`);
  assert.doesNotMatch(JSON.stringify(resumed), /PRIVATE NUMBERED DEFENSE/);
  assert.doesNotMatch(JSON.stringify(resumed), /PRIVATE EXEMPLARY DEFENSE/);
  assert.doesNotMatch(JSON.stringify(resumed), /PRIVATE EXEMPLARY RESPONSE|PRIVATE VIVA DEFENSE|PRIVATE CHINESE DEFENSE/);
  assert.ok(resumed.subjectiveTasks.some((task: {id: string}) => task.id === attempt.subjectiveTasks[0].id));
  assert.equal(resumed.form.subjectiveTaskCount, resumed.subjectiveTasks.length);
  const answers = { [attempt.questions[0].id]: "B", [attempt.subjectiveTasks[0].id]: "The source identifies beta as the second word." };
  const result = await f.request(`/mock-attempts/${attempt.id}/submit`, "POST", { requestId: randomUUID(), answers, expectedRevision: 0 });
  assert.equal(result.unassessedTasks, 1);
  assert.equal(result.subjectiveFeedback.length, 1);
  const events = await f.db.query("SELECT source_id FROM learning_streak_events WHERE user_id=$1 AND kind='mock'", [f.a.userId]);
  assert.equal(events.rows.length, 1);
});

test("legacy merged examiner prompt is redacted in the owner HTTP view", async t => {
  const f = await fixture(t), attempt = await f.issue();
  const row = (await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1", [attempt.id])).rows[0]!;
  const content = row.content;
  content.subjectiveTasks[0].prompt = "Examiner Prompt 1: Explain the first idea.\n*Candidate Response 1: PRIVATE FIRST MODEL*\nExaminer Prompt 2: Explain the second idea.\n*Candidate Response 2: PRIVATE SECOND MODEL*";
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1", [attempt.id, JSON.stringify(content)]);
  const resumed = await f.request(`/mock-attempts/${attempt.id}`);
  assert.match(resumed.subjectiveTasks[0].prompt, /first idea/);
  assert.doesNotMatch(JSON.stringify(resumed), /PRIVATE FIRST MODEL|PRIVATE SECOND MODEL/);
});

test("legacy academic model defense is redacted in the owner HTTP view", async t => {
  const f = await fixture(t), attempt = await f.issue();
  const row = (await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1", [attempt.id])).rows[0]!;
  const content = row.content;
  content.subjectiveTasks[0].prompt = 'Lead Examiner Inquiry:\nDefend the thesis.\nCandidate C2 Academic Model Defense:\nPRIVATE ACADEMIC MODEL ANSWER.';
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1", [attempt.id, JSON.stringify(content)]);
  const resumed = await f.request(`/mock-attempts/${attempt.id}`);
  assert.match(resumed.subjectiveTasks[0].prompt, /Defend the thesis/);
  assert.doesNotMatch(JSON.stringify(resumed), /PRIVATE ACADEMIC MODEL ANSWER/);
});

test("reference text is private until submission, owner-only, and preserved on replay", async t => {
  const f = await fixture(t), attempt = await f.issue();
  const row = (await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1", [attempt.id])).rows[0]!;
  const content = row.content;
  content.subjectiveTasks[0].prompt = 'Explain the mechanism.';
  content.subjectiveTasks[0].sourceNumber = '1.1';
  content.subjectiveTasks[0].kind = 'written-response';
  content.solutionMarkdown = '### Section 1: Reading\n**Question 1.1 (Inference):**\nExplain the mechanism.\n### Section 5: Analytical Answer Key\n**Rationale 1.1:** A <script>untrusted</script> model response.';
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1", [attempt.id, JSON.stringify(content)]);
  const path = `/mock-attempts/${attempt.id}/rubric`;
  const active = await f.request(`/mock-attempts/${attempt.id}`);
  assert.doesNotMatch(JSON.stringify(active), /untrusted|referenceText/);
  await f.request(path, 'GET', undefined, f.a, 409);
  await f.request(path, 'GET', undefined, f.b, 404);
  const command = {requestId: randomUUID(), answers: {[attempt.questions[0].id]:'B', [attempt.subjectiveTasks[0].id]:'A response.'}, expectedRevision:0};
  const result = await f.request(`/mock-attempts/${attempt.id}/submit`, 'POST', command);
  assert.equal(result.subjectiveFeedback[0].referenceText, 'A <script>untrusted</script> model response.');
  assert.deepEqual(await f.request(`/mock-attempts/${attempt.id}/submit`, 'POST', command), result);
  assert.deepEqual(await f.request(path), result.subjectiveFeedback);
  await f.request(path, 'GET', undefined, f.b, 404);
});

test("long essay exemplar stays private until owner submission", async t => {
  const f = await fixture(t), attempt = await f.issue();
  const row = (await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1", [attempt.id])).rows[0]!;
  const content = row.content;
  const model = 'A complete source exemplar with evidence. '.repeat(75).trim();
  content.sourceStartLine = 1;
  content.subjectiveTasks = [{...content.subjectiveTasks[0], prompt:'*Writing Prompt:* Discuss kinetic stabilization.', sourceNumber:'task-3', kind:'writing'}];
  content.solutionMarkdown = `## Test 1: Practice\n### SECTION 2: C2 ADVANCED ACADEMIC DISCURSIVE ESSAY\n#### Essay Prompt & Evaluation Rubric (Band 5 Exemplar)\n*Writing Prompt:* Discuss kinetic stabilization.\n#### Exemplary Band 5 Benchmark Model Essay\n${model}\n### SECTION 3: LISTENING\n`;
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1", [attempt.id, JSON.stringify(content)]);
  const path = `/mock-attempts/${attempt.id}/rubric`;
  const active = await f.request(`/mock-attempts/${attempt.id}`);
  assert.doesNotMatch(JSON.stringify(active), /complete source exemplar|referenceText/);
  await f.request(path, 'GET', undefined, f.a, 409);
  await f.request(path, 'GET', undefined, f.b, 404);
  const command = {requestId:randomUUID(), answers:{[attempt.questions[0].id]:'B', [attempt.subjectiveTasks[0].id]:'A response.'}, expectedRevision:0};
  const result = await f.request(`/mock-attempts/${attempt.id}/submit`, 'POST', command);
  assert.equal(result.subjectiveFeedback[0].referenceText,model);
  assert.deepEqual(result.subjectiveFeedback[0].keypoints,[]);
  assert.deepEqual(await f.request(path),result.subjectiveFeedback);
  await f.request(path,'GET',undefined,f.b,404);
});

test('inline benchmark essay is private before submission and owner-only afterward', async t => {
  const f = await fixture(t), attempt = await f.issue();
  const row = (await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1", [attempt.id])).rows[0]!;
  const content = row.content;
  const model = 'A complete benchmark source answer. '.repeat(75).trim();
  content.sourceStartLine = 1;
  content.subjectiveTasks = [{...content.subjectiveTasks[0],prompt:'Writing Prompt:\nExplain the mechanism.',sourceNumber:'task-2',kind:'writing'}];
  content.solutionMarkdown = `## Test 1: Practice\n### Section 2: Research Writing Task\n**Writing Prompt:**\nExplain the mechanism.\n**Benchmark Model Essay:**\n${model}\n### Section 3: Listening\n`;
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1", [attempt.id,JSON.stringify(content)]);
  const path = `/mock-attempts/${attempt.id}/rubric`;
  const active = await f.request(`/mock-attempts/${attempt.id}`);
  assert.doesNotMatch(JSON.stringify(active),/complete benchmark source answer|referenceText/);
  await f.request(path,'GET',undefined,f.a,409);
  await f.request(path,'GET',undefined,f.b,404);
  const command = {requestId:randomUUID(),answers:{[attempt.questions[0].id]:'B',[attempt.subjectiveTasks[0].id]:'A response.'},expectedRevision:0};
  const result = await f.request(`/mock-attempts/${attempt.id}/submit`,'POST',command);
  assert.equal(result.subjectiveFeedback[0].referenceText,model);
  assert.deepEqual(result.subjectiveFeedback[0].keypoints,[]);
  assert.deepEqual(await f.request(path),result.subjectiveFeedback);
  await f.request(path,'GET',undefined,f.b,404);
});

test('analytical model is private before submission and owner-only afterward', async t => {
  const f=await fixture(t),attempt=await f.issue();
  const row=(await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1",[attempt.id])).rows[0]!;
  const content=row.content,model='- SOURCE ANALYTICAL EXPLANATION.';
  content.sourceStartLine=1;
  content.subjectiveTasks=[{...content.subjectiveTasks[0],prompt:'Explain the mechanism.',sourceNumber:'task-2',kind:'writing'}];
  content.solutionMarkdown=`## Test 1: Practice\n### Part 3: Analytical Problem & Synthesis\nExplain the mechanism.\n*Model Response & Key Points:*\n${model}\n### Part 4: Evaluative Writing Task\n`;
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1",[attempt.id,JSON.stringify(content)]);
  const path=`/mock-attempts/${attempt.id}/rubric`,active=await f.request(`/mock-attempts/${attempt.id}`);
  assert.doesNotMatch(JSON.stringify(active),/SOURCE ANALYTICAL EXPLANATION|referenceText/);
  await f.request(path,'GET',undefined,f.a,409);
  await f.request(path,'GET',undefined,f.b,404);
  const command={requestId:randomUUID(),answers:{[attempt.questions[0].id]:'B',[attempt.subjectiveTasks[0].id]:'A response.'},expectedRevision:0};
  const result=await f.request(`/mock-attempts/${attempt.id}/submit`,'POST',command);
  assert.equal(result.subjectiveFeedback[0].referenceText,model);
  assert.deepEqual(result.subjectiveFeedback[0].keypoints,[]);
  assert.deepEqual(await f.request(path),result.subjectiveFeedback);
  await f.request(path,'GET',undefined,f.b,404);
});

test('Vietnamese analytical model is private before submission and owner-only afterward', async t => {
  const f=await fixture(t),attempt=await f.issue();
  const row=(await f.db.query<{content: any}>("SELECT content FROM learning_mock_attempts WHERE id=$1",[attempt.id])).rows[0]!;
  const content=row.content,model='- PRIVATE VIETNAMESE SOURCE EXPLANATION.';
  content.sourceStartLine=1;
  content.subjectiveTasks=[{...content.subjectiveTasks[0],prompt:'Contrast the two mechanisms.',sourceNumber:'task-2',kind:'writing'}];
  content.solutionMarkdown=`## Test 1: Practice\n### Phần 3: Phân Tích Cơ Chế & Bài Toán Khoa Học Chuyên Ngành\nContrast the two mechanisms.\n*Model Solution & Key Analytical Principles:*\n${model}\n### Phần 4: C2 Writing Benchmark\n`;
  await f.db.query("UPDATE learning_mock_attempts SET content=$2 WHERE id=$1",[attempt.id,JSON.stringify(content)]);
  const path=`/mock-attempts/${attempt.id}/rubric`,active=await f.request(`/mock-attempts/${attempt.id}`);
  assert.doesNotMatch(JSON.stringify(active),/PRIVATE VIETNAMESE SOURCE EXPLANATION|referenceText/);
  await f.request(path,'GET',undefined,f.a,409);
  await f.request(path,'GET',undefined,f.b,404);
  const command={requestId:randomUUID(),answers:{[attempt.questions[0].id]:'B',[attempt.subjectiveTasks[0].id]:'A response.'},expectedRevision:0};
  const result=await f.request(`/mock-attempts/${attempt.id}/submit`,'POST',command);
  assert.equal(result.subjectiveFeedback[0].referenceText,model);
  assert.deepEqual(result.subjectiveFeedback[0].keypoints,[]);
  assert.deepEqual(await f.request(path),result.subjectiveFeedback);
  await f.request(path,'GET',undefined,f.b,404);
});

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
