import type { PresentationMode } from "../../../packages/contracts/index.js";
import type { PetSpecies, PetStage } from "../../../packages/contracts/pet.js";

export type PetVisualMode = "2d" | "3d";

export function resolvePetVisualMode(
  presentationMode?: PresentationMode,
): PetVisualMode {
  return presentationMode === "cinematic" ? "3d" : "2d";
}

export interface PetAssetPaths {
  webp: string;
  png: string;
}

export function getPetAssetPaths(
  mode: PetVisualMode,
  species: PetSpecies,
  stage: PetStage,
): PetAssetPaths {
  if (species === "dark_emperor_dragon") {
    const p = `/pets/${mode}/dark_emperor_dragon.png`;
    return { webp: p, png: p };
  }
  const base = `/pets/${mode}/${species}-${stage}`;
  return {
    webp: `${base}.webp`,
    png: `${base}.png`,
  };
}

export function getPetModelPath(species: PetSpecies, stage: PetStage): string {
  if (species === "dark_emperor_dragon") {
    return "/pets/models/dragon_dark_emperor_v8_master.glb";
  }
  if (stage === "egg") {
    return `/pets/models/${species}-egg.glb`;
  }
  const variant = stage === "hatchling" ? "hatchling" : "adult";
  return `/pets/models/${species}_${variant}_v8_master.glb`;
}

export const PET_MODEL_HEIGHT_BY_STAGE: Record<PetStage, number> = {
  egg: 1.48,
  hatchling: 1.68,
  scholar: 1.88,
  guardian: 2.08,
};

export type PetClipAction = "idle" | "pet" | "play" | "eat" | "sleep" | "evolve";

export interface Pet3DFramingSpec {
  targetHeight: number;
  groundOffsetY: number;
  facingYaw: number;
  cameraDistance: number;
  cameraHeight: number;
  lookAtY: number;
  fov: number;
  contactShadowRadius: number;
}

const EGG_FRAMING: Pet3DFramingSpec = {
  targetHeight: 1.48,
  groundOffsetY: 0,
  facingYaw: 0,
  cameraDistance: 4.85,
  cameraHeight: 1.36,
  lookAtY: 0.62,
  fov: 35,
  contactShadowRadius: 0.68,
};

export const PET_3D_FRAMING: Record<PetSpecies, Record<PetStage, Pet3DFramingSpec>> = {
  astra_fox: {
    egg: EGG_FRAMING,
    hatchling: {
      targetHeight: 1.68,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.15,
      cameraHeight: 1.48,
      lookAtY: 0.74,
      fov: 35,
      contactShadowRadius: 0.78,
    },
    scholar: {
      targetHeight: 1.88,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.55,
      cameraHeight: 1.60,
      lookAtY: 0.82,
      fov: 35,
      contactShadowRadius: 0.86,
    },
    guardian: {
      targetHeight: 2.08,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 6.05,
      cameraHeight: 1.76,
      lookAtY: 0.90,
      fov: 36,
      contactShadowRadius: 0.94,
    },
  },
  ink_dragon: {
    egg: EGG_FRAMING,
    hatchling: {
      targetHeight: 1.68,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.25,
      cameraHeight: 1.50,
      lookAtY: 0.76,
      fov: 35,
      contactShadowRadius: 0.82,
    },
    scholar: {
      targetHeight: 1.88,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.65,
      cameraHeight: 1.62,
      lookAtY: 0.82,
      fov: 35,
      contactShadowRadius: 0.86,
    },
    guardian: {
      targetHeight: 2.08,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 6.10,
      cameraHeight: 1.78,
      lookAtY: 0.90,
      fov: 36,
      contactShadowRadius: 0.92,
    },
  },
  celestial_owl: {
    egg: EGG_FRAMING,
    hatchling: {
      targetHeight: 1.68,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.15,
      cameraHeight: 1.48,
      lookAtY: 0.76,
      fov: 35,
      contactShadowRadius: 0.76,
    },
    scholar: {
      targetHeight: 1.88,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.45,
      cameraHeight: 1.60,
      lookAtY: 0.84,
      fov: 35,
      contactShadowRadius: 0.78,
    },
    guardian: {
      targetHeight: 2.08,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.95,
      cameraHeight: 1.76,
      lookAtY: 0.92,
      fov: 36,
      contactShadowRadius: 0.84,
    },
  },
  dark_emperor_dragon: {
    egg: {
      targetHeight: 1.48,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.1,
      cameraHeight: 1.42,
      lookAtY: 0.72,
      fov: 35,
      contactShadowRadius: 0.82,
    },
    hatchling: {
      targetHeight: 1.68,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.4,
      cameraHeight: 1.54,
      lookAtY: 0.80,
      fov: 35,
      contactShadowRadius: 0.88,
    },
    scholar: {
      targetHeight: 1.88,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 5.75,
      cameraHeight: 1.68,
      lookAtY: 0.88,
      fov: 35,
      contactShadowRadius: 0.94,
    },
    guardian: {
      targetHeight: 2.08,
      groundOffsetY: 0,
      facingYaw: 0,
      cameraDistance: 6.1,
      cameraHeight: 1.80,
      lookAtY: 0.96,
      fov: 36,
      contactShadowRadius: 1.02,
    },
  },
};

export function getPet3DFramingSpec(species: PetSpecies, stage: PetStage): Pet3DFramingSpec {
  return PET_3D_FRAMING[species][stage];
}

export const PET_TIER_SCALE_MULTIPLIER: readonly number[] = [
  0.96, 1.02, 0.96, 1.02, 0.97, 1.03, 0.97, 1.01, 1.05,
];

export function getTierScaleMultiplier(tierIndex: number): number {
  const idx = Math.max(0, Math.min(PET_TIER_SCALE_MULTIPLIER.length - 1, Math.floor(tierIndex)));
  return PET_TIER_SCALE_MULTIPLIER[idx] ?? 1.0;
}

export const PET_3D_DEFAULT_CLIP_MAP: Record<PetClipAction, readonly string[]> = {
  idle: ["idle", "stand", "breath", "breathe", "loop"],
  pet: ["pet", "happy", "love", "nuzzle", "greet", "wave"],
  play: ["play", "jump", "hop", "dance", "spin", "fly", "trick"],
  eat: ["eat", "feed", "bite", "chew", "pet", "happy"],
  sleep: ["sleep", "rest", "nap", "doze", "idle"],
  evolve: ["evolve", "celebrate", "roar", "victory", "play", "jump", "happy"],
};

export interface Pet3DLightingPalette {
  keyHex: number;
  rimHex: number;
  fillHex: number;
  pedestalHex: number;
  glowHex: number;
  ringHex: number;
}

export const PET_SPECIES_3D_LIGHTING: Record<PetSpecies, Pet3DLightingPalette> = {
  astra_fox: {
    keyHex: 0xf4f7ff,
    rimHex: 0xf2aec0,
    fillHex: 0x7c8cf8,
    pedestalHex: 0x182148,
    glowHex: 0x7c8cf8,
    ringHex: 0xe8c987,
  },
  ink_dragon: {
    keyHex: 0xf4fff9,
    rimHex: 0x67bea1,
    fillHex: 0x34d399,
    pedestalHex: 0x102725,
    glowHex: 0x34d399,
    ringHex: 0xe8cb85,
  },
  celestial_owl: {
    keyHex: 0xf4f8ff,
    rimHex: 0x9eb1ff,
    fillHex: 0x60a5fa,
    pedestalHex: 0x152042,
    glowHex: 0x60a5fa,
    ringHex: 0xe8cb85,
  },
  dark_emperor_dragon: {
    keyHex: 0xf8fafc,
    rimHex: 0xf43f5e,
    fillHex: 0x9f1239,
    pedestalHex: 0x140d18,
    glowHex: 0xe11d48,
    ringHex: 0xe8cb85,
  },
};

export interface PetSpeciesVisual {
  aura: string;
  ring: string;
  rim: string;
  glow: string;
  mote: string;
}

export const PET_SPECIES_VISUAL: Record<PetSpecies, PetSpeciesVisual> = {
  astra_fox: {
    aura: "#7C8CF8",
    ring: "#E8C987",
    rim: "#F2AEC0",
    glow: "rgba(124, 140, 248, 0.34)",
    mote: "#E9D5FF",
  },
  ink_dragon: {
    aura: "#34D399",
    ring: "#E8CB85",
    rim: "#67BEA1",
    glow: "rgba(52, 211, 153, 0.30)",
    mote: "#A7F3D0",
  },
  celestial_owl: {
    aura: "#60A5FA",
    ring: "#E8CB85",
    rim: "#9EB1FF",
    glow: "rgba(96, 165, 250, 0.32)",
    mote: "#DBEAFE",
  },
  dark_emperor_dragon: {
    aura: "#E11D48",
    ring: "#E8CB85",
    rim: "#F43F5E",
    glow: "rgba(225, 29, 72, 0.34)",
    mote: "#FDA4AF",
  },
};

export interface EvolutionVisualMeta {
  ringCount: 0 | 1 | 2 | 3;
  auraOpacity: number;
  moteCount: number;
  mythic: boolean;
}

export function getEvolutionVisualMeta(tierIndex: number): EvolutionVisualMeta {
  if (tierIndex <= 0) {
    return { ringCount: 0, auraOpacity: 0.48, moteCount: 3, mythic: false };
  }
  if (tierIndex <= 2) {
    return { ringCount: 1, auraOpacity: 0.64, moteCount: 4, mythic: false };
  }
  if (tierIndex <= 5) {
    return { ringCount: 2, auraOpacity: 0.8, moteCount: 6, mythic: false };
  }
  if (tierIndex < 8) {
    return { ringCount: 2, auraOpacity: 0.9, moteCount: 7, mythic: false };
  }
  return { ringCount: 3, auraOpacity: 1, moteCount: 8, mythic: true };
}
