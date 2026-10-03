import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
const base = "http://localhost:8088";
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8", windowsHide: true });
for (const name of ["tutor", "learning"]) {
  const inspected = JSON.parse(
    docker("inspect", `polyglot-local-${name}-1`),
  )[0];
  assert.equal(
    inspected.Config.Labels["com.docker.compose.project"],
    "polyglot-local",
  );
  assert.equal(inspected.Config.Labels["com.docker.compose.service"], name);
}
let cookie = "";
async function call(path, method = "GET", body) {
  const response = await fetch(`${base}/api/v1${path}`, {
    method,
    signal: AbortSignal.timeout(7000),
    headers: {
      Origin: base,
      ...(cookie ? { cookie } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return { status: response.status, payload: await response.json() };
}
async function wait(service) {
  for (let i = 0; i < 30; i++) {
    try {
      const status = await call("/status");
      if (status.payload.data.services[service] === "ready") return;
    } catch {}
    await delay(250);
  }
  throw new Error(`${service} did not recover`);
}
const registered = await call("/auth/register", "POST", {
  dateOfBirth: "2000-01-01",
  email: `resilience-${randomUUID()}@example.invalid`,
  name: "Resilience test",
  password: randomUUID(),
});
assert.equal(registered.status, 201);
let stopped = false;
try {
  docker("stop", "polyglot-local-tutor-1");
  stopped = true;
  assert.equal((await call("/courses")).status, 200);
  assert.equal(
    (
      await call("/tutor/help", "POST", {
        lessonId: "en-introductions",
        question: "What does student mean?",
        locale: "en",
      })
    ).status,
    503,
  );
  assert.equal(
    (await call("/enrollments", "POST", { courseId: "en-everyday", goals: [] }))
      .status,
    201,
  );
  const placement = (
    await call("/placement", "POST", { courseId: "en-everyday" })
  ).payload.data;
  const placementAnswers = {
    "en-introductions-q1": "am",
    "en-introductions-q2": "student",
    "en-introductions-q3": "I am a student",
    "en-greetings-q1": "name",
    "en-greetings-q2": "meet",
    "en-greetings-q3": "My name is Lan",
  };
  assert.equal(
    (
      await call(`/attempts/${placement.id}/submit`, "POST", {
        answers: placementAnswers,
      })
    ).status,
    200,
  );
  const attempt = (
    await call("/attempts", "POST", {
      lessonId: "en-introductions",
      mode: "practice",
    })
  ).payload.data;
  const completed = await call(`/attempts/${attempt.id}/submit`, "POST", {
    answers: Object.fromEntries(Object.entries(placementAnswers).slice(0, 3)),
  });
  assert.equal(completed.payload.data.score, 100);
} finally {
  if (stopped) docker("start", "polyglot-local-tutor-1");
}
await wait("tutor");
docker("restart", "polyglot-local-learning-1");
await wait("learning");
const dashboard = await call("/dashboard");
assert.equal(dashboard.payload.data.completed, 1);
assert.equal(dashboard.payload.data.studySessions, 1);
const delays = [];
await Promise.all(
  Array.from({ length: 50 }, async () => {
    const start = performance.now();
    assert.equal((await call("/courses")).status, 200);
    delays.push(performance.now() - start);
  }),
);
delays.sort((a, b) => a - b);
console.log(
  JSON.stringify({
    tutorOutage: "core learning and grading stayed usable",
    learningRestart: "completion and session persisted",
    catalogRequests: 50,
    p50Ms: Math.round(delays[24]),
    p95Ms: Math.round(delays[47]),
    maxMs: Math.round(delays.at(-1)),
    scope: "local Docker HTTP functional burst, not production capacity",
  }),
);
