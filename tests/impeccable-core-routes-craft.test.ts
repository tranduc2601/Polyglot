import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";

(globalThis as unknown as { React: typeof React }).React = React;

const WEB_SRC = join(process.cwd(), "apps", "web", "src");
const FORBIDDEN_AMBER_RE = /#(F59E0B|D97706|FBBF24|FCD34D)/i;

test("IMPECCABLE-CORE-01: shared card, control, and form tokens and primitives exist in style.css without !important sprawl", () => {
  const styleCss = readFileSync(join(WEB_SRC, "style.css"), "utf8");
  assert.ok(styleCss.includes("--card-pad: clamp(16px, 2vw, 24px);"));
  assert.ok(styleCss.includes("--control-h: 40px;"));
  assert.ok(styleCss.includes("--field-max-w: 480px;"));

  const toolbarMatch = styleCss.match(/\.toolbar-row\s*\{([^}]+)\}/);
  assert.ok(toolbarMatch, "style.css must define .toolbar-row primitive");
  assert.equal(toolbarMatch[1]!.includes("!important"), false);

  const fieldMatch = styleCss.match(/\.form-field\s*\{([^}]+)\}/);
  assert.ok(fieldMatch, "style.css must define .form-field primitive");
  assert.ok(fieldMatch[1]!.includes("var(--field-max-w)"));
  assert.equal(fieldMatch[1]!.includes("!important"), false);
});

test("IMPECCABLE-CORE-02: cookie banner is unified fixed compact bar above dock with demoted non-hero Accept essential button", async () => {
  const { CookieConsentBanner } = (await import(
    new URL("../apps/web/src/cookie-consent.tsx", import.meta.url).href
  )) as {
    CookieConsentBanner: React.ComponentType<{
      locale: Locale;
      initialOpen?: boolean;
    }>;
  };

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(CookieConsentBanner, { locale, initialOpen: true }),
    );
    const acceptMatch = html.match(
      /<button[^>]*data-testid="cookie-accept-essential"[^>]*>/,
    );
    assert.ok(acceptMatch, `Expected cookie-accept-essential button (${locale})`);
    assert.equal(
      /\bclass="[^"]*\bprimary\b/.test(acceptMatch[0]!),
      false,
      `Accept essential button (${locale}) must be demoted from solid primary hero class`,
    );
  }

  const guestCss = readFileSync(join(WEB_SRC, "guest-cookie.css"), "utf8");
  const authCss = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  assert.equal(
    /\.app-shell\s+\.workspace\s*>\s*\.cookie-consent-banner\s*\{[^}]*position:\s*relative/s.test(
      guestCss,
    ),
    false,
    "guest-cookie.css must not switch workspace cookie banner to inline position: relative",
  );
  assert.ok(guestCss.includes("max-height: 110px;"));
  assert.ok(guestCss.includes("white-space: nowrap;"));
  assert.equal(
    /\.auth-layout\s+\.cookie-consent-banner\s*\{[^}]*position:\s*relative/s.test(
      authCss,
    ),
    false,
    "auth-experience.css must not switch mobile Auth cookie banner to inline position: relative",
  );
  assert.equal(
    /\.auth-layout\s+\.cookie-consent-copy\s+p\s*\{[^}]*text-overflow:\s*ellipsis/s.test(
      authCss,
    ),
    false,
    "auth-experience.css must not clip cookie copy mid-word with text-overflow: ellipsis",
  );
});

test("IMPECCABLE-CORE-03: uniform 108px safe bottom clearance and consistent bottom-right assistant FAB on mobile", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const authCss = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  assert.ok(
    polishCss.includes("calc(108px + env(safe-area-inset-bottom))"),
    "impeccable-polish.css must enforce calc(108px + env(safe-area-inset-bottom)) safe bottom clearance",
  );
  assert.ok(
    polishCss.includes(".spatial-subroute-shell"),
    "impeccable-polish.css must cover .spatial-subroute-shell bottom clearance",
  );
  assert.equal(
    /\.auth-layout:has\(\.cookie-consent-banner\)\s+\.assistant-bubble\s*\{[^}]*top:\s*6px/s.test(
      authCss,
    ),
    false,
    "auth-experience.css must never push mobile Auth .assistant-bubble to top-left",
  );
});

test("IMPECCABLE-CORE-04: compact LightPullCord hang and >= 4.5:1 dark-topbar streak counter contrast", () => {
  const cordSrc = readFileSync(
    join(WEB_SRC, "shell", "LightPullCord.tsx"),
    "utf8",
  );
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const styleCss = readFileSync(join(WEB_SRC, "style.css"), "utf8");
  const learningCss = readFileSync(join(WEB_SRC, "learning-tools.css"), "utf8");

  const segMatch = cordSrc.match(/const\s+SEG_LEN\s*=\s*([0-9.]+)/);
  assert.ok(segMatch, "Expected SEG_LEN in LightPullCord.tsx");
  assert.ok(
    Number(segMatch[1]) <= 2.5,
    `SEG_LEN (${segMatch[1]}) must be <= 2.5 so topbar cord stays compact`,
  );

  assert.ok(
    /\.unified-topbar\s+\.theme-picker-cord-wrap\s*>\s*button\.light-pull-cord-btn[\s\S]*?height:\s*(?:2[0-8])px/s.test(
      polishCss,
    ),
    "impeccable-polish.css must keep topbar .light-pull-cord-btn height <= 28px",
  );

  assert.ok(
    styleCss.includes("#FCA5A5") || polishCss.includes("#FCA5A5"),
    "Dark-topbar streak number must use high-contrast #FCA5A5 (>= 4.5:1)",
  );
  assert.equal(
    /\.living-flame-container\s+\.flame-streak-number\s*\{[^}]*color:\s*#F43F5E/i.test(
      styleCss,
    ),
    false,
    "style.css must replace low-contrast #F43F5E on .flame-streak-number",
  );
  assert.equal(
    /\.living-flame-container\s+\.flame-streak-number\s*\{[^}]*color:\s*#F43F5E/i.test(
      learningCss,
    ),
    false,
    "learning-tools.css must replace low-contrast #F43F5E on .flame-streak-number",
  );
});

test("IMPECCABLE-CORE-05: Auth Light TOC >= 5.2:1 contrast, line 1211 side-tab removed, and active tab differentiated from submit CTA", () => {
  const authCss = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");

  const tocNumeralMatch = authCss.match(/\.auth-toc-numeral\s*\{([^}]+)\}/);
  assert.ok(tocNumeralMatch, "Expected .auth-toc-numeral rule");
  assert.equal(
    tocNumeralMatch[1]!.includes("#64748B"),
    false,
    "Light .auth-toc-numeral must be darkened from #64748B (4.45:1) to >= 5.2:1",
  );
  assert.ok(
    tocNumeralMatch[1]!.includes("#475569") ||
      tocNumeralMatch[1]!.includes("#334155"),
  );

  const tocTagMatch = authCss.match(/\.auth-toc-tag\s*\{([^}]+)\}/);
  assert.ok(tocTagMatch, "Expected .auth-toc-tag rule");
  assert.equal(
    tocTagMatch[1]!.includes("#64748B"),
    false,
    "Light .auth-toc-tag must be darkened from #64748B (4.45:1) to >= 5.2:1",
  );

  const noteItemMatch = authCss.match(/\.auth-study-note-item\s*\{([^}]+)\}/);
  assert.ok(noteItemMatch, "Expected .auth-study-note-item rule");
  assert.equal(
    /border-left\s*:/i.test(noteItemMatch[1]!),
    false,
    ".auth-study-note-item must not use one-sided border-left side-tab accent",
  );

  const cinematicActiveTab = authCss.match(
    /\[data-auth-mode="cinematic"\]\s+\.tabs\.auth-tabs-glass\s+button\.selected,[\s\S]*?\{([^}]+)\}/,
  );
  assert.ok(cinematicActiveTab, "Expected cinematic active auth tab rule");
  assert.equal(
    /background:\s*#F8FAFC/i.test(cinematicActiveTab[1]!),
    false,
    "Cinematic active Sign in tab must differ from solid #F8FAFC primary submit CTA",
  );
});

test("IMPECCABLE-CORE-06: Cinematic 3D #home renders semantic <h1> and high-contrast lesson card clear of dock", async () => {
  const { SpatialWorld } = (await import(
    new URL("../apps/web/src/spatial-world.tsx", import.meta.url).href
  )) as { SpatialWorld: React.ComponentType<any> };

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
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
    const h1Count = (html.match(/<h1\b/gi) ?? []).length;
    assert.equal(h1Count, 1, `SpatialWorld (${locale}) must render strictly 1 semantic <h1>`);
    assert.ok(html.includes('data-testid="spatial-course-toggle-pill"'));
  }

  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  assert.ok(
    cinematicCss.includes(".spatial-home-entry-card") ||
      /\.spatial-course-toggle-pill[\s\S]*?rgba\(11,\s*18,\s*34,\s*0\.8[4-9]\)/.test(
        cinematicCss,
      ),
    "cinematic.css must give #home 3D lesson entry high-contrast dark scrim clear of dock",
  );
});

test("IMPECCABLE-CORE-07: #courses cards >= 18px padding, search <= 560px with single clean border, and legible Learning Path & Guide toggle", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");

  const searchWrapMatch = polishCss.match(/\.catalog-toolbar-search\s*\{([^}]+)\}/);
  assert.ok(searchWrapMatch, "Expected .catalog-toolbar-search rule");
  assert.ok(
    searchWrapMatch[1]!.includes("max-width: 560px"),
    ".catalog-toolbar-search must constrain max-width: 560px",
  );

  const searchInputMatch = polishCss.match(
    /\.catalog-toolbar-search\s+input\s*\{([^}]+)\}/,
  );
  assert.ok(searchInputMatch, "Expected .catalog-toolbar-search input rule");
  assert.equal(
    /border:\s*1px\s+solid/i.test(searchInputMatch[1]!),
    false,
    ".catalog-toolbar-search input must not duplicate a second inner border",
  );

  assert.ok(
    /\.catalog-page-shell\s+\.course-card\s*\{[^}]*padding:\s*(?:max\(18px|1[89]px|2[0-4]px)/s.test(
      polishCss,
    ),
    ".catalog-page-shell .course-card must enforce >= 18px padding",
  );

  const summaryMatch = polishCss.match(/\.focus-secondary-summary\s*\{([^}]+)\}/);
  assert.ok(summaryMatch, "Expected .focus-secondary-summary rule");
  assert.ok(
    summaryMatch[1]!.includes("background:") && summaryMatch[1]!.includes("border:"),
    ".focus-secondary-summary must render a legible tactile pill/surface",
  );
});

test("IMPECCABLE-CORE-08: #lesson high-scrim recovery card and #grammar high-scrim dark glass + 520px search + balanced grid + CSS hygiene", () => {
  const lessonTsx = readFileSync(join(WEB_SRC, "lesson.tsx"), "utf8");
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");

  assert.ok(lessonTsx.includes('data-testid="lesson-error-card"'));
  assert.ok(lessonTsx.includes('data-testid="lesson-error-retry-btn"'));
  assert.ok(lessonTsx.includes('data-testid="lesson-error-back-courses-btn"'));
  assert.match(
    lessonTsx,
    /lesson-error-card[\s\S]*?<h1\b/,
    "#lesson error state must include semantic <h1>",
  );

  assert.ok(polishCss.includes(".lesson-error-card"));
  const grammarSearchMatch = polishCss.match(/\.grammar-search-box\s*\{([^}]+)\}/);
  assert.ok(grammarSearchMatch, "Expected .grammar-search-box rule");
  assert.ok(
    grammarSearchMatch[1]!.includes("max-width: 520px"),
    ".grammar-search-box must constrain max-width: 520px",
  );

  const grammarGridMatch = polishCss.match(/\.grammar-hub-grid\s*\{([^}]+)\}/);
  assert.ok(grammarGridMatch, "Expected .grammar-hub-grid rule");
  assert.ok(
    grammarGridMatch[1]!.includes("grid-auto-rows: 1fr"),
    ".grammar-hub-grid must balance card row heights with grid-auto-rows: 1fr",
  );

  assert.ok(
    /html\[data-presentation-mode="cinematic"\][^\{]*\.grammar-hub-card[\s\S]*?rgba\(11,\s*18,\s*34,\s*0\.8[4-9]\)/.test(
      polishCss,
    ),
    "#grammar and GrammarSpotlight must enforce >= 0.84 dark glass scrim over 3D Earth",
  );

  for (const file of [
    "guest-cookie.css",
    "auth-experience.css",
    "impeccable-polish.css",
    "cinematic.css",
    "style.css",
    "learning-tools.css",
  ]) {
    const css = readFileSync(join(WEB_SRC, file), "utf8");
    assert.equal(FORBIDDEN_AMBER_RE.test(css), false, `Forbidden amber token in ${file}`);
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
