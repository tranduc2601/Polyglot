import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import { Admin } from "../apps/web/src/admin.js";
import { AdminProductFeedback } from "../apps/web/src/product-feedback.js";
import type { Locale, User } from "../packages/contracts/index.js";

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const SECRET = "wave2a1-admin-overhaul-secret-minimum-32-chars-0123456789";

function makeAdminUser(locale: Locale = "vi"): User {
  return {
    id: "00000000-0000-4000-8000-000000000901",
    name: "Owner Admin",
    email: "owner@polyglot.local",
    role: "admin",
    uiLocale: locale,
    timezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "verified",
    dateOfBirth: null,
    themeMode: "light",
    presentationMode: "cinematic",
  };
}

function makeContext(
  locale: Locale,
  user: User,
  overrides: Partial<AppContextValue> = {},
): AppContextValue {
  return {
    locale,
    t: translator(locale),
    user,
    adminNetworkAllowed: true,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    presentationMode: "cinematic",
    activeCourseLanguage: "en",
    streakDays: 5,
    ...overrides,
  };
}

test("VID-32a: #admin suppresses learner Dock and .app-footer only on admin route, widens desktop layout, and preserves flat 0-amber 0-important CSS", async () => {
  const mainSrc = await readFile(join(ROOT, "apps/web/src/main.tsx"), "utf8");
  const routesSrc = await readFile(join(ROOT, "apps/web/src/workspace-routes.tsx"), "utf8");
  const adminCss = await readFile(join(ROOT, "apps/web/src/admin-route.css"), "utf8");

  assert.match(
    mainSrc,
    /page\s*!==\s*"admin"[\s\S]{0,120}<footer className="app-footer">/,
    "main.tsx must suppress .app-footer when page === 'admin'",
  );
  assert.match(
    mainSrc,
    /presentationMode\s*===\s*"basic"[\s\S]{0,80}page\s*!==\s*"admin"[\s\S]{0,120}<FloatingGlassDock/,
    "main.tsx must suppress FloatingGlassDock when page === 'admin'",
  );
  assert.match(
    routesSrc,
    /page\s*===\s*"admin"[\s\S]{0,120}return null;/,
    "workspace-routes.tsx must suppress SpatialDock when page === 'admin'",
  );

  const maxWidthMatch = adminCss.match(/\.admin-workspace\s*\{[\s\S]*?max-width:\s*(\d+)px;/);
  assert.ok(maxWidthMatch, ".admin-workspace must declare max-width in px");
  assert.ok(
    Number(maxWidthMatch[1]) >= 1400,
    `Expected widened desktop .admin-workspace max-width >= 1400px, got ${maxWidthMatch[1]}px`,
  );
  assert.ok(adminCss.includes('html[data-admin-flat="true"]'));
  assert.equal(/!important/.test(adminCss), false);
  assert.equal(/#(?:f59e0b|d97706|b45309|fbbf24|fcd34d|fde68a|fffbeb)|\bamber\b/i.test(adminCss), false);
  assert.match(adminCss, /transition:\s*none;/);
  assert.match(adminCss, /animation:\s*none;/);

  const blockedHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", makeAdminUser("vi"), { adminNetworkAllowed: false }) },
      React.createElement(Admin),
    ),
  );
  assert.match(blockedHtml, /data-testid="admin-network-restricted"/);
  assert.match(blockedHtml, /class="admin-restricted-card"/);
});

test("VID-32b: #admin removes quick-jump panel, languages section, and private network pill while localizing vi/en/zh", () => {
  const htmlByLocale = {
    vi: renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext("vi", makeAdminUser("vi")) },
        React.createElement(Admin),
      ),
    ),
    en: renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext("en", makeAdminUser("en")) },
        React.createElement(Admin),
      ),
    ),
    zh: renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext("zh", makeAdminUser("zh")) },
        React.createElement(Admin),
      ),
    ),
  };

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = htmlByLocale[locale];
    assert.equal(html.includes("admin-quick-panel"), false, `quick-jump panel must be removed (${locale})`);
    assert.equal(html.includes("admin-sec-languages"), false, `languages section must be removed (${locale})`);
    assert.equal(html.includes("admin-nav-languages"), false, `languages nav item must be removed (${locale})`);
    assert.equal(html.includes('data-testid="admin-network-pill"'), false, `network pill must be removed (${locale})`);
  }

  assert.equal(htmlByLocale.vi.includes("Đi tới nhanh theo khu vực"), false);
  assert.equal(htmlByLocale.vi.includes("Ngôn ngữ &amp; xuất bản"), false);
  assert.equal(htmlByLocale.vi.includes("Mạng riêng LAN / Tailnet"), false);
  assert.ok(htmlByLocale.vi.includes("Tổng quan"));
  assert.ok(htmlByLocale.en.includes("Overview"));
  assert.ok(htmlByLocale.zh.includes("总览"));
  assert.notEqual(htmlByLocale.vi, htmlByLocale.en);
  assert.notEqual(htmlByLocale.en, htmlByLocale.zh);
});

test("VID-32c: Overview renders flat SVG/CSS distribution charts, anonymous online counter, and open reports alert corner", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", makeAdminUser("vi")) },
      React.createElement(Admin),
    ),
  );
  assert.match(html, /data-testid="admin-overview-charts"/);
  assert.match(html, /<svg[^>]*role="img"/);
  assert.match(html, /data-testid="admin-online-counter"/);
  assert.match(html, /data-testid="admin-reports-alert-corner"/);
  assert.match(html, /data-testid="admin-alert-jump-moderation"/);
});

test("VID-32d: Backend anonymous online activity endpoint returns aggregate integer with zero PII keys", async () => {
  const db = await openDatabase({ name: "wave2a1-online-activity" });
  const origin = "http://127.0.0.1:5173";
  const identity = await createIdentityApp({ db, secret: SECRET });
  const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 });
  const gateway = createGatewayApp({
    services: { identity: identityUrl },
    secret: SECRET,
    origin,
  });

  try {
    const regAdmin = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin },
      payload: {
        name: "Admin Online",
        email: "admin-online@polyglot.test",
        password: "AdminOnlinePassword123!",
        dateOfBirth: "1992-04-12",
      },
    });
    assert.equal(regAdmin.statusCode, 201, regAdmin.body);
    const adminCookie = String(regAdmin.headers["set-cookie"]).split(";")[0]!;
    const adminId = regAdmin.json().data.user.id as string;
    await db.query("UPDATE users SET role='admin' WHERE id=$1", [adminId]);

    const regLearner = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin },
      payload: {
        name: "Learner Online",
        email: "learner-online@polyglot.test",
        password: "LearnerOnlinePassword123!",
        dateOfBirth: "1998-05-20",
      },
    });
    assert.equal(regLearner.statusCode, 201, regLearner.body);
    const learnerCookie = String(regLearner.headers["set-cookie"]).split(";")[0]!;

    const learnerMe = await gateway.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { cookie: learnerCookie },
    });
    assert.equal(learnerMe.statusCode, 200, learnerMe.body);

    const learnerBlocked = await gateway.inject({
      method: "GET",
      url: "/api/v1/admin/online-activity",
      headers: { cookie: learnerCookie },
    });
    assert.equal(learnerBlocked.statusCode, 403, learnerBlocked.body);

    const res = await gateway.inject({
      method: "GET",
      url: "/api/v1/admin/online-activity",
      headers: { cookie: adminCookie },
    });
    assert.equal(res.statusCode, 200, res.body);
    const data = res.json().data as Record<string, unknown>;
    assert.equal(typeof data.activeOnlineCount, "number");
    assert.equal(Number.isInteger(data.activeOnlineCount), true);
    assert.ok((data.activeOnlineCount as number) >= 1);
    assert.equal(data.windowMinutes, 5);

    const rawBody = JSON.stringify(data);
    for (const forbidden of ["email", "userId", "user_id", "users", "name", "learner-online", "admin-online"]) {
      assert.equal(rawBody.includes(forbidden), false, `Online activity payload must not contain PII key/value: ${forbidden}`);
    }
  } finally {
    await gateway.close();
    await identity.close();
    await db.close();
  }
});

test("VID-32e: Admin feedback supports page and pageSize pagination in backend SQL and localized UI", async () => {
  const db = await openDatabase({ name: "wave2a1-feedback-pagination" });
  const identity = await createIdentityApp({ db, secret: SECRET });
  try {
    const reg = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Feedback User",
        email: "feedback-pager@polyglot.test",
        password: "FeedbackStrongPassword123!",
        dateOfBirth: "1995-07-07",
      },
    });
    assert.equal(reg.statusCode, 201, reg.body);
    const userId = reg.json().data.user.id as string;
    await db.query("UPDATE users SET role='admin' WHERE id=$1", [userId]);
    const sessionRow = await db.query<{ id: string }>("SELECT id FROM sessions WHERE user_id=$1 LIMIT 1", [userId]);
    const sessionId = sessionRow.rows[0]!.id;
    const adminHeader = `Bearer ${signAssertion({ userId, role: "admin", sessionId }, SECRET)}`;

    for (let i = 1; i <= 5; i += 1) {
      await db.query(
        "INSERT INTO product_feedback(id, user_id, request_id, input_hash, category, message, page_ref, status) VALUES($1, $2, $3, $4, $5, $6, $7, $8)",
        [
          randomUUID(),
          userId,
          randomUUID(),
          `hash-item-${i}`,
          "suggestion",
          `Pagination test feedback entry number ${i} with enough length`,
          "/settings",
          "new",
        ],
      );
    }

    const page1 = await identity.inject({
      method: "GET",
      url: "/v1/admin/feedback?status=new&page=1&pageSize=2",
      headers: { authorization: adminHeader },
    });
    assert.equal(page1.statusCode, 200, page1.body);
    const d1 = page1.json().data as {
      items: Array<{ id: string }>;
      page: number;
      pageSize: number;
      totalCount: number;
      totalPages: number;
    };
    assert.equal(d1.items.length, 2);
    assert.equal(d1.page, 1);
    assert.equal(d1.pageSize, 2);
    assert.equal(d1.totalCount, 5);
    assert.equal(d1.totalPages, 3);

    const page3 = await identity.inject({
      method: "GET",
      url: "/v1/admin/feedback?status=new&page=3&pageSize=2",
      headers: { authorization: adminHeader },
    });
    assert.equal(page3.statusCode, 200, page3.body);
    const d3 = page3.json().data as {
      items: Array<{ id: string }>;
      page: number;
      totalPages: number;
    };
    assert.equal(d3.items.length, 1);
    assert.equal(d3.page, 3);
    assert.equal(d3.totalPages, 3);
  } finally {
    await identity.close();
    await db.close();
  }

  const feedbackSrc = await readFile(join(ROOT, "apps/web/src/product-feedback.tsx"), "utf8");
  assert.match(feedbackSrc, /admin-feedback-pagination/);
  assert.match(feedbackSrc, /pageSize/);
  assert.match(feedbackSrc, /Trang\s+\$\{/);

  const feedbackHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", makeAdminUser("vi")) },
      React.createElement(AdminProductFeedback),
    ),
  );
  assert.match(feedbackHtml, /Góp ý hệ thống/);
});

test("VID-32f: Curriculum content manager renders structured visual form controls without raw JSON textareas", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", makeAdminUser("vi")) },
      React.createElement(Admin),
    ),
  );

  assert.equal(html.includes('class="code-editor"'), false, "Raw JSON code-editor textarea must not be required");
  assert.match(html, /data-testid="admin-course-visual-form"/);
  assert.match(html, /data-testid="admin-lesson-visual-form"/);
  assert.match(html, /data-testid="admin-add-vocab-btn"/);
  assert.match(html, /data-testid="admin-add-question-btn"/);
  assert.match(html, /<select[^>]*name="courseLanguage"/);
  assert.match(html, /<select[^>]*name="lessonSkill"/);
});

test("VID-32g: #admin suppresses duplicate feedback heading and enforces Light/Dark card contrast tokens", async () => {
  const embeddedHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", makeAdminUser("vi")) },
      React.createElement(AdminProductFeedback as React.ComponentType<{ embedded?: boolean }>, {
        embedded: true,
      }),
    ),
  );
  const embeddedHeadingMatches = embeddedHtml.match(/<h2[^>]*>[\s\S]*?Góp ý hệ thống[\s\S]*?<\/h2>/g) ?? [];
  assert.equal(
    embeddedHeadingMatches.length,
    0,
    "Embedded AdminProductFeedback must omit duplicate inner Góp ý hệ thống heading",
  );
  assert.match(embeddedHtml, /aria-label="Góp ý hệ thống"/);

  const standaloneHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", makeAdminUser("vi")) },
      React.createElement(AdminProductFeedback),
    ),
  );
  const standaloneHeadingMatches = standaloneHtml.match(/<h2[^>]*>[\s\S]*?Góp ý hệ thống[\s\S]*?<\/h2>/g) ?? [];
  assert.equal(standaloneHeadingMatches.length, 1);

  const adminSrc = await readFile(join(ROOT, "apps/web/src/admin.tsx"), "utf8");
  assert.match(
    adminSrc,
    /<AdminProductFeedback\b[^>]*\bembedded\b/,
    "admin.tsx must pass embedded prop to AdminProductFeedback",
  );

  const polishCss = await readFile(join(ROOT, "apps/web/src/impeccable-polish.css"), "utf8");
  const adminCss = await readFile(join(ROOT, "apps/web/src/admin-route.css"), "utf8");

  assert.equal(/!important/.test(adminCss), false, "admin-route.css must keep zero !important");
  assert.equal(
    /#(?:f59e0b|d97706|b45309|fbbf24|fcd34d|fde68a|fffbeb)|\bamber\b/i.test(adminCss),
    false,
    "admin-route.css must keep zero amber tokens",
  );
  assert.equal(
    /border-left:\s*4px/i.test(adminCss),
    false,
    "admin-route.css must keep zero border-left: 4px",
  );

  assert.match(
    polishCss,
    /html\[data-admin-flat="true"\][^{]*\.admin-workspace\s+\.product-feedback\s+\.feedback-item\s*\{[^}]*background:\s*#(?:FFFFFF|F8FAFC)\s*!important;/i,
    "impeccable-polish.css must override Light Mode #admin feedback card background",
  );
  assert.match(
    polishCss,
    /html\[data-admin-flat="true"\][^{]*\.admin-workspace\s+\.product-feedback\s+\.feedback-message-text\s*\{[^}]*color:\s*#0F172A\s*!important;/i,
    "impeccable-polish.css must set high-contrast Light Mode feedback body foreground",
  );
  assert.match(
    polishCss,
    /html\[data-admin-flat="true"\][^{]*\.admin-workspace\s+\.product-feedback\s+\.feedback-item\s+time\s*\{[^}]*color:\s*#(?:475569|334155)\s*!important;/i,
    "impeccable-polish.css must set accessible Light Mode feedback metadata timestamp color",
  );
  assert.match(
    polishCss,
    /html\[data-admin-flat="true"\]\[data-theme="dark"\][^{]*\.admin-workspace\s+\.product-feedback\s+\.feedback-item\s*\{[^}]*background:\s*#0D1117\s*!important;/i,
    "impeccable-polish.css must define Dark Mode #admin feedback card background",
  );
});
