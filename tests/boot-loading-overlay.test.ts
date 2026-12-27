import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BootLoadingOverlay } from "../apps/web/src/boot-loading-overlay.js";
import {
  getLoadingProgress,
  reportLoadingProgress,
  resetLoadingProgress,
} from "../apps/web/src/loading-progress.js";

(globalThis as unknown as { React: typeof React }).React = React;

test("BOOT-01: BootLoadingOverlay renders semantic determinate progress bar with minimal text and i18n", () => {
  const htmlVi = renderToStaticMarkup(
    React.createElement(BootLoadingOverlay, {
      variant: "fullscreen",
      progress: 64,
      phase: "assets",
      locale: "vi",
    }),
  );
  assert.ok(htmlVi.includes('data-testid="boot-loading-overlay"'));
  assert.ok(htmlVi.includes('<progress class="polyglot-boot-progress" value="64" max="100"'));
  assert.ok(htmlVi.includes("64%"));
  assert.ok(htmlVi.includes("Tải tài nguyên 3D"));
  assert.ok(htmlVi.includes('aria-live="polite"'));
  assert.equal(/<p[\s>]/i.test(htmlVi), false, "Minimal-Text UI forbids paragraph blocks");

  const stageHtml = renderToStaticMarkup(
    React.createElement(BootLoadingOverlay, {
      variant: "stage",
      progress: 93,
      phase: "shaders",
      locale: "en",
      fastRepeat: true,
    }),
  );
  assert.ok(stageHtml.includes('data-testid="stage-loading-overlay"'));
  assert.ok(stageHtml.includes("is-repeat"));
  assert.ok(stageHtml.includes("93%"));
  assert.ok(stageHtml.includes("Warming GPU shaders"));
});

test("BOOT-02: loading-progress store tracks monotonic 0->100 updates and 3D scenes wire compileAsync + LoadingManager", () => {
  resetLoadingProgress("pet3d");
  assert.equal(getLoadingProgress("pet3d").progress, 0);
  reportLoadingProgress("pet3d", 0.42, "assets", true);
  assert.equal(getLoadingProgress("pet3d").progress, 42);
  reportLoadingProgress("pet3d", 0.25, "assets", true);
  assert.equal(getLoadingProgress("pet3d").progress, 42, "progress should not regress mid-load");
  reportLoadingProgress("pet3d", 1, "ready", false);
  assert.equal(getLoadingProgress("pet3d").progress, 100);
  assert.equal(getLoadingProgress("pet3d").active, false);

  const pet3dSrc = fs.readFileSync(
    path.join(process.cwd(), "apps/web/src/pet-companion-3d.tsx"),
    "utf8",
  );
  assert.ok(pet3dSrc.includes("compileAsync"));
  assert.ok(pet3dSrc.includes("BootLoadingOverlay"));

  const earthSrc = fs.readFileSync(
    path.join(process.cwd(), "apps/web/src/cinematic-earth.ts"),
    "utf8",
  );
  const sceneSrc = fs.readFileSync(
    path.join(process.cwd(), "apps/web/src/cinematic-scene.tsx"),
    "utf8",
  );
  assert.ok(earthSrc.includes("LoadingManager"));
  assert.ok(sceneSrc.includes("compileAsync"));

  const cssSrc = fs.readFileSync(
    path.join(process.cwd(), "apps/web/src/impeccable-polish.css"),
    "utf8",
  );
  assert.ok(cssSrc.includes(".polyglot-boot-overlay"));
  assert.ok(cssSrc.includes("@starting-style"));
  assert.ok(cssSrc.includes("prefers-reduced-motion: no-preference"));
});
