import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";
import { LegalPages, LEGAL_ROUTES } from "../apps/web/src/legal-pages.js";
import { BootLoadingOverlay } from "../apps/web/src/boot-loading-overlay.js";
import { ExamReadinessPanel } from "../apps/web/src/exam-readiness-panel.js";

(globalThis as typeof globalThis & { React: typeof React }).React = React;

module.registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) {
      return { format: "module", source: "export default {};", shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const {
  normalizeHashRoute,
  purgeClientPrivacyStorage,
  ANONYMOUS_DEVICE_STORAGE_ALLOWLIST,
} = (await import(
  new URL("../apps/web/src/main.tsx", import.meta.url).href
)) as {
  normalizeHashRoute: (raw: string) => string;
  ANONYMOUS_DEVICE_STORAGE_ALLOWLIST?: ReadonlySet<string>;
  purgeClientPrivacyStorage: (
    userId?: string | null,
    storage?: Pick<Storage, "length" | "key" | "removeItem">,
    idb?: Pick<IDBFactory, "deleteDatabase">,
    sessionStore?: Pick<Storage, "length" | "key" | "removeItem">,
  ) => void;
};
const { AccountDeleteDisclosure } = (await import(
  new URL("../apps/web/src/study.tsx", import.meta.url).href
)) as {
  AccountDeleteDisclosure: React.ComponentType<{ locale: Locale; onDeleted?: () => void }>;
};
const { deleteAccount } = (await import(
  new URL("../apps/web/src/api.ts", import.meta.url).href
)) as {
  deleteAccount: (password: string, signal?: AbortSignal) => Promise<{ erased: boolean; userId: string; status: string }>;
};

const ROOT = process.cwd();
const AMBER_REGEX = /#F59E0B|#D97706|#FBBF24|#FCD34D|245\s*,\s*158\s*,\s*11/i;

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((idx) => {
    const channel = parseInt(clean.slice(idx, idx + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function extractCssVar(block: string, name: string): string {
  const match = block.match(new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(match && match[1], `Missing hex token ${name}`);
  return match[1];
}

test("PROD-03B-A: Legal pages SSR cleanly across vi/en/zh with disclosures and zero XSS/amber", () => {
  const locales: Locale[] = ["vi", "en", "zh"];
  for (const locale of locales) {
    for (const page of LEGAL_ROUTES) {
      const html = renderToStaticMarkup(
        React.createElement(LegalPages, { page, locale }),
      );
      assert.ok(html.includes(`data-testid="legal-page-${page}"`));
      assert.ok(html.includes("contact@polyglot.study"));
      assert.ok(!/<script\b/i.test(html), "Must not emit script tags");
      assert.ok(!/javascript:/i.test(html), "Must not emit javascript: URLs");
      assert.ok(!AMBER_REGEX.test(html), "Must not emit amber tokens");
    }
    const privacyHtml = renderToStaticMarkup(
      React.createElement(LegalPages, { page: "privacy", locale }),
    );
    for (const token of [
      "polyglot_session",
      "polyglot_device",
      "polyglot.local-speaking",
      "polyglot-offline-srs",
      "OpenAI",
      "Groq",
      "Gemini",
      "Cloudflare",
      "Azure Speech",
      "Wikipedia",
    ]) {
      assert.ok(privacyHtml.includes(token), `Privacy (${locale}) missing ${token}`);
    }
    const termsHtml = renderToStaticMarkup(
      React.createElement(LegalPages, { page: "terms", locale }),
    );
    for (const token of ["$0", "IELTS", "HSK", "VSTEP", "Cambridge", "CPE"]) {
      assert.ok(termsHtml.includes(token), `Terms (${locale}) missing ${token}`);
    }
    const creditsHtml = renderToStaticMarkup(
      React.createElement(LegalPages, { page: "credits", locale }),
    );
    for (const token of [
      "CC-CEDICT",
      "CC BY-SA 4.0",
      "HanziWriter",
      "Qwen3-TTS",
      "Piper",
      "Whisper",
      "Silero VAD",
      "OpenCC",
      "Three.js",
      "Lenis",
      "Phosphor Icons",
    ]) {
      assert.ok(creditsHtml.includes(token), `Credits (${locale}) missing ${token}`);
    }
  }
});

test("PROD-03B-B: #catalog normalizes to #courses and #catalog/slug normalizes to courses/slug", () => {
  assert.equal(normalizeHashRoute("#catalog"), "courses");
  assert.equal(normalizeHashRoute("catalog"), "courses");
  assert.equal(normalizeHashRoute("#catalog/en-b1"), "courses/en-b1");
});

test("PROD-03B-C: lesson.tsx removes clickable vocabulary div wrapping nested buttons", () => {
  const lessonSrc = fs.readFileSync(
    path.join(ROOT, "apps/web/src/lesson.tsx"),
    "utf8",
  );
  assert.ok(
    !/<div[^>]*className="vocabulary-item-interactive"[^>]*onClick=/.test(lessonSrc),
    "vocabulary-item-interactive div must not have onClick handler",
  );
  assert.ok(
    lessonSrc.includes('className="vocab-inspect-btn"'),
    "vocabulary item must use a sibling native button for term inspection",
  );
});

test("PROD-03B-D: Boot SVG, WebGL canvases, and ExamReadinessPanel expose A11y & non-affiliation disclosures", () => {
  const overlayHtml = renderToStaticMarkup(
    React.createElement(BootLoadingOverlay, {
      locale: "en",
      phase: "session",
      progress: 45,
      variant: "fullscreen",
    }),
  );
  assert.ok(
    /<svg[^>]*class="polyglot-boot-sigil"[^>]*aria-hidden="true"/.test(overlayHtml),
    "Boot sigil SVG must include aria-hidden=true",
  );

  const cinematicSrc = fs.readFileSync(
    path.join(ROOT, "apps/web/src/cinematic-scene.tsx"),
    "utf8",
  );
  assert.ok(cinematicSrc.includes('setAttribute("aria-hidden", "true")'));

  const petStageSrc = fs.readFileSync(
    path.join(ROOT, "apps/web/src/pet-3d-stage.ts"),
    "utf8",
  );
  assert.ok(petStageSrc.includes('setAttribute("role", "img")'));
  assert.ok(petStageSrc.includes('setAttribute(\n      "aria-label"') || petStageSrc.includes('setAttribute("aria-label"'));

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const panelHtml = renderToStaticMarkup(
      React.createElement(ExamReadinessPanel, {
        locale,
        mockResults: [],
      }),
    );
    assert.ok(panelHtml.includes("exam-readiness-disclaimer"));
    assert.ok(panelHtml.includes("IELTS") && panelHtml.includes("HSK") && panelHtml.includes("VSTEP"));
  }
});

test("PROD-03B-E: LICENSE-CC-BY-SA-4.0.html strips remote scripts and stylesheets while preserving license text", () => {
  const html = fs.readFileSync(
    path.join(ROOT, "apps/web/public/pinyin/LICENSE-CC-BY-SA-4.0.html"),
    "utf8",
  );
  assert.ok(!/code\.jquery\.com/i.test(html), "Must not reference code.jquery.com");
  const remoteScriptRe = new RegExp('<script\\b[^>]*src\\s*=\\s*["\'](?:https?:)?\\x2f\\x2f', "i");
  const remoteLinkRe = new RegExp('<link\\b[^>]*href\\s*=\\s*["\']https?:\\x2f\\x2f', "i");
  assert.ok(!remoteScriptRe.test(html), "Must not include remote script tags");
  assert.ok(!remoteLinkRe.test(html), "Must not include remote stylesheet links");
  assert.ok(html.includes("Attribution-ShareAlike 4.0 International"));
  assert.ok(html.includes("Section 1 – Definitions."));
});

test("PROD-03B-F: Dark theme tokens in style.css meet WCAG AA contrast with zero amber tokens", () => {
  const styleCss = fs.readFileSync(
    path.join(ROOT, "apps/web/src/style.css"),
    "utf8",
  );
  const darkDefaultBlock = styleCss.match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.ok(darkDefaultBlock.length > 0);
  const darkSurface = extractCssVar(darkDefaultBlock, "--surface");
  const darkBorder = extractCssVar(darkDefaultBlock, "--control-border");
  const darkBorderStrong = extractCssVar(darkDefaultBlock, "--border-strong");
  assert.ok(contrastRatio(darkBorder, darkSurface) >= 3.0, `Default dark --control-border contrast ${contrastRatio(darkBorder, darkSurface)} < 3.0`);
  assert.ok(contrastRatio(darkBorderStrong, darkSurface) >= 3.0, `Default dark --border-strong contrast ${contrastRatio(darkBorderStrong, darkSurface)} < 3.0`);

  for (const preset of ["obsidian-navy", "emerald-jade", "sapphire-ivory"]) {
    const regex = new RegExp(`:root\\[data-theme="dark"\\]\\[data-theme-preset="${preset}"\\]\\s*\\{([^}]+)\\}`);
    const block = styleCss.match(regex)?.[1] ?? "";
    assert.ok(block.length > 0, `Missing dark block for ${preset}`);
    const surface = extractCssVar(block, "--surface");
    const controlBorder = extractCssVar(block, "--control-border");
    const accent = extractCssVar(block, "--accent");
    const sage = extractCssVar(block, "--sage");
    const onInk = extractCssVar(block, "--on-ink");
    assert.ok(contrastRatio(controlBorder, surface) >= 3.0, `${preset} --control-border < 3.0`);
    assert.ok(contrastRatio(accent, surface) >= 4.5, `${preset} --accent < 4.5`);
    assert.ok(contrastRatio(sage, surface) >= 4.5, `${preset} --sage < 4.5`);
    assert.ok(contrastRatio(onInk, accent) >= 4.5, `${preset} --on-ink on --accent < 4.5`);
  }

  for (const rel of [
    "apps/web/src/style.css",
    "apps/web/src/cinematic.css",
    "apps/web/src/learning-tools.css",
    "apps/web/src/impeccable-polish.css",
  ]) {
    const css = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(!AMBER_REGEX.test(css), `Amber token found in ${rel}`);
  }
});

test("PROD-03B-G: Logout privacy purge deletes local IndexedDB databases and user keys while preserving guest preferences", () => {
  const store = new Map<string, string>([
    ["polyglot.locale", "vi"],
    ["polyglot.theme", "dark"],
    ["polyglot.themePreset", "emerald-jade"],
    ["polyglot.vault.note.u42.doc1", "private note"],
    ["polyglot.mined-fsrs.u42", "[]"],
    ["polyglot.draft.u42.lesson1", "{}"],
    ["polyglot.catalog.u42", "zh"],
  ]);
  const fakeStorage: Pick<Storage, "length" | "key" | "removeItem"> = {
    get length() {
      return store.size;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
  const deletedDbs: string[] = [];
  const fakeIdb: Pick<IDBFactory, "deleteDatabase"> = {
    deleteDatabase(name: string) {
      deletedDbs.push(name);
      return {} as IDBOpenDBRequest;
    },
  };

  purgeClientPrivacyStorage("u42", fakeStorage, fakeIdb);

  assert.deepEqual(deletedDbs.sort(), ["polyglot-offline-srs", "polyglot.local-speaking"]);
  assert.equal(store.get("polyglot.locale"), "vi");
  assert.equal(store.get("polyglot.theme"), "dark");
  assert.equal(store.get("polyglot.themePreset"), "emerald-jade");
  assert.equal(store.has("polyglot.vault.note.u42.doc1"), false);
  assert.equal(store.has("polyglot.mined-fsrs.u42"), false);
  assert.equal(store.has("polyglot.draft.u42.lesson1"), false);
  assert.equal(store.has("polyglot.catalog.u42"), false);

  const mainSrc = fs.readFileSync(path.join(ROOT, "apps/web/src/main.tsx"), "utf8");
  assert.ok(mainSrc.includes("purgeClientPrivacyStorage(activeUserId)"));
});

test("PROD-03B-H: Strict 1A anonymous allowlist sweeps all leaked userId polyglot keys without userId across localStorage and sessionStorage", () => {
  assert.ok(
    ANONYMOUS_DEVICE_STORAGE_ALLOWLIST instanceof Set,
    "main.tsx must export canonical ANONYMOUS_DEVICE_STORAGE_ALLOWLIST Set",
  );
  for (const key of [
    "polyglot.theme.active",
    "polyglot.themePreset.active",
    "polyglot.presentation.active",
    "polyglot.locale",
    "polyglot.motion3d",
    "polyglot.cursor-trail",
    "polyglot.sidebar_open",
    "polyglot.spatial-audio.muted",
    "polyglot.cookie-notice.v1",
    "polyglot.auth.notebook-visit.v1",
  ]) {
    assert.ok(
      ANONYMOUS_DEVICE_STORAGE_ALLOWLIST.has(key),
      `ANONYMOUS_DEVICE_STORAGE_ALLOWLIST missing ${key}`,
    );
  }

  const leakedLocalKeys = [
    'polyglot.work:["0a928098-test"]',
    'polyglot.work.["0a928098-test","lesson-1"]',
    "polyglot.media.device:0a928098-test",
    "polyglot.presentation.account:0a928098-test",
    "polyglot.presentation.account.0a928098-test",
    "polyglot.theme.account:0a928098-test",
    "polyglot.theme.account.0a928098-test",
    "polyglot.themePreset.account:0a928098-test",
    "polyglot.themePreset.account.0a928098-test",
    "polyglot_mini_quiz_passed:0a928098-test",
    "polyglot_tour_state:0a928098-test",
    "polyglot.vault.note.0a928098-test.doc1",
  ];
  const localMap = new Map<string, string>([
    ...leakedLocalKeys.map((k): [string, string] => [k, "secret"]),
    ["polyglot.theme.active", "dark"],
    ["polyglot.locale", "vi"],
    ["polyglot.cookie-notice.v1", "1"],
    ["polyglot.auth.notebook-visit.v1", '{"hasAccount":true,"lastActiveAt":1}'],
    ["other_app_key", "keep-me"],
    ["tripp_chat_heads_v1", "third-party"],
  ]);
  const sessionMap = new Map<string, string>([
    ["polyglot.last_placement_grade:0a928098-test", "B1"],
    ["polyglot.mock-draft:0a928098-test:m1", "{}"],
    ["polyglot.boot.hydrated.v1", "1"],
    ["other_session_key", "keep-session"],
  ]);
  const wrap = (map: Map<string, string>): Pick<Storage, "length" | "key" | "removeItem"> => ({
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
  });
  const deletedDbs: string[] = [];
  const fakeIdb: Pick<IDBFactory, "deleteDatabase"> = {
    deleteDatabase(name: string) {
      deletedDbs.push(name);
      return {} as IDBOpenDBRequest;
    },
  };

  purgeClientPrivacyStorage(null, wrap(localMap), fakeIdb, wrap(sessionMap));

  for (const k of leakedLocalKeys) {
    assert.equal(localMap.has(k), false, `Expected leaked key purged without userId: ${k}`);
  }
  assert.equal(localMap.get("polyglot.theme.active"), "dark");
  assert.equal(localMap.get("polyglot.locale"), "vi");
  assert.equal(localMap.get("polyglot.cookie-notice.v1"), "1");
  assert.equal(localMap.get("other_app_key"), "keep-me");
  assert.equal(localMap.get("tripp_chat_heads_v1"), "third-party");

  assert.equal(sessionMap.has("polyglot.last_placement_grade:0a928098-test"), false);
  assert.equal(sessionMap.has("polyglot.mock-draft:0a928098-test:m1"), false);
  assert.equal(sessionMap.get("polyglot.boot.hydrated.v1"), "1");
  assert.equal(sessionMap.get("other_session_key"), "keep-session");
  assert.deepEqual(deletedDbs.sort(), ["polyglot-offline-srs", "polyglot.local-speaking"]);

  const mainSrc = fs.readFileSync(path.join(ROOT, "apps/web/src/main.tsx"), "utf8");
  assert.ok(mainSrc.includes("purgeClientPrivacyStorage(null)"));
});

test("PROD-04-A: AccountDeleteDisclosure renders across vi/en/zh with password, unchecked confirmation, disabled submit, and zero amber/XSS", () => {
  const expectedByLocale: Record<Locale, string[]> = {
    vi: ["Vùng nguy hiểm", "Nhập mật khẩu hiện tại", "Xóa tài khoản vĩnh viễn"],
    en: ["Danger Zone", "Enter your current password", "Delete my account permanently"],
    zh: ["危险操作", "请输入当前密码", "永久删除我的账户"],
  };
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(AccountDeleteDisclosure, { locale }),
    );
    assert.ok(html.includes('data-testid="settings-danger-zone"'));
    assert.ok(html.includes('data-testid="settings-delete-disclosure"'));
    assert.ok(html.includes("<details"));
    assert.ok(html.includes("<summary"));
    assert.ok(
      /<input[^>]*type="password"[^>]*required/.test(html) ||
        /<input[^>]*required[^>]*type="password"/.test(html),
      `Password input (${locale}) must be required`,
    );
    assert.ok(
      html.includes('data-testid="settings-delete-confirm-checkbox"'),
      `Confirmation checkbox (${locale}) missing`,
    );
    assert.ok(
      !/<input[^>]*type="checkbox"[^>]*checked/.test(html),
      `Confirmation checkbox (${locale}) must be unchecked by default`,
    );
    assert.ok(
      /<button[^>]*data-testid="settings-delete-submit"[^>]*disabled/.test(html) ||
        /<button[^>]*disabled[^>]*data-testid="settings-delete-submit"/.test(html),
      `Delete submit button (${locale}) must start disabled`,
    );
    for (const phrase of expectedByLocale[locale]) {
      assert.ok(html.includes(phrase), `Delete UI (${locale}) missing phrase: ${phrase}`);
    }
    assert.ok(!/<script\b/i.test(html), "Must not emit script tags");
    assert.ok(!/javascript:/i.test(html), "Must not emit javascript: URLs");
    assert.ok(!AMBER_REGEX.test(html), "Must not emit amber tokens");
  }

  assert.equal(typeof deleteAccount, "function");
  const apiSrc = fs.readFileSync(path.join(ROOT, "apps/web/src/api.ts"), "utf8");
  assert.ok(
    /export const deleteAccount\s*=\s*\(password:\s*string/.test(apiSrc),
    "api.ts must export deleteAccount(password: string)",
  );
  assert.ok(
    apiSrc.includes('"/me"') && apiSrc.includes('"DELETE"') && apiSrc.includes("currentPassword: password"),
    "deleteAccount must send DELETE /api/v1/me with { currentPassword: password }",
  );
  const mainSrc = fs.readFileSync(path.join(ROOT, "apps/web/src/main.tsx"), "utf8");
  assert.ok(mainSrc.includes("onAccountDeleted={handleAccountDeleted}"));
  assert.ok(mainSrc.includes('go("login")'));
  assert.ok(mainSrc.includes("polyglot:toast"));
});
