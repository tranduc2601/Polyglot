export function createSceneLoop(
  canvas: HTMLElement,
  render: (reducedMotion: boolean) => void,
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame: number | null = null;
  let disposed = false;
  let visible = true;
  const cancel = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  };
  const invalidate = () => {
    if (disposed || document.hidden || !visible || frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (disposed || document.hidden || !visible) return;
      render(motion.matches);
      if (!motion.matches) invalidate();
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
