/**
 * Polyglot Platform - Spatial 3D Tilt & Specular Physics Engine
 * Provides interactive 3D perspective tilt, parallax layering, and
 * dynamic cursor-following specular glare across cards in Cinematic mode.
 * Zero-overhead in Basic mode (listeners detached, styles reset).
 */

export interface TiltOptions {
  maxTilt?: number; // Maximum rotation in degrees (default: 8)
  perspective?: number; // Perspective distance in px (default: 1000)
  scale?: number; // Slight zoom on hover (default: 1.015)
  speed?: number; // Transition speed in ms (default: 400)
  glare?: boolean; // Enable specular glare highlight (default: true)
  maxGlare?: number; // Maximum glare opacity (default: 0.25)
}

const CARD_SELECTORS = [
  ".card",
  ".course-card",
  ".stat-card",
  ".tutor-card",
  ".spatial-tilt-card",
  ".calendar-card",
  ".continue-card",
  ".review-card",
].join(", ");

const MAX_TILT = 2.6;
const PERSPECTIVE = 1000;
const HOVER_SCALE = 1.008;

let initialized = false;
let motionQuery: MediaQueryList | null = null;
let pointerQuery: MediaQueryList | null = null;
let currentCard: HTMLElement | null = null;
let cachedRect: DOMRect | null = null;
let rafId: number | null = null;
let cleanListeners: (() => void) | null = null;

function resetCard(card: HTMLElement | null) {
  if (!card) return;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  card.style.transition = "transform 360ms cubic-bezier(0.16, 1, 0.3, 1)";
  card.style.transform = `perspective(${PERSPECTIVE}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
}

function findEligibleCard(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  if (target.closest(".study-focus, .exam-focus")) return null;
  const card = target.closest<HTMLElement>(CARD_SELECTORS);
  if (
    !card ||
    card.hasAttribute("data-liquid-glass-active") ||
    card.hasAttribute("data-no-tilt") ||
    card.matches("details, form, .pet-stage-card, .mock-exam-workspace") ||
    card.closest("[data-liquid-glass-active], [data-no-tilt], details, form, .study-focus, .exam-focus") ||
    card.classList.contains("flip-card-3d") ||
    card.classList.contains("course-row") ||
    card.classList.contains("nav-item") ||
    card.closest(".flip-card-3d") ||
    card.querySelector("input, textarea, select, canvas, audio, video, details, [role='tablist']") !== null
  ) {
    return null;
  }
  const rect = card.getBoundingClientRect();
  if (rect.height > 440) {
    return null;
  }
  const active = document.activeElement;
  if (
    active &&
    card.contains(active) &&
    active.matches("input, textarea, select, [contenteditable]")
  ) {
    return null;
  }
  return card;
}

export function initSpatialTilt(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }
  destroySpatialTilt();
  initialized = true;
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  const canTilt = () =>
    initialized &&
    !document.hidden &&
    !motionQuery?.matches &&
    Boolean(pointerQuery?.matches);

  const onPointerOver = (e: PointerEvent) => {
    if (!canTilt() || e.pointerType !== "mouse") return;
    const next = findEligibleCard(e.target);
    if (next === currentCard) return;
    resetCard(currentCard);
    currentCard = next;
    if (!next) {
      cachedRect = null;
      return;
    }
    cachedRect = next.getBoundingClientRect();
    next.style.transformStyle = "preserve-3d";
    next.style.transition = "transform 160ms cubic-bezier(0.16, 1, 0.3, 1)";
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!canTilt() || e.pointerType !== "mouse" || !currentCard) return;
    const card = currentCard;
    if (
      card.hasAttribute("data-liquid-glass-active") ||
      card.closest(".study-focus, .exam-focus")
    ) {
      resetCard(card);
      currentCard = null;
      cachedRect = null;
      return;
    }
    if (!cachedRect) cachedRect = card.getBoundingClientRect();
    const rect = cachedRect;
    if (rect.width === 0 || rect.height === 0) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pctX = Math.max(-1, Math.min(1, (x / rect.width - 0.5) * 2));
    const pctY = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2));
    const tiltX = -pctY * MAX_TILT;
    const tiltY = pctX * MAX_TILT;

    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (!canTilt() || currentCard !== card) return;
      card.style.transform = `perspective(${PERSPECTIVE}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(${HOVER_SCALE}, ${HOVER_SCALE}, ${HOVER_SCALE})`;
    });
  };

  const onPointerOut = (e: PointerEvent) => {
    if (!currentCard) return;
    const related = e.relatedTarget as Node | null;
    if (related && currentCard.contains(related)) return;
    resetCard(currentCard);
    currentCard = null;
    cachedRect = null;
  };

  const invalidateRect = () => {
    cachedRect = null;
  };
  const refreshEnv = () => {
    if (!canTilt()) {
      resetCard(currentCard);
      currentCard = null;
      cachedRect = null;
    }
  };

  document.addEventListener("pointerover", onPointerOver, { passive: true });
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerout", onPointerOut, { passive: true });
  window.addEventListener("scroll", invalidateRect, { passive: true });
  window.addEventListener("resize", invalidateRect, { passive: true });
  motionQuery.addEventListener("change", refreshEnv);
  pointerQuery.addEventListener("change", refreshEnv);
  document.addEventListener("visibilitychange", refreshEnv);

  cleanListeners = () => {
    document.removeEventListener("pointerover", onPointerOver);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerout", onPointerOut);
    window.removeEventListener("scroll", invalidateRect);
    window.removeEventListener("resize", invalidateRect);
    motionQuery?.removeEventListener("change", refreshEnv);
    pointerQuery?.removeEventListener("change", refreshEnv);
    document.removeEventListener("visibilitychange", refreshEnv);
  };

  return destroySpatialTilt;
}

export function destroySpatialTilt() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  initialized = false;
  cleanListeners?.();
  cleanListeners = null;
  motionQuery = null;
  pointerQuery = null;
  resetCard(currentCard);
  currentCard = null;
  cachedRect = null;

  for (const card of Array.from(document.querySelectorAll<HTMLElement>(CARD_SELECTORS))) {
    card.style.transform = "";
    card.style.transformStyle = "";
    card.style.transition = "";
  }
  for (const glare of Array.from(document.querySelectorAll(".spatial-glare-overlay"))) {
    glare.remove();
  }
}
