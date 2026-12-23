import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PET_SPECIES, PET_STAGES } from "../packages/contracts/pet.js";
import * as PetAssets from "../apps/web/src/pet-assets.js";
import { createPetMotionController } from "../apps/web/src/pet-3d-motion.js";
import { spatialAudio } from "../apps/web/src/spatial-audio.js";

(globalThis as unknown as { React: typeof React }).React = React;

const FORBIDDEN_AMBER_HEXES = new Set([0xf59e0b, 0xd97706, 0xfbbf24, 0xfcd34d]);

test("TRUE3D-01: pet-assets exposes canonical GLB paths, heights, and non-amber PBR lighting palettes", () => {
  assert.equal(typeof PetAssets.getPetModelPath, "function");
  assert.ok(PetAssets.PET_MODEL_HEIGHT_BY_STAGE);
  assert.ok(PetAssets.PET_SPECIES_3D_LIGHTING);

  for (const species of PET_SPECIES) {
    const light = PetAssets.PET_SPECIES_3D_LIGHTING[species];
    assert.ok(light, `Missing lighting preset for ${species}`);
    for (const val of Object.values(light)) {
      assert.equal(typeof val, "number");
      assert.equal(FORBIDDEN_AMBER_HEXES.has(val), false, `Forbidden amber hex 0x${val.toString(16)} in ${species}`);
    }
    for (const stage of PET_STAGES) {
      const expectedPath =
        species === "dark_emperor_dragon"
          ? "/pets/models/dragon_dark_emperor_v8_master.glb"
          : stage === "egg"
            ? `/pets/models/${species}-egg.glb`
            : `/pets/models/${species}_${stage === "hatchling" ? "hatchling" : "adult"}_v8_master.glb`;
      assert.equal(PetAssets.getPetModelPath(species, stage), expectedPath);
      assert.ok(PetAssets.PET_MODEL_HEIGHT_BY_STAGE[stage] >= 1.2);
    }
  }
});

test("TRUE3D-02: motion controller preserves squash-stretch volume, triggers 3-tap happy_spin, and animates eggs", () => {
  const ctrl = createPetMotionController({
    species: "ink_dragon",
    stage: "hatchling",
    mood: "thriving",
    tierIndex: 2,
  });

  const petRes = ctrl.triggerPet();
  assert.equal(petRes.action, "petted");
  assert.equal(petRes.comboCount, 1);

  let maxSqDev = 0;
  for (let i = 0; i < 12; i++) {
    const out = ctrl.step(1 / 60, false);
    const vol = out.transform.scaleX * out.transform.scaleY * out.transform.scaleZ;
    assert.ok(Math.abs(vol - 1.0) < 0.08, `Squash-stretch violated volume conservation: ${vol}`);
    maxSqDev = Math.max(maxSqDev, Math.abs(out.transform.scaleY - 1.0));
  }
  assert.ok(maxSqDev > 0.04, `Expected noticeable squash-stretch on pet, got ${maxSqDev}`);

  // Two more rapid taps within 1.4s -> promotes to happy_spin
  ctrl.step(0.15, false);
  const tap2 = ctrl.triggerPet();
  assert.equal(tap2.comboCount, 2);
  ctrl.step(0.15, false);
  const tap3 = ctrl.triggerPet();
  assert.equal(tap3.comboCount, 3);
  assert.equal(tap3.action, "happy_spin");

  let peakYaw = 0;
  for (let i = 0; i < 30; i++) {
    const out = ctrl.step(1 / 60, false);
    peakYaw = Math.max(peakYaw, Math.abs(out.transform.rotY));
  }
  assert.ok(peakYaw > 0.4, `Expected happy_spin rotY > 0.4, got ${peakYaw}`);

  // Egg Tier 1 awakening cracks & wobble
  const eggCtrl = createPetMotionController({
    species: "astra_fox",
    stage: "egg",
    mood: "content",
    tierIndex: 1,
  });
  const eggInit = eggCtrl.step(1 / 60, false);
  assert.equal(eggInit.uniforms.uIsEgg, 1);
  assert.ok(eggInit.uniforms.uCrackGlow > 0.5);

  const eggTap = eggCtrl.triggerPet();
  assert.equal(eggTap.action, "egg_wobble");
  let peakRoll = 0;
  for (let i = 0; i < 20; i++) {
    const out = eggCtrl.step(1 / 60, false);
    peakRoll = Math.max(peakRoll, Math.abs(out.transform.rotZ));
  }
  assert.ok(peakRoll > 0.05, `Expected egg wobble rotZ > 0.05, got ${peakRoll}`);
});

test("TRUE3D-03: cursor head-look, mood differentiation, tricks, feed, evolve, and reducedMotion safety", () => {
  const thrivingCtrl = createPetMotionController({
    species: "astra_fox",
    stage: "scholar",
    mood: "thriving",
    tierIndex: 4,
  });
  const sleepyCtrl = createPetMotionController({
    species: "astra_fox",
    stage: "scholar",
    mood: "sleepy",
    tierIndex: 4,
  });
  const hungryCtrl = createPetMotionController({
    species: "astra_fox",
    stage: "scholar",
    mood: "hungry",
    tierIndex: 4,
  });

  thrivingCtrl.setCursorNdc(0.8, 0.4, true);
  let lastThriving = thrivingCtrl.step(0.05, false);
  for (let i = 0; i < 9; i++) {
    lastThriving = thrivingCtrl.step(0.05, false);
  }
  assert.ok(lastThriving.uniforms.uHeadYaw > 0.1);
  assert.ok(lastThriving.uniforms.uHeadYaw <= 0.45);
  assert.ok(lastThriving.uniforms.uHeadPitch > 0.04);
  assert.ok(lastThriving.uniforms.uHeadPitch <= 0.28);

  thrivingCtrl.setCursorNdc(0, 0, false);
  for (let i = 0; i < 30; i++) {
    lastThriving = thrivingCtrl.step(0.05, false);
  }
  assert.ok(Math.abs(lastThriving.uniforms.uHeadYaw) < 0.05);

  const sleepyOut = sleepyCtrl.step(0.1, false);
  const hungryOut = hungryCtrl.step(0.1, false);
  assert.ok(sleepyOut.uniforms.uBreathRate < lastThriving.uniforms.uBreathRate);
  assert.ok(sleepyOut.uniforms.uDroop > lastThriving.uniforms.uDroop);
  assert.ok(hungryOut.uniforms.uDroop > 0);

  assert.equal(thrivingCtrl.triggerPlayTrick(), "play_trick");
  thrivingCtrl.triggerFeed();
  const feedOut = thrivingCtrl.step(0.05, false);
  assert.equal(feedOut.transform.action, "eating");
  assert.ok(feedOut.uniforms.uExcitement > 0.5);

  thrivingCtrl.triggerEvolve();
  const evoOut = thrivingCtrl.step(0.05, false);
  assert.equal(evoOut.transform.action, "evolving");

  // Reduced motion safety: 100 steps produce zero NaN/Infinity and freeze ambient breathing
  for (let i = 0; i < 100; i++) {
    const r = sleepyCtrl.step(0.05, true);
    assert.equal(r.uniforms.uBreathAmp, 0);
    for (const val of [
      ...Object.values(r.uniforms),
      r.transform.posY,
      r.transform.scaleX,
      r.transform.scaleY,
      r.transform.scaleZ,
      r.transform.rotX,
      r.transform.rotY,
      r.transform.rotZ,
    ]) {
      assert.equal(Number.isFinite(val), true, `Non-finite value under reducedMotion: ${val}`);
    }
  }
});

const FORBIDDEN_GLTF_EXTENSIONS = new Set([
  "KHR_draco_mesh_compression",
  "EXT_meshopt_compression",
  "KHR_texture_basisu",
]);

interface ManifestModelEntry {
  file: string;
  bytes: number;
  triangles: number;
  height: number;
  width: number;
  depth: number;
  minY: number;
  extensionsUsed: string[];
  qualityTier?: "master" | "standard";
  animations?: string[];
}

function readAndAssertCspGlb(modelsDir: string, key: string, meta: ManifestModelEntry): Buffer {
  const filePath = path.join(modelsDir, meta.file);
  assert.equal(fs.existsSync(filePath), true, `Missing GLB file ${meta.file} for ${key}`);
  const buf = fs.readFileSync(filePath);
  const maxBytes = meta.qualityTier === "master" ? 20_000_000 : 1_600_000;
  assert.ok(buf.byteLength <= maxBytes, `${meta.file} exceeds ${maxBytes} B budget: ${buf.byteLength}`);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, `${meta.file} missing glTF magic`);
  assert.equal(buf.readUInt32LE(4), 2, `${meta.file} is not glTF v2`);

  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  assert.equal(chunkType, 0x4e4f534a, `${meta.file} chunk 0 is not JSON`);

  const gltf = JSON.parse(buf.subarray(20, 20 + chunkLen).toString("utf8")) as {
    extensionsUsed?: string[];
    extensionsRequired?: string[];
    images?: Array<{ uri?: string; bufferView?: number }>;
    textures?: Array<{ source?: number }>;
    bufferViews?: Array<{ byteLength?: number }>;
    buffers?: Array<{ uri?: string }>;
    materials?: Array<{ emissiveTexture?: { index?: number }; pbrMetallicRoughness?: unknown }>;
    skins?: Array<{ joints?: number[] }>;
    animations?: Array<{ name?: string }>;
  };

  assert.equal((gltf.extensionsUsed ?? []).length, 0, `${meta.file} has non-empty glTF extensionsUsed`);
  for (const ext of [...(gltf.extensionsUsed ?? []), ...(gltf.extensionsRequired ?? [])]) {
    assert.equal(FORBIDDEN_GLTF_EXTENSIONS.has(ext), false, `${meta.file} contains forbidden extension ${ext}`);
  }
  for (const img of gltf.images ?? []) {
    assert.equal(img.uri, undefined, `${meta.file} image must be embedded bufferView, not external uri`);
  }
  for (const b of gltf.buffers ?? []) {
    assert.equal(b.uri, undefined, `${meta.file} buffer must be binary GLB chunk, not external uri`);
  }
  assert.ok(meta.height >= 1.2, `${meta.file} height invalid: ${meta.height}`);
  assert.ok(Math.abs(meta.minY) <= 0.002, `${meta.file} minY not grounded at 0: ${meta.minY}`);

  if (meta.qualityTier === "master") {
    assert.ok((gltf.materials ?? []).length >= 1, `${meta.file} missing PBR materials`);
    const emissiveMat = (gltf.materials ?? []).find((m) => Boolean(m.emissiveTexture));
    assert.ok(emissiveMat, `${meta.file} master model must preserve emissiveTexture`);
    const texIdx = emissiveMat.emissiveTexture?.index;
    const imgIdx = typeof texIdx === "number" ? gltf.textures?.[texIdx]?.source : undefined;
    const bvIdx = typeof imgIdx === "number" ? gltf.images?.[imgIdx]?.bufferView : undefined;
    const bvBytes = typeof bvIdx === "number" ? gltf.bufferViews?.[bvIdx]?.byteLength ?? 0 : 0;
    assert.ok(bvBytes > 100, `${meta.file} master emissiveTexture bufferView is unexpectedly empty (${bvBytes} B)`);
    assert.ok(
      (gltf.skins ?? []).some((s) => (s.joints ?? []).length >= 15),
      `${meta.file} master model must preserve skeletal rig`,
    );
    const clipNames = (gltf.animations ?? []).map((a) => a.name ?? "");
    for (const reqClip of ["Idle", "Pet", "Play"]) {
      assert.ok(clipNames.includes(reqClip), `${meta.file} missing required animation clip ${reqClip}`);
    }
  }
  return buf;
}

test("TRUE3D-04: manifest GLBs are plain CSP-safe glTF 2.0 binaries with valid grounding and size", () => {
  const modelsDir = path.join(process.cwd(), "apps/web/public/pets/models");
  const manifestPath = path.join(modelsDir, "manifest.json");
  assert.equal(fs.existsSync(manifestPath), true, "Missing models/manifest.json");

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
    version: number;
    models: Record<string, ManifestModelEntry>;
  };

  assert.equal(manifest.version, 1);
  const entries = Object.entries(manifest.models ?? {});
  assert.ok(entries.length >= 1, "Manifest must list at least the verified pilot GLB");

  for (const [key, meta] of entries) {
    readAndAssertCspGlb(modelsDir, key, meta);
  }
});

test("TRUE3D-05: PetCompanion3D renders cleanly under SSR, obeys static craft rules, and spatialAudio chimes do not throw", async () => {
  const { PetCompanion3D } = await import(
    new URL("../apps/web/src/pet-companion-3d.tsx", import.meta.url).href
  );
  const html = renderToStaticMarkup(
    React.createElement(PetCompanion3D, {
      species: "ink_dragon",
      stage: "hatchling",
      mood: "thriving",
      evolutionTier: 2,
      locale: "vi",
      ariaLabel: "dra — Ink Dragon",
    }),
  );
  assert.ok(html.includes('data-testid="pet-3d-viewport"'));
  assert.ok(html.includes('data-species="ink_dragon"'));

  const filesToScan = [
    "apps/web/src/pet-assets.ts",
    "apps/web/src/pet-3d-motion.ts",
    "apps/web/src/pet-3d-shader.ts",
    "apps/web/src/pet-3d-stage.ts",
    "apps/web/src/pet-3d-loader.ts",
    "apps/web/src/pet-companion-3d.tsx",
  ];
  for (const rel of filesToScan) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.equal(src.includes("THREE.Clock"), false, `${rel} must not use THREE.Clock`);
    assert.equal(/#F59E0B|#D97706|#FBBF24|#FCD34D/i.test(src), false, `${rel} contains amber hex`);
    assert.equal(src.includes("✓"), false, `${rel} contains raw checkmark glyph`);
    assert.equal(/https?:\/\//i.test(src), false, `${rel} contains external URL`);
  }

  for (const sp of PET_SPECIES) {
    spatialAudio.playPetPurrSound(sp);
  }
  spatialAudio.playPetFeedSound();
  spatialAudio.playPetEvolveSound();
});

test("TRUE3D-06: all 16 canonical species x stage volumetric GLBs exist in manifest and pass strict glTF 2.0 / CSP / size / grounding invariants", () => {
  const modelsDir = path.join(process.cwd(), "apps/web/public/pets/models");
  const manifestPath = path.join(modelsDir, "manifest.json");
  assert.equal(fs.existsSync(manifestPath), true, "Missing models/manifest.json");

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
    version: number;
    models: Record<string, ManifestModelEntry>;
  };
  assert.equal(manifest.version, 1);

  const expectedTotal = PET_SPECIES.length * PET_STAGES.length;
  assert.equal(expectedTotal, 16);

  for (const species of PET_SPECIES) {
    for (const stage of PET_STAGES) {
      const key = `${species}-${stage}`;
      const meta = manifest.models?.[key];
      assert.ok(meta, `Manifest missing canonical model ${key}`);
      const expectedFile =
        species === "dark_emperor_dragon"
          ? "dragon_dark_emperor_v8_master.glb"
          : stage === "egg"
            ? `${species}-egg.glb`
            : `${species}_${stage === "hatchling" ? "hatchling" : "adult"}_v8_master.glb`;
      assert.equal(meta.file, expectedFile, `Unexpected filename for ${key}: ${meta.file}`);
      const buf = readAndAssertCspGlb(modelsDir, key, meta);
      assert.ok(buf.byteLength >= 100_000, `${key}.glb unexpectedly small: ${buf.byteLength}`);
      assert.equal(meta.bytes, buf.byteLength, `Manifest byte count mismatch for ${key}`);
      assert.ok(meta.triangles >= 5000, `${key}.glb triangle count too low: ${meta.triangles}`);
      if (meta.qualityTier !== "master") {
        assert.ok(
          Math.abs(meta.height - PetAssets.PET_MODEL_HEIGHT_BY_STAGE[stage]) <= 0.02,
          `${key}.glb height ${meta.height} does not match canonical ${PetAssets.PET_MODEL_HEIGHT_BY_STAGE[stage]}`,
        );
      } else {
        assert.ok(meta.height >= 1.5, `${key}.glb master height invalid: ${meta.height}`);
      }
      assert.ok(Array.isArray(meta.extensionsUsed) && meta.extensionsUsed.length === 0, `${key}.glb has non-empty extensionsUsed`);
    }
  }
});
