import type Lenis from "lenis";

let activeLenis: Lenis | null = null;
let rafId: number | null = null;
let cleanupEnv: (() => void) | null = null;
let mountSeq = 0;

function stopRaf() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startRaf() {
  if (rafId !== null || !activeLenis || typeof document === "undefined" || document.hidden) {
    return;
  }
  const tick = (time: number) => {
    if (!activeLenis || document.hidden) {
      rafId = null;
      return;
    }
    activeLenis.raf(time);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

export function initSmoothScroll(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motionQuery.matches) {
    destroySmoothScroll();
    return () => {};
  }

  destroySmoothScroll();
  const token = ++mountSeq;

  void import("lenis")
    .then(({ default: LenisCtor }) => {
      if (token !== mountSeq || motionQuery.matches) return;
      activeLenis = new LenisCtor({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        allowNestedScroll: true,
        naiveDimensions: true,
        touchMultiplier: 1.75,
        wheelMultiplier: 1.0,
        prevent: (node) =>
          Boolean(
            node instanceof Element &&
              node.closest(
                "[data-lenis-prevent], dialog, [role='dialog'], .assistant-messages, .chat-messages-viewport, .spatial-globe-input, .spatial-canvas-stage, .spatial-course-capsule, .handwriting-canvas, .hanzi-canvas, .freehand-pad, .writing-pad, select, textarea, pre, code",
              ),
          ),
      });

      const onVisibility = () => {
        if (document.hidden) stopRaf();
        else startRaf();
      };
      const onMotion = () => {
        if (motionQuery.matches) destroySmoothScroll();
      };
      const onModalPause = () => pauseSmoothScroll();
      const onModalResume = () => resumeSmoothScroll();
      document.addEventListener("visibilitychange", onVisibility);
      motionQuery.addEventListener("change", onMotion);
      window.addEventListener("polyglot.modal-pause", onModalPause);
      window.addEventListener("polyglot.modal-resume", onModalResume);
      cleanupEnv = () => {
        document.removeEventListener("visibilitychange", onVisibility);
        motionQuery.removeEventListener("change", onMotion);
        window.removeEventListener("polyglot.modal-pause", onModalPause);
        window.removeEventListener("polyglot.modal-resume", onModalResume);
      };
      startRaf();
    })
    .catch((err) => {
      console.warn("Lenis smooth scroll could not be initialized:", err);
    });

  return () => {
    destroySmoothScroll();
  };
}

export function pauseSmoothScroll() {
  activeLenis?.stop();
  stopRaf();
}

export function resumeSmoothScroll() {
  if (!activeLenis) return;
  activeLenis.start();
  startRaf();
}

export function scrollToTopImmediate() {
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate: true });
    return;
  }
  if (typeof window !== "undefined") window.scrollTo(0, 0);
}

export function destroySmoothScroll() {
  mountSeq += 1;
  stopRaf();
  cleanupEnv?.();
  cleanupEnv = null;
  if (activeLenis) {
    activeLenis.destroy();
    activeLenis = null;
  }
}

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}
