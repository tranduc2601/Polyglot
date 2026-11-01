import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  computeMonotonicCooldownRemaining,
  executeSafetyActionHandler,
  type SafetyActionResult,
} from "../polyglot-workspace/a-staging-v5/v5b-remediated-ui/matchmaking-safety-and-cooldown.js";

import {
  computeMonotonicCooldownRemaining as computeMonotonicWeb,
  executeSafetyActionHandler as executeSafetyWeb,
} from "../apps/web/src/matchmaking-safety-and-cooldown.js";

import {
  TimezoneSettings,
  TIMEZONE_TEXT,
  CANONICAL_TIMEZONES,
} from "../apps/web/src/timezone-settings.js";
import type { User } from "../packages/contracts/index.js";

// ---------------------------------------------------------------------------
// TEST 1: computeMonotonicCooldownRemaining - Monotonic Decrement With ServerTime
// ---------------------------------------------------------------------------
test("QUEUE-81: computeMonotonicCooldownRemaining decrements properly when serverTime is fixed and nowMs advances", () => {
  for (const fn of [computeMonotonicCooldownRemaining, computeMonotonicWeb]) {
    const result1 = fn({
      serverTime: "2026-10-30T10:00:00Z",
      cooldownUntil: "2026-10-30T10:00:30Z",
      receivedAtMs: 1000,
      nowMs: 11000, // 10 seconds elapsed since reception
    });
    // Must return 20, NOT 30!
    assert.equal(result1, 20, "10s elapsed must decrement remaining time from 30s to 20s");

    const result2 = fn({
      serverTime: "2026-10-30T10:00:00Z",
      cooldownUntil: "2026-10-30T10:00:30Z",
      receivedAtMs: 1000,
      nowMs: 31000, // 30 seconds elapsed
    });
    assert.equal(result2, 0, "30s elapsed must reach 0s");
  }
});

test("QUEUE-81: computeMonotonicCooldownRemaining handles retryAfterSeconds with client elapsed time", () => {
  for (const fn of [computeMonotonicCooldownRemaining, computeMonotonicWeb]) {
    const result = fn({
      retryAfterSeconds: 60,
      receivedAtMs: 1000,
      nowMs: 16000, // 15s elapsed
    });
    assert.equal(result, 45, "60s - 15s elapsed must equal 45s");
  }
});

// ---------------------------------------------------------------------------
// TEST 2: executeSafetyActionHandler - No Synthetic Default True
// ---------------------------------------------------------------------------
test("QUEUE-81: executeSafetyActionHandler returns false for unconfirmed flags when callback returns empty object", async () => {
  for (const fn of [executeSafetyActionHandler, executeSafetyWeb]) {
    const res: SafetyActionResult = await fn({
      action: "report",
      callback: async () => ({}),
      language: "vi",
    });

    // Action field must be defined
    assert.equal(res.action, "report", "action must be set to 'report'");

    // Flags must be strictly false when server doesn't confirm
    assert.equal(res.snapshotFrozen, false, "snapshotFrozen must be false when server returns {}");
    assert.equal(res.pairLocked, false, "pairLocked must be false when server returns {}");
    assert.equal(res.sessionsClosed, false, "sessionsClosed must be false when server returns {}");

    // Notice must reflect submission, not false snapshot freeze
    assert.match(res.successNotice ?? "", /Đã gửi yêu cầu lên máy chủ/i, "Notice must say 'Đã gửi yêu cầu lên máy chủ'");
    assert.doesNotMatch(res.successNotice ?? "", /Đã đóng băng sự kiện/i, "Notice must NOT claim snapshot was frozen");
  }
});

// ---------------------------------------------------------------------------
// TEST 3: executeSafetyActionHandler - Action field present on error for retry
// ---------------------------------------------------------------------------
test("QUEUE-81: executeSafetyActionHandler populates action field and canRetry on failure", async () => {
  for (const fn of [executeSafetyActionHandler, executeSafetyWeb]) {
    const res: SafetyActionResult = await fn({
      action: "camera-withdrawal",
      callback: async () => {
        throw new Error("Network timeout");
      },
      language: "en",
    });

    assert.equal(res.action, "withdraw-camera", "action must be normalized to 'withdraw-camera'");
    assert.equal(res.status, "error");
    assert.equal(res.canRetry, true);
    assert.equal(res.snapshotFrozen, false);
    assert.equal(res.pairLocked, false);
    assert.equal(res.sessionsClosed, false);
  }
});

// ---------------------------------------------------------------------------
// TEST 4: TimezoneSettings Component - Renders V5A Timezone & Streak Matrix
// ---------------------------------------------------------------------------
test("QUEUE-81: TimezoneSettings renders 30-day rate limit warning and 4 qualifying streak conditions", () => {
  const dummyUser: User = {
    id: "usr-1",
    name: "Learner One",
    email: "learner@example.com",
    role: "learner",
    uiLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    ianaTimezone: "Asia/Ho_Chi_Minh",
    timezoneRevision: 1,
    timezoneChangeAllowedAt: null,
    ageAssurance: "verified",
    dateOfBirth: "2000-01-01",
  };

  const markupVi = renderToStaticMarkup(
    React.createElement(TimezoneSettings, {
      user: dummyUser,
      locale: "vi",
    })
  );

  assert.ok(markupVi.includes("Asia/Ho_Chi_Minh"), "Must render current timezone");
  assert.ok(markupVi.includes("720"), "Must state 720 hours cooldown");
  assert.ok(markupVi.includes("30"), "Must state 30 days lock");
  assert.ok(markupVi.includes("completed lesson"), "Must include completed lesson condition");
  assert.ok(markupVi.includes("due SRS"), "Must include due SRS condition");
  assert.ok(markupVi.includes("complete mock"), "Must include complete mock condition");
  assert.ok(markupVi.includes("checkpoint"), "Must include checkpoint condition");
  assert.ok(markupVi.includes("New-card self-rating"), "Must state disqualified activities");

  // Test Cooldown active badge when locked
  const lockedUser: User = {
    ...dummyUser,
    timezoneChangeAllowedAt: new Date(Date.now() + 86400000 * 15).toISOString(),
  };

  const markupLocked = renderToStaticMarkup(
    React.createElement(TimezoneSettings, {
      user: lockedUser,
      locale: "en",
    })
  );

  assert.ok(markupLocked.includes("timezone-cooldown-badge"), "Must render cooldown badge when in cooldown");
  assert.ok(markupLocked.includes("Timezone Change Cooldown Active"), "Must display cooldown active header in EN");
});
