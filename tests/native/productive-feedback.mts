import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
const origin = "http://127.0.0.1:5196";
async function account() {
  const response = await fetch(origin + "/api/v1/auth/register", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({
      name: "Feedback protocol",
      email: `protocol-${randomUUID()}@example.invalid`,
      password: "native-feedback-protocol-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    }),
  });
  assert.equal(response.status, 201);
  const cookie = response.headers.get("set-cookie")!.split(";")[0]!;
  return async function request(path: string, body?: unknown) {
    const response = await fetch(origin + "/api/v1" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { cookie, origin, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  };
}
const own = await account(),
  other = await account();
assert.equal(
  (await own("/enrollments", { courseId: "en-a1", goals: [] })).status,
  201,
);
const placement = await own("/placement", { courseId: "en-a1" });
assert.equal(placement.status, 201);
assert.equal(
  (await own(`/attempts/${placement.body.data.id}/submit`, { answers: {} }))
    .status,
  200,
);
const lesson = (await own("/lessons/en-a1-01")).body.data;
const task = lesson.unit.tasks.find(
  (item: { kind: string }) => item.kind === "writing",
);
const submission = {
  requestId: randomUUID(),
  lessonId: lesson.id,
  lessonVersion: lesson.version,
  taskId: task.id,
  expectedRevision: 0,
  text: "Hello. My name is Mina. I is a student from Vietnam. She are a teacher in my English class. I like learning new words with my friends every day.",
  checks: [],
  action: "submit",
};
const repeats = await Promise.all(
  [1, 2, 3].map(() => own("/work", submission)),
);
for (const result of repeats) {
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.data, repeats[0]!.body.data);
}
const work = repeats[0]!.body.data;
assert.equal(work.feedback.issues[0].replacement, "I am");
const edits = await Promise.all(
  ["Kenya", "India"].map((country) =>
    own("/work", {
      ...submission,
      requestId: randomUUID(),
      expectedRevision: 1,
      text: submission.text.replace("Vietnam", country),
    }),
  ),
);
assert.deepEqual(edits.map((item) => item.status).sort(), [200, 409]);
assert.equal((await own(`/work/${work.id}/feedback`)).body.data.length, 2);
assert.deepEqual((await other(`/work/${work.id}/feedback`)).body.data, []);
assert.equal(
  (await own("/study-plan")).body.data.enrollments[0].practice[0].issues[0]
    .code,
  "subject-be",
);
const speechTask = lesson.unit.tasks.find(
  (item: { kind: string }) => item.kind === "speaking",
);
const speech = {
  requestId: randomUUID(),
  clipId: randomUUID(),
  lessonId: lesson.id,
  lessonVersion: lesson.version,
  taskId: speechTask.id,
  wav: (await readFile(".data/learner-experience/speech/en.wav")).toString(
    "base64",
  ),
  consent: true,
  mode: "sample",
  sampleIndex: 0,
};
const recognized = await own("/tutor/speaking", speech);
assert.equal(recognized.status, 200, JSON.stringify(recognized.body));
assert.equal(recognized.body.data.engine, "whisper-base-int8");
assert.equal(recognized.body.data.score, undefined);
assert.ok(recognized.body.data.comparison.missing.length > 0);
const replay = await own("/tutor/speaking", speech);
assert.equal(replay.status, 200);
assert.deepEqual(replay.body.data, recognized.body.data);
assert.equal((await own("/tutor/speaking/history")).body.data.length, 1);
assert.deepEqual((await other("/tutor/speaking/history")).body.data, []);
console.log(
  JSON.stringify({
    nativeHttp: "passed",
    concurrentIdentical: 3,
    concurrentEdits: [200, 409],
    feedbackRevisions: 2,
    transcript: recognized.body.data.transcript,
    sampleComparison: recognized.body.data.comparison,
    privateHistory: "owned",
    fabricatedScore: false,
  }),
);
