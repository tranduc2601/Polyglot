import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PET_SPECIES, PET_STAGES } from "../packages/contracts/pet.js";
import {
  getPet3DFramingSpec,
  getTierScaleMultiplier,
  PET_3D_DEFAULT_CLIP_MAP,
  PET_MODEL_HEIGHT_BY_STAGE,
} from "../apps/web/src/pet-assets.js";

const WEB_SRC = path.join(process.cwd(), "apps", "web", "src");

test("PET3D-STUDIO-01: per-species framing manifest & tier scale multipliers cover all 3 species x 4 stages", () => {
  for (const species of PET_SPECIES) {
    for (const stage of PET_STAGES) {
      const spec = getPet3DFramingSpec(species, stage);
      assert.equal(spec.targetHeight, PET_MODEL_HEIGHT_BY_STAGE[stage]);
      assert.equal(spec.groundOffsetY, 0);
      assert.equal(spec.facingYaw, 0);
      assert.ok(spec.cameraDistance >= 4.2 && spec.cameraDistance <= 6.2);
      assert.ok(spec.cameraHeight >= 1.2 && spec.cameraHeight <= 2.0);
      assert.ok(spec.lookAtY >= 0.55 && spec.lookAtY <= 1.2);
      assert.ok(spec.fov >= 32 && spec.fov <= 40);
      assert.ok(spec.contactShadowRadius >= 0.6 && spec.contactShadowRadius <= 1.1);
    }
  }

  for (let tier = 0; tier <= 8; tier++) {
    const scale = getTierScaleMultiplier(tier);
    assert.ok(scale >= 0.95 && scale <= 1.06, `Unexpected tier ${tier} scale: ${scale}`);
  }

  for (const action of ["idle", "pet", "play", "eat", "sleep", "evolve"] as const) {
    assert.ok(
      Array.isArray(PET_3D_DEFAULT_CLIP_MAP[action]) && PET_3D_DEFAULT_CLIP_MAP[action].length > 0,
      `Missing clip candidates for ${action}`,
    );
  }
});

test("PET3D-STUDIO-02: shader eliminates vertex distortion while loader & stage wire smooth normals, eye alignment, AnimationMixer, contact shadow, and clean VFX", () => {
  const shaderSrc = fs.readFileSync(path.join(WEB_SRC, "pet-3d-shader.ts"), "utf8");
  for (const forbidden of ["ribZone", "headMask", "tipMask"]) {
    assert.equal(shaderSrc.includes(forbidden), false, `pet-3d-shader.ts must not contain ${forbidden}`);
  }
  for (const required of ["uNormScale", "uNormOffset", "uCrackGlow", "evalSinglePetEye", "polyglot-pet-studio-v7"]) {
    assert.ok(shaderSrc.includes(required), `pet-3d-shader.ts must include ${required}`);
  }

  const loaderSrc = fs.readFileSync(path.join(WEB_SRC, "pet-3d-loader.ts"), "utf8");
  assert.ok(loaderSrc.includes("AnimationMixer"));
  assert.ok(loaderSrc.includes("fadeOut(0.25)"));
  assert.ok(loaderSrc.includes("fadeIn(0.25)"));
  assert.ok(loaderSrc.includes("setPetShaderNormalization"));
  assert.ok(loaderSrc.includes("computeVertexNormals()"));
  assert.ok(loaderSrc.includes("flatShading = false"));
  assert.equal(loaderSrc.includes("applyMatrix4("), false, "Loader must preserve skeletal/node hierarchy");

  const stageSrc = fs.readFileSync(path.join(WEB_SRC, "pet-3d-stage.ts"), "utf8");
  assert.ok(stageSrc.includes("makeContactShadowTexture"));
  assert.ok(stageSrc.includes("setFraming"));
  assert.ok(stageSrc.includes("backHalo"));
  assert.equal(stageSrc.includes("ConeGeometry"), false, "Stage must not render face-fogging ConeGeometry");
});

test("PET3D-STUDIO-03: PetCompanion3D uses Icon-First toolbar buttons, smooth camera reset, and safe craft patterns", () => {
  const compSrc = fs.readFileSync(path.join(WEB_SRC, "pet-companion-3d.tsx"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");

  assert.ok(compSrc.includes("getPet3DFramingSpec"));
  assert.ok(compSrc.includes("getTierScaleMultiplier"));
  assert.ok(compSrc.includes("resetAnimRef"));
  assert.ok(compSrc.includes("updateAnimation("));

  // Verify the 5 toolbar buttons in pet-3d-controls-bar are icon-only (no <span> label inside the toolbar)
  const toolbarMatch = /className="pet-3d-controls-bar"[\s\S]*?<\/div>\s*\)\}/.exec(compSrc);
  assert.ok(toolbarMatch, "Expected pet-3d-controls-bar block in pet-companion-3d.tsx");
  const toolbarBlock = toolbarMatch[0];
  assert.equal(toolbarBlock.includes("<span"), false, "Pet 3D toolbar buttons must be icon-only without <span> text labels");
  for (const id of [
    "pet-3d-action-pet",
    "pet-3d-action-play",
    "pet-3d-action-spin",
    "pet-3d-action-reset",
    "pet-3d-action-pause",
  ]) {
    assert.ok(toolbarBlock.includes(`data-testid="${id}"`), `Missing ${id}`);
  }
  assert.ok(toolbarBlock.includes("aria-label="));
  assert.ok(toolbarBlock.includes("title="));

  assert.ok(polishCss.includes(".pet-3d-controls-bar"));
  assert.ok(polishCss.includes("width: 36px !important;"));
  assert.ok(polishCss.includes(".pet-3d-action-btn svg"));
  assert.equal(/^\s*backdrop-filter:[^\r\n]+\r?\n\s*-webkit-backdrop-filter:/m.test(polishCss), false);
});
