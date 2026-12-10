import * as THREE from "three";
import type { PetDeformUniformValues } from "./pet-3d-motion.js";
import type { Pet3DEyeSpec } from "./pet-3d-eyes.js";

export interface PetShaderUniformBindings {
  uTime: { value: number };
  uBreathAmp: { value: number };
  uBreathRate: { value: number };
  uHeadYaw: { value: number };
  uHeadPitch: { value: number };
  uSwayX: { value: number };
  uSwayZ: { value: number };
  uDroop: { value: number };
  uHeight: { value: number };
  uIsEgg: { value: number };
  uExcitement: { value: number };
  uCrackGlow: { value: number };
  uRimColor: { value: THREE.Color };
  uEyeEnabled: { value: number };
  uLeftEyePos: { value: THREE.Vector3 };
  uLeftEyeNormal: { value: THREE.Vector3 };
  uRightEyePos: { value: THREE.Vector3 };
  uRightEyeNormal: { value: THREE.Vector3 };
  uEyeRadius: { value: number };
  uEyeIrisColor: { value: THREE.Color };
  uEyeGaze: { value: THREE.Vector2 };
}

const PATCHED_MATERIALS = new WeakSet<THREE.Material>();

export function createPetShaderUniforms(
  rimHex: number,
  initial: PetDeformUniformValues,
  eyeSpec: Pet3DEyeSpec | null = null,
): PetShaderUniformBindings {
  const bindings: PetShaderUniformBindings = {
    uTime: { value: initial.uTime },
    uBreathAmp: { value: initial.uBreathAmp },
    uBreathRate: { value: initial.uBreathRate },
    uHeadYaw: { value: initial.uHeadYaw },
    uHeadPitch: { value: initial.uHeadPitch },
    uSwayX: { value: initial.uSwayX },
    uSwayZ: { value: initial.uSwayZ },
    uDroop: { value: initial.uDroop },
    uHeight: { value: initial.uHeight },
    uIsEgg: { value: initial.uIsEgg },
    uExcitement: { value: initial.uExcitement },
    uCrackGlow: { value: initial.uCrackGlow },
    uRimColor: { value: new THREE.Color(rimHex) },
    uEyeEnabled: { value: 0 },
    uLeftEyePos: { value: new THREE.Vector3(0, 0, 0) },
    uLeftEyeNormal: { value: new THREE.Vector3(0, 0, 1) },
    uRightEyePos: { value: new THREE.Vector3(0, 0, 0) },
    uRightEyeNormal: { value: new THREE.Vector3(0, 0, 1) },
    uEyeRadius: { value: 0.065 },
    uEyeIrisColor: { value: new THREE.Color(0x38bdf8) },
    uEyeGaze: { value: new THREE.Vector2(0, 0) },
  };
  applyEyeSpecToUniforms(bindings, eyeSpec);
  return bindings;
}

export function applyEyeSpecToUniforms(
  bindings: PetShaderUniformBindings,
  eyeSpec: Pet3DEyeSpec | null,
): void {
  if (!eyeSpec) {
    bindings.uEyeEnabled.value = 0;
    return;
  }
  bindings.uEyeEnabled.value = 1;
  bindings.uLeftEyePos.value.set(eyeSpec.left.pos[0], eyeSpec.left.pos[1], eyeSpec.left.pos[2]);
  bindings.uLeftEyeNormal.value.set(
    eyeSpec.left.normal[0],
    eyeSpec.left.normal[1],
    eyeSpec.left.normal[2],
  ).normalize();
  bindings.uRightEyePos.value.set(
    eyeSpec.right.pos[0],
    eyeSpec.right.pos[1],
    eyeSpec.right.pos[2],
  );
  bindings.uRightEyeNormal.value.set(
    eyeSpec.right.normal[0],
    eyeSpec.right.normal[1],
    eyeSpec.right.normal[2],
  ).normalize();
  bindings.uEyeRadius.value = eyeSpec.radius;
  bindings.uEyeIrisColor.value.setHex(eyeSpec.irisHex);
}

export function syncPetShaderUniforms(
  bindings: PetShaderUniformBindings,
  values: PetDeformUniformValues,
  rimHex?: number,
  eyeSpec?: Pet3DEyeSpec | null,
  gazeX = 0,
  gazeY = 0,
): void {
  bindings.uTime.value = values.uTime;
  bindings.uBreathAmp.value = values.uBreathAmp;
  bindings.uBreathRate.value = values.uBreathRate;
  bindings.uHeadYaw.value = values.uHeadYaw;
  bindings.uHeadPitch.value = values.uHeadPitch;
  bindings.uSwayX.value = values.uSwayX;
  bindings.uSwayZ.value = values.uSwayZ;
  bindings.uDroop.value = values.uDroop;
  bindings.uHeight.value = values.uHeight;
  bindings.uIsEgg.value = values.uIsEgg;
  bindings.uExcitement.value = values.uExcitement;
  bindings.uCrackGlow.value = values.uCrackGlow;
  bindings.uEyeGaze.value.set(gazeX, gazeY);
  if (rimHex !== undefined) {
    bindings.uRimColor.value.setHex(rimHex);
  }
  if (eyeSpec !== undefined) {
    applyEyeSpecToUniforms(bindings, eyeSpec);
  }
}

export function patchPetOrganicMaterial(
  material: THREE.Material,
  bindings: PetShaderUniformBindings,
): void {
  if (PATCHED_MATERIALS.has(material)) return;
  const std = material as THREE.MeshStandardMaterial;
  if (typeof std.onBeforeCompile !== "function") return;
  PATCHED_MATERIALS.add(material);

  // Porcelain-plush roughness window so dark baked clay catches crisp highlights & soft sheen
  if (typeof std.roughness === "number") {
    std.roughness = Math.min(0.62, Math.max(0.42, std.roughness));
  } else {
    std.roughness = 0.54;
  }

  std.customProgramCacheKey = () => "polyglot-pet-organic-v5";

  const prevCompile = std.onBeforeCompile.bind(std);
  std.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);

    Object.assign(shader.uniforms, {
      uTime: bindings.uTime,
      uBreathAmp: bindings.uBreathAmp,
      uBreathRate: bindings.uBreathRate,
      uHeadYaw: bindings.uHeadYaw,
      uHeadPitch: bindings.uHeadPitch,
      uSwayX: bindings.uSwayX,
      uSwayZ: bindings.uSwayZ,
      uDroop: bindings.uDroop,
      uHeight: bindings.uHeight,
      uIsEgg: bindings.uIsEgg,
      uExcitement: bindings.uExcitement,
      uCrackGlow: bindings.uCrackGlow,
      uRimColor: bindings.uRimColor,
      uEyeEnabled: bindings.uEyeEnabled,
      uLeftEyePos: bindings.uLeftEyePos,
      uLeftEyeNormal: bindings.uLeftEyeNormal,
      uRightEyePos: bindings.uRightEyePos,
      uRightEyeNormal: bindings.uRightEyeNormal,
      uEyeRadius: bindings.uEyeRadius,
      uEyeIrisColor: bindings.uEyeIrisColor,
      uEyeGaze: bindings.uEyeGaze,
    });

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
uniform float uBreathAmp;
uniform float uBreathRate;
uniform float uHeadYaw;
uniform float uHeadPitch;
uniform float uSwayX;
uniform float uSwayZ;
uniform float uDroop;
uniform float uHeight;
uniform float uIsEgg;
varying vec3 vPetLocalPos;
varying float vPetNormY;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
float petH = clamp(transformed.y / max(uHeight, 0.001), 0.0, 1.0);
vPetLocalPos = transformed;
vPetNormY = petH;

if (uIsEgg < 0.5) {
  float breathPhase = sin(uTime * uBreathRate);
  float ribZone = exp(-pow((petH - 0.46) / 0.24, 2.0));
  transformed.xz *= 1.0 + breathPhase * uBreathAmp * ribZone;
  transformed.y += breathPhase * uBreathAmp * 0.35 * petH;

  float headMask = smoothstep(0.46, 0.78, petH);
  if (headMask > 0.001) {
    vec3 pivot = vec3(0.0, 0.52 * uHeight, 0.0);
    vec3 rel = transformed - pivot;
    float yaw = uHeadYaw * headMask;
    float cy = cos(yaw);
    float sy = sin(yaw);
    float rx = rel.x * cy - rel.z * sy;
    float rz = rel.x * sy + rel.z * cy;
    rel.x = rx;
    rel.z = rz;

    float pitch = (uHeadPitch + uDroop * 0.45) * headMask;
    float cp = cos(pitch);
    float sp = sin(pitch);
    float py = rel.y * cp - rel.z * sp;
    float pz = rel.y * sp + rel.z * cp;
    rel.y = py;
    rel.z = pz;
    transformed = pivot + rel;
  }

  float radialMask = smoothstep(0.26, 0.62, length(transformed.xz) / max(uHeight * 0.48, 0.1));
  float tipMask = clamp(smoothstep(0.68, 1.0, petH) + 0.55 * radialMask, 0.0, 1.0);
  transformed.x += (uSwayX + sin(uTime * 2.5 + transformed.x * 2.4) * (uBreathAmp * 0.45)) * tipMask;
  transformed.z += (uSwayZ + cos(uTime * 2.1 + transformed.z * 2.2) * (uBreathAmp * 0.32)) * tipMask;
} else {
  float eggPulse = sin(uTime * uBreathRate) * uBreathAmp * 0.58 * sin(petH * 3.14159);
  transformed.xz *= 1.0 + eggPulse;
}`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
uniform float uIsEgg;
uniform float uExcitement;
uniform float uCrackGlow;
uniform vec3 uRimColor;
uniform float uEyeEnabled;
uniform vec3 uLeftEyePos;
uniform vec3 uLeftEyeNormal;
uniform vec3 uRightEyePos;
uniform vec3 uRightEyeNormal;
uniform float uEyeRadius;
uniform vec3 uEyeIrisColor;
uniform vec2 uEyeGaze;
varying vec3 vPetLocalPos;
varying float vPetNormY;

vec4 evalSinglePetEye(vec3 eyePos, vec3 eyeNrm, vec3 geomNrm) {
  float r = max(uEyeRadius, 0.015);
  vec3 diff = vPetLocalPos - eyePos;
  vec3 nrm = normalize(mix(normalize(eyeNrm), vec3(0.0, 0.0, 1.0), 0.55));
  float depthOffset = abs(dot(diff, nrm));
  if (depthOffset > r * 2.65) return vec4(0.0);
  float frontFacing = dot(geomNrm, nrm);
  if (frontFacing < -0.20) return vec4(0.0);

  vec3 rightVec = normalize(cross(vec3(0.0, 1.0, 0.0), nrm));
  vec3 upVec = normalize(cross(nrm, rightVec));
  vec2 uv = vec2(dot(diff, rightVec), dot(diff, upVec)) / r;
  float radial = length(uv);
  float eyeMask = (1.0 - smoothstep(0.84, 1.05, radial)) * smoothstep(-0.20, 0.14, frontFacing);
  if (eyeMask <= 0.001) return vec4(0.0);

  vec2 gazeShift = uEyeGaze * 0.11;
  float pupilDist = length(uv - gazeShift * 0.55);
  float pupilMask = (1.0 - smoothstep(0.36, 0.62, pupilDist)) * eyeMask;

  // Lower jewel iris crescent glow for warm anime/Pixar luminescence
  float irisBand = smoothstep(0.26, 0.48, radial) * (1.0 - smoothstep(0.76, 0.96, radial));
  float lowerCrescent = smoothstep(0.02, -0.42, uv.y) * irisBand * eyeMask;

  // Crisp upper-left white catchlight ("cham trang lon")
  vec2 p1 = uv - (vec2(-0.27, 0.27) + gazeShift * 0.85);
  p1.x *= 1.08;
  float dotPrimary = (1.0 - smoothstep(0.20, 0.27, length(p1))) * eyeMask;

  // Secondary pinpoint white catchlight lower-right ("cham trang phu")
  float twinkle = 0.88 + 0.12 * sin(uTime * 3.2);
  vec2 p2 = uv - (vec2(0.28, -0.24) + gazeShift * 0.45);
  float dotSecondary = (1.0 - smoothstep(0.10, 0.16, length(p2))) * eyeMask * twinkle;

  // Happy micro-sparkle top-right amplified during petting/feeding/evolving
  vec2 p3 = uv - (vec2(0.26, 0.24) + gazeShift * 0.5);
  float dotHappy = (1.0 - smoothstep(0.07, 0.12, length(p3))) * eyeMask * (0.45 + uExcitement * 0.55);

  float catchlight = clamp(dotPrimary + dotSecondary * 0.96 + dotHappy * 0.90, 0.0, 1.0);
  return vec4(eyeMask, pupilMask, lowerCrescent, catchlight);
}

vec4 evalPetEyes() {
  // Compute screen-space triangle normal in uniform control flow (GLBs omit normal attr)
  vec3 rawCross = cross(dFdx(vPetLocalPos), dFdy(vPetLocalPos));
  float crossLen = length(rawCross);
  vec3 geomNrm = crossLen > 1e-6 ? (rawCross / crossLen) : vec3(0.0, 0.0, 1.0);
  if (uEyeEnabled < 0.5 || uIsEgg >= 0.5) return vec4(0.0);
  vec4 lEye = evalSinglePetEye(uLeftEyePos, uLeftEyeNormal, geomNrm);
  vec4 rEye = evalSinglePetEye(uRightEyePos, uRightEyeNormal, geomNrm);
  return vec4(
    max(lEye.x, rEye.x),
    max(lEye.y, rEye.y),
    max(lEye.z, rEye.z),
    max(lEye.w, rEye.w)
  );
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec4 petEyeC = evalPetEyes();
if (petEyeC.x > 0.001) {
  // Deepen pupil center to rich dark obsidian-indigo while keeping jewel iris hue
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.016, 0.038), petEyeC.y * 0.94);
  diffuseColor.rgb = mix(diffuseColor.rgb, uEyeIrisColor * 0.95 + vec3(0.14), petEyeC.z * 0.82);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), petEyeC.w);
}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
vec4 petEyeR = evalPetEyes();
if (petEyeR.x > 0.001) {
  roughnessFactor = mix(roughnessFactor, 0.07, petEyeR.x * 0.92);
}`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
vec3 petViewDir = normalize(vViewPosition);
float petRim = pow(1.0 - clamp(dot(normalize(normal), petViewDir), 0.0, 1.0), 3.0);
totalEmissiveRadiance += uRimColor * petRim * (0.22 + uExcitement * 0.42);
totalEmissiveRadiance += vec3(0.035, 0.04, 0.055) * (0.45 + 0.55 * vPetNormY);

vec4 petEyeE = evalPetEyes();
if (petEyeE.x > 0.001) {
  totalEmissiveRadiance += uEyeIrisColor * petEyeE.z * (0.48 + uExcitement * 0.36);
  totalEmissiveRadiance += vec3(2.85, 2.90, 3.10) * petEyeE.w;
}

if (uIsEgg >= 0.5 && uCrackGlow > 0.01) {
  vec3 cp = vPetLocalPos * 6.5;
  float crackFieldA = abs(sin(cp.x * 1.7 + sin(cp.y * 1.2) * 1.45) + cos(cp.z * 1.5 - cp.y * 0.85));
  float crackFieldB = abs(cos(cp.y * 1.9 + sin(cp.z * 1.4)) + sin(cp.x * 1.3 + cp.z * 0.7));
  float veinA = 1.0 - smoothstep(0.02, 0.095, crackFieldA);
  float veinB = 1.0 - smoothstep(0.02, 0.09, crackFieldB);
  float band = smoothstep(0.14, 0.36, vPetNormY) * (1.0 - smoothstep(0.74, 0.94, vPetNormY));
  float calmPulse = 0.72 + 0.28 * sin(uTime * 4.712);
  float fissure = max(veinA, veinB * 0.85) * band * uCrackGlow * calmPulse;
  totalEmissiveRadiance += uRimColor * fissure * 1.35;
}`,
      );
  };

  std.needsUpdate = true;
}
