import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

test("Wave 5+6 Design System, Shader, Offline SW Guards, Toast & Shortcuts contracts", async () => {
  const [
    styleCss,
    roomCaptionsCss,
    learningToolsCss,
    mainTsx,
    swJs,
    shaderTs,
    toastTsx,
    shortcutsTsx,
    themeInitJs,
  ] = await Promise.all([
    readFile(resolve("apps/web/src/style.css"), "utf8"),
    readFile(resolve("apps/web/src/room-captions.css"), "utf8"),
    readFile(resolve("apps/web/src/learning-tools.css"), "utf8"),
    readFile(resolve("apps/web/src/main.tsx"), "utf8"),
    readFile(resolve("apps/web/public/sw.js"), "utf8"),
    readFile(resolve("apps/web/src/pet-3d-shader.ts"), "utf8"),
    readFile(resolve("apps/web/src/toast.tsx"), "utf8"),
    readFile(resolve("apps/web/src/shortcuts-modal.tsx"), "utf8"),
    readFile(resolve("apps/web/public/theme-init.js"), "utf8"),
  ]);

  // Wave 5 CSS tokens & contrast
  for (const token of ["--z-base:", "--z-dock:", "--z-topbar:", "--z-sidebar:", "--z-assistant:", "--z-modal:", "--z-toast:"]) {
    assert.ok(styleCss.includes(token), `Missing ${token} in style.css`);
  }
  assert.ok(roomCaptionsCss.includes(':root[data-theme="light"] .practice-media .practice-caption'));
  assert.ok(!learningToolsCss.includes("border-left: 2px solid #38BDF8 !important;"));
  assert.ok(themeInitJs.includes("#F7F3EC") && themeInitJs.includes("#FAFAFA"));

  // Single evalPetEyes call & preserved locked shader identifiers
  const eyeCallCount = (shaderTs.match(/evalPetEyes\(vPetLocalPos\)/g) ?? []).length;
  assert.equal(eyeCallCount, 1, "Fragment shader should evaluate evalPetEyes once per fragment");
  for (const id of ["uNormScale", "uNormOffset", "uCrackGlow", "evalSinglePetEye", "polyglot-pet-studio-v7"]) {
    assert.ok(shaderTs.includes(id), `Missing locked shader identifier ${id}`);
  }

  // Wave 6 Routing, Toast, Shortcuts & SW privacy guards
  assert.ok(mainTsx.includes("CINEMATIC_TOPBAR_ROUTES"));
  assert.ok(!mainTsx.includes("cinematic-topbar-routes"));
  assert.ok(mainTsx.includes("<ToastViewport"));
  assert.ok(mainTsx.includes("<KeyboardShortcutsModal"));
  assert.ok(toastTsx.includes("offline-status-banner") && toastTsx.includes("polyglot.sw-update-available"));
  assert.ok(shortcutsTsx.includes("shortcuts-modal"));

  // Verify all 5 SW privacy bypasses come BEFORE navigation fallback
  const navIdx = swJs.indexOf('request.mode === "navigate"');
  assert.ok(navIdx > 0, "SW offline navigation fallback missing");
  for (const guard of ['method !== "GET"', '"authorization"', "url.origin !== self.location.origin", '"/api/"', '"/data/"']) {
    const pos = swJs.indexOf(guard);
    assert.ok(pos > 0 && pos < navIdx, `SW privacy guard ${guard} must precede navigation fallback`);
  }
});
