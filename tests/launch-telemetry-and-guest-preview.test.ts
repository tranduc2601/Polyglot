import test from "node:test";
import assert from "node:assert/strict";
import module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { openDatabase } from "../packages/runtime/database.js";
import {
  createGatewayApp,
  sanitizeClientTelemetryMessage,
  sanitizeClientTelemetryRoute,
} from "../apps/gateway/app.js";
import { gatewayBodyLimit, gatewayGroup } from "../apps/gateway/shield.js";
import { createLearningApp } from "../apps/learning/app.js";
import type { Locale } from "../packages/contracts/index.js";

(globalThis as typeof globalThis & { React: typeof React }).React = React;

module.registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) {
      return { format: "module", source: "export default {};", shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const FORBIDDEN_WARM_HEX_RE = new RegExp(
  ["\\bamb", "er\\b|#f59e", "0b|#d977", "06|#fbbf", "24|#fcd3", "4d"].join(""),
  "i",
);

const origin = "http://localhost:5173";
const secret = "launch3-telemetry-and-guest-preview-secret-32chars!";

test("LAUNCH-3-A: POST /api/v1/client-errors accepts valid payload (204), rejects extras (400), scrubs PII, enforces 4 KB & rate limit (429), and updates Prometheus counter", async () => {
  assert.equal(gatewayGroup("/api/v1/client-errors", "POST"), "telemetry");
  assert.equal(gatewayBodyLimit("/api/v1/client-errors"), 4096);

  const scrubbedMsg = sanitizeClientTelemetryMessage(
    "Crash for alice@example.com with Bearer eyJhbGciOiJIUzI1NiJ9.payload123.sig123456 at C:\\Users\\alice\\app.ts?token=abc",
  );
  assert.equal(scrubbedMsg.includes("alice@example.com"), false);
  assert.equal(scrubbedMsg.includes("eyJhbGciOiJIUzI1NiJ9"), false);
  assert.equal(scrubbedMsg.includes("C:\\Users\\alice"), false);
  assert.equal(scrubbedMsg.includes("token=abc"), false);
  assert.ok(scrubbedMsg.includes("[redacted-email]"));

  const scrubbedRoute = sanitizeClientTelemetryRoute(
    "/courses/en-a0-survival/0123456789abcdef0123456789abcdef?session=secret",
  );
  assert.equal(scrubbedRoute.includes("session=secret"), false);
  assert.equal(scrubbedRoute.includes("0123456789abcdef0123456789abcdef"), false);

  const app = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret,
    origin,
    internalMetricsAuth: false,
  });

  try {
    const okRes = await app.inject({
      method: "POST",
      url: "/api/v1/client-errors",
      remoteAddress: "198.51.100.10",
      headers: { origin, "content-type": "application/json" },
      payload: {
        kind: "error",
        route: "/courses/en-a0-survival?ref=secret",
        message: "TypeError for user@example.com at /home/user/app.js",
        release: "web-1.0",
      },
    });
    assert.equal(okRes.statusCode, 204, okRes.body);

    const boundaryRes = await app.inject({
      method: "POST",
      url: "/api/v1/client-errors",
      remoteAddress: "198.51.100.10",
      headers: { origin, "content-type": "application/json" },
      payload: {
        kind: "boundary",
        route: "/lesson/en-a0-01",
        message: "Render failure in widget",
      },
    });
    assert.equal(boundaryRes.statusCode, 204, boundaryRes.body);

    const extraFieldRes = await app.inject({
      method: "POST",
      url: "/api/v1/client-errors",
      remoteAddress: "198.51.100.11",
      headers: { origin, "content-type": "application/json" },
      payload: {
        kind: "error",
        message: "Valid message",
        cookie: "should-be-rejected",
      },
    });
    assert.equal(extraFieldRes.statusCode, 400, extraFieldRes.body);

    const oversizedRes = await app.inject({
      method: "POST",
      url: "/api/v1/client-errors",
      remoteAddress: "198.51.100.12",
      headers: { origin, "content-type": "application/json" },
      payload: JSON.stringify({ kind: "error", message: "x".repeat(5000) }),
    });
    assert.equal(oversizedRes.statusCode, 413, oversizedRes.body);

    const metricsRes = await app.inject({
      method: "GET",
      url: "/metrics",
      headers: { accept: "text/plain" },
    });
    assert.equal(metricsRes.statusCode, 200);
    assert.match(metricsRes.body, /polyglot_client_errors_total\{kind="error"\} 1/);
    assert.match(metricsRes.body, /polyglot_client_errors_total\{kind="boundary"\} 1/);
    assert.match(metricsRes.body, /polyglot_client_errors_total\{kind="unhandledrejection"\} 0/);

    let rateLimited = false;
    for (let i = 0; i < 12; i++) {
      const burstRes = await app.inject({
        method: "POST",
        url: "/api/v1/client-errors",
        remoteAddress: "198.51.100.99",
        headers: { origin, "content-type": "application/json" },
        payload: { kind: "unhandledrejection", message: `burst-${i}` },
      });
      if (burstRes.statusCode === 429) {
        rateLimited = true;
        break;
      }
      assert.equal(burstRes.statusCode, 204);
    }
    assert.equal(rateLimited, true, "telemetry rate bucket must return 429 after burst 10");
  } finally {
    await app.close();
  }
});

test("LAUNCH-3-A2: frontend sendClientErrorBeacon deduplicates, caps at 5/session, and stays silent on failure", async () => {
  const mainMod = (await import(
    new URL("../apps/web/src/main.tsx", import.meta.url).href
  )) as {
    clearRecentClientErrorsForTests: () => void;
    sendClientErrorBeacon: (
      entry: {
        kind: "error" | "unhandledrejection" | "boundary";
        message: string;
        route?: string;
        release?: string;
      },
      options?: { force?: boolean },
    ) => boolean;
  };

  mainMod.clearRecentClientErrorsForTests();
  const sentBodies: string[] = [];
  const origFetch = globalThis.fetch;
  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    writable: true,
    value: async (_url: string, init?: RequestInit) => {
      sentBodies.push(String(init?.body ?? ""));
      return Promise.reject(new Error("offline"));
    },
  });

  try {
    assert.equal(
      mainMod.sendClientErrorBeacon({ kind: "error", message: "dev-mode-skipped" }),
      false,
    );
    assert.equal(sentBodies.length, 0);

    assert.equal(
      mainMod.sendClientErrorBeacon(
        { kind: "error", message: "Failure for bob@example.com", route: "/courses?a=1" },
        { force: true },
      ),
      true,
    );
    assert.equal(
      mainMod.sendClientErrorBeacon(
        { kind: "error", message: "Failure for bob@example.com", route: "/courses?a=2" },
        { force: true },
      ),
      false,
    );
    for (let i = 0; i < 6; i++) {
      mainMod.sendClientErrorBeacon(
        { kind: "boundary", message: `unique-error-${i}`, route: "/lesson/en-a0-01" },
        { force: true },
      );
    }
    assert.equal(sentBodies.length, 5);
    assert.equal(sentBodies[0]!.includes("bob@example.com"), false);
    assert.ok(sentBodies[0]!.includes("[redacted-email]"));
  } finally {
    Object.defineProperty(globalThis, "fetch", {
      configurable: true,
      writable: true,
      value: origFetch,
    });
    mainMod.clearRecentClientErrorsForTests();
  }
});

test("LAUNCH-3-B: GET /api/v1/courses/:id/sample-lesson returns Lesson 1 for zero-start courses with zero answer keys and 404 for non-public courses", async () => {
  assert.equal(gatewayGroup("/api/v1/courses/en-a0-survival/sample-lesson", "GET"), "catalog");

  const db = await openDatabase({ name: "launch3-sample-lesson" });
  const learning = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    zeroStart: { enabled: true },
    internalCorpus: { enabled: false },
  });
  const learningUrl = await learning.listen({ host: "127.0.0.1", port: 0 });
  const gateway = createGatewayApp({
    services: { identity: "http://127.0.0.1:1", learning: learningUrl },
    secret,
    origin,
  });

  try {
    for (const [courseId, expectedLessonId] of [
      ["en-a0-survival", "en-a0-01"],
      ["zh-hsk0-survival", "zh-hsk0-01"],
      ["vi-a0-survival", "vi-a0-01"],
    ] as const) {
      const res = await gateway.inject({
        method: "GET",
        url: `/api/v1/courses/${courseId}/sample-lesson`,
        headers: { "user-agent": "Mozilla/5.0 PolyglotLaunchTest" },
      });
      assert.equal(res.statusCode, 200, `${courseId}: ${res.body}`);
      const lesson = res.json().data as {
        id: string;
        courseId: string;
        text: string;
        audioLocale: string;
        vocabulary: unknown[];
        questions: Array<Record<string, unknown>>;
      };
      assert.equal(lesson.id, expectedLessonId);
      assert.equal(lesson.courseId, courseId);
      assert.ok(lesson.text.length > 0);
      assert.ok(Array.isArray(lesson.vocabulary) && lesson.vocabulary.length > 0);
      assert.ok(lesson.audioLocale.length > 0);
      for (const q of lesson.questions ?? []) {
        assert.equal("answer" in q, false, "sample-lesson must never leak question answer keys");
      }
      assert.equal("fourSkills" in lesson, false);
      assert.equal("diagnostic" in lesson, false);
    }

    for (const deniedCourse of ["en-a1", "en-b2", "nonexistent-course"]) {
      const res = await gateway.inject({
        method: "GET",
        url: `/api/v1/courses/${deniedCourse}/sample-lesson`,
        headers: { "user-agent": "Mozilla/5.0 PolyglotLaunchTest" },
      });
      assert.equal(res.statusCode, 404, `${deniedCourse} should return 404, got ${res.statusCode}`);
    }
  } finally {
    await gateway.close();
    await learning.close();
    await db.close();
  }
});

test("LAUNCH-3-C: Guest preview UI labels and GuestLessonSignInPrompt SSR cleanly across vi/en/zh with clean palette", async () => {
  const guestMod = (await import(
    new URL("../apps/web/src/guest-mode.tsx", import.meta.url).href
  )) as {
    isGuestRouteAllowed: (page: string) => boolean;
    isGuestPreviewCourse: (courseId: string) => boolean;
    resolveGuestSampleCourseForLesson: (lessonId: string) => string | null;
    guestPreviewLessonLabel: (locale: Locale) => string;
    GuestLessonSignInPrompt: React.ComponentType<{
      locale: Locale;
      onSignIn: () => void;
      onSignUp: () => void;
    }>;
  };

  assert.equal(guestMod.isGuestRouteAllowed("lesson"), true);
  assert.equal(guestMod.isGuestPreviewCourse("en-a0-survival"), true);
  assert.equal(guestMod.isGuestPreviewCourse("en-b2"), false);
  assert.equal(guestMod.resolveGuestSampleCourseForLesson("en-a0-01"), "en-a0-survival");
  assert.equal(guestMod.resolveGuestSampleCourseForLesson("zh-hsk0-01"), "zh-hsk0-survival");
  assert.equal(guestMod.resolveGuestSampleCourseForLesson("vi-a0-01"), "vi-a0-survival");
  assert.equal(guestMod.resolveGuestSampleCourseForLesson("en-b2-01"), null);

  assert.equal(guestMod.guestPreviewLessonLabel("vi"), "Học thử bài 1");
  assert.equal(guestMod.guestPreviewLessonLabel("en"), "Preview Lesson 1 (Free)");
  assert.equal(guestMod.guestPreviewLessonLabel("zh"), "免费试学第 1 课");

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(guestMod.GuestLessonSignInPrompt, {
        locale,
        onSignIn: () => {},
        onSignUp: () => {},
      }),
    );
    assert.ok(html.includes('data-testid="guest-lesson-signin-prompt"'));
    assert.ok(html.includes('data-testid="guest-lesson-signup-btn"'));
    assert.ok(html.includes('data-testid="guest-lesson-login-btn"'));
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(html), false);
  }
});
