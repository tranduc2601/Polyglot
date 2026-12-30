export const NATIVE_SCROLL_CONFIG = {
  allowNestedScroll: true,
  naiveDimensions: true,
  preventSelectors:
    "[data-lenis-prevent], dialog, [role='dialog'], .assistant-messages, .chat-messages-viewport, .spatial-globe-input, .spatial-canvas-stage, .spatial-course-capsule, .handwriting-canvas, .hanzi-canvas, .freehand-pad, .writing-pad, select, textarea, pre, code",
} as const;

function clearStaleScrollClasses() {
  if (typeof document === "undefined") return;
  document.documentElement.classList.remove("lenis", "lenis-smooth", "lenis-stopped");
}

export function initSmoothScroll(): () => void {
  clearStaleScrollClasses();
  return () => {
    clearStaleScrollClasses();
  };
}

export function scrollToTopImmediate() {
  if (typeof window !== "undefined") window.scrollTo(0, 0);
}

export function destroySmoothScroll() {
  clearStaleScrollClasses();
}
