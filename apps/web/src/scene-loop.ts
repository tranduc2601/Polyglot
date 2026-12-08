export function createSceneLoop(
  canvas: HTMLElement,
  render: (reducedMotion: boolean, deltaSeconds: number) => void,
  options: { static?: boolean; paused?: boolean } = {},
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame: number | null = null;
  let disposed = false;
  let visible = true;
  let lastTime: number | null = null;
  let staticMode = Boolean(options.static);
  let paused = Boolean(options.paused);
  const cancel = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastTime = null;
  };
  const invalidate = () => {
    if (disposed || paused || document.hidden || !visible || frame !== null) return;
    frame = requestAnimationFrame((time) => {
      frame = null;
      if (disposed || paused || document.hidden || !visible) return;
      const delta =
        lastTime === null
          ? 1 / 60
          : Math.min(Math.max((time - lastTime) / 1000, 0), 0.05);
      lastTime = time;
      render(motion.matches || staticMode, delta);
      if (!motion.matches && !staticMode && !paused) invalidate();
    });
  };
  const refresh = () => {
    cancel();
    if (!paused) invalidate();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    refresh();
  });
  observer.observe(canvas);
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("resize", invalidate, { passive: true });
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
    dispose() {
      disposed = true;
      cancel();
      observer.disconnect();
      motion.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("resize", invalidate);
    },
  };
}
