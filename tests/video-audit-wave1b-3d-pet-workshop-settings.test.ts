import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createSceneLoop,
  readMotion3dPreference,
} from "../apps/web/src/scene-loop.js";
import { ThemePresetPicker } from "../apps/web/src/theme-preset-picker.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import type { User } from "../packages/contracts/index.js";

(globalThis as unknown as { React: typeof React }).React = React;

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

test("WAVE1B-01: 3D motion loop does not freeze under OS prefers-reduced-motion unless user explicitly opts into reduced or off", async () => {
  const rafQueue: ((t: number) => void)[] = [];
  let storedPref: string | null = null;

  await withGlobals(
    {
      window: {
        matchMedia: () => ({
          matches: true,
          addEventListener: () => {},
          removeEventListener: () => {},
        }),
        localStorage: {
          getItem: (key: string) =>
            key === "polyglot.motion3d" ? storedPref : null,
          setItem: () => {},
          removeItem: () => {},
        },
        addEventListener: () => {},
        removeEventListener: () => {},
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
      assert.equal(readMotion3dPreference(), "auto");

      const seen: boolean[] = [];
      const loop = createSceneLoop(
        {} as HTMLElement,
        (reduced) => {
          seen.push(reduced);
        },
        { static: false, paused: false, continuousOnReducedMotion: true },
      );

      rafQueue.shift()?.(16);
      assert.equal(seen[0], false);
      assert.ok(rafQueue.length >= 1);

      storedPref = "reduced";
      assert.equal(readMotion3dPreference(), "reduced");
      rafQueue.shift()?.(32);
      assert.equal(seen[1], true);
      assert.ok(rafQueue.length >= 1);

      storedPref = "off";
      assert.equal(readMotion3dPreference(), "off");
      rafQueue.shift()?.(48);
      assert.equal(seen[2], true);
      assert.equal(rafQueue.length, 0);

      loop.dispose();
    },
  );

  const pet3dSrc = readFileSync(join(WEB_SRC, "pet-companion-3d.tsx"), "utf8");
  assert.ok(pet3dSrc.includes("continuousOnReducedMotion: true"));
  assert.ok(pet3dSrc.includes("interactionPlayingRef"));
});

test("WAVE1B-02: PetCompanion3D and pet-3d-stage preserve WebGL renderer and loaded GLB across Light/Dark theme toggles", () => {
  const pet3dSrc = readFileSync(join(WEB_SRC, "pet-companion-3d.tsx"), "utf8");
  const stageSrc = readFileSync(join(WEB_SRC, "pet-3d-stage.ts"), "utf8");

  assert.ok(pet3dSrc.includes("onContextLostRef"));
  assert.equal(
    /\},\s*\[\s*isModelReadyForWebgl,\s*recoveryKey,\s*onContextLost\s*\]\)/.test(
      pet3dSrc,
    ),
    false,
  );
  assert.ok(pet3dSrc.includes("data-glb-load-count"));
  assert.ok(pet3dSrc.includes("prevModelKeyRef.current === modelKey"));
  assert.ok(stageSrc.includes("applyThemeLighting("));
  assert.match(
    stageSrc,
    /if\s*\(!geometryChanged\)\s*\{\s*applyThemeLighting\(/,
  );
});

test("WAVE1B-03: #settings fixes Vietnamese preset labels, DOB helper typography, voice button padding, danger zone disclosure, and GuidedTour dismissal", async () => {
  const htmlVi = renderToStaticMarkup(
    React.createElement(ThemePresetPicker, {
      locale: "vi",
      preset: "noir-gold",
      onChange: () => {},
    }),
  );

  for (const broken of [
    "Viền Vàng",
    "Chu Sa",
    "Đêm Thẫm",
    "Chữ To",
    "Đếm Thầm",
    "Tiết Từ",
    "Tử Đằng",
  ]) {
    assert.equal(htmlVi.includes(broken), false);
  }
  for (const clean of [
    "Giấy Ấm · Than Chì",
    "Đỏ Son · Giấy Dó",
    "Xanh Ngọc Bích",
    "Tím Chàm · Sứ Trắng",
  ]) {
    assert.ok(htmlVi.includes(clean));
  }

  const forbiddenAmber = /#(F59E0B|D97706|B45309|FBBF24|FCD34D|FDE68A|FFFBEB|E8CB85)/i;
  const pickerSrc = readFileSync(
    join(WEB_SRC, "theme-preset-picker.tsx"),
    "utf8",
  );
  assert.equal(forbiddenAmber.test(pickerSrc), false);

  const { Settings } = (await import(
    new URL("../apps/web/src/study/settings-page.tsx", import.meta.url).href
  )) as { Settings: React.ComponentType };

  const ctx: AppContextValue = {
    locale: "vi",
    t: translator("vi"),
    user: {
      id: "u-wave1b",
      email: "learner@example.com",
      name: "Learner",
      role: "learner",
      uiLocale: "vi",
      themeMode: "light",
      presentationMode: "basic",
      timezone: "Asia/Ho_Chi_Minh",
      dateOfBirth: "2000-01-01",
    } as unknown as User,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    presentationMode: "basic",
    activeCourseLanguage: "en",
    streakDays: 2,
  };
  const settingsHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: ctx },
      React.createElement(Settings),
    ),
  );

  assert.equal(settingsHtml.includes("<h2>Người học từ 13 đến 120 tuổi"), false);
  assert.ok(settingsHtml.includes('data-testid="settings-age-notice"'));
  assert.ok(
    settingsHtml.includes(
      'class="settings-delete-disclosure" data-testid="settings-delete-disclosure" data-no-tilt=""',
    ),
  );

  const guidedTourSrc = readFileSync(join(WEB_SRC, "guided-tour.tsx"), "utf8");
  assert.ok(guidedTourSrc.includes("createPortal"));
  assert.ok(guidedTourSrc.includes('data-testid="guided-tour-dismiss"'));
  assert.ok(guidedTourSrc.includes("dismissedSessionTours"));

  const polishCss = readFileSync(
    join(WEB_SRC, "impeccable-polish.css"),
    "utf8",
  );
  assert.match(polishCss, /\.settings-age-notice\s*\{[^}]*font-size:\s*0\.9rem/s);
  assert.match(
    polishCss,
    /\.settings-page-shell\s+\.voice-profile-section\s+(?:button|\.studio-chip)[^}]*padding:\s*8px\s+14px/s,
  );
  assert.match(
    polishCss,
    /\.settings-delete-summary\s*\{[^}]*min-height:\s*44px/s,
  );
  assert.match(
    polishCss,
    /\.guided-tour-backdrop\s*\{[^}]*z-index:\s*14[0-9]{2}/s,
  );
});

test("WAVE1B-04: #pet and #workshop enforce zero amber, feeding feedback contrast, 3x2 badges, dock clearance, and padded arena controls", () => {
  const petSrc = readFileSync(join(WEB_SRC, "pet.tsx"), "utf8");
  const petCss = readFileSync(join(WEB_SRC, "pet-route.css"), "utf8");
  const workshopCss = readFileSync(join(WEB_SRC, "workshop-route.css"), "utf8");
  const polishCss = readFileSync(
    join(WEB_SRC, "impeccable-polish.css"),
    "utf8",
  );

  assert.equal(polishCss.includes("#e8cb85"), false);
  assert.equal(polishCss.includes("232, 203, 133"), false);
  assert.equal(petCss.includes("#e8cb85"), false);
  assert.equal(petCss.includes("232, 203, 133"), false);

  assert.ok(petSrc.includes('className="pet-achievements-grid"'));
  assert.ok(petSrc.includes('data-testid="pet-feed-feedback"'));
  assert.match(
    petCss,
    /\.pet-achievements-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s,
  );
  assert.match(
    petCss,
    /\.pet-page\s*\{[^}]*padding-bottom:\s*calc\((?:1[2-9]\d|[2-9]\d\d)px/s,
  );
  assert.match(petCss, /\.pet-feed-feedback\s*\{/);

  assert.match(
    workshopCss,
    /\.workshop-page\s*\{[^}]*padding-bottom:\s*calc\((?:1[2-9]\d|[2-9]\d\d)px/s,
  );
  assert.match(
    workshopCss,
    /\.arena-shell\s+\.arena-mode-pills\s+button[^}]*padding:\s*8px\s+14px/s,
  );
  assert.match(
    workshopCss,
    /\.workshop-grid\s+\.hanzi-stroke-order\s*\{/,
  );
});
