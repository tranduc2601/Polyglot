import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

(globalThis as unknown as { React: typeof React }).React = React;

const WEB_SRC = path.join(process.cwd(), "apps", "web", "src");

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

test("VID26-01: SpatialWorld mounts collapsed course trigger pill inline to the right of SpatialDock without duplicate language text", async () => {
  const { SpatialWorld } = (await import(
    new URL("../apps/web/src/spatial-world.tsx", import.meta.url).href
  )) as { SpatialWorld: React.ComponentType<any> };

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(SpatialWorld, {
        locale,
        changeLocale: () => {},
        themeMode: "dark",
        changeTheme: () => {},
        presentationMode: "cinematic",
        changePresentationMode: () => {},
        pendingPreferences: 0,
        streakDays: 3,
      }),
    );

    const rowIdx = html.indexOf('data-testid="spatial-bottom-inline-row"');
    const dockIdx = html.indexOf('data-testid="spatial-control-pill"');
    const slotIdx = html.indexOf('data-testid="spatial-course-pill-slot"');
    const pillIdx = html.indexOf('data-testid="spatial-course-toggle-pill"');

    assert.ok(rowIdx !== -1, `Expected spatial-bottom-inline-row (${locale})`);
    assert.ok(dockIdx > rowIdx, `SpatialDock must live inside spatial-bottom-inline-row (${locale})`);
    assert.ok(slotIdx > dockIdx, `spatial-course-pill-slot must follow SpatialDock inline to the right (${locale})`);
    assert.ok(pillIdx > slotIdx, `spatial-course-toggle-pill must sit inside spatial-course-pill-slot (${locale})`);

    const h1Matches = html.match(/<h1\b[^>]*>.*?<\/h1>/gi) ?? [];
    assert.equal(h1Matches.length, 1, `SpatialWorld (${locale}) must render exactly 1 <h1>`);
    assert.ok(h1Matches[0]!.includes("sr-only"), `Collapsed #home <h1> must be visually hidden (${locale})`);

    const pillSlice = html.slice(pillIdx, html.indexOf("</button>", pillIdx));
    assert.ok(pillSlice.includes("EN · UK"), `Collapsed pill must show beacon code (${locale})`);
    assert.ok(pillSlice.includes("pill-action"), `Collapsed pill must show localized short action label (${locale})`);
    assert.equal(pillSlice.includes("English (Toàn cầu)"), false, `Collapsed pill must not repeat verbose English (Toàn cầu) (${locale})`);
    assert.equal(pillSlice.includes("BÀI HỌC:"), false, `Collapsed pill must not repeat legacy BÀI HỌC: prefix (${locale})`);
  }
});

test("VID26-02: cinematic.css centers inline row with animated glide transition honoring decision 2A and removes hover teleport", () => {
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");

  assert.match(
    cinematicCss,
    /html\[data-presentation-mode="cinematic"\]\s+\.spatial-bottom-inline-row\s*\{[^}]*left:\s*50%\s*!important;[^}]*transform:\s*translateX\(-50%\)\s*!important;[^}]*display:\s*inline-flex\s*!important;/s,
  );
  assert.match(
    cinematicCss,
    /\.spatial-course-pill-slot\s*\{[^}]*grid-template-columns:\s*1fr;[^}]*transition:/s,
  );
  assert.match(
    cinematicCss,
    /\.spatial-course-pill-slot\.is-collapsed\s*\{[^}]*grid-template-columns:\s*0fr;/s,
  );
  assert.match(
    cinematicCss,
    /:not\(\[data-motion3d="off"\]\):not\(\[data-motion3d="reduced"\]\)[\s\S]*?\.spatial-course-pill-slot\s*\{[^}]*transition:[^;]*320ms[^;]*!important;/,
  );
  const hoverIdx = cinematicCss.indexOf(".spatial-course-toggle-pill:hover {");
  assert.ok(hoverIdx !== -1);
  const hoverBlock = cinematicCss.slice(hoverIdx, cinematicCss.indexOf("}", hoverIdx) + 1);
  assert.equal(
    hoverBlock.includes("translateX(-50%)"),
    false,
    "Inline .spatial-course-toggle-pill:hover must not apply translateX(-50%)",
  );
});

test("VID25A-01: motion3d-resume-pill sits bottom-left symmetrically and centered buttons preserve transform on hover/active/focus-visible", () => {
  const spatialSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");
  const authCoreCss = fs.readFileSync(path.join(WEB_SRC, "auth-core.css"), "utf8");
  const authBookCss = fs.readFileSync(path.join(WEB_SRC, "auth-2d-book.css"), "utf8");
  const authExpCss = fs.readFileSync(path.join(WEB_SRC, "auth-experience.css"), "utf8");

  assert.match(spatialSrc, /\(motionPref\s*===\s*"off"\s*\|\|\s*motionPref\s*===\s*"reduced"\)\s*&&/);

  const resumeIdx = cinematicCss.indexOf("html .spatial-motion-resume-pill {");
  assert.ok(resumeIdx !== -1);
  const resumeBlock = cinematicCss.slice(resumeIdx, cinematicCss.indexOf("}", resumeIdx) + 1);
  assert.equal(resumeBlock.includes("left: 50%"), false, "motion3d-resume-pill must not center at left: 50%");
  assert.equal(resumeBlock.includes("translateX(-50%)"), false, "motion3d-resume-pill must not use translateX(-50%)");
  assert.match(resumeBlock, /left:\s*max\(72px,/);
  assert.match(resumeBlock, /bottom:\s*calc\(20px\s*\+\s*env\(safe-area-inset-bottom\)\)/);

  assert.match(cinematicCss, /html\s+\.spatial-motion-resume-pill:hover[\s\S]*?transform:\s*none\s*!important;/);

  for (const [name, css] of [
    ["auth-core.css", authCoreCss],
    ["auth-experience.css", authExpCss],
  ] as const) {
    assert.match(
      css,
      /\.auth-center-pull-cord-btn:hover,\s*\.auth-center-pull-cord-btn:active,\s*\.auth-center-pull-cord-btn:focus-visible\s*\{[^}]*transform:\s*translate\(-50%,\s*0\)\s*!important;/s,
      `${name} must preserve translate(-50%, 0) on .auth-center-pull-cord-btn hover/active/focus-visible`,
    );
  }

  for (const [name, css] of [
    ["auth-2d-book.css", authBookCss],
    ["auth-experience.css", authExpCss],
  ] as const) {
    assert.match(
      css,
      /\.auth-lamp-toggle-btn:hover,\s*\.auth-lamp-toggle-btn:active,\s*\.auth-lamp-toggle-btn:focus-visible\s*\{[^}]*transform:\s*translateX\(-50%\)\s*!important;/s,
      `${name} must preserve translateX(-50%) on .auth-lamp-toggle-btn hover/active/focus-visible`,
    );
  }
});

test("VID25B-01: #history active filter button defines >= 7:1 solid contrast in both Light and Dark modes without amber tokens", () => {
  const learningCss = fs.readFileSync(path.join(WEB_SRC, "learning-tools.css"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const combined = `${learningCss}\n${polishCss}`;

  const darkMatch = combined.match(
    /html:root\[data-theme="dark"\]\s+\.history-pill-btn\.active\s*\{[^}]*background:\s*(#[0-9A-Fa-f]{6})\s*!important;[^}]*color:\s*(#[0-9A-Fa-f]{6})\s*!important;/s,
  );
  assert.ok(darkMatch, "Expected explicit solid dark-mode .history-pill-btn.active colors");
  const darkRatio = contrastRatio(darkMatch[2]!, darkMatch[1]!);
  assert.ok(darkRatio >= 7, `Expected dark-mode active history filter contrast >= 7:1, got ${darkRatio.toFixed(2)}:1`);

  const lightMatch = combined.match(
    /html:root\[data-theme="light"\]\s+\.history-pill-btn\.active\s*\{[^}]*background:\s*(#[0-9A-Fa-f]{6})\s*!important;[^}]*color:\s*(#[0-9A-Fa-f]{6})\s*!important;/s,
  );
  assert.ok(lightMatch, "Expected explicit solid light-mode .history-pill-btn.active colors");
  const lightRatio = contrastRatio(lightMatch[2]!, lightMatch[1]!);
  assert.ok(lightRatio >= 7, `Expected light-mode active history filter contrast >= 7:1, got ${lightRatio.toFixed(2)}:1`);

  const amberRe = /#(F59E0B|D97706|FBBF24|FCD34D)/i;
  assert.equal(amberRe.test(darkMatch[0]!), false);
  assert.equal(amberRe.test(lightMatch[0]!), false);
});
