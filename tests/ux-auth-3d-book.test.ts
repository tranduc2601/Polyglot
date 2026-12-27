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

const lampMod = (await import(
  new URL("../apps/web/src/book-hanging-lamp.tsx", import.meta.url).href
)) as {
  HangingBookLamp: React.ComponentType<{ themeMode: "light" | "dark" | "system"; locale: Locale }>;
  LAMP_RETRACTED_Y: number;
  LAMP_SETTLED_Y: number;
  createInitialLampState: (active: boolean, reducedMotion?: boolean) => {
    y: number;
    vy: number;
    theta: number;
    omega: number;
    light: number;
  };
  stepLampPhysics: (
    state: { y: number; vy: number; theta: number; omega: number; light: number },
    targetActive: boolean,
    dt: number,
  ) => {
    state: { y: number; vy: number; theta: number; omega: number; light: number };
    settled: boolean;
  };
};

const turnerMod = (await import(
  new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
)) as {
  PAGE_FLIP_COMMIT_PROGRESS: number;
  PAGE_FLIP_COMMIT_VELOCITY: number;
  computeDragFlipProgress: (params: {
    direction: "forward" | "backward";
    deltaX: number;
    pageWidth: number;
  }) => number;
  shouldCommitPageFlip: (params: {
    progress: number;
    velocityPxPerMs: number;
    direction: "forward" | "backward";
  }) => boolean;
  resolveLeafAngleDeg: (direction: "forward" | "backward", progress: number) => number;
  resolveFoldShadowOpacity: (progress: number) => number;
  isInteractiveFormElement: (tagName: string, isCurlTrigger: boolean) => boolean;
};

const authExtras = authMod as unknown as {
  GUEST_LANDING_ROUTE: string;
};

test("UX-AUTH-4-A: HangingBookLamp SSRs cleanly across vi/en/zh with clean moonlight palette and damped spring-pendulum physics", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    for (const themeMode of ["dark", "light"] as const) {
      const html = renderToStaticMarkup(
        React.createElement(lampMod.HangingBookLamp, { themeMode, locale }),
      );
      assert.ok(html.includes('data-testid="book-hanging-lamp"'));
      assert.ok(html.includes(`data-lamp-active="${themeMode === "dark" ? "true" : "false"}"`));
      assert.ok(html.includes("auth-lamp-spotlight"));
      assert.equal(FORBIDDEN_WARM_HEX_RE.test(html), false);
    }
  }

  let state = lampMod.createInitialLampState(true, false);
  assert.equal(state.y, lampMod.LAMP_RETRACTED_Y);
  assert.equal(state.light, 0);
  let settled = false;
  for (let i = 0; i < 400; i++) {
    const next = lampMod.stepLampPhysics(state, true, 0.016);
    state = next.state;
    if (next.settled) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true);
  assert.equal(state.y, lampMod.LAMP_SETTLED_Y);
  assert.equal(state.theta, 0);
  assert.equal(state.light, 1);

  let retracted = false;
  for (let i = 0; i < 400; i++) {
    const next = lampMod.stepLampPhysics(state, false, 0.016);
    state = next.state;
    if (next.settled) {
      retracted = true;
      break;
    }
  }
  assert.equal(retracted, true);
  assert.equal(state.y, lampMod.LAMP_RETRACTED_Y);
  assert.equal(state.light, 0);

  const reduced = lampMod.createInitialLampState(true, true);
  assert.equal(reduced.y, lampMod.LAMP_SETTLED_Y);
  assert.equal(reduced.theta, 0);
  assert.equal(reduced.light, 1);

  const lampSrc = readFileSync(join(WEB_SRC, "book-hanging-lamp.tsx"), "utf8");
  assert.equal(FORBIDDEN_WARM_HEX_RE.test(lampSrc), false);
});

test("UX-AUTH-4-B: book-page-turner drag progress, angle, threshold, and interactive target guards behave deterministically", () => {
  assert.equal(turnerMod.PAGE_FLIP_COMMIT_PROGRESS, 0.35);
  assert.equal(turnerMod.computeDragFlipProgress({ direction: "forward", deltaX: 40, pageWidth: 400 }), 0);
  assert.equal(turnerMod.computeDragFlipProgress({ direction: "backward", deltaX: -40, pageWidth: 400 }), 0);

  const midForward = turnerMod.computeDragFlipProgress({ direction: "forward", deltaX: -156, pageWidth: 400 });
  assert.ok(midForward > 0.45 && midForward < 0.55);
  assert.equal(turnerMod.computeDragFlipProgress({ direction: "forward", deltaX: -600, pageWidth: 400 }), 1);

  const midBackward = turnerMod.computeDragFlipProgress({ direction: "backward", deltaX: 156, pageWidth: 400 });
  assert.ok(midBackward > 0.45 && midBackward < 0.55);

  assert.equal(turnerMod.resolveLeafAngleDeg("forward", 0), 0);
  assert.equal(turnerMod.resolveLeafAngleDeg("forward", 0.5), -90);
  assert.equal(turnerMod.resolveLeafAngleDeg("forward", 1), -180);
  assert.equal(turnerMod.resolveLeafAngleDeg("backward", 0), -180);
  assert.equal(turnerMod.resolveLeafAngleDeg("backward", 0.5), -90);
  assert.equal(turnerMod.resolveLeafAngleDeg("backward", 1), 0);

  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.34, velocityPxPerMs: -0.1, direction: "forward" }), false);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.36, velocityPxPerMs: 0, direction: "forward" }), true);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.12, velocityPxPerMs: -0.7, direction: "forward" }), true);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.12, velocityPxPerMs: 0.7, direction: "backward" }), true);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.12, velocityPxPerMs: -0.7, direction: "backward" }), false);

  assert.equal(turnerMod.resolveFoldShadowOpacity(0), 0);
  assert.ok(turnerMod.resolveFoldShadowOpacity(0.5) > 0.35);
  assert.equal(turnerMod.resolveFoldShadowOpacity(1), 0);

  for (const tag of ["INPUT", "BUTTON", "A", "LABEL", "SELECT", "TEXTAREA"]) {
    assert.equal(turnerMod.isInteractiveFormElement(tag, false), true);
  }
  assert.equal(turnerMod.isInteractiveFormElement("BUTTON", true), false);
  assert.equal(turnerMod.isInteractiveFormElement("DIV", false), false);
});

test("UX-AUTH-4-C: single guest CTA routes to #courses, basic bookplate is minimal, dog-ear curl renders, and 100dvh desktop lock holds", () => {
  assert.equal(authExtras.GUEST_LANDING_ROUTE, "courses");

  const basicShowcase = renderToStaticMarkup(
    React.createElement(authMod.AuthShowcase, {
      locale: "vi",
      presentationMode: "basic",
      onTryGuest: () => {},
    }),
  );
  assert.equal((basicShowcase.match(/data-testid="auth-guest-cta"/g) ?? []).length, 1);
  assert.ok(basicShowcase.includes('class="auth-bookplate-guest-link"'));
  assert.ok(basicShowcase.includes('data-testid="auth-toc-list"'));
  assert.equal(basicShowcase.includes('class="auth-bookplate-locales"'), false);

  const basicAuth = renderToStaticMarkup(
    React.createElement(authMod.Auth, {
      locale: "vi",
      presentationMode: "basic",
      initialRegister: false,
      onUser: () => {},
    }),
  );
  assert.equal(basicAuth.includes('data-testid="auth-continue-guest-btn"'), false);
  assert.ok(basicAuth.includes('data-testid="book-page-curl"'));

  const cinematicAuth = renderToStaticMarkup(
    React.createElement(authMod.Auth, {
      locale: "vi",
      presentationMode: "cinematic",
      initialRegister: false,
      onUser: () => {},
    }),
  );
  assert.equal(cinematicAuth.includes('data-testid="book-page-curl"'), false);

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.ok(mainSrc.includes("GUEST_LANDING_ROUTE"));
  assert.ok(mainSrc.includes("location.hash = GUEST_LANDING_ROUTE"));
  assert.ok(mainSrc.includes("<HangingBookLamp"));
  assert.ok(css.includes("height: 100dvh !important;"));
  assert.ok(css.includes("max-height: 100dvh !important;"));
  assert.ok(css.includes("overflow: hidden !important;"));
  assert.ok(css.includes("width: min(940px, 92vw);"));
  assert.ok(css.includes("height: min(580px, calc(100dvh - 56px));"));
  assert.ok(css.includes("--flip-progress"));
  assert.ok(css.includes(".auth-book-leaf-back"));
});

test("UX-AUTH-5-A: signup renders single age notice, outer-left backward curl, unclipped password padding, drag cursor suppression, and wasm-code-gc CI guard", async () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    for (const presentationMode of ["basic", "cinematic"] as PresentationMode[]) {
      const signupHtml = renderToStaticMarkup(
        React.createElement(authMod.Auth, {
          locale,
          initialRegister: true,
          presentationMode,
          onUser: () => {},
        }),
      );
      assert.ok(signupHtml.includes('class="muted auth-dob-hint"'));
      assert.equal(signupHtml.includes("auth-age-notice"), false);
      assert.equal((signupHtml.match(/13–120/g) ?? []).length, 1);
    }
  }

  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.ok(css.includes("left: -100% !important;"));
  assert.ok(css.includes(".auth-liquid-form.is-signup .auth-password-field input::placeholder"));
  assert.ok(css.includes("padding: 8px 42px 8px 10px !important;"));

  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  assert.ok(authSrc.includes("data-book-dragging"));
  assert.ok(authSrc.includes("bookDragging"));

  const trailMod = (await import(
    new URL("../apps/web/src/shell/StarCursorTrail.tsx", import.meta.url).href
  )) as {
    isBookDraggingActive?: (doc?: {
      documentElement?: { dataset?: Record<string, string | undefined> };
      querySelector?: (sel: string) => unknown;
    }) => boolean;
  };
  assert.equal(typeof trailMod.isBookDraggingActive, "function");
  assert.equal(
    trailMod.isBookDraggingActive!({
      documentElement: { dataset: {} },
      querySelector: () => null,
    }),
    false,
  );
  assert.equal(
    trailMod.isBookDraggingActive!({
      documentElement: { dataset: { bookDragging: "true" } },
      querySelector: () => null,
    }),
    true,
  );
  assert.equal(
    trailMod.isBookDraggingActive!({
      documentElement: { dataset: {} },
      querySelector: () => ({}),
    }),
    true,
  );

  const ciRunnerSrc = readFileSync(
    join(process.cwd(), "scripts", "run-ci-tests.mjs"),
    "utf8",
  );
  assert.ok(ciRunnerSrc.includes("--no-wasm-code-gc"));
  assert.ok(ciRunnerSrc.includes('"--import"'));
});

test("UX-AUTH-6-A: spine-constrained diagonal paper-curl clamps radius, emits valid 0-100% polygons, and keeps single active form DOM", async () => {
  const curlMod = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    clampCurlCornerToSpine?: (params: {
      x: number;
      y: number;
      pageWidth: number;
      pageHeight: number;
      direction: "forward" | "backward";
    }) => { x: number; y: number };
    sampleCurlTrajectoryPoint?: (params: {
      direction: "forward" | "backward";
      progress: number;
      pageWidth: number;
      pageHeight: number;
    }) => { x: number; y: number };
    computeDiagonalPageCurl?: (params: {
      direction: "forward" | "backward";
      cornerX: number;
      cornerY: number;
      pageWidth: number;
      pageHeight: number;
    }) => {
      active: boolean;
      progress: number;
      corner: { x: number; y: number };
      revealedPolygon: Array<{ xPct: number; yPct: number }>;
      outgoingPolygon: Array<{ xPct: number; yPct: number }>;
      backFacePolygon: Array<{ xPct: number; yPct: number }>;
      revealedClipPath: string;
      backFaceClipPath: string;
      foldMidXPct: number;
      foldMidYPct: number;
      foldLengthPx: number;
      foldAngleDeg: number;
      normalCssDeg: number;
      shadowOpacity: number;
      highlightOpacity: number;
    };
  };

  assert.equal(typeof curlMod.clampCurlCornerToSpine, "function");
  assert.equal(typeof curlMod.sampleCurlTrajectoryPoint, "function");
  assert.equal(typeof curlMod.computeDiagonalPageCurl, "function");

  const W = 460;
  const H = 560;
  const D = Math.hypot(W, H);
  const extremePoints = [
    { x: -900, y: -400 },
    { x: 1200, y: 900 },
    { x: -500, y: 600 },
    { x: 200, y: -300 },
    { x: 0, y: 0 },
    { x: W, y: H },
  ];

  for (const direction of ["forward", "backward"] as const) {
    const spineBottomX = direction === "forward" ? 0 : W;
    for (const pt of extremePoints) {
      const clamped = curlMod.clampCurlCornerToSpine!({
        x: pt.x,
        y: pt.y,
        pageWidth: W,
        pageHeight: H,
        direction,
      });
      const distBottom = Math.hypot(clamped.x - spineBottomX, clamped.y - H);
      const distTop = Math.hypot(clamped.x - spineBottomX, clamped.y);
      assert.ok(distBottom <= W + 1e-4, `${direction} bottom spine radius exceeded: ${distBottom} > ${W}`);
      assert.ok(distTop <= D + 1e-4, `${direction} diagonal spine radius exceeded: ${distTop} > ${D}`);
      assert.ok(clamped.y >= -1e-4 && clamped.y <= H + 1e-4);
    }

    for (const progress of [0, 0.1, 0.25, 0.45, 0.5, 0.75, 0.9, 1]) {
      const corner = curlMod.sampleCurlTrajectoryPoint!({
        direction,
        progress,
        pageWidth: W,
        pageHeight: H,
      });
      const geom = curlMod.computeDiagonalPageCurl!({
        direction,
        cornerX: corner.x,
        cornerY: corner.y,
        pageWidth: W,
        pageHeight: H,
      });
      assert.ok(geom.revealedClipPath.startsWith("polygon("));
      assert.ok(geom.backFaceClipPath.startsWith("polygon("));
      for (const poly of [geom.revealedPolygon, geom.outgoingPolygon, geom.backFacePolygon]) {
        for (const v of poly) {
          assert.ok(Number.isFinite(v.xPct) && v.xPct >= -0.01 && v.xPct <= 100.01);
          assert.ok(Number.isFinite(v.yPct) && v.yPct >= -0.01 && v.yPct <= 100.01);
        }
      }
      if (progress === 0.5) {
        assert.equal(geom.active, true);
        assert.ok(geom.revealedPolygon.length >= 3);
        assert.ok(geom.backFacePolygon.length >= 3);
        assert.ok(geom.foldLengthPx > 80);
        assert.ok(geom.shadowOpacity > 0.1);
        assert.ok(geom.highlightOpacity > 0.1);
      }
      if (progress === 1) {
        assert.ok(geom.revealedPolygon.length >= 4);
      }
    }
  }

  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.34, velocityPxPerMs: 0, direction: "forward" }), false);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.36, velocityPxPerMs: 0, direction: "forward" }), true);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.34, velocityPxPerMs: 0, direction: "backward" }), false);
  assert.equal(turnerMod.shouldCommitPageFlip({ progress: 0.36, velocityPxPerMs: 0, direction: "backward" }), true);

  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.ok(authSrc.includes("computeSpinePageTurn"));
  assert.ok(authSrc.includes("auth-book-spine-leaf"));
  assert.ok(authSrc.includes("auth-book-curl-overlay"));
  assert.ok(css.includes(".auth-book-curl-overlay"));
  assert.ok(css.includes(".auth-book-curl-reveal"));
  assert.ok(css.includes(".auth-book-curl-backface"));
  assert.ok(css.includes(".auth-book-curl-crease"));
  assert.ok(css.includes(".auth-book-curl-shadow"));
});

test("UX-AUTH-7-A: 3D AuthShowcase omits duplicate right-column colophon and bounds showcase grid cards uniformly", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const showcaseHtml = renderToStaticMarkup(
      React.createElement(authMod.AuthShowcase, {
        locale,
        presentationMode: "cinematic",
        onTryGuest: () => {},
      }),
    );
    assert.equal(showcaseHtml.includes("auth-story-colophon"), false);
    assert.equal(showcaseHtml.includes("ENGLISH · 中文 · TIẾNG VIỆT"), false);
  }

  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.ok(css.includes("max-width: min(560px, 100%);"));
  assert.ok(css.includes("margin-inline: auto;"));
  assert.ok(css.includes(".auth-showcase-card-wide > div"));
});

test("UX-AUTH-8-A: 2D book maps Login-right/Signup-left across spine, enables broad non-input drag, and anchors anti-jump flex-start", async () => {
  const spreadMod = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    resolveBookSpreadLayout?: (isRegister: boolean) => {
      formSide: "left" | "right";
      showcaseSide: "left" | "right";
      dragDirection: "forward" | "backward";
    };
    shouldInitiateBookDrag?: (params: {
      targetTagName: string;
      isCurlTrigger: boolean;
      hasInteractiveAncestor: boolean;
      pointerType?: string;
      button?: number;
    }) => boolean;
    sampleSpreadCurlTrajectoryPoint?: (params: {
      direction: "forward" | "backward";
      progress: number;
      pageWidth: number;
      pageHeight: number;
    }) => { x: number; y: number };
    computeSpreadPageCurl?: (params: {
      direction: "forward" | "backward";
      cornerX: number;
      cornerY: number;
      pageWidth: number;
      pageHeight: number;
    }) => {
      active: boolean;
      progress: number;
      backFaceCorner: { x: number; y: number };
      backFaceRotationDeg: number;
      revealedPolygon: Array<{ xPct: number; yPct: number }>;
      backFacePolygon: Array<{ xPct: number; yPct: number }>;
      revealedClipPath: string;
      backFaceClipPath: string;
    };
  };

  assert.equal(typeof spreadMod.resolveBookSpreadLayout, "function");
  assert.equal(typeof spreadMod.shouldInitiateBookDrag, "function");
  assert.equal(typeof spreadMod.sampleSpreadCurlTrajectoryPoint, "function");
  assert.equal(typeof spreadMod.computeSpreadPageCurl, "function");

  assert.deepEqual(spreadMod.resolveBookSpreadLayout!(false), {
    formSide: "right",
    showcaseSide: "left",
    dragDirection: "forward",
  });
  assert.deepEqual(spreadMod.resolveBookSpreadLayout!(true), {
    formSide: "left",
    showcaseSide: "right",
    dragDirection: "backward",
  });

  for (const tag of ["DIV", "MAIN", "SECTION", "H2", "P", "FORM", "SPAN"]) {
    assert.equal(
      spreadMod.shouldInitiateBookDrag!({
        targetTagName: tag,
        isCurlTrigger: false,
        hasInteractiveAncestor: false,
        pointerType: "mouse",
        button: 0,
      }),
      true,
      `Expected ${tag} empty area to initiate drag`,
    );
  }
  assert.equal(
    spreadMod.shouldInitiateBookDrag!({
      targetTagName: "BUTTON",
      isCurlTrigger: true,
      hasInteractiveAncestor: true,
      pointerType: "mouse",
      button: 0,
    }),
    true,
  );
  for (const tag of ["INPUT", "TEXTAREA", "SELECT", "LABEL", "A", "BUTTON"]) {
    assert.equal(
      spreadMod.shouldInitiateBookDrag!({
        targetTagName: tag,
        isCurlTrigger: false,
        hasInteractiveAncestor: false,
        pointerType: "mouse",
        button: 0,
      }),
      false,
      `Expected interactive ${tag} not to initiate drag`,
    );
  }
  assert.equal(
    spreadMod.shouldInitiateBookDrag!({
      targetTagName: "SPAN",
      isCurlTrigger: false,
      hasInteractiveAncestor: true,
      pointerType: "mouse",
      button: 0,
    }),
    false,
  );
  assert.equal(
    spreadMod.shouldInitiateBookDrag!({
      targetTagName: "DIV",
      isCurlTrigger: false,
      hasInteractiveAncestor: false,
      pointerType: "mouse",
      button: 2,
    }),
    false,
  );

  const W = 460;
  const H = 560;
  for (const direction of ["forward", "backward"] as const) {
    const midPt = spreadMod.sampleSpreadCurlTrajectoryPoint!({
      direction,
      progress: 0.6,
      pageWidth: W,
      pageHeight: H,
    });
    const midGeom = spreadMod.computeSpreadPageCurl!({
      direction,
      cornerX: midPt.x,
      cornerY: midPt.y,
      pageWidth: W,
      pageHeight: H,
    });
    assert.equal(midGeom.active, true);
    assert.ok(midGeom.revealedPolygon.length >= 3);
    assert.ok(midGeom.backFacePolygon.length >= 3);
    assert.ok(Number.isFinite(midGeom.backFaceRotationDeg));
    const backXs = midGeom.backFacePolygon.map((p) => p.xPct);
    assert.ok(Math.min(...backXs) < 50 && Math.max(...backXs) > 50);
    for (const v of [...midGeom.revealedPolygon, ...midGeom.backFacePolygon]) {
      assert.ok(v.xPct >= -0.01 && v.xPct <= 100.01);
      assert.ok(v.yPct >= -0.01 && v.yPct <= 100.01);
    }

    const endPt = spreadMod.sampleSpreadCurlTrajectoryPoint!({
      direction,
      progress: 1,
      pageWidth: W,
      pageHeight: H,
    });
    const endGeom = spreadMod.computeSpreadPageCurl!({
      direction,
      cornerX: endPt.x,
      cornerY: endPt.y,
      pageWidth: W,
      pageHeight: H,
    });
    assert.equal(endGeom.active, true);
    assert.equal(endGeom.backFaceRotationDeg, 0);
    if (direction === "forward") {
      assert.ok(endGeom.backFacePolygon.every((p) => p.xPct <= 50.05));
      assert.ok(endGeom.revealedPolygon.every((p) => p.xPct >= 49.95));
    } else {
      assert.ok(endGeom.backFacePolygon.every((p) => p.xPct >= 49.95));
      assert.ok(endGeom.revealedPolygon.every((p) => p.xPct <= 50.05));
    }
  }

  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  assert.ok(mainSrc.includes("data-book-form-side"));
  assert.ok(css.includes("justify-content: flex-start !important;"));
  assert.ok(css.includes("touch-action: none"));
  assert.ok(css.includes("user-select: none"));
  assert.ok(css.includes('data-book-form-side="left"'));
});

test("UX-AUTH-9-A: 2D book unclipped rigid back-face overhangs cover bounds while local crease clip stays 0-100% and spread/overlay overflow is visible", async () => {
  const spreadMod = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    sampleSpreadCurlTrajectoryPoint: (params: {
      direction: "forward" | "backward";
      progress: number;
      pageWidth: number;
      pageHeight: number;
    }) => { x: number; y: number };
    computeSpreadPageCurl: (params: {
      direction: "forward" | "backward";
      cornerX: number;
      cornerY: number;
      pageWidth: number;
      pageHeight: number;
    }) => {
      active: boolean;
      backFaceCorner: { x: number; y: number };
      backFaceRotationDeg: number;
      backFaceUnclippedPolygon?: Array<{ x: number; y: number }>;
      backFaceLocalClipPolygon?: Array<{ xPct: number; yPct: number }>;
      backFaceLocalClipPath?: string;
      backFaceLocalFoldMidXPct?: number;
      backFaceLocalFoldMidYPct?: number;
      backFaceLocalFoldAngleDeg?: number;
    };
  };

  const W = 460;
  const H = 560;

  for (const direction of ["forward", "backward"] as const) {
    for (const progress of [0.5, 0.6, 0.7]) {
      const pt = spreadMod.sampleSpreadCurlTrajectoryPoint({
        direction,
        progress,
        pageWidth: W,
        pageHeight: H,
      });
      const geom = spreadMod.computeSpreadPageCurl({
        direction,
        cornerX: pt.x,
        cornerY: pt.y,
        pageWidth: W,
        pageHeight: H,
      });
      assert.equal(geom.active, true);
      assert.ok(Array.isArray(geom.backFaceUnclippedPolygon));
      assert.ok(geom.backFaceUnclippedPolygon!.length >= 3);
      assert.ok(Array.isArray(geom.backFaceLocalClipPolygon));
      assert.ok(geom.backFaceLocalClipPolygon!.length >= 3);
      assert.equal(typeof geom.backFaceLocalClipPath, "string");
      assert.ok(geom.backFaceLocalClipPath!.startsWith("polygon("));
      assert.equal(typeof geom.backFaceLocalFoldMidXPct, "number");
      assert.equal(typeof geom.backFaceLocalFoldMidYPct, "number");
      assert.equal(typeof geom.backFaceLocalFoldAngleDeg, "number");
      assert.ok(geom.backFaceLocalFoldMidXPct! >= 0 && geom.backFaceLocalFoldMidXPct! <= 100);
      assert.ok(geom.backFaceLocalFoldMidYPct! >= 0 && geom.backFaceLocalFoldMidYPct! <= 100);
      assert.ok(Number.isFinite(geom.backFaceLocalFoldAngleDeg!));

      const ys = geom.backFaceUnclippedPolygon!.map((p) => p.y);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      assert.ok(
        minY < -4 || maxY > H + 4,
        `${direction} p=${progress}: expected unclipped back-face overhang outside [0, ${H}], got minY=${minY}, maxY=${maxY}`,
      );

      for (const v of geom.backFaceLocalClipPolygon!) {
        assert.ok(v.xPct >= -0.01 && v.xPct <= 100.01);
        assert.ok(v.yPct >= -0.01 && v.yPct <= 100.01);
      }

      const rad = (geom.backFaceRotationDeg * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const pivotX = direction === "forward" ? 0 : W;
      const pivotY = H;
      assert.equal(
        geom.backFaceLocalClipPolygon!.length,
        geom.backFaceUnclippedPolygon!.length,
      );
      for (let i = 0; i < geom.backFaceLocalClipPolygon!.length; i++) {
        const local = geom.backFaceLocalClipPolygon![i]!;
        const lx = (local.xPct / 100) * W;
        const ly = (local.yPct / 100) * H;
        const dx = lx - pivotX;
        const dy = ly - pivotY;
        const worldX = geom.backFaceCorner.x + dx * cosR - dy * sinR;
        const worldY = geom.backFaceCorner.y + dx * sinR + dy * cosR;
        const target = geom.backFaceUnclippedPolygon![i]!;
        assert.ok(
          Math.hypot(worldX - target.x, worldY - target.y) < 1.0,
          `${direction} p=${progress} v=${i}: Euclidean sheet transform mismatch (${worldX},${worldY}) vs (${target.x},${target.y})`,
        );
      }
    }

    const endPt = spreadMod.sampleSpreadCurlTrajectoryPoint({
      direction,
      progress: 1,
      pageWidth: W,
      pageHeight: H,
    });
    const endGeom = spreadMod.computeSpreadPageCurl({
      direction,
      cornerX: endPt.x,
      cornerY: endPt.y,
      pageWidth: W,
      pageHeight: H,
    });
    assert.ok(endGeom.backFaceUnclippedPolygon!.every((p) => p.y >= -0.5 && p.y <= H + 0.5));
  }

  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  assert.ok(authSrc.includes("auth-book-spine-leaf"));
  assert.match(
    css,
    /\.auth-book-spread\[data-auth-spread="basic"\]\s*\{[^}]*overflow\s*:\s*visible\s*;/s,
  );
  assert.match(
    css,
    /\.auth-book-curl-overlay\.auth-book-turning-leaf\.is-paper-curl\s*\{[^}]*overflow\s*:\s*visible\s*!important\s*;/s,
  );
  assert.match(
    css,
    /\.auth-book-curl-underside-wrap\s*\{[^}]*overflow\s*:\s*visible\s*;/s,
  );
  assert.match(
    css,
    /\.auth-book-curl-reveal\s*\{[^}]*overflow\s*:\s*hidden\s*;/s,
  );
  assert.ok(css.includes("overflow: hidden !important;"));
});

test("UX-AUTH-10-A: 2D book drag and curl stay active under reduced-motion and HangingBookLamp exposes interactive pendulum, spotlight sweep, and localized theme toggle", async () => {
  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const lampSrc = readFileSync(join(WEB_SRC, "book-hanging-lamp.tsx"), "utf8");
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");

  const turnerFull = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    shouldEnableBookPageCurl?: (params: {
      presentationMode: PresentationMode;
      reducedMotion: boolean;
    }) => boolean;
  };
  assert.equal(typeof turnerFull.shouldEnableBookPageCurl, "function");
  assert.equal(
    turnerFull.shouldEnableBookPageCurl!({ presentationMode: "basic", reducedMotion: true }),
    true,
  );
  assert.equal(
    turnerFull.shouldEnableBookPageCurl!({ presentationMode: "basic", reducedMotion: false }),
    true,
  );
  assert.equal(
    turnerFull.shouldEnableBookPageCurl!({ presentationMode: "cinematic", reducedMotion: false }),
    false,
  );

  assert.equal(authSrc.includes("if (prefersReducedMotion()) return;"), false);
  assert.equal(authSrc.includes("if (prefersReducedMotion()) {"), false);

  const reducedBlockMatch = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/);
  assert.ok(reducedBlockMatch, "Expected @media (prefers-reduced-motion: reduce) block");
  assert.equal(
    reducedBlockMatch[0].includes(".auth-book-curl-overlay"),
    false,
    "Reduced-motion media query must not hide .auth-book-curl-overlay",
  );

  const lampExtras = (await import(
    new URL("../apps/web/src/book-hanging-lamp.tsx", import.meta.url).href
  )) as {
    HangingBookLamp: React.ComponentType<{
      themeMode: "light" | "dark" | "system";
      locale: Locale;
      onToggleTheme?: (next: "light" | "dark") => void;
    }>;
    applyLampSwipeImpulse?: (
      state: { y: number; vy: number; theta: number; omega: number; light: number },
      deltaX: number,
      deltaY?: number,
    ) => { y: number; vy: number; theta: number; omega: number; light: number };
    computeLampSpotlightTransform?: (theta: number) => {
      swayX: number;
      tiltDeg: number;
    };
  };

  assert.equal(typeof lampExtras.applyLampSwipeImpulse, "function");
  assert.equal(typeof lampExtras.computeLampSpotlightTransform, "function");

  const resting = { y: lampMod.LAMP_SETTLED_Y, vy: 0, theta: 0, omega: 0, light: 1 };
  const swiped = lampExtras.applyLampSwipeImpulse!(resting, 18, 4);
  assert.ok(Math.abs(swiped.omega) > 0.5, `Expected non-zero omega after swipe, got ${swiped.omega}`);

  let sim = swiped;
  let peakAngleDeg = 0;
  let settled = false;
  for (let i = 0; i < 400; i++) {
    const next = lampMod.stepLampPhysics(sim, true, 0.016);
    sim = next.state;
    peakAngleDeg = Math.max(peakAngleDeg, Math.abs((sim.theta * 180) / Math.PI));
    if (next.settled) {
      settled = true;
      break;
    }
  }
  assert.ok(peakAngleDeg >= 4, `Expected peak pendulum angle >= 4deg, got ${peakAngleDeg}`);
  assert.equal(settled, true);

  const spotRight = lampExtras.computeLampSpotlightTransform!(0.2);
  const spotLeft = lampExtras.computeLampSpotlightTransform!(-0.2);
  assert.ok(Math.abs(spotRight.swayX) > 15);
  assert.ok(Math.abs(spotRight.tiltDeg) > 3);
  assert.equal(Math.sign(spotRight.swayX), -Math.sign(spotLeft.swayX));
  assert.equal(Math.sign(spotRight.tiltDeg), -Math.sign(spotLeft.tiltDeg));

  const expectedLabels: Record<Locale, { dark: string; light: string }> = {
    vi: { dark: "chế độ sáng", light: "chế độ tối" },
    en: { dark: "light mode", light: "dark mode" },
    zh: { dark: "浅色模式", light: "深色模式" },
  };
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    for (const themeMode of ["dark", "light"] as const) {
      const html = renderToStaticMarkup(
        React.createElement(lampExtras.HangingBookLamp, {
          themeMode,
          locale,
          onToggleTheme: () => {},
        }),
      );
      assert.ok(html.includes('data-testid="book-hanging-lamp-toggle"'));
      assert.ok(html.includes("<button"));
      assert.ok(
        html.toLowerCase().includes(expectedLabels[locale][themeMode].toLowerCase()),
        `Missing localized ${locale}/${themeMode} lamp toggle label`,
      );
      assert.equal(FORBIDDEN_WARM_HEX_RE.test(html), false);
    }
  }

  assert.equal(lampSrc.includes("if (prefersReducedMotion())"), false);
  assert.ok(mainSrc.includes("onToggleTheme={stableChangeTheme}"));
  assert.match(
    css,
    /\.auth-hanging-lamp-layer\s*\{[^}]*pointer-events\s*:\s*none\s*;/s,
  );
  assert.ok(css.includes("--lamp-tilt-deg"));
});

test("UX-AUTH-11-A: Auth 3-button topbar, center lamp-cord pair without stub, spine-anchored color-synced turn, and dual-spread Contents vs Study Notes", async () => {
  const authFull = (await import(
    new URL("../apps/web/src/auth-form.tsx", import.meta.url).href
  )) as {
    AuthShowcase: React.ComponentType<{
      locale: Locale;
      presentationMode?: PresentationMode;
      isRegister?: boolean;
      onTryGuest?: () => void;
    }>;
    AuthThemeToggle?: React.ComponentType<{
      locale: Locale;
      mode: "light" | "dark" | "system";
      onChange: (next: "light" | "dark") => void;
      disabled?: boolean;
    }>;
  };
  const turnerFull = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    computeSpinePageTurn?: (params: {
      direction: "forward" | "backward";
      progress: number;
    }) => {
      active: boolean;
      progress: number;
      rotateYDeg: number;
      transformOrigin: "left center" | "right center";
      sheenOpacity: number;
      spineShadowOpacity: number;
      castShadowOpacity: number;
    };
  };

  assert.equal(typeof authFull.AuthThemeToggle, "function");
  const expectedToggleAria: Record<Locale, { light: string; dark: string }> = {
    vi: { light: "chế độ tối", dark: "chế độ sáng" },
    en: { light: "dark mode", dark: "light mode" },
    zh: { light: "深色模式", dark: "浅色模式" },
  };
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const lightBtn = renderToStaticMarkup(
      React.createElement(authFull.AuthThemeToggle!, {
        locale,
        mode: "light",
        onChange: () => {},
      }),
    );
    assert.ok(lightBtn.includes('data-testid="auth-theme-toggle"'));
    assert.ok(lightBtn.includes('data-theme-icon="sun"'));
    assert.ok(lightBtn.toLowerCase().includes(expectedToggleAria[locale].light.toLowerCase()));
    assert.match(lightBtn, /title="[^"]+"/);
    assert.match(lightBtn, /aria-label="[^"]+"/);

    const darkBtn = renderToStaticMarkup(
      React.createElement(authFull.AuthThemeToggle!, {
        locale,
        mode: "dark",
        onChange: () => {},
      }),
    );
    assert.ok(darkBtn.includes('data-testid="auth-theme-toggle"'));
    assert.ok(darkBtn.includes('data-theme-icon="moon"'));
    assert.ok(darkBtn.toLowerCase().includes(expectedToggleAria[locale].dark.toLowerCase()));
  }

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const unifiedTopbarSrc = readFileSync(join(WEB_SRC, "shell", "UnifiedTopbar.tsx"), "utf8");
  assert.ok(mainSrc.includes("<AuthThemeToggle"));
  assert.ok(unifiedTopbarSrc.includes('data-testid="unified-theme-toggle"'));
  assert.ok(unifiedTopbarSrc.includes("<LightPullCord"));

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const lightLampHtml = renderToStaticMarkup(
      React.createElement(lampMod.HangingBookLamp, {
        themeMode: "light",
        locale,
      }),
    );
    assert.ok(lightLampHtml.includes('data-testid="book-light-pull-cord"'));
    assert.ok(lightLampHtml.includes('data-cord-active="true"'));
    assert.equal(lightLampHtml.includes("auth-lamp-unlit-switch"), false);
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(lightLampHtml), false);

    const darkLampHtml = renderToStaticMarkup(
      React.createElement(lampMod.HangingBookLamp, {
        themeMode: "dark",
        locale,
      }),
    );
    assert.ok(darkLampHtml.includes('data-testid="book-light-pull-cord"'));
    assert.ok(darkLampHtml.includes('data-cord-active="false"'));
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(darkLampHtml), false);
  }

  assert.equal(typeof turnerFull.computeSpinePageTurn, "function");
  const fwdMid = turnerFull.computeSpinePageTurn!({ direction: "forward", progress: 0.5 });
  assert.equal(fwdMid.active, true);
  assert.equal(fwdMid.rotateYDeg, -90);
  assert.equal(fwdMid.transformOrigin, "left center");
  assert.ok(fwdMid.sheenOpacity > 0.1);
  assert.ok(fwdMid.castShadowOpacity > 0.1);

  const bwdMid = turnerFull.computeSpinePageTurn!({ direction: "backward", progress: 0.5 });
  assert.equal(bwdMid.active, true);
  assert.equal(bwdMid.rotateYDeg, 90);
  assert.equal(bwdMid.transformOrigin, "right center");
  assert.ok(bwdMid.spineShadowOpacity > 0.1);

  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.equal(
    /html\[data-theme="dark"\]\s*\.auth-preview-submit\s*\{[^}]*#F43F5E/i.test(css),
    false,
    "Turning leaf preview submit button must not hardcode bright pink/red #F43F5E",
  );
  assert.ok(css.includes(".auth-book-spine-leaf"));
  assert.ok(css.includes("var(--accent)"));

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const loginSpread = renderToStaticMarkup(
      React.createElement(authFull.AuthShowcase, {
        locale,
        presentationMode: "basic",
        isRegister: false,
        onTryGuest: () => {},
      }),
    );
    const signupSpread = renderToStaticMarkup(
      React.createElement(authFull.AuthShowcase, {
        locale,
        presentationMode: "basic",
        isRegister: true,
        onTryGuest: () => {},
      }),
    );
    assert.ok(loginSpread.includes('data-testid="auth-toc-list"'));
    assert.equal((loginSpread.match(/class="auth-toc-row"/g) ?? []).length, 3);
    assert.equal(loginSpread.includes("auth-bookplate-locales"), false);
    assert.ok(signupSpread.includes('data-testid="auth-study-notes"'));
    assert.equal(signupSpread.includes('data-testid="auth-toc-list"'), false);
    assert.equal(signupSpread.includes("auth-bookplate-locales"), false);
    assert.notEqual(loginSpread, signupSpread);
  }
});

test("UX-AUTH-12-A: seamless single-sheet spine turn, held lamp drag suspension, and preview heading/layout parity", async () => {
  const turnerSheet = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    computeSpinePageTurn: (params: {
      direction: "forward" | "backward";
      progress: number;
    }) => {
      active: boolean;
      progress: number;
      rotateYDeg: number;
      stripCount?: number;
      elevationScale?: number;
      sheenOpacity: number;
      sheenPosPct?: number;
      spineShadowOpacity: number;
      castShadowOpacity: number;
      edgeHighlightOpacity?: number;
    };
  };

  for (const direction of ["forward", "backward"] as const) {
    for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
      const geom = turnerSheet.computeSpinePageTurn({ direction, progress });
      assert.equal(geom.stripCount, 0, `${direction} p=${progress} must use single seamless sheet (stripCount === 0)`);
      assert.equal(geom.elevationScale, 1, `${direction} p=${progress} must lock elevationScale === 1`);
      assert.equal(typeof geom.sheenPosPct, "number");
      assert.equal(typeof geom.edgeHighlightOpacity, "number");
    }
    const restStart = turnerSheet.computeSpinePageTurn({ direction, progress: 0 });
    const mid = turnerSheet.computeSpinePageTurn({ direction, progress: 0.5 });
    const restEnd = turnerSheet.computeSpinePageTurn({ direction, progress: 1 });
    assert.equal(restStart.active, false);
    assert.equal(restStart.sheenOpacity, 0);
    assert.equal(restStart.edgeHighlightOpacity, 0);
    assert.equal(mid.active, true);
    assert.ok(mid.sheenOpacity > 0.2);
    assert.ok((mid.edgeHighlightOpacity ?? 0) > 0.2);
    assert.equal(restEnd.sheenOpacity, 0);
    assert.equal(restEnd.edgeHighlightOpacity, 0);
  }

  const lampHold = (await import(
    new URL("../apps/web/src/book-hanging-lamp.tsx", import.meta.url).href
  )) as {
    computeHeldLampTheta?: (params: {
      deltaX: number;
      deltaY?: number;
      pivotHeight?: number;
    }) => number;
    resolveHeldLampState?: (
      current: { y: number; vy: number; theta: number; omega: number; light: number },
      params: { deltaX: number; deltaY?: number; pivotHeight?: number },
    ) => { y: number; vy: number; theta: number; omega: number; light: number };
    stepLampPhysics: (
      state: { y: number; vy: number; theta: number; omega: number; light: number },
      targetActive: boolean,
      dt: number,
      options?: { isDragging?: boolean },
    ) => {
      state: { y: number; vy: number; theta: number; omega: number; light: number };
      settled: boolean;
    };
  };

  assert.equal(typeof lampHold.computeHeldLampTheta, "function");
  assert.equal(typeof lampHold.resolveHeldLampState, "function");

  const heldTheta = lampHold.computeHeldLampTheta!({ deltaX: 220, deltaY: 0 });
  const heldDeg = Math.abs((heldTheta * 180) / Math.PI);
  assert.ok(heldDeg >= 15, `Expected held angle >= 15deg for +220px drag, got ${heldDeg}`);

  let heldState = lampHold.resolveHeldLampState!(
    { y: lampMod.LAMP_SETTLED_Y, vy: 0, theta: 0, omega: 0, light: 1 },
    { deltaX: 220, deltaY: 0 },
  );
  for (let i = 0; i < 90; i++) {
    const stepped = lampHold.stepLampPhysics(heldState, true, 0.016, { isDragging: true });
    heldState = stepped.state;
  }
  assert.ok(
    Math.abs(heldState.theta - heldTheta) < 1e-6,
    `Expected held theta to remain locked while isDragging=true, got ${heldState.theta} vs ${heldTheta}`,
  );

  let releasedState = heldState;
  let settledAfterRelease = false;
  for (let i = 0; i < 400; i++) {
    const stepped = lampHold.stepLampPhysics(releasedState, true, 0.016, { isDragging: false });
    releasedState = stepped.state;
    if (stepped.settled) {
      settledAfterRelease = true;
      break;
    }
  }
  assert.equal(settledAfterRelease, true);
  assert.equal(releasedState.theta, 0);

  const lampSrc = readFileSync(join(WEB_SRC, "book-hanging-lamp.tsx"), "utf8");
  assert.ok(lampSrc.includes("draggable={false}"));
  assert.ok(lampSrc.includes("onDragStart"));

  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.equal(authSrc.includes('data-testid="book-spine-strip"'), false);
  assert.ok(authSrc.includes('data-testid="book-spine-leaf"'));
  assert.ok(authSrc.includes('data-testid="book-preview-heading"'));
  assert.ok(authSrc.includes("auth-error-slot"));
  assert.equal(
    css.includes('.auth-form[data-book-curling="true"] .auth-header,'),
    false,
    "Descendant selector must not hide .auth-header inside turning preview",
  );
  assert.ok(css.includes('.auth-form[data-book-curling="true"] > .auth-header'));
  assert.ok(css.includes(".auth-book-spine-face"));
});

test("UX-AUTH-13-A: TC-01..TC-05 shared book color tokens, 2-rAF handoff, opposite folio alignment, traveling orbital motif, ruled notebook inputs, and mobile split-turn guard", async () => {
  const turnerModFull = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    DESKTOP_BOOK_MIN_WIDTH_PX?: number;
    shouldEnableBookPageCurl: (params: {
      presentationMode: PresentationMode;
      reducedMotion?: boolean;
      viewportWidth?: number;
    }) => boolean;
    computeSpinePageTurn: (params: {
      direction: "forward" | "backward";
      progress: number;
    }) => {
      stripCount?: number;
      elevationScale?: number;
      sheenPosPct?: number;
      edgeHighlightOpacity?: number;
    };
  };

  assert.equal(turnerModFull.DESKTOP_BOOK_MIN_WIDTH_PX, 861);
  assert.equal(
    turnerModFull.shouldEnableBookPageCurl({ presentationMode: "basic", viewportWidth: 860 }),
    false,
  );
  assert.equal(
    turnerModFull.shouldEnableBookPageCurl({ presentationMode: "basic", viewportWidth: 320 }),
    false,
  );
  assert.equal(
    turnerModFull.shouldEnableBookPageCurl({ presentationMode: "basic", viewportWidth: 861 }),
    true,
  );
  assert.equal(
    turnerModFull.shouldEnableBookPageCurl({ presentationMode: "basic", viewportWidth: 1280 }),
    true,
  );

  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  assert.ok(css.includes("--auth-book-tab-active-bg:"));
  assert.ok(css.includes("--auth-book-tab-active-fg:"));
  assert.ok(css.includes("--auth-book-submit-bg:"));
  assert.ok(css.includes("--auth-book-submit-bg-image:"));
  assert.ok(css.includes("--auth-book-submit-fg:"));
  assert.ok(css.includes("--auth-book-spine-border:"));
  assert.ok(css.includes("border-left: 1px solid var(--auth-book-spine-border)"));
  assert.ok(css.includes("border-right: 1px solid var(--auth-book-spine-border)"));

  assert.ok(authSrc.includes('"handoff"'));
  assert.ok(authSrc.includes("data-book-handoff"));
  assert.ok(authSrc.includes("data-curl-committed"));
  assert.ok(css.includes('[data-book-handoff="true"]'));
  assert.ok(css.includes('[data-curl-phase="handoff"]'));

  assert.ok(css.includes("max-width: none !important;"));
  assert.ok(css.includes(".auth-bookplate-preview-title"));

  assert.equal(authSrc.includes("<AuthAmbientBackdrop"), false);
  assert.ok(authSrc.includes('data-testid="auth-folio-orbital-motif"'));
  assert.ok(authSrc.includes('layer="static"'));
  assert.ok(authSrc.includes('layer="turning"'));
  assert.ok(css.includes(".auth-folio-orbital-motif"));
  assert.ok(css.includes('.auth-form[data-book-curling="true"] > .auth-folio-orbital-motif'));

  const basicLoginHtml = renderToStaticMarkup(
    React.createElement(authMod.Auth, {
      locale: "vi",
      presentationMode: "basic",
      initialRegister: false,
      onUser: () => {},
    }),
  );
  assert.ok(basicLoginHtml.includes('data-testid="auth-folio-orbital-motif"'));
  assert.ok(basicLoginHtml.includes('data-motif-layer="static"'));
  assert.equal(FORBIDDEN_WARM_HEX_RE.test(basicLoginHtml), false);

  const cinematicLoginHtml = renderToStaticMarkup(
    React.createElement(authMod.Auth, {
      locale: "vi",
      presentationMode: "cinematic",
      initialRegister: false,
      onUser: () => {},
    }),
  );
  assert.equal(cinematicLoginHtml.includes('data-testid="auth-folio-orbital-motif"'), false);

  assert.ok(css.includes("--auth-book-rule-color:"));
  assert.ok(css.includes("--auth-book-rule-focus:"));
  assert.ok(css.includes("--auth-book-rule-invalid:"));
  assert.ok(css.includes("border-top: 0 !important;"));
  assert.ok(css.includes("border-left: 0 !important;"));
  assert.ok(css.includes("border-right: 0 !important;"));
  assert.ok(css.includes("border-radius: 0 !important;"));
  assert.ok(css.includes(":-webkit-autofill"));
  assert.ok(css.includes("-webkit-text-fill-color:"));
  assert.ok(css.includes('input[aria-invalid="true"]'));
  assert.ok(css.includes('input[type="date"]'));
  assert.ok(css.includes("::-webkit-calendar-picker-indicator"));

  const mobileBlock = css.match(/@media\s*\(max-width:\s*860px\)\s*\{[\s\S]*?\n\}/);
  assert.ok(mobileBlock, "Expected @media (max-width: 860px) block");
  assert.ok(mobileBlock[0].includes(".auth-book-curl-overlay"));
  assert.ok(mobileBlock[0].includes("display: none !important;"));
});

test("UX-AUTH-14-A: TC-06..TC-09 mobile fixed-color hardcover 1A, book-bottom dovetail silk ribbons 2A, 4-transition left-spine turner, and input id/name hygiene", async () => {
  const turnerMobile = (await import(
    new URL("../apps/web/src/book-page-turner.ts", import.meta.url).href
  )) as {
    NOTEBOOK_VISIT_STORAGE_KEY?: string;
    NOTEBOOK_VISIT_STALE_MS?: number;
    MOBILE_OS_EDGE_GUARD_PX?: number;
    MOBILE_DRAG_INTENT_MIN_PX?: number;
    MOBILE_DRAG_HORIZONTAL_RATIO?: number;
    classifyNotebookVisit?: (
      raw: string | null | undefined,
      nowMs?: number,
    ) => "new" | "returning-recent" | "returning-stale";
    resolveMobileCoverTargetRegister?: (
      state: "new" | "returning-recent" | "returning-stale",
    ) => boolean;
    serializeNotebookVisitMarker?: (nowMs?: number) => string;
    shouldEnableMobileBookTurn?: (params: {
      presentationMode: PresentationMode;
      reducedMotion?: boolean;
      viewportWidth?: number;
    }) => boolean;
    isWithinMobileOsEdgeGuard?: (params: {
      clientX: number;
      viewportWidth: number;
      edgeGuardPx?: number;
    }) => boolean;
    classifyMobileDragIntent?: (params: {
      deltaX: number;
      deltaY: number;
    }) => "pending" | "horizontal" | "vertical";
    resolveMobileDragTurnKind?: (params: {
      isBookOpen: boolean;
      isRegister: boolean;
      deltaX: number;
    }) => "open-cover" | "close-cover" | "interior-forward" | "interior-backward" | null;
    computeMobileSpineTurn?: (params: {
      kind: "open-cover" | "close-cover" | "interior-forward" | "interior-backward";
      progress: number;
    }) => {
      active: boolean;
      kind: string;
      progress: number;
      rotateYDeg: number;
      transformOrigin: "left center";
      sheenOpacity: number;
      spineShadowOpacity: number;
      castShadowOpacity: number;
    };
  };

  assert.equal(turnerMobile.NOTEBOOK_VISIT_STORAGE_KEY, "polyglot.auth.notebook-visit.v1");
  assert.equal(turnerMobile.NOTEBOOK_VISIT_STALE_MS, 30 * 24 * 60 * 60 * 1000);
  assert.equal(typeof turnerMobile.classifyNotebookVisit, "function");
  assert.equal(typeof turnerMobile.resolveMobileCoverTargetRegister, "function");
  assert.equal(typeof turnerMobile.serializeNotebookVisitMarker, "function");

  const nowMs = 1_790_000_000_000;
  assert.equal(turnerMobile.classifyNotebookVisit!(null, nowMs), "new");
  assert.equal(turnerMobile.classifyNotebookVisit!("", nowMs), "new");
  assert.equal(turnerMobile.classifyNotebookVisit!("{bad-json", nowMs), "new");
  assert.equal(
    turnerMobile.classifyNotebookVisit!(
      JSON.stringify({ hasAccount: false, lastActiveAt: nowMs - 1000 }),
      nowMs,
    ),
    "new",
  );
  assert.equal(
    turnerMobile.classifyNotebookVisit!(
      JSON.stringify({ hasAccount: true, lastActiveAt: nowMs - 5 * 24 * 60 * 60 * 1000 }),
      nowMs,
    ),
    "returning-recent",
  );
  assert.equal(
    turnerMobile.classifyNotebookVisit!(
      JSON.stringify({ hasAccount: true, lastActiveAt: nowMs - 30 * 24 * 60 * 60 * 1000 }),
      nowMs,
    ),
    "returning-stale",
  );
  assert.equal(turnerMobile.resolveMobileCoverTargetRegister!("new"), true);
  assert.equal(turnerMobile.resolveMobileCoverTargetRegister!("returning-recent"), false);
  assert.equal(turnerMobile.resolveMobileCoverTargetRegister!("returning-stale"), false);

  const serialized = turnerMobile.serializeNotebookVisitMarker!(nowMs);
  const parsedMarker = JSON.parse(serialized) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsedMarker).sort(), ["hasAccount", "lastActiveAt"]);
  assert.equal(parsedMarker.hasAccount, true);
  assert.equal(parsedMarker.lastActiveAt, nowMs);

  assert.ok((turnerMobile.MOBILE_OS_EDGE_GUARD_PX ?? 0) >= 20);
  assert.equal(turnerMobile.MOBILE_DRAG_INTENT_MIN_PX, 8);
  assert.equal(turnerMobile.MOBILE_DRAG_HORIZONTAL_RATIO, 1.25);
  assert.equal(
    turnerMobile.shouldEnableMobileBookTurn!({
      presentationMode: "basic",
      reducedMotion: true,
      viewportWidth: 390,
    }),
    true,
  );
  assert.equal(
    turnerMobile.shouldEnableMobileBookTurn!({
      presentationMode: "basic",
      reducedMotion: false,
      viewportWidth: 860,
    }),
    true,
  );
  assert.equal(
    turnerMobile.shouldEnableMobileBookTurn!({
      presentationMode: "basic",
      reducedMotion: false,
      viewportWidth: 861,
    }),
    false,
  );
  assert.equal(
    turnerMobile.shouldEnableMobileBookTurn!({
      presentationMode: "cinematic",
      reducedMotion: false,
      viewportWidth: 390,
    }),
    false,
  );

  assert.equal(turnerMobile.isWithinMobileOsEdgeGuard!({ clientX: 10, viewportWidth: 390 }), true);
  assert.equal(turnerMobile.isWithinMobileOsEdgeGuard!({ clientX: 380, viewportWidth: 390 }), true);
  assert.equal(turnerMobile.isWithinMobileOsEdgeGuard!({ clientX: 260, viewportWidth: 390 }), false);

  assert.equal(turnerMobile.classifyMobileDragIntent!({ deltaX: 4, deltaY: 3 }), "pending");
  assert.equal(turnerMobile.classifyMobileDragIntent!({ deltaX: 4, deltaY: 80 }), "vertical");
  assert.equal(turnerMobile.classifyMobileDragIntent!({ deltaX: -120, deltaY: 12 }), "horizontal");

  assert.equal(
    turnerMobile.resolveMobileDragTurnKind!({ isBookOpen: false, isRegister: false, deltaX: -80 }),
    "open-cover",
  );
  assert.equal(
    turnerMobile.resolveMobileDragTurnKind!({ isBookOpen: true, isRegister: false, deltaX: -80 }),
    "interior-forward",
  );
  assert.equal(
    turnerMobile.resolveMobileDragTurnKind!({ isBookOpen: true, isRegister: true, deltaX: 80 }),
    "interior-backward",
  );
  assert.equal(
    turnerMobile.resolveMobileDragTurnKind!({ isBookOpen: true, isRegister: false, deltaX: 80 }),
    "close-cover",
  );

  for (const kind of [
    "open-cover",
    "close-cover",
    "interior-forward",
    "interior-backward",
  ] as const) {
    const startGeom = turnerMobile.computeMobileSpineTurn!({ kind, progress: 0 });
    const midGeom = turnerMobile.computeMobileSpineTurn!({ kind, progress: 0.5 });
    assert.equal(startGeom.active, false);
    assert.equal(midGeom.active, true);
    assert.equal(midGeom.kind, kind);
    assert.equal(midGeom.transformOrigin, "left center");
    assert.notEqual(midGeom.rotateYDeg, 0);
    assert.ok(midGeom.sheenOpacity > 0.1);
    assert.ok(midGeom.spineShadowOpacity > 0.1);
    assert.ok(midGeom.castShadowOpacity > 0.1);
  }

  const expectedRibbons: Record<Locale, { login: string; signup: string; back: string }> = {
    vi: { login: "Đăng nhập", signup: "Tạo tài khoản", back: "Đóng về bìa sổ" },
    en: { login: "Sign in", signup: "Create account", back: "Close to cover" },
    zh: { login: "登录", signup: "创建账户", back: "合上封面" },
  };
  const authFull = authMod as unknown as {
    Auth: React.ComponentType<{
      locale: Locale;
      onUser: (u: User) => void;
      initialRegister?: boolean;
      initialMfaRequired?: boolean;
      turnstileSiteKey?: string;
      presentationMode?: PresentationMode;
    }>;
  };

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const coverHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        onUser: () => {},
      }),
    );
    assert.ok(coverHtml.includes('data-testid="auth-mobile-book-shell"'));
    assert.ok(coverHtml.includes('data-testid="auth-mobile-hardcover"'));
    assert.ok(coverHtml.includes('data-testid="auth-mobile-ribbons"'));
    assert.ok(coverHtml.includes('data-testid="auth-mobile-ribbon-login"'));
    assert.ok(coverHtml.includes('data-testid="auth-mobile-ribbon-signup"'));
    assert.ok(coverHtml.includes(`aria-label="${expectedRibbons[locale].login}"`));
    assert.ok(coverHtml.includes(`title="${expectedRibbons[locale].login}"`));
    assert.ok(coverHtml.includes(`aria-label="${expectedRibbons[locale].signup}"`));
    assert.ok(coverHtml.includes(`title="${expectedRibbons[locale].signup}"`));
    const openInteriorHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        initialRegister: false,
        onUser: () => {},
      }),
    );
    assert.ok(openInteriorHtml.includes('data-testid="auth-mobile-spine-close"'));
    assert.ok(openInteriorHtml.includes(`aria-label="${expectedRibbons[locale].back}"`));
    assert.ok(openInteriorHtml.includes(`title="${expectedRibbons[locale].back}"`));
    assert.equal(coverHtml.includes("POLYGLOT · EDITION"), false);
    assert.equal(coverHtml.includes("EN · 中文 · VI"), false);
    assert.equal(coverHtml.includes("Một chút mỗi ngày."), false);
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(coverHtml), false);

    const coverSection = coverHtml.match(
      /data-testid="auth-mobile-hardcover"[\s\S]*?<\/div><\/div>/,
    );
    assert.ok(coverSection, `Expected closed hardcover markup for ${locale}`);
    assert.ok(coverSection[0].includes("polyglot"));
    assert.equal(coverSection[0].includes("<button"), false);
  }

  for (const variant of [
    { initialRegister: false },
    { initialRegister: true },
    { initialRegister: false, initialMfaRequired: true },
    { initialRegister: true, turnstileSiteKey: "0x4AAAAAAA_ID_CHECK" },
  ]) {
    const html = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale: "en",
        presentationMode: "basic",
        onUser: () => {},
        ...variant,
      }),
    );
    const inputs = html.match(/<input\b[^>]*>/g) ?? [];
    assert.ok(inputs.length >= 2);
    for (const tag of inputs) {
      assert.match(tag, /\bid="[^"]+"/, `Input missing non-empty id: ${tag}`);
      assert.match(tag, /\bname="[^"]+"/, `Input missing non-empty name: ${tag}`);
    }
  }

  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.ok(css.includes(".auth-mobile-hardcover"));
  assert.ok(css.includes("#162238"));
  assert.ok(css.includes(".auth-mobile-ribbons"));
  assert.ok(css.includes("clip-path: polygon("));
  assert.ok(css.includes(".auth-mobile-ribbon.is-login"));
  assert.ok(css.includes(".auth-mobile-ribbon.is-signup"));
  assert.ok(css.includes(".auth-mobile-turn-overlay"));
  assert.ok(css.includes(".tabs.auth-tabs-glass"));
  assert.equal(FORBIDDEN_WARM_HEX_RE.test(css), false);
});

test("UX-AUTH-15-A: TC-10..TC-13 mobile flip parity, Signup legal notice vi/en/zh links, Auth cookie clearance, and document-wide form field id/name hygiene", () => {
  const authFull = authMod as unknown as {
    Auth: React.ComponentType<{
      locale: Locale;
      onUser: (u: User) => void;
      initialRegister?: boolean;
      initialMfaRequired?: boolean;
      turnstileSiteKey?: string;
      presentationMode?: PresentationMode;
    }>;
  };
  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const cookieSrc = readFileSync(join(WEB_SRC, "cookie-consent.tsx"), "utf8");

  assert.ok(authSrc.includes('data-testid="auth-mobile-preview-header"'));
  assert.ok(authSrc.includes('data-testid="auth-mobile-preview-heading"'));
  assert.ok(authSrc.includes('data-testid="auth-mobile-preview-first-input"'));
  assert.ok(authSrc.includes('data-testid="auth-mobile-preview-submit"'));
  assert.ok(authSrc.includes('data-testid="auth-mobile-cover-guest-wrap"'));
  assert.ok(authSrc.includes('data-testid="auth-preview-legal-notice"'));
  assert.ok(authSrc.includes("--mobile-turn-min-h"));
  assert.ok(authSrc.includes("data-mobile-handoff"));
  assert.ok(css.includes('[data-mobile-handoff="true"]'));
  assert.ok(css.includes("--mobile-page-padding"));
  assert.ok(css.includes("--mobile-turn-min-h"));
  assert.ok(css.includes(".auth-preview-form.is-signup .auth-preview-input"));

  const expectedLegal: Record<
    Locale,
    { prefix: string; terms: string; and: string; privacy: string; suffix: string }
  > = {
    vi: {
      prefix: "Tôi đồng ý với ",
      terms: "Điều khoản",
      and: " và ",
      privacy: "Quyền riêng tư",
      suffix: "",
    },
    en: {
      prefix: "I agree to the ",
      terms: "Terms",
      and: " and ",
      privacy: "Privacy Policy",
      suffix: "",
    },
    zh: {
      prefix: "我同意",
      terms: "使用条款",
      and: "与",
      privacy: "隐私政策",
      suffix: "",
    },
  };

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const signupHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        initialRegister: true,
        onUser: () => {},
      }),
    );
    assert.ok(
      signupHtml.includes('data-testid="auth-signup-legal-notice"'),
      `Signup (${locale}) must render legal notice`,
    );
    assert.ok(
      signupHtml.includes('href="#terms"') &&
        signupHtml.includes('data-testid="auth-signup-terms-link"'),
      `Signup (${locale}) must link Terms to #terms`,
    );
    assert.ok(
      signupHtml.includes('href="#privacy"') &&
        signupHtml.includes('data-testid="auth-signup-privacy-link"'),
      `Signup (${locale}) must link Privacy to #privacy`,
    );
    const exp = expectedLegal[locale];
    const plainText = signupHtml.replace(/<[^>]+>/g, "");
    assert.ok(
      plainText.includes(`${exp.prefix}${exp.terms}${exp.and}${exp.privacy}${exp.suffix}`),
      `Signup (${locale}) must render exact localized legal copy`,
    );
    assert.equal(
      signupHtml.includes('id="auth-signup-legal-consent"'),
      true,
      `Signup (${locale}) must render native ToS checkbox`,
    );
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(signupHtml), false);

    const loginHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        initialRegister: false,
        onUser: () => {},
      }),
    );
    assert.equal(
      loginHtml.includes('data-testid="auth-signup-legal-notice"'),
      false,
      `Login (${locale}) must NOT render signup legal notice`,
    );

    const closedCoverHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        onUser: () => {},
      }),
    );
    const coverSection = closedCoverHtml.match(
      /data-testid="auth-mobile-hardcover"[\s\S]*?<\/div><\/div>/,
    );
    assert.ok(coverSection);
    assert.equal(
      coverSection[0].includes("auth-signup-legal-notice"),
      false,
      `Closed hardcover (${locale}) must NOT contain signup legal notice`,
    );
  }

  assert.ok(css.includes(".auth-layout .cookie-consent-banner"));
  assert.ok(css.includes(".auth-layout:has(.cookie-consent-banner)"));
  assert.equal(FORBIDDEN_WARM_HEX_RE.test(css), false);

  const localeSelectMatch = mainSrc.match(/const localeSelectControl = \(\s*<select[\s\S]*?>/);
  assert.ok(localeSelectMatch, "Expected localeSelectControl <select> in main.tsx");
  assert.match(localeSelectMatch[0], /\bid="[^"]+"/);
  assert.match(localeSelectMatch[0], /\bname="[^"]+"/);

  const cookieCheckboxMatch = cookieSrc.match(/<input[\s\S]*?data-testid="cookie-ui-prefs-checkbox"[\s\S]*?\/>/);
  assert.ok(cookieCheckboxMatch, "Expected cookie-ui-prefs-checkbox <input> in cookie-consent.tsx");
  assert.match(cookieCheckboxMatch[0], /\bid="[^"]+"/);
  assert.match(cookieCheckboxMatch[0], /\bname="[^"]+"/);
});

test("UX-AUTH-16-A: desktop tablist ARIA roles, mobile hardcover label parity, quiet spine close strip, >=10 legal sections, and scroll-gated signup legal modal", async () => {
  const authFull = authMod as unknown as {
    Auth: React.ComponentType<{
      locale: Locale;
      onUser: (u: User) => void;
      initialRegister?: boolean;
      presentationMode?: PresentationMode;
      initialLegalModalTab?: "terms" | "privacy" | null;
    }>;
    AuthLegalModal?: React.ComponentType<{
      open: boolean;
      locale: Locale;
      activeTab: "terms" | "privacy";
      doc?: { title: string; subtitle: string; sections: ReadonlyArray<{ heading: string }> } | null;
      onTabChange: (tab: "terms" | "privacy") => void;
      onAccept: () => void;
      onClose: () => void;
    }>;
  };
  const legalMod = (await import(
    new URL("../apps/web/src/legal-pages.tsx", import.meta.url).href
  )) as {
    LegalPages: React.ComponentType<{ page: "privacy" | "terms" | "cookies" | "credits"; locale: Locale }>;
    getLegalDocument?: (page: "privacy" | "terms" | "cookies" | "credits", locale: Locale) => {
      title: string;
      subtitle: string;
      sections: ReadonlyArray<{ heading: string }>;
    };
  };
  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const loginHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        initialRegister: false,
        onUser: () => {},
      }),
    );
    const tablistMatch = loginHtml.match(/<div[^>]*role="tablist"[^>]*>([\s\S]*?)<\/div>/);
    assert.ok(tablistMatch, `Expected role="tablist" for ${locale}`);
    const tabButtons = tablistMatch[1]!.match(/<button\b[^>]*>/g) ?? [];
    assert.equal(tabButtons.length, 2, `Expected 2 tab buttons inside tablist for ${locale}`);
    for (const btn of tabButtons) {
      assert.ok(btn.includes('role="tab"'), `Tab button (${locale}) missing role="tab": ${btn}`);
      assert.match(btn, /aria-selected="(?:true|false)"/, `Tab button (${locale}) missing aria-selected: ${btn}`);
      assert.equal(btn.includes("aria-pressed="), false, `Tab button (${locale}) must not set aria-pressed on role="tab"`);
    }

    const coverHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        onUser: () => {},
      }),
    );
    const hardcoverMatch = coverHtml.match(/<div[^>]*data-testid="auth-mobile-hardcover"[^>]*>/);
    assert.ok(hardcoverMatch, `Expected auth-mobile-hardcover for ${locale}`);
    const ariaMatch = hardcoverMatch[0].match(/aria-label="([^"]+)"/);
    assert.ok(ariaMatch && ariaMatch[1]!.toLowerCase().includes("polyglot."), `Hardcover aria-label (${locale}) must include "polyglot.": ${hardcoverMatch[0]}`);

    assert.equal(loginHtml.includes("auth-mobile-cover-back-btn"), false, `Visible return-to-cover icon button must be removed (${locale})`);
    assert.ok(loginHtml.includes('data-testid="auth-mobile-spine-close"'), `Quiet left-spine edge trigger must render on open interior (${locale})`);
    const spineMatch = loginHtml.match(/<button[^>]*data-testid="auth-mobile-spine-close"[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(spineMatch);
    assert.equal(spineMatch[1]!.includes("<svg"), false, `Spine edge close trigger (${locale}) must have zero visible icon`);

    assert.equal(typeof legalMod.getLegalDocument, "function", "legal-pages.tsx must export getLegalDocument");
    const termsDoc = legalMod.getLegalDocument!("terms", locale);
    const privacyDoc = legalMod.getLegalDocument!("privacy", locale);
    assert.ok(termsDoc.sections.length >= 10, `Terms (${locale}) must have >= 10 sections, got ${termsDoc.sections.length}`);
    assert.ok(privacyDoc.sections.length >= 10, `Privacy (${locale}) must have >= 10 sections, got ${privacyDoc.sections.length}`);
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(renderToStaticMarkup(React.createElement(legalMod.LegalPages, { page: "terms", locale }))), false);

    assert.equal(typeof authFull.AuthLegalModal, "function", "auth-form.tsx must export AuthLegalModal");
    const termsModalHtml = renderToStaticMarkup(
      React.createElement(authFull.AuthLegalModal!, {
        open: true,
        locale,
        activeTab: "terms",
        doc: termsDoc,
        onTabChange: () => {},
        onAccept: () => {},
        onClose: () => {},
      }),
    );
    assert.ok(termsModalHtml.includes('role="dialog"'), `Legal modal (${locale}) must render role="dialog"`);
    assert.ok(termsModalHtml.includes('aria-modal="true"'), `Legal modal (${locale}) must render aria-modal="true"`);
    assert.ok(termsModalHtml.includes('data-testid="auth-legal-modal-close"'), `Legal modal (${locale}) must render explicit X close button`);
    assert.equal(termsModalHtml.includes('data-testid="auth-legal-modal-scroll-hint"'), false, `Legal modal (${locale}) must NOT render scroll hint`);
    const acceptTerms = termsModalHtml.match(/<button[^>]*data-testid="auth-legal-modal-accept"[^>]*>/);
    assert.ok(acceptTerms && !acceptTerms[0].includes("disabled"), `Legal modal (${locale}) Accept button must be immediately enabled`);
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(termsModalHtml), false);

    const privacyModalHtml = renderToStaticMarkup(
      React.createElement(authFull.AuthLegalModal!, {
        open: true,
        locale,
        activeTab: "privacy",
        doc: privacyDoc,
        onTabChange: () => {},
        onAccept: () => {},
        onClose: () => {},
      }),
    );
    const acceptPrivacy = privacyModalHtml.match(/<button[^>]*data-testid="auth-legal-modal-accept"[^>]*>/);
    assert.ok(acceptPrivacy && !acceptPrivacy[0].includes("disabled"), `Legal modal (${locale}) Accept button must stay enabled on Privacy tab`);
  }

  assert.equal(css.includes(".auth-mobile-cover-back-btn"), false, "CSS must remove obsolete .auth-mobile-cover-back-btn");
  assert.ok(css.includes(".auth-mobile-spine-close-strip"), "CSS must define quiet .auth-mobile-spine-close-strip");
  assert.ok(css.includes(".auth-legal-modal"), "CSS must style .auth-legal-modal");
  assert.ok(authSrc.includes("data-backdrop-dismiss=\"false\""), "Legal modal backdrop must explicitly forbid backdrop-click dismissal");
});

test("UX-AUTH-17-A: native Signup ToS checkbox 1A, zero AI-slop legal pill/scroll-lock, single persistent mobile guest link, and single-source turning mirror parity", async () => {
  const authFull = authMod as unknown as {
    Auth: React.ComponentType<{
      locale: Locale;
      onUser: (u: User) => void;
      initialRegister?: boolean;
      presentationMode?: PresentationMode;
    }>;
    AuthLegalModal: React.ComponentType<{
      open: boolean;
      locale: Locale;
      activeTab: "terms" | "privacy";
      doc?: { title: string; subtitle: string; sections: ReadonlyArray<{ heading: string }> } | null;
      onTabChange: (tab: "terms" | "privacy") => void;
      onAccept: () => void;
      onClose: () => void;
    }>;
    AuthFormMirrorFields: React.ComponentType<{
      locale: Locale;
      targetRegister: boolean;
      legalAccepted?: boolean;
      surface: "desktop" | "mobile";
    }>;
  };
  const legalMod = (await import(
    new URL("../apps/web/src/legal-pages.tsx", import.meta.url).href
  )) as {
    getLegalDocument: (page: "privacy" | "terms", locale: Locale) => {
      title: string;
      subtitle: string;
      sections: ReadonlyArray<{ heading: string }>;
    };
  };

  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const i18nSrc = readFileSync(join(WEB_SRC, "i18n.ts"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  const expectedCheckboxCopy: Record<Locale, string> = {
    vi: "Tôi đồng ý với Điều khoản và Quyền riêng tư",
    en: "I agree to the Terms and Privacy Policy",
    zh: "我同意使用条款与隐私政策",
  };
  const expectedAcceptLabel: Record<Locale, string> = {
    vi: "Tôi đồng ý",
    en: "I agree",
    zh: "我同意",
  };

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const signupHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        initialRegister: true,
        onUser: () => {},
      }),
    );
    const checkboxTag = signupHtml.match(/<input\b[^>]*type="checkbox"[^>]*>/);
    assert.ok(checkboxTag, `Signup (${locale}) must render a native checkbox input`);
    assert.ok(
      checkboxTag[0].includes('id="auth-signup-legal-consent"'),
      `Signup (${locale}) checkbox must have id="auth-signup-legal-consent"`,
    );
    assert.ok(
      checkboxTag[0].includes('name="legalConsent"'),
      `Signup (${locale}) checkbox must have name="legalConsent"`,
    );
    const checkboxIdx = signupHtml.indexOf('id="auth-signup-legal-consent"');
    const submitIdx = signupHtml.indexOf("auth-submit-btn");
    assert.ok(
      checkboxIdx > -1 && submitIdx > -1 && checkboxIdx < submitIdx,
      `Signup (${locale}) ToS checkbox must appear directly above Submit button`,
    );
    const plainText = signupHtml.replace(/<[^>]+>/g, "");
    assert.ok(
      plainText.includes(expectedCheckboxCopy[locale]),
      `Signup (${locale}) must render clean checkbox label "${expectedCheckboxCopy[locale]}"`,
    );
    assert.equal(
      signupHtml.includes("auth-signup-legal-accepted"),
      false,
      `Signup (${locale}) must NOT render green accepted pill`,
    );
    assert.equal(
      signupHtml.includes("auth-mobile-interior-footer"),
      false,
      `Signup (${locale}) must NOT render duplicate mobile interior guest link`,
    );
    assert.ok(
      signupHtml.includes('data-testid="auth-mobile-cover-guest-wrap"'),
      `Signup (${locale}) must keep single persistent mobile desk guest link`,
    );
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(signupHtml), false);

    const loginHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        initialRegister: false,
        onUser: () => {},
      }),
    );
    assert.equal(
      loginHtml.includes("auth-signup-legal-consent"),
      false,
      `Login (${locale}) must NOT render ToS checkbox`,
    );
    assert.equal(
      loginHtml.includes('type="checkbox"'),
      false,
      `Login (${locale}) must NOT render any checkbox`,
    );
    assert.equal(
      loginHtml.includes("auth-mobile-interior-footer"),
      false,
      `Login (${locale}) must NOT render duplicate mobile interior guest link`,
    );
    assert.ok(
      loginHtml.includes('data-testid="auth-mobile-cover-guest-wrap"'),
      `Login (${locale}) must keep single persistent mobile desk guest link`,
    );

    const coverHtml = renderToStaticMarkup(
      React.createElement(authFull.Auth, {
        locale,
        presentationMode: "basic",
        onUser: () => {},
      }),
    );
    const coverSection = coverHtml.match(
      /data-testid="auth-mobile-hardcover"[\s\S]*?<\/div><\/div>/,
    );
    assert.ok(coverSection);
    assert.equal(
      coverSection[0].includes("auth-signup-legal-consent"),
      false,
      `Closed cover (${locale}) must NOT contain ToS checkbox`,
    );

    const termsDoc = legalMod.getLegalDocument("terms", locale);
    const modalHtml = renderToStaticMarkup(
      React.createElement(authFull.AuthLegalModal, {
        open: true,
        locale,
        activeTab: "terms",
        doc: termsDoc,
        onTabChange: () => {},
        onAccept: () => {},
        onClose: () => {},
      }),
    );
    assert.ok(modalHtml.includes('role="dialog"'));
    assert.ok(modalHtml.includes('aria-modal="true"'));
    assert.ok(modalHtml.includes('data-backdrop-dismiss="false"'));
    assert.ok(modalHtml.includes('data-testid="auth-legal-modal-close"'));
    assert.equal(
      modalHtml.includes("auth-legal-modal-scroll-hint"),
      false,
      `Legal modal (${locale}) must NOT render scroll-to-bottom hint banner`,
    );
    const acceptMatch = modalHtml.match(
      /<button[^>]*data-testid="auth-legal-modal-accept"[^>]*>([\s\S]*?)<\/button>/,
    );
    assert.ok(acceptMatch, `Legal modal (${locale}) must render Accept button`);
    assert.equal(
      acceptMatch[0].includes("disabled"),
      false,
      `Legal modal (${locale}) Accept button must be immediately enabled without scroll lock`,
    );
    assert.equal(
      acceptMatch[1]!.trim(),
      expectedAcceptLabel[locale],
      `Legal modal (${locale}) Accept button label must be "${expectedAcceptLabel[locale]}"`,
    );
  }

  assert.equal(authSrc.includes("auth-signup-legal-accepted"), false);
  assert.equal(authSrc.includes("legalModalAcceptedBadge"), false);
  assert.equal(authSrc.includes("auth-legal-modal-scroll-hint"), false);
  assert.equal(authSrc.includes("legalModalScrollHint"), false);
  assert.equal(authSrc.includes("legalScrolledToBottom"), false);
  assert.equal(authSrc.includes("scrolledToBottom"), false);
  assert.equal(i18nSrc.includes("legalModalScrollHint"), false);
  assert.equal(i18nSrc.includes("legalModalAcceptedBadge"), false);
  assert.equal(css.includes(".auth-signup-legal-accepted"), false);
  assert.equal(css.includes(".auth-legal-modal-scroll-hint"), false);

  assert.ok(
    authSrc.includes("export function AuthFormMirrorFields("),
    "auth-form.tsx must share a single AuthFormMirrorFields component for desktop and mobile turning mirrors",
  );
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const mobileSignupMirrorHtml = renderToStaticMarkup(
      React.createElement(authFull.AuthFormMirrorFields, {
        locale,
        targetRegister: true,
        surface: "mobile",
      }),
    );
    assert.ok(
      mobileSignupMirrorHtml.includes('data-testid="auth-preview-dob-hint"') &&
        mobileSignupMirrorHtml.includes("auth-dob-hint"),
      `Mobile turning mirror (${locale}) must render the Signup age notice`,
    );
    assert.ok(
      mobileSignupMirrorHtml.includes("auth-signup-legal-checkbox is-mirror") &&
        mobileSignupMirrorHtml.includes('data-testid="auth-preview-legal-notice"'),
      `Mobile turning mirror (${locale}) must render the Signup ToS checkbox row`,
    );
    assert.ok(
      mobileSignupMirrorHtml.includes('class="auth-field-label"'),
      `Mobile turning mirror (${locale}) must share the exact .auth-field-label layout structure`,
    );
    assert.equal(
      mobileSignupMirrorHtml.includes("<form"),
      false,
      `Turning mirror (${locale}) must remain inert without a second <form>`,
    );
    assert.equal(
      mobileSignupMirrorHtml.includes("<input"),
      false,
      `Turning mirror (${locale}) must remain inert without duplicate <input> elements`,
    );
  }
  assert.equal(authSrc.includes("auth-mobile-interior-footer"), false);
  assert.equal(authSrc.includes("auth-mobile-preview-guest-link"), false);
});

test("UX-AUTH-18-A: DOB empty data-empty placeholder styling, ToS checkbox top-line alignment, and single-perspective mobile turn overlay", () => {
  const authFull = authMod as unknown as {
    Auth: React.ComponentType<{
      locale: Locale;
      onUser: (u: User) => void;
      initialRegister?: boolean;
      presentationMode?: PresentationMode;
    }>;
  };
  const authSrc = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    for (const presentationMode of ["basic", "cinematic"] as PresentationMode[]) {
      const signupHtml = renderToStaticMarkup(
        React.createElement(authFull.Auth, {
          locale,
          presentationMode,
          initialRegister: true,
          onUser: () => {},
        }),
      );
      const dobInputMatch = signupHtml.match(/<input\b[^>]*type="date"[^>]*>/);
      assert.ok(dobInputMatch, `Signup (${locale}/${presentationMode}) must render DOB date input`);
      assert.ok(
        dobInputMatch[0].includes('data-empty="true"'),
        `Empty DOB input (${locale}/${presentationMode}) must set data-empty="true"`,
      );
    }
  }

  assert.ok(authSrc.includes('data-empty={dateOfBirth ? "false" : "true"}'));
  assert.ok(css.includes('input[type="date"][data-empty="true"]'));
  assert.ok(css.includes('input[type="date"][data-empty="false"]'));
  for (const pseudo of [
    "::-webkit-datetime-edit",
    "::-webkit-datetime-edit-fields-wrapper",
    "::-webkit-datetime-edit-text",
    "::-webkit-datetime-edit-month-field",
    "::-webkit-datetime-edit-day-field",
    "::-webkit-datetime-edit-year-field",
  ]) {
    assert.ok(
      css.includes(`input[type="date"][data-empty="true"]${pseudo}`),
      `CSS must style empty DOB ${pseudo}`,
    );
  }
  assert.ok(css.includes(".auth-signup-legal-row"));
  assert.ok(css.includes("align-items: flex-start !important;"));
  assert.ok(css.includes("perspective: none !important;"));
  assert.ok(css.includes("transform-style: flat !important;"));
  assert.ok(css.includes("perspective: 2200px;"));
  assert.equal(FORBIDDEN_WARM_HEX_RE.test(css), false);
});
