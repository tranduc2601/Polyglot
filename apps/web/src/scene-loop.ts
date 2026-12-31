export type Motion3dPreference = "auto" | "on" | "off";

const MOTION3D_STORAGE_KEY = "polyglot.motion3d";

export function readMotion3dPreference(): Motion3dPreference {
  try {
    if (typeof window === "undefined") return "auto";
    const storage = window.localStorage;
    const raw = storage?.getItem?.(MOTION3D_STORAGE_KEY);
    if (raw === "on" || raw === "off") return raw;
  } catch {
    /* Storage unavailable */
  }
  return "auto";
}

export function setMotion3dPreference(pref: Motion3dPreference): void {
  try {
    if (typeof window !== "undefined") {
      if (pref === "auto") {
        window.localStorage?.removeItem?.(MOTION3D_STORAGE_KEY);
      } else {
        window.localStorage?.setItem?.(MOTION3D_STORAGE_KEY, pref);
      }
    }
  } catch {
    /* Ignore storage errors */
  }
  if (typeof document !== "undefined" && document.documentElement?.dataset) {
    if (pref === "auto") delete document.documentElement.dataset.motion3d;
    else document.documentElement.dataset.motion3d = pref;
  }
  if (typeof window !== "undefined" && typeof CustomEvent === "function") {
    window.dispatchEvent?.(new CustomEvent("polyglot:motion3d-changed", { detail: { pref } }));
  }
}

export function createSceneLoop(
  canvas: HTMLElement,
  render: (reducedMotion: boolean, deltaSeconds: number) => void,
  options: {
    static?: boolean;
    paused?: boolean;
    maxFps?: number;
    continuousOnReducedMotion?: boolean;
  } = {},
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame: number | null = null;
  let throttleTimer: number | null = null;
  let disposed = false;
  let visible = true;
  let lastTime: number | null = null;
  let staticMode = Boolean(options.static);
  let paused = Boolean(options.paused);
  const continuousOnReducedMotion = Boolean(options.continuousOnReducedMotion);
  let minFrameMs = options.maxFps && options.maxFps > 0 && options.maxFps < 60 ? 1000 / options.maxFps : 0;
  const isHardStopped = () => {
    const pref = readMotion3dPreference();
    return pref === "off" || staticMode;
  };
  const isReduced = () => {
    const pref = readMotion3dPreference();
    if (pref === "on") return false;
    if (pref === "off") return true;
    return motion.matches;
  };
  const shouldContinue = (reduced: boolean) =>
    !paused && !isHardStopped() && (!reduced || continuousOnReducedMotion);
  const cancel = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    if (throttleTimer !== null) window.clearTimeout(throttleTimer);
    frame = null;
    throttleTimer = null;
    lastTime = null;
  };
  const scheduleNext = (delayMs: number) => {
    if (disposed || paused || document.hidden || !visible || frame !== null || throttleTimer !== null) return;
    if (delayMs >= 24) {
      throttleTimer = window.setTimeout(() => {
        throttleTimer = null;
        invalidate();
      }, Math.ceil(delayMs));
    } else {
      invalidate();
    }
  };
  const invalidate = () => {
    if (disposed || paused || document.hidden || !visible || frame !== null) return;
    if (throttleTimer !== null) {
      window.clearTimeout(throttleTimer);
      throttleTimer = null;
    }
    frame = requestAnimationFrame((time) => {
      frame = null;
      if (disposed || paused || document.hidden || !visible) return;
      if (minFrameMs > 0 && lastTime !== null) {
        const remaining = minFrameMs - (time - lastTime);
        if (remaining > 4) {
          if (shouldContinue(isReduced())) scheduleNext(remaining);
          return;
        }
      }
      const delta =
        lastTime === null
          ? 1 / 60
          : Math.min(Math.max((time - lastTime) / 1000, 0), 0.05);
      lastTime = time;
      const reduced = isReduced();
      render(reduced || staticMode, delta);
      if (shouldContinue(reduced)) {
        scheduleNext(minFrameMs);
      }
    });
  };
  const refresh = () => {
    cancel();
    if (!paused) invalidate();
  };
  const observer = new IntersectionObserver(([entry]) => {
    const position = typeof getComputedStyle === "function" ? getComputedStyle(canvas).position : "";
    if (position === "fixed") {
      visible = !document.hidden;
    } else {
      visible = entry?.isIntersecting ?? false;
    }
    refresh();
  });
  observer.observe(canvas);
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("resize", invalidate, { passive: true });
  window.addEventListener("polyglot:motion3d-changed", refresh);
  invalidate();
  return {
    invalidate,
    setStatic(next: boolean) {
      if (staticMode === next) return;
      staticMode = next;
      refresh();
    },
    setPaused(next: boolean) {
      if (paused === next) return;
      paused = next;
      refresh();
    },
    setMaxFps(next?: number) {
      const nextMinMs = next && next > 0 && next < 60 ? 1000 / next : 0;
      if (Math.abs(minFrameMs - nextMinMs) < 0.01) return;
      minFrameMs = nextMinMs;
      refresh();
    },
    dispose() {
      disposed = true;
      cancel();
      observer.disconnect();
      motion.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("polyglot:motion3d-changed", refresh);
    },
  };
}
