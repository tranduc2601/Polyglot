import type { PetMood, PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { PET_MODEL_HEIGHT_BY_STAGE } from "./pet-assets.js";

export type Pet3DAction =
  | "idle"
  | "petted"
  | "happy_spin"
  | "play_trick"
  | "eating"
  | "evolving"
  | "egg_wobble";

export interface PetDeformUniformValues {
  uTime: number;
  uBreathAmp: number;
  uBreathRate: number;
  uHeadYaw: number;
  uHeadPitch: number;
  uSwayX: number;
  uSwayZ: number;
  uDroop: number;
  uHeight: number;
  uIsEgg: number;
  uExcitement: number;
  uCrackGlow: number;
}

export interface PetMotionTransform {
  posY: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  action: Pet3DAction;
}

export interface PetMotionInit {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  tierIndex: number;
}

export interface PetMotionController {
  setState(next: PetMotionInit): void;
  setCursorNdc(nx: number, ny: number, active: boolean): void;
  triggerPet(): { action: Pet3DAction; comboCount: number };
  triggerPlayTrick(): Pet3DAction;
  triggerFeed(): void;
  triggerEvolve(): void;
  step(
    deltaSeconds: number,
    reducedMotion: boolean,
  ): { transform: PetMotionTransform; uniforms: PetDeformUniformValues };
}

interface Spring1D {
  value: number;
  vel: number;
}

const ACTION_DURATIONS: Record<Pet3DAction, number> = {
  idle: 0,
  petted: 0.78,
  happy_spin: 1.25,
  play_trick: 1.45,
  eating: 1.2,
  evolving: 1.6,
  egg_wobble: 0.9,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function stepSpring(
  spring: Spring1D,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): number {
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
  if (safeDt <= 0) return spring.value;
  const substeps = Math.max(1, Math.ceil(safeDt / 0.016));
  const h = safeDt / substeps;
  for (let i = 0; i < substeps; i++) {
    const acc = stiffness * (target - spring.value) - damping * spring.vel;
    spring.vel += acc * h;
    spring.value += spring.vel * h;
  }
  return spring.value;
}

function moodProfile(mood: PetMood): {
  breathAmp: number;
  breathRate: number;
  droop: number;
  bobAmp: number;
} {
  switch (mood) {
    case "thriving":
      return { breathAmp: 0.036, breathRate: 2.6, droop: 0.0, bobAmp: 0.022 };
    case "hungry":
      return { breathAmp: 0.024, breathRate: 2.1, droop: 0.14, bobAmp: 0.008 };
    case "sleepy":
      return { breathAmp: 0.018, breathRate: 1.15, droop: 0.24, bobAmp: 0.004 };
    default:
      return { breathAmp: 0.028, breathRate: 1.9, droop: 0.02, bobAmp: 0.012 };
  }
}

export function createPetMotionController(init: PetMotionInit): PetMotionController {
  let state: PetMotionInit = { ...init };
  let simTime = 0;
  let headYaw = 0;
  let headPitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;

  let action: Pet3DAction = "idle";
  let actionElapsed = 0;

  let tapCombo = 0;
  let lastTapAt = -10;
  let excitement = 0;

  const scaleSpring: Spring1D = { value: 1.0, vel: 0 };
  const hopSpring: Spring1D = { value: 0.0, vel: 0 };
  const yawSpring: Spring1D = { value: 0.0, vel: 0 };
  const rollSpring: Spring1D = { value: 0.0, vel: 0 };
  const pitchSpring: Spring1D = { value: 0.0, vel: 0 };

  const startAction = (nextAction: Pet3DAction, exciteLevel: number) => {
    action = nextAction;
    actionElapsed = 0;
    excitement = Math.max(excitement, exciteLevel);
  };

  return {
    setState(next: PetMotionInit) {
      state = { ...next };
    },

    setCursorNdc(nx: number, ny: number, active: boolean) {
      if (!active) {
        targetYaw = 0;
        targetPitch = 0;
        return;
      }
      targetYaw = clamp((Number.isFinite(nx) ? nx : 0) * 0.42, -0.45, 0.45);
      targetPitch = clamp((Number.isFinite(ny) ? ny : 0) * 0.26, -0.28, 0.28);
    },

    triggerPet() {
      if (simTime - lastTapAt <= 1.4) {
        tapCombo = Math.min(3, tapCombo + 1);
      } else {
        tapCombo = 1;
      }
      lastTapAt = simTime;

      if (state.stage === "egg") {
        startAction("egg_wobble", 0.72);
        rollSpring.vel += (tapCombo % 2 === 0 ? -1 : 1) * 2.8;
        hopSpring.vel += 1.4;
        scaleSpring.vel -= 1.5;
        return { action: "egg_wobble", comboCount: tapCombo };
      }

      if (tapCombo >= 3 || (action === "happy_spin" && actionElapsed < ACTION_DURATIONS.happy_spin * 0.75)) {
        tapCombo = 0;
        if (action !== "happy_spin") {
          startAction("happy_spin", 1.0);
        }
        hopSpring.vel += 2.6;
        scaleSpring.vel += 1.9;
        yawSpring.vel += 6.5;
        return { action: "happy_spin", comboCount: 3 };
      }

      startAction("petted", 0.82);
      scaleSpring.vel -= 3.0;
      hopSpring.vel += 2.2;
      rollSpring.vel += 2.6;
      yawSpring.vel += 3.2;
      pitchSpring.vel -= 1.8;
      return { action: "petted", comboCount: tapCombo };
    },

    triggerPlayTrick() {
      startAction("play_trick", 0.95);
      if (state.stage === "egg") {
        hopSpring.vel += 2.4;
        rollSpring.vel += 4.2;
        scaleSpring.vel -= 1.8;
      } else if (state.species === "astra_fox") {
        scaleSpring.vel -= 2.8;
        hopSpring.vel += 3.6;
        yawSpring.vel += 8.5;
      } else if (state.species === "ink_dragon" || state.species === "dark_emperor_dragon") {
        hopSpring.vel += 2.9;
        yawSpring.vel += 6.2;
        scaleSpring.vel += 1.5;
      } else {
        // celestial_owl hover flutter
        hopSpring.vel += 3.2;
        rollSpring.vel += 2.6;
        yawSpring.vel += 6.8;
      }
      return "play_trick";
    },

    triggerFeed() {
      startAction("eating", 1.0);
      scaleSpring.vel -= 3.2;
      hopSpring.vel += 2.8;
      yawSpring.vel += 4.8;
      excitement = 1.0;
    },

    triggerEvolve() {
      startAction("evolving", 1.0);
      scaleSpring.value = 0.84;
      scaleSpring.vel = 2.6;
      hopSpring.vel += 1.5;
      yawSpring.vel += 7.2;
      excitement = 1.0;
    },

    step(deltaSeconds: number, reducedMotion: boolean) {
      const dt = clamp(Number.isFinite(deltaSeconds) ? deltaSeconds : 0, 0, 0.08);
      const isEgg = state.stage === "egg";
      const height = PET_MODEL_HEIGHT_BY_STAGE[state.stage];
      const profile = moodProfile(state.mood);

      if (!reducedMotion) {
        simTime += dt;
        const lookAlpha = 1 - Math.exp(-9.0 * dt);
        headYaw += (targetYaw - headYaw) * lookAlpha;
        headPitch += (targetPitch - headPitch) * lookAlpha;
      } else {
        headYaw = targetYaw * 0.5;
        headPitch = targetPitch * 0.5;
      }

      if (action !== "idle") {
        actionElapsed += dt;
        if (actionElapsed >= ACTION_DURATIONS[action]) {
          // Wrap completed 360° spins into [-PI, PI] so settling back to 0° never rewinds backwards
          if (Math.abs(yawSpring.value) > Math.PI) {
            const wrapped = ((yawSpring.value + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
            yawSpring.value = wrapped;
            yawSpring.vel *= 0.2;
          }
          action = "idle";
          actionElapsed = 0;
        }
      }

      excitement = Math.max(0, excitement - dt * 0.65);

      let extraHopTarget = 0;
      let extraYawTarget = 0;
      let extraRollTarget = 0;
      let extraPitchTarget = 0;
      let scaleTarget = 1.0;

      if (!reducedMotion) {
        const idleBob = Math.sin(simTime * profile.breathRate) * profile.bobAmp;
        extraHopTarget = Math.max(0, idleBob);
        scaleTarget = 1.0 + Math.sin(simTime * profile.breathRate) * profile.breathAmp * 0.35;
        if (isEgg) {
          extraRollTarget = Math.sin(simTime * 1.45) * (state.tierIndex >= 1 ? 0.048 : 0.024);
          extraHopTarget += Math.pow(Math.max(0, Math.sin(simTime * 0.9)), 18) * 0.025;
        } else {
          // Organic curious tilts, warm micro-glances, and playful hop beats while idle
          const sleepyFactor = state.mood === "sleepy" ? 0.35 : 1.0;
          extraRollTarget =
            Math.sin(simTime * 0.85) * 0.062 * sleepyFactor +
            Math.sin(simTime * 2.1) * 0.018 * sleepyFactor;
          extraYawTarget = Math.sin(simTime * 0.56) * 0.09 * sleepyFactor;
          extraPitchTarget = Math.sin(simTime * 1.12) * 0.03 * sleepyFactor;
          if (state.mood === "thriving" || state.mood === "content") {
            const happyPulse = Math.pow(Math.max(0, Math.sin(simTime * 0.72)), 14);
            extraHopTarget += happyPulse * (state.mood === "thriving" ? 0.075 : 0.042);
            scaleTarget += happyPulse * 0.035;
          }
        }

        if (action === "petted") {
          const p = actionElapsed / ACTION_DURATIONS.petted;
          const arc = Math.sin(p * Math.PI);
          extraHopTarget += arc * 0.18;
          extraRollTarget = arc * 0.24;
          extraPitchTarget = -0.18 * arc;
          extraYawTarget = arc * 0.36;
          scaleTarget = 1.0 + Math.sin(p * Math.PI * 2) * 0.09;
        } else if (action === "eating") {
          const p = actionElapsed / ACTION_DURATIONS.eating;
          scaleTarget = 1.0 + Math.sin(actionElapsed * 22) * 0.075 * (1 - p);
          extraHopTarget += Math.abs(Math.sin(p * Math.PI * 2)) * 0.14;
          extraPitchTarget = -0.14 * Math.sin(actionElapsed * 18) * (1 - p);
        } else if (action === "happy_spin") {
          const p = actionElapsed / ACTION_DURATIONS.happy_spin;
          extraYawTarget = p * Math.PI * 2;
          extraHopTarget += Math.sin(p * Math.PI) * 0.24;
        } else if (action === "play_trick") {
          const p = actionElapsed / ACTION_DURATIONS.play_trick;
          if (state.species === "ink_dragon" && !isEgg) {
            extraHopTarget += Math.sin(p * Math.PI) * 0.28;
            extraYawTarget = p * Math.PI * 2;
            extraPitchTarget = -0.12 * Math.sin(p * Math.PI * 2);
          } else if (state.species === "celestial_owl" && !isEgg) {
            extraHopTarget += Math.sin(p * Math.PI) * 0.22;
            extraRollTarget = Math.sin(p * Math.PI * 4) * 0.14;
            extraYawTarget = p * Math.PI * 2;
          } else {
            extraHopTarget += Math.sin(p * Math.PI) * 0.19;
            extraRollTarget = Math.sin(p * Math.PI * 5) * 0.16 * (1 - p);
            extraYawTarget = isEgg ? 0 : p * Math.PI * 2;
          }
        } else if (action === "egg_wobble") {
          const p = actionElapsed / ACTION_DURATIONS.egg_wobble;
          extraRollTarget = Math.sin(actionElapsed * 16) * 0.22 * (1 - p);
          extraPitchTarget = Math.cos(actionElapsed * 13) * 0.08 * (1 - p);
        } else if (action === "evolving") {
          const p = actionElapsed / ACTION_DURATIONS.evolving;
          extraHopTarget += Math.sin(p * Math.PI) * 0.13;
          extraYawTarget = p * Math.PI * 2;
        }
      }

      const posY = reducedMotion
        ? 0
        : Math.max(0, stepSpring(hopSpring, extraHopTarget, 175, 17, dt));
      const scaleYRaw = reducedMotion
        ? 1.0
        : stepSpring(scaleSpring, scaleTarget, 220, 18, dt);
      const scaleY = clamp(scaleYRaw, 0.72, 1.34);
      const scaleXZ = 1 / Math.sqrt(scaleY);

      const rotY = reducedMotion
        ? 0
        : stepSpring(yawSpring, extraYawTarget, 140, 15, dt);
      const rotZ = reducedMotion
        ? 0
        : stepSpring(rollSpring, extraRollTarget, 190, 14, dt);
      const rotX = reducedMotion
        ? 0
        : stepSpring(pitchSpring, extraPitchTarget, 175, 16, dt);

      // Snap near zero if idle after spin to avoid wrapping jump on next idle
      if (action === "idle" && Math.abs(yawSpring.value) > Math.PI * 1.5 && Math.abs(yawSpring.vel) < 0.1) {
        yawSpring.value = yawSpring.value % (Math.PI * 2);
        if (yawSpring.value > Math.PI) yawSpring.value -= Math.PI * 2;
      }

      const crackGlow =
        isEgg
          ? state.tierIndex >= 1
            ? 0.85
            : 0.08 + excitement * 0.25
          : 0;

      return {
        transform: {
          posY,
          scaleX: scaleXZ,
          scaleY,
          scaleZ: scaleXZ,
          rotX,
          rotY,
          rotZ,
          action,
        },
        uniforms: {
          uTime: simTime,
          uBreathAmp: reducedMotion ? 0 : profile.breathAmp,
          uBreathRate: profile.breathRate,
          uHeadYaw: isEgg ? 0 : headYaw,
          uHeadPitch: isEgg ? 0 : headPitch,
          uSwayX: reducedMotion ? 0 : Math.sin(simTime * 1.8) * 0.02 + rotZ * 0.25,
          uSwayZ: reducedMotion ? 0 : Math.cos(simTime * 1.45) * 0.015 + rotX * 0.2,
          uDroop: profile.droop,
          uHeight: height,
          uIsEgg: isEgg ? 1 : 0,
          uExcitement: reducedMotion ? 0 : excitement,
          uCrackGlow: crackGlow,
        },
      };
    },
  };
}
