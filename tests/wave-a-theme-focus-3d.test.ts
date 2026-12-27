import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  DEFAULT_THEME_PRESET,
  THEME_PRESETS,
  isThemePreset,
  readThemePreset,
  readActiveThemePreset,
  rememberThemePreset,
  paintThemePreset,
} from "../apps/web/src/theme.js";
import {
  LIQUID_GLASS_PRESETS,
  buildLiquidGlassFilterMarkup,
  initLiquidGlass,
} from "../apps/web/src/liquid-glass.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { ThemePresetPicker } from "../apps/web/src/theme-preset-picker.js";
import { LessonNavigation } from "../apps/web/src/lesson-navigation.js";
import { translator } from "../apps/web/src/i18n.js";

(globalThis as unknown as { React: typeof React }).React = React;

const ROOT = process.cwd();
const readSrc = (rel: string) =>
  fs.readFileSync(path.join(ROOT, "apps/web", rel), "utf8");

function makeMemoryStorage(throwOnAccess = false): Pick<Storage, "getItem" | "setItem"> {
  const map = new Map<string, string>();
  return {
    getItem(k: string) {
      if (throwOnAccess) throw new Error("blocked");
      return map.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      if (throwOnAccess) throw new Error("blocked");
      map.set(k, v);
    },
  };
}

test("WAVE-A-01: ThemePreset validation, storage isolation, and theme-init.js FOUC script", () => {
  assert.equal(DEFAULT_THEME_PRESET, "noir-gold");
  assert.deepEqual(
    THEME_PRESETS,
    ["noir-gold", "obsidian-navy", "emerald-jade", "sapphire-ivory"],
  );
  for (const preset of THEME_PRESETS) {
    assert.equal(isThemePreset(preset), true);
  }
  for (const bad of ["", "gold", null, undefined, 123, "noir-gold; drop table"]) {
    assert.equal(isThemePreset(bad), false);
  }

  const storage = makeMemoryStorage();
  assert.equal(readThemePreset(null, storage), "noir-gold");
  assert.equal(readActiveThemePreset(storage), "noir-gold");

  rememberThemePreset("user-a", "emerald-jade", storage);
  assert.equal(readThemePreset("user-a", storage), "emerald-jade");
  assert.equal(readActiveThemePreset(storage), "emerald-jade");
  assert.equal(readThemePreset("user-b", storage), "noir-gold");
  assert.equal(readThemePreset(null, storage), "emerald-jade");

  storage.setItem("polyglot.themePreset.active", "bad-value");
  assert.equal(readActiveThemePreset(storage), "noir-gold");

  const blocked = makeMemoryStorage(true);
  assert.equal(readThemePreset("user-a", blocked), "noir-gold");
  assert.doesNotThrow(() => rememberThemePreset("user-a", "obsidian-navy", blocked));

  // Verify theme-init.js sets data-themePreset and matching initial surface color
  const initScript = readSrc("public/theme-init.js");
  for (const [savedPreset, mode, expectedBg] of [
    [null, "dark", "#060608"],
    ["noir-gold", "light", "#FAFAFA"],
    ["obsidian-navy", "dark", "#050811"],
    ["emerald-jade", "light", "#F3FAF7"],
    ["sapphire-ivory", "dark", "#090C14"],
  ] as const) {
    const store: Record<string, string> = { "polyglot.theme.active": mode };
    if (savedPreset) store["polyglot.themePreset.active"] = savedPreset;
    let metaContent = "";
    const styleProps: Record<string, string> = {};
    const rootEl = {
      dataset: {} as Record<string, string>,
      style: {
        colorScheme: "",
        backgroundColor: "",
        removeProperty(name: string) {
          delete styleProps[name];
        },
      },
    };
    vm.runInNewContext(initScript, {
      localStorage: { getItem: (k: string) => store[k] ?? null },
      matchMedia: () => ({ matches: mode === "dark" }),
      document: {
        documentElement: rootEl,
        querySelectorAll: () => [{ setAttribute: (_k: string, v: string) => (metaContent = v) }],
      },
    });
    assert.equal(rootEl.dataset.themePreset, savedPreset ?? "noir-gold");
    assert.equal(rootEl.style.backgroundColor, expectedBg);
    assert.equal(metaContent, expectedBg);
  }

  // Verify paintThemePreset updates dataset and meta tag
  const prevDoc = globalThis.document;
  const prevGetComputedStyle = globalThis.getComputedStyle;
  let updatedMeta = "";
  const rootMock = {
    dataset: {} as Record<string, string>,
    style: {
      removeProperty() {},
    },
  };
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      documentElement: rootMock,
      querySelector: () => ({
        setAttribute: (_k: string, v: string) => {
          updatedMeta = v;
        },
      }),
    },
  });
  Object.defineProperty(globalThis, "getComputedStyle", {
    configurable: true,
    value: () => ({
      getPropertyValue: (name: string) => (name === "--page" ? "#060608" : ""),
    }),
  });
  try {
    paintThemePreset("noir-gold");
    assert.equal(rootMock.dataset.themePreset, "noir-gold");
    assert.equal(updatedMeta, "#060608");
  } finally {
    Object.defineProperty(globalThis, "document", { configurable: true, value: prevDoc });
    Object.defineProperty(globalThis, "getComputedStyle", {
      configurable: true,
      value: prevGetComputedStyle,
    });
  }
});

test("WAVE-A-02: Liquid Glass single-pass mode cuts compositor filters while preserving 3-pass default and opt-outs", () => {
  const threePass = buildLiquidGlassFilterMarkup(
    "lg-3",
    200,
    120,
    "data:image/png;base64,AA==",
    "data:image/png;base64,BB==",
    LIQUID_GLASS_PRESETS.slab,
  );
  assert.equal((threePass.match(/<feDisplacementMap/g) ?? []).length, 3);
  assert.equal(threePass.includes("<feColorMatrix"), true);

  const singlePass = buildLiquidGlassFilterMarkup(
    "lg-1",
    200,
    120,
    "data:image/png;base64,AA==",
    "data:image/png;base64,BB==",
    LIQUID_GLASS_PRESETS.slab,
    true,
  );
  assert.equal((singlePass.match(/<feDisplacementMap/g) ?? []).length, 1);
  assert.equal(singlePass.includes("<feColorMatrix"), false);
  assert.equal(singlePass.includes('mode="screen"'), true);

  // Study-focus, exam-focus, data-liquid-glass='off', and nested parent opt-out in initLiquidGlass
  class StudyFocusMockEl {
    attrs = new Map<string, string>();
    styleMap = new Map<string, string>();
    classList: Set<string>;
    parentElement: StudyFocusMockEl | null = null;
    constructor(classes: string[], parent: StudyFocusMockEl | null = null) {
      this.classList = new Set(classes);
      this.parentElement = parent;
    }
    hasAttribute(name: string) {
      return this.attrs.has(name);
    }
    getAttribute(name: string) {
      return this.attrs.get(name) ?? null;
    }
    setAttribute(name: string, val: string) {
      this.attrs.set(name, val);
    }
    removeAttribute(name: string) {
      this.attrs.delete(name);
    }
    closest(sel: string): StudyFocusMockEl | null {
      const parts = sel.split(",").map((s) => s.trim());
      let cur: StudyFocusMockEl | null = this;
      while (cur) {
        for (const p of parts) {
          if (p === "[data-liquid-glass='off']" && cur.getAttribute("data-liquid-glass") === "off") return cur;
          const tokens = p.split(/\s+/);
          const leaf = tokens[tokens.length - 1];
          if (leaf?.startsWith(".") && cur.classList.has(leaf.slice(1))) {
            if (tokens.length === 1) return cur;
            const ancToken = tokens[0];
            if (ancToken?.startsWith(".")) {
              let a = cur.parentElement;
              while (a) {
                if (a.classList.has(ancToken.slice(1))) return cur;
                a = a.parentElement;
              }
            }
          }
        }
        cur = cur.parentElement;
      }
      return null;
    }
    getBoundingClientRect() {
      return { width: 220, height: 140, left: 0, top: 0, right: 220, bottom: 140, x: 0, y: 0, toJSON() {} };
    }
    style = {
      setProperty: (k: string, v: string) => this.styleMap.set(k, v),
      removeProperty: (k: string) => this.styleMap.delete(k),
    };
  }

  const workspaceEl = new StudyFocusMockEl(["workspace"]);
  const studyShell = new StudyFocusMockEl(["app-shell", "study-focus"]);
  const studyCard = new StudyFocusMockEl(["card"], studyShell);
  const offCard = new StudyFocusMockEl(["card"], workspaceEl);
  offCard.setAttribute("data-liquid-glass", "off");
  const normalCard = new StudyFocusMockEl(["card"], workspaceEl);
  const nestedCard = new StudyFocusMockEl(["panel"], normalCard);

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevCtor = {
    MO: globalThis.MutationObserver,
    RO: globalThis.ResizeObserver,
    RAF: globalThis.requestAnimationFrame,
    SVGFilter: (globalThis as Record<string, unknown>).SVGFilterElement,
    GCS: (globalThis as Record<string, unknown>).getComputedStyle,
  };
  const docRoot = new StudyFocusMockEl([]);

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    },
  });
  Object.defineProperty(globalThis, "SVGFilterElement", {
    configurable: true,
    value: function SVGFilterElement() {},
  });
  Object.defineProperty(globalThis, "getComputedStyle", {
    configurable: true,
    value: () => ({ borderTopLeftRadius: "16px" }),
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      documentElement: docRoot,
      body: { appendChild() {} },
      getElementById: () => null,
      createElementNS: () => ({ id: "", setAttribute() {}, style: { setProperty() {} }, innerHTML: "" }),
      querySelectorAll: () => [studyCard, offCard, normalCard, nestedCard],
      addEventListener() {},
      removeEventListener() {},
    },
  });
  Object.defineProperty(globalThis, "MutationObserver", {
    configurable: true,
    value: class { observe() {} disconnect() {} },
  });
  Object.defineProperty(globalThis, "ResizeObserver", {
    configurable: true,
    value: class { observe() {} disconnect() {} },
  });
  Object.defineProperty(globalThis, "requestAnimationFrame", {
    configurable: true,
    value: (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    },
  });
  try {
    const destroy = initLiquidGlass();
    assert.equal(studyCard.hasAttribute("data-liquid-glass-active"), false);
    assert.equal(offCard.hasAttribute("data-liquid-glass-active"), false);
    assert.equal(normalCard.hasAttribute("data-liquid-glass-active"), true);
    assert.equal(docRoot.getAttribute("data-liquid-glass"), "fallback");
    assert.equal(nestedCard.hasAttribute("data-liquid-glass-active"), false);
    destroy();
    assert.equal(normalCard.hasAttribute("data-liquid-glass-active"), false);
  } finally {
    Object.defineProperty(globalThis, "document", { configurable: true, value: prevDoc });
    Object.defineProperty(globalThis, "window", { configurable: true, value: prevWin });
    Object.defineProperty(globalThis, "MutationObserver", { configurable: true, value: prevCtor.MO });
    Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, value: prevCtor.RO });
    Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: prevCtor.RAF });
    Object.defineProperty(globalThis, "SVGFilterElement", { configurable: true, value: prevCtor.SVGFilter });
    Object.defineProperty(globalThis, "getComputedStyle", { configurable: true, value: prevCtor.GCS });
  }
});

test("WAVE-A-03: ThemePresetPicker renders radiogroup without checkmarks and LessonNavigation renders numbered step bar", () => {
  const htmlEn = renderToStaticMarkup(
    React.createElement(ThemePresetPicker, {
      locale: "en",
      preset: "noir-gold",
      onChange: () => {},
    }),
  );
  assert.equal(htmlEn.includes('data-testid="theme-preset-picker"'), true);
  assert.equal(htmlEn.includes('role="radiogroup"'), true);
  assert.equal(htmlEn.includes('data-preset="noir-gold"'), true);
  assert.equal(htmlEn.includes('aria-checked="true"'), true);
  assert.equal(htmlEn.includes("✓"), false);

  const htmlVi = renderToStaticMarkup(
    React.createElement(ThemePresetPicker, {
      locale: "vi",
      preset: "emerald-jade",
      onChange: () => {},
    }),
  );
  assert.equal(htmlVi.includes("Đen Trắng · Viền Vàng"), true);
  assert.equal(htmlVi.includes('data-preset="emerald-jade"'), true);

  const htmlZh = renderToStaticMarkup(
    React.createElement(ThemePresetPicker, {
      locale: "zh",
      preset: "sapphire-ivory",
      onChange: () => {},
    }),
  );
  assert.equal(htmlZh.includes("蓝宝石象牙"), true);
  assert.equal(readSrc("src/study.tsx").includes("ThemePresetPicker"), true);

  const ctxValue: AppContextValue = {
    locale: "en",
    t: translator("en"),
    user: {
      id: "u1",
      email: "learner@example.com",
      name: "Learner",
      role: "learner",
      uiLocale: "en",
      themeMode: "dark",
      presentationMode: "cinematic",
      timezone: "UTC",
      dateOfBirth: "2000-01-01",
      ageAssurance: "verified",
    },
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    themeMode: "dark",
    changeTheme: async () => {},
    themePreset: "noir-gold",
    changeThemePreset: () => {},
    presentationMode: "cinematic",
    changePresentationMode: async () => {},
    preferencesBusy: false,
    savePreferences: async () => {},
  };

  const navHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: ctxValue },
      React.createElement(LessonNavigation, {
        lesson: {
          id: "l1",
          courseId: "c1",
          title: { en: "Lesson 1", vi: "Bai 1", zh: "第一课" },
          skill: "reading",
          level: 1,
          minutes: 10,
          position: 1,
          version: 1,
          text: "Hello",
          explanation: { en: "Greeting" },
          vocabulary: [],
          questions: [],
          audioLocale: "en-US",
        },
      }),
    ),
  );
  assert.equal(navHtml.includes("lesson-contents lesson-step-bar"), true);
  assert.equal(navHtml.includes('aria-current="step"'), true);
  assert.equal(navHtml.includes("1. "), true);
});

test("WAVE-A-04: 3D pointer interaction, Lenis guardrails, rounded select CSS, and study focus contracts", () => {
  const spatialWorld = readSrc("src/spatial-world.tsx");
  const cinematicEarth = readSrc("src/cinematic-earth.ts");
  const spatialHub = readSrc("src/spatial-language-hub.tsx");
  const smoothScroll = readSrc("src/smooth-scroll.ts");
  const styleCss = readSrc("src/style.css");
  const cinematicCss = readSrc("src/cinematic.css");
  const examCss = readSrc("src/exam-focus.css");
  const lessonTsx = readSrc("src/lesson.tsx");

  assert.equal(spatialWorld.includes("setPointerCapture"), true);
  assert.equal(cinematicEarth.includes("targetQuaternion.premultiply(SCRATCH_DELTA).normalize()"), true);
  assert.equal(spatialWorld.includes("e.preventDefault()"), true);
  assert.equal(spatialHub.includes("setPointerCapture"), true);

  assert.equal(smoothScroll.includes(".spatial-globe-input"), true);
  assert.equal(smoothScroll.includes("select"), true);

  assert.equal(styleCss.includes("interpolate-size: allow-keywords"), true);
  assert.equal(styleCss.includes("@supports (appearance: base-select)"), true);
  assert.equal(styleCss.includes("select::picker(select)"), true);
  assert.equal(styleCss.includes("@starting-style"), true);
  assert.equal(styleCss.includes("transition-behavior: allow-discrete"), true);
  assert.equal(styleCss.includes(".lenis.lenis-smooth"), true);

  assert.equal(cinematicCss.includes("clip-path: none"), true);
  assert.equal(cinematicCss.includes("z-index: 55"), true);

  assert.equal(examCss.includes(".app-shell.study-focus"), true);
  assert.equal(lessonTsx.includes('data-testid="study-focus-toggle"'), true);
  assert.equal(lessonTsx.includes("Alt+F"), true);
});
