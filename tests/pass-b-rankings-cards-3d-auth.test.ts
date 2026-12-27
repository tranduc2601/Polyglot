import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

const BANNED_WARM_BADGE_RE = new RegExp(
  [
    "\\bamb",
    "er\\b|#f59e",
    "0b|#d977",
    "06|#fbbf",
    "24|#fcd3",
    "4d|#ea58",
    "0c|#f973",
    "16|#fb92",
    "3c|#b453",
    "09|#9240",
    "0e",
  ].join(""),
  "i",
);

const sceneMod = (await import(
  new URL("../apps/web/src/cinematic-scene.tsx", import.meta.url).href
)) as {
  getCinematicCameraFraming: (variant: "home" | "catalog" | "course" | "general" | "auth") => {
    baseX: number;
    baseY: number;
    baseZ: number;
    lookAtX: number;
    lookAtY: number;
    parallaxX: number;
    parallaxY: number;
  };
};

const earthMod = (await import(
  new URL("../apps/web/src/cinematic-earth.ts", import.meta.url).href
)) as {
  getCinematicEarthFraming: (
    aspect: number,
    variant?: "home" | "catalog" | "course" | "general" | "auth",
  ) => { x: number; y: number; z: number; scale: number };
};

test("PASS-B-01: Rankings removes duplicate podium-card repetition, uses tabular-nums score cells, renders muted metallic medals, and eliminates banned warm badge hues", () => {
  const communitySrc = readFileSync(join(WEB_SRC, "community.tsx"), "utf8");
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const mediaCss = readFileSync(join(WEB_SRC, "media-controls.css"), "utf8");

  assert.equal(communitySrc.includes('className="podium-grid"'), false);
  assert.equal(communitySrc.includes("podium-card"), false);
  assert.ok(communitySrc.includes('className="ranking-table"'));
  assert.ok(communitySrc.includes("ranking-elo-value"));
  assert.ok(communitySrc.includes("medal-svg-icon"));

  const bronzeStart = polishCss.indexOf(".medal-badge.bronze-medal");
  assert.ok(bronzeStart !== -1, "bronze-medal metallic rule must exist in impeccable-polish.css");
  const bronzeBlock = polishCss.slice(bronzeStart, polishCss.indexOf("}", bronzeStart) + 1);
  assert.equal(BANNED_WARM_BADGE_RE.test(bronzeBlock), false);

  const goldStart = polishCss.indexOf(".medal-badge.gold-medal");
  assert.ok(goldStart !== -1, "gold-medal metallic rule must exist in impeccable-polish.css");
  const goldBlock = polishCss.slice(goldStart, polishCss.indexOf("}", goldStart) + 1);
  assert.equal(BANNED_WARM_BADGE_RE.test(goldBlock), false);

  const mediaBronzeStart = mediaCss.indexOf(".medal-badge.bronze-medal");
  assert.ok(mediaBronzeStart !== -1);
  const mediaBronzeBlock = mediaCss.slice(mediaBronzeStart, mediaCss.indexOf("}", mediaBronzeStart) + 1);
  assert.equal(BANNED_WARM_BADGE_RE.test(mediaBronzeBlock), false);

  assert.ok(polishCss.includes(".ranking-elo-value"));
  assert.ok(polishCss.includes("tabular-nums"));
});

test("PASS-B-02: Card-in-card nesting is flattened on Rankings, Settings, and Pet sub-panels", () => {
  const polishCss = readFileSync(join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const petCss = readFileSync(join(WEB_SRC, "pet-route.css"), "utf8");
  const settingsSrc = readFileSync(join(WEB_SRC, "study", "settings-page.tsx"), "utf8");

  assert.ok(polishCss.includes(".ranking-preference-card"));
  assert.ok(polishCss.includes("border-bottom: 1px solid var(--border)"));
  assert.ok(settingsSrc.includes("settings-cursor-trail-row"));
  assert.ok(polishCss.includes(".settings-cursor-trail-row"));
  assert.ok(petCss.includes(".pet-mission-card"));
  assert.ok(petCss.includes("box-shadow: none !important"));
});

test("PASS-B-03: 3D Auth uses split frosted-glass composition with unobstructed right Earth, moderate auth camera zoom, and ruled notebook inputs in 3D portal", () => {
  const homeCam = sceneMod.getCinematicCameraFraming("home");
  const authCam = sceneMod.getCinematicCameraFraming("auth");
  const homeEarth = earthMod.getCinematicEarthFraming(1.6, "home");
  const authEarth = earthMod.getCinematicEarthFraming(1.6, "auth");

  assert.ok(authCam.baseZ < homeCam.baseZ);
  assert.ok(authCam.baseZ >= 20.5, `authCam.baseZ (${authCam.baseZ}) must stay moderately pulled back`);
  assert.ok(authCam.lookAtX > 0 && authCam.lookAtX <= 1.5);

  assert.ok(authEarth.x > homeEarth.x);
  assert.ok(authEarth.z > homeEarth.z);
  assert.ok(authEarth.z <= -2.5, `authEarth.z (${authEarth.z}) must not slam globe too close to camera`);
  assert.ok(authEarth.scale > homeEarth.scale);
  assert.ok(authEarth.scale <= 1.35, `authEarth.scale (${authEarth.scale}) must stay moderate and uncropped`);

  const authCss = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");

  assert.ok(authCss.includes('data-auth-mode="cinematic"'));
  assert.ok(authCss.includes("border-radius: 22px !important"));
  assert.ok(authCss.includes("border-bottom: 1.5px solid var(--auth-book-rule-color)"));
  assert.equal(mainSrc.includes("auth-cinematic-motto"), false);
  assert.ok(mainSrc.includes("showGlassChip={false}"));

  for (const [label, css] of [["auth-experience.css", authCss], ["cinematic.css", cinematicCss]] as const) {
    const lines = css.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*backdrop-filter\s*:/.test(lines[i]!)) {
        assert.ok(
          /^\s*-webkit-backdrop-filter\s*:/.test(lines[i - 1] ?? ""),
          `${label}:${i + 1} backdrop-filter must immediately follow -webkit-backdrop-filter`,
        );
      }
    }
  }
});
