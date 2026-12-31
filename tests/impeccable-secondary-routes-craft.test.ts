import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const WEB_SRC = path.join(process.cwd(), "apps", "web", "src");
const FORBIDDEN_AMBER_HEX_RE = /#(F59E0B|D97706|FBBF24|FCD34D)/i;

function readWeb(relPath: string): string {
  return fs.readFileSync(path.join(WEB_SRC, relPath), "utf8");
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test("IMPECCABLE-SEC-01: global 3D inner-route glass scrim uses 0.84-0.88 dark and 0.90 light opacity across secondary routes", () => {
  const cinematicCss = readWeb("cinematic.css");
  const polishCss = readWeb("impeccable-polish.css");
  const learningCss = readWeb("learning-tools.css");

  assert.match(
    cinematicCss,
    /\.pet-adopt-panel[\s\S]*?\.workshop-panel-card[\s\S]*?\.mock-exam-empty-card[\s\S]*?\.rankings-empty-card[\s\S]*?rgba\(11,\s*18,\s*34,\s*0\.8[4-8]\)/,
  );
  assert.match(
    cinematicCss,
    /rgba\(11,\s*18,\s*34,\s*0\.84\)/,
  );
  assert.match(
    cinematicCss,
    /rgba\(255,\s*255,\s*255,\s*0\.90\)/,
  );
  assert.match(
    polishCss,
    /:root\[data-presentation-mode="cinematic"\]\s+\.focus-toolbar-bar\s*\{[^}]*rgba\(11,\s*18,\s*34,\s*0\.8[4-8]\)/,
  );
  assert.match(
    learningCss,
    /rgba\(11,\s*18,\s*34,\s*0\.8[4-8]\)/,
  );
});

test("IMPECCABLE-SEC-02: #library removes vault-route.css side-tab, caps search at 480px, enforces 40px filter heights, >=38px tap targets, >=18px padding, and dock clearance", () => {
  const vaultCss = readWeb("vault-route.css");
  const polishCss = readWeb("impeccable-polish.css");

  assert.equal(
    /\.vault-drawer-panel\s+\.safe-blockquote\s*\{[^}]*border-left:\s*2px\s+solid/i.test(
      vaultCss,
    ),
    false,
  );
  assert.match(
    vaultCss,
    /\.vault-drawer-panel\s+\.safe-blockquote\s*\{[^}]*border:\s*1px\s+solid/,
  );
  assert.match(
    vaultCss,
    /\.smart-vault-container\s+\.vault-focus-toolbar\s+\.instant-search-box\s*\{[^}]*max-width:\s*480px/,
  );
  assert.match(
    polishCss,
    /\.smart-vault-container\s+\.vault-card-actions\s+:is\(\.study-topic-btn,\s*\.save-resource-btn\)[\s\S]*?min-height:\s*(?:38|40)px/,
  );
  assert.match(
    polishCss,
    /\.smart-vault-container\s*\{[^}]*padding-bottom:\s*calc\(120px\s*\+\s*env\(safe-area-inset-bottom\)\)/,
  );
  assert.match(
    polishCss,
    /\.smart-vault-container\s+\.smart-vault-grid\s+\.vault-resource-card\s*\{[^}]*padding:\s*18px/,
  );
});

test("IMPECCABLE-SEC-03: #workshop collapses mobile controls into 2-col grid, enforces opaque high-contrast canvases, flattens briefing border, and pads mobile cards >=16px", () => {
  const workshopCss = readWeb("workshop-route.css");

  assert.match(
    workshopCss,
    /@media\s*\(max-width:\s*639px\)\s*\{[\s\S]*?\.workshop-top-strip\s+\.workshop-toolbar\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
  );
  assert.match(
    workshopCss,
    /\.workshop-grid\s+\.hanzi-canvas[\s\S]*?background:\s*#0f172a/i,
  );
  assert.match(
    workshopCss,
    /:root\[data-theme="light"\][\s\S]*?\.workshop-grid\s+\.hanzi-canvas[\s\S]*?background:\s*#f8fafc/i,
  );
  assert.match(
    workshopCss,
    /\.workshop-briefing-bar\s*\{[^}]*box-shadow:\s*none/,
  );
  assert.match(
    workshopCss,
    /@media\s*\(max-width:\s*820px\)\s*\{[\s\S]*?\.workshop-grid\s+\.card\s*\{[^}]*padding:\s*16px/,
  );
});

test("IMPECCABLE-SEC-04: #pet caps companion name at 340px, adds radial luminance behind dark dragon sprite, equalizes 4-up grid, and preserves >=112px dock clearance", () => {
  const petTsx = readWeb("pet.tsx");
  const petCss = readWeb("pet-route.css");

  assert.match(petTsx, /data-species=\{sp\}/);
  assert.match(
    petCss,
    /\.pet-adopt-form-row\s+\.pet-name-field\s*\{[^}]*max-width:\s*340px/,
  );
  assert.match(
    petCss,
    /\.pet-species-grid\s*\{[^}]*grid-auto-rows:\s*1fr/,
  );
  assert.match(
    petCss,
    /\[data-species="dark_emperor_dragon"\][\s\S]*?radial-gradient/,
  );
  assert.match(
    petCss,
    /\.pet-page\s*\{[^}]*padding-bottom:\s*calc\(180px\s*\+\s*env\(safe-area-inset-bottom\)\)/,
  );
});

test("IMPECCABLE-SEC-05: #settings fixes feedback counter Light contrast >=5.0:1, caps inputs at 460px, sets 210px/16px theme presets, and enforces >=16px mobile card padding", () => {
  const learningCss = readWeb("learning-tools.css");
  const styleCss = readWeb("style.css");
  const polishCss = readWeb("impeccable-polish.css");

  const lightCounterMatch = learningCss.match(
    /:root\[data-theme="light"\]\s+\.feedback-char-counter\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/,
  );
  assert.ok(lightCounterMatch, "Expected explicit Light color on .feedback-char-counter");
  assert.ok(
    contrastRatio(lightCounterMatch[1]!, "#FFFFFF") >= 5.0,
    `Light feedback counter contrast must be >= 5.0:1, got ${contrastRatio(lightCounterMatch[1]!, "#FFFFFF").toFixed(2)}`,
  );

  assert.match(
    styleCss,
    /\.theme-preset-grid\s*\{[^}]*repeat\(auto-fit,\s*minmax\((?:min\(210px,\s*100%\)|210px),\s*1fr\)\)/,
  );
  assert.match(
    styleCss,
    /\.theme-preset-card\s*\{[^}]*padding:\s*16px/,
  );
  assert.match(
    polishCss,
    /\.settings-page-shell\s+:is\(input:not\(\[type="checkbox"\]\):not\(\[type="radio"\]\),\s*select,\s*textarea\)\s*\{[^}]*max-width:\s*460px/,
  );
  assert.match(
    polishCss,
    /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.settings-page-shell\s+\.card\s*\{[^}]*padding:\s*16px/,
  );
});

test("IMPECCABLE-SEC-06: #rankings normalizes filter heights >=38px, puts Join public rankings on its own row, and frames empty state card", () => {
  const communityTsx = readWeb("community.tsx");
  const polishCss = readWeb("impeccable-polish.css");

  assert.ok(communityTsx.includes("ranking-optin-row"));
  assert.ok(communityTsx.includes("rankings-empty-card"));
  assert.match(
    polishCss,
    /\.ranking-focus-toolbar\s+\.ranking-pill-btn\s*\{[^}]*min-height:\s*(?:38|40)px/,
  );
  assert.match(
    polishCss,
    /\.ranking-inline-field\s+select\s*\{[^}]*min-height:\s*(?:38|40)px/,
  );
  assert.match(
    polishCss,
    /\.ranking-optin-row\s*\{[^}]*flex-basis:\s*100%/,
  );
  assert.match(
    polishCss,
    /\.rankings-empty-card\s*\{[^}]*padding:\s*24px\s+20px/,
  );
});

test("IMPECCABLE-SEC-07: #practice flattens nested card borders, unifies 40px control heights, stretches columns, and pads mobile cards >=16px", () => {
  const roomCss = readWeb("room-captions.css");
  const polishCss = readWeb("impeccable-polish.css");

  assert.match(
    roomCss,
    /\.room-card\s+\.practice-caption-settings\s*\{[^}]*border:\s*0/,
  );
  assert.match(
    polishCss,
    /\.practice-queue-card\s+:is\(select,\s*button\)\s*\{[^}]*min-height:\s*40px/,
  );
  assert.match(
    polishCss,
    /\.practice-layout\s*\{[^}]*align-items:\s*stretch/,
  );
  assert.match(
    polishCss,
    /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?:is\(\.practice-queue-card,\s*\.room-card\)\s*\{[^}]*padding:\s*16px/,
  );
});

test("IMPECCABLE-SEC-08: #mock-exams caps search at 440px, uses 40px controls, AppLoader skeleton, framed empty/error card, and obeys CSS hygiene", () => {
  const mockTsx = readWeb("mock-exams.tsx");
  const polishCss = readWeb("impeccable-polish.css");

  assert.ok(mockTsx.includes("AppLoader"));
  assert.ok(mockTsx.includes("mock-exam-empty-card"));
  assert.match(
    polishCss,
    /\.mock-toolbar-search\s*\{[^}]*max-width:\s*440px/,
  );
  assert.match(
    polishCss,
    /\.mock-toolbar-search\s+input,\s*\.mock-toolbar-lang\s+select\s*\{[^}]*height:\s*40px/,
  );
  assert.match(
    polishCss,
    /\.mock-exam-empty-card\s*\{[^}]*padding:\s*24px\s+20px/,
  );

  const cssFiles = [
    "cinematic.css",
    "impeccable-polish.css",
    "learning-tools.css",
    "vault-route.css",
    "workshop-route.css",
    "pet-route.css",
    "room-captions.css",
    "exam-focus.css",
    "style.css",
  ];
  for (const file of cssFiles) {
    const content = readWeb(file);
    assert.equal(
      FORBIDDEN_AMBER_HEX_RE.test(content),
      false,
      `Forbidden amber hex token found in ${file}`,
    );
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*backdrop-filter\s*:/.test(lines[i]!)) {
        assert.ok(
          /^\s*-webkit-backdrop-filter\s*:/.test(lines[i - 1] ?? ""),
          `${file}:${i + 1} backdrop-filter must immediately follow -webkit-backdrop-filter`,
        );
      }
    }
  }
});
