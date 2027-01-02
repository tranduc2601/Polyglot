import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale, User } from "../packages/contracts/index.js";
import { translator } from "../apps/web/src/i18n.js";

(globalThis as unknown as { React: typeof React }).React = React;

const ROOT = process.cwd();
const WEB_SRC = path.join(ROOT, "apps", "web", "src");
const LEARNING_DIR = path.join(ROOT, "apps", "learning");

const TEST_USER: User = {
  id: "u-vid33-1",
  email: "vid33@polyglot.local",
  name: "Minh",
  role: "learner",
  uiLocale: "vi",
  themeMode: "light",
  presentationMode: "cinematic",
  timezone: "Asia/Ho_Chi_Minh",
  ageAssurance: "verified",
  dateOfBirth: "2000-01-01",
};

function walkSourceFiles(dir: string, out: string[]): void {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === "dist") continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkSourceFiles(full, out);
    } else if (/\.(ts|tsx|js|mjs)$/i.test(ent.name)) {
      out.push(full);
    }
  }
}

test("VID33-01: dock-config adds srs (Ôn tập SRS / SRS Review / 间隔复习) to Practice More popover in both 2D and 3D docks with balanced grid parity", async () => {
  const dockConfig = (await import(
    new URL("../apps/web/src/shell/dock-config.ts", import.meta.url).href
  )) as {
    SHELL_POPOVER_SECONDARY_ITEMS: readonly (readonly [string, string, unknown])[];
    resolvePopoverRouteLabel?: (
      route: string,
      labelKey: string,
      locale: Locale,
      t: (key: never) => string,
    ) => string;
  };
  const { SpatialDock } = (await import(
    new URL("../apps/web/src/spatial-dock.tsx", import.meta.url).href
  )) as { SpatialDock: React.ComponentType<Record<string, unknown>> };

  const popoverRoutes = dockConfig.SHELL_POPOVER_SECONDARY_ITEMS.map((item) => item[0]);
  assert.ok(
    popoverRoutes.includes("srs"),
    "SHELL_POPOVER_SECONDARY_ITEMS must include srs",
  );
  assert.equal(
    typeof dockConfig.resolvePopoverRouteLabel,
    "function",
    "dock-config.ts must export resolvePopoverRouteLabel",
  );

  const expectedLabels: Record<Locale, string> = {
    vi: "Ôn tập SRS",
    en: "SRS Review",
    zh: "间隔复习",
  };
  for (const locale of ["vi", "en", "zh"] as const) {
    const t = translator(locale) as unknown as (key: never) => string;
    assert.equal(
      dockConfig.resolvePopoverRouteLabel!("srs", "review", locale, t),
      expectedLabels[locale],
    );
    const spatialHtml = renderToStaticMarkup(
      React.createElement(SpatialDock, {
        page: "home",
        go: () => {},
        user: TEST_USER,
        locale,
        presentationMode: "cinematic",
      }),
    );
    const menuEnd = spatialHtml.indexOf('data-testid="spatial-control-pill"');
    const menuMarkup = spatialHtml.slice(0, menuEnd);
    assert.ok(
      menuMarkup.includes('data-route="srs"'),
      `SpatialDock popover must render data-route="srs" for ${locale}`,
    );
    assert.ok(
      menuMarkup.includes(expectedLabels[locale]),
      `SpatialDock popover must render ${expectedLabels[locale]} for ${locale}`,
    );
  }

  const floatingDockSrc = fs.readFileSync(path.join(WEB_SRC, "floating-dock.tsx"), "utf8");
  const spatialDockSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-dock.tsx"), "utf8");
  assert.ok(
    floatingDockSrc.includes("resolvePopoverRouteLabel("),
    "FloatingGlassDock must use resolvePopoverRouteLabel for popover items",
  );
  assert.ok(
    spatialDockSrc.includes("resolvePopoverRouteLabel("),
    "SpatialDock must use resolvePopoverRouteLabel for popover items",
  );

  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");
  assert.match(polishCss, /\.basic-popover-grid\s*\{[^}]*grid-auto-rows:\s*1fr/s);
  assert.match(
    polishCss,
    /\.basic-popover-grid\s*>\s*\.basic-popover-item:last-child:nth-child\(odd\)\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s,
  );
  assert.match(cinematicCss, /\.moon-menu-items\s*\{[^}]*grid-auto-rows:\s*1fr/s);
  assert.match(
    cinematicCss,
    /\.moon-menu-items\s*>\s*\.moon-nav-item:last-child:nth-child\(odd\)\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s,
  );
});

test("VID33-02: #srs redesign removes stacked 9999px pill bloat and stretched full-width micro-buttons while enforcing Light/Dark 2D/3D contrast and 320px safety", () => {
  const srsTsx = fs.readFileSync(path.join(WEB_SRC, "daily-study-plan.tsx"), "utf8");
  const fsrsPanelTsx = fs.readFileSync(path.join(WEB_SRC, "fsrs-retention-panel.tsx"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");

  assert.ok(
    srsTsx.includes("srs-control-btn"),
    "daily-study-plan.tsx must replace mini-pill controls with structured srs-control-btn",
  );
  assert.equal(
    srsTsx.includes('className="mini-pill"'),
    false,
    "daily-study-plan.tsx must not use mini-pill class",
  );
  assert.equal(
    srsTsx.includes("className={`mini-pill"),
    false,
    "daily-study-plan.tsx must not use dynamic mini-pill class",
  );
  assert.ok(
    srsTsx.includes("srs-slot-list") && srsTsx.includes("srs-slot-btn"),
    "AdaptiveDailyLoopCard must wrap slot buttons in srs-slot-list / srs-slot-btn",
  );
  assert.ok(
    srsTsx.includes("srs-inline-action"),
    "daily-study-plan.tsx must mark inline action buttons with srs-inline-action to prevent full-width stretching",
  );
  assert.equal(
    srsTsx.includes('tone="amber"'),
    false,
    "daily-study-plan.tsx must not use amber icon tone",
  );
  assert.equal(
    srsTsx.includes("#FB923C"),
    false,
    "daily-study-plan.tsx must not use warm orange/amber dot color",
  );
  assert.equal(
    srsTsx.includes('gridTemplateColumns: "repeat(4, minmax(0, 1fr))"'),
    false,
    "srs-rating-grid must use responsive CSS columns instead of inline 4-column override",
  );
  assert.equal(
    fsrsPanelTsx.includes('borderRadius: "999px"'),
    false,
    "fsrs-retention-panel.tsx must use structured 10px radius instead of 999px pills",
  );

  const srsSectionIdx = polishCss.indexOf(".srs-route-shell .srs-control-btn");
  assert.ok(
    srsSectionIdx > 0,
    "impeccable-polish.css must define .srs-route-shell .srs-control-btn redesign rules",
  );
  const srsCssSlice = polishCss.slice(srsSectionIdx);

  assert.match(
    polishCss,
    /\.srs-date-pill\s*\{[^}]*border-radius:\s*10px/s,
    ".srs-date-pill must use structured 10px radius instead of 999px pill",
  );
  assert.match(
    srsCssSlice,
    /border-radius:\s*(?:10|12)px/,
    "#srs redesign must use structured 10-12px control radii",
  );
  assert.match(
    srsCssSlice,
    /width:\s*auto/,
    "#srs redesign must enforce natural-width inline buttons",
  );
  assert.match(
    srsCssSlice,
    /min-height:\s*(?:38|40|42)px/,
    "#srs redesign must enforce >= 38px button touch targets",
  );
  assert.match(
    srsCssSlice,
    /:root\[data-theme="dark"\]\s+\.srs-route-shell/,
    "#srs redesign must define explicit dark-theme contrast rules",
  );
  assert.match(
    srsCssSlice,
    /html:root\[data-presentation-mode="cinematic"\]/,
    "#srs redesign must define explicit Cinematic 3D contrast rules",
  );
  assert.match(
    srsCssSlice,
    /@media\s*\(max-width:\s*520px\)[\s\S]*?\.srs-rating-grid[\s\S]*?repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    "#srs redesign must stack rating buttons into 2 columns on narrow mobile screens",
  );
  assert.equal(
    /border-left:\s*4px/.test(srsCssSlice),
    false,
    "#srs redesign must not use border-left: 4px",
  );
  assert.equal(
    /#(?:f59e0b|d97706|fbbf24|b45309|fcd34d)/i.test(srsCssSlice),
    false,
    "#srs redesign must not introduce amber tokens",
  );

  const lines = srsCssSlice.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/(?:^|\s)backdrop-filter\s*:/.test(lines[i]!) && !/-webkit-backdrop-filter/.test(lines[i]!)) {
      const prev = lines[i - 1] ?? "";
      assert.ok(
        /-webkit-backdrop-filter\s*:/.test(prev),
        `Missing -webkit-backdrop-filter immediately before backdrop-filter at offset line ${i + 1}`,
      );
    }
  }
});

test("VID33-03: Vietnamese copy contains zero Đọc món ăn or polite lịch sử typos while preserving genuine #history Lịch sử labels", () => {
  const files: string[] = [];
  walkSourceFiles(LEARNING_DIR, files);
  walkSourceFiles(WEB_SRC, files);

  const docMonHits: string[] = [];
  const politeLichSuHits: string[] = [];
  const politeTypoRe =
    /(?:câu|mẫu|gọi món|cụm từ)\s+lịch\s+sử|lịch\s+sử\s+(?:hơn|nhất|mở đầu)|để\s+giữ\s+lịch\s+sử/i;

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8").normalize("NFC");
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      if (/đọc\s+món\s+ăn/i.test(line)) {
        docMonHits.push(`${path.relative(ROOT, file)}:${i + 1}`);
      }
      if (politeTypoRe.test(line)) {
        politeLichSuHits.push(`${path.relative(ROOT, file)}:${i + 1}`);
      }
    }
  }

  assert.deepEqual(docMonHits, [], `Found Đọc món ăn typo at: ${docMonHits.join(", ")}`);
  assert.deepEqual(
    politeLichSuHits,
    [],
    `Found polite lịch sử typo at: ${politeLichSuHits.join(", ")}`,
  );

  const coreI18n = fs.readFileSync(path.join(WEB_SRC, "core-i18n.ts"), "utf8");
  const i18n = fs.readFileSync(path.join(WEB_SRC, "i18n.ts"), "utf8");
  const seo = fs.readFileSync(path.join(WEB_SRC, "seo.ts"), "utf8");
  assert.ok(coreI18n.includes('history: "Lịch sử"'));
  assert.ok(i18n.includes('history: "Lịch sử"'));
  assert.ok(seo.includes('label: "Lịch sử"'));
});
