export function createSceneLoop(
  canvas: HTMLElement,
  render: (reducedMotion: boolean, deltaSeconds: number) => void,
  options: { static?: boolean } = {},
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame: number | null = null;
  let disposed = false;
  let visible = true;
  let lastTime: number | null = null;
  const cancel = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastTime = null;
  };
  const invalidate = () => {
    if (disposed || document.hidden || !visible || frame !== null) return;
    frame = requestAnimationFrame((time) => {
      frame = null;
      if (disposed || document.hidden || !visible) return;
      const delta = lastTime === null ? 1 / 60 : Math.min(Math.max((time - lastTime) / 1000, 0), 0.05);
      lastTime = time;
      render(motion.matches || Boolean(options.static), delta);
      if (!motion.matches && !options.static) invalidate();
    });
  };
  const refresh = () => {
    cancel();
    invalidate();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    refresh();
  });
  observer.observe(canvas);
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  const inputs = [
    "pointermove",
    "wheel",
    "touchmove",
    "click",
    "keydown",
    "resize",
    "scroll",
  ] as const;
  inputs.forEach((event) =>
    window.addEventListener(event, invalidate, { passive: true, capture: true }),
  );
  invalidate();
  return {
    invalidate,
    dispose() {
      disposed = true;
      cancel();
      observer.disconnect();
      motion.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      inputs.forEach((event) => window.removeEventListener(event, invalidate, true));
    },
  };
}
