import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { startCombinedServer } from "../scripts/serve-combined.js";
import { openDatabase } from "../packages/runtime/database.js";
import {
  evaluateAdminNetworkAccess,
  isPrivateOrTailnetIp,
} from "../packages/runtime/admin-network-guard.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import { Admin } from "../apps/web/src/admin.js";
import type { Locale, User } from "../packages/contracts/index.js";

const TEST_SECRET = "admin-overhaul-test-secret-minimum-32-chars-0123456789";

function extractSessionCookie(headers: Headers): string {
  const cookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [headers.get("set-cookie") ?? ""];
  for (const raw of cookies) {
    const match = raw.match(/(polyglot_session=[^;\s]+)/);
    if (match?.[1]) return match[1];
  }
  return "";
}

test("ADMIN-NET-01: IP classifier and network guard enforce private LAN/Tailnet vs public ingress", () => {
  for (const allowedIp of [
    "127.0.0.1",
    "127.0.0.42",
    "::1",
    "::ffff:127.0.0.1",
    "10.0.0.5",
    "172.16.0.1",
    "172.31.255.254",
    "192.168.2.13",
    "::ffff:192.168.2.50",
    "100.64.0.1",
    "100.80.12.34",
    "100.127.255.254",
    "fd7a:115c:a1e0::1",
    "fc00::1",
    "fe80::1",
  ]) {
    assert.equal(isPrivateOrTailnetIp(allowedIp), true, `expected private/tailnet: ${allowedIp}`);
  }

  for (const blockedIp of [
    "",
    "not-an-ip",
    "8.8.8.8",
    "1.1.1.1",
    "172.15.255.255",
    "172.32.0.1",
    "100.63.255.255",
    "100.128.0.1",
    "203.0.113.5",
    "::ffff:203.0.113.5",
    "2001:db8::1",
    "2606:4700:4700::1111",
  ]) {
    assert.equal(isPrivateOrTailnetIp(blockedIp), false, `expected public/blocked: ${blockedIp}`);
  }

  const prodEnv = { NODE_ENV: "production" } as NodeJS.ProcessEnv;
  assert.equal(
    evaluateAdminNetworkAccess({ headers: {}, ip: "192.168.2.13" }, prodEnv).allowed,
    true,
  );
  assert.equal(
    evaluateAdminNetworkAccess({ headers: {}, ip: "100.80.42.9" }, prodEnv).allowed,
    true,
  );
  assert.equal(
    evaluateAdminNetworkAccess(
      { headers: { "tailscale-funnel-request": "?1" }, ip: "127.0.0.1" },
      prodEnv,
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAdminNetworkAccess(
      { headers: { "cf-connecting-ip": "203.0.113.9" }, ip: "127.0.0.1" },
      prodEnv,
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAdminNetworkAccess(
      { headers: { "cf-ray": "9abc1234-SJC" }, ip: "127.0.0.1" },
      prodEnv,
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAdminNetworkAccess(
      { headers: { "x-forwarded-for": "203.0.113.9, 127.0.0.1" }, ip: "127.0.0.1" },
      prodEnv,
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAdminNetworkAccess(
      { headers: { "x-forwarded-for": "100.80.42.9, 127.0.0.1" }, ip: "127.0.0.1" },
      prodEnv,
    ).allowed,
    true,
  );
  assert.equal(
    evaluateAdminNetworkAccess({ headers: {}, ip: "203.0.113.5" }, prodEnv).allowed,
    false,
  );

  const disabledEnv = {
    NODE_ENV: "production",
    ADMIN_PRIVATE_NETWORK_ONLY: "false",
  } as NodeJS.ProcessEnv;
  assert.equal(
    evaluateAdminNetworkAccess(
      { headers: { "tailscale-funnel-request": "?1" }, ip: "203.0.113.5" },
      disabledEnv,
    ).allowed,
    true,
  );
});

test("ADMIN-E2E-02: Combined server enforces network lock, excludes admin from rankings, and grants 9999 pet food strictly to admin", async () => {
  const prevLock = process.env.ADMIN_PRIVATE_NETWORK_ONLY;
  process.env.ADMIN_PRIVATE_NETWORK_ONLY = "true";
  const tempDir = mkdtempSync(join(tmpdir(), "polyglot-admin-e2e-"));
  const configuredOrigin = "http://127.0.0.1:4199";
  let server = await startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin: configuredOrigin,
    secret: TEST_SECRET,
    dataDir: tempDir,
    serveWeb: false,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
  });

  try {
    const registerUser = async (name: string, email: string) => {
      const res = await fetch(`${server.url}/api/v1/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: configuredOrigin },
        body: JSON.stringify({
          name,
          email,
          password: "AdminOverhaul!2026#Safe",
          dateOfBirth: "1996-06-06",
          uiLocale: "vi",
        }),
      });
      assert.equal(res.status, 201, await res.clone().text());
      const cookie = extractSessionCookie(res.headers);
      const json = (await res.json()) as { data: { user: User } };
      return { user: json.data.user, cookie };
    };

    const adminEmail = `admin-${randomUUID()}@example.test`;
    const adminAccount = await registerUser("Platform Admin", adminEmail);
    const learnerOne = await registerUser(
      "Learner Alpha",
      `alpha-${randomUUID()}@example.test`,
    );

    await server.close();
    const promoteDb = await openDatabase({ name: "combined", dataDir: tempDir });
    try {
      await promoteDb.query("UPDATE users SET role='admin' WHERE id=$1", [
        adminAccount.user.id,
      ]);
    } finally {
      await promoteDb.close();
    }

    server = await startCombinedServer({
      host: "127.0.0.1",
      port: 0,
      origin: configuredOrigin,
      secret: TEST_SECRET,
      dataDir: tempDir,
      serveWeb: false,
      internalCorpusEnabled: false,
      sharedEmbeddedDb: true,
      dbPoolMax: 2,
    });
    const origin = configuredOrigin;

    const adminLoginRes = await fetch(`${server.url}/api/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({
        email: adminEmail,
        password: "AdminOverhaul!2026#Safe",
      }),
    });
    assert.equal(adminLoginRes.status, 200, await adminLoginRes.clone().text());
    const adminCookie = extractSessionCookie(adminLoginRes.headers);

    const learnerSandboxRes = await fetch(
      `${server.url}/api/v1/admin/sandbox/pet-food`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: learnerOne.cookie,
          origin,
        },
        body: JSON.stringify({}),
      },
    );
    assert.equal(learnerSandboxRes.status, 403);

    const funnelAdminSandboxRes = await fetch(
      `${server.url}/api/v1/admin/sandbox/pet-food`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: adminCookie,
          origin,
          "tailscale-funnel-request": "?1",
        },
        body: JSON.stringify({}),
      },
    );
    assert.equal(funnelAdminSandboxRes.status, 403);
    const funnelBody = (await funnelAdminSandboxRes.json()) as {
      error?: { code?: string };
    };
    assert.equal(funnelBody.error?.code, "ADMIN_NETWORK_RESTRICTED");

    const cfRes = await fetch(`${server.url}/api/v1/admin/accounts`, {
      headers: {
        cookie: adminCookie,
        "cf-connecting-ip": "198.51.100.22",
      },
    });
    assert.equal(cfRes.status, 403);
    const cfBody = (await cfRes.json()) as { error?: { code?: string } };
    assert.equal(cfBody.error?.code, "ADMIN_NETWORK_RESTRICTED");

    const xffRes = await fetch(`${server.url}/api/v1/admin/accounts`, {
      headers: {
        cookie: adminCookie,
        "x-forwarded-for": "203.0.113.88",
      },
    });
    assert.equal(xffRes.status, 403);
    const xffBody = (await xffRes.json()) as { error?: { code?: string } };
    assert.equal(xffBody.error?.code, "ADMIN_NETWORK_RESTRICTED");

    const tailnetOkRes = await fetch(`${server.url}/api/v1/admin/accounts`, {
      headers: {
        cookie: adminCookie,
        "x-forwarded-for": "100.80.12.34",
      },
    });
    assert.equal(tailnetOkRes.status, 200);

    const lanAdminSandboxRes = await fetch(
      `${server.url}/api/v1/admin/sandbox/pet-food`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: adminCookie,
          origin,
          "x-forwarded-for": "192.168.2.50",
        },
        body: JSON.stringify({}),
      },
    );
    assert.equal(lanAdminSandboxRes.status, 200);
    const lanSandboxBody = (await lanAdminSandboxRes.json()) as {
      data: { grantedQuantity: number; inventory: Record<string, number> };
    };
    assert.equal(lanSandboxBody.data.grantedQuantity, 9999);
    assert.equal(lanSandboxBody.data.inventory.star_kibble, 9999);

    const adminSessionLanRes = await fetch(`${server.url}/api/v1/session`, {
      headers: { cookie: adminCookie },
    });
    assert.equal(adminSessionLanRes.status, 200);
    const adminSessionLan = (await adminSessionLanRes.json()) as {
      data: { authenticated: boolean; adminNetworkAllowed?: boolean };
    };
    assert.equal(adminSessionLan.data.authenticated, true);
    assert.equal(adminSessionLan.data.adminNetworkAllowed, true);

    const adminSessionFunnelRes = await fetch(`${server.url}/api/v1/session`, {
      headers: {
        cookie: adminCookie,
        "tailscale-funnel-request": "?1",
      },
    });
    assert.equal(adminSessionFunnelRes.status, 200);
    const adminSessionFunnel = (await adminSessionFunnelRes.json()) as {
      data: { authenticated: boolean; adminNetworkAllowed?: boolean };
    };
    assert.equal(adminSessionFunnel.data.authenticated, true);
    assert.equal(adminSessionFunnel.data.adminNetworkAllowed, false);

    const guestSessionRes = await fetch(`${server.url}/api/v1/session`);
    assert.equal(guestSessionRes.status, 200);
    const guestSession = (await guestSessionRes.json()) as { data: unknown };
    assert.deepEqual(guestSession.data, { authenticated: false, user: null });

    const learnerSessionRes = await fetch(`${server.url}/api/v1/session`, {
      headers: { cookie: learnerOne.cookie },
    });
    assert.equal(learnerSessionRes.status, 200);
    const learnerSession = (await learnerSessionRes.json()) as {
      data: { authenticated: boolean; user: User; adminNetworkAllowed?: boolean };
    };
    assert.equal(learnerSession.data.authenticated, true);
    assert.equal(learnerSession.data.adminNetworkAllowed, undefined);
  } finally {
    await server.close();
    rmSync(tempDir, { recursive: true, force: true });
    if (prevLock === undefined) delete process.env.ADMIN_PRIVATE_NETWORK_ONLY;
    else process.env.ADMIN_PRIVATE_NETWORK_ONLY = prevLock;
  }
});

test("ADMIN-RANK-SANDBOX-03: Shared DB excludes admin from rankings and ranked peer pool while sandbox grants 9999 food only to admin", async () => {
  const prevLock = process.env.ADMIN_PRIVATE_NETWORK_ONLY;
  process.env.ADMIN_PRIVATE_NETWORK_ONLY = "true";
  const db = await openDatabase({ name: `admin-rank-sb-${randomUUID().slice(0, 8)}` });
  const identity = await createIdentityApp({ db, secret: TEST_SECRET });
  const community = await createCommunityApp({
    db,
    secret: TEST_SECRET,
    authorize: async (p) => p,
  });
  const { createLearningApp } = await import("../apps/learning/app.js");
  const learning = await createLearningApp({
    db,
    secret: TEST_SECRET,
    authorize: async (p) => p,
  });

  try {
    const registerOne = async (name: string, email: string) => {
      const res = await identity.inject({
        method: "POST",
        url: "/v1/auth/register",
        payload: {
          name,
          email,
          password: "SharedDbAdmin!2026#Safe",
          dateOfBirth: "1995-03-15",
        },
      });
      assert.equal(res.statusCode, 201, res.body);
      return res.json().data.user as User;
    };

    const adminUser = await registerOne("Boss Admin", "boss-admin@example.test");
    const learnerA = await registerOne("Alice Learner", "alice-learner@example.test");
    const learnerB = await registerOne("Bob Learner", "bob-learner@example.test");
    await db.query("UPDATE users SET role='admin' WHERE id=$1", [adminUser.id]);

    const authHeaders = (userId: string, role: "admin" | "learner") => ({
      authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role }, TEST_SECRET)}`,
    });

    await db.query(
      "INSERT INTO ranking_preferences(user_id, opt_in, display_name, display_mode) VALUES($1, true, 'Boss Admin', 'named'), ($2, true, 'Alice Learner', 'named'), ($3, true, 'Bob Learner', 'named')",
      [adminUser.id, learnerA.id, learnerB.id],
    );
    await db.query(
      "INSERT INTO ranking_standings(language, ruleset, user_id, points, matches) VALUES('en', 'foundation-v1', $1, 999, 50), ('en', 'foundation-v1', $2, 30, 10), ('en', 'foundation-v1', $3, 15, 5)",
      [adminUser.id, learnerA.id, learnerB.id],
    );
    await db.query(
      "INSERT INTO ranking_ratings(language, ruleset, user_id, rating, rd, matches, wins, draws, losses, win_streak, best_streak, recent_form) VALUES('en', 'foundation-v1', $1, 2400, 60, 50, 48, 1, 1, 10, 20, '[]'::jsonb), ('en', 'foundation-v1', $2, 1320, 120, 10, 7, 1, 2, 2, 4, '[]'::jsonb), ('en', 'foundation-v1', $3, 1210, 140, 5, 3, 0, 2, 1, 2, '[]'::jsonb)",
      [adminUser.id, learnerA.id, learnerB.id],
    );

    const boardRes = await community.inject({
      method: "GET",
      url: "/v1/rankings?language=en",
      headers: authHeaders(learnerA.id, "learner"),
    });
    assert.equal(boardRes.statusCode, 200, boardRes.body);
    const board = boardRes.json().data as Array<{ name: string; points: number; matches: number }>;
    assert.deepEqual(
      board.map((row) => row.name),
      ["Alice Learner", "Bob Learner"],
    );
    assert.equal(board.some((row) => row.name === "Boss Admin"), false);

    const insightsLearnerRes = await community.inject({
      method: "GET",
      url: "/v1/rankings/insights?language=en",
      headers: authHeaders(learnerA.id, "learner"),
    });
    assert.equal(insightsLearnerRes.statusCode, 200, insightsLearnerRes.body);
    const learnerInsights = insightsLearnerRes.json().data as {
      personal: { rank: number | null };
      standings: Array<{ name: string; rank: number }>;
    };
    assert.equal(learnerInsights.personal.rank, 1);
    assert.deepEqual(
      learnerInsights.standings.map((s) => s.name),
      ["Alice Learner", "Bob Learner"],
    );

    const insightsAdminRes = await community.inject({
      method: "GET",
      url: "/v1/rankings/insights?language=en",
      headers: authHeaders(adminUser.id, "admin"),
    });
    assert.equal(insightsAdminRes.statusCode, 200, insightsAdminRes.body);
    const adminInsights = insightsAdminRes.json().data as {
      personal: { rank: number | null };
      standings: Array<{ name: string }>;
    };
    assert.equal(adminInsights.personal.rank, null);
    assert.equal(adminInsights.standings.some((s) => s.name === "Boss Admin"), false);

    const enqueueAdmin = await community.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: authHeaders(adminUser.id, "admin"),
      payload: { mode: "ranked", language: "en" },
    });
    assert.equal(enqueueAdmin.statusCode, 200, enqueueAdmin.body);

    const enqueueLearnerA = await community.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: authHeaders(learnerA.id, "learner"),
      payload: { mode: "ranked", language: "en" },
    });
    assert.equal(enqueueLearnerA.statusCode, 200, enqueueLearnerA.body);
    assert.equal(enqueueLearnerA.json().data.match, null);

    const learnerSandbox = await learning.inject({
      method: "POST",
      url: "/v1/admin/sandbox/pet-food",
      headers: authHeaders(learnerA.id, "learner"),
      payload: {},
    });
    assert.equal(learnerSandbox.statusCode, 403);

    const adminSandbox = await learning.inject({
      method: "POST",
      url: "/v1/admin/sandbox/pet-food",
      headers: authHeaders(adminUser.id, "admin"),
      payload: {},
    });
    assert.equal(adminSandbox.statusCode, 200, adminSandbox.body);
    const sandboxData = adminSandbox.json().data as {
      grantedQuantity: number;
      inventory: { star_kibble: number; ink_biscuit: number; prism_nectar: number };
    };
    assert.equal(sandboxData.grantedQuantity, 9999);
    assert.deepEqual(sandboxData.inventory, {
      star_kibble: 9999,
      ink_biscuit: 9999,
      prism_nectar: 9999,
    });

    const adminPet = await learning.inject({
      method: "GET",
      url: "/v1/pet",
      headers: authHeaders(adminUser.id, "admin"),
    });
    assert.equal(adminPet.statusCode, 200);
    assert.deepEqual(adminPet.json().data.inventory, {
      star_kibble: 9999,
      ink_biscuit: 9999,
      prism_nectar: 9999,
    });

    const learnerPet = await learning.inject({
      method: "GET",
      url: "/v1/pet",
      headers: authHeaders(learnerA.id, "learner"),
    });
    assert.equal(learnerPet.statusCode, 200);
    assert.deepEqual(learnerPet.json().data.inventory, {
      star_kibble: 0,
      ink_biscuit: 0,
      prism_nectar: 0,
    });

    const adminCourses = await learning.inject({
      method: "GET",
      url: "/v1/courses",
      headers: authHeaders(adminUser.id, "admin"),
    });
    assert.equal(adminCourses.statusCode, 200);
  } finally {
    await learning.close();
    await community.close();
    await identity.close();
    await db.close();
    if (prevLock === undefined) delete process.env.ADMIN_PRIVATE_NETWORK_ONLY;
    else process.env.ADMIN_PRIVATE_NETWORK_ONLY = prevLock;
  }
});

test("ADMIN-UI-04: #admin SSR renders cleanly in vi/en/zh with Sandbox separation, restricted state, and zero amber CSS", async () => {
  (globalThis as { React?: typeof React }).React = React;
  const renderAdmin = (locale: Locale, role: User["role"], adminNetworkAllowed: boolean) => {
    const user: User = {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Admin User",
      email: "admin@example.test",
      role,
      uiLocale: locale,
      timezone: "Asia/Ho_Chi_Minh",
      ageAssurance: "verified",
      dateOfBirth: "1995-05-05",
      themeMode: "dark",
      presentationMode: "basic",
    };
    const ctx: AppContextValue = {
      locale,
      t: translator(locale),
      user,
      adminNetworkAllowed,
      updateUser: () => {},
      go: () => {},
      refresh: () => {},
      revision: 0,
    };
    return renderToStaticMarkup(
      React.createElement(AppContext.Provider, { value: ctx }, React.createElement(Admin)),
    );
  };

  for (const locale of ["vi", "en", "zh"] as const) {
    const allowedHtml = renderAdmin(locale, "admin", true);
    assert.match(allowedHtml, /data-testid="admin-workspace"/);
    assert.match(allowedHtml, /data-testid="admin-tab-overview"/);
    assert.match(allowedHtml, /data-testid="admin-tab-sandbox"/);
    assert.equal(allowedHtml.includes("admin-network-restricted"), false);

    const blockedHtml = renderAdmin(locale, "admin", false);
    assert.match(blockedHtml, /data-testid="admin-network-restricted"/);
    assert.equal(blockedHtml.includes("admin-tab-sandbox"), false);
    assert.equal(blockedHtml.includes("admin-tab-overview"), false);
  }

  const css = await readFile(
    join(process.cwd(), "apps", "web", "src", "admin-route.css"),
    "utf8",
  );
  assert.equal(/#f59e0b|#d97706|#b45309|\bamber\b/i.test(css), false);
  assert.equal(/!important/.test(css), false);
  const backdropLines = css
    .split(/\r?\n/)
    .map((line, index) => ({ line: line.trim(), index }))
    .filter(({ line }) => line.startsWith("backdrop-filter:"));
  for (const entry of backdropLines) {
    const prevLine = css.split(/\r?\n/)[entry.index - 1]?.trim() ?? "";
    assert.ok(
      prevLine.startsWith("-webkit-backdrop-filter:"),
      `backdrop-filter at line ${entry.index + 1} must be preceded by -webkit-backdrop-filter`,
    );
  }
});
