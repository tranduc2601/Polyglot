import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { gatewayGroup } from "../apps/gateway/shield.js";
import {
  DEVTOOLS_FLAG_THRESHOLD,
  scoreDevToolsSignals,
} from "../packages/contracts/exam-devtools.js";
import { detectConsoleTamper } from "../apps/web/src/exam-devtools-guard.js";

test("scoreDevToolsSignals evaluates all independent signals without early exit and respects mobile and single-signal margins", () => {
  const mobileFalseWindow = scoreDevToolsSignals({
    windowDeltaTriggered: true,
    isMobileOrNarrow: true,
    consoleLatencyMs: 5,
    consoleTampered: false,
    formatterTriggered: false,
    debuggerLatencyMs: 1,
    presentationMode: "basic",
  });
  assert.equal(mobileFalseWindow.score, 0);
  assert.equal(mobileFalseWindow.flagged, false);
  assert.equal(mobileFalseWindow.certifiedExamScore, false);

  const singleWindowOnly = scoreDevToolsSignals({
    windowDeltaTriggered: true,
    isMobileOrNarrow: false,
    consoleLatencyMs: 4,
    consoleTampered: false,
    formatterTriggered: false,
    debuggerLatencyMs: 1,
    presentationMode: "cinematic",
  });
  assert.equal(singleWindowOnly.score, 25);
  assert.equal(singleWindowOnly.flagged, false);
  assert.deepEqual(singleWindowOnly.reasons, ["window_delta"]);

  const multiSignalHit = scoreDevToolsSignals({
    windowDeltaTriggered: true,
    isMobileOrNarrow: false,
    consoleLatencyMs: 42,
    consoleTampered: true,
    formatterTriggered: true,
    debuggerLatencyMs: 120,
    presentationMode: "cinematic",
  });
  assert.equal(multiSignalHit.score, 100);
  assert.equal(multiSignalHit.flagged, true);
  assert.equal(multiSignalHit.certifiedExamScore, false);
  assert.deepEqual(multiSignalHit.reasons, [
    "window_delta",
    "console_latency",
    "console_tamper",
    "formatter_getter",
    "debugger_pause",
  ]);
  assert.ok(DEVTOOLS_FLAG_THRESHOLD === 55);
});

test("detectConsoleTamper detects console.table override cleanly", () => {
  const fakeLog = () => {};
  const overridden = {
    ...console,
    log: fakeLog,
    table: fakeLog,
    dir: fakeLog,
    debug: fakeLog,
  } as unknown as Console;
  assert.equal(detectConsoleTamper(overridden), true);
  assert.equal(detectConsoleTamper(console), false);
});

test("devtools signal persists manual review flag and non-PII account_audit entry without auto-failing active exam attempt", async () => {
  assert.equal(
    gatewayGroup(`/api/v1/attempts/${randomUUID()}/devtools-signal`),
    "devtools",
  );
  assert.equal(
    gatewayGroup(`/api/v1/mock-attempts/${randomUUID()}/devtools-signal`),
    "devtools",
  );

  const secret = "exam-devtools-integration-secret-32c";
  const identityDb = await openDatabase({ name: "devtools-identity" });
  const learningDb = await openDatabase({ name: "devtools-learning" });
  const identityApp = await createIdentityApp({ db: identityDb, secret });
  const identityUrl = await identityApp.listen({ port: 0, host: "127.0.0.1" });
  const learningApp = await createLegacyLearningApp({
    db: learningDb,
    secret,
    services: { identity: identityUrl },
  });

  try {
    const signup = await identityApp.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Exam Learner",
        email: "exam.learner@example.invalid",
        password: "strong-exam-password-123",
        dateOfBirth: "2000-05-05",
        uiLocale: "vi",
      },
    });
    assert.equal(signup.statusCode, 201);
    const sessionRes = await identityApp.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: signup.json().data.sessionToken },
    });
    assert.equal(sessionRes.statusCode, 200);
    const principal = sessionRes.json().data.principal;
    const userId = principal.userId as string;
    const authHeader = {
      authorization: `Bearer ${signAssertion(principal, secret)}`,
    };

    const coursesRes = await learningApp.inject({
      method: "GET",
      url: "/v1/courses",
      headers: authHeader,
    });
    assert.equal(coursesRes.statusCode, 200);
    const courseList = coursesRes.json().data as { id: string; language?: string }[];
    assert.ok(courseList.length > 0);
    const courseId = (courseList.find((c) => c.language === "en") ?? courseList[0])!.id;

    const enroll = await learningApp.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: authHeader,
      payload: { courseId, goals: [] },
    });
    assert.equal(enroll.statusCode, 201);

    const started = await learningApp.inject({
      method: "POST",
      url: "/v1/placement",
      headers: authHeader,
      payload: { courseId },
    });
    assert.equal(started.statusCode, 201);
    const attemptId = started.json().data.id as string;

    const signalRes = await learningApp.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/devtools-signal`,
      headers: authHeader,
      payload: {
        score: 75,
        flagged: true,
        reasons: ["console_tamper", "debugger_pause"],
        presentationMode: "basic",
      },
    });
    assert.equal(signalRes.statusCode, 200);
    const body = signalRes.json().data;
    assert.equal(body.recorded, true);
    assert.equal(body.manualReviewRequired, true);
    assert.equal(body.certifiedExamScore, false);

    const activeAttempt = await learningApp.inject({
      method: "GET",
      url: `/v1/attempts/${attemptId}`,
      headers: authHeader,
    });
    assert.equal(activeAttempt.statusCode, 200);
    assert.equal(activeAttempt.json().data.result, undefined);
    assert.equal(
      activeAttempt.json().data.integrity?.manualReviewRequired,
      true,
    );
    assert.equal(
      activeAttempt.json().data.integrity?.certifiedExamScore,
      false,
    );

    const auditRows = (
      await identityDb.query<{ actor: string; target: string; action: string }>(
        "SELECT actor, target, action FROM account_audit WHERE actor=$1 ORDER BY created_at DESC",
        [userId],
      )
    ).rows;
    assert.equal(auditRows.length, 1);
    assert.equal(auditRows[0]?.target, attemptId);
    assert.equal(auditRows[0]?.action, "exam_devtools_signal:attempt:review");
    assert.equal(JSON.stringify(auditRows).includes("@"), false);
  } finally {
    await learningApp.close();
    await identityApp.close();
    await learningDb.close();
    await identityDb.close();
  }
});
