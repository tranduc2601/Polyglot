import type { PetSpecies, PetStage } from "../../../packages/contracts/pet.js";

export type PetVisualMode = "2d" | "3d";

export interface PetAssetPaths {
  webp: string;
  png: string;
}

export function getPetAssetPaths(
  mode: PetVisualMode,
  species: PetSpecies,
  stage: PetStage,
): PetAssetPaths {
  const base = `/pets/${mode}/${species}-${stage}`;
  return {
    webp: `${base}.webp`,
    png: `${base}.png`,
  };
}

export function getPetModelPath(species: PetSpecies, stage: PetStage): string {
  return `/pets/models/${species}-${stage}.glb`;
}

export const PET_MODEL_HEIGHT_BY_STAGE: Record<PetStage, number> = {
  egg: 1.48,
  hatchling: 1.68,
  scholar: 1.88,
  guardian: 2.08,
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
