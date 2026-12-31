import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  COMMUNITY_MIN_AGE_YEARS,
  MAX_BIRTH_AGE_YEARS,
  MIN_BIRTH_AGE_YEARS,
  getBirthDateBounds,
  isEligibleForCommunity,
  isValidBirthDate,
} from "../packages/contracts/age.js";
import { openDatabase } from "../packages/runtime/database.js";
import {
  extractVerifiedSessionProof,
  signAssertion,
  signSessionProof,
  verifyAssertion,
  verifySessionProof,
} from "../packages/runtime/security.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import type { Locale, User } from "../packages/contracts/index.js";

type AgeGateContextValue = {
  locale: Locale;
  t: (key: string) => string;
  user: User;
  updateUser: (user: User) => void;
  go: (path: string) => void;
  refresh: () => void;
  revision: number;
  activeCourseLanguage: "en" | "zh";
};

const { AppContext } = (await import(
  new URL("../apps/web/src/context.tsx", import.meta.url).href
)) as { AppContext: React.Context<AgeGateContextValue | null> };
const { Practice } = (await import(
  new URL("../apps/web/src/community.tsx", import.meta.url).href
)) as { Practice: React.ComponentType };
const { translator } = (await import(
  new URL("../apps/web/src/i18n.ts", import.meta.url).href
)) as { translator: (locale: Locale) => (key: string) => string };

const SLASH2 = String.fromCharCode(47, 47);
const ORIGIN = `http:${SLASH2}127.0.0.1:5173`;
const SECRET = "prod-06a-age-gate-test-secret-32chars!!";

function isoYearsAgo(years: number, now = new Date(), dayOffset = 0): string {
  const year = now.getUTCFullYear() - years;
  const month = now.getUTCMonth() + 1;
  const day = now.getUTCDate();
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const base = new Date(Date.UTC(year, month - 1, Math.min(day, lastDay) + dayOffset));
  return base.toISOString().slice(0, 10);
}

function cookieFromSetCookie(header: string | string[] | undefined): string {
  const list = Array.isArray(header) ? header : header ? [header] : [];
  for (const entry of list) {
    const first = entry.split(";")[0]?.trim();
    if (first?.startsWith("polyglot_session=")) return first;
  }
  throw new Error("Missing polyglot_session cookie");
}

function decodeAssertionBody(token: string): Record<string, unknown> {
  const [body] = token.split(".");
  assert.ok(body);
  return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Record<string, unknown>;
}

async function startStubLearningServer(): Promise<{
  server: Server;
  url: string;
  capturedAuthHeaders: string[];
}> {
  const capturedAuthHeaders: string[] = [];
  const server = createServer((req, res) => {
    if (typeof req.headers.authorization === "string") {
      capturedAuthHeaders.push(req.headers.authorization);
    }
    res.setHeader("content-type", "application/json; charset=utf-8");
    if (req.url === "/health/ready") {
      res.statusCode = 200;
      res.end(JSON.stringify({ data: { status: "ready" } }));
      return;
    }
    res.statusCode = 200;
    res.end(JSON.stringify({ data: { ok: true, path: req.url } }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { server, url: `http:${SLASH2}127.0.0.1:${port}`, capturedAuthHeaders };
}

test("age contract enforces 13-120 signup bounds and strict UTC 16+ community eligibility", () => {
  assert.equal(MIN_BIRTH_AGE_YEARS, 13);
  assert.equal(MAX_BIRTH_AGE_YEARS, 120);
  assert.equal(COMMUNITY_MIN_AGE_YEARS, 16);

  const fixedNow = new Date("2026-12-24T12:00:00Z");
  const bounds = getBirthDateBounds(fixedNow);
  assert.equal(bounds.min, "1906-12-24");
  assert.equal(bounds.max, "2013-12-24");

  assert.equal(isValidBirthDate("2013-12-24", fixedNow), true);
  assert.equal(isValidBirthDate("2013-12-25", fixedNow), false);
  assert.equal(isValidBirthDate("2014-01-01", fixedNow), false);
  assert.equal(isValidBirthDate("1906-12-24", fixedNow), true);
  assert.equal(isValidBirthDate("1906-12-23", fixedNow), false);

  assert.equal(isEligibleForCommunity("2010-12-24", fixedNow), true);
  assert.equal(isEligibleForCommunity("2010-12-25", fixedNow), false);
  assert.equal(isEligibleForCommunity("2012-06-15", fixedNow), false);
  assert.equal(isEligibleForCommunity("2000-01-01", fixedNow), true);
  assert.equal(isEligibleForCommunity("1906-12-24", fixedNow), true);
  assert.equal(isEligibleForCommunity("1906-12-23", fixedNow), false);

  assert.equal(isEligibleForCommunity("2008-02-29", new Date("2024-02-28T23:59:59Z")), false);
  assert.equal(isEligibleForCommunity("2008-02-29", new Date("2024-02-29T00:00:00Z")), true);

  for (const invalid of [null, undefined, "", "not-a-date", "2010-02-30", "2999-01-01", "1800-01-01"]) {
    assert.equal(isEligibleForCommunity(invalid, fixedNow), false, String(invalid));
  }
  assert.equal(isEligibleForCommunity("2000-01-01", new Date("invalid")), false);
});

test("end-to-end two-tier age gate: <13 blocked at signup, 14yo self-study allowed & community blocked 403, 16+ allowed, zero raw DOB in assertions", async () => {
  const suffix = randomUUID().slice(0, 8);
  const identityDb = await openDatabase({ name: `prod06a-id-${suffix}` });
  const communityDb = await openDatabase({ name: `prod06a-com-${suffix}` });
  const identityApp = await createIdentityApp({ db: identityDb, secret: SECRET });
  const identityAddr = await identityApp.listen({ host: "127.0.0.1", port: 0 });
  const communityApp = await createCommunityApp({
    db: communityDb,
    secret: SECRET,
    services: { identity: identityAddr },
  });
  const communityAddr = await communityApp.listen({ host: "127.0.0.1", port: 0 });
  const learningStub = await startStubLearningServer();
  const gatewayApp = createGatewayApp({
    services: {
      identity: identityAddr,
      community: communityAddr,
      learning: learningStub.url,
    },
    secret: SECRET,
    origin: ORIGIN,
  });

  try {
    const dob12 = isoYearsAgo(12);
    const dob14 = isoYearsAgo(14);
    const dob16 = isoYearsAgo(16);

    const under13Res = await gatewayApp.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Under Thirteen",
        email: `under13-${suffix}@example.invalid`,
        password: "secure-password-1234",
        uiLocale: "en",
        dateOfBirth: dob12,
      },
    });
    assert.equal(under13Res.statusCode, 400);
    assert.equal(under13Res.json().error.code, "INVALID_BIRTH_DATE");

    const teen14Res = await gatewayApp.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Fourteen Learner",
        email: `teen14-${suffix}@example.invalid`,
        password: "secure-password-1234",
        uiLocale: "vi",
        dateOfBirth: dob14,
      },
    });
    assert.equal(teen14Res.statusCode, 201);
    const teen14Cookie = cookieFromSetCookie(teen14Res.headers["set-cookie"]);
    const teen14Token = teen14Cookie.slice("polyglot_session=".length);

    const me14 = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { cookie: teen14Cookie },
    });
    assert.equal(me14.statusCode, 200);
    assert.equal(me14.json().data.dateOfBirth, dob14);

    for (const selfStudyPath of ["/api/v1/courses", "/api/v1/srs/deck", "/api/v1/vault"]) {
      const studyRes = await gatewayApp.inject({
        method: "GET",
        url: selfStudyPath,
        headers: { cookie: teen14Cookie },
      });
      assert.equal(studyRes.statusCode, 200, selfStudyPath);
    }

    assert.ok(learningStub.capturedAuthHeaders.length >= 1);
    const capturedToken = learningStub.capturedAuthHeaders[0]!.replace(/^Bearer\s+/i, "");
    const assertionPayload = decodeAssertionBody(capturedToken);
    assert.equal(assertionPayload.communityEligible, false);
    const rawAssertionJson = JSON.stringify(assertionPayload);
    assert.equal(rawAssertionJson.includes("dateOfBirth"), false);
    assert.equal(rawAssertionJson.includes("date_of_birth"), false);
    assert.equal(rawAssertionJson.includes(dob14), false);

    const sessionInspect14 = await identityApp.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
      payload: { token: teen14Token },
    });
    assert.equal(sessionInspect14.statusCode, 200);
    const sessionData14 = sessionInspect14.json().data;
    assert.equal(sessionData14.principal.communityEligible, false);
    assert.equal(JSON.stringify(sessionData14.principal).includes(dob14), false);
    assert.equal(JSON.stringify(sessionData14.sessionProof).includes(dob14), false);

    const fakeRoomId = randomUUID();
    const blockedCalls: Array<{ method: "GET" | "POST"; url: string; payload?: Record<string, unknown> }> = [
      { method: "GET", url: "/api/v1/matchmaking" },
      { method: "POST", url: "/api/v1/matchmaking", payload: { mode: "practice", language: "en" } },
      { method: "POST", url: "/api/v1/matchmaking/cancel", payload: {} },
      { method: "GET", url: `/api/v1/matches/${fakeRoomId}` },
      { method: "GET", url: `/api/v1/rooms/${fakeRoomId}/messages` },
      { method: "POST", url: `/api/v1/rooms/${fakeRoomId}/messages`, payload: { clientId: randomUUID(), text: "hi" } },
      { method: "GET", url: `/api/v1/rooms/${fakeRoomId}/events?mode=poll` },
      { method: "GET", url: `/api/v1/rooms/${fakeRoomId}/events?mode=sse` },
      { method: "GET", url: "/api/v1/media/capabilities" },
    ];
    for (const req of blockedCalls) {
      const blocked = await gatewayApp.inject({
        method: req.method,
        url: req.url,
        headers: {
          cookie: teen14Cookie,
          origin: ORIGIN,
          "accept-language": "en",
        },
        ...(req.payload !== undefined ? { payload: req.payload } : {}),
      });
      assert.equal(blocked.statusCode, 403, `${req.method} ${req.url}`);
      const err = blocked.json().error;
      assert.equal(err.code, "COMMUNITY_AGE_RESTRICTED", `${req.method} ${req.url}`);
      assert.match(err.message, /16/);
    }

    const rankings14 = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/rankings?language=en",
      headers: { cookie: teen14Cookie },
    });
    assert.equal(rankings14.statusCode, 200);

    const user16Res = await gatewayApp.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Sixteen Learner",
        email: `teen16-${suffix}@example.invalid`,
        password: "secure-password-1234",
        uiLocale: "en",
        dateOfBirth: dob16,
      },
    });
    assert.equal(user16Res.statusCode, 201);
    const user16Cookie = cookieFromSetCookie(user16Res.headers["set-cookie"]);

    const mmGet16 = await gatewayApp.inject({
      method: "GET",
      url: "/api/v1/matchmaking",
      headers: { cookie: user16Cookie },
    });
    assert.equal(mmGet16.statusCode, 200);

    const mmPost16 = await gatewayApp.inject({
      method: "POST",
      url: "/api/v1/matchmaking",
      headers: { cookie: user16Cookie, origin: ORIGIN },
      payload: { mode: "practice", language: "en" },
    });
    assert.equal(mmPost16.statusCode, 200);
    assert.equal(mmPost16.json().data.ticket.state, "queued");
  } finally {
    await gatewayApp.close();
    await new Promise<void>((resolve) => learningStub.server.close(() => resolve()));
    await communityApp.close();
    await identityApp.close();
    await communityDb.close();
    await identityDb.close();
  }
});

test("security: communityEligible is HMAC-bound in SessionProof, never leaks dateOfBirth, and preserves legacy undefined compatibility", async () => {
  const nowMs = Date.UTC(2026, 11, 24, 12, 0, 0);
  const nowSec = Math.floor(nowMs / 1000);
  const teenPrincipal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
    ianaTimezone: "UTC",
    timezoneRevision: 0,
    communityEligible: false,
  };
  const proof = signSessionProof(teenPrincipal, SECRET, nowMs, 5000);
  assert.ok(verifySessionProof(proof, teenPrincipal, SECRET, nowMs));
  assert.equal(
    verifySessionProof(proof, { ...teenPrincipal, communityEligible: true }, SECRET, nowMs),
    null,
  );
  assert.equal(
    verifySessionProof(proof, { ...teenPrincipal, communityEligible: undefined }, SECRET, nowMs),
    null,
  );

  const tamperedToken = signAssertion(
    { ...teenPrincipal, communityEligible: true },
    SECRET,
    nowSec - 1,
    { sessionProof: proof },
  );
  assert.equal(extractVerifiedSessionProof(tamperedToken, SECRET, nowSec, nowMs), null);

  const dirtyObject = {
    ...teenPrincipal,
    dateOfBirth: "2012-05-05",
  };
  const token = signAssertion(dirtyObject, SECRET, nowSec - 1, { sessionProof: proof });
  const decoded = decodeAssertionBody(token);
  assert.equal(decoded.communityEligible, false);
  assert.equal("dateOfBirth" in decoded, false);
  assert.equal(JSON.stringify(decoded).includes("2012-05-05"), false);
  const verified = verifyAssertion(token, SECRET, nowSec);
  assert.equal(verified?.communityEligible, false);

  const legacyDb = await openDatabase({ name: `prod06a-legacy-${randomUUID().slice(0, 8)}` });
  const legacyCommunity = await createCommunityApp({
    db: legacyDb,
    secret: SECRET,
    authorize: async (p) => p,
  });
  try {
    const legacyToken = signAssertion(
      { userId: randomUUID(), sessionId: randomUUID(), role: "learner" },
      SECRET,
    );
    const legacyRes = await legacyCommunity.inject({
      method: "GET",
      url: "/v1/matchmaking",
      headers: { authorization: `Bearer ${legacyToken}` },
    });
    assert.equal(legacyRes.statusCode, 200);
  } finally {
    await legacyCommunity.close();
    await legacyDb.close();
  }
});

test("Practice SSR renders calm localized 16+ notice for 13-15 users without dead queue buttons", () => {
  (globalThis as typeof globalThis & { React: typeof React }).React = React;
  const dob14 = isoYearsAgo(14);
  const dob18 = isoYearsAgo(18);
  const makeContext = (locale: Locale, dateOfBirth: string): AgeGateContextValue => ({
    locale,
    t: translator(locale),
    user: {
      id: randomUUID(),
      name: "Learner",
      email: "learner@example.invalid",
      role: "learner",
      uiLocale: locale,
      timezone: "UTC",
      ageAssurance: "unverified",
      dateOfBirth,
    } as User,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    activeCourseLanguage: "en",
  });

  for (const locale of ["vi", "en", "zh"] as const) {
    const t = translator(locale);
    const restrictedHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, dob14) },
        React.createElement(Practice),
      ),
    );
    assert.ok(restrictedHtml.includes('data-testid="community-age-restricted"'), locale);
    assert.ok(restrictedHtml.includes(t("communityAgeRestrictedTitle")), locale);
    assert.ok(restrictedHtml.includes(t("communityGoCourses")), locale);
    assert.ok(restrictedHtml.includes(t("communityGoVault")), locale);
    assert.ok(restrictedHtml.includes(t("communityGoSrs")), locale);
    assert.equal(restrictedHtml.includes("practice-queue-card"), false, locale);

    const eligibleHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, dob18) },
        React.createElement(Practice),
      ),
    );
    assert.equal(eligibleHtml.includes('data-testid="community-age-restricted"'), false, locale);
    assert.ok(eligibleHtml.includes("practice-queue-card"), locale);
  }
});
