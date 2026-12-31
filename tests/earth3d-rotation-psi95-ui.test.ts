import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import * as THREE from "three";
import { createCinematicEarth } from "../apps/web/src/cinematic-earth.js";
import { createSceneLoop } from "../apps/web/src/scene-loop.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

function withGlobals(
  overrides: Record<string, unknown>,
  fn: () => Promise<void> | void,
) {
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const [k, v] of Object.entries(overrides)) {
    saved.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    Object.defineProperty(globalThis, k, {
      configurable: true,
      writable: true,
      value: v,
    });
  }
  return Promise.resolve(fn()).finally(() => {
    for (const [k, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else Reflect.deleteProperty(globalThis, k);
    }
  });
}

test("EARTH-ROT-01: createSceneLoop continues RAF under OS reduced-motion when continuousOnReducedMotion is enabled, while honoring static, paused, and motion3d=off", async () => {
  const rafQueue: ((t: number) => void)[] = [];
  let prefValue: string | null = null;

  await withGlobals(
    {
      window: {
        matchMedia: () => ({
          matches: true,
          addEventListener: () => {},
          removeEventListener: () => {},
        }),
        localStorage: {
          getItem: (key: string) => (key === "polyglot.motion3d" ? prefValue : null),
          setItem: () => {},
          removeItem: () => {},
        },
        addEventListener: () => {},
        removeEventListener: () => {},
        setTimeout: (cb: () => void) => {
          cb();
          return 1;
        },
        clearTimeout: () => {},
      },
      document: {
        hidden: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      IntersectionObserver: class {
        observe() {}
        disconnect() {}
      },
      requestAnimationFrame: (cb: (t: number) => void) => {
        rafQueue.push(cb);
        return rafQueue.length;
      },
      cancelAnimationFrame: () => {},
    },
    () => {
      const seenReduced: boolean[] = [];
      const loop = createSceneLoop(
        {} as HTMLElement,
        (reduced) => {
          seenReduced.push(reduced);
        },
        { static: false, paused: false, continuousOnReducedMotion: true } as Parameters<
          typeof createSceneLoop
        >[2],
      );

      rafQueue.shift()?.(16);
      assert.equal(seenReduced.length, 1);
      assert.equal(seenReduced[0], true);
      assert.ok(
        rafQueue.length >= 1,
        "continuousOnReducedMotion must schedule subsequent RAF frames under OS reduced-motion",
      );

      rafQueue.shift()?.(32);
      assert.equal(seenReduced.length, 2);
      assert.equal(seenReduced[1], true);

      prefValue = "off";
      rafQueue.shift()?.(48);
      assert.equal(seenReduced.length, 3);
      assert.equal(
        rafQueue.length,
        0,
        "Explicit motion3d=off must stop scheduling further RAF frames",
      );

      prefValue = null;
      loop.setStatic(true);
      rafQueue.shift()?.(64);
      assert.equal(
        rafQueue.length,
        0,
        "staticMode=true must stop scheduling further RAF frames",
      );

      loop.dispose();
    },
  );
});

test("EARTH-ROT-02: createCinematicEarth rotates smoothly at calm speed (~35-40%) under reducedMotion instead of freezing at 0 deg", async () => {
  await withGlobals(
    {
      document: {
        documentElement: { dataset: { theme: "dark" } },
        createElementNS: () => ({
          addEventListener: () => {},
          removeEventListener: () => {},
          style: {},
        }),
      },
    },
    () => {
      const sceneNormal = new THREE.Scene();
      const earthNormal = createCinematicEarth(sceneNormal, () => {});
      earthNormal.resize(1.6, "auth");
      const startNormal = earthNormal.getRotationY();
      for (let i = 0; i < 60; i++) {
        earthNormal.update((i + 1) * 0.016, 0.016, false);
      }
      const deltaNormal = Math.abs(earthNormal.getRotationY() - startNormal);
      earthNormal.dispose();

      const sceneReduced = new THREE.Scene();
      const earthReduced = createCinematicEarth(sceneReduced, () => {});
      earthReduced.resize(1.6, "auth");
      const startReduced = earthReduced.getRotationY();
      for (let i = 0; i < 60; i++) {
        earthReduced.update((i + 1) * 0.016, 0.016, true);
      }
      const deltaReduced = Math.abs(earthReduced.getRotationY() - startReduced);
      earthReduced.dispose();

      assert.ok(deltaNormal > 0.04, `Normal rotation delta too small: ${deltaNormal}`);
      assert.ok(
        deltaReduced > 0.01,
        `Reduced-motion rotation must remain non-zero, got ${deltaReduced}`,
      );
      const ratio = deltaReduced / deltaNormal;
      assert.ok(
        ratio >= 0.25 && ratio <= 0.55,
        `Reduced-motion spin ratio expected ~0.35-0.40 of normal, got ${ratio.toFixed(3)}`,
      );
    },
  );

  const sceneSrc = readFileSync(join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  assert.ok(sceneSrc.includes("continuousOnReducedMotion: true"));
  assert.ok(sceneSrc.includes("detectWebGLSupport()"));
});

test("DARK-HALO-01: dark subpages suppress blue body::after bleed and preserve vendor backdrop order", () => {
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  assert.match(
    cinematicCss,
    /html\[data-presentation-mode="cinematic"\]:not\(\[data-theme="light"\]\)\s+body:has\(\.app-shell\)::after\s*\{[^}]*opacity:\s*0(?:\.0\d)?\s*;/,
  );
});

test("UI-SETTINGS-GRID-01: settings theme presets use balanced 2x2 grid on desktop/tablet and 1-col stack at <=480px", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  assert.match(
    polishCss,
    /\.settings-page-shell\s+\.theme-preset-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
  );
  assert.match(
    polishCss,
    /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.settings-page-shell\s+\.theme-preset-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
  );
});

test("UI-FOOTER-01: app footer exposes visible localized /about and /contact links across vi/en/zh", () => {
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const footerStart = mainSrc.indexOf('<footer className="app-footer">');
  assert.ok(footerStart !== -1, "Expected .app-footer in main.tsx");
  const footerEnd = mainSrc.indexOf("</footer>", footerStart);
  const footerBlock = mainSrc.slice(footerStart, footerEnd);

  assert.ok(footerBlock.includes('href="/about"'), "Footer must expose /about link");
  assert.ok(footerBlock.includes('href="/contact"'), "Footer must expose /contact link");
  assert.ok(footerBlock.includes("Giới thiệu") && footerBlock.includes("关于") && footerBlock.includes("About"));
  assert.ok(footerBlock.includes("Liên hệ") && footerBlock.includes("联系") && footerBlock.includes("Contact"));
});

test("UI-AUTH320-01: mobile 320px Auth positions chat trigger with clearance from Sign in button and cookie banner", () => {
  const authCss = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  assert.equal(
    /\.auth-layout:has\(\.cookie-consent-banner\)\s+\.assistant-bubble\s*\{[^}]*bottom:\s*calc\(124px/s.test(
      authCss,
    ),
    false,
    "Mobile Auth chat trigger must not sit at bottom: 124px where it overlaps Sign in",
  );
  assert.match(
    authCss,
    /\.auth-layout:has\(\.cookie-consent-banner\)\s+\.assistant-bubble\s*\{[^}]*bottom:\s*calc\((?:11[2-9]|120)px\s*\+\s*env\(safe-area-inset-bottom\)\)/,
  );
  assert.match(
    authCss,
    /\.auth-layout:has\(\.cookie-consent-banner\)\s+\.auth-cinematic-guest-footer\s*\{[^}]*padding-right:\s*(?:5[2-9]|6\d)px/,
  );
});

test("PERF-PSI-01: entry CSS splits workspace sheets dynamically, theme paint avoids forced getComputedStyle reflow, and style.css defines metric-adjusted fallbacks", () => {
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const themeSrc = readFileSync(join(WEB_SRC, "theme.ts"), "utf8");
  const styleCss = readFileSync(join(WEB_SRC, "style.css"), "utf8");

  assert.equal(
    mainSrc.includes('import "./impeccable-polish.css";'),
    false,
    "impeccable-polish.css must be dynamically imported instead of blocking entry CSS",
  );
  assert.equal(
    mainSrc.includes('import "./layout-repairs.css";'),
    false,
    "layout-repairs.css must be dynamically imported instead of blocking entry CSS",
  );
  assert.ok(mainSrc.includes('import("./layout-repairs.css")'));
  assert.ok(mainSrc.includes('import("./impeccable-polish.css")'));
  assert.equal(
    mainSrc.includes('import { UnifiedTopbar } from "./shell/UnifiedTopbar.js";'),
    false,
    "UnifiedTopbar must be lazy-loaded off the initial Auth entry path",
  );
  assert.equal(
    mainSrc.includes('import { startExamDevToolsGuard } from "./exam-devtools-guard.js";'),
    false,
    "exam-devtools-guard must be dynamically imported only when examMode is active",
  );

  assert.equal(
    themeSrc.includes("getComputedStyle(root)"),
    false,
    "theme.ts must resolve preset theme-color without forced getComputedStyle(root) reflow",
  );

  assert.ok(styleCss.includes('font-family: "Be Vietnam Pro Fallback"'));
  assert.ok(styleCss.includes("size-adjust:"));
  assert.ok(styleCss.includes("ascent-override:"));
  assert.ok(styleCss.includes("descent-override:"));
  assert.ok(styleCss.includes('"Be Vietnam Pro Fallback"'));
});

test("UI-AUTH320-02: mobile 320px Auth bounds card containers above chat trigger and cookie banner with >=10px clearance in 3D and 2D", () => {
  const authCss = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const auth3dPath = join(WEB_SRC, "auth-3d-cinematic.css");
  const auth2dPath = join(WEB_SRC, "auth-2d-book.css");
  const authCorePath = join(WEB_SRC, "auth-core.css");

  assert.equal(existsSync(authCorePath), true, "auth-core.css must exist");
  assert.equal(existsSync(auth3dPath), true, "auth-3d-cinematic.css must exist");
  assert.equal(existsSync(auth2dPath), true, "auth-2d-book.css must exist");

  const authCoreCss = readFileSync(authCorePath, "utf8");
  const auth3dCss = readFileSync(auth3dPath, "utf8");
  const auth2dCss = readFileSync(auth2dPath, "utf8");

  for (const [name, css] of [
    ["auth-experience.css", authCss],
    ["auth-3d-cinematic.css", auth3dCss],
  ] as const) {
    assert.match(
      css,
      /\.auth-layout\[data-auth-mode="cinematic"\]:has\(\.cookie-consent-banner\)\s+main#main-content\.auth-panel\s*\{[^}]*max-height:\s*calc\(100dvh\s*-\s*(?:20[0-9]|21[0-9]|22[0-9])px\s*-\s*env\(safe-area-inset-bottom\)\)/s,
      `${name} must cap 3D mobile Auth panel height above floating chat bubble when cookie banner is visible`,
    );
  }

  for (const [name, css] of [
    ["auth-experience.css", authCss],
    ["auth-2d-book.css", auth2dCss],
  ] as const) {
    assert.match(
      css,
      /\.auth-layout\[data-auth-mode="basic"\]:has\(\.cookie-consent-banner\)\s+\.auth-form\.auth-card-liquid\.auth-mobile-book-shell\[data-mobile-book-open="true"\]\s*\{[^}]*max-height:\s*calc\(100dvh\s*-\s*(?:26[0-9]|27[0-9]|28[0-9])px\s*-\s*env\(safe-area-inset-bottom\)\)/s,
      `${name} must cap 2D mobile open book shell height so book, ribbons, and guest CTA clear chat trigger`,
    );
  }

  assert.match(
    authCoreCss,
    /\.auth-layout:has\(\.cookie-consent-banner\)\s+\.assistant-bubble\s*\{[^}]*bottom:\s*calc\((?:11[2-9]|120)px\s*\+\s*env\(safe-area-inset-bottom\)\)/s,
    "auth-core.css must position floating chat trigger cleanly above mobile cookie banner",
  );
});

test("UI-COOKIE320-01: mobile <=420px cookie banner gives Cookie policy full row and >=10px horizontal padding on action buttons with zero clipping", () => {
  const guestCss = readFileSync(join(WEB_SRC, "guest-cookie.css"), "utf8");
  assert.match(
    guestCss,
    /@media\s*\(max-width:\s*420px\)\s*\{[\s\S]*?\.cookie-consent-actions\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    "guest-cookie.css must place Preferences and Accept essential in a balanced 2-col grid at <=420px",
  );
  assert.match(
    guestCss,
    /@media\s*\(max-width:\s*420px\)\s*\{[\s\S]*?\.cookie-policy-link\s*\{[^}]*grid-column:\s*1\s*\/\s*-1[^}]*padding:\s*\d+px\s+(?:8|9|10|12)px/,
    "guest-cookie.css must give .cookie-policy-link its own row with >=8px horizontal padding at <=420px",
  );
  assert.match(
    guestCss,
    /@media\s*\(max-width:\s*420px\)\s*\{[\s\S]*?\.cookie-pref-btn,\s*\.cookie-accept-btn\s*\{[^}]*padding:\s*(?:0|4px|6px)\s+(?:10|12)px/,
    "guest-cookie.css must preserve >=10px horizontal padding on cookie action buttons at <=420px",
  );
});

test("PERF-PSI-02: cold entry CSS/JS splits tokens-core, 2D vs 3D Auth stylesheets, and defers 2D book & workspace code off initial bundle", () => {
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const viteSrc = readFileSync(join(process.cwd(), "apps", "web", "vite.config.ts"), "utf8");
  const tokensPath = join(WEB_SRC, "tokens-core.css");

  assert.equal(existsSync(tokensPath), true, "tokens-core.css must exist");
  assert.ok(mainSrc.includes('import "./tokens-core.css";'), "main.tsx must statically import ./tokens-core.css");
  assert.equal(mainSrc.includes('import "./style.css";'), false, "main.tsx must not statically import full ./style.css");
  assert.ok(mainSrc.includes('import("./style.css")'), "ensureWorkspaceStyles must dynamically import ./style.css");
  assert.ok(mainSrc.includes('import("./auth-core.css")'), "main.tsx must load ./auth-core.css");
  assert.ok(mainSrc.includes('import("./auth-3d-cinematic.css")'), "main.tsx must lazy-load ./auth-3d-cinematic.css for 3D Auth");
  assert.ok(mainSrc.includes('import("./auth-2d-book.css")'), "main.tsx must lazy-load ./auth-2d-book.css for 2D Auth");
  assert.equal(
    mainSrc.includes('from "./book-page-turner.js"'),
    false,
    "main.tsx must not statically import 2D book-page-turner.js onto the cold 3D entry bundle",
  );
  assert.equal(
    mainSrc.includes('import { discardAccountObservations } from "./exam-outbox.js";'),
    false,
    "exam-outbox.js must be dynamically imported only during session purge",
  );
  assert.ok(
    viteSrc.includes("assets\\/auth-core-") && !viteSrc.includes("assets\\/auth-experience-"),
    "vite.config.ts must preload lean auth-core CSS instead of full auth-experience CSS",
  );

  const forbiddenAmber = /#(F59E0B|D97706|FBBF24|FCD34D)/i;
  for (const file of ["tokens-core.css", "auth-core.css", "auth-2d-book.css", "auth-3d-cinematic.css"]) {
    const css = readFileSync(join(WEB_SRC, file), "utf8");
    assert.equal(forbiddenAmber.test(css), false, `Forbidden amber token in ${file}`);
    assert.equal(css.includes("/" + "*") || css.includes("*" + "/"), false, `Zero comments allowed in ${file}`);
    const lines = css.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*backdrop-filter\s*:/.test(lines[i]!)) {
        assert.match(
          lines[i - 1] ?? "",
          /^\s*-webkit-backdrop-filter\s*:/,
          `${file}:${i + 1} must precede backdrop-filter with -webkit-backdrop-filter`,
        );
      }
    }
  }
});
