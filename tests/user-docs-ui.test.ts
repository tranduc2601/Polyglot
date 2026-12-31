import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import type { Locale, User } from "../packages/contracts/index.js";
import type { UserDocDetail } from "../packages/contracts/user-docs.js";

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const WEB_SRC = path.join(ROOT, "apps", "web", "src");

const TEST_USER: User = {
  id: "00000000-0000-4000-8000-000000000042",
  email: "studio@polyglot.local",
  name: "Studio Learner",
  role: "learner",
  uiLocale: "vi",
  themeMode: "dark",
  presentationMode: "cinematic",
  timezone: "Asia/Ho_Chi_Minh",
  ageAssurance: "verified",
  dateOfBirth: "2000-01-01",
};

const SAMPLE_DOC: UserDocDetail = {
  id: "00000000-0000-4000-8000-000000000099",
  title: "Urban Ecology & 汉语笔记",
  sourceFormat: "paste",
  sourceFilename: null,
  language: "en",
  charCount: 420,
  sections: [
    {
      id: "sec-1",
      heading: "Urban Resilience",
      body: "Sustainable architecture reduces energy consumption across crowded cities.",
      wordCount: 9,
    },
    {
      id: "sec-2",
      heading: "Transit Corridors",
      body: "Public transit connects residential neighborhoods with community libraries.",
      wordCount: 8,
    },
  ],
  vocabulary: [
    {
      term: "sustainable",
      frequency: 3,
      contextSentence: "Sustainable architecture reduces energy consumption.",
    },
    {
      term: "学习",
      frequency: 2,
      contextSentence: "今天我们在图书馆学习中文。",
      pinyin: "xué xí",
    },
  ],
  quizQuestions: [
    {
      id: "q-1",
      prompt: "_____ architecture reduces energy consumption.",
      options: ["sustainable", "context", "pattern", "evidence"],
      type: "choice",
      targetTerm: "sustainable",
    },
    {
      id: "q-2",
      prompt: "今天我们在图书馆_____中文。",
      options: ["学习", "练习", "理解", "内容"],
      type: "cloze",
      targetTerm: "学习",
    },
  ],
  writingPack: {
    dictationPrompts: [
      {
        id: "dict-1",
        text: "Sustainable architecture reduces energy consumption.",
        hint: "5 words",
      },
    ],
    hanziTargets: [
      {
        character: "学",
        pinyin: "xué",
        meaning: { vi: "học", en: "study", zh: "学" },
        strokeCount: 8,
        wordContext: "学习",
        wordMeaning: { vi: "học tập", en: "study", zh: "学习" },
        metadataStatus: "available",
        sourceRevision: "v1",
      },
    ],
    summaryPrompt: {
      prompt: {
        vi: "Viết tóm tắt ngắn.",
        en: "Write a concise summary.",
        zh: "写一段简短摘要。",
      },
      targetKeywords: ["sustainable", "学习"],
      minLength: 12,
      maxLength: 2000,
    },
  },
  attempts: [],
  createdAt: "2026-12-31T00:00:00.000Z",
  updatedAt: "2026-12-31T00:00:00.000Z",
};

function makeContext(locale: Locale, user: User | null): AppContextValue {
  return {
    locale,
    t: translator(locale),
    user: user as unknown as User,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 1,
    presentationMode: "basic",
    activeCourseLanguage: "en",
    streakDays: 4,
  };
}

function assertAllFieldsAccessible(html: string, label: string) {
  const fields = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
  assert.ok(fields.length > 0, `Expected form fields in ${label}`);
  const seenIds = new Set<string>();
  for (const match of fields) {
    const tag = match[1]!;
    const attrs = match[2]!;
    const idMatch = attrs.match(/\bid="([^"]+)"/i);
    const nameMatch = attrs.match(/\bname="([^"]+)"/i);
    assert.ok(idMatch?.[1], `<${tag}> missing id in ${label}: ${match[0]}`);
    assert.ok(nameMatch?.[1], `<${tag}> missing name in ${label}: ${match[0]}`);
    assert.equal(seenIds.has(idMatch[1]), false, `Duplicate id "${idMatch[1]}" in ${label}`);
    seenIds.add(idMatch[1]);
    const labelRe = new RegExp(
      `<label\\b[^>]*\\bfor="${idMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`,
      "i",
    );
    assert.ok(labelRe.test(html), `<${tag} id="${idMatch[1]}"> missing <label for> in ${label}`);
  }
}

test("USER-DOCS-UI-01: Guest gate renders politely across vi/en/zh without ingest controls", async () => {
  const { UserDocsStudio } = await import(
    new URL("../apps/web/src/user-docs-studio.tsx", import.meta.url).href
  );

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, null) },
        React.createElement(UserDocsStudio),
      ),
    );
    assert.ok(html.includes('data-testid="user-docs-guest-gate"'), locale);
    assert.ok(html.includes('data-testid="user-docs-guest-signin"'), locale);
    assert.equal(html.includes('data-testid="user-docs-ingest"'), false, locale);
  }
});

test("USER-DOCS-UI-02: Authenticated studio SSR renders ingest form and all 4 study tabs with accessible labels across vi/en/zh", async () => {
  const { UserDocsStudio } = await import(
    new URL("../apps/web/src/user-docs-studio.tsx", import.meta.url).href
  );

  for (const locale of ["vi", "en", "zh"] as const) {
    const ingestHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, TEST_USER) },
        React.createElement(UserDocsStudio),
      ),
    );
    assert.ok(ingestHtml.includes('data-testid="user-docs-studio"'), locale);
    assert.ok(ingestHtml.includes('data-testid="user-docs-quota"'), locale);
    assert.ok(ingestHtml.includes("0 / 20"), locale);
    assert.ok(ingestHtml.includes('data-testid="user-docs-mode-paste"'), locale);
    assert.ok(ingestHtml.includes('data-testid="user-docs-mode-upload"'), locale);
    assertAllFieldsAccessible(ingestHtml, `ingest:${locale}`);

    const readerHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, TEST_USER) },
        React.createElement(UserDocsStudio, { initialDoc: SAMPLE_DOC, initialStudioTab: "reader" }),
      ),
    );
    assert.ok(readerHtml.includes('data-testid="user-docs-workspace"'), locale);
    assert.ok(readerHtml.includes('data-testid="studio-panel-reader"'), locale);
    assert.ok(readerHtml.includes('data-testid="reader-vocab-chip-sustainable"'), locale);

    const quizHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, TEST_USER) },
        React.createElement(UserDocsStudio, { initialDoc: SAMPLE_DOC, initialStudioTab: "quiz" }),
      ),
    );
    assert.ok(quizHtml.includes('data-testid="studio-panel-quiz"'), locale);
    assert.ok(quizHtml.includes('aria-pressed="false"'), locale);
    assertAllFieldsAccessible(quizHtml, `quiz:${locale}`);

    const writingHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, TEST_USER) },
        React.createElement(UserDocsStudio, { initialDoc: SAMPLE_DOC, initialStudioTab: "writing" }),
      ),
    );
    assert.ok(writingHtml.includes('data-testid="studio-panel-writing"'), locale);
    assert.ok(writingHtml.includes('data-testid="studio-hanzi-panel"'), locale);
    assertAllFieldsAccessible(writingHtml, `writing:${locale}`);

    const cardsHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, TEST_USER) },
        React.createElement(UserDocsStudio, { initialDoc: SAMPLE_DOC, initialStudioTab: "cards" }),
      ),
    );
    assert.ok(cardsHtml.includes('data-testid="studio-panel-cards"'), locale);
    assert.ok(cardsHtml.includes('data-testid="studio-push-all-srs"'), locale);
  }
});

test("USER-DOCS-UI-03: Library sub-tabs, More Practice shortcut, and hash normalization wire cleanly", async () => {
  const { Library } = await import(
    new URL("../apps/web/src/library.tsx", import.meta.url).href
  );
  const dockConfig = await import(
    new URL("../apps/web/src/shell/dock-config.ts", import.meta.url).href
  );
  const { SpatialDock } = await import(
    new URL("../apps/web/src/spatial-dock.tsx", import.meta.url).href
  );

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext(locale, TEST_USER) },
        React.createElement(Library),
      ),
    );
    assert.ok(html.includes('data-testid="library-subtabs"'), locale);
    assert.ok(html.includes('data-testid="library-tab-vault"'), locale);
    assert.ok(html.includes('data-testid="library-tab-my-docs"'), locale);
    assert.ok(html.includes(translator(locale)("myDocs")), locale);

    const spatialHtml = renderToStaticMarkup(
      React.createElement(SpatialDock, {
        page: "library",
        go: () => {},
        user: TEST_USER,
        locale,
        presentationMode: "cinematic",
      }),
    );
    assert.ok(spatialHtml.includes('data-route="library/my-docs"'), locale);
    assert.ok(spatialHtml.includes(translator(locale)("myDocs")), locale);
  }

  const secondaryRoutes = dockConfig.SHELL_POPOVER_SECONDARY_ITEMS.map(
    (entry: readonly [string, string, unknown]) => entry[0],
  );
  assert.ok(secondaryRoutes.includes("library/my-docs"));
  assert.ok(dockConfig.SHELL_SECONDARY_ROUTE_SET.has("library/my-docs"));

  const mainTsx = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  assert.ok(mainTsx.includes('trimmed === "library?tab=my-docs"'));
  assert.ok(mainTsx.includes('initialTab={routeId === "my-docs" ? "my-docs" : "vault"}'));
});

test("USER-DOCS-UI-04: Wave 6B CSS enforces -webkit-backdrop-filter prefix order, 68ch reader column, and zero amber tokens", () => {
  const studioCss = fs.readFileSync(path.join(WEB_SRC, "user-docs-studio.css"), "utf8");
  const vaultCss = fs.readFileSync(path.join(WEB_SRC, "vault-route.css"), "utf8");
  const studioTsx = fs.readFileSync(path.join(WEB_SRC, "user-docs-studio.tsx"), "utf8");
  const libraryTsx = fs.readFileSync(path.join(WEB_SRC, "library.tsx"), "utf8");

  assert.ok(studioCss.includes("max-width: 68ch"));
  assert.ok(studioCss.includes("overflow-wrap: anywhere"));
  assert.equal(studioTsx.includes("window.confirm"), false);

  for (const [name, css] of [
    ["user-docs-studio.css", studioCss],
    ["vault-route.css", vaultCss],
  ] as const) {
    const lines = css.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*backdrop-filter\s*:/.test(lines[i]!)) {
        assert.ok(
          /^\s*-webkit-backdrop-filter\s*:/.test(lines[i - 1] ?? ""),
          `${name}:${i + 1} missing -webkit-backdrop-filter immediately before backdrop-filter`,
        );
      }
    }
  }

  const bannedAmberRe = new RegExp(
    ["#f59e", "0b|#d977", "06|#b453", "09|#fbbf", "24|#fcd3", "4d|#fde6", "8a|#fffb", "eb"].join(""),
    "i",
  );
  for (const [name, src] of [
    ["user-docs-studio.css", studioCss],
    ["vault-route.css", vaultCss],
    ["user-docs-studio.tsx", studioTsx],
    ["library.tsx", libraryTsx],
  ] as const) {
    assert.equal(bannedAmberRe.test(src), false, `Banned amber hex found in ${name}`);
  }
});
