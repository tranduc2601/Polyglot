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
  uNormScale: { value: number };
  uNormOffset: { value: THREE.Vector3 };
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
    uNormScale: { value: 1 },
    uNormOffset: { value: new THREE.Vector3(0, 0, 0) },
  };
  applyEyeSpecToUniforms(bindings, eyeSpec);
  return bindings;
}

export function setPetShaderNormalization(
  bindings: PetShaderUniformBindings,
  scale: number,
  offset: THREE.Vector3,
): void {
  bindings.uNormScale.value = scale;
  bindings.uNormOffset.value.copy(offset);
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

  const hasAuthoredPbr = Boolean(
    std.roughnessMap || std.metalnessMap || std.emissiveMap,
  );
  if (hasAuthoredPbr) {
    std.envMapIntensity = 1.05;
    if (std.emissiveMap) {
      std.emissiveIntensity = Math.max(
        typeof std.emissiveIntensity === "number" ? std.emissiveIntensity : 1,
        1.35,
      );
    }
  } else {
    // Satin-matte collectible PBR range so chalky roughness:1 textures catch crisp highlights without plastic glare
    if (typeof std.roughness === "number") {
      std.roughness =
        std.roughness >= 0.95 ? 0.56 : Math.min(0.62, Math.max(0.46, std.roughness));
    } else {
      std.roughness = 0.56;
    }
    std.metalness = Math.min(0.12, typeof std.metalness === "number" ? std.metalness : 0.04);
    std.envMapIntensity = 0.85;
  }

  std.customProgramCacheKey = () => "polyglot-pet-studio-v7";

  const prevCompile = std.onBeforeCompile.bind(std);
  std.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);

    Object.assign(shader.uniforms, {
      uTime: bindings.uTime,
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
      uNormScale: bindings.uNormScale,
      uNormOffset: bindings.uNormOffset,
    });

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uHeight;
uniform float uNormScale;
uniform vec3 uNormOffset;
varying vec3 vPetLocalPos;
varying float vPetNormY;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec3 petNormPos = transformed * uNormScale + uNormOffset;
float petH = clamp(petNormPos.y / max(uHeight, 0.001), 0.0, 1.0);
vPetLocalPos = petNormPos;
vPetNormY = petH;`,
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

vec4 evalSinglePetEye(
  vec3 localPos,
  vec3 eyePos,
  vec3 eyeNormal,
  float r,
  vec2 gaze,
  float excite
) {
  vec3 en = normalize(eyeNormal);
  vec3 delta = localPos - eyePos;
  float depthOffset = abs(dot(delta, en));
  if (depthOffset > r * 1.45) return vec4(0.0);
  vec3 geomN = normalize(cross(dFdx(vPetLocalPos), dFdy(vPetLocalPos)));
  float frontFacing = abs(dot(geomN, en));
  if (frontFacing < 0.05) return vec4(0.0);
  vec3 worldUp = abs(en.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
  vec3 rightAx = normalize(cross(worldUp, en));
  vec3 upAx = cross(en, rightAx);
  float lx = dot(delta, rightAx);
  float ly = dot(delta, upAx);
  vec2 p = vec2(lx, ly) - gaze * r * 0.24;
  float dist = length(p);
  float eyeMask = 1.0 - smoothstep(r * 0.88, r * 1.04, dist);
  if (eyeMask <= 0.001) return vec4(0.0);
  float pupilMask = (1.0 - smoothstep(r * 0.52, r * 0.72, dist)) * eyeMask;
  float irisMask = (1.0 - smoothstep(r * 0.78, r * 0.96, dist)) * (1.0 - pupilMask * 0.75) * eyeMask;
  float dotPrimary = (1.0 - smoothstep(r * 0.14, r * 0.26, length(p - vec2(-r * 0.26, r * 0.30)))) * eyeMask;
  float dotSecondary = (1.0 - smoothstep(r * 0.08, r * 0.17, length(p - vec2(r * 0.22, -r * 0.18)))) * eyeMask;
  float exciteBoost = 1.0 + excite * 0.35;
  float catchlight = clamp((dotPrimary * 0.95 + dotSecondary * 0.55) * exciteBoost, 0.0, 1.35);
  return vec4(eyeMask, pupilMask, irisMask, catchlight);
}

vec4 evalPetEyes(vec3 localPos) {
  if (uEyeEnabled < 0.5 || uIsEgg >= 0.5) return vec4(0.0);
  vec4 le = evalSinglePetEye(localPos, uLeftEyePos, uLeftEyeNormal, uEyeRadius, uEyeGaze, uExcitement);
  vec4 re = evalSinglePetEye(localPos, uRightEyePos, uRightEyeNormal, uEyeRadius, uEyeGaze, uExcitement);
  return max(le, re);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec4 petEyeC = evalPetEyes(vPetLocalPos);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(uEyeIrisColor * 0.65, vec3(0.03, 0.04, 0.08), 0.55), petEyeC.y * 0.55);
diffuseColor.rgb = mix(diffuseColor.rgb, uEyeIrisColor, petEyeC.z * 0.45);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.07, step(0.05, petEyeC.x));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(1.15, 1.18, 1.25) * petEyeC.w;
vec3 petViewDir = normalize(vViewPosition);
float petRim = pow(1.0 - clamp(dot(normalize(normal), petViewDir), 0.0, 1.0), 3.0);
totalEmissiveRadiance += uRimColor * petRim * (0.14 + uExcitement * 0.28);
totalEmissiveRadiance += uRimColor * (uExcitement * 0.06);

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
