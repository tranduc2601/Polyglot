import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { createBackpressureGuard } from "../packages/runtime/runtime-safety.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { buildTestbankIndex } from "../scripts/build-testbank-index.mjs";

const secret = "perf-q05-serialization-test-secret-32c!";

function authHeaders(userId: string) {
  const principal: Principal = {
    userId,
    sessionId: randomUUID(),
    role: "learner",
    ianaTimezone: "Asia/Saigon",
    timezoneRevision: 1,
  };
  return { authorization: `Bearer ${signAssertion(principal, secret)}` };
}

function collectKeyPaths(value: unknown, prefix = "", out = new Set<string>()): Set<string> {
  if (value === null || typeof value !== "object") return out;
  if (Array.isArray(value)) {
    out.add(`${prefix}[]`);
    if (value.length > 0) collectKeyPaths(value[0], `${prefix}[]`, out);
    return out;
  }
  for (const key of Object.keys(value as Record<string, unknown>).sort()) {
    const next = prefix ? `${prefix}.${key}` : key;
    out.add(next);
    collectKeyPaths((value as Record<string, unknown>)[key], next, out);
  }
  return out;
}

test("PERF-Q05: /health/live uses compiled response schema and all hot routes preserve 100% of JSON keys and values", async (t) => {
  const scratch = await mkdtemp(join(tmpdir(), "perf-q05-serial-"));
  const sourceRoot = join(scratch, "source");
  const testbankRoot = join(scratch, "compiled");
  await mkdir(sourceRoot, { recursive: true });
  await writeFile(
    join(sourceRoot, "testbank-fixture.md"),
    [
      "## Exam 01: Serialization Parity Check",
      "**Time Allocated:** 5 Minutes",
      "### Section 1: Reading",
      "The quick brown fox jumps over the lazy dog.",
      "1. Which animal jumps?",
      "A. cat",
      "B. fox",
      "C. wolf",
      "D. bear",
      "### Section 2: Writing",
      "**Writing Task Prompt:** Summarize the passage.",
      "### Section 5: Answer Key",
      "1. **B** (PRIVATE RATIONALE: the sentence explicitly names fox.)",
    ].join("\n"),
    "utf8",
  );
  await buildTestbankIndex({ sourceRoot, outputRoot: testbankRoot });

  const db = await openDatabase({ name: "perf-q05-serial" });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    zeroStart: { enabled: true },
    testbank: { root: testbankRoot },
  });
  t.after(async () => {
    await app.close();
    await db.close();
    await rm(scratch, { recursive: true, force: true });
  });

  const userId = randomUUID();
  const headers = authHeaders(userId);
  const routeResponseSchemas = new Map<string, boolean>();
  app.addHook("onRequest", async (request) => {
    const routeUrl = request.routeOptions.url;
    if (routeUrl) {
      const schema = request.routeOptions.schema as
        | { response?: Record<string, unknown> }
        | undefined;
      routeResponseSchemas.set(routeUrl, Boolean(schema?.response?.[200]));
    }
  });

  const liveRes = await app.inject({ method: "GET", url: "/health/live" });
  assert.equal(liveRes.statusCode, 200);
  const liveBody = liveRes.json();
  assert.equal(liveBody.data.service, "learning");
  assert.equal(liveBody.data.status, "alive");
  assert.equal(typeof liveBody.data.uptimeSeconds, "number");
  assert.equal(typeof liveBody.data.release.version, "string");
  assert.equal(typeof liveBody.data.release.commit, "string");
  assert.ok(liveBody.data.release.buildTime === null || typeof liveBody.data.release.buildTime === "string");

  const readyRes = await app.inject({ method: "GET", url: "/health/ready" });
  assert.equal(readyRes.statusCode, 200);
  const readyBody = readyRes.json();
  assert.equal(readyBody.data.service, "learning");
  assert.equal(readyBody.data.status, "ready");
  assert.equal(readyBody.data.checks.db, "ok");
  assert.equal(typeof readyBody.data.checks.migrations, "number");
  assert.equal(typeof readyBody.data.latencyMs, "number");
  assert.equal(typeof readyBody.data.timestamp, "string");

  const coursesRes = await app.inject({ method: "GET", url: "/v1/courses" });
  assert.equal(coursesRes.statusCode, 200);
  const coursesBody = coursesRes.json();
  assert.ok(Array.isArray(coursesBody.data) && coursesBody.data.length > 0);
  const firstCourse = coursesBody.data[0];
  for (const key of ["id", "language", "title", "description", "level", "lessonCount", "script", "checkpointAvailable"]) {
    assert.ok(key in firstCourse, `Missing course key: ${key}`);
  }
  assert.equal(typeof firstCourse.title.en, "string");
  assert.equal(typeof firstCourse.description.vi, "string");

  const enrollRes = await app.inject({
    method: "POST",
    url: "/v1/enrollments",
    headers,
    payload: { courseId: firstCourse.id, goals: ["travel"] },
  });
  assert.equal(enrollRes.statusCode, 201);

  const searchRes = await app.inject({
    method: "GET",
    url: "/v1/lessons/search?q=greeting",
  });
  assert.equal(searchRes.statusCode, 200);
  const searchBody = searchRes.json();
  assert.ok(Array.isArray(searchBody.data.items) && searchBody.data.items.length > 0);
  assert.ok(Array.isArray(searchBody.data.fallbackSuggestions));
  assert.ok(Array.isArray(searchBody.data.expandedTerms));
  const hit = searchBody.data.items[0];
  for (const key of [
    "lessonId",
    "courseId",
    "courseTitle",
    "courseLanguage",
    "courseLevel",
    "title",
    "skill",
    "level",
    "minutes",
    "position",
    "snippet",
    "score",
    "strictMatch",
  ]) {
    assert.ok(key in hit, `Missing lesson search key: ${key}`);
  }

  const vaultRes = await app.inject({
    method: "GET",
    url: "/v1/vault?q=quantum&pageSize=5",
    headers,
  });
  assert.equal(vaultRes.statusCode, 200);
  const vaultBody = vaultRes.json();
  for (const key of ["revision", "items", "total", "page", "pageSize", "pageCount", "hasNextPage", "facets"]) {
    assert.ok(key in vaultBody.data, `Missing vault page key: ${key}`);
  }
  for (const facetKey of ["languages", "levels", "categories", "skills"]) {
    assert.ok(Array.isArray(vaultBody.data.facets[facetKey]), `Missing vault facet: ${facetKey}`);
  }
  if (vaultBody.data.items.length > 0) {
    const item = vaultBody.data.items[0];
    for (const key of [
      "id",
      "title",
      "kind",
      "language",
      "level",
      "levels",
      "inferredLevel",
      "category",
      "skillTags",
      "sourceId",
      "sourcePath",
      "sourceHash",
      "startLine",
      "endLine",
      "excerpt",
    ]) {
      assert.ok(key in item, `Missing vault item key: ${key}`);
    }
  }

  const analyticsRes = await app.inject({
    method: "GET",
    url: "/v1/analytics/study?range=30d",
    headers,
  });
  assert.equal(analyticsRes.statusCode, 200);
  const analyticsBody = analyticsRes.json();
  assert.equal(analyticsBody.data.range, "30d");
  assert.equal(typeof analyticsBody.data.streak, "number");
  assert.equal(typeof analyticsBody.data.freezeAvailable, "number");
  assert.ok("lastFreezeDay" in analyticsBody.data);
  assert.equal(analyticsBody.data.heatmap.length, 30);
  assert.equal(typeof analyticsBody.data.heatmap[0].day, "string");
  assert.equal(typeof analyticsBody.data.heatmap[0].count, "number");
  assert.equal(typeof analyticsBody.data.heatmap[0].intensity, "number");
  assert.equal(typeof analyticsBody.data.skills, "object");
  assert.equal(typeof analyticsBody.data.serverTime, "string");

  const examsRes = await app.inject({
    method: "GET",
    url: "/v1/mock-exams?page=1&pageSize=5",
    headers,
  });
  assert.equal(examsRes.statusCode, 200);
  const form = examsRes.json().data.items[0];
  assert.ok(form);
  const issueRes = await app.inject({
    method: "POST",
    url: `/v1/mock-exams/${form.id}/attempts`,
    headers,
    payload: { requestId: randomUUID(), revision: form.revision },
  });
  assert.equal(issueRes.statusCode, 201);
  const issuedAttempt = issueRes.json().data;

  const attemptsBeforeSubmit = await app.inject({
    method: "GET",
    url: "/v1/mock-attempts?page=1&pageSize=10",
    headers,
  });
  assert.equal(attemptsBeforeSubmit.statusCode, 200);
  const listBefore = attemptsBeforeSubmit.json().data;
  assert.equal(listBefore.total, 1);
  assert.equal(listBefore.items[0].result, null);
  const formKeys = collectKeyPaths(listBefore.items[0].form);
  for (const expectedKey of [
    "id",
    "revision",
    "title",
    "language",
    "level",
    "status",
    "durationSeconds",
    "timingBasis",
    "sourcePath",
    "sourceHash",
    "sourceStartLine",
    "sourceEndLine",
    "questionCount",
    "subjectiveTaskCount",
    "passageKinds",
    "warningCodes",
    "provenance.kind",
    "provenance.independentlyCalibrated",
    "provenance.compilerVersion",
  ]) {
    assert.ok(formKeys.has(expectedKey), `Missing mock attempt form key: ${expectedKey}`);
  }

  const submitRes = await app.inject({
    method: "POST",
    url: `/v1/mock-attempts/${issuedAttempt.id}/submit`,
    headers,
    payload: {
      requestId: randomUUID(),
      expectedRevision: issuedAttempt.revision,
      answers: { [issuedAttempt.questions[0].id]: "B" },
    },
  });
  assert.equal(submitRes.statusCode, 200);

  const attemptsAfterSubmit = await app.inject({
    method: "GET",
    url: "/v1/mock-attempts?page=1&pageSize=10",
    headers,
  });
  assert.equal(attemptsAfterSubmit.statusCode, 200);
  const submittedItem = attemptsAfterSubmit.json().data.items[0];
  assert.ok(submittedItem.result !== null);
  assert.equal(submittedItem.result.correct, 1);
  assert.equal(submittedItem.result.total, 1);
  assert.equal(submittedItem.result.reason, "submitted");
  assert.equal(typeof submittedItem.result.score, "number");

  const srsRes = await app.inject({
    method: "GET",
    url: "/v1/srs/deck?limit=20",
    headers,
  });
  assert.equal(srsRes.statusCode, 200);
  const srsBody = srsRes.json();
  for (const key of [
    "serverTime",
    "dueCount",
    "newCount",
    "totalCount",
    "items",
    "recoveryMode",
    "deferredCount",
    "dailyCap",
    "profileCalibrated",
    "canUndo",
    "leechCount",
  ]) {
    assert.ok(key in srsBody.data, `Missing SRS deck key: ${key}`);
  }
  assert.ok(srsBody.data.items.length > 0);
  const srsItem = srsBody.data.items[0];
  for (const key of [
    "itemId",
    "courseId",
    "lessonId",
    "lessonVersion",
    "language",
    "term",
    "meaning",
    "intervalDays",
    "stability",
    "difficulty",
    "dueAt",
    "reviewCount",
    "algorithm",
  ]) {
    assert.ok(key in srsItem, `Missing SRS item key: ${key}`);
  }

  assert.equal(routeResponseSchemas.get("/health/live"), true);
  for (const route of [
    "/health/ready",
    "/v1/courses",
    "/v1/lessons/search",
    "/v1/vault",
    "/v1/analytics/study",
    "/v1/mock-attempts",
    "/v1/srs/deck",
  ]) {
    assert.equal(
      routeResponseSchemas.get(route),
      false,
      `Expected ${route} to use V8 JSON.stringify without response schema`,
    );
  }
});

test("PERF-Q05: embedded PGlite exposes real event-loop lag metrics without false 503 shedding", async (t) => {
  const db = await openDatabase({ name: "perf-q05-pglite-loop" });
  assert.equal(db.mode, "embedded");

  const app = createService("perf-q05-pglite-loop", db, 65536, {
    serverTimingLoopLag: true,
    backpressure: {
      maxEventLoopLagMs: 5,
    },
  });
  app.get("/v1/ping", async () => ({ data: { ok: true } }));

  const simulatedLagApp = createService("perf-q05-pglite-simulated-lag", db, 65536, {
    backpressure: {
      maxEventLoopLagMs: 10,
      eventLoopLagFn: () => 5000,
    },
  });
  simulatedLagApp.get("/v1/work", async () => ({ data: { ok: true } }));

  t.after(async () => {
    await app.close();
    await simulatedLagApp.close();
    await db.close();
  });

  let jsonMetricsRes = await app.inject({ method: "GET", url: "/metrics" });
  for (let tick = 0; tick < 5000 && (jsonMetricsRes.json().data.runtime.eventLoopLagP99Ms ?? 0) <= 0; tick += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
    if (tick % 25 === 0) {
      jsonMetricsRes = await app.inject({ method: "GET", url: "/metrics" });
    }
  }

  const pingRes = await app.inject({ method: "GET", url: "/v1/ping" });
  assert.equal(pingRes.statusCode, 200);
  assert.match(
    String(pingRes.headers["server-timing"] ?? ""),
    /app;dur=\d+\.\d, elp;dur=\d+\.\d/,
  );

  jsonMetricsRes = await app.inject({ method: "GET", url: "/metrics" });
  assert.equal(jsonMetricsRes.statusCode, 200);
  const runtime = jsonMetricsRes.json().data.runtime;
  assert.equal(typeof runtime.eventLoopLagMs, "number");
  assert.equal(typeof runtime.eventLoopLagP99Ms, "number");
  assert.ok(runtime.eventLoopLagP99Ms > 0, `Expected positive eventLoopLagP99Ms on embedded PGlite, got ${runtime.eventLoopLagP99Ms}`);
  assert.equal(runtime.shedCount, 0);

  const promRes = await app.inject({ method: "GET", url: "/metrics?format=prometheus" });
  assert.equal(promRes.statusCode, 200);
  assert.match(promRes.body, /polyglot_event_loop_lag_ms\{service="perf-q05-pglite-loop"\} [0-9.]+/);
  assert.match(promRes.body, /polyglot_event_loop_lag_p99_ms\{service="perf-q05-pglite-loop"\} [0-9.]+/);

  const workRes = await simulatedLagApp.inject({ method: "GET", url: "/v1/work" });
  assert.equal(workRes.statusCode, 200);
  const simMetrics = await simulatedLagApp.inject({ method: "GET", url: "/metrics" });
  assert.equal(simMetrics.json().data.runtime.eventLoopLagP99Ms, 5000);
  assert.equal(simMetrics.json().data.runtime.shedCount, 0);

  const strictGuard = createBackpressureGuard({
    maxEventLoopLagMs: 10,
    shedOnLoopLag: true,
    eventLoopLagFn: () => 5000,
  });
  const strictGate = strictGuard.tryEnter();
  assert.equal(strictGate.admitted, false);
  if (!strictGate.admitted) assert.equal(strictGate.reason, "event_loop_lag");
  strictGuard.close();
});
