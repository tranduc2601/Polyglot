import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import { GrammarHubView } from "../apps/web/src/grammar-hub.js";
import { FloatingGlassDock } from "../apps/web/src/floating-dock.js";
import { TimezoneSettings } from "../apps/web/src/timezone-settings.js";
import {
  disclosureVisibility,
  isBeginnerDisclosureActive,
  readOnboardingMode,
} from "../apps/web/src/onboarding-state.js";
import { evaluateTourTrigger } from "../apps/web/src/tour-state.js";
import type { Locale, User } from "../packages/contracts/index.js";

(globalThis as unknown as { React: typeof React }).React = React;

const ROOT = process.cwd();
const WEB_SRC = join(ROOT, "apps", "web", "src");

const TEST_USER: User = {
  id: "u-va2-w1",
  email: "va2w1@polyglot.local",
  name: "Wave One",
  role: "admin",
  uiLocale: "vi",
  themeMode: "light",
  presentationMode: "cinematic",
  timezone: "Asia/Ho_Chi_Minh",
  ianaTimezone: "Asia/Ho_Chi_Minh",
  ageAssurance: "verified",
  dateOfBirth: "1998-01-01",
};

function makeCtx(locale: Locale = "vi"): AppContextValue {
  return {
    locale,
    t: translator(locale),
    user: TEST_USER,
    adminNetworkAllowed: true,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    presentationMode: "basic",
    activeCourseLanguage: "en",
    streakDays: 3,
  };
}

test("VA2-W1-01 (VID-27): exam-focus.css backs active exam header & Light cards with frosted high-contrast glass and exam-devtools-guard removes console spam", () => {
  const examCss = readFileSync(join(WEB_SRC, "exam-focus.css"), "utf8");
  const guardSrc = readFileSync(join(WEB_SRC, "exam-devtools-guard.ts"), "utf8");

  assert.ok(
    examCss.includes(".mock-exam-workspace > .page-heading"),
    "exam-focus.css must style active exam PageHeader with frosted backing",
  );
  const headerIdx = examCss.indexOf(".mock-exam-workspace > .page-heading");
  const lightOverrideIdx = examCss.lastIndexOf(':root[data-theme="light"] .mock-exam-workspace');
  const darkTimerIdx = examCss.indexOf('.mock-exam-workspace section.card:has(output[data-testid="mock-server-timer"])');
  assert.ok(headerIdx !== -1, "header rule must exist");
  assert.ok(
    lightOverrideIdx > darkTimerIdx,
    "Light mode mock-exam-workspace overrides must appear after dark timer rules",
  );
  assert.ok(
    examCss.includes("-webkit-backdrop-filter:") && examCss.includes("backdrop-filter:"),
    "exam-focus.css must declare -webkit-backdrop-filter before backdrop-filter",
  );
  assert.equal(
    guardSrc.includes("NATIVE_CONSOLE_REFS.table.call("),
    false,
    "exam-devtools-guard.ts must not spam console.table([])",
  );
  assert.equal(
    guardSrc.includes("NATIVE_CONSOLE_REFS.debug.call("),
    false,
    "exam-devtools-guard.ts must not spam console.debug(probe)",
  );
});

test("VA2-W1-02 (VID-28): bulk idle prefetch storm is removed in favor of hover/focus single-route prefetch and #grammar shows strictly 1 error banner with Retry", () => {
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const dockConfigSrc = readFileSync(join(WEB_SRC, "shell", "dock-config.ts"), "utf8");
  const floatingDockSrc = readFileSync(join(WEB_SRC, "floating-dock.tsx"), "utf8");
  const spatialDockSrc = readFileSync(join(WEB_SRC, "spatial-dock.tsx"), "utf8");

  assert.equal(
    mainSrc.includes("prefetchCoreRoutes"),
    false,
    "main.tsx must remove bulk idle prefetchCoreRoutes loop",
  );
  assert.equal(
    mainSrc.includes('void import("./study.js");'),
    false,
    "main.tsx must remove mount timer-based bulk study prefetch",
  );
  assert.ok(
    dockConfigSrc.includes("export function prefetchRouteChunk("),
    "shell/dock-config.ts must export deduplicated prefetchRouteChunk helper",
  );
  assert.ok(
    floatingDockSrc.includes("prefetchRouteChunk(") && floatingDockSrc.includes("onPointerEnter"),
    "FloatingGlassDock must prefetch targeted route only on hover/focus intent",
  );
  assert.ok(
    spatialDockSrc.includes("prefetchRouteChunk(") && spatialDockSrc.includes("onPointerEnter"),
    "SpatialDock must prefetch targeted route only on hover/focus intent",
  );

  for (const [locale, expectedRetry] of [
    ["vi", "Thử lại"],
    ["en", "Retry"],
    ["zh", "重试"],
  ] as const) {
    const html = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeCtx(locale) },
        React.createElement(GrammarHubView, {
          points: [],
          selectedPoint: null,
          locale,
          loading: false,
          error: "Connection Failed",
          onSelectPoint: () => {},
          onOpenLesson: () => {},
        }),
      ),
    );
    const alertMatches = html.match(/role="alert"/g) ?? [];
    assert.equal(
      alertMatches.length,
      1,
      `GrammarHubView (${locale}) must render strictly 1 error alert, got ${alertMatches.length}`,
    );
    assert.ok(
      html.includes('data-testid="grammar-hub-retry"') && html.includes(expectedRetry),
      `GrammarHubView (${locale}) must include localized Retry button (${expectedRetry})`,
    );
  }
});

test("VA2-W1-03 (VID-29): #practice Vietnamese safety copy is natural and Basic 2D FloatingGlassDock matches SpatialDock popover parity with route auto-close", () => {
  const communitySrc = readFileSync(join(WEB_SRC, "community.tsx"), "utf8");
  const floatingDockSrc = readFileSync(join(WEB_SRC, "floating-dock.tsx"), "utf8");

  assert.equal(communitySrc.includes("ĐÓA"), false);
  assert.equal(communitySrc.includes("lồng tiếng"), false);
  assert.equal(communitySrc.includes("không ban tự động"), false);
  assert.ok(
    communitySrc.includes("không khóa tài khoản tự động"),
    "community.tsx must use clear natural Vietnamese safety copy",
  );
  assert.match(
    floatingDockSrc,
    /useEffect\(\(\)\s*=>\s*\{\s*setMenuOpen\(false\);\s*\},\s*\[page\]\)/,
    "FloatingGlassDock must auto-close popover on route change",
  );
  assert.ok(
    floatingDockSrc.includes("basic-popover-title"),
    "FloatingGlassDock must render consistent section heading matching SpatialDock",
  );
  assert.ok(
    floatingDockSrc.includes("basic-popover-user-row"),
    "FloatingGlassDock must render unified footer user/logout row without orphan left gaps",
  );

  const dockHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: makeCtx("vi") },
      React.createElement(FloatingGlassDock, {
        page: "practice",
        go: () => {},
        user: TEST_USER,
        onLogout: () => {},
        locale: "vi",
        onOpenLookup: () => {},
      }),
    ),
  );
  assert.ok(dockHtml.includes('data-testid="basic-floating-dock"'));
});

test("VA2-W1-04 (VID-30): #settings Light timezone button, Tra nhanh opt-in scope, localized sessions, and persistent GuidedTour dismissal", async () => {
  const tzHtml = renderToStaticMarkup(
    React.createElement(TimezoneSettings, { user: TEST_USER, locale: "vi" }),
  );
  assert.equal(
    tzHtml.includes("font-size:12px"),
    false,
    "Timezone save button must not force cramped 12px font size",
  );

  const lookupSrc = readFileSync(join(WEB_SRC, "global-lookup-palette.tsx"), "utf8");
  assert.ok(
    lookupSrc.includes("STUDY_LOOKUP_CONTAINER_SELECTOR"),
    "global-lookup-palette.tsx must scope selection lookup strictly to opt-in study/reading containers",
  );
  assert.ok(
    lookupSrc.includes(".settings-page-shell") && lookupSrc.includes(".admin-workspace"),
    "global-lookup-palette.tsx must explicitly exclude settings/history/practice/admin UI chrome",
  );

  const settingsSrc = readFileSync(join(WEB_SRC, "study", "settings-page.tsx"), "utf8");
  assert.equal(
    settingsSrc.includes('s.current ? "(Current)" : ""'),
    false,
    "settings-page.tsx must localize (Current) session badge across vi/en/zh",
  );
  assert.ok(
    settingsSrc.includes('data-testid="settings-sessions-refresh"') &&
      settingsSrc.includes("Làm mới"),
    "settings-page.tsx must use clear localized Refresh label instead of vague retry/Thêm",
  );

  const tourStateSrc = readFileSync(join(WEB_SRC, "tour-state.ts"), "utf8");
  const guidedTourSrc = readFileSync(join(WEB_SRC, "guided-tour.tsx"), "utf8");
  assert.ok(
    tourStateSrc.includes("export function dismissAllTours("),
    "tour-state.ts must export dismissAllTours helper",
  );
  assert.ok(
    guidedTourSrc.includes("dismissAllTours("),
    "guided-tour.tsx must call dismissAllTours when user dismisses tour",
  );
  const dismissedResult = evaluateTourTrigger(
    {
      completedWelcome: true,
      dismissed: true,
      visitedRoutes: ["home"],
      lastActiveAt: 1_700_000_000_000,
    } as Parameters<typeof evaluateTourTrigger>[0],
    "settings",
    1_700_000_060_000,
  );
  assert.equal(dismissedResult, null, "Dismissed GuidedTour must never re-open on other routes");
});

test("VA2-W1-05 (VID-31): #grammar 2D caps grid at 3 columns, wraps formulas without h-scroll, and mode-switch toast clears 72 mẫu badge", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const layoutCss = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");

  assert.match(
    polishCss,
    /\.grammar-hub-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s,
    "Desktop .grammar-hub-grid must cap at 3 balanced columns",
  );
  assert.match(
    polishCss,
    /\.grammar-hub-card-formula\s*\{[^}]*white-space:\s*normal[^}]*overflow-wrap:\s*anywhere/s,
    ".grammar-hub-card-formula must wrap cleanly without horizontal scrollbars",
  );
  assert.match(
    layoutCss,
    /\.app-shell\s+\.workspace\s*>\s*\.presentation-recovery-notice[\s\S]*?bottom:\s*24px\s*!important;[\s\S]*?left:\s*16px\s*!important;/,
    "Desktop mode-switch toast must sit bottom-left clear of #grammar 72 mẫu count badge",
  );
});

test("VA2-W1-06 (4A Blockers): features unlocked by default, vi hidden from study pickers, #home grammar syncs ZH, #admin observations enabled, #courses & #rankings aligned", () => {
  const mem = {
    getItem: () => null,
    setItem: () => {},
  };
  assert.equal(readOnboardingMode("new-user", mem), "standard");
  assert.equal(
    isBeginnerDisclosureActive({ onboardingMode: "zero_start", completedZeroStartLessons: 0 }),
    false,
  );
  const vis = disclosureVisibility({ onboardingMode: "zero_start", completedZeroStartLessons: 0 });
  assert.equal(vis.beginnerOnly, false);
  assert.equal(vis.showUnlockAllButton, false);
  assert.equal(vis.showMockExams, true);
  assert.equal(vis.showEloArena, true);
  assert.equal(vis.hiddenRoutes.size, 0);

  for (const rel of [
    "floating-dock.tsx",
    "spatial-dock.tsx",
    "library.tsx",
    "main.tsx",
    join("study", "catalog-page.tsx"),
    join("study", "dashboard-page.tsx"),
  ]) {
    const src = readFileSync(join(WEB_SRC, rel), "utf8");
    assert.equal(
      src.includes("unlockAllFeaturesLabel"),
      false,
      `${rel} must remove obsolete unlockAllFeaturesLabel gate`,
    );
  }

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const spatialSrc = readFileSync(join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const catalogSrc = readFileSync(join(WEB_SRC, "study", "catalog-page.tsx"), "utf8");
  const mockSrc = readFileSync(join(WEB_SRC, "mock-exams.tsx"), "utf8");
  const wizardSrc = readFileSync(join(WEB_SRC, "onboarding-wizard.tsx"), "utf8");

  const mainLearnStart = mainSrc.indexOf('id="learning-language-select"');
  const mainLearnBlock = mainSrc.slice(mainLearnStart, mainSrc.indexOf("</select>", mainLearnStart));
  assert.equal(mainLearnBlock.includes('value="vi"'), false, "main.tsx study picker must hide vi");
  assert.ok(mainSrc.includes('<option value="vi">Tiếng Việt</option>'), "main.tsx UI locale picker must preserve vi");

  const spLearnStart = spatialSrc.indexOf('id="spatial-learning-language-select"');
  const spLearnBlock = spatialSrc.slice(spLearnStart, spatialSrc.indexOf("</select>", spLearnStart));
  assert.equal(spLearnBlock.includes('value="vi"'), false, "spatial-world.tsx study picker must hide vi");
  const spUiStart = spatialSrc.indexOf('id="spatial-ui-locale-select"');
  const spUiBlock = spatialSrc.slice(spUiStart, spatialSrc.indexOf("</select>", spUiStart));
  assert.ok(spUiBlock.includes('value="vi"'), "spatial-world.tsx UI locale picker must preserve vi");

  assert.ok(
    catalogSrc.includes('course.language !== "vi"'),
    "catalog-page.tsx must hide pending vi courses from study picker",
  );
  assert.equal(
    mockSrc.includes('<option value="vi">'),
    false,
    "mock-exams.tsx study language filter must hide pending vi",
  );
  assert.equal(
    wizardSrc.includes('["en", "zh", "vi"]'),
    false,
    "onboarding-wizard.tsx target language picker must hide pending vi",
  );

  const dashboardSrc = readFileSync(join(WEB_SRC, "study", "dashboard-page.tsx"), "utf8");
  assert.ok(
    dashboardSrc.includes("res.items[0]!.language === grammarLang") ||
      dashboardSrc.includes("enrollment?.language === lang"),
    "dashboard-page.tsx must ensure #home grammar preview matches activeCourseLanguage (ZH vs EN)",
  );

  const serveCombinedSrc = readFileSync(join(ROOT, "scripts", "serve-combined.ts"), "utf8");
  assert.ok(
    serveCombinedSrc.includes('env.EXAM_OBSERVATIONS_ENABLED !== "0"') &&
      serveCombinedSrc.includes("examObservations: { enabled: examObservationsEnabled }"),
    "serve-combined.ts must enable examObservations by default so #admin exam-reviews returns 200",
  );

  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  assert.match(
    polishCss,
    /\.ranking-focus-toolbar\s+\.ranking-toolbar-controls\s*\{[^}]*margin-left:\s*auto\s*!important;/s,
    "#rankings Ẩn danh control must align to the right toolbar group",
  );
  assert.match(
    polishCss,
    /\.mastery-path-header\s*\{[^}]*display:\s*flex/s,
    "#courses mastery path header must declare clean non-overlapping flex layout",
  );
});
