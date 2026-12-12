/**
 * Polyglot Platform - Whole-Interface 3D Spatial Motion Orchestrator
 * Coordinates viewport-wide 3D perspective, velocity-based pitch/skew on scroll,
 * global holographic cursor diorama tilting, and click impulse shockwaves across
 * the entire UI in Cinematic 3D mode.
 *
 * Zero-overhead in Basic mode (all listeners detached, styles reset).
 */

import { spatialAudio } from "./spatial-audio.js";

let isRunning = false;
let motionQuery: MediaQueryList | null = null;
let refreshEnvironment: (() => void) | null = null;
const rippleTimers = new Set<ReturnType<typeof setTimeout>>();

let onClickHandler: ((e: MouseEvent) => void) | null = null;

function createShockwaveRing(clientX: number, clientY: number) {
  const ripple = document.createElement("div");
  ripple.className = "spatial-shockwave-ring";
  ripple.style.left = `${clientX}px`;
  ripple.style.top = `${clientY}px`;
  ripple.setAttribute("aria-hidden", "true");
  document.body.appendChild(ripple);

  const timer = setTimeout(() => {
    ripple.remove();
    rippleTimers.delete(timer);
  }, 650);
  rippleTimers.add(timer);
}

function triggerSpatialClickImpulse(e: MouseEvent) {
  if (!isRunning || document.hidden || motionQuery?.matches) return;
  spatialAudio.playClickSound();
  spatialAudio.playShockwaveSound();
  createShockwaveRing(e.clientX, e.clientY);
}

export function initSpatialOrchestrator(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  destroySpatialOrchestrator();
  isRunning = true;
  spatialAudio.activate();
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  refreshEnvironment = () => {
    if (motionQuery?.matches || document.hidden) {
      rippleTimers.forEach(clearTimeout);
      rippleTimers.clear();
      document.querySelectorAll(".spatial-shockwave-ring").forEach((node) => node.remove());
    }
  };
  motionQuery.addEventListener("change", refreshEnvironment);
  document.addEventListener("visibilitychange", refreshEnvironment);

  onClickHandler = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (
      target.closest(
        "[data-spatial-audio-handled], .tone-audition-pill, input, textarea, select, [contenteditable]",
      )
    ) {
      return;
    }
    if (
      target.closest("button") ||
      target.closest("a") ||
      target.closest(".card") ||
      target.closest(".course-card") ||
      target.closest(".nav-item") ||
      target.closest(".picker-control")
    ) {
      triggerSpatialClickImpulse(e);
    }
  };
  window.addEventListener("click", onClickHandler, { passive: true });

  return destroySpatialOrchestrator;
}

export function destroySpatialOrchestrator() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  isRunning = false;
  spatialAudio.dispose();
  if (refreshEnvironment) {
    motionQuery?.removeEventListener("change", refreshEnvironment);
    document.removeEventListener("visibilitychange", refreshEnvironment);
  }
  motionQuery = null;
  refreshEnvironment = null;
  rippleTimers.forEach(clearTimeout);
  rippleTimers.clear();

  if (onClickHandler) {
    window.removeEventListener("click", onClickHandler);
    onClickHandler = null;
  }

  const shockwaves = document.querySelectorAll(".spatial-shockwave-ring");
  for (const s of Array.from(shockwaves)) {
    s.remove();
  }

  const root = document.documentElement;
  for (const prop of [
    "--viewport-tilt-x",
    "--viewport-tilt-y",
    "--scroll-velocity",
    "--scroll-pitch",
    "--scroll-skew",
    "--scroll-compression",
    "--mouse-px-x",
    "--mouse-px-y",
    "--last-click-x",
    "--last-click-y",
  ]) {
    root.style.removeProperty(prop);
  }
  const workspace = document.querySelector(".workspace");
  if (workspace) workspace.classList.remove("spatial-recoil");
}
