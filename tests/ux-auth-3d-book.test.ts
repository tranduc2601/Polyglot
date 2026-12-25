import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale, PresentationMode, User } from "../packages/contracts/index.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");
const FORBIDDEN_WARM_HEX_RE = new RegExp(
  ["\\bamb", "er\\b|#f59e", "0b|#d977", "06|#fbbf", "24|#fcd3", "4d"].join(""),
  "i",
);

const authMod = (await import(
  new URL("../apps/web/src/auth-form.tsx", import.meta.url).href
)) as {
  Auth: React.ComponentType<{
    locale: Locale;
    onUser: (u: User) => void;
    initialRegister?: boolean;
    presentationMode?: PresentationMode;
  }>;
  AuthShowcase: React.ComponentType<{
    locale: Locale;
    presentationMode?: PresentationMode;
    onTryGuest?: () => void;
  }>;
};

const sceneMod = (await import(
  new URL("../apps/web/src/cinematic-scene.tsx", import.meta.url).href
)) as {
  getCinematicCameraFraming: (variant: "home" | "catalog" | "course" | "general" | "auth") => {
    baseX: number;
    baseY: number;
    baseZ: number;
    lookAtX: number;
    lookAtY: number;
    parallaxX: number;
    parallaxY: number;
  };
};

const earthMod = (await import(
  new URL("../apps/web/src/cinematic-earth.ts", import.meta.url).href
)) as {
  getCinematicEarthFraming: (
    aspect: number,
    variant?: "home" | "catalog" | "course" | "general" | "auth",
  ) => { x: number; y: number; z: number; scale: number };
};

test("UX-AUTH-1-A: Auth and AuthShowcase SSR cleanly across vi/en/zh with single active form DOM and clean palette", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    for (const presentationMode of ["basic", "cinematic"] as PresentationMode[]) {
      const loginHtml = renderToStaticMarkup(
        React.createElement(authMod.Auth, {
          locale,
          initialRegister: false,
          presentationMode,
          onUser: () => {},
        }),
      );
      assert.equal((loginHtml.match(/<form\b/g) ?? []).length, 1);
      assert.equal((loginHtml.match(/type="email"/g) ?? []).length, 1);
      assert.equal((loginHtml.match(/type="password"/g) ?? []).length, 1);
      assert.equal((loginHtml.match(/type="date"/g) ?? []).length, 0);
      assert.ok(loginHtml.includes('class="auth-book-leaf-stage"'));
      assert.equal(FORBIDDEN_WARM_HEX_RE.test(loginHtml), false);

      const signupHtml = renderToStaticMarkup(
        React.createElement(authMod.Auth, {
          locale,
          initialRegister: true,
          presentationMode,
          onUser: () => {},
        }),
      );
      assert.equal((signupHtml.match(/<form\b/g) ?? []).length, 1);
      assert.equal((signupHtml.match(/type="email"/g) ?? []).length, 1);
      assert.equal((signupHtml.match(/type="password"/g) ?? []).length, 2);
      assert.equal((signupHtml.match(/type="date"/g) ?? []).length, 1);
      assert.equal(FORBIDDEN_WARM_HEX_RE.test(signupHtml), false);

      const showcaseHtml = renderToStaticMarkup(
        React.createElement(authMod.AuthShowcase, {
          locale,
          presentationMode,
          onTryGuest: () => {},
        }),
      );
      assert.ok(showcaseHtml.includes('class="auth-glass-chip"'));
      assert.ok(showcaseHtml.includes('class="auth-showcase-grid"'));
      assert.ok(showcaseHtml.includes('data-testid="auth-guest-cta"'));
      assert.equal((showcaseHtml.match(/<article class="auth-showcase-card\b/g) ?? []).length, 3);
      assert.equal(FORBIDDEN_WARM_HEX_RE.test(showcaseHtml), false);
    }
  }
});

test("UX-AUTH-1-B: auth-experience.css enforces backdrop-filter prefix order, 3D book flip, reduced-motion fallback, and clean palette", () => {
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");

  assert.equal(FORBIDDEN_WARM_HEX_RE.test(css), false);
  assert.equal(css.includes("/" + "*") || css.includes("*" + "/"), false);

  const lines = css.split(/\r?\n/);
  let backdropCount = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^\s*backdrop-filter\s*:/.test(line)) {
      backdropCount += 1;
      const prev = lines[i - 1] ?? "";
      assert.ok(
        /^\s*-webkit-backdrop-filter\s*:/.test(prev),
        `Line ${i + 1}: backdrop-filter must be immediately preceded by -webkit-backdrop-filter`,
      );
    }
  }
  assert.ok(backdropCount >= 4);

  assert.ok(css.includes("perspective: 1800px"));
  assert.ok(css.includes("transform-style: preserve-3d"));
  assert.ok(css.includes("rotateY(-180deg)"));
  assert.ok(css.includes("backface-visibility: hidden"));
  assert.ok(css.includes("550ms cubic-bezier(0.22, 1, 0.36, 1)"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(css.includes("authBookCrossfade"));
  assert.ok(css.includes("min-height: 44px"));
  assert.ok(css.includes("overflow-x: clip"));
  assert.ok(authSrc.includes('aria-hidden="true"'));
  assert.ok(authSrc.includes("auth-book-turning-leaf"));
});

test("UX-AUTH-1-C: auth camera variant zooms Earth into right showcase while preserving UX5-11 home symmetry and UX5-08 invariants", () => {
  const homeCam = sceneMod.getCinematicCameraFraming("home");
  const authCam = sceneMod.getCinematicCameraFraming("auth");

  assert.equal(homeCam.baseX, 0);
  assert.equal(homeCam.baseY, 0);
  assert.equal(homeCam.baseZ, 24);
  assert.equal(homeCam.lookAtX, 0);
  assert.equal(homeCam.lookAtY, 0);

  assert.ok(authCam.baseZ < homeCam.baseZ);
  assert.ok(authCam.lookAtX > 0);

  const homeEarth = earthMod.getCinematicEarthFraming(1.6, "home");
  const authEarth = earthMod.getCinematicEarthFraming(1.6, "auth");
  assert.ok(authEarth.x > homeEarth.x);
  assert.ok(authEarth.z > homeEarth.z);
  assert.ok(authEarth.scale > homeEarth.scale);

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const sceneSrc = readFileSync(join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  assert.ok(mainSrc.includes('variant="auth"'));
  assert.ok(mainSrc.includes('import("./auth-experience.css")'));
  assert.equal(polishCss.includes(".cinematic-scene-container::after"), false);
  assert.ok(sceneSrc.includes("toneMappingExposure = 1.18"));
  assert.ok(sceneSrc.includes("AmbientLight(0xffffff, 1.05)"));
});
