import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import { UnifiedTopbar } from "../apps/web/src/shell/UnifiedTopbar.js";
import { LightPullCord } from "../apps/web/src/shell/LightPullCord.js";
import { GrammarHubView } from "../apps/web/src/grammar-hub.js";
import { EN_FOUNDATION_GRAMMAR } from "../apps/learning/grammar/en-foundation.js";
import { ZH_FOUNDATION_GRAMMAR } from "../apps/learning/grammar/zh-foundation.js";
import type { Locale, User } from "../packages/contracts/index.js";

(globalThis as unknown as { React: typeof React }).React = React;

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

const TEST_USER: User = {
  id: "u-wave2-01",
  email: "wave2@polyglot.local",
  name: "Wave Two",
  role: "admin",
  uiLocale: "vi",
  themeMode: "light",
  presentationMode: "cinematic",
  timezone: "Asia/Ho_Chi_Minh",
  ageAssurance: "verified",
  dateOfBirth: "1998-01-01",
};

function makeContext(locale: Locale): AppContextValue {
  return {
    locale,
    t: translator(locale),
    user: TEST_USER,
    adminNetworkAllowed: true,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    presentationMode: "cinematic",
    activeCourseLanguage: "en",
    streakDays: 5,
  };
}

test("WAVE2-01: #admin unmounts CinematicScene and StarCursorTrail, forces flat Light/Dark background without sky leak, and 3D->2D centers workspace with visible Dock", () => {
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const adminCss = readFileSync(join(WEB_SRC, "admin-route.css"), "utf8");
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const layoutCss = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");

  assert.match(
    mainTsx,
    /presentationMode\s*===\s*"cinematic"\s*&&\s*page\s*!==\s*"admin"/,
    "main.tsx must unmount CinematicScene when page === 'admin'",
  );
  assert.ok(
    mainTsx.includes('dataset.adminFlat = "true"') ||
      mainTsx.includes("dataset.adminFlat"),
    "main.tsx must synchronize data-admin-flat on #admin route",
  );
  assert.ok(
    adminCss.includes(".star-cursor-trail-canvas"),
    "admin-route.css must hide .star-cursor-trail-canvas",
  );
  assert.ok(
    adminCss.includes('html[data-admin-flat="true"][data-presentation-mode="cinematic"]'),
    "admin-route.css must explicitly override cinematic flat background for #admin",
  );
  assert.equal(/!important/.test(adminCss), false);
  assert.ok(
    cinematicCss.includes('html[data-presentation-mode="cinematic"][data-theme="light"]:not([data-admin-flat="true"])'),
    "cinematic.css must exclude data-admin-flat from Light 3D sky gradient",
  );

  assert.match(
    polishCss,
    /html:root\[data-presentation-mode="basic"\]\s+\.app-shell\s+\.workspace\s*\{[^}]*margin-left:\s*auto\s*!important;[^}]*margin-right:\s*auto\s*!important;/s,
    "Basic mode workspace must enforce symmetric auto horizontal margins with higher specificity",
  );
  assert.match(
    layoutCss,
    /html:not\(\[data-presentation-mode="basic"\]\)\s+\.app-shell\[data-sidebar="closed"\]\s+\.workspace/,
    "layout-repairs.css closed-sidebar rule must not force margin-left: 0 in basic mode",
  );
  assert.match(
    polishCss,
    /\.basic-floating-dock\s*\{[^}]*position:\s*fixed\s*!important;[^}]*display:\s*flex\s*!important;/s,
    "Basic floating dock must enforce fixed flex visibility",
  );
});

test("WAVE2-02: spatial-world gates motion3d-resume-pill strictly on explicit off or reduced preference", () => {
  const spatialTsx = readFileSync(join(WEB_SRC, "spatial-world.tsx"), "utf8");
  assert.equal(
    spatialTsx.includes('osReducedMotion && motionPref === "auto"'),
    false,
    "spatial-world.tsx must not show motion3d-resume-pill when motionPref === auto",
  );
  assert.match(
    spatialTsx,
    /\(motionPref\s*===\s*"off"\s*\|\|\s*motionPref\s*===\s*"reduced"\)\s*&&/,
    "spatial-world.tsx must gate motion3d-resume-pill strictly on off or reduced",
  );
});

test("WAVE2-03: UnifiedTopbar distinguishes study language vs UI language and LightPullCord uses calm Light palette", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(UnifiedTopbar, {
        className: "topbar dynamic-glass-bar",
        locale,
        activeCourseLanguage: "en",
        streakDays: 4,
        themeMode: "light",
        onChangeTheme: () => {},
        presentationMode: "cinematic",
        onChangePresentationMode: () => {},
        user: TEST_USER,
        onOpenProfile: () => {},
        learningSelectSlot: React.createElement("select", {
          "data-testid": "learning-language-select",
          defaultValue: "en",
        }),
        localeSelectSlot: React.createElement("select", {
          "aria-label": "Ngôn ngữ giao diện",
          defaultValue: locale,
        }),
      }),
    );

    assert.ok(html.includes('data-picker-role="study-language"'));
    assert.ok(html.includes('data-picker-role="ui-language"'));
    assert.ok(html.includes("learning-lang-code"));
    assert.ok(html.includes(">EN<"));
    assert.equal(html.includes("picker-kind-tag"), false);
  }

  const zhHtml = renderToStaticMarkup(
    React.createElement(UnifiedTopbar, {
      className: "topbar dynamic-glass-bar",
      locale: "vi",
      activeCourseLanguage: "zh",
      streakDays: 4,
      themeMode: "light",
      onChangeTheme: () => {},
      presentationMode: "cinematic",
      onChangePresentationMode: () => {},
      user: TEST_USER,
      onOpenProfile: () => {},
      learningSelectSlot: React.createElement("select", {
        "data-testid": "learning-language-select",
        defaultValue: "zh",
      }),
      localeSelectSlot: React.createElement("select", {
        "aria-label": "Ngôn ngữ giao diện",
        defaultValue: "vi",
      }),
    }),
  );
  assert.ok(zhHtml.includes(">中文<"));

  const cordLightHtml = renderToStaticMarkup(
    React.createElement(LightPullCord, {
      locale: "vi",
      themeMode: "light",
      onChangeTheme: () => {},
    }),
  );
  for (const harshRed of ["#9F1239", "#BE123C", "#EA580C", "#FB923C", "#FDA4AF"]) {
    assert.equal(
      cordLightHtml.toUpperCase().includes(harshRed),
      false,
      `LightPullCord in Light mode must not use jarring red/orange ${harshRed}`,
    );
  }
});

test("WAVE2-04: app-footer enforces link spacing, atomic theme switching avoids 520ms tear wipe, and mode notice is non-intrusive", () => {
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const styleCss = readFileSync(join(WEB_SRC, "style.css"), "utf8");
  const layoutCss = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");

  assert.match(
    polishCss,
    /\.app-footer\s*\{[^}]*gap:\s*14px\s+20px/s,
    "app-footer must enforce generous 14px 20px gap",
  );
  assert.match(
    polishCss,
    /\.app-footer-links\s*\{[^}]*gap:\s*10px\s+18px/s,
    "app-footer-links must enforce >= 12px horizontal link gap",
  );
  assert.ok(
    mainTsx.includes('dataset.themeSwitching = "true"'),
    "main.tsx must set data-theme-switching for atomic theme flips",
  );
  assert.equal(
    styleCss.includes("themeWipeToLight"),
    false,
    "style.css must remove 520ms split-screen theme wipe animation",
  );
  assert.equal(
    styleCss.includes("themeWipeToDark"),
    false,
    "style.css must remove 520ms split-screen theme wipe animation",
  );
  assert.match(
    layoutCss,
    /\.app-shell\s+\.workspace\s*>\s*\.presentation-recovery-notice[\s\S]*?position:\s*relative\s*!important;[\s\S]*?margin:\s*4px\s+auto\s+8px\s*!important;/,
    "Mode switch notice must sit as compact inline flow bar clear of Topbar, badge, cards, Dock, and Footer",
  );
});

test("WAVE2-05: #grammar filter bar stabilizes rows, #history/#srs enforce high contrast and flat layout, #courses shows CTA, and GuidedTour/prefetch are gated", () => {
  const allPoints = [...EN_FOUNDATION_GRAMMAR, ...ZH_FOUNDATION_GRAMMAR];
  const grammarHtml = renderToStaticMarkup(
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
  assert.ok(
    grammarHtml.includes("grammar-toolbar-top-row"),
    "GrammarHub toolbar must separate language+search into dedicated top row",
  );

  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  const catalogTsx = readFileSync(join(WEB_SRC, "study", "catalog-page.tsx"), "utf8");
  const srsTsx = readFileSync(join(WEB_SRC, "daily-study-plan.tsx"), "utf8");
  const historyTsx = readFileSync(join(WEB_SRC, "private-history.tsx"), "utf8");
  const guidedTourTsx = readFileSync(join(WEB_SRC, "guided-tour.tsx"), "utf8");
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");

  assert.match(
    polishCss,
    /\.grammar-level-pills\s*\{[^}]*flex-wrap:\s*nowrap/s,
    "Grammar level pills must use single-row nowrap strip to prevent vertical collapse jump",
  );
  assert.match(
    polishCss,
    /\.grammar-hub-shell\s*\{[^}]*padding-bottom:\s*calc\((?:13[6-9]|1[4-9]\d|[2-9]\d\d)px/s,
    "GrammarHub must enforce >= 128px bottom clearance for Dock",
  );
  assert.match(
    polishCss,
    /\.private-history-container\s+\.history-card-section\s*\{[^}]*background:/s,
    "#history sections must have crisp high-opacity card surfaces",
  );
  assert.equal(historyTsx.includes("Tùy chọn:"), false);
  assert.ok(
    srsTsx.includes("srs-route-shell") && srsTsx.includes("srs-date-pill"),
    "#srs must render srs-route-shell and readable srs-date-pill",
  );
  assert.equal(
    cinematicCss.includes(".review-card, .daily-plan,"),
    false,
    "cinematic.css must not wrap entire .daily-plan container in giant opaque glass box",
  );
  assert.ok(
    catalogTsx.includes('data-testid="course-card-cta"'),
    "#courses cards must render explicit action CTA",
  );
  assert.ok(
    guidedTourTsx.includes('[data-testid="app-loader"]'),
    "GuidedTour must wait until active route loader finishes before appearing",
  );
  const dockConfigSrc = readFileSync(join(WEB_SRC, "shell", "dock-config.ts"), "utf8");
  assert.equal(
    mainTsx.includes("prefetchCoreRoutes"),
    false,
    "main.tsx must disable bulk idle route prefetching",
  );
  assert.ok(
    dockConfigSrc.includes("export function prefetchRouteChunk("),
    "dock-config.ts must provide targeted hover/focus route prefetching",
  );
});
