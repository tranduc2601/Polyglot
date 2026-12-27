import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AccessibleModal } from "../apps/web/src/accessible-modal.js";
import { Auth } from "../apps/web/src/auth-form.js";
import {
  SagittalVocalTractVisualizer,
  TonePitchContourVisualizer,
} from "../apps/web/src/phonetic-visualizers.js";
import { fitGlobeDistance } from "../apps/web/src/geo-coords.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

test("UI-02, UI-10 & UI-15: CSS cascade order, light-mode parity, touch targets, and reduced-motion hygiene", () => {
  const layoutRepairs = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const examFocus = readFileSync(join(WEB_SRC, "exam-focus.css"), "utf8");
  const specificityRepair = readFileSync(
    join(WEB_SRC, "specificity-theme-repair.css"),
    "utf8",
  );
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");

  assert.equal(
    layoutRepairs.includes('@import "./physics-320px-hardening.css"'),
    false,
    "layout-repairs.css must not invert cascade by importing physics-320px-hardening.css at top",
  );
  assert.equal(
    layoutRepairs.includes('@import "./specificity-theme-repair.css"'),
    false,
    "layout-repairs.css must not invert cascade by importing specificity-theme-repair.css at top",
  );
  assert.equal(
    layoutRepairs.includes("filter: blur(40px);"),
    false,
    "layout-repairs.css must not keep expensive fullscreen body::after blur(40px)",
  );

  const layoutIdx = mainTsx.indexOf('./layout-repairs.css"');
  const physicsIdx = mainTsx.indexOf('./physics-320px-hardening.css"');
  const repairIdx = mainTsx.indexOf('./specificity-theme-repair.css"');
  assert.ok(layoutIdx >= 0 && physicsIdx > layoutIdx && repairIdx > layoutIdx);

  assert.equal(examFocus.includes(":is(sourcePath,"), false);
  assert.ok(examFocus.includes(":is(.sourcePath,"));
  assert.ok(examFocus.includes("@media (prefers-reduced-motion: no-preference)"));

  assert.ok(specificityRepair.includes("min-width: 44px"));
  assert.ok(specificityRepair.includes("overscroll-behavior: contain"));
  assert.ok(specificityRepair.includes("@media (prefers-reduced-motion: reduce)"));

  assert.ok(
    cinematicCss.includes(':root[data-presentation-mode="cinematic"][data-theme="light"]'),
  );
});

test("UI-07 & UI-13: AccessibleModal SSR safety, no plaintext password draft, and valid MorphemeInspectorModal heading", () => {
  const ssrModal = renderToStaticMarkup(
    React.createElement(AccessibleModal, {
      open: true,
      onClose: () => {},
      label: "Test Dialog",
      children: React.createElement("p", null, "Modal body"),
    }),
  );
  assert.equal(ssrModal, "");

  const authHtml = renderToStaticMarkup(
    React.createElement(Auth, { locale: "en", onUser: () => {} }),
  );
  assert.ok(authHtml.includes('type="password"'));
  assert.ok(authHtml.includes('role="tablist"'));

  const authSource = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const draftMatch = authSource.match(/let authDraft\s*=\s*\{[\s\S]*?\};/);
  assert.ok(draftMatch, "Expected authDraft definition");
  assert.equal(
    /\bpassword\s*:/.test(draftMatch[0]),
    false,
    "authDraft must never store plaintext password",
  );

  const morphemeSource = readFileSync(
    join(WEB_SRC, "morpheme-inspector-modal.tsx"),
    "utf8",
  );
  assert.equal(
    morphemeSource.includes('aria-labelledby="inspector-title"'),
    false,
  );
  assert.ok(morphemeSource.includes("<AccessibleModal"));
  assert.ok(morphemeSource.includes("labelledBy={titleId}"));
  assert.ok(morphemeSource.includes("id={titleId}"));
});

test("3D-13: Phonetic visualizers emit unique SVG defs IDs in a shared React tree, respect Hooks order, and separate Chinese tone labels", () => {
  const tractTree = renderToStaticMarkup(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(SagittalVocalTractVisualizer, {
        language: "en",
        locale: "en",
      }),
      React.createElement(SagittalVocalTractVisualizer, {
        language: "zh",
        locale: "zh",
      }),
    ),
  );
  const vtBgIds = Array.from(
    tractTree.matchAll(/id="([^"]*-vtGlassBg)"/g),
    (m) => m[1],
  );
  assert.equal(vtBgIds.length, 2);
  assert.equal(new Set(vtBgIds).size, 2);

  const toneTree = renderToStaticMarkup(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(TonePitchContourVisualizer, {
        language: "zh",
        locale: "en",
      }),
      React.createElement(TonePitchContourVisualizer, {
        language: "zh",
        locale: "vi",
      }),
    ),
  );
  const toneBgIds = Array.from(
    toneTree.matchAll(/id="([^"]*-toneGridBg)"/g),
    (m) => m[1],
  );
  assert.equal(toneBgIds.length, 2);
  assert.equal(new Set(toneBgIds).size, 2);
  assert.ok(toneTree.includes('viewBox="0 0 424 240"'));
  assert.ok(toneTree.includes('role="tab"'));
  assert.ok(toneTree.includes('aria-selected="true"'));
  assert.ok(toneTree.includes('y="34"'));
  assert.ok(toneTree.includes('y="52"'));

  const enToneHtml = renderToStaticMarkup(
    React.createElement(TonePitchContourVisualizer, {
      language: "en",
      locale: "en",
    }),
  );
  assert.ok(enToneHtml.includes("english-intonation-grid"));

  const vizSource = readFileSync(
    join(WEB_SRC, "phonetic-visualizers.tsx"),
    "utf8",
  );
  const toneFn = vizSource.slice(
    vizSource.indexOf("export function TonePitchContourVisualizer"),
  );
  const hookIdx = toneFn.indexOf("useId()");
  const earlyReturnIdx = toneFn.indexOf("if (!isChinese)");
  assert.ok(
    hookIdx > 0 && earlyReturnIdx > hookIdx,
    "useId() must execute unconditionally before early return",
  );
});

test("3D-01, 3D-07 & 3D-08: Responsive globe framing, GPU cloth shader, merged borders, and no WebGL transmission/forceContextLoss", () => {
  const desktopDist = fitGlobeDistance(1440, 900);
  const mobileDist = fitGlobeDistance(320, 568);
  assert.ok(desktopDist >= 410);
  assert.ok(mobileDist > desktopDist * 1.4);
  assert.ok(mobileDist > 700);

  const earthSource = readFileSync(join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  const sceneSource = readFileSync(join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  const worldSource = readFileSync(join(WEB_SRC, "spatial-world.tsx"), "utf8");
  assert.ok(earthSource.includes("roughCtx.fillRect(0, 0, W, H);"));
  assert.equal(worldSource.includes("flagMat.onBeforeCompile"), false);
  assert.ok(earthSource.includes("EARTH_BEACON_COUNTRIES"));
  assert.ok(earthSource.includes("buildBorderPositions("));
  assert.ok(sceneSource.includes("new ResizeObserver("));
  assert.equal(worldSource.includes("item.flagGeo.computeVertexNormals()"), false);
  assert.equal(worldSource.includes("renderer?.forceContextLoss()"), false);
  assert.equal(sceneSource.includes("renderer?.forceContextLoss()"), false);

  const hubSource = readFileSync(
    join(WEB_SRC, "spatial-language-hub.tsx"),
    "utf8",
  );
  assert.equal(hubSource.includes("transmission:"), false);
  assert.equal(hubSource.includes("renderer.forceContextLoss()"), false);
  assert.ok(hubSource.includes("new ResizeObserver("));
  assert.ok(hubSource.includes('data-spatial-audio-handled="true"'));
});
