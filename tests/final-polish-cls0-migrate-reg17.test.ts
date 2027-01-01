import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const ROOT = process.cwd();
const WEB_SRC = join(ROOT, "apps", "web", "src");

function readRepoFile(...parts: string[]): string {
  return readFileSync(join(ROOT, ...parts), "utf8");
}

function extractCssMarginTopPx(block: string): number {
  const match = block.match(/margin-top:\s*(\d+)px/);
  assert.ok(match, `Expected margin-top in px inside: ${block}`);
  return Number(match[1]);
}

test("FINAL-POLISH-01: Desktop cookie banner uses layout containment, removes desktop auth-book :has layout shift, and clears open assistant-panel", () => {
  const guestCookieCss = readRepoFile("apps", "web", "src", "guest-cookie.css");
  const auth2dCss = readRepoFile("apps", "web", "src", "auth-2d-book.css");

  assert.match(
    guestCookieCss,
    /\.cookie-consent-banner\s*\{[^}]*position:\s*fixed;[^}]*contain:\s*layout style;/s,
    "guest-cookie.css must keep .cookie-consent-banner fixed with contain: layout style",
  );

  assert.match(
    guestCookieCss,
    /@media\s*\(min-width:\s*861px\)\s*\{[\s\S]*body:has\(\.assistant-panel\)\s+\.cookie-consent-banner[\s\S]*left:\s*16px\s*!important;[\s\S]*transform:\s*none\s*!important;[\s\S]*calc\(100vw\s*-\s*472px\)/s,
    "guest-cookie.css must shift .cookie-consent-banner clear of desktop .assistant-panel",
  );

  assert.match(
    auth2dCss,
    /@media\s*\(min-width:\s*861px\)\s*\{[\s\S]*?body\s+\.auth-layout\[data-auth-mode="basic"\],[\s\S]*?padding:\s*14px\s+20px\s+104px\s*!important;/s,
    "auth-2d-book.css must reserve steady-state desktop .auth-layout padding before lazy cookie banner mounts",
  );
  assert.match(
    auth2dCss,
    /@media\s*\(min-width:\s*861px\)\s*\{[\s\S]*?\.auth-layout\[data-auth-mode="basic"\]\s+\.auth-book-spread\[data-auth-spread="basic"\],[\s\S]*?height:\s*min\(560px,\s*calc\(100dvh\s*-\s*128px\)\)\s*!important;/s,
    "auth-2d-book.css must reserve steady-state desktop .auth-book-spread height before lazy cookie banner mounts",
  );
});

test("FINAL-POLISH-02: Mobile 320px hardcover book ribbons have >= 6px breathing room above guest CTA wrap", () => {
  const auth2dCss = readRepoFile("apps", "web", "src", "auth-2d-book.css");

  const defaultGuestMatch = auth2dCss.match(
    /html:not\(\[data-presentation-mode="cinematic"\]\)\s+\.auth-mobile-cover-guest-wrap\s*\{[^}]*\}/s,
  );
  assert.ok(defaultGuestMatch, "Missing default mobile .auth-mobile-cover-guest-wrap rule");
  const defaultMarginTop = extractCssMarginTopPx(defaultGuestMatch[0]);
  assert.ok(
    defaultMarginTop >= 36 && defaultMarginTop <= 42,
    `Expected default mobile .auth-mobile-cover-guest-wrap margin-top in 36..42px (clear of 32px ribbon), got ${defaultMarginTop}px`,
  );

  const cookieGuestMatch = auth2dCss.match(
    /\.auth-layout\[data-auth-mode="basic"\]:has\(\.cookie-consent-banner\)\s+\.auth-mobile-cover-guest-wrap\s*\{[^}]*\}/s,
  );
  assert.ok(cookieGuestMatch, "Missing cookie-active mobile .auth-mobile-cover-guest-wrap rule");
  const cookieMarginTop = extractCssMarginTopPx(cookieGuestMatch[0]);
  assert.ok(
    cookieMarginTop >= 36 && cookieMarginTop <= 42,
    `Expected cookie-active mobile .auth-mobile-cover-guest-wrap margin-top in 36..42px (clear of 32px ribbon), got ${cookieMarginTop}px`,
  );
});

test("FINAL-POLISH-03: Courses search placeholder fits 320px across vi/en/zh and topbar LightPullCord sits tightly anchored", () => {
  const catalogSrc = readRepoFile("apps", "web", "src", "study", "catalog-page.tsx");
  const placeholderBlock = catalogSrc.match(
    /const searchPlaceholder =[\s\S]*?locale === "vi"\s*\?\s*"([^"]+)"\s*:\s*locale === "zh"\s*\?\s*"([^"]+)"\s*:\s*"([^"]+)"/,
  );
  assert.ok(placeholderBlock, "Could not parse searchPlaceholder in catalog-page.tsx");
  const [, viPh, zhPh, enPh] = placeholderBlock;
  assert.ok(viPh && zhPh && enPh, "Missing localized placeholders in catalog-page.tsx");
  assert.ok(viPh.length <= 20, `vi placeholder too long for 320px (${viPh.length}): ${viPh}`);
  assert.ok(enPh.length <= 20, `en placeholder too long for 320px (${enPh.length}): ${enPh}`);
  assert.ok(zhPh.length <= 14, `zh placeholder too long for 320px (${zhPh.length}): ${zhPh}`);
  assert.equal(viPh.includes("Pinyin"), false, "vi placeholder must omit Pinyin to fit 320px");
  assert.equal(enPh.includes("Pinyin"), false, "en placeholder must omit Pinyin to fit 320px");
  assert.equal(zhPh.includes("Pinyin"), false, "zh placeholder must omit Pinyin to fit 320px");

  const cordTsx = readRepoFile("apps", "web", "src", "shell", "LightPullCord.tsx");
  const segMatch = cordTsx.match(/const SEG_LEN = ([0-9.]+);/);
  assert.ok(segMatch, "Missing SEG_LEN constant in LightPullCord.tsx");
  assert.ok(Number(segMatch[1]) <= 1.6, `SEG_LEN ${segMatch[1]} is too long for topbar clearance`);
  assert.match(cordTsx, /viewBox="-18 0 36 40"/, "LightPullCord SVG must use compact 36x40 viewBox");

  for (const rel of ["tokens-core.css", "style.css"]) {
    const css = readFileSync(join(WEB_SRC, rel), "utf8");
    assert.match(
      css,
      /\.theme-picker-cord-wrap\s*>\s*button\.light-pull-cord-btn,\s*html:root body \.unified-topbar button\.light-pull-cord-btn\s*\{[^}]*top:\s*calc\(100%\s*-\s*5px\)\s*!important;[^}]*height:\s*32px\s*!important;/s,
      `${rel} must anchor .light-pull-cord-btn tightly at top: calc(100% - 5px) and height: 32px`,
    );
    assert.match(
      css,
      /\.light-pull-cord-svg\s*\{[^}]*width:\s*36px\s*!important;[^}]*height:\s*40px\s*!important;/s,
      `${rel} must size .light-pull-cord-svg to 36x40`,
    );
  }
});

test("FINAL-POLISH-04: scripts/migrate.mjs falls back cleanly to DATABASE_DIRECT_URL || DATABASE_URL when service-specific URL is unset", async () => {
  const migrateMod = (await import("../scripts/migrate.mjs")) as {
    resolveServiceDatabaseUrl?: (service: string) => { url?: string; envVar: string; sourceEnv?: string };
    runMigrationsCli: (args?: string[]) => Promise<{
      ok: boolean;
      dryRun: boolean;
      services: Array<{ service: string; envVar: string; configured: boolean }>;
    }>;
  };
  const resolveServiceDatabaseUrl = migrateMod.resolveServiceDatabaseUrl;
  assert.ok(
    typeof resolveServiceDatabaseUrl === "function",
    "scripts/migrate.mjs must export resolveServiceDatabaseUrl",
  );

  const envKeys = [
    "IDENTITY_DATABASE_URL",
    "LEARNING_DATABASE_URL",
    "COMMUNITY_DATABASE_URL",
    "TUTOR_DATABASE_URL",
    "DATABASE_DIRECT_URL",
    "DATABASE_URL",
  ] as const;
  const saved = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));

  const pgScheme = ["postgres:", ""].join("/");
  const explicitUrl = `${pgScheme}/127.0.0.1:5432/learning_override`;
  const directUrl = `${pgScheme}/127.0.0.1:5432/direct_db`;
  const sharedUrl = `${pgScheme}/127.0.0.1:5432/shared_db`;

  try {
    for (const k of envKeys) delete process.env[k];

    const emptyRes = resolveServiceDatabaseUrl("learning");
    assert.equal(emptyRes.url, undefined);
    assert.equal(emptyRes.envVar, "LEARNING_DATABASE_URL");

    process.env.DATABASE_URL = sharedUrl;
    const sharedRes = resolveServiceDatabaseUrl("learning");
    assert.equal(sharedRes.url, sharedUrl);
    assert.equal(sharedRes.sourceEnv, "DATABASE_URL");

    process.env.DATABASE_DIRECT_URL = directUrl;
    const directRes = resolveServiceDatabaseUrl("learning");
    assert.equal(directRes.url, directUrl);
    assert.equal(directRes.sourceEnv, "DATABASE_DIRECT_URL");

    process.env.LEARNING_DATABASE_URL = explicitUrl;
    const overrideRes = resolveServiceDatabaseUrl("learning");
    assert.equal(overrideRes.url, explicitUrl);
    assert.equal(overrideRes.sourceEnv, "LEARNING_DATABASE_URL");

    const siblingRes = resolveServiceDatabaseUrl("identity");
    assert.equal(siblingRes.url, directUrl);
    assert.equal(siblingRes.sourceEnv, "DATABASE_DIRECT_URL");

    for (const k of envKeys) delete process.env[k];
    const dryRes = await migrateMod.runMigrationsCli(["--dry-run", "--service=learning"]);
    assert.equal(dryRes.ok, true);
    assert.equal(dryRes.services[0]?.configured, false);
  } finally {
    for (const k of envKeys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
});

test("FINAL-POLISH-05: verify-ui-regression-catalog REG-17 aligns with continuous Earth autoRotate while keeping drag and focus checks strict", () => {
  const src = readRepoFile("scripts", "verify-ui-regression-catalog.mjs");
  const reg17Match = src.match(/report\.checks\["REG-17"\]\s*=\s*\{[\s\S]*?\};/);
  assert.ok(reg17Match, "Missing REG-17 check block in verify-ui-regression-catalog.mjs");
  const block = reg17Match[0];

  assert.ok(block.includes("earthAfterLogin.beaconCount === 3"));
  assert.ok(block.includes("earthAfterLogin.flagMeshCount === 0"));
  assert.ok(block.includes('earthAfterLogin.autoRotate === "true"'));
  assert.ok(block.includes('earthAfterZh.focusCountry === "zh"'));
  assert.ok(block.includes('earthAfterZh.autoRotate === "true"'));
  assert.ok(block.includes("dragRotDelta > 0.05"));
  assert.ok(block.includes('earthAfterDrag.autoRotate === "true"'));
  assert.equal(block.includes('autoRotate === "false"'), false);
});
