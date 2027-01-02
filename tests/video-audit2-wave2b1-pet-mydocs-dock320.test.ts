import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import type { Locale, User } from "../packages/contracts/index.js";
import type { UserDocDetail } from "../packages/contracts/user-docs.js";

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const WEB_SRC = join(ROOT, "apps", "web", "src");

function makeUser(locale: Locale, role: "learner" | "admin" = "learner"): User {
  return {
    id: "00000000-0000-4000-8000-0000000002b1",
    email: "wave2b1@polyglot.local",
    name: "Nguyen Minh Anh",
    role,
    uiLocale: locale,
    themeMode: "dark",
    presentationMode: "cinematic",
    timezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "verified",
    dateOfBirth: "2000-01-01",
  };
}

function makeCtx(locale: Locale, role: "learner" | "admin" = "learner"): AppContextValue {
  return {
    locale,
    t: translator(locale),
    user: makeUser(locale, role),
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 1,
    presentationMode: "cinematic",
    activeCourseLanguage: "en",
    streakDays: 5,
  };
}

const LEGACY_DIRTY_DOC: UserDocDetail = {
  id: "00000000-0000-4000-8000-0000000002b2",
  title: "CI Run Report",
  sourceFormat: "md",
  sourceFilename: "ci-report.md",
  language: "en",
  charCount: 380,
  sections: [
    {
      id: "sec-1",
      heading: "Build Guardrails",
      body: "## Build Guardrails\nSustainable architecture improves urban resilience.",
      wordCount: 9,
    },
    {
      id: "sec-2",
      heading: "Build Guardrails",
      body: "Repeated heading section for legacy docs.",
      wordCount: 6,
    },
  ],
  vocabulary: [
    { term: "pass", frequency: 5, contextSentence: "All tests pass." },
    { term: "verified", frequency: 4, contextSentence: "Build verified." },
    { term: "exit", frequency: 3, contextSentence: "Exit code zero." },
    { term: "tests", frequency: 6, contextSentence: "Unit tests ran." },
    { term: "guardrails", frequency: 4, contextSentence: "CI guardrails active." },
    { term: "resilience", frequency: 2, contextSentence: "Urban resilience matters." },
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

test("VID34-01: #pet Dark Mode lifts Hắc Đế Long visibility in 2D/3D CSS & stage lighting without amber or GLB reload regression", () => {
  const petCss = readFileSync(join(WEB_SRC, "pet-route.css"), "utf8");
  const pet3dSrc = readFileSync(join(WEB_SRC, "pet-companion-3d.tsx"), "utf8");
  const stageSrc = readFileSync(join(WEB_SRC, "pet-3d-stage.ts"), "utf8");

  assert.match(pet3dSrc, /data-species=\{species\}/);
  assert.match(
    petCss,
    /\.pet-3d-canvas-wrap\[data-species="dark_emperor_dragon"\]/,
  );
  assert.match(
    petCss,
    /\.pet-storybook-2d\[data-species="dark_emperor_dragon"\]/,
  );
  assert.match(
    stageSrc,
    /species\s*===\s*"dark_emperor_dragon"[\s\S]*?rimLight\.intensity/,
  );
  assert.ok(pet3dSrc.includes("prevModelKeyRef.current === modelKey"));
  assert.equal(/#(F59E0B|D97706|B45309|FBBF24|FCD34D|FDE68A|FFFBEB|E8CB85)/i.test(petCss), false);
});

test("VID34-02: #pet supports smooth press-and-hold continuous feeding with serialization and stop guards", async () => {
  const petSrc = readFileSync(join(WEB_SRC, "pet.tsx"), "utf8");

  assert.ok(petSrc.includes("onPointerDown"));
  assert.ok(petSrc.includes("onPointerUp"));
  assert.ok(petSrc.includes("onPointerLeave"));
  assert.ok(petSrc.includes("onPointerCancel"));

  const mod = (await import(
    new URL("../apps/web/src/pet.tsx", import.meta.url).href
  )) as {
    createContinuousFeedDriver?: (opts: {
      step: (kind: string) => Promise<boolean>;
      schedule: (fn: () => void, ms: number) => number;
      cancel: (id: number) => void;
      getAvailableCount: (kind: string) => number;
      intervalMs?: number;
    }) => {
      start: (kind: string) => void;
      stop: () => void;
      isActive: () => boolean;
    };
  };

  assert.equal(typeof mod.createContinuousFeedDriver, "function");

  let remaining = 3;
  let calls = 0;
  let scheduledFn: (() => void) | null = null;
  let cancelledCount = 0;
  let resolveCurrent: ((ok: boolean) => void) | null = null;

  const driver = mod.createContinuousFeedDriver!({
    step: () => {
      calls += 1;
      remaining -= 1;
      return new Promise<boolean>((resolve) => {
        resolveCurrent = resolve;
      });
    },
    schedule: (fn) => {
      scheduledFn = fn;
      return 1;
    },
    cancel: () => {
      scheduledFn = null;
      cancelledCount += 1;
    },
    getAvailableCount: () => remaining,
    intervalMs: 220,
  });

  driver.start("treat");
  assert.equal(calls, 1);
  assert.equal(driver.isActive(), true);

  driver.start("treat");
  assert.equal(calls, 1);

  resolveCurrent!(true);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(typeof scheduledFn, "function");

  const nextTick = scheduledFn!;
  scheduledFn = null;
  nextTick();
  assert.equal(calls, 2);

  driver.stop();
  assert.equal(driver.isActive(), false);
  resolveCurrent!(true);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(scheduledFn, null);
  assert.equal(calls, 2);
  assert.ok(cancelledCount >= 0);
});

test("VID34-03: #pet trims verbose copy and includes 1 short localized shared-food hint inside adopt-more modal", () => {
  const petSrc = readFileSync(join(WEB_SRC, "pet.tsx"), "utf8");

  assert.ok(petSrc.includes('data-testid="pet-adopt-shared-food-hint"'));
  assert.ok(petSrc.includes("Kho thức ăn dùng chung"));
  assert.ok(petSrc.includes("Pet food is shared"));
  assert.ok(petSrc.includes("共享"));
  assert.match(petSrc, /Cấp \$\{/);
  assert.match(petSrc, /Lv \$\{/);
});

test("VID35-01: My Docs eliminates nested scrollbars, collapses upload studio while reading, shows 1-line usage hint, and names saved SRS term", async () => {
  const css = readFileSync(join(WEB_SRC, "user-docs-studio.css"), "utf8");
  const tsx = readFileSync(join(WEB_SRC, "user-docs-studio.tsx"), "utf8");

  const tocBlock = css.match(/\.uds-toc-rail\s*\{[^}]*\}/s)?.[0] ?? "";
  const readerBlock = css.match(/\.uds-reader-column\s*\{[^}]*\}/s)?.[0] ?? "";
  assert.equal(/overflow-y\s*:\s*auto/i.test(tocBlock), false);
  assert.equal(/overflow-y\s*:\s*auto/i.test(readerBlock), false);
  assert.equal(/max-height\s*:\s*68vh/i.test(readerBlock), false);

  assert.equal(tsx.includes('`${c.pushed}: +${res.pushed} (${res.totalSelected})`'), false);
  assert.ok(tsx.includes('data-testid="user-docs-usage-hint"'));
  assert.ok(tsx.includes('data-testid="user-docs-toggle-ingest"'));

  const { UserDocsStudio } = await import(
    new URL("../apps/web/src/user-docs-studio.tsx", import.meta.url).href
  );

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeCtx(locale) },
        React.createElement(UserDocsStudio, { initialDoc: LEGACY_DIRTY_DOC, initialStudioTab: "reader" }),
      ),
    );
    assert.ok(html.includes('data-testid="user-docs-usage-hint"'), locale);
    assert.ok(html.includes('data-testid="user-docs-toggle-ingest"'), locale);
    assert.equal(html.includes('data-testid="reader-vocab-chip-pass"'), false, locale);
    assert.equal(html.includes('data-testid="reader-vocab-chip-verified"'), false, locale);
    assert.equal(html.includes('data-testid="reader-vocab-chip-exit"'), false, locale);
    assert.equal(html.includes('data-testid="reader-vocab-chip-tests"'), false, locale);
    assert.equal(html.includes('data-testid="reader-vocab-chip-guardrails"'), false, locale);
    assert.ok(html.includes('data-testid="reader-vocab-chip-resilience"'), locale);
  }
});

test("VID35-02: My Docs read path sanitizes legacy saved documents (tech stopwords including guardrails and duplicate headings)", async () => {
  const gen = (await import(
    new URL("../apps/learning/user-docs-generator.ts", import.meta.url).href
  )) as {
    sanitizeStudyVocabulary?: (items: UserDocDetail["vocabulary"]) => UserDocDetail["vocabulary"];
    sanitizeStudySections?: (sections: UserDocDetail["sections"]) => UserDocDetail["sections"];
  };
  const userDocsSrc = readFileSync(join(ROOT, "apps", "learning", "user-docs.ts"), "utf8");

  assert.equal(typeof gen.sanitizeStudyVocabulary, "function");
  assert.equal(typeof gen.sanitizeStudySections, "function");
  assert.ok(userDocsSrc.includes("sanitizeStudyVocabulary("));
  assert.ok(userDocsSrc.includes("sanitizeStudySections("));

  const cleanVocab = gen.sanitizeStudyVocabulary!(LEGACY_DIRTY_DOC.vocabulary);
  assert.deepEqual(
    cleanVocab.map((v) => v.term),
    ["resilience"],
  );

  const cleanSections = gen.sanitizeStudySections!(LEGACY_DIRTY_DOC.sections);
  assert.equal(cleanSections.length, 1);
  assert.equal(cleanSections[0]!.body.includes("## Build Guardrails"), false);
});

test("CARRYOVER-01: SpatialDock localizes Learner/Admin roles across vi/en/zh and keeps 320px footer user row single-line unclipped", async () => {
  const { SpatialDock } = await import(
    new URL("../apps/web/src/spatial-dock.tsx", import.meta.url).href
  );
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");

  const viUser = makeUser("vi", "learner");
  const viHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeCtx("vi", "learner") },
      React.createElement(SpatialDock, {
        page: "home",
        user: viUser,
        onNavigate: () => {},
        onOpenLookup: () => {},
        onLogout: () => {},
        initialOpen: true,
      }),
    ),
  );
  assert.ok(viHtml.includes("Học viên"));
  assert.equal(viHtml.includes(">learner<"), false);

  const enUser = makeUser("en", "learner");
  const enHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeCtx("en", "learner") },
      React.createElement(SpatialDock, {
        page: "home",
        user: enUser,
        onNavigate: () => {},
        onOpenLookup: () => {},
        onLogout: () => {},
        initialOpen: true,
      }),
    ),
  );
  assert.ok(enHtml.includes("Learner"));

  const zhUser = makeUser("zh", "learner");
  const zhHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeCtx("zh", "learner") },
      React.createElement(SpatialDock, {
        page: "home",
        user: zhUser,
        onNavigate: () => {},
        onOpenLookup: () => {},
        onLogout: () => {},
        initialOpen: true,
      }),
    ),
  );
  assert.ok(zhHtml.includes("学员"));

  assert.match(
    cinematicCss,
    /@media\s*\(max-width:\s*480px\)[\s\S]*?\.moon-user-row[\s\S]*?flex-wrap:\s*nowrap/s,
  );
});

test("CARRYOVER-02: Basic 2D Dark #srs primary.srs-inline-action retains high-contrast primary emphasis without amber", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");

  const darkBaseIdx = polishCss.indexOf(':root[data-theme="dark"] .srs-route-shell .srs-inline-action');
  const darkPrimaryMatch = polishCss.match(
    /:root\[data-theme="dark"\]\s+\.srs-route-shell\s+\.primary\.srs-inline-action\s*\{([^}]*)\}/s,
  );

  assert.ok(darkBaseIdx >= 0);
  assert.ok(darkPrimaryMatch, "Expected dark-mode .primary.srs-inline-action rule");
  const darkPrimaryIdx = polishCss.indexOf(darkPrimaryMatch![0]);
  assert.ok(darkPrimaryIdx > darkBaseIdx);
  assert.match(darkPrimaryMatch![1]!, /color:\s*#FFFFFF/i);
  assert.equal(/#(F59E0B|D97706|B45309|FBBF24|FCD34D|FDE68A|FFFBEB|E8CB85)/i.test(darkPrimaryMatch![1]!), false);
});
