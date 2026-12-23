import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { PresentationPicker } from "../apps/web/src/presentation-picker.js";
import { ThemePicker } from "../apps/web/src/theme-picker.js";

Object.assign(globalThis, { React });

const REPO_ROOT = process.cwd();
const WORKSPACE_ROOT = path.resolve(REPO_ROOT, "../..");
const WEB_SRC = path.join(REPO_ROOT, "apps", "web", "src");

function makeContext(overrides: Partial<AppContextValue> = {}): AppContextValue {
  return {
    locale: "en",
    t: (k) => k,
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      email: "learner@polyglot.local",
      name: "Test Learner",
      role: "learner",
    } as any,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 1,
    presentationMode: "cinematic",
    activeCourseLanguage: "en",
    streakDays: 3,
    ...overrides,
  };
}

test("ICON-UI-01: Permanent Icon-First, Zero-Text-Bloat UI Design rule exists in all project rule files", () => {
  const ruleFiles = [
    path.join(WORKSPACE_ROOT, ".agent", "rules", "ui-coordination.md"),
    path.join(WORKSPACE_ROOT, "AGENTS.md"),
    path.join(REPO_ROOT, "AGENTS.md"),
  ];

  for (const file of ruleFiles) {
    assert.ok(fs.existsSync(file), `Missing rule file: ${file}`);
    const content = fs.readFileSync(file, "utf8");
    assert.ok(
      content.includes("Icon-First, Zero-Text-Bloat UI Design"),
      `${file} must define Icon-First, Zero-Text-Bloat UI Design`,
    );
    assert.ok(content.includes("aria-label"), `${file} must require aria-label`);
    assert.ok(content.includes("title"), `${file} must require title/tooltip`);
    assert.ok(
      content.includes("vi") && content.includes("en") && content.includes("zh"),
      `${file} must require vi/en/zh localization`,
    );
  }
});

test("ICON-UI-02: Header controls render icon-only in SSR with localized aria-label and title across vi/en/zh", async () => {
  const portalUrl = new URL("../apps/web/src/spatial-portal.tsx", import.meta.url).href;
  const audioUrl = new URL("../apps/web/src/spatial-audio-toggle.tsx", import.meta.url).href;
  const { SpatialPortalButton } = await import(portalUrl);
  const { SpatialAudioToggle } = await import(audioUrl);

  for (const locale of ["vi", "en", "zh"] as const) {
    const presIconHtml = renderToStaticMarkup(
      React.createElement(PresentationPicker, {
        locale,
        mode: "cinematic",
        onChange: () => {},
        iconOnly: true,
      }),
    );
    assert.ok(presIconHtml.includes("header-icon-btn"));
    assert.ok(presIconHtml.includes("data-presentation-picker"));
    assert.match(presIconHtml, /<button[^>]+title="[^"]+"/);
    assert.match(presIconHtml, /<svg[^>]+width="18"[^>]+height="18"/);

    const presDefaultHtml = renderToStaticMarkup(
      React.createElement(PresentationPicker, {
        locale,
        mode: "basic",
        onChange: () => {},
      }),
    );
    assert.equal(presDefaultHtml.includes("header-icon-btn"), false);
    assert.ok(presDefaultHtml.includes("presentation-toggle-pill"));

    const themeHtml = renderToStaticMarkup(
      React.createElement(ThemePicker, {
        locale,
        mode: "dark",
        onChange: () => {},
      }),
    );
    assert.ok(themeHtml.includes("data-theme-picker"));
    assert.match(themeHtml, /<svg[^>]+width="18"[^>]+height="18"/);
    assert.match(themeHtml, /aria-label="[^"]+"/);
    assert.match(themeHtml, /title="[^"]+"/);

    const portalHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext({ locale, presentationMode: "cinematic" }) },
        React.createElement(SpatialPortalButton),
      ),
    );
    assert.ok(portalHtml.includes("spatial-portal-btn"));
    assert.ok(portalHtml.includes("header-icon-btn"));
    assert.equal(portalHtml.includes("picker-text"), false, "SpatialPortalButton must be icon-only");
    assert.match(portalHtml, /aria-label="[^"]+"/);
    assert.match(portalHtml, /title="[^"]+"/);

    const audioHtml = renderToStaticMarkup(
      React.createElement(SpatialAudioToggle, {
        locale,
        presentationMode: "cinematic",
      }),
    );
    assert.ok(audioHtml.includes("spatial-audio-btn"));
    assert.ok(audioHtml.includes("header-icon-btn"));
    assert.equal(audioHtml.includes("picker-text"), false, "SpatialAudioToggle must be icon-only");
    assert.match(audioHtml, /aria-label="[^"]+"/);
    assert.match(audioHtml, /title="[^"]+"/);
    assert.match(audioHtml, /aria-pressed="/);
  }
});

test("ICON-UI-03: Top headers in main.tsx and spatial-world.tsx remove redundant text tags while preserving test contracts", () => {
  const mainTsx = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  const spatialWorldTsx = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");

  // Redundant text labels removed from headers
  assert.equal(mainTsx.includes("picker-kind-tag"), false, "main.tsx must not render picker-kind-tag");
  assert.equal(spatialWorldTsx.includes("picker-kind-tag"), false, "spatial-world.tsx must not render picker-kind-tag");
  assert.equal(spatialWorldTsx.includes("spatial-glint-badge"), false, "spatial-world.tsx must not render EARTH 3D badge");
  assert.equal(spatialWorldTsx.includes("user-name-text"), false, "spatial-world.tsx must not render inline user-name-text in header");
  assert.equal(spatialWorldTsx.includes('<span>{t("login")}</span>'), false, "spatial-world.tsx guest auth button must be icon-only");

  // Preserved required E2E/contract hooks
  assert.ok(mainTsx.includes('data-testid="learning-language-select"'));
  assert.ok(mainTsx.includes('aria-label="Ngôn ngữ giao diện"'));
  assert.ok(mainTsx.includes('data-testid="sidebar-toggle-btn"'));
  assert.ok(spatialWorldTsx.includes('data-testid="learning-language-select"'));
  assert.ok(spatialWorldTsx.includes('aria-label="Ngôn ngữ giao diện"'));
  assert.ok(spatialWorldTsx.includes('data-testid="spatial-motion-toggle"'));

  // Multilingual labels on sidebar toggle and 3D motion toggle
  assert.ok(mainTsx.includes("Collapse navigation sidebar"));
  assert.ok(mainTsx.includes("收起导航栏"));
  assert.ok(spatialWorldTsx.includes("暂停 3D 旋转"));
  assert.ok(spatialWorldTsx.includes("Pause 3D motion"));

  // Uniform CSS icon-select-control & base-select picker restoration
  assert.ok(polishCss.includes(".icon-select-control"));
  assert.ok(polishCss.includes(".icon-select-control select::picker-icon"));
  assert.ok(polishCss.includes(".icon-select-control select::picker(select)"));
  assert.ok(polishCss.includes("text-indent: 0 !important"));
  assert.ok(cinematicCss.includes(".spatial-hud-topbar :is(.header-icon-btn, .icon-select-control)"));

  // Safe webkit-backdrop-filter ordering check
  const badOrderRe = /^\s*backdrop-filter:[^\r\n]+\r?\n\s*-webkit-backdrop-filter:/m;
  assert.equal(badOrderRe.test(polishCss), false);
  assert.equal(badOrderRe.test(cinematicCss), false);
});
