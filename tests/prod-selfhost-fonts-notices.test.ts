import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SECURITY_HEADERS } from "../packages/runtime/security-headers.js";
import { LegalPages } from "../apps/web/src/legal-pages.js";
import type { Locale } from "../packages/contracts/index.js";

const ROOT = process.cwd();
const WOFF2_MAGIC_HEX = "774f4632";

test("PROD-07A-1: index.html, security-headers.ts, and nginx configs eliminate external Google Fonts origins and cache /fonts/", () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, "apps/web/index.html"), "utf8");
  const secHeadersSrc = fs.readFileSync(path.join(ROOT, "packages/runtime/security-headers.ts"), "utf8");
  const nginxConf = fs.readFileSync(path.join(ROOT, "infra/nginx.conf"), "utf8");
  const nginxTls = fs.readFileSync(path.join(ROOT, "infra/nginx.tls.conf.template"), "utf8");

  for (const [label, content] of [
    ["apps/web/index.html", indexHtml],
    ["packages/runtime/security-headers.ts", secHeadersSrc],
    ["infra/nginx.conf", nginxConf],
    ["infra/nginx.tls.conf.template", nginxTls],
  ] as const) {
    assert.equal(content.includes("fonts.googleapis.com"), false, `${label} must not reference fonts.googleapis.com`);
    assert.equal(content.includes("fonts.gstatic.com"), false, `${label} must not reference fonts.gstatic.com`);
  }

  const csp = SECURITY_HEADERS["content-security-policy"];
  assert.ok(csp.includes("style-src 'self' 'unsafe-inline';"), "CSP style-src must stay self + unsafe-inline only");
  assert.ok(csp.includes("font-src 'self' data:;"), "CSP font-src must restrict to self and data:");
  assert.equal(csp.includes("fonts.googleapis.com"), false);
  assert.equal(csp.includes("fonts.gstatic.com"), false);

  assert.ok(nginxConf.includes("location ^~ /fonts/"), "infra/nginx.conf must define /fonts/ location block");
  assert.ok(nginxConf.includes("font/woff2 woff2;"), "infra/nginx.conf must declare font/woff2 MIME type");
  assert.ok(nginxTls.includes("location ^~ /fonts/"), "infra/nginx.tls.conf.template must define /fonts/ location block");
});

test("PROD-07A-2: every local woff2 URL in fonts.css exists on disk with valid wOF2 magic header and lean bundle size", () => {
  const fontsCssPath = path.join(ROOT, "apps/web/src/fonts.css");
  const fontsCss = fs.readFileSync(fontsCssPath, "utf8");
  const mainTsx = fs.readFileSync(path.join(ROOT, "apps/web/src/main.tsx"), "utf8");

  const fontsIdx = mainTsx.indexOf('import "./fonts.css"');
  const styleIdx = mainTsx.indexOf('import("./style.css")');
  const layoutIdx = mainTsx.indexOf('import("./layout-repairs.css")');
  const physicsIdx = mainTsx.indexOf('import("./physics-320px-hardening.css")');
  const repairIdx = mainTsx.indexOf('import("./specificity-theme-repair.css")');
  assert.ok(fontsIdx >= 0 && styleIdx > fontsIdx, "main.tsx must import ./fonts.css before ./style.css");
  assert.ok(layoutIdx > styleIdx && physicsIdx > layoutIdx && repairIdx > physicsIdx, "CSS cascade order must be preserved");

  assert.equal(fontsCss.includes("fonts.googleapis.com"), false);
  assert.equal(fontsCss.includes("fonts.gstatic.com"), false);

  const fontFaceBlocks = fontsCss.match(/@font-face\s*\{[^}]+\}/g) ?? [];
  assert.ok(fontFaceBlocks.length >= 15, `Expected at least 15 @font-face declarations, got ${fontFaceBlocks.length}`);
  for (const block of fontFaceBlocks) {
    assert.ok(block.includes("font-display: swap;"), "Every @font-face must declare font-display: swap");
    assert.ok(block.includes("unicode-range:"), "Every @font-face must declare unicode-range");
  }

  const urlMatches = [...fontsCss.matchAll(/url\(["']?(\/fonts\/[^)"']+\.woff2)["']?\)/g)].map((m) => m[1]!);
  assert.equal(urlMatches.length, fontFaceBlocks.length, "Every @font-face must reference a local woff2 font file");

  const uniqueFiles = new Set(urlMatches);
  let totalBytes = 0;
  for (const urlPath of uniqueFiles) {
    const fileName = urlPath.slice("/fonts/".length);
    const absPath = path.join(ROOT, "apps/web/public/fonts", fileName);
    assert.ok(fs.existsSync(absPath), `Missing self-hosted font file: ${absPath}`);
    const buf = fs.readFileSync(absPath);
    assert.ok(buf.length > 1000, `Font file unexpectedly small: ${fileName} (${buf.length} bytes)`);
    assert.equal(buf.subarray(0, 4).toString("hex"), WOFF2_MAGIC_HEX, `Invalid wOF2 header in ${fileName}`);
    totalBytes += buf.length;
  }
  assert.ok(totalBytes < 300 * 1024, `Total woff2 bundle (${totalBytes} bytes) must stay lean (< 300 KB)`);

  const oflPath = path.join(ROOT, "apps/web/public/fonts/OFL.txt");
  assert.ok(fs.existsSync(oflPath), "Missing SIL OFL 1.1 license file apps/web/public/fonts/OFL.txt");
  const oflText = fs.readFileSync(oflPath, "utf8");
  assert.ok(oflText.includes("SIL OPEN FONT LICENSE Version 1.1"));
  assert.ok(oflText.includes("Be Vietnam Pro"));
  assert.ok(oflText.includes("Lora"));
});

test("PROD-07A-3: THIRD_PARTY_NOTICES.md covers all runtime dependencies, static assets, OFL fonts, and internal corpus exclusion", () => {
  const noticesPath = path.join(ROOT, "THIRD_PARTY_NOTICES.md");
  assert.ok(fs.existsSync(noticesPath), "Missing root THIRD_PARTY_NOTICES.md");
  const notices = fs.readFileSync(noticesPath, "utf8");

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
    dependencies: Record<string, string>;
  };
  for (const [depName, depVer] of Object.entries(pkg.dependencies)) {
    assert.ok(notices.includes(depName), `THIRD_PARTY_NOTICES.md missing runtime dependency ${depName}`);
    assert.ok(notices.includes(depVer), `THIRD_PARTY_NOTICES.md missing version ${depVer} for ${depName}`);
  }

  for (const requiredToken of [
    "CC-CEDICT",
    "CC BY-SA 4.0",
    "Arphic",
    "ARPHICPL.TXT",
    "SIL OFL 1.1",
    "Be Vietnam Pro",
    "Lora",
    "CC BY 4.0",
    "Apache-2.0",
    "MIT",
    "OpenCC",
    "Qwen3-TTS",
    "Whisper",
    "Silero VAD",
    "Piper",
    "jieba",
    "POLYGLOT_INTERNAL_CORPUS_ENABLED=false",
  ]) {
    assert.ok(notices.includes(requiredToken), `THIRD_PARTY_NOTICES.md missing required token: ${requiredToken}`);
  }
});

test("PROD-07A-4: LegalPages disclose self-hosted SIL OFL 1.1 fonts across vi/en/zh with zero Google Fonts CDN references", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    for (const page of ["privacy", "cookies", "credits"] as const) {
      const html = renderToStaticMarkup(React.createElement(LegalPages, { page, locale }));
      assert.ok(html.includes("Be Vietnam Pro"), `${page} (${locale}) missing Be Vietnam Pro disclosure`);
      assert.ok(html.includes("Lora"), `${page} (${locale}) missing Lora disclosure`);
      assert.equal(html.includes("fonts.googleapis.com"), false);
      assert.equal(html.includes("fonts.gstatic.com"), false);
    }
    const creditsHtml = renderToStaticMarkup(React.createElement(LegalPages, { page: "credits", locale }));
    assert.ok(creditsHtml.includes("SIL OFL 1.1"), `credits (${locale}) missing SIL OFL 1.1`);
  }
});
