import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import type { Locale, User } from "../packages/contracts/index.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";

(globalThis as unknown as { React: typeof React }).React = React;

const ROOT = process.cwd();
const WEB_SRC = path.join(ROOT, "apps", "web", "src");
const SW_PATH = path.join(ROOT, "apps", "web", "public", "sw.js");

function extractHeadingLevels(html: string): number[] {
  return [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
}

function findHeadingSkips(levels: number[]): Array<{ prev: number; next: number; index: number }> {
  const skips: Array<{ prev: number; next: number; index: number }> = [];
  for (let i = 1; i < levels.length; i += 1) {
    const prev = levels[i - 1]!;
    const next = levels[i]!;
    if (next > prev + 1) {
      skips.push({ prev, next, index: i });
    }
  }
  return skips;
}

test("STEP3B-01: self-service dateOfBirth mutation is forbidden (403) for unverified minors and adults and preserves minor community age-gate", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const { createCommunityApp } = await import("../apps/community/app.js");
  const secret = "step3b-dob-lock-secret-32-chars!!";
  const identityDb = await openDatabase({ name: "step3b-dob-identity" });
  const communityDb = await openDatabase({ name: "step3b-dob-community" });
  const identityApp = await createIdentityApp({ db: identityDb, secret });
  const communityApp = await createCommunityApp({
    db: communityDb,
    secret,
    authorize: async (p) => p,
  });

  try {
    const nowYear = new Date().getUTCFullYear();
    const minorDob = `${nowYear - 14}-06-15`;
    const adultDob = "1996-05-10";

    const registerAndInspect = async (email: string, dateOfBirth: string) => {
      const reg = await identityApp.inject({
        method: "POST",
        url: "/v1/auth/register",
        payload: {
          name: email.split("@")[0]!,
          email,
          password: "strong-step3b-password-123",
          dateOfBirth,
        },
      });
      assert.equal(reg.statusCode, 201, reg.body);
      const token = reg.json().data.sessionToken as string;
      const sess = await identityApp.inject({
        method: "POST",
        url: "/v1/auth/session",
        headers: { "x-internal-key": secret, "x-service-name": "gateway" },
        payload: { token },
      });
      assert.equal(sess.statusCode, 200, sess.body);
      return {
        token,
        principal: sess.json().data.principal,
        headers: {
          authorization: `Bearer ${signAssertion(sess.json().data.principal, secret)}`,
        },
      };
    };

    const minor = await registerAndInspect("minor14@example.invalid", minorDob);
    const adult = await registerAndInspect("adult30@example.invalid", adultDob);

    const minorBypass = await identityApp.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers: minor.headers,
      payload: { dateOfBirth: "1995-01-01" },
    });
    assert.equal(minorBypass.statusCode, 403, minorBypass.body);
    assert.equal(minorBypass.json().error.code, "BIRTH_DATE_LOCKED");

    const adultEdit = await identityApp.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers: adult.headers,
      payload: { dateOfBirth: "1990-02-02" },
    });
    assert.equal(adultEdit.statusCode, 403, adultEdit.body);
    assert.equal(adultEdit.json().error.code, "BIRTH_DATE_LOCKED");

    const idempotentPatch = await identityApp.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers: adult.headers,
      payload: { dateOfBirth: adultDob, uiLocale: "en" },
    });
    assert.equal(idempotentPatch.statusCode, 200, idempotentPatch.body);
    assert.equal(idempotentPatch.json().data.dateOfBirth, adultDob);

    const reinspectedMinor = await identityApp.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: minor.token },
    });
    assert.equal(reinspectedMinor.statusCode, 200);
    assert.equal(reinspectedMinor.json().data.principal.communityEligible, false);

    const matchAttempt = await communityApp.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: {
        authorization: `Bearer ${signAssertion(reinspectedMinor.json().data.principal, secret)}`,
      },
      payload: { mode: "practice", language: "en" },
    });
    assert.equal(matchAttempt.statusCode, 403, matchAttempt.body);
    assert.equal(matchAttempt.json().error.code, "COMMUNITY_AGE_RESTRICTED");
  } finally {
    await communityApp.close();
    await identityApp.close();
    await communityDb.close();
    await identityDb.close();
  }
});

test("STEP3B-02: seeded learning DB blocks cross-user attempts BOLA and handles 10x concurrent enrollments idempotently", async () => {
  const { createLearningApp } = await import("../apps/learning/app.js");
  const secret = "step3b-learning-secret-32-chars!!";
  const db = await openDatabase({ name: "step3b-bola-race" });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    zeroStart: { enabled: true },
    internalCorpus: { enabled: false },
  });

  try {
    const userA = {
      userId: "11111111-1111-4111-8111-111111111111",
      sessionId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      role: "learner" as const,
      ageAssurance: "unverified" as const,
      communityEligible: true,
    };
    const userB = {
      userId: "22222222-2222-4222-8222-222222222222",
      sessionId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      role: "learner" as const,
      ageAssurance: "unverified" as const,
      communityEligible: true,
    };
    const headersA = { authorization: `Bearer ${signAssertion(userA, secret)}` };
    const headersB = { authorization: `Bearer ${signAssertion(userB, secret)}` };

    const enrollA = await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headersA,
      payload: { courseId: "en-a0-survival", goals: ["daily"] },
    });
    assert.equal(enrollA.statusCode, 201, enrollA.body);

    const issued = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers: headersA,
      payload: { lessonId: "en-a0-01", mode: "practice" },
    });
    assert.equal(issued.statusCode, 201, issued.body);
    const attemptId = issued.json().data.id as string;
    assert.ok(attemptId);

    const readByB = await app.inject({
      method: "GET",
      url: `/v1/attempts/${attemptId}`,
      headers: headersB,
    });
    assert.ok(readByB.statusCode === 403 || readByB.statusCode === 404, readByB.body);

    const submitByB = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/submit`,
      headers: headersB,
      payload: { answers: {} },
    });
    assert.ok(submitByB.statusCode === 403 || submitByB.statusCode === 404, submitByB.body);

    const abandonByB = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/abandon`,
      headers: headersB,
      payload: {},
    });
    assert.ok(abandonByB.statusCode === 403 || abandonByB.statusCode === 404, abandonByB.body);

    const cancelByB = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attemptId}/cancel`,
      headers: headersB,
    });
    assert.ok(cancelByB.statusCode === 403 || cancelByB.statusCode === 404, cancelByB.body);

    const raceResults = await Promise.all(
      Array.from({ length: 10 }, () =>
        app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headersB,
          payload: { courseId: "en-a0-survival", goals: ["daily"] },
        }),
      ),
    );
    const fiveXx = raceResults.filter((r) => r.statusCode >= 500);
    assert.equal(fiveXx.length, 0, `Expected zero 5xx, got: ${fiveXx.map((r) => r.statusCode).join(",")}`);
    assert.ok(raceResults.every((r) => r.statusCode === 200 || r.statusCode === 201));

    const rowCount = Number(
      (
        await db.query<{ count: string }>(
          "SELECT count(*) AS count FROM enrollments WHERE user_id=$1 AND course_id=$2",
          [userB.userId, "en-a0-survival"],
        )
      ).rows[0]!.count,
    );
    assert.equal(rowCount, 1);
  } finally {
    await app.close();
    await db.close();
  }
});

test("STEP3B-03: sw.js precaches app shell (/ and /index.html) and keeps /api/, /data/, /vault, and /testbank network-only", () => {
  const sw = fs.readFileSync(SW_PATH, "utf8");
  assert.equal(sw.includes('"polyglot-shell-v3"'), false, "CACHE_VERSION must be bumped beyond polyglot-shell-v3");
  assert.match(sw, /"\/"\s*,/);
  assert.match(sw, /"\/index\.html"/);
  assert.ok(sw.includes('url.pathname.startsWith("/api/")'));
  assert.ok(sw.includes('url.pathname.startsWith("/data/")'));
  assert.ok(sw.includes('url.pathname.startsWith("/vault")'));
  assert.ok(sw.includes('url.pathname.startsWith("/testbank")'));
  assert.ok(sw.includes('request.method !== "GET"'));
  assert.ok(sw.includes('"authorization"'));
  assert.ok(sw.includes("url.origin !== self.location.origin"));
});

test("STEP3B-04: #library and #settings SSR produce zero skipped heading levels and #settings locks existing DOB", async () => {
  const { Library } = await import("../apps/web/src/library.js");
  const { Settings } = await import("../apps/web/src/study/settings-page.js");

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const user = {
      id: "u-step3b",
      email: "step3b@example.invalid",
      name: "Step3b Learner",
      role: "learner",
      uiLocale: locale,
      timezone: "UTC",
      ageAssurance: "unverified",
      dateOfBirth: "2002-04-12",
      themeMode: "dark",
      presentationMode: "basic",
    } as unknown as User;

    const ctx: AppContextValue = {
      locale,
      t: (k) => String(k),
      user,
      updateUser: () => {},
      go: () => {},
      refresh: () => {},
      revision: 0,
      presentationMode: "basic",
      activeCourseLanguage: "en",
      streakDays: 2,
    };

    const libHtml = renderToStaticMarkup(
      React.createElement(AppContext.Provider, { value: ctx }, React.createElement(Library)),
    );
    const libLevels = extractHeadingLevels(libHtml);
    assert.ok(libLevels.length >= 2, `Expected >=2 headings on #library (${locale})`);
    assert.equal(libLevels[0], 1, `First heading on #library (${locale}) must be h1`);
    assert.deepEqual(
      findHeadingSkips(libLevels),
      [],
      `Skipped heading levels on #library (${locale}): ${libLevels.join(" -> ")}`,
    );

    const settingsHtml = renderToStaticMarkup(
      React.createElement(AppContext.Provider, { value: ctx }, React.createElement(Settings)),
    );
    const settingsLevels = extractHeadingLevels(settingsHtml);
    assert.ok(settingsLevels.length >= 3, `Expected >=3 headings on #settings (${locale})`);
    assert.equal(settingsLevels[0], 1, `First heading on #settings (${locale}) must be h1`);
    assert.deepEqual(
      findHeadingSkips(settingsLevels),
      [],
      `Skipped heading levels on #settings (${locale}): ${settingsLevels.join(" -> ")}`,
    );

    const dobInputMatch = settingsHtml.match(/<input\b[^>]*name="dateOfBirth"[^>]*>/i);
    assert.ok(dobInputMatch, `Missing dateOfBirth input on #settings (${locale})`);
    assert.match(dobInputMatch[0]!, /\breadonly(?:=""|\b)/i, `Existing DOB must be readOnly for unverified users (${locale})`);
    assert.match(dobInputMatch[0]!, /aria-readonly="true"/i, `Existing DOB must have aria-readonly="true" (${locale})`);
  }
});

test("STEP3B-05: PetCompanion3D keeps canvas mounted during transient webglcontextlost for auto-restore and only falls back on timeout", () => {
  const pet3dSrc = fs.readFileSync(path.join(WEB_SRC, "pet-companion-3d.tsx"), "utf8");
  const lostMatch = pet3dSrc.match(/const handleContextLost\s*=\s*\([^)]*\)\s*=>\s*\{([\s\S]*?)\};/);
  assert.ok(lostMatch, "Missing handleContextLost in pet-companion-3d.tsx");
  const lostBody = lostMatch[1]!;
  assert.ok(lostBody.includes("preventDefault()"), "handleContextLost must call preventDefault()");
  assert.equal(
    /^\s*setWebglFailed\(true\);/m.test(lostBody),
    false,
    "handleContextLost must not immediately unmount canvas via setWebglFailed(true) before webglcontextrestored can fire",
  );
  assert.ok(
    pet3dSrc.includes("webglcontextrestored"),
    "pet-companion-3d.tsx must listen to webglcontextrestored",
  );
  assert.ok(
    /window\.setTimeout|setTimeout/.test(lostBody),
    "handleContextLost must schedule bounded fallback timeout if context never restores",
  );
});

test("STEP3B-06: lesson 404 negative-lookup guard, recovery notice mobile clearance, and non-overlapping cookie/tour gating exist", () => {
  const lessonSrc = fs.readFileSync(path.join(WEB_SRC, "lesson.tsx"), "utf8");
  assert.match(
    lessonSrc,
    /missingLessonPaths|failedLessonPaths|negativeLesson/i,
    "lesson.tsx must guard against repeated 404 fetches for missing lesson/sample-lesson paths",
  );

  const layoutCss = fs.readFileSync(path.join(WEB_SRC, "layout-repairs.css"), "utf8");
  const mobileNotice = layoutCss.match(
    /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?\.app-shell\s+\.workspace\s*>\s*\.presentation-recovery-notice[\s\S]*?\}\s*\}/,
  );
  assert.ok(mobileNotice, "Missing mobile presentation-recovery-notice CSS block");
  const bottomMatch = mobileNotice[0]!.match(/bottom:\s*calc\((\d+)px\s*\+\s*env\(safe-area-inset-bottom\)\)\s*!important;/);
  assert.ok(bottomMatch, "Missing calc(Npx + env(safe-area-inset-bottom)) on mobile notice");
  assert.ok(
    Number(bottomMatch[1]) >= 120,
    `Mobile recovery notice bottom (${bottomMatch[1]}px) must be >= 120px to clear assistant-bubble (top at 114px)`,
  );

  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  assert.match(
    mainSrc,
    /cookieAcknowledged[\s\S]*<GuidedTour/,
    "main.tsx must defer GuidedTour until cookie banner is acknowledged to prevent first-visit stacking",
  );
});
