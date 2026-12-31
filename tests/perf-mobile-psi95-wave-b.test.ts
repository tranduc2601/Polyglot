import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { renderSsrHubHtml, SSR_HUB_PAGES } from "../scripts/ssr-content-hub.js";
import { translator } from "../apps/web/src/i18n.js";

const ROOT = process.cwd();
const WEB_DIR = join(ROOT, "apps", "web");
const WEB_SRC = join(WEB_DIR, "src");

test("WAVEB-SPLIT-01: cold entry splits core-i18n, core-icons, cookie-consent-state, and lazy-loads heavy shell modules", async () => {
  for (const rel of ["core-i18n.ts", "core-icons.tsx", "cookie-consent-state.ts"]) {
    assert.equal(existsSync(join(WEB_SRC, rel)), true, `Missing split cold-entry module: ${rel}`);
  }

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  assert.equal(/import\s*\{[^}]*\}\s*from\s*"\.\/i18n\.js"/.test(mainSrc), false, "main.tsx must not statically import full ./i18n.js");
  assert.equal(/import\s*\{[^}]*\bAppIcon\b[^}]*\}\s*from\s*"\.\/app-icons\.js"/.test(mainSrc), false, "main.tsx must not statically import full ./app-icons.js");
  assert.equal(/import\s*\{[^}]*\bCookieConsentBanner\b[^}]*\}\s*from\s*"\.\/cookie-consent\.js"/.test(mainSrc), false, "main.tsx must lazy-load CookieConsentBanner");
  assert.equal(/import\s*\{[^}]*\bToastViewport\b[^}]*\}\s*from\s*"\.\/toast\.js"/.test(mainSrc), false, "main.tsx must lazy-load ToastViewport");
  assert.equal(/import\s*\{[^}]*\bBootLoadingOverlay\b[^}]*\}\s*from\s*"\.\/boot-loading-overlay\.js"/.test(mainSrc), false, "main.tsx must lazy-load BootLoadingOverlay");

  assert.ok(mainSrc.includes('from "./core-i18n.js"'), "main.tsx must use lightweight ./core-i18n.js");
  assert.ok(mainSrc.includes('from "./core-icons.js"'), "main.tsx must use lightweight ./core-icons.js");
  assert.ok(mainSrc.includes('from "./cookie-consent-state.js"'), "main.tsx must read cookie state from ./cookie-consent-state.js");
  assert.ok(mainSrc.includes('import("./i18n.js")'), "main.tsx must dynamically load full ./i18n.js for workspace routes");

  for (const rel of ["auth-theme-toggle.tsx", "presentation-picker.tsx", "deferred-scenes.tsx"]) {
    const src = readFileSync(join(WEB_SRC, rel), "utf8");
    assert.equal(src.includes("./i18n.js"), false, `${rel} must not statically import full ./i18n.js`);
    assert.equal(src.includes("./app-icons.js"), false, `${rel} must not statically import full ./app-icons.js`);
  }

  const coreI18n = (await import(new URL("../apps/web/src/core-i18n.ts", import.meta.url).href)) as {
    CORE_COPY: Record<"vi" | "en" | "zh", Record<string, string>>;
    coreTranslator: (locale: "vi" | "en" | "zh") => (key: string) => string;
  };
  for (const locale of ["vi", "en", "zh"] as const) {
    const fullT = translator(locale);
    const coreT = coreI18n.coreTranslator(locale);
    for (const key of Object.keys(coreI18n.CORE_COPY[locale])) {
      assert.equal(coreT(key), fullT(key as Parameters<typeof fullT>[0]), `Mismatch for ${locale}.${key}`);
    }
  }
});

test("WAVEB-COLD-LCP-01: index.html mounts non-destructive mobile cold shell outside #root with calibrated fallback metrics and strict CSP", () => {
  const indexHtml = readFileSync(join(WEB_DIR, "index.html"), "utf8");
  const viteSrc = readFileSync(join(WEB_DIR, "vite.config.ts"), "utf8");
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");

  const shellIdx = indexHtml.indexOf('id="auth-mobile-cold-shell" class="auth-mobile-cold-shell" aria-hidden="true"');
  const rootIdx = indexHtml.indexOf('<div id="root">');
  assert.ok(shellIdx !== -1 && rootIdx !== -1 && shellIdx < rootIdx, "index.html must place #auth-mobile-cold-shell outside and ahead of #root so createRoot does not destroy Frame 1 LCP");
  assert.ok(indexHtml.includes("size-adjust:112%") || indexHtml.includes("size-adjust: 112%"), "index.html must calibrate Lora Fallback size-adjust to prevent font-swap LCP late replacement");
  assert.ok(mainSrc.includes('getElementById("auth-mobile-cold-shell")'), "main.tsx must cleanly remove #auth-mobile-cold-shell after initial hydration frame");
  assert.equal(/<script(?:\s+[^>]*)?>\s*[^<\s]/i.test(indexHtml.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, "")), false, "index.html must not contain executable inline scripts violating script-src 'self'");
  assert.equal(viteSrc.includes("onload="), false, "vite.config.ts must never emit inline onload handlers");
});

test("WAVEB-BUNDLE-CEILING-01: built dist/web/assets/index-*.js stays strictly <= 82,000 bytes", async () => {
  const assetsDir = join(ROOT, "dist", "web", "assets");
  let size = 0;
  let label = "";
  if (existsSync(assetsDir)) {
    const entryJs = readdirSync(assetsDir).find((f) => /^index-[^/]+\.js$/.test(f));
    assert.ok(entryJs, "Missing dist/web/assets/index-*.js");
    label = entryJs;
    size = statSync(join(assetsDir, entryJs)).size;
  } else {
    const { build } = await import("vite");
    const output = await build({
      configFile: join(WEB_DIR, "vite.config.ts"),
      logLevel: "silent",
      build: { write: false },
    });
    const outputs = Array.isArray(output) ? output : [output];
    const chunks = outputs.flatMap((o) => ("output" in o ? o.output : []));
    const entryChunk = chunks.find(
      (item) => item.type === "chunk" && /^assets\/index-[^/]+\.js$/.test(item.fileName),
    );
    assert.ok(entryChunk && entryChunk.type === "chunk", "Missing in-memory built assets/index-*.js chunk");
    label = entryChunk.fileName;
    size = Buffer.byteLength(entryChunk.code, "utf8");
  }
  assert.ok(size <= 82_000, `Cold entry ${label} is ${size} bytes; expected <= 82,000 bytes`);
});

test("WAVEB-SSR-A11Y-IMPECCABLE-01: SSR guide pages underline inline links, cap prose measure, and remove side-tab border-left", () => {
  const cefrPage = SSR_HUB_PAGES.find((p) => p.path === "/guides/english-cefr");
  assert.ok(cefrPage, "Missing /guides/english-cefr page spec");
  const html = renderSsrHubHtml(cefrPage, "https://polyglot.study");

  assert.match(html, /article\s+a\s*\{[^}]*text-decoration:\s*underline[^}]*text-underline-offset:/s, "SSR hub must underline inline article links for WCAG 1.4.1 link-in-text-block");
  assert.match(html, /nav\.top\s+a,\s*footer\s+nav\s+a,\s*\.cta\s+a,\s*ul\.links\s+a\s*\{[^}]*text-decoration:\s*none/s, "SSR hub button links must remain cleanly styled without underline");
  assert.match(html, /article\s+p,\s*article\s+li\s*\{[^}]*max-width:\s*(?:6[4-9]|7[0-2])ch[^}]*text-wrap:\s*pretty/s, "SSR hub prose must cap line measure to <= 72ch with text-wrap: pretty");
  assert.equal(/\.key-takeaways\s*\{[^}]*border-left:\s*4px/s.test(html), false, "SSR hub .key-takeaways must not use one-sided border-left: 4px side-tab");
  assert.ok(html.includes('class="key-takeaways"'), "SSR hub must retain .key-takeaways section");
});
