import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LivingFlameEffect } from "../apps/web/src/living-flame-effect.js";
import { StudyAssistant } from "../apps/web/src/lesson-assistant.js";

Object.assign(globalThis, { React });

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

function readWebFile(rel: string): string {
  return readFileSync(join(WEB_SRC, rel), "utf8");
}

test("Q4-01: GlobalAssistant panel keeps flex overflow hidden and shrinkable messages viewport on 320x640", () => {
  const polish = readWebFile("impeccable-polish.css");
  assert.equal(
    /\.assistant-panel\s+\.assistant-messages\.chat-messages-viewport\s*\{[^}]*min-height:\s*240px\s*!important/s.test(
      polish,
    ),
    false,
    "messages viewport must not force min-height: 240px !important",
  );
  assert.match(
    polish,
    /\.assistant-panel\s+\.assistant-messages\.chat-messages-viewport\s*\{[^}]*min-height:\s*(?:0|72px|80px|96px)\s*!important/s,
  );
  assert.match(
    polish,
    /@media\s*\(max-width:\s*820px\)\s*\{[\s\S]*?\.assistant-panel\s*\{[^}]*max-height:\s*calc\(100dvh\s*-\s*(?:88|92|96|104|120)px/s,
  );
});

test("Q4-02: GlobalAssistant header avatar uses currentColor on themed var(--accent) background", () => {
  const markup = renderToStaticMarkup(
    React.createElement(StudyAssistant, {
      scope: { kind: "product" },
      explanation: "vi",
      locale: "vi",
      initialOpen: true,
      lessonMode: false,
    }),
  );
  assert.equal(
    markup.includes('color="#FFFFFF"') || markup.includes('stroke="#FFFFFF"'),
    false,
    "chat header avatar SVG must not hardcode #FFFFFF stroke",
  );
  const repairs = readWebFile("layout-repairs.css");
  assert.match(
    repairs,
    /\.chat-header-avatar\s*\{[^}]*display:\s*inline-flex;[^}]*background:\s*var\(--accent\);[^}]*color:\s*var\(--on-ink/s,
  );
});

test("Q4-03: 3D moon-menu-items allows wrapping labels and removes inline ellipsis truncation", () => {
  const dockTsx = readWebFile("spatial-dock.tsx");
  assert.equal(
    dockTsx.includes('textOverflow: "ellipsis"'),
    false,
    "spatial-dock.tsx must not force inline ellipsis on active moon-item-label",
  );
  const cinematic = readWebFile("cinematic.css");
  assert.equal(
    cinematic.includes("html .celestial-moon-menu .moon-item-label,\nhtml .celestial-moon-menu .moon-menu-title"),
    false,
    "cinematic.css must not force white-space: nowrap on .moon-item-label",
  );
  assert.match(
    cinematic,
    /\.moon-menu-items\s+\.moon-item-label\s*\{[^}]*white-space:\s*normal/s,
  );
});

test("Q4-04: Auth 2D aria-invalid underline is scoped strictly to Basic mode and 3D uses rounded full border", () => {
  const unscopedInvalidRe =
    /html:root:root:root\s+body\s+\.auth-layout\s+\.auth-form\.auth-card-liquid\s+\.auth-liquid-form\s+input\[aria-invalid="true"\]/;
  const scopedInvalidRe =
    /html:root:root:root:not\(\[data-presentation-mode="cinematic"\]\)\s+body\s+\.auth-layout\[data-auth-mode="basic"\]\s+\.auth-form\.auth-card-liquid\s+\.auth-liquid-form\s+input\[aria-invalid="true"\]:not\(\[type="checkbox"\]\)/;

  for (const rel of ["auth-core.css", "auth-experience.css"]) {
    const css = readWebFile(rel);
    assert.equal(
      unscopedInvalidRe.test(css),
      false,
      `${rel} must not keep unscoped 2D aria-invalid underline rule`,
    );
    assert.match(css, scopedInvalidRe, `${rel} must scope 2D aria-invalid underline to Basic mode`);
  }

  const auth2d = readWebFile("auth-2d-book.css");
  assert.equal(
    /html:root:root:root\s+body\s+\.auth-layout\s+\.auth-form\.auth-card-liquid\s+\.auth-liquid-form\s+input:not\(\[type="checkbox"\]\)/.test(
      auth2d,
    ),
    false,
    "auth-2d-book.css must scope 2D underline inputs strictly to Basic mode so 2D->3D toggle never leaks underlines",
  );
  const auth3d = readWebFile("auth-3d-cinematic.css");
  assert.match(
    auth3d,
    /\[data-auth-mode="cinematic"\][^\{]*input\[aria-invalid="true"\]:not\(\[type="checkbox"\]\)\s*\{[^}]*border:\s*1\.5px solid var\(--auth-book-rule-invalid\)\s*!important;[^}]*border-radius:\s*12px\s*!important;/s,
  );
});

test("Q4-05: LivingFlameEffect removes legacy yellow spark in favor of non-amber ivory", () => {
  const yellowSparkRe = new RegExp(["#", "FEF08A"].join(""), "i");
  const flameSrc = readWebFile("living-flame-effect.tsx");
  assert.equal(yellowSparkRe.test(flameSrc), false, "living-flame-effect.tsx must not contain legacy yellow spark hex");
  const markup = renderToStaticMarkup(
    React.createElement(LivingFlameEffect, { streakDays: 5, size: "sm" }),
  );
  assert.equal(yellowSparkRe.test(markup), false);
});

test("Q4-06: Skip link keeps fixed size and transparent border at rest to eliminate focus layout shift", () => {
  for (const rel of ["tokens-core.css", "style.css"]) {
    const css = readWebFile(rel);
    assert.match(
      css,
      /\.skip-link\s*\{[^}]*padding:\s*8px 14px\s*!important;[^}]*border:\s*1px solid transparent\s*!important;[^}]*transform:\s*translateY\(-160px\)\s*!important;/s,
      `${rel} must keep fixed padding/border and transform off-screen on .skip-link at rest`,
    );
    assert.match(
      css,
      /\.skip-link:focus:not\(:focus-visible\)\s*\{[^}]*border:\s*1px solid transparent\s*!important;/s,
      `${rel} must preserve 1px transparent border on non-focus-visible skip-link`,
    );
  }
});

test("Q4-07: Cookie banner title stays >= 12px and mobile authenticated assistant FAB lifts above cookie banner", () => {
  for (const rel of ["auth-core.css", "auth-experience.css", "guest-cookie.css"]) {
    const css = readWebFile(rel);
    assert.equal(
      /\.cookie-consent-title\s*\{[^}]*font-size:\s*11\.5px/s.test(css),
      false,
      `${rel} must not use 11.5px font-size on .cookie-consent-title`,
    );
  }
  const polish = readWebFile("impeccable-polish.css");
  assert.match(
    polish,
    /body:has\(\.cookie-consent-banner\)[^\{]*\.assistant-bubble\s*\{[^}]*bottom:\s*calc\(196px/s,
  );
  const grammarTsx = readWebFile("grammar-hub.tsx");
  assert.match(grammarTsx, /name="grammarSearch"/);
});

test("Q4-08: UserDocsStudio and Library subtabs use theme tokens instead of hardcoded #2563eb", () => {
  const udsCss = readWebFile("user-docs-studio.css");
  const vaultCss = readWebFile("vault-route.css");
  const polishCss = readWebFile("impeccable-polish.css");
  assert.equal(/#2563eb/i.test(udsCss), false, "user-docs-studio.css must not hardcode #2563eb");
  assert.equal(/#2563eb/i.test(vaultCss), false, "vault-route.css must not hardcode #2563eb");
  assert.equal(/#2563eb/i.test(polishCss), false, "impeccable-polish.css must not hardcode #2563eb");
  assert.match(
    udsCss,
    /\.uds-btn\.primary,\s*\.uds-tab-btn\.is-active,\s*\.uds-mode-btn\.is-active\s*\{[^}]*background:\s*var\(--accent\);[^}]*color:\s*var\(--on-ink/s,
  );
});

test("Q4-09: Mobile wrapped course-language-picker uses 16px radius and LightPullCord is positioned out-of-flow on Guest Auth", () => {
  const polish = readWebFile("impeccable-polish.css");
  assert.match(
    polish,
    /\.course-language-picker\s*\{[^}]*border-radius:\s*16px\s*!important;/s,
  );
  for (const rel of ["tokens-core.css", "style.css"]) {
    const css = readWebFile(rel);
    assert.match(
      css,
      /\.theme-picker-cord-wrap\s*\{[^}]*position:\s*relative;[^}]*display:\s*inline-flex;/s,
      `${rel} must define .theme-picker-cord-wrap positioning for Guest Auth 3D`,
    );
    assert.match(
      css,
      /\.theme-picker-cord-wrap\s*>\s*button\.light-pull-cord-btn,\s*html:root body \.unified-topbar button\.light-pull-cord-btn\s*\{[^}]*position:\s*absolute\s*!important;/s,
      `${rel} must position .light-pull-cord-btn absolutely out of flex flow`,
    );
  }
});

test("Q4-10: Mock exam 3D heading gets frosted contrast backing and Pet 3D heading spans full width", () => {
  const polish = readWebFile("impeccable-polish.css");
  assert.match(
    polish,
    /html:root\[data-presentation-mode="cinematic"\] main#main-content \.mock-exam-catalog > \.page-heading/,
  );
  const petCss = readWebFile("pet-route.css");
  assert.match(
    petCss,
    /html:root\[data-presentation-mode="cinematic"\] main#main-content section\.pet-page > \.page-heading\s*\{[^}]*width:\s*100%\s*!important;[^}]*max-width:\s*100%\s*!important;/s,
  );
});
