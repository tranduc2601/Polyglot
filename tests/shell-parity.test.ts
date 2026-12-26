import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

(globalThis as unknown as { React: typeof React }).React = React;

const WEB_SRC = path.join(process.cwd(), "apps", "web", "src");

const TEST_USER = {
  id: "u-parity-1",
  email: "duc@polyglot.local",
  name: "duc",
  role: "learner" as const,
  uiLocale: "vi" as const,
  themeMode: "dark" as const,
  presentationMode: "cinematic" as const,
  timezone: "Asia/Ho_Chi_Minh",
  ageAssurance: "verified" as const,
  dateOfBirth: "2000-01-01",
};

test("SHELL-PARITY-01: UnifiedTopbar renders identical left and right slots in Basic and Cinematic modes across vi/en/zh", async () => {
  const { UnifiedTopbar } = (await import(
    new URL("../apps/web/src/shell/UnifiedTopbar.tsx", import.meta.url).href
  )) as { UnifiedTopbar: React.ComponentType<any> };

  for (const locale of ["vi", "en", "zh"] as const) {
    const basicHtml = renderToStaticMarkup(
      React.createElement(UnifiedTopbar, {
        className: "topbar dynamic-glass-bar",
        locale,
        activeCourseLanguage: "zh",
        streakDays: 7,
        themeMode: "dark",
        onChangeTheme: () => {},
        presentationMode: "basic",
        onChangePresentationMode: () => {},
        user: TEST_USER,
        onOpenProfile: () => {},
        learningSelectSlot: React.createElement("select", {
          "data-testid": "learning-language-select",
          defaultValue: "zh",
        }),
        localeSelectSlot: React.createElement("select", {
          "aria-label": "Ngôn ngữ giao diện",
          defaultValue: locale,
        }),
      }),
    );

    const spatialHtml = renderToStaticMarkup(
      React.createElement(UnifiedTopbar, {
        className: "spatial-hud-topbar",
        locale,
        activeCourseLanguage: "zh",
        streakDays: 7,
        themeMode: "dark",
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
          defaultValue: locale,
        }),
      }),
    );

    for (const html of [basicHtml, spatialHtml]) {
      assert.ok(html.includes('data-testid="unified-topbar"'));
      assert.ok(html.includes("unified-topbar-left"));
      assert.ok(html.includes("unified-topbar-controls"));
      assert.ok(html.includes('data-testid="learning-language-select"'));
      assert.ok(html.includes('data-testid="header-streak-indicator"'));
      assert.ok(html.includes("7"));
      assert.ok(html.includes('aria-label="Ngôn ngữ giao diện"'));
      assert.ok(html.includes("data-theme-picker"));
      assert.ok(html.includes("data-presentation-picker"));
      assert.ok(html.includes('data-testid="shell-audio-toggle"'));
      assert.ok(html.includes('data-testid="topbar-account-btn"'));
      assert.ok(html.includes(">DU<"));

      const idxLocale = html.indexOf("locale-picker");
      const idxTheme = html.indexOf("data-theme-picker");
      const idxPres = html.indexOf("data-presentation-picker");
      const idxAudio = html.indexOf('data-testid="shell-audio-toggle"');
      const idxAccount = html.indexOf('data-testid="topbar-account-btn"');
      assert.ok(
        idxLocale < idxTheme &&
          idxTheme < idxPres &&
          idxPres < idxAudio &&
          idxAudio < idxAccount,
      );

      const idxLeftEnd = html.indexOf("unified-topbar-controls");
      const idxLearn = html.indexOf("learning-lang-picker");
      const idxStreak = html.indexOf("header-streak-indicator");
      assert.ok(idxLearn < idxStreak && idxStreak < idxLeftEnd);
    }
  }
});

test("SHELL-PARITY-02: Both main.tsx and spatial-world.tsx use UnifiedTopbar and docks share dock-config with 20px icons", async () => {
  const dockConfig = (await import(
    new URL("../apps/web/src/shell/dock-config.ts", import.meta.url).href
  )) as {
    SHELL_DOCK_ICON_SIZE: number;
    SHELL_POPOVER_ICON_SIZE: number;
    SHELL_MENU_ICON: unknown;
    SHELL_PRIMARY_DOCK_ITEMS: readonly unknown[];
    SHELL_SECONDARY_DOCK_ITEMS: readonly unknown[];
  };
  const { FloatingGlassDock } = (await import(
    new URL("../apps/web/src/floating-dock.tsx", import.meta.url).href
  )) as { FloatingGlassDock: React.ComponentType<any> };
  const { SpatialDock } = (await import(
    new URL("../apps/web/src/spatial-dock.tsx", import.meta.url).href
  )) as { SpatialDock: React.ComponentType<any> };

  assert.equal(dockConfig.SHELL_DOCK_ICON_SIZE, 20);
  assert.equal(dockConfig.SHELL_POPOVER_ICON_SIZE, 20);
  assert.equal(dockConfig.SHELL_PRIMARY_DOCK_ITEMS.length, 5);
  assert.equal(dockConfig.SHELL_SECONDARY_DOCK_ITEMS.length, 4);
  assert.ok(dockConfig.SHELL_MENU_ICON);

  const mainTsx = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");
  const spatialWorldTsx = fs.readFileSync(
    path.join(WEB_SRC, "spatial-world.tsx"),
    "utf8",
  );
  const spatialDockTsx = fs.readFileSync(
    path.join(WEB_SRC, "spatial-dock.tsx"),
    "utf8",
  );
  const floatingDockTsx = fs.readFileSync(
    path.join(WEB_SRC, "floating-dock.tsx"),
    "utf8",
  );

  assert.ok(mainTsx.includes("<UnifiedTopbar"));
  assert.ok(spatialWorldTsx.includes("<UnifiedTopbar"));
  assert.ok(spatialDockTsx.includes("./shell/dock-config.js"));
  assert.ok(floatingDockTsx.includes("./shell/dock-config.js"));
  assert.match(spatialDockTsx, /<nav[\s\S]*?ref=\{widgetRef\}/);
  assert.ok(spatialDockTsx.includes("widgetRef.current?.contains("));

  const basicDockHtml = renderToStaticMarkup(
    React.createElement(FloatingGlassDock, {
      page: "home",
      go: () => {},
      user: TEST_USER,
      onLogout: () => {},
      locale: "vi",
      onOpenLookup: () => {},
    }),
  );
  const spatialDockHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "home",
      go: () => {},
      user: TEST_USER,
      locale: "vi",
      presentationMode: "cinematic",
    }),
  );
  const spatialCoursesDockHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "courses",
      go: () => {},
      user: TEST_USER,
      locale: "vi",
      presentationMode: "cinematic",
    }),
  );

  assert.match(basicDockHtml, /width="20"[^>]+height="20"/);
  assert.match(spatialDockHtml, /width="20"[^>]+height="20"/);
  assert.match(spatialCoursesDockHtml, /width="20"[^>]+height="20"/);

  for (const dockHtml of [spatialDockHtml, spatialCoursesDockHtml]) {
    const pillSection = dockHtml.slice(dockHtml.indexOf('data-testid="spatial-control-pill"'));
    assert.equal((pillSection.match(/class="spatial-dock-tab/g) ?? []).length, 5);
    assert.ok(pillSection.includes("spatial-dock-divider"));
    assert.ok(pillSection.includes("celestial-moon-button"));
    assert.ok(pillSection.includes('aria-current="page"'));
  }
  assert.ok(spatialCoursesDockHtml.includes("is-subroute"));
});

test("SHELL-PARITY-03: CSS keeps bottom-center dock on sub-routes, hides spatial dock text visually, and enforces sizing targets", () => {
  const cinematicCss = fs.readFileSync(
    path.join(WEB_SRC, "cinematic.css"),
    "utf8",
  );
  const polishCss = fs.readFileSync(
    path.join(WEB_SRC, "impeccable-polish.css"),
    "utf8",
  );

  assert.ok(
    cinematicCss.includes(
      ':root[data-presentation-mode="cinematic"] .celestial-moon-widget.is-subroute',
    ),
  );
  assert.ok(
    cinematicCss.includes(
      "html .celestial-moon-widget.is-subroute { left: 0; right: 0; margin-inline: auto;",
    ),
  );
  assert.ok(
    cinematicCss.includes(
      ':root[data-presentation-mode="cinematic"] .celestial-moon-widget .spatial-control-pill .celestial-moon-button > span',
    ),
  );
  assert.ok(polishCss.includes(".unified-topbar.topbar.dynamic-glass-bar"));
  assert.ok(polishCss.includes("width: 38px !important;"));
  assert.ok(polishCss.includes("width: 36px !important;"));
});
