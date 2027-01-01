import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale, PresentationMode, User } from "../packages/contracts/index.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";

(globalThis as unknown as { React: typeof React }).React = React;

const ROOT = process.cwd();
const WEB_SRC = path.join(ROOT, "apps", "web", "src");

const BANNED_WARM_RE = new RegExp(
  [
    "\\bamb",
    "er\\b|#f59e",
    "0b|#d977",
    "06|#fbbf",
    "24|#fcd3",
    "4d|#ea58",
    "0c|#f973",
    "16|#fb92",
    "3c|#b453",
    "09|#9240",
    "0e",
  ].join(""),
  "i",
);

function makeUser(role: "learner" | "admin" = "learner"): User {
  return {
    id: "u_reg_catalog",
    email: "reg@polyglot.local",
    name: "Regression Learner",
    role,
    uiLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    ianaTimezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "verified",
    dateOfBirth: "1998-05-12",
    themeMode: "dark",
    presentationMode: "cinematic",
  } as unknown as User;
}

function makeCtx(locale: Locale = "vi", presentationMode: PresentationMode = "basic", role: "learner" | "admin" = "learner"): AppContextValue {
  return {
    locale,
    t: (k) => String(k),
    user: makeUser(role),
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    presentationMode,
    activeCourseLanguage: "en",
    streakDays: 5,
    themeMode: "dark",
    changeTheme: async () => {},
    changePresentationMode: async () => {},
  };
}

function assertAllFieldsHaveIdNameLabel(html: string, routeLabel: string) {
  const fields = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
  const seenIds = new Set<string>();
  for (const m of fields) {
    const tag = m[1]!;
    const attrs = m[2]!;
    if (/\btype="hidden"/i.test(attrs)) continue;
    const idMatch = attrs.match(/\bid="([^"]+)"/i);
    const nameMatch = attrs.match(/\bname="([^"]+)"/i);
    assert.ok(idMatch?.[1], `${routeLabel}: <${tag}> missing id -> ${m[0]}`);
    assert.ok(nameMatch?.[1], `${routeLabel}: <${tag}> missing name -> ${m[0]}`);
    assert.equal(seenIds.has(idMatch[1]), false, `${routeLabel}: duplicate id "${idMatch[1]}"`);
    seenIds.add(idMatch[1]);
    const esc = idMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const explicitLabel = new RegExp(`<label\\b[^>]*\\bfor="${esc}"`, "i");
    assert.ok(
      explicitLabel.test(html),
      `${routeLabel}: <${tag} id="${idMatch[1]}"> missing associated <label for>`,
    );
  }
  const strayLabelRe = /<label\b(?![^>]*\bfor=")([^>]*)>([\s\S]*?)<\/label>/gi;
  for (const m of html.matchAll(strayLabelRe)) {
    const body = m[2] ?? "";
    assert.ok(
      /<(input|select|textarea)\b/i.test(body),
      `${routeLabel}: <label> without htmlFor wraps no form control -> ${m[0].slice(0, 120)}`,
    );
  }
}

test("REG-01: light-pull-cord-btn is excluded from cinematic volumetric button rules and specificity-theme-repair hover/focus frames", () => {
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");
  const repairCss = fs.readFileSync(path.join(WEB_SRC, "specificity-theme-repair.css"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");

  const volumetricMatches = [
    ...cinematicCss.matchAll(/html\[data-presentation-mode="cinematic"\]\s+\.workspace\s+button:not\([^\n{]+/g),
  ];
  assert.ok(volumetricMatches.length >= 3, "Expected volumetric cinematic button selectors");
  for (const m of volumetricMatches) {
    assert.ok(
      m[0].includes(":not(.light-pull-cord-btn)"),
      `Cinematic volumetric button selector must exclude .light-pull-cord-btn: ${m[0]}`,
    );
  }

  assert.ok(
    repairCss.includes(":not(.light-pull-cord-btn)"),
    "specificity-theme-repair.css must exclude .light-pull-cord-btn from button hover/focus rings",
  );
  assert.ok(
    polishCss.includes("button.light-pull-cord-btn:focus-visible .light-pull-cord-svg"),
    "impeccable-polish.css must move keyboard focus feedback onto .light-pull-cord-svg drop-shadow",
  );
});

test("REG-02: single canonical 3D Auth route with zero duplicate spatial-auth-modal Auth inside SpatialWorld", () => {
  const spatialWorldSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");

  assert.equal(
    spatialWorldSrc.includes("spatial-auth-modal-overlay"),
    false,
    "SpatialWorld must not render a duplicate spatial-auth-modal-overlay",
  );
  assert.equal(
    spatialWorldSrc.includes("<Auth"),
    false,
    "SpatialWorld must not render a second divergent <Auth /> form on #home",
  );
  assert.ok(
    mainSrc.includes("Boolean(user)") && mainSrc.includes('variant="auth"'),
    "main.tsx must reserve SpatialWorld for authenticated #home while keeping canonical variant=\"auth\"",
  );
});

test("REG-03: CinematicScene and createCinematicEarth expose continuous Earth rotation telemetry and fixed-canvas visibility resilience", () => {
  const sceneSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  const earthSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  const loopSrc = fs.readFileSync(path.join(WEB_SRC, "scene-loop.ts"), "utf8");

  assert.ok(
    sceneSrc.includes("dataset.earthRotationY"),
    "cinematic-scene.tsx must expose read-only dataset.earthRotationY telemetry for WebGL verification",
  );
  assert.ok(
    sceneSrc.includes("dataset.earthFrameCount"),
    "cinematic-scene.tsx must expose read-only dataset.earthFrameCount telemetry",
  );
  assert.ok(
    earthSrc.includes("getRotationY"),
    "createCinematicEarth must expose getRotationY() for rotation telemetry",
  );
  assert.ok(
    loopSrc.includes('position === "fixed"'),
    "scene-loop.ts must treat visible fixed-position canvases as intersecting",
  );
});

test("REG-04: 3D Auth uses compact content-hugging floating glass left card and removes auth-glass-chip and auth-cinematic-motto on canonical auth page", () => {
  const authCss = fs.readFileSync(path.join(WEB_SRC, "auth-experience.css"), "utf8");
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");

  assert.equal(
    mainSrc.includes("auth-cinematic-motto"),
    false,
    "main.tsx must remove small.auth-cinematic-motto from 3D Auth",
  );
  assert.ok(
    mainSrc.includes("showGlassChip={false}"),
    "main.tsx must suppress div.auth-glass-chip on canonical AuthShowcase",
  );
  assert.ok(
    authCss.includes("data-auth-mode=\"cinematic\"") && authCss.includes("border-radius: 22px"),
    "auth-experience.css must style 3D auth left panel as compact rounded floating glass card",
  );
  const cinematicPanelIdx = authCss.indexOf(
    'html:root:root:root:root:root[data-presentation-mode="cinematic"] body .auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel {',
  );
  assert.ok(cinematicPanelIdx !== -1);
  const cinematicPanelBlock = authCss.slice(cinematicPanelIdx, authCss.indexOf("}", cinematicPanelIdx) + 1);
  assert.equal(
    cinematicPanelBlock.includes("min-height: 100dvh"),
    false,
    "3D Auth left card must not force min-height: 100dvh",
  );
});

test("REG-08: Rankings collapses controls into slim 2A toolbar, renders metallic SVG medals 1/2/3 without banned hexes, and labels all form controls", async () => {
  const { Rankings } = await import("../apps/web/src/community.js");
  const communitySrc = fs.readFileSync(path.join(WEB_SRC, "community.tsx"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const mediaCss = fs.readFileSync(path.join(WEB_SRC, "media-controls.css"), "utf8");

  assert.ok(communitySrc.includes("ranking-focus-toolbar"), "Rankings must use unified slim .ranking-focus-toolbar");
  assert.ok(communitySrc.includes("medal-svg-icon"), "Rankings Rank 1/2/3 must render crisp SVG medal icons");
  assert.equal(mediaCss.includes("rgba(251, 191, 36"), false, "media-controls.css must remove banned warm rgba");
  assert.equal(BANNED_WARM_RE.test(polishCss), false, "impeccable-polish.css must contain zero banned warm tokens");

  const html = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(Rankings)),
  );
  assertAllFieldsHaveIdNameLabel(html, "/#rankings");
});

test("REG-09: Practice stretches left and right cards to equal height, uses neutral archival anti-churn pill, and labels all form fields", async () => {
  const { Practice } = await import("../apps/web/src/community.js");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const communitySrc = fs.readFileSync(path.join(WEB_SRC, "community.tsx"), "utf8");

  assert.match(polishCss, /\.practice-layout\s*\{[^}]*align-items:\s*stretch/);
  assert.ok(communitySrc.includes("practice-anti-churn-pill"), "Practice must style anti-churn pill with neutral archival class");

  const html = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(Practice)),
  );
  assertAllFieldsHaveIdNameLabel(html, "/#practice");
});

test("REG-10 & REG-11: Library and Settings (including TimezoneSettings and VoiceProfilePicker) have zero missing id/name/label issues", async () => {
  const { Library } = await import("../apps/web/src/library.js");
  const { Settings } = await import("../apps/web/src/study/settings-page.js");
  const { TimezoneSettings } = await import("../apps/web/src/timezone-settings.js");
  const { VoiceProfilePicker } = await import("../apps/web/src/voice-profile-picker.js");

  const libHtml = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(Library)),
  );
  assert.equal(libHtml.includes("vault-ribbon-courses-btn"), false);
  assertAllFieldsHaveIdNameLabel(libHtml, "/#library");

  const settingsHtml = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi", "basic", "admin") }, React.createElement(Settings)),
  );
  assertAllFieldsHaveIdNameLabel(settingsHtml, "/#settings");

  const tzHtml = renderToStaticMarkup(
    React.createElement(TimezoneSettings, { user: makeUser(), locale: "vi" }),
  );
  assertAllFieldsHaveIdNameLabel(tzHtml, "TimezoneSettings");

  const voiceHtml = renderToStaticMarkup(
    React.createElement(VoiceProfilePicker, { locale: "vi" }),
  );
  assert.equal(voiceHtml.includes("<label"), false, "VoiceProfilePicker must not use <label> on non-form button groups");
});

test("REG-12 & REG-13: Courses, Workshop, Exams, Pet, and GlobalLookupPalette adopt 2A focus toolbar and label every form control", async () => {
  const { Catalog } = await import("../apps/web/src/study/catalog-page.js");
  const { Workshop } = await import("../apps/web/src/workshop.js");
  const { MockExamCatalog } = await import("../apps/web/src/mock-exams.js");
  const { GlobalLookupPalette } = await import("../apps/web/src/global-lookup-palette.js");
  const { PetCompanionPage } = await import("../apps/web/src/pet.js");

  const catalogSrc = fs.readFileSync(path.join(WEB_SRC, "study", "catalog-page.tsx"), "utf8");
  const mockSrc = fs.readFileSync(path.join(WEB_SRC, "mock-exams.tsx"), "utf8");
  assert.ok(catalogSrc.includes("focus-toolbar-bar"), "/#courses must adopt shared .focus-toolbar-bar");
  assert.ok(mockSrc.includes("focus-toolbar-bar"), "/#exams must adopt shared .focus-toolbar-bar");

  const coursesHtml = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(Catalog)),
  );
  assertAllFieldsHaveIdNameLabel(coursesHtml, "/#courses");

  const workshopHtml = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(Workshop)),
  );
  assertAllFieldsHaveIdNameLabel(workshopHtml, "/#workshop");

  const examsHtml = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(MockExamCatalog)),
  );
  assertAllFieldsHaveIdNameLabel(examsHtml, "/#exams");

  const lookupHtml = renderToStaticMarkup(
    React.createElement(GlobalLookupPalette, {
      locale: "vi",
      examMode: false,
      userId: "u_reg_catalog",
      onNavigate: () => {},
    }),
  );
  assertAllFieldsHaveIdNameLabel(lookupHtml, "GlobalLookupPalette");

  const petHtml = renderToStaticMarkup(
    React.createElement(AppContext.Provider, { value: makeCtx("vi") }, React.createElement(PetCompanionPage)),
  );
  assertAllFieldsHaveIdNameLabel(petHtml, "/#pet");
});

test("REG-14: authenticated #login/#signup redirects cleanly to #home and unknown routes render clean localized 404 card", async () => {
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");

  assert.ok(
    mainSrc.includes("export function resolveAuthenticatedRoute("),
    "main.tsx must export resolveAuthenticatedRoute helper",
  );
  assert.ok(
    mainSrc.includes('data-testid="route-not-found-card"'),
    "main.tsx must render clean .not-found-card with data-testid=route-not-found-card",
  );
  assert.ok(
    mainSrc.includes('data-testid="not-found-home-btn"'),
    "404 card must include action back to #home",
  );
  assert.ok(
    mainSrc.includes('data-testid="not-found-courses-btn"'),
    "404 card must include action to #courses",
  );
  assert.ok(polishCss.includes(".not-found-stage"), "impeccable-polish.css must style .not-found-stage");
  assert.ok(polishCss.includes(".not-found-card"), "impeccable-polish.css must style .not-found-card");
});

test("REG-15: single persistent 3D Earth WebGL canvas stays mounted across auth and #home with smooth camera framing", async () => {
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  const sceneSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  const spatialSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");

  assert.ok(
    cinematicCss.includes(':root[data-presentation-mode="cinematic"] .spatial-world-universe {\n  opacity: 1;\n  background: transparent !important;') ||
      cinematicCss.includes(':root[data-presentation-mode="cinematic"] .spatial-world-universe {\r\n  opacity: 1;\r\n  background: transparent !important;'),
    ".spatial-world-universe must stay transparent so the persistent 3D Earth canvas renders cleanly behind #home HUD",
  );

  assert.ok(
    mainSrc.includes('key="persistent-cinematic-earth"'),
    "main.tsx must render one persistent CinematicScene key across auth, #home, and sub-routes",
  );
  assert.equal(
    spatialSrc.includes("new WebGLRenderer("),
    false,
    "SpatialWorld must reuse the single persistent Earth canvas instead of creating a second WebGLRenderer",
  );
  assert.ok(
    sceneSrc.includes("dataset.earthInstanceId"),
    "cinematic-scene.tsx must expose read-only canvas.dataset.earthInstanceId",
  );
  assert.ok(
    sceneSrc.includes("dataset.earthFocusCountry"),
    "cinematic-scene.tsx must expose read-only canvas.dataset.earthFocusCountry",
  );
  assert.ok(
    sceneSrc.includes("dataset.earthAutoRotate"),
    "cinematic-scene.tsx must expose read-only canvas.dataset.earthAutoRotate",
  );

  const sceneMod = (await import("../apps/web/src/cinematic-scene.js")) as {
    getCinematicCameraFraming: (v: string) => { baseZ: number; lookAtX: number };
  };
  const authCam = sceneMod.getCinematicCameraFraming("auth");
  const spatialCam = sceneMod.getCinematicCameraFraming("spatial-home");
  assert.ok(
    spatialCam.baseZ < authCam.baseZ && spatialCam.baseZ >= 16.5,
    `spatial-home camera (${spatialCam.baseZ}) must smoothly zoom in from auth (${authCam.baseZ}) without clipping curvature`,
  );
  assert.equal(spatialCam.lookAtX, 0, "spatial-home camera must center symmetrically");
});

test("REG-16: minimal 2A 3D Auth centers left card without showcase cards, renders single guest link, and unifies 1-button theme toggle + LightPullCord", async () => {
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  const authCss = fs.readFileSync(path.join(WEB_SRC, "auth-experience.css"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const { UnifiedTopbar } = await import("../apps/web/src/shell/UnifiedTopbar.js");

  assert.ok(
    mainSrc.includes('presentationMode !== "cinematic" && (') && mainSrc.includes("<AuthShowcase"),
    "main.tsx must omit AuthShowcase overlay cards in 3D cinematic Auth while keeping 2D Book Auth untouched",
  );
  assert.ok(
    mainSrc.includes("onTryGuest={enterGuestMode}"),
    "main.tsx must pass onTryGuest to <Auth /> for inline 3D guest link",
  );
  assert.ok(
    mainSrc.includes("<LightPullCord"),
    "main.tsx must attach LightPullCord beneath AuthThemeToggle in 3D Auth top-right bar",
  );
  const authLayoutStart = authCss.indexOf(
    'html:root:root:root:root:root[data-presentation-mode="cinematic"] body .auth-layout[data-auth-mode="cinematic"] {',
  );
  assert.ok(authLayoutStart !== -1);
  const authLayoutBlock = authCss.slice(authLayoutStart, authCss.indexOf("}", authLayoutStart) + 1);
  assert.ok(
    authLayoutBlock.includes("align-items: center !important;"),
    "3D Auth grid must vertically center the compact left card",
  );
  assert.ok(
    polishCss.includes(".auth-panel-controls .theme-picker-cord-wrap > button.light-pull-cord-btn"),
    "impeccable-polish.css must enforce frameless pull cord inside .auth-panel-controls",
  );

  for (const locale of ["vi", "en", "zh"] as const) {
    for (const themeMode of ["light", "dark"] as const) {
      const html = renderToStaticMarkup(
        React.createElement(UnifiedTopbar, {
          className: "topbar dynamic-glass-bar",
          locale,
          activeCourseLanguage: "en",
          streakDays: 3,
          themeMode,
          onChangeTheme: () => {},
          presentationMode: "cinematic",
          onChangePresentationMode: () => {},
          user: makeUser(),
          learningSelectSlot: React.createElement("select", { "data-testid": "learning-language-select" }),
          localeSelectSlot: React.createElement("select", { "aria-label": "Ngôn ngữ giao diện" }),
        }),
      );
      assert.ok(html.includes('data-testid="unified-theme-toggle"'), "UnifiedTopbar must render single theme toggle");
      assert.equal(html.includes("theme-picker-segmented"), false, "UnifiedTopbar must not render 3-way segmented theme picker");
      assert.ok(
        html.includes(`data-theme-icon="${themeMode === "dark" ? "moon" : "sun"}"`),
        `UnifiedTopbar must render ${themeMode === "dark" ? "moon" : "sun"} icon in ${themeMode} mode`,
      );
      assert.ok(html.includes('data-testid="light-pull-cord"'), "UnifiedTopbar must render LightPullCord");
    }
  }
});

test("REG-17: 3A glowing beacons replace legacy 3D flags and 5A focuses country with hold-still mode", async () => {
  const earthSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  const spatialSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");

  assert.equal(spatialSrc.includes("createVietnamFlagCanvas"), false, "Legacy Vietnam 3D flag canvas must be removed");
  assert.equal(spatialSrc.includes("createChinaFlagCanvas"), false, "Legacy China 3D flag canvas must be removed");
  assert.equal(spatialSrc.includes("createUKFlagCanvas"), false, "Legacy UK 3D flag canvas must be removed");
  assert.equal(spatialSrc.includes("flagMat.onBeforeCompile"), false, "Legacy waving flag cloth shader must be removed");
  assert.ok(earthSrc.includes("export function latLngToXYZ("), "cinematic-earth.ts must export latLngToXYZ");
  assert.ok(earthSrc.includes("export const EARTH_BEACON_COUNTRIES"), "cinematic-earth.ts must export EARTH_BEACON_COUNTRIES");
  assert.ok(earthSrc.includes("beaconCountry"), "cinematic-earth.ts must wire beacon raycast metadata");
  assert.ok(spatialSrc.includes('data-testid="earth-beacon-tooltip"'), "SpatialWorld must render glass micro-label for hovered/focused beacon");
});

test("REG-18: 4A and VID-26 place spatial-course-toggle-pill inline to the right of bottom SpatialDock in a centered row", () => {
  const spatialSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");

  assert.ok(
    spatialSrc.includes("useState(false)"),
    "SpatialWorld must start with course capsule collapsed so bottom status pill and beacons are cleanly visible",
  );
  assert.ok(
    spatialSrc.includes('data-testid="spatial-bottom-inline-row"'),
    "SpatialWorld must wrap SpatialDock and course trigger pill in spatial-bottom-inline-row",
  );
  const pillIdx = cinematicCss.indexOf('html[data-presentation-mode="cinematic"] .spatial-course-toggle-pill {');
  assert.ok(pillIdx !== -1);
  const pillBlock = cinematicCss.slice(pillIdx, cinematicCss.indexOf("}", pillIdx) + 1);
  assert.ok(pillBlock.includes("top: auto !important;"), "spatial-course-toggle-pill must not float below topbar");
  assert.ok(pillBlock.includes("bottom: auto !important;"), "spatial-course-toggle-pill must sit inline in the bottom row");
  assert.ok(pillBlock.includes("height: 54px !important;"), "spatial-course-toggle-pill must match SpatialDock height");
});

test("REG-19: 3D Library hero header is borderless and transparent in Light and Dark matching 2D Basic", () => {
  const vaultCss = fs.readFileSync(path.join(WEB_SRC, "vault-route.css"), "utf8");
  const idx = vaultCss.indexOf(':root[data-presentation-mode="cinematic"][data-theme="light"] .vault-hero-header');
  assert.ok(idx !== -1);
  const block = vaultCss.slice(idx, vaultCss.indexOf("}", idx) + 1);
  assert.ok(block.includes("background: transparent !important;"), "3D Light .vault-hero-header must have transparent background");
  assert.ok(block.includes("border: 0 !important;"), "3D Light .vault-hero-header must have 0px border");
  assert.ok(block.includes("box-shadow: none !important;"), "3D Light .vault-hero-header must have no box-shadow");
  assert.equal(block.includes("rgba(250, 248, 244"), false, "3D Light .vault-hero-header must not have opaque white box");
});

test("REG-20: 3D Auth 1A upgrades panel to optical Liquid Glass with specular rim, single italic display h1, pill CTA badge, zero dead CSS, and untouched 2D Book Auth", async () => {
  const authCss = fs.readFileSync(path.join(WEB_SRC, "auth-experience.css"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");
  const authSrc = fs.readFileSync(path.join(WEB_SRC, "auth-form.tsx"), "utf8");
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  const { Auth } = await import("../apps/web/src/auth-form.js");

  const panelIdx = authCss.indexOf(
    'html:root:root:root:root:root[data-presentation-mode="cinematic"] body .auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel {',
  );
  assert.ok(panelIdx !== -1, "3D Auth panel block must exist");
  const panelBlock = authCss.slice(panelIdx, authCss.indexOf("}", panelIdx) + 1);
  assert.ok(panelBlock.includes("background-blend-mode: luminosity"), "3D Auth 1A panel must use luminance-blended optical glass");
  assert.ok(panelBlock.includes("-webkit-backdrop-filter:"), "3D Auth 1A panel must declare -webkit-backdrop-filter");
  assert.ok(panelBlock.includes("backdrop-filter:"), "3D Auth 1A panel must declare backdrop-filter");

  const rimSelector =
    'html:root:root:root:root:root[data-presentation-mode="cinematic"] body .auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel::before';
  const rimIdx = authCss.indexOf(rimSelector);
  assert.ok(rimIdx !== -1, "3D Auth 1A panel must declare specular ::before hairline rim");
  const rimBlock = authCss.slice(rimIdx, authCss.indexOf("}", rimIdx) + 1);
  assert.ok(rimBlock.includes("-webkit-mask-composite: xor"), "Specular rim must include -webkit-mask-composite: xor");
  assert.ok(rimBlock.includes("mask-composite: exclude"), "Specular rim must include mask-composite: exclude");

  assert.equal(authCss.includes(".auth-cinematic-motto"), false, "Obsolete .auth-cinematic-motto CSS must be removed");
  assert.equal(authCss.includes(".spatial-auth-modal-card"), false, "Obsolete .spatial-auth-modal-card CSS must be removed from auth-experience.css");
  assert.equal(cinematicCss.includes(".spatial-auth-modal-overlay"), false, "Obsolete .spatial-auth-modal-overlay CSS must be removed from cinematic.css");
  assert.equal(authCss.includes("fonts.googleapis.com") || authCss.includes("fonts.gstatic.com"), false, "Zero external font CDN URLs in auth-experience.css");
  assert.equal(authSrc.includes("fonts.googleapis.com") || mainSrc.includes("fonts.googleapis.com"), false, "Zero external font CDN URLs in TSX");

  const taglineIdx = authCss.indexOf(".auth-cinematic-tagline {");
  assert.ok(taglineIdx !== -1, "3D Auth tagline style must exist");
  const taglineBlock = authCss.slice(taglineIdx, authCss.indexOf("}", taglineIdx) + 1);
  assert.ok(taglineBlock.includes("font-style: italic"), "3D Auth 1A tagline must use italic display typography");
  assert.ok(mainSrc.includes('<h1 className="auth-cinematic-tagline">'), "main.tsx must promote 3D Auth tagline to semantic <h1>");

  const cinematicLoginHtml = renderToStaticMarkup(
    React.createElement(Auth, {
      locale: "vi",
      initialRegister: false,
      presentationMode: "cinematic",
      onUser: () => {},
    }),
  );
  assert.equal(cinematicLoginHtml.includes('class="auth-header"'), false, "3D Auth must omit duplicate .auth-header repeating tab label");
  assert.ok(cinematicLoginHtml.includes('class="auth-submit-badge"'), "3D Auth submit button must render integrated circular arrow badge");

  const basicLoginHtml = renderToStaticMarkup(
    React.createElement(Auth, {
      locale: "vi",
      initialRegister: false,
      presentationMode: "basic",
      onUser: () => {},
    }),
  );
  assert.ok(basicLoginHtml.includes('class="auth-header"'), "2D Book Auth must keep .auth-header untouched");
  assert.equal(basicLoginHtml.includes('class="auth-submit-badge"'), false, "2D Book Auth must keep submit button untouched");
});

test("REG-21: persistent 3D Earth reacts to Auth mode switch and input focus via lightweight scalar telemetry", () => {
  const earthSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  const sceneSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  const authSrc = fs.readFileSync(path.join(WEB_SRC, "auth-form.tsx"), "utf8");
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");

  assert.ok(earthSrc.includes("setAuthMode("), "cinematic-earth.ts must expose setAuthMode()");
  assert.ok(earthSrc.includes("setAuthInputFocused("), "cinematic-earth.ts must expose setAuthInputFocused()");
  assert.ok(earthSrc.includes("getTiltX("), "cinematic-earth.ts must expose getTiltX()");
  assert.ok(sceneSrc.includes("dataset.earthAuthMode"), "cinematic-scene.tsx must expose dataset.earthAuthMode");
  assert.ok(sceneSrc.includes("dataset.earthInputFocused"), "cinematic-scene.tsx must expose dataset.earthInputFocused");
  assert.ok(sceneSrc.includes("dataset.earthTiltX"), "cinematic-scene.tsx must expose dataset.earthTiltX");
  assert.ok(authSrc.includes("onInputFocusChange"), "auth-form.tsx must expose onInputFocusChange callback");
  assert.ok(mainSrc.includes("authInputFocused") && mainSrc.includes("authMode={"), "main.tsx must wire authMode and authInputFocused to persistent CinematicScene");
});

test("REG-22: 320x640 mobile rules eliminate 3D Auth overlap, 3D #home pill collision, and 3D Light #library button contrast loss", () => {
  const authCss = fs.readFileSync(path.join(WEB_SRC, "auth-experience.css"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");
  const vaultCss = fs.readFileSync(path.join(WEB_SRC, "vault-route.css"), "utf8");

  assert.ok(
    authCss.includes('@media (max-width: 480px)') &&
      authCss.includes('body .auth-layout[data-auth-mode="cinematic"] .auth-cinematic-guest-footer'),
    "auth-experience.css must include <=480px compact vertical spacing for 3D Auth guest footer clearance",
  );
  assert.ok(
    cinematicCss.includes('bottom: calc(132px + env(safe-area-inset-bottom))') &&
      cinematicCss.includes('.spatial-world-universe .global-assistant-dock .assistant-bubble'),
    "cinematic.css must separate 3D #home mobile pill cleanly above corner motion and assistant buttons",
  );
  const libBtnIdx = vaultCss.indexOf(':root[data-presentation-mode="cinematic"][data-theme="light"] .vault-hero-header .vault-ribbon-sync-btn');
  assert.ok(libBtnIdx !== -1, "vault-route.css must style 3D Light library unlock button with high-contrast light frosted chip");
  const libBtnBlock = vaultCss.slice(libBtnIdx, vaultCss.indexOf("}", libBtnIdx) + 1);
  assert.ok(libBtnBlock.includes("rgba(255, 255, 255, 0.88)"), "3D Light library hero button must use high-opacity frosted light fill");
  assert.ok(libBtnBlock.includes("#0F172A"), "3D Light library hero button must use dark ink text");
});
