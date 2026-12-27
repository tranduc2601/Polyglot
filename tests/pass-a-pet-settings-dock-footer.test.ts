import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  PET_SPECIES,
  PET_STAGES,
  type PetSnapshot,
} from "../packages/contracts/pet.js";
import type { PresentationMode, User } from "../packages/contracts/index.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import { PetCompanionPage } from "../apps/web/src/pet.js";
import * as petAssets from "../apps/web/src/pet-assets.js";
import {
  getPetAssetPaths,
  getPetModelPath,
  type PetVisualMode,
} from "../apps/web/src/pet-assets.js";

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "apps", "web", "public");
const WEB_SRC = path.join(ROOT, "apps", "web", "src");

(globalThis as unknown as { React: typeof React }).React = React;

function sha256File(filePath: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function readPngTopLeftAlpha(filePath: string): number {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  const colorType = buf[25];
  if (colorType !== 6) return 255;
  const bitDepth = buf[24];
  assert.equal(bitDepth, 8);
  const idatChunks: Buffer[] = [];
  let offset = 8;
  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    if (type === "IDAT") {
      idatChunks.push(buf.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
    if (type === "IEND") break;
  }
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  return inflated[4] ?? 255;
}

function isTrackedEggAsset(relUrl: string): boolean {
  return /^\/pets\/(?:2d|3d)\/(?:astra_fox|ink_dragon|celestial_owl)-egg\.(?:png|webp)$/.test(
    relUrl,
  );
}

function isTrackedEggModel(relUrl: string): boolean {
  return /^\/pets\/models\/(?:astra_fox|ink_dragon|celestial_owl)-egg\.glb$/.test(relUrl);
}

function makeMockUser(): User {
  return {
    id: "u_pass43",
    email: "pass43@example.com",
    name: "Pass 43 Tester",
    role: "learner",
    uiLocale: "en",
    timezone: "UTC",
    ageAssurance: "adult",
    dateOfBirth: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    emailVerified: true,
  } as unknown as User;
}

function makeUnadoptedSnapshot(): PetSnapshot {
  return {
    adopted: false,
    pet: null,
    pets: [],
    availableSpecies: [...PET_SPECIES],
    inventory: {
      star_kibble: 0,
      ink_biscuit: 0,
      prism_nectar: 0,
    },
    missions: [],
    evolutionTiers: [],
  } as unknown as PetSnapshot;
}

function renderPetAdoptionHtml(presentationMode: PresentationMode): string {
  const ctx: AppContextValue = {
    locale: "en",
    t: (k) => String(k),
    user: makeMockUser(),
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    presentationMode,
    activeCourseLanguage: "en",
    streakDays: 3,
  };
  const PageComponent = PetCompanionPage as React.ComponentType<{
    initialSnapshot?: PetSnapshot;
  }>;
  return renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: ctx },
      React.createElement(PageComponent, {
        initialSnapshot: makeUnadoptedSnapshot(),
      }),
    ),
  );
}

test("PASS-A-01: tracked pet assets and manifest resolve unconditionally, and synced local 2D vs 3D non-egg assets are byte-distinct with transparent dark_emperor_dragon corners", () => {
  const resolveMode = (
    petAssets as unknown as {
      resolvePetVisualMode?: (mode?: PresentationMode) => PetVisualMode;
    }
  ).resolvePetVisualMode;
  assert.equal(typeof resolveMode, "function", "resolvePetVisualMode must be exported from pet-assets.ts");
  assert.equal(resolveMode!("basic"), "2d");
  assert.equal(resolveMode!("cinematic"), "3d");
  assert.equal(resolveMode!(undefined), "2d");

  const modes: readonly PetVisualMode[] = ["2d", "3d"];
  for (const mode of modes) {
    for (const species of PET_SPECIES) {
      for (const stage of PET_STAGES) {
        const assetPaths = getPetAssetPaths(mode, species, stage);
        assert.ok(
          assetPaths.png.startsWith(`/pets/${mode}/`),
          `Expected /pets/${mode}/ prefix for ${species}/${stage} png`,
        );
        assert.ok(
          assetPaths.webp.startsWith(`/pets/${mode}/`),
          `Expected /pets/${mode}/ prefix for ${species}/${stage} webp`,
        );
        for (const relUrl of [assetPaths.webp, assetPaths.png]) {
          const diskPath = path.join(PUBLIC_DIR, relUrl.startsWith("/") ? relUrl.slice(1) : relUrl);
          if (isTrackedEggAsset(relUrl)) {
            assert.equal(
              fs.existsSync(diskPath),
              true,
              `Missing tracked pet egg image on disk: ${relUrl}`,
            );
            assert.ok(
              fs.statSync(diskPath).size > 1000,
              `Tracked pet egg image too small: ${relUrl}`,
            );
          } else if (fs.existsSync(diskPath)) {
            assert.ok(
              fs.statSync(diskPath).size > 1000,
              `Synced pet image too small: ${relUrl}`,
            );
          }
        }
      }
    }
  }

  for (const species of PET_SPECIES) {
    const stagesToCheck =
      species === "dark_emperor_dragon"
        ? (["hatchling"] as const)
        : (["hatchling", "scholar", "guardian"] as const);
    for (const stage of stagesToCheck) {
      const p2d = getPetAssetPaths("2d", species, stage);
      const p3d = getPetAssetPaths("3d", species, stage);
      const png2d = path.join(PUBLIC_DIR, p2d.png.slice(1));
      const png3d = path.join(PUBLIC_DIR, p3d.png.slice(1));
      if (fs.existsSync(png2d) && fs.existsSync(png3d)) {
        assert.notEqual(
          sha256File(png2d),
          sha256File(png3d),
          `2D and 3D PNG must be byte-distinct for ${species}/${stage}`,
        );
      }
      if (species !== "dark_emperor_dragon") {
        const webp2d = path.join(PUBLIC_DIR, p2d.webp.slice(1));
        const webp3d = path.join(PUBLIC_DIR, p3d.webp.slice(1));
        if (fs.existsSync(webp2d) && fs.existsSync(webp3d)) {
          assert.notEqual(
            sha256File(webp2d),
            sha256File(webp3d),
            `2D and 3D WEBP must be byte-distinct for ${species}/${stage}`,
          );
        }
      }
    }
  }

  const manifestPath = path.join(PUBLIC_DIR, "pets", "models", "manifest.json");
  assert.equal(fs.existsSync(manifestPath), true, "Missing pets/models/manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
    models: Record<string, { file: string }>;
  };
  for (const species of PET_SPECIES) {
    for (const stage of PET_STAGES) {
      const modelUrl = getPetModelPath(species, stage);
      const diskPath = path.join(PUBLIC_DIR, modelUrl.startsWith("/") ? modelUrl.slice(1) : modelUrl);
      const key = `${species}-${stage}`;
      assert.equal(
        manifest.models[key]?.file,
        path.basename(diskPath),
        `Manifest mismatch for ${key}`,
      );
      if (isTrackedEggModel(modelUrl) || fs.existsSync(diskPath)) {
        assert.equal(
          fs.existsSync(diskPath),
          true,
          `Missing pet GLB on disk: ${modelUrl}`,
        );
        const header = fs.readFileSync(diskPath).subarray(0, 4).toString("ascii");
        assert.equal(header, "glTF", `Invalid GLB magic for ${modelUrl}`);
      }
    }
  }

  for (const mode of modes) {
    const emperorPath = path.join(PUBLIC_DIR, "pets", mode, "dark_emperor_dragon.png");
    if (fs.existsSync(emperorPath)) {
      const topLeftAlpha = readPngTopLeftAlpha(emperorPath);
      assert.equal(
        topLeftAlpha,
        0,
        `Expected transparent corner alpha for ${mode}/dark_emperor_dragon.png, got ${topLeftAlpha}`,
      );
    }
  }
});

test("PASS-A-02: pet adopt bar aligns input and adopt button on identical bottom baseline with >= 40px height", () => {
  const petCss = fs.readFileSync(path.join(WEB_SRC, "pet-route.css"), "utf8");
  assert.match(petCss, /\.pet-adopt-form-row\s*\{[^}]*align-items:\s*(?:flex-end|end)/);
  assert.match(petCss, /\.pet-adopt-form-row\s+\.pet-name-field\s*\{[^}]*margin:\s*0/);
  assert.match(
    petCss,
    /\.pet-adopt-form-row\s+\.pet-name-field\s+input[\s\S]*?height:\s*44px/,
  );
  assert.match(
    petCss,
    /\.pet-adopt-form-row\s*>\s*button[\s\S]*?height:\s*44px/,
  );
});

test("PASS-A-03: settings page wraps content in centered balanced shell instead of left-skewed 650px column", () => {
  const settingsTsx = fs.readFileSync(
    path.join(WEB_SRC, "study", "settings-page.tsx"),
    "utf8",
  );
  const polishCss = fs.readFileSync(
    path.join(WEB_SRC, "impeccable-polish.css"),
    "utf8",
  );
  assert.ok(
    settingsTsx.includes("settings-page-shell"),
    "Settings component must render inside .settings-page-shell",
  );
  assert.match(
    polishCss,
    /\.settings-page-shell\s*\{[^}]*margin-inline:\s*auto/,
  );
  assert.match(
    polishCss,
    /\.settings-page-shell\s*\{[^}]*max-width:/,
  );
  assert.match(
    polishCss,
    /\.settings-page-shell\s+\.settings-card\s*\{[^}]*max-width:\s*100%/,
  );
});

test("PASS-A-04: dock popover menus enforce uniform tile row height and balanced odd-last-tile span in Basic and 3D", () => {
  const polishCss = fs.readFileSync(
    path.join(WEB_SRC, "impeccable-polish.css"),
    "utf8",
  );
  const cinematicCss = fs.readFileSync(
    path.join(WEB_SRC, "cinematic.css"),
    "utf8",
  );
  assert.match(
    polishCss,
    /\.basic-popover-grid\s*\{[^}]*grid-auto-rows:\s*1fr/,
  );
  assert.match(
    polishCss,
    /\.basic-popover-grid\s*>\s*\.basic-popover-item:last-child:nth-child\(odd\)\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/,
  );
  assert.match(
    cinematicCss,
    /\.moon-menu-items\s*\{[^}]*grid-auto-rows:\s*1fr/,
  );
  assert.match(
    cinematicCss,
    /\.moon-menu-items\s*>\s*\.moon-nav-item:last-child:nth-child\(odd\)\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/,
  );
});

test("PASS-A-05: global bottom dock maintains persistent clearance below app-footer in Basic and Cinematic 3D", () => {
  const polishCss = fs.readFileSync(
    path.join(WEB_SRC, "impeccable-polish.css"),
    "utf8",
  );
  const cinematicCss = fs.readFileSync(
    path.join(WEB_SRC, "cinematic.css"),
    "utf8",
  );
  assert.match(
    polishCss,
    /:root\[data-presentation-mode="basic"\]\s+\.workspace\s*\{[^}]*padding-bottom:\s*calc\(/,
  );
  assert.match(
    polishCss,
    /:root\[data-presentation-mode="basic"\]\s+\.app-footer\s*\{[^}]*padding:\s*14px\s+20px/,
  );
  assert.match(
    cinematicCss,
    /:root\[data-presentation-mode="cinematic"\]\s+\.workspace\s*\{[^}]*display:\s*flex/,
  );
  assert.match(
    cinematicCss,
    /:root\[data-presentation-mode="cinematic"\]\s+main#main-content\s*\{[^}]*flex:\s*1\s+0\s+auto/,
  );
});

test("PASS-A-06: PetCompanionPage adoption SSR switches all 4 species thumbnails between /pets/2d/ in basic mode and /pets/3d/ in cinematic mode", () => {
  const basicHtml = renderPetAdoptionHtml("basic");
  const cinematicHtml = renderPetAdoptionHtml("cinematic");

  for (const species of PET_SPECIES) {
    const p2d = getPetAssetPaths("2d", species, "hatchling");
    const p3d = getPetAssetPaths("3d", species, "hatchling");
    assert.ok(
      basicHtml.includes(p2d.png),
      `Expected basic mode SSR to include ${p2d.png}`,
    );
    assert.equal(
      basicHtml.includes(p3d.png),
      false,
      `Expected basic mode SSR not to include ${p3d.png}`,
    );
    assert.ok(
      cinematicHtml.includes(p3d.png),
      `Expected cinematic mode SSR to include ${p3d.png}`,
    );
    assert.equal(
      cinematicHtml.includes(p2d.png),
      false,
      `Expected cinematic mode SSR not to include ${p2d.png}`,
    );
  }
});

test("PASS-A-07: settings unifies bottom account actions and danger zone into one card with hairline divider and enforces id/name/label on every owned form field", async () => {
  const settingsUrl = new URL("../apps/web/src/study/settings-page.tsx", import.meta.url).href;
  const { Settings } = await import(settingsUrl);

  for (const locale of ["vi", "en", "zh"] as const) {
    const ctx: AppContextValue = {
      locale,
      t: (k) => String(k),
      user: { ...makeMockUser(), role: "admin" } as unknown as User,
      updateUser: () => {},
      go: () => {},
      refresh: () => {},
      revision: 0,
      presentationMode: "basic",
      activeCourseLanguage: "en",
      streakDays: 3,
    };
    const html = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: ctx },
        React.createElement(Settings),
      ),
    );

    const unifiedStart = html.indexOf('data-testid="settings-account-safety-card"');
    const actionsIdx = html.indexOf('data-testid="settings-account-actions"');
    const dangerIdx = html.indexOf('data-testid="settings-danger-zone"');
    assert.ok(unifiedStart > 0, `Missing unified settings-account-safety-card (${locale})`);
    assert.ok(actionsIdx > unifiedStart, `settings-account-actions must render inside unified card (${locale})`);
    assert.ok(dangerIdx > actionsIdx, `settings-danger-zone must follow settings-account-actions inside unified card (${locale})`);
    assert.equal(html.includes('class="card settings-account-actions-card"'), false);
    assert.equal(html.includes('class="card settings-danger-zone"'), false);
    assert.ok(html.includes("settings-danger-zone-embedded"));

    const fieldMatches = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
    const ownedFields = fieldMatches.filter((m) => !m[2]!.includes('data-testid="timezone-select"'));
    assert.ok(ownedFields.length >= 10, `Expected >= 10 owned form fields on /#settings (${locale}), got ${ownedFields.length}`);
    const seenIds = new Set<string>();
    for (const match of ownedFields) {
      const tag = match[1]!;
      const attrs = match[2]!;
      const idMatch = attrs.match(/\bid="([^"]+)"/i);
      const nameMatch = attrs.match(/\bname="([^"]+)"/i);
      assert.ok(idMatch?.[1], `<${tag}> on /#settings (${locale}) missing id: ${match[0]}`);
      assert.ok(nameMatch?.[1], `<${tag}> on /#settings (${locale}) missing name: ${match[0]}`);
      assert.equal(seenIds.has(idMatch[1]), false, `Duplicate id "${idMatch[1]}" on /#settings (${locale})`);
      seenIds.add(idMatch[1]);
      const labelRe = new RegExp(`<label\\b[^>]*\\bfor="${idMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "i");
      assert.ok(labelRe.test(html), `<${tag} id="${idMatch[1]}"> on /#settings (${locale}) missing associated <label for>`);
    }
  }

  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  assert.match(polishCss, /\.settings-account-safety-card\s*\{/);
  assert.match(polishCss, /\.settings-danger-zone-embedded\s*\{[^}]*border-top:\s*1px\s+solid/);
});
