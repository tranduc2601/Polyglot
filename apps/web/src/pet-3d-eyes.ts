import type { PetSpecies, PetStage } from "../../../packages/contracts/pet.js";

export type Vec3Tuple = readonly [number, number, number];

export interface Pet3DEyeAnchor {
  pos: Vec3Tuple;
  normal: Vec3Tuple;
}

export interface Pet3DEyeSpec {
  left: Pet3DEyeAnchor;
  right: Pet3DEyeAnchor;
  radius: number;
  irisHex: number;
}

export const PET_SPECIES_EYE_IRIS_HEX: Record<PetSpecies, number> = {
  astra_fox: 0x38bdf8,
  ink_dragon: 0x34d399,
  celestial_owl: 0x7dd3fc,
  dark_emperor_dragon: 0xe11d48,
};

/**
 * Calibrated local normalized coordinates (height = PET_MODEL_HEIGHT_BY_STAGE[stage], minY = 0)
 * measured via Chrome Three.js raycasting across all 9 hatched glTF 2.0 companion models.
 */
export const PET_3D_EYE_SPECS: Readonly<Record<string, Pet3DEyeSpec>> = {
  "astra_fox-hatchling": {
    left: { pos: [-0.125, 1.174, 0.3721], normal: [-0.1323, 0.0987, 0.9863] },
    right: { pos: [0.135, 1.174, 0.3244], normal: [0.22, -0.08, 0.9722] },
    radius: 0.068,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.astra_fox,
  },
  "astra_fox-scholar": {
    left: { pos: [-0.15, 1.318, 0.4904], normal: [-0.0486, 0.0795, 0.9956] },
    right: { pos: [0.138, 1.318, 0.4918], normal: [0.0297, 0.1326, 0.9907] },
    radius: 0.064,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.astra_fox,
  },
  "astra_fox-guardian": {
    left: { pos: [-0.145, 1.418, 0.4822], normal: [-0.0725, -0.0823, 0.994] },
    right: { pos: [0.15, 1.418, 0.4777], normal: [-0.0482, -0.0693, 0.9964] },
    radius: 0.068,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.astra_fox,
  },
  "ink_dragon-hatchling": {
    left: { pos: [-0.1472, 1.2126, 0.3581], normal: [-0.0285, 0.229, 0.973] },
    right: { pos: [0.1339, 1.2125, 0.3512], normal: [0.0422, 0.1541, 0.9871] },
    radius: 0.064,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.ink_dragon,
  },
  "ink_dragon-scholar": {
    left: { pos: [-0.148, 1.396, 0.3179], normal: [-0.4328, 0.0082, 0.9014] },
    right: { pos: [0.082, 1.4, 0.2924], normal: [0.2474, -0.0748, 0.966] },
    radius: 0.044,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.ink_dragon,
  },
  "ink_dragon-guardian": {
    left: { pos: [-0.012, 1.644, 0.3281], normal: [-0.4095, 0.1812, 0.8941] },
    right: { pos: [0.102, 1.642, 0.4149], normal: [0.2337, 0.1644, 0.9583] },
    radius: 0.042,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.ink_dragon,
  },
  "celestial_owl-hatchling": {
    left: { pos: [-0.131, 1.213, 0.2131], normal: [-0.4154, 0.2479, 0.8752] },
    right: { pos: [0.108, 1.21, 0.2181], normal: [0.282, 0.085, 0.9557] },
    radius: 0.056,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.celestial_owl,
  },
  "celestial_owl-scholar": {
    left: { pos: [-0.132, 1.35, 0.3533], normal: [-0.2105, 0.024, 0.9773] },
    right: { pos: [0.128, 1.35, 0.3517], normal: [0.3609, 0.0261, 0.9322] },
    radius: 0.066,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.celestial_owl,
  },
  "celestial_owl-guardian": {
    left: { pos: [-0.142, 1.614, 0.2174], normal: [-0.1001, -0.1658, 0.9811] },
    right: { pos: [0.068, 1.612, 0.1972], normal: [0.4527, -0.1182, 0.8838] },
    radius: 0.043,
    irisHex: PET_SPECIES_EYE_IRIS_HEX.celestial_owl,
  },
};

export function getPet3DEyeSpec(species: PetSpecies, stage: PetStage): Pet3DEyeSpec | null {
  if (stage === "egg") return null;
  return PET_3D_EYE_SPECS[`${species}-${stage}`] ?? null;
}
