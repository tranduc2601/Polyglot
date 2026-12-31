import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import {
  LIQUID_GLASS_SELECTOR,
  resolveVariant,
} from "../apps/web/src/liquid-glass.js";

(globalThis as unknown as { React: typeof React }).React = React;

const ROOT = process.cwd();
const readSrc = (rel: string) =>
  fs.readFileSync(path.join(ROOT, "apps/web/src", rel), "utf8");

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
    presentationMode: "basic",
    activeCourseLanguage: "en",
    streakDays: 3,
    ...overrides,
  };
}

test("WAVE7-01: Cinematic 3D topbar limits quick routes to 5, preserves spatial portal, and includes Pet route in SpatialDock", () => {
  const mainTsx = readSrc("main.tsx");
  assert.match(mainTsx, /CINEMATIC_TOPBAR_ROUTES\s*=\s*new Set\(\[\s*"home",\s*"courses",\s*"grammar",\s*"pet",\s*"library",\s*"rankings",?\s*\]\)/s);
  assert.match(mainTsx, /case\s+"pet":\s*content\s*=\s*<PetCompanionPage\s+key=\{user\.id\}\s*\/>/s);
  assert.match(mainTsx, /PawPrint/);
  assert.match(mainTsx, /spatial-portal-btn|SpatialPortalButton/);

  const dockTsx = readSrc("spatial-dock.tsx");
  const dockConfig = readSrc("shell/dock-config.ts");
  assert.match(dockConfig, /SHELL_SECONDARY_DOCK_ITEMS[^;]*\["pet",\s*"pet",\s*PawPrintIcon\]/s);
  assert.match(dockTsx, /from\s+"\.\/shell\/dock-config\.js"/);
  assert.match(dockTsx, /SHELL_POPOVER_SECONDARY_ITEMS/);
  assert.match(dockTsx, /route\s*===\s*"pet"\s*\?\s*PawPrint\s*:\s*Icon/);
  assert.match(dockTsx, /spatial-control-pill/);
});

test("WAVE7-02: Pet, Workshop, Study, Library follow craft-floor and anti-clutter constraints", () => {
  const petTsx = readSrc("pet.tsx");
  const pet3dTsx = readSrc("pet-companion-3d.tsx");
  const studyTsx = readSrc("study.tsx");
  const workshopTsx = readSrc("workshop.tsx");
  const libraryTsx = readSrc("library.tsx");
  const cinematicCss = readSrc("cinematic.css");
  const learningToolsCss = readSrc("learning-tools.css");

  for (const [file, content] of [
    ["pet.tsx", petTsx],
    ["pet-companion-3d.tsx", pet3dTsx],
    ["study.tsx", studyTsx],
  ] as const) {
    assert.equal(content.includes("THREE.Clock"), false, `${file} must not use THREE.Clock`);
    assert.equal(/#F59E0B|#D97706|#FBBF24|#FCD34D/i.test(content), false, `${file} must not contain amber hexes`);
    assert.equal(content.includes("✓"), false, `${file} must not contain raw checkmark glyph`);
  }

  // Preserved testids in DirectActionDeck + new Wave B hooks
  for (const id of [
    "primary-hero-cta",
    "streak-pill",
    "enrollment-focus-selector",
    "focus-pill-",
    "deck-recommendations-banner",
    "dashboard-pet-chip",
    "lesson-search-input",
  ]) {
    assert.ok(studyTsx.includes(id), `study.tsx missing required token ${id}`);
  }
  assert.equal(studyTsx.includes("focus-desc-callout"), false, "Decluttered hero deck removes redundant focus-desc-callout");

  assert.match(workshopTsx, /\/pet\/activity/);
  assert.match(workshopTsx, /writing_sprint/);
  assert.match(libraryTsx, /expandMultilingualQuery/);

  // Liquid Glass registration & CSS safety
  assert.ok(LIQUID_GLASS_SELECTOR.includes(".pet-stage-card"));
  assert.ok(LIQUID_GLASS_SELECTOR.includes(".pet-mission-card"));
  assert.ok(cinematicCss.includes(".pet-stage-card"));
  assert.ok(cinematicCss.includes(".pet-mission-card"));
  assert.equal(learningToolsCss.includes("--surface-2"), false, "learning-tools.css must not use undefined --surface-2");
  assert.ok(learningToolsCss.includes(".modal-backdrop"));
  assert.ok(learningToolsCss.includes(".modal-panel"));
  assert.ok(learningToolsCss.includes(".pet-modal-close"));
  assert.ok(studyTsx.includes("lesson-search-hit-cta"));
  assert.equal(/#F59E0B|#D97706|#FBBF24|#FCD34D/i.test(learningToolsCss), false);
  assert.equal(/border-left:\s*[3-9]px\s+solid/i.test(learningToolsCss), false);
});

test("WAVE7-03: liquid-glass variant resolver and SSR markup for PetCompanionPage & Catalog lesson search render cleanly", async () => {
  const petUrl = new URL("../apps/web/src/pet.tsx", import.meta.url).href;
  const studyUrl = new URL("../apps/web/src/study.tsx", import.meta.url).href;
  const { PetCompanionPage } = await import(petUrl);
  const { Catalog } = await import(studyUrl);

  const stageEl = {
    tagName: "DIV",
    getAttribute: () => null,
    classList: { contains: (c: string) => c === "pet-stage-card" },
  } as unknown as Element;
  const missionEl = {
    tagName: "ARTICLE",
    getAttribute: () => null,
    classList: { contains: (c: string) => c === "pet-mission-card" },
  } as unknown as Element;

  assert.equal(resolveVariant(stageEl), "slab");
  assert.equal(resolveVariant(missionEl), "card");

  for (const locale of ["vi", "en", "zh"] as const) {
    const petHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext({ locale }) },
        React.createElement(PetCompanionPage),
      ),
    );
    assert.ok(petHtml.includes("pet-page"));

    const catalogHtml = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext({ locale }) },
        React.createElement(Catalog),
      ),
    );
    assert.ok(catalogHtml.includes('data-testid="lesson-search-input"'));
  }
});
