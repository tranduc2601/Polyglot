import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { generateStudyPack } from "../apps/learning/user-docs-generator.js";
import * as testbankStoreModule from "../apps/learning/testbank-store.js";
import { SSR_HUB_PAGES, renderSsrHubHtml } from "../scripts/ssr-content-hub.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import { Admin } from "../apps/web/src/admin.js";
import { Practice } from "../apps/web/src/community.js";
import { UserDocsStudio } from "../apps/web/src/user-docs-studio.js";
import type { Locale, User } from "../packages/contracts/index.js";
import type { UserDocDetail } from "../packages/contracts/user-docs.js";

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const SECRET = "wave1a-video-audit-secret-minimum-32-chars-0123456789";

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
    streakDays: 3,
    ...overrides,
  };
}

test("VID-07: #admin renders one-page ScrollSpy sections, sticky sidebar, lazy observer contract, flat 0-3D CSS, and Light-safe blocked card", async () => {
  const adminUser: User = {
    id: "00000000-0000-4000-8000-000000000101",
    name: "Owner Admin",
    email: "owner@polyglot.local",
    role: "admin",
    uiLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "verified",
    dateOfBirth: null,
    themeMode: "light",
    presentationMode: "cinematic",
  };

  const allowedHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", adminUser, { adminNetworkAllowed: true }) },
      React.createElement(Admin),
    ),
  );
  assert.match(allowedHtml, /data-testid="admin-workspace"/);
  assert.match(allowedHtml, /data-testid="admin-sidebar"/);
  assert.match(allowedHtml, /data-testid="admin-tab-overview"/);
  assert.match(allowedHtml, /data-testid="admin-tab-sandbox"/);
  for (const sectionId of [
    "admin-sec-overview",
    "admin-sec-sandbox",
    "admin-sec-accounts",
    "admin-sec-moderation",
    "admin-sec-content",
    "admin-sec-languages",
    "admin-sec-curriculum",
    "admin-sec-exam-reviews",
    "admin-sec-feedback",
  ]) {
    assert.ok(
      allowedHtml.includes(`id="${sectionId}"`),
      `Missing one-page section id="${sectionId}"`,
    );
  }

  const blockedHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", adminUser, { adminNetworkAllowed: false }) },
      React.createElement(Admin),
    ),
  );
  assert.match(blockedHtml, /data-testid="admin-network-restricted"/);

  const adminSrc = await readFile(join(ROOT, "apps/web/src/admin.tsx"), "utf8");
  assert.ok(adminSrc.includes("IntersectionObserver"));
  assert.ok(adminSrc.includes("adminFlat"));
  assert.ok(adminSrc.includes('rootMargin: "300px 0px"'));

  const adminCss = await readFile(join(ROOT, "apps/web/src/admin-route.css"), "utf8");
  assert.ok(adminCss.includes('html[data-admin-flat="true"]'));
  assert.ok(adminCss.includes(".cinematic-scene-container"));
  assert.equal(
    /:root\[data-presentation-mode="cinematic"\]\s+\.admin-restricted-card/.test(adminCss),
    false,
    "Cinematic mode must not force dark slate background onto Light-mode .admin-restricted-card",
  );
  assert.equal(
    /:root\[data-presentation-mode="cinematic"\]\s+\.admin-workspace/.test(adminCss),
    false,
    "Cinematic mode must not force dark slate theme onto Light-mode .admin-workspace",
  );
  assert.equal(/#(?:f59e0b|d97706|b45309|fbbf24|fcd34d|fde68a|fffbeb)|\bamber\b/i.test(adminCss), false);
  assert.equal(/!important/.test(adminCss), false);
});

test("VID-02 & VID-12a: role=admin with null DOB is allowed into #practice while under-16 learner remains 403 and zero amber", async () => {
  const db = await openDatabase({ name: "wave1a-admin-practice-age" });
  const origin = "http://127.0.0.1:5173";
  const identity = await createIdentityApp({ db, secret: SECRET });
  const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 });
  const community = await createCommunityApp({
    db,
    secret: SECRET,
    services: { identity: identityUrl },
  });
  const communityUrl = await community.listen({ host: "127.0.0.1", port: 0 });
  const gateway = createGatewayApp({
    services: { identity: identityUrl, community: communityUrl },
    secret: SECRET,
    origin,
  });

  try {
    const regAdmin = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin },
      payload: {
        name: "Admin Null Dob",
        email: "admin-null-dob@polyglot.test",
        password: "AdminStrongPassword123!",
        dateOfBirth: "1994-03-10",
      },
    });
    assert.equal(regAdmin.statusCode, 201, regAdmin.body);
    const adminCookie = String(regAdmin.headers["set-cookie"]).split(";")[0]!;
    const adminId = regAdmin.json().data.user.id as string;
    await db.query("UPDATE users SET role='admin', date_of_birth=NULL WHERE id=$1", [adminId]);

    const regMinor = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin },
      payload: {
        name: "Minor Learner",
        email: "minor-learner@polyglot.test",
        password: "MinorStrongPassword123!",
        dateOfBirth: "2013-06-15",
      },
    });
    assert.equal(regMinor.statusCode, 201, regMinor.body);
    const minorCookie = String(regMinor.headers["set-cookie"]).split(";")[0]!;

    const adminMatch = await gateway.inject({
      method: "GET",
      url: "/api/v1/matchmaking",
      headers: { cookie: adminCookie },
    });
    assert.equal(adminMatch.statusCode, 200, adminMatch.body);

    const minorMatch = await gateway.inject({
      method: "GET",
      url: "/api/v1/matchmaking",
      headers: { cookie: minorCookie },
    });
    assert.equal(minorMatch.statusCode, 403, minorMatch.body);
    assert.equal(minorMatch.json().error.code, "COMMUNITY_AGE_RESTRICTED");
  } finally {
    await gateway.close();
    await community.close();
    await identity.close();
    await db.close();
  }

  const adminNullDob: User = {
    id: "00000000-0000-4000-8000-000000000201",
    name: "Admin Null Dob",
    email: "admin-null-dob@polyglot.test",
    role: "admin",
    uiLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "unverified",
    dateOfBirth: null,
    themeMode: "dark",
    presentationMode: "basic",
  };
  const adminPracticeHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", adminNullDob) },
      React.createElement(Practice),
    ),
  );
  assert.equal(
    adminPracticeHtml.includes('data-testid="community-age-restricted"'),
    false,
    "Admin with null DOB must not see age restriction in #practice",
  );

  const minorUser: User = {
    ...adminNullDob,
    id: "00000000-0000-4000-8000-000000000202",
    role: "learner",
    dateOfBirth: "2013-06-15",
  };
  const minorPracticeHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", minorUser) },
      React.createElement(Practice),
    ),
  );
  assert.match(minorPracticeHtml, /data-testid="community-age-restricted"/);

  const communitySrc = await readFile(join(ROOT, "apps/web/src/community.tsx"), "utf8");
  assert.equal(
    /#(?:f59e0b|d97706|b45309|fbbf24|fcd34d|fde68a|fffbeb)|\bamber\b/i.test(communitySrc),
    false,
  );
});

test("VID-04 & VID-13: My Docs deduplicates headings, filters tech log stopwords from FSRS-5 vocab, and renders via SafeMarkdown", async () => {
  const noisyMarkdown = [
    "# **Architecture** & `Phonology` Audit Report — Very Long Heading That Should Be Capped Cleanly Without Bloated Suffixes Or Markdown",
    "",
    "PASS VERIFIED EXIT TESTS true false null const http json stdout 5f5e8af296ec apps/web/src/admin.tsx",
    "Sustainable architecture strengthens neighborhood resilience and deepens academic comprehension.",
    "Linguistic phonology improves auditory perception across multilingual classrooms.",
    "",
    "```bash",
    "# fake shell comment inside code block",
    "PASS=true EXIT=0 TESTS=128 VERIFIED=1",
    "```",
    "",
    "## **Vocabulary** Synthesis",
    "Repeated vocabulary synthesis builds durable retention and analytical fluency.",
    "Metacognitive strategies help learners organize nuanced terminology efficiently.",
    "",
    "## **Vocabulary** Synthesis",
    "Contextual reading reinforces semantic precision during intensive preparation.",
    "Collaborative discussions sharpen rhetorical clarity and persuasive reasoning.",
  ].join("\n");

  const pack = generateStudyPack(noisyMarkdown, "en");
  assert.ok(pack.sections.length >= 2 && pack.sections.length <= 6, `Unexpected section count: ${pack.sections.length}`);
  for (const sec of pack.sections) {
    assert.equal(sec.heading.includes("**"), false, `Heading kept markdown bold: ${sec.heading}`);
    assert.equal(sec.heading.includes("`"), false, `Heading kept backticks: ${sec.heading}`);
    assert.equal(
      sec.heading.toLowerCase().includes("fake shell comment"),
      false,
      "Code fence comment leaked into section heading",
    );
    assert.ok(sec.heading.length <= 80, `Heading too long (${sec.heading.length}): ${sec.heading}`);
  }
  const normalizedHeadings = pack.sections.map((s) => s.heading.toLowerCase());
  assert.equal(
    new Set(normalizedHeadings).size,
    normalizedHeadings.length,
    `Duplicate headings emitted: ${JSON.stringify(normalizedHeadings)}`,
  );

  const vocabTerms = new Set(pack.vocabulary.map((v) => v.term.toLowerCase()));
  for (const banned of ["pass", "fail", "verified", "exit", "tests", "true", "false", "null", "const", "http", "json", "stdout"]) {
    assert.equal(vocabTerms.has(banned), false, `Technical stopword leaked into FSRS vocab: ${banned}`);
  }
  assert.ok(
    vocabTerms.has("architecture") || vocabTerms.has("resilience") || vocabTerms.has("phonology"),
    `Expected real study terms in vocab: ${[...vocabTerms].join(", ")}`,
  );

  const docWithMarkdown: UserDocDetail = {
    id: "00000000-0000-4000-8000-000000000301",
    title: "Markdown Doc",
    sourceFormat: "md",
    sourceFilename: "notes.md",
    language: "en",
    charCount: 300,
    sections: [
      {
        id: "sec-1",
        heading: "Key Concept",
        body: "Use **active recall** with `FSRS-5` scheduling.\n\n- Review daily\n- Track mistakes",
        wordCount: 12,
      },
    ],
    vocabulary: [
      { term: "resilience", frequency: 2, contextSentence: "Resilience grows with daily practice." },
    ],
    quizQuestions: [],
    writingPack: {
      dictationPrompts: [],
      hanziTargets: [],
      summaryPrompt: {
        prompt: { vi: "Tóm tắt", en: "Summarize", zh: "总结" },
        targetKeywords: ["resilience"],
        minLength: 10,
        maxLength: 500,
      },
    },
    attempts: [],
    createdAt: "2026-12-31T00:00:00.000Z",
    updatedAt: "2026-12-31T00:00:00.000Z",
  };
  const learner: User = {
    id: "00000000-0000-4000-8000-000000000302",
    name: "Learner",
    email: "learner@polyglot.test",
    role: "learner",
    uiLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "verified",
    dateOfBirth: "2000-01-01",
    themeMode: "dark",
    presentationMode: "cinematic",
  };
  const StudioComponent = UserDocsStudio as React.ComponentType<{
    initialDoc?: UserDocDetail | null;
    initialStudioTab?: "reader" | "quiz" | "writing" | "cards";
  }>;
  const studioHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi", learner) },
      React.createElement(StudioComponent, { initialDoc: docWithMarkdown, initialStudioTab: "reader" }),
    ),
  );
  assert.ok(studioHtml.includes("<strong"), "SafeMarkdown should render bold markdown as <strong>");
  assert.ok(studioHtml.includes("<code"), "SafeMarkdown should render inline code markdown as <code>");
  assert.equal(studioHtml.includes("**active recall**"), false, "Raw markdown bold must not leak");

  const studioCss = await readFile(join(ROOT, "apps/web/src/user-docs-studio.css"), "utf8");
  assert.match(studioCss, /padding-bottom:\s*(?:11[2-9]|1[2-9]\d|[2-9]\d\d)px/);
});

test("VID-06: /contact SSR renders clickable anchor links for every URL/route and zero billing notes", () => {
  const contactSpec = SSR_HUB_PAGES.find((p) => p.path === "/contact");
  assert.ok(contactSpec, "/contact spec must exist");
  const html = renderSsrHubHtml(contactSpec, "https://polyglot.study");
  assert.equal(/billing notes/i.test(html), false, "/contact must not mention billing notes");

  const articleMatch = html.match(/<article>([\s\S]*?)<\/article>/i);
  assert.ok(articleMatch, "/contact missing <article>");
  const articleHtml = articleMatch[1]!;

  const tbodyMatch = articleHtml.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  assert.ok(tbodyMatch, "/contact missing <tbody>");
  const tbodyHtml = tbodyMatch[1]!;

  assert.match(
    articleHtml,
    /<p>[^<]*<a\s+href="https:\/\/github\.com\/tranduc2601\/Polyglot\/issues"\s+rel="noopener noreferrer">/i,
    "/contact paragraph must linkify GitHub Issues URL",
  );
  assert.match(
    articleHtml,
    /<p>[^<]*<a\s+href="https:\/\/github\.com\/tranduc2601\/Polyglot\/discussions"\s+rel="noopener noreferrer">/i,
    "/contact paragraph must linkify GitHub Discussions URL",
  );
  assert.match(
    tbodyHtml,
    /<a\s+href="https:\/\/github\.com\/tranduc2601\/Polyglot\/issues"\s+rel="noopener noreferrer">/i,
    "/contact table must linkify GitHub Issues URL",
  );
  assert.match(
    tbodyHtml,
    /<a\s+href="\/#settings">/i,
    "/contact table must linkify /#settings route",
  );
  assert.match(
    articleHtml,
    /<li>[^<]*<a\s+href="https:\/\/github\.com\/tranduc2601\/Polyglot"\s+rel="noopener noreferrer">/i,
    "/contact bullets must linkify repo URL",
  );
});

test("VID-01: testbank store resolves compiled dist-server paths and serves non-empty mock exam catalog", async () => {
  const resolver = (
    testbankStoreModule as {
      resolveDefaultTestbankRoot?: (moduleUrl?: string | URL, cwd?: string) => string;
    }
  ).resolveDefaultTestbankRoot;
  assert.equal(
    typeof resolver,
    "function",
    "testbank-store must export resolveDefaultTestbankRoot for compiled dist-server resolution",
  );
  const simulatedCompiledUrl = pathToFileURL(
    join(ROOT, "dist-server", "apps", "learning", "testbank-store.js"),
  );
  const resolvedRoot = resolver!(simulatedCompiledUrl, ROOT);
  const store = testbankStoreModule.createTestbankStore({ root: resolvedRoot });
  const page = await store.search({ page: 1, pageSize: 5 });
  assert.ok(page.total > 0, `Expected non-empty testbank total, got ${page.total}`);
  assert.ok(page.items.length > 0, "Expected non-empty exam items");
});
