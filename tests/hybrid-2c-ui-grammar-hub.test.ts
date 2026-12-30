import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EN_FOUNDATION_GRAMMAR } from "../apps/learning/grammar/en-foundation.js";
import { ZH_FOUNDATION_GRAMMAR } from "../apps/learning/grammar/zh-foundation.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";

(globalThis as unknown as { React: typeof React }).React = React;

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

const TEST_USER = {
  id: "u-hybrid-2c",
  email: "learner@polyglot.local",
  name: "Lan",
  role: "learner" as const,
  uiLocale: "vi" as const,
  themeMode: "dark" as const,
  presentationMode: "basic" as const,
  timezone: "Asia/Ho_Chi_Minh",
  ageAssurance: "verified" as const,
  dateOfBirth: "2000-01-01",
};

function makeContext(locale: "vi" | "en" | "zh"): AppContextValue {
  return {
    user: TEST_USER,
    locale,
    t: translator(locale),
    go: () => {},
    refresh: () => {},
    revision: 1,
    activeCourseLanguage: "en",
    setActiveCourseLanguage: () => {},
    themeMode: "dark",
    resolvedTheme: "dark",
    changeTheme: () => {},
    presentationMode: "basic",
    changePresentationMode: () => {},
    isGuest: false,
    beginnerDisclosureActive: false,
  } as unknown as AppContextValue;
}

test("HYBRID-2C-01: 4-tab primary dock + Practice More drawer stay synced between Basic and 3D docks", async () => {
  const dockConfig = (await import(
    new URL("../apps/web/src/shell/dock-config.ts", import.meta.url).href
  )) as {
    SHELL_PRIMARY_DOCK_ITEMS: readonly (readonly [string, string, unknown])[];
    SHELL_POPOVER_SECONDARY_ITEMS: readonly (readonly [string, string, unknown])[];
    SHELL_SECONDARY_ROUTE_SET: Set<string>;
    resolvePracticeMoreLabel?: (locale: "vi" | "en" | "zh") => string;
  };
  const { FloatingGlassDock } = (await import(
    new URL("../apps/web/src/floating-dock.tsx", import.meta.url).href
  )) as { FloatingGlassDock: React.ComponentType<any> };
  const { SpatialDock } = (await import(
    new URL("../apps/web/src/spatial-dock.tsx", import.meta.url).href
  )) as { SpatialDock: React.ComponentType<any> };

  const primaryRoutes = dockConfig.SHELL_PRIMARY_DOCK_ITEMS.map((item) => item[0]);
  assert.deepEqual(primaryRoutes, ["home", "courses", "grammar", "srs"]);

  const secondaryRoutes = dockConfig.SHELL_POPOVER_SECONDARY_ITEMS.map((item) => item[0]);
  for (const required of ["library", "exams", "workshop", "rankings", "pet", "settings"]) {
    assert.ok(secondaryRoutes.includes(required), `Missing secondary route: ${required}`);
    assert.ok(dockConfig.SHELL_SECONDARY_ROUTE_SET.has(required), `Missing secondary set entry: ${required}`);
  }

  assert.equal(typeof dockConfig.resolvePracticeMoreLabel, "function");
  assert.equal(dockConfig.resolvePracticeMoreLabel!("vi"), "Luyện thêm");
  assert.equal(dockConfig.resolvePracticeMoreLabel!("en"), "Practice More");
  assert.equal(dockConfig.resolvePracticeMoreLabel!("zh"), "更多练习");

  const basicViHtml = renderToStaticMarkup(
    React.createElement(FloatingGlassDock, {
      page: "grammar",
      go: () => {},
      user: TEST_USER,
      onLogout: () => {},
      locale: "vi",
      onOpenLookup: () => {},
    }),
  );
  const spatialViHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "grammar",
      go: () => {},
      user: TEST_USER,
      locale: "vi",
      presentationMode: "cinematic",
    }),
  );

  assert.equal((basicViHtml.match(/class="basic-dock-item(?:\s+active)?"/g) ?? []).length, 4);
  assert.ok(basicViHtml.includes("Luyện thêm"));
  assert.ok(basicViHtml.includes('aria-current="page"'));

  const spatialPill = spatialViHtml.slice(spatialViHtml.indexOf('data-testid="spatial-control-pill"'));
  assert.equal((spatialPill.match(/class="spatial-dock-tab/g) ?? []).length, 4);
  assert.ok(spatialPill.includes("Luyện thêm"));
  assert.ok(spatialPill.includes('aria-current="page"'));
});

test("HYBRID-2C-02: api.ts exposes grammar list, detail, and lesson grammar endpoints", async () => {
  const apiMod = (await import(
    new URL("../apps/web/src/api.ts", import.meta.url).href
  )) as Record<string, unknown>;
  assert.equal(typeof apiMod.getGrammarPoints, "function");
  assert.equal(typeof apiMod.getGrammarPoint, "function");
  assert.equal(typeof apiMod.getLessonGrammar, "function");

  const apiSrc = readFileSync(join(WEB_SRC, "api.ts"), "utf8");
  assert.ok(apiSrc.includes("/grammar"));
  assert.ok(apiSrc.includes("/lessons/${encodeURIComponent(lessonId)}/grammar"));
});

test("HYBRID-2C-03: GrammarSpotlight renders formula strip, localized explanation, Wrong vs Right, and interactive quick-check drills", async () => {
  const { GrammarSpotlightCard } = (await import(
    new URL("../apps/web/src/grammar-spotlight.tsx", import.meta.url).href
  )) as { GrammarSpotlightCard: React.ComponentType<any> };

  const enPoint = EN_FOUNDATION_GRAMMAR[0]!;
  const zhPoint = ZH_FOUNDATION_GRAMMAR[0]!;

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(GrammarSpotlightCard, {
        point: enPoint,
        locale,
        onOpenHub: () => {},
      }),
    );
    assert.ok(html.includes(enPoint.formula));
    assert.ok(html.includes(enPoint.explanation[locale]));
    assert.ok(html.includes(enPoint.commonMistakes[0]!.wrong));
    assert.ok(html.includes(enPoint.commonMistakes[0]!.right));
    assert.ok(html.includes('data-testid="grammar-quick-check"'));
  }

  const zhHtml = renderToStaticMarkup(
    React.createElement(GrammarSpotlightCard, {
      point: zhPoint,
      locale: "vi",
      onOpenHub: () => {},
    }),
  );
  assert.ok(zhHtml.includes(zhPoint.formula));
  if (zhPoint.examples[0]?.pinyin) {
    assert.ok(zhHtml.includes(zhPoint.examples[0].pinyin));
  }
});

test("HYBRID-2C-04: GrammarHub renders language switcher, level filter, search, cards, detail breakdown, and is lazy-wired in main.tsx", async () => {
  const { GrammarHubView } = (await import(
    new URL("../apps/web/src/grammar-hub.tsx", import.meta.url).href
  )) as { GrammarHubView: React.ComponentType<any> };

  const allPoints = [...EN_FOUNDATION_GRAMMAR, ...ZH_FOUNDATION_GRAMMAR];
  const listHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("vi") },
      React.createElement(GrammarHubView, {
        points: allPoints,
        selectedPoint: null,
        locale: "vi",
        onSelectPoint: () => {},
        onOpenLesson: () => {},
      }),
    ),
  );
  assert.ok(listHtml.includes("<h1"));
  assert.ok(listHtml.includes('data-testid="grammar-hub-search"'));
  assert.ok(listHtml.includes('data-testid="grammar-lang-en"'));
  assert.ok(listHtml.includes('data-testid="grammar-lang-zh"'));
  assert.ok(listHtml.includes('data-testid="grammar-hub-card"'));
  assert.ok(listHtml.includes("36"));

  const detailPoint = EN_FOUNDATION_GRAMMAR[0]!;
  const detailHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeContext("en") },
      React.createElement(GrammarHubView, {
        points: allPoints,
        selectedPoint: detailPoint,
        locale: "en",
        onSelectPoint: () => {},
        onOpenLesson: () => {},
      }),
    ),
  );
  assert.ok(detailHtml.includes('data-testid="grammar-detail-view"'));
  assert.ok(detailHtml.includes('data-testid="grammar-structure-breakdown"'));
  assert.ok(detailHtml.includes(detailPoint.commonMistakes[0]!.wrong));
  assert.ok(detailHtml.includes(detailPoint.commonMistakes[0]!.right));
  assert.ok(detailHtml.includes(`data-testid="grammar-open-lesson-${detailPoint.lessonIds[0]}"`));

  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  assert.ok(mainTsx.includes("./grammar-hub.js"));
  assert.ok(mainTsx.includes('case "grammar":'));
  assert.ok(mainTsx.includes('page === "grammar"'));
});

test("HYBRID-2C-05: LessonPage integrates 4-step segmented stepper and GrammarSpotlight while preserving lesson contracts", () => {
  const lessonTsx = readFileSync(join(WEB_SRC, "lesson.tsx"), "utf8");
  assert.ok(lessonTsx.includes('data-testid="lesson-four-step-stepper"'));
  assert.ok(lessonTsx.includes("GrammarSpotlight"));
  assert.ok(lessonTsx.includes("LessonNavigation"));
  assert.ok(lessonTsx.includes('id="lesson-reading"'));
  assert.ok(lessonTsx.includes('id="lesson-questions"'));
  assert.ok(lessonTsx.includes("ArrowRight"));
  assert.ok(lessonTsx.includes("ArrowLeft"));
});

test("HYBRID-2C-06: Home dashboard surfaces one primary linear path card with progress bar and grammar preview, folding secondary boxes", () => {
  const dashboardTsx = readFileSync(join(WEB_SRC, "study", "dashboard-page.tsx"), "utf8");
  assert.ok(dashboardTsx.includes('data-testid="hybrid-linear-path-card"'));
  assert.ok(dashboardTsx.includes('data-testid="hybrid-linear-progress"'));
  assert.ok(dashboardTsx.includes('data-testid="hybrid-grammar-preview"'));
  assert.ok(dashboardTsx.includes('data-testid="home-secondary-tools-details"'));
  assert.ok(dashboardTsx.includes('data-testid="home-stats-details"'));
});

test("HYBRID-2C-07: Sibling polish fixes ensure #library h1 in guest and authed views and #courses 320px topbar clearance without amber tokens", async () => {
  const { GuestAccountGate } = (await import(
    new URL("../apps/web/src/guest-mode.tsx", import.meta.url).href
  )) as { GuestAccountGate: React.ComponentType<any> };

  const gateHtml = renderToStaticMarkup(
    React.createElement(GuestAccountGate, {
      locale: "vi",
      route: "library",
      onSignIn: () => {},
      onSignUp: () => {},
      onBrowseCatalog: () => {},
      onOpenWorkshop: () => {},
    }),
  );
  assert.ok(gateHtml.includes("<h1"), "GuestAccountGate must render a semantic <h1>");

  const libraryTsx = readFileSync(join(WEB_SRC, "library.tsx"), "utf8");
  assert.ok(libraryTsx.includes('<h1 className="vault-hero-title">'));

  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  assert.ok(polishCss.includes(".catalog-page-shell"));
  assert.ok(polishCss.includes(".hybrid-stepper"));

  const forbiddenAmber = /#(F59E0B|D97706|FBBF24|FCD34D)/i;
  assert.equal(forbiddenAmber.test(polishCss), false);
  const badOrderRe = /^\s*backdrop-filter:[^\r\n]+\r?\n\s*-webkit-backdrop-filter:/m;
  assert.equal(badOrderRe.test(polishCss), false);
});
