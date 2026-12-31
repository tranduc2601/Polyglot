import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PET_MISSIONS, type PetSpecies, type PetStage } from "../packages/contracts/pet.js";
import { AppLoader } from "../apps/web/src/ui.js";
import { createPetMotionController } from "../apps/web/src/pet-3d-motion.js";

(globalThis as unknown as { React: typeof React }).React = React;

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

test("UX5-01: FloatingGlassDock renders pill navigation, 4 core tabs, Practice More popover trigger, and lookup integration", async () => {
  const { FloatingGlassDock } = (await import(
    new URL("../apps/web/src/floating-dock.tsx", import.meta.url).href
  )) as { FloatingGlassDock: React.ComponentType<any> };
  const html = renderToStaticMarkup(
    React.createElement(FloatingGlassDock, {
      page: "home",
      go: () => {},
      user: {
        id: "user-1",
        name: "Minh",
        email: "minh@example.com",
        role: "learner",
        uiLocale: "vi",
        themeMode: "light",
        presentationMode: "basic",
      } as any,
      onLogout: () => {},
      locale: "vi",
      onOpenLookup: () => {},
    }),
  );

  assert.ok(html.includes('data-testid="basic-floating-dock"'));
  assert.ok(html.includes("basic-floating-dock-pill"));
  assert.ok(html.includes('aria-current="page"'));
  assert.ok(html.includes("basic-dock-more-btn"));
  assert.ok(html.includes('aria-expanded="false"'));
});

test("UX5-02: AppLoader renders native indeterminate progress spinner and skeleton variants with accessible roles", () => {
  const fullscreenHtml = renderToStaticMarkup(
    React.createElement(AppLoader, {
      variant: "fullscreen",
      label: "Đang tải...",
    }),
  );
  assert.ok(fullscreenHtml.includes('data-testid="app-loader"'));
  assert.ok(fullscreenHtml.includes('role="status"'));
  assert.ok(fullscreenHtml.includes('aria-busy="true"'));
  assert.ok(fullscreenHtml.includes('<progress class="loading-spinner"'));
  assert.ok(fullscreenHtml.includes("Đang tải..."));
  assert.equal(fullscreenHtml.includes("app-loader-skeleton-grid"), false);

  const routeHtml = renderToStaticMarkup(
    React.createElement(AppLoader, {
      variant: "route",
      label: "Loading...",
    }),
  );
  assert.ok(routeHtml.includes("is-route"));
  assert.ok(routeHtml.includes("app-loader-skeleton-grid"));
  assert.ok(routeHtml.includes('<progress class="loading-spinner"'));
});

test("UX5-03: All canonical PET_MISSIONS map to actionable navigation or share handlers instead of dead status buttons", async () => {
  const { resolveMissionAction } = (await import(
    new URL("../apps/web/src/pet.tsx", import.meta.url).href
  )) as { resolveMissionAction: (id: string, locale: "vi" | "en" | "zh") => { kind: string; route?: string; label: string } };
  for (const mission of PET_MISSIONS) {
    for (const locale of ["vi", "en", "zh"] as const) {
      const action = resolveMissionAction(mission.id, locale);
      assert.ok(action.label.length >= 2, `Expected non-empty CTA label for ${mission.id} (${locale})`);
      if (action.kind === "route") {
        assert.ok(["courses", "workshop", "srs"].includes(action.route!), `Unexpected route ${action.route}`);
      }
    }
  }
  assert.equal(resolveMissionAction("daily_writing_sprint", "vi").kind, "route");
  assert.equal((resolveMissionAction("daily_writing_sprint", "vi") as { route: string }).route, "workshop");
  assert.equal(resolveMissionAction("daily_study_share", "en").kind, "share");

  const petSrc = readFileSync(join(WEB_SRC, "pet.tsx"), "utf8");
  assert.ok(petSrc.includes('data-testid={`mission-action-${mission.id}`}'));
  assert.ok(petSrc.includes("resolveMissionAction("));
});

test("UX5-04: main.tsx removes topbar-lookup-btn Ctrl+K clutter, keeps GlobalLookupPalette, uses View Transitions and FloatingGlassDock", () => {
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  assert.equal(mainTsx.includes("topbar-lookup-btn"), false);
  assert.equal(mainTsx.includes('<kbd className="topbar-kbd">Ctrl+K</kbd>'), false);
  assert.equal(mainTsx.includes('import "./cinematic.css"'), false);
  assert.ok(mainTsx.includes("GlobalLookupPalette"));
  assert.ok(mainTsx.includes("FloatingGlassDock"));
  assert.ok(mainTsx.includes("startViewTransition"));
  assert.ok(mainTsx.includes("route-stage-view"));
  assert.ok(mainTsx.includes("<AppLoader"));
});

test("UX5-05: 3D pet lighting and idle personality enrich vitality while keeping cursor head-look & reducedMotion invariants", () => {
  const stageSrc = readFileSync(join(WEB_SRC, "pet-3d-stage.ts"), "utf8");
  assert.ok(stageSrc.includes("frontFill"));
  assert.ok(stageSrc.includes("affectionTimer"));

  const shaderSrc = readFileSync(join(WEB_SRC, "pet-3d-shader.ts"), "utf8");
  assert.ok(shaderSrc.includes("Math.min(0.62"));

  const ctrl = createPetMotionController({
    species: "astra_fox",
    stage: "hatchling",
    mood: "thriving",
    tierIndex: 2,
  });
  let maxIdleRoll = 0;
  let maxIdleYaw = 0;
  for (let i = 0; i < 60; i++) {
    const out = ctrl.step(0.05, false);
    maxIdleRoll = Math.max(maxIdleRoll, Math.abs(out.transform.rotZ));
    maxIdleYaw = Math.max(maxIdleYaw, Math.abs(out.transform.rotY));
    assert.equal(Math.abs(out.uniforms.uHeadYaw) < 0.001, true);
  }
  assert.ok(maxIdleRoll > 0.02, `Expected organic idle roll > 0.02, got ${maxIdleRoll}`);
  assert.ok(maxIdleYaw > 0.02, `Expected organic idle glance yaw > 0.02, got ${maxIdleYaw}`);
});

test("UX5-06: Cinematic CSS exposes prominent 3D Earth across all routes and impeccable-polish obeys craft & vendor rules", () => {
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");

  assert.ok(cinematicCss.includes("opacity: 0.96;"));
  assert.ok(
    cinematicCss.includes(':root[data-presentation-mode="cinematic"][data-theme="light"] .cinematic-scene-container {\r\n  opacity: 1;') ||
      cinematicCss.includes(':root[data-presentation-mode="cinematic"][data-theme="light"] .cinematic-scene-container {\n  opacity: 1;'),
  );
  assert.ok(polishCss.includes("basic-floating-dock-pill"));
  assert.ok(polishCss.includes("view-transition-name: route-stage;"));
  assert.ok(polishCss.includes("progress.loading-spinner"));
  assert.ok(polishCss.includes("@media (prefers-reduced-motion: reduce)"));

  const badOrderRe = /^\s*backdrop-filter:[^\r\n]+\r?\n\s*-webkit-backdrop-filter:/m;
  assert.equal(badOrderRe.test(cinematicCss), false);
  assert.equal(badOrderRe.test(polishCss), false);

  const forbiddenAmber = /#(F59E0B|D97706|FBBF24|FCD34D)/i;
  assert.equal(forbiddenAmber.test(cinematicCss), false);
  assert.equal(forbiddenAmber.test(polishCss), false);
  assert.equal(polishCss.includes("--surface-2"), false);
});

test("UX5-07: All 9 hatched 3D pets define calibrated front-facing eye specs & soulful catchlight shader", async () => {
  type EyeAnchor = {
    pos: readonly [number, number, number];
    normal: readonly [number, number, number];
  };
  type EyeSpec = { left: EyeAnchor; right: EyeAnchor; radius: number; irisHex: number };
  const { PET_3D_EYE_SPECS, PET_SPECIES_EYE_IRIS_HEX, getPet3DEyeSpec } = (await import(
    new URL("../apps/web/src/pet-3d-eyes.js", import.meta.url).href
  )) as {
    PET_3D_EYE_SPECS: Record<string, EyeSpec>;
    PET_SPECIES_EYE_IRIS_HEX: Record<PetSpecies, number>;
    getPet3DEyeSpec: (sp: PetSpecies, st: PetStage) => EyeSpec | null;
  };
  const speciesList: PetSpecies[] = ["astra_fox", "ink_dragon", "celestial_owl"];
  const hatchedStages: PetStage[] = ["hatchling", "scholar", "guardian"];
  const keys = Object.keys(PET_3D_EYE_SPECS);
  assert.equal(keys.length, 9);

  for (const sp of speciesList) {
    assert.equal(getPet3DEyeSpec(sp, "egg"), null);
    const irisHexHex = `#${PET_SPECIES_EYE_IRIS_HEX[sp].toString(16).padStart(6, "0")}`;
    assert.equal(/#(F59E0B|D97706|FBBF24|FCD34D)/i.test(irisHexHex), false);

    for (const st of hatchedStages) {
      const spec = getPet3DEyeSpec(sp, st);
      assert.ok(spec, `Expected eye spec for ${sp}-${st}`);
      assert.ok(spec.radius >= 0.025 && spec.radius <= 0.08, `Out-of-range eye radius for ${sp}-${st}: ${spec.radius}`);
      for (const side of ["left", "right"] as const) {
        const anchor: EyeAnchor = spec[side];
        for (const v of [...anchor.pos, ...anchor.normal]) {
          assert.equal(Number.isFinite(v), true, `Non-finite value in ${sp}-${st} ${side}`);
        }
        assert.ok(anchor.normal[2] > 0.65, `Eye normal must face front for ${sp}-${st} ${side}`);
      }
      assert.ok(spec.left.pos[0] < spec.right.pos[0], `Left eye X must be < right eye X for ${sp}-${st}`);
    }
  }

  const shaderSrc = readFileSync(join(WEB_SRC, "pet-3d-shader.ts"), "utf8");
  assert.ok(shaderSrc.includes("evalSinglePetEye"));
  assert.ok(shaderSrc.includes("0.07"));
  assert.ok(shaderSrc.includes("dotPrimary"));
  assert.ok(shaderSrc.includes("dotSecondary"));
  assert.ok(shaderSrc.includes("uEyeIrisColor"));
  assert.ok(shaderSrc.includes("uEyeGaze"));
  assert.ok(shaderSrc.includes("dFdx(vPetLocalPos)"));
});

test("UX5-08: Earth 3D background has zero blocking pseudo-veil and vivid sunlit topography setup", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  assert.equal(polishCss.includes(".cinematic-scene-container::after"), false);

  const sceneSrc = readFileSync(join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  assert.ok(sceneSrc.includes("toneMappingExposure = 1.18"));
  assert.ok(sceneSrc.includes("AmbientLight(0xffffff, 1.05)"));

  const earthSrc = readFileSync(join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  assert.ok(earthSrc.includes("earth-topology.png"));
  assert.ok(earthSrc.includes("earth-water.png"));
  assert.ok(earthSrc.includes("0xfff9f0"));
});

test("UX5-09: SpatialDock renders 4-tab + Practice More Floating Tab Bar consistently on #home and sub-routes", async () => {
  const { SpatialDock } = (await import(
    new URL("../apps/web/src/spatial-dock.tsx", import.meta.url).href
  )) as { SpatialDock: React.ComponentType<any> };

  const homeHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "home",
      go: () => {},
      locale: "en",
      presentationMode: "cinematic",
    }),
  );

  for (const label of ["Overview", "Courses", "Grammar", "Review", "Practice More"]) {
    assert.ok(homeHtml.includes(label), `Missing SpatialDock tab label: ${label}`);
  }
  assert.ok(homeHtml.includes("spatial-dock-divider"));
  assert.ok(homeHtml.includes('data-testid="spatial-control-pill"'));
  assert.ok(homeHtml.includes('aria-current="page"'));
  assert.equal(homeHtml.includes("is-subroute"), false);

  const subHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "courses",
      go: () => {},
      locale: "en",
      presentationMode: "cinematic",
    }),
  );
  assert.ok(subHtml.includes("is-subroute"));
  assert.ok(subHtml.includes('data-testid="spatial-control-pill"'));
  const subPill = subHtml.slice(subHtml.indexOf('data-testid="spatial-control-pill"'));
  for (const label of ["Overview", "Courses", "Grammar", "Review", "Practice More"]) {
    assert.ok(subPill.includes(label), `Missing sub-route SpatialDock tab label: ${label}`);
  }
  assert.ok(subPill.includes("spatial-dock-divider"));
  assert.ok(subPill.includes('aria-current="page"'));

  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  assert.ok(cinematicCss.includes(".celestial-moon-widget:not(.is-subroute)"));
  assert.ok(cinematicCss.includes("border-radius: 9999px !important;"));
});

test("UX5-10: SpatialCourseCapsule is centered over Earth with translucent glass & multi-column card grid", () => {
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  const idx = cinematicCss.indexOf("6. 3D Home Centered Floating Tab Bar & Reference-Matched Glass Course Capsule");
  assert.ok(idx > 0);
  const section = cinematicCss.slice(idx);

  assert.ok(section.includes("margin-inline: auto !important;"));
  assert.ok(section.includes("width: min(740px, calc(100vw - 48px)) !important;"));
  assert.ok(section.includes("grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)) !important;"));

  const badOrderRe = /^\s*backdrop-filter:[^\r\n]+\r?\n\s*-webkit-backdrop-filter:/m;
  assert.equal(badOrderRe.test(cinematicCss), false);

  const forbiddenAmber = /#(F59E0B|D97706|FBBF24|FCD34D)/i;
  assert.equal(forbiddenAmber.test(section), false);
});

test("UX5-11: SpatialWorld 3D home camera centers Earth symmetrically without legacy horizontal view offset", () => {
  const spatialWorld = readFileSync(join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const idx = spatialWorld.indexOf("const applyDesktopCameraFrame");
  assert.ok(idx > 0);
  const block = spatialWorld.slice(idx, idx + 320);

  assert.ok(block.includes("camera.clearViewOffset();"));
  assert.equal(block.includes("camera.setViewOffset"), false);
  assert.equal(block.includes("0.085"), false);
});
