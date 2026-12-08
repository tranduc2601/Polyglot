import "./cinematic.css";
import {
  initSmoothScroll,
  destroySmoothScroll,
  scrollToTopImmediate,
} from "./smooth-scroll.js";
import { initSpatialTilt, destroySpatialTilt } from "./spatial-tilt.js";
import {
  initSpatialOrchestrator,
  destroySpatialOrchestrator,
} from "./spatial-orchestrator.js";
import { initLiquidGlass, destroyLiquidGlass } from "./liquid-glass.js";

export function startCinematicRuntime(options: {
  interactive: boolean;
  glass?: boolean;
  smoothScroll?: boolean;
}): () => void {
  const manageSmoothScroll = options.smoothScroll !== false;
  const cleanupGlass =
    options.glass !== false
      ? initLiquidGlass()
      : () => {
          destroyLiquidGlass();
        };
  if (!options.interactive) {
    if (manageSmoothScroll) destroySmoothScroll();
    destroySpatialTilt();
    destroySpatialOrchestrator();
    return () => {
      cleanupGlass();
    };
  }
  const cleanupScroll = manageSmoothScroll ? initSmoothScroll() : () => {};
  const cleanupTilt = initSpatialTilt();
  const cleanupOrchestrator = initSpatialOrchestrator();
  return () => {
    cleanupGlass();
    cleanupScroll();
    cleanupTilt();
    cleanupOrchestrator();
  };
}

export function stopCinematicRuntime(options: { smoothScroll?: boolean } = {}) {
  destroyLiquidGlass();
  if (options.smoothScroll !== false) destroySmoothScroll();
  destroySpatialTilt();
  destroySpatialOrchestrator();
}

export function scrollCinematicTop() {
  scrollToTopImmediate();
}
