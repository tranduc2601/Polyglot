import Lenis from "lenis";

let activeLenis: Lenis | null = null;
let rafId: number | null = null;

export function initSmoothScroll(): () => void {
  // Check reduced motion preference
  if (
    typeof window === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return () => {};
  }

  // Destroy previous instance if any
  destroySmoothScroll();

  try {
    activeLenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      touchMultiplier: 1.75,
      wheelMultiplier: 1.0,
    });

    const raf = (time: number) => {
      activeLenis?.raf(time);
      rafId = requestAnimationFrame(raf);
    };

    rafId = requestAnimationFrame(raf);
  } catch (err) {
    console.warn("Lenis smooth scroll could not be initialized:", err);
  }

  return () => {
    destroySmoothScroll();
  };
}

export function destroySmoothScroll() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (activeLenis) {
    activeLenis.destroy();
    activeLenis = null;
  }
}

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}
