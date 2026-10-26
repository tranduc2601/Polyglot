/**
 * Polyglot Platform - Whole-Interface 3D Spatial Motion Orchestrator
 * Coordinates viewport-wide 3D perspective, velocity-based pitch/skew on scroll,
 * global holographic cursor diorama tilting, and click impulse shockwaves across
 * the entire UI in Cinematic 3D mode.
 *
 * Zero-overhead in Basic mode (all listeners detached, styles reset).
 */

import { getActiveLenis } from "./smooth-scroll.js";
import { spatialAudio } from "./spatial-audio.js";

interface SpatialOrchestratorState {
  rafId: number | null;
  targetMouseX: number; // -1 to 1
  targetMouseY: number; // -1 to 1
  currentMouseX: number;
  currentMouseY: number;
  scrollVelocity: number;
  dampedVelocity: number;
  lastScrollY: number;
  isRecoyling: boolean;
  recoilTimer: ReturnType<typeof setTimeout> | null;
}

let state: SpatialOrchestratorState = {
  rafId: null,
  targetMouseX: 0,
  targetMouseY: 0,
  currentMouseX: 0,
  currentMouseY: 0,
  scrollVelocity: 0,
  dampedVelocity: 0,
  lastScrollY: 0,
  isRecoyling: false,
  recoilTimer: null,
};

let isRunning = false;
let motionQuery: MediaQueryList | null = null;
let refreshEnvironment: (() => void) | null = null;
let removeLenisScroll: (() => void) | null = null;
let recoilFrame: number | null = null;
let lastFrameTime = 0;
const rippleTimers = new Set<ReturnType<typeof setTimeout>>();

// Event handlers
let onMouseMoveHandler: ((e: MouseEvent) => void) | null = null;
let onClickHandler: ((e: MouseEvent) => void) | null = null;
let onScrollHandler: (() => void) | null = null;

function applyViewport3DStyles(time: number) {
  state.rafId = null;
  if (!isRunning || document.hidden || motionQuery?.matches) return;
  const dt = Math.min((time - (lastFrameTime || time - 16.67)) / 1000, 0.05);
  lastFrameTime = time;

  const dx = state.targetMouseX - state.currentMouseX;
  const dy = state.targetMouseY - state.currentMouseY;
  const dv = state.scrollVelocity - state.dampedVelocity;

  // If movements are negligible, stop loop to save CPU/GPU and prevent freezing
  if (
    Math.abs(dx) < 0.0005 &&
    Math.abs(dy) < 0.0005 &&
    Math.abs(dv) < 0.01 &&
    Math.abs(state.scrollVelocity) < 0.01
  ) {
    state.rafId = null;
    return;
  }

  state.currentMouseX += dx * (1 - Math.exp(-5 * dt));
  state.currentMouseY += dy * (1 - Math.exp(-5 * dt));
  state.dampedVelocity += dv * (1 - Math.exp(-8 * dt));

  // Clamp velocity effect to reasonable limits
  const clampedVel = Math.max(-25, Math.min(25, state.dampedVelocity));

  const root = document.documentElement;

  // Global mouse position (normalized -1 to 1 and in pixels)
  root.style.setProperty("--viewport-tilt-x", (state.currentMouseY * -1.2).toFixed(2) + "deg");
  root.style.setProperty("--viewport-tilt-y", (state.currentMouseX * 1.5).toFixed(2) + "deg");

  // Scroll dynamics across the entire UI
  root.style.setProperty("--scroll-velocity", clampedVel.toFixed(1));
  root.style.setProperty("--scroll-pitch", (clampedVel * -0.04).toFixed(2) + "deg");
  root.style.setProperty("--scroll-compression", (Math.abs(clampedVel) * -0.3).toFixed(1) + "px");

  // Decay scroll velocity when user stops scrolling
  state.scrollVelocity *= Math.exp(-10 * dt);
  if (Math.abs(state.scrollVelocity) < 0.01) {
    state.scrollVelocity = 0;
  }

  state.rafId = requestAnimationFrame(applyViewport3DStyles);
}

function wakeOrchestrator() {
  if (!isRunning || document.hidden || motionQuery?.matches) return;
  if (state.rafId === null) {
    state.rafId = requestAnimationFrame(applyViewport3DStyles);
  }
}

/**
 * Trigger an interactive 3D spatial recoil and optical ripple from click coordinates
 */
function triggerSpatialClickImpulse(e: MouseEvent) {
  if (!isRunning || document.hidden || motionQuery?.matches) return;
  const root = document.documentElement;
  const workspace = document.querySelector(".workspace") as HTMLElement | null;

  // Send coordinates of click to root for ambient lighting focus
  const xPercent = ((e.clientX / window.innerWidth) * 100).toFixed(1);
  const yPercent = ((e.clientY / window.innerHeight) * 100).toFixed(1);
  root.style.setProperty("--last-click-x", `${xPercent}%`);
  root.style.setProperty("--last-click-y", `${yPercent}%`);

  // Dispatch custom spatial event for WebGL background reaction
  window.dispatchEvent(
    new CustomEvent("polyglot:spatial-impulse", {
      detail: {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
        intensity: 1.0,
      },
    }),
  );

  // Apply quick tactile recoil to the workspace asynchronously without forced reflow
  if (workspace) {
    workspace.classList.remove("spatial-recoil");
    if (recoilFrame !== null) cancelAnimationFrame(recoilFrame);
    recoilFrame = requestAnimationFrame(() => {
      recoilFrame = null;
      if (isRunning && !document.hidden && !motionQuery?.matches && workspace.isConnected) {
        workspace.classList.add("spatial-recoil");
      }
    });

    if (state.recoilTimer) clearTimeout(state.recoilTimer);
    state.recoilTimer = setTimeout(() => {
      workspace.classList.remove("spatial-recoil");
    }, 280);
  }

  // Play synthesized physical micro-haptics
  spatialAudio.playClickSound();
  spatialAudio.playShockwaveSound();

  // Create an expanding 3D shockwave ripple ring at click origin
  createShockwaveRing(e.clientX, e.clientY);
}

function createShockwaveRing(clientX: number, clientY: number) {
  const ripple = document.createElement("div");
  ripple.className = "spatial-shockwave-ring";
  ripple.style.left = `${clientX}px`;
  ripple.style.top = `${clientY}px`;
  ripple.setAttribute("aria-hidden", "true");
  document.body.appendChild(ripple);

  // Remove after animation completes
  const timer = setTimeout(() => {
    ripple.remove();
    rippleTimers.delete(timer);
  }, 650);
  rippleTimers.add(timer);
}

/**
 * Initialize Whole-Interface 3D Spatial Choreography
 */
export function initSpatialOrchestrator(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  destroySpatialOrchestrator();
  isRunning = true;
  spatialAudio.activate();
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  state.lastScrollY = window.scrollY;
  refreshEnvironment = () => {
    if (state.rafId !== null) cancelAnimationFrame(state.rafId);
    state.rafId = null;
    lastFrameTime = 0;
    if (motionQuery?.matches || document.hidden) {
      state.targetMouseX = state.currentMouseX = 0;
      state.targetMouseY = state.currentMouseY = 0;
      state.scrollVelocity = state.dampedVelocity = 0;
      for (const key of ["--viewport-tilt-x", "--viewport-tilt-y", "--scroll-pitch", "--scroll-compression", "--scroll-velocity"])
        document.documentElement.style.removeProperty(key);
    } else wakeOrchestrator();
  };
  motionQuery.addEventListener("change", refreshEnvironment);
  document.addEventListener("visibilitychange", refreshEnvironment);

  // Pointer movement listener
  onMouseMoveHandler = (e: MouseEvent) => {
    if (document.hidden || motionQuery?.matches) return;
    state.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    state.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;

    const root = document.documentElement;
    root.style.setProperty("--mouse-px-x", `${e.clientX}px`);
    root.style.setProperty("--mouse-px-y", `${e.clientY}px`);
    wakeOrchestrator();
  };
  window.addEventListener("mousemove", onMouseMoveHandler, { passive: true });

  // Whole-UI Click impulse listener
  onClickHandler = (e: MouseEvent) => {
    // Only trigger on interactive controls or content
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.closest("button") ||
        target.closest("a") ||
        target.closest(".card") ||
        target.closest(".course-card") ||
        target.closest(".nav-item") ||
        target.closest(".picker-control"))
    ) {
      triggerSpatialClickImpulse(e);
      wakeOrchestrator();
    }
  };
  window.addEventListener("click", onClickHandler, { passive: true });

  // Scroll listener (connects with Lenis if active, fallback to native scroll)
  const lenis = getActiveLenis();
  if (lenis) {
    removeLenisScroll = lenis.on("scroll", (e) => {
      if (document.hidden || motionQuery?.matches) return;
      if (typeof e.velocity === "number") {
        state.scrollVelocity = e.velocity * 1.5;
        wakeOrchestrator();
      }
    });
  } else {
    onScrollHandler = () => {
      if (document.hidden || motionQuery?.matches) return;
      const currentScrollY = window.scrollY || document.documentElement.scrollTop;
      const delta = currentScrollY - state.lastScrollY;
      state.scrollVelocity = delta * 0.8;
      state.lastScrollY = currentScrollY;
      wakeOrchestrator();
    };
    window.addEventListener("scroll", onScrollHandler, { passive: true });
  }

  // Start RAF loop for smooth interpolation
  wakeOrchestrator();

  return destroySpatialOrchestrator;
}

/**
 * Destroy and cleanly reset all 3D styles (Basic mode)
 */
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
  removeLenisScroll?.();
  removeLenisScroll = null;
  if (recoilFrame !== null) cancelAnimationFrame(recoilFrame);
  recoilFrame = null;
  rippleTimers.forEach(clearTimeout);
  rippleTimers.clear();
  lastFrameTime = 0;
  state.targetMouseX = state.currentMouseX = 0;
  state.targetMouseY = state.currentMouseY = 0;
  state.scrollVelocity = state.dampedVelocity = 0;

  if (state.rafId !== null) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }

  if (state.recoilTimer) {
    clearTimeout(state.recoilTimer);
    state.recoilTimer = null;
  }

  if (onMouseMoveHandler) {
    window.removeEventListener("mousemove", onMouseMoveHandler);
    onMouseMoveHandler = null;
  }

  if (onClickHandler) {
    window.removeEventListener("click", onClickHandler);
    onClickHandler = null;
  }

  if (onScrollHandler) {
    window.removeEventListener("scroll", onScrollHandler);
    onScrollHandler = null;
  }

  // Clean up any remaining shockwave elements
  const shockwaves = document.querySelectorAll(".spatial-shockwave-ring");
  for (const s of Array.from(shockwaves)) {
    s.remove();
  }

  // Reset CSS custom properties on root
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.style.removeProperty("--viewport-tilt-x");
    root.style.removeProperty("--viewport-tilt-y");
    root.style.removeProperty("--scroll-velocity");
    root.style.removeProperty("--scroll-pitch");
    root.style.removeProperty("--scroll-skew");
    root.style.removeProperty("--scroll-compression");
    root.style.removeProperty("--mouse-px-x");
    root.style.removeProperty("--mouse-px-y");
    root.style.removeProperty("--last-click-x");
    root.style.removeProperty("--last-click-y");

    const workspace = document.querySelector(".workspace");
    if (workspace) workspace.classList.remove("spatial-recoil");
  }
}
