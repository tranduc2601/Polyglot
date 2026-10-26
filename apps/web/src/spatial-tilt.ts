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

const DEFAULT_OPTIONS: Required<TiltOptions> = {
  maxTilt: 8,
  perspective: 1000,
  scale: 1.015,
  speed: 400,
  glare: true,
  maxGlare: 0.22,
};

class CardTiltInstance {
  private element: HTMLElement;
  private options: Required<TiltOptions>;
  private glareElement: HTMLDivElement | null = null;
  private rafId: number | null = null;
  private rect: DOMRect | null = null;
  private isHovered = false;

  constructor(element: HTMLElement, options: TiltOptions = {}) {
    this.element = element;
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.init();
  }

  private init() {
    this.element.style.transformStyle = "preserve-3d";
    this.element.style.transition = `transform ${this.options.speed}ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow ${this.options.speed}ms cubic-bezier(0.16, 1, 0.3, 1)`;

    if (this.options.glare) {
      this.glareElement = document.createElement("div");
      this.glareElement.className = "spatial-glare-overlay";
      this.glareElement.setAttribute("aria-hidden", "true");
      this.glareElement.style.position = "absolute";
      this.glareElement.style.inset = "0";
      this.glareElement.style.borderRadius = "inherit";
      this.glareElement.style.pointerEvents = "none";
      this.glareElement.style.zIndex = "10";
      this.glareElement.style.opacity = "0";
      this.glareElement.style.transition = `opacity ${this.options.speed}ms ease`;
      this.glareElement.style.mixBlendMode = "overlay";
      this.glareElement.style.overflow = "hidden";
      this.element.appendChild(this.glareElement);
    }

    this.onMouseEnter = this.onMouseEnter.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseLeave = this.onMouseLeave.bind(this);

    this.element.addEventListener("mouseenter", this.onMouseEnter);
    this.element.addEventListener("mousemove", this.onMouseMove);
    this.element.addEventListener("mouseleave", this.onMouseLeave);
  }

  private onMouseEnter() {
    this.isHovered = true;
    this.rect = this.element.getBoundingClientRect();
    this.element.style.transition = "transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms cubic-bezier(0.16, 1, 0.3, 1)";
    if (this.glareElement) {
      this.glareElement.style.opacity = String(this.options.maxGlare);
    }
  }

  private onMouseMove(event: MouseEvent) {
    if (!this.isHovered || !this.rect) {
      this.rect = this.element.getBoundingClientRect();
    }
    const rect = this.element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const pctX = Math.max(-1, Math.min(1, (x / rect.width - 0.5) * 2));
    const pctY = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2));

    const tiltX = -pctY * this.options.maxTilt;
    const tiltY = pctX * this.options.maxTilt;

    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.element.style.transform = `perspective(${this.options.perspective}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(${this.options.scale}, ${this.options.scale}, ${this.options.scale}) translateZ(8px)`;

      if (this.glareElement) {
        const glarePercentX = ((x / rect.width) * 100).toFixed(1);
        const glarePercentY = ((y / rect.height) * 100).toFixed(1);
        this.glareElement.style.background = `radial-gradient(circle 280px at ${glarePercentX}% ${glarePercentY}%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.08) 45%, transparent 70%)`;
      }
    });
  }

  private onMouseLeave() {
    this.isHovered = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.element.style.transition = `transform ${this.options.speed}ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow ${this.options.speed}ms cubic-bezier(0.16, 1, 0.3, 1)`;
    this.element.style.transform = `perspective(${this.options.perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1) translateZ(0px)`;

    if (this.glareElement) {
      this.glareElement.style.opacity = "0";
    }
  }

  public retain() {
    if (this.element.isConnected) return true;
    this.destroy();
    return false;
  }

  public destroy() {
    delete this.element.dataset.tiltAttached;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.element.removeEventListener("mouseenter", this.onMouseEnter);
    this.element.removeEventListener("mousemove", this.onMouseMove);
    this.element.removeEventListener("mouseleave", this.onMouseLeave);

    this.element.style.transform = "";
    this.element.style.transformStyle = "";
    this.element.style.transition = "";

    if (this.glareElement && this.glareElement.parentNode) {
      this.glareElement.parentNode.removeChild(this.glareElement);
      this.glareElement = null;
    }
  }
}

let activeInstances: CardTiltInstance[] = [];
let observer: MutationObserver | null = null;
let isInitialized = false;
let motionQuery: MediaQueryList | null = null;
let refreshEnvironment: (() => void) | null = null;

const TILT_SELECTORS = [
  ".card",
  ".course-card",
  ".stat-card",
  ".tutor-card",
  ".spatial-tilt-card",
  ".calendar-card",
  ".continue-card",
  ".review-card",
  ".flip-card-3d",
].join(", ");

function attachCards() {
  activeInstances = activeInstances.filter((instance) => instance.retain());
  if (document.hidden || motionQuery?.matches) return;
  const cards = document.querySelectorAll<HTMLElement>(TILT_SELECTORS);
  for (const card of Array.from(cards)) {
    // Avoid double-attaching
    if (card.dataset.tiltAttached === "true") continue;
    // Don't tilt inside simple list rows or buttons that already have dedicated physics
    if (card.classList.contains("course-row") || card.classList.contains("nav-item")) continue;

    card.dataset.tiltAttached = "true";
    activeInstances.push(new CardTiltInstance(card));
  }
}

/**
 * Initialize 3D Spatial Tilt across all interactive cards.
 * Automatically monitors new DOM cards via MutationObserver.
 */
export function initSpatialTilt(): () => void {
  if (typeof window === "undefined") return () => {};

  destroySpatialTilt();
  isInitialized = true;
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  refreshEnvironment = () => {
    for (const instance of activeInstances) instance.destroy();
    activeInstances = [];
    if (!document.hidden && !motionQuery?.matches) attachCards();
  };
  motionQuery.addEventListener("change", refreshEnvironment);
  document.addEventListener("visibilitychange", refreshEnvironment);
  attachCards();

  observer = new MutationObserver(() => {
    if (isInitialized) attachCards();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return destroySpatialTilt;
}

/**
 * Clean up all 3D tilt instances, restore clean DOM transforms (Basic mode).
 */
export function destroySpatialTilt() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (refreshEnvironment) {
    motionQuery?.removeEventListener("change", refreshEnvironment);
    document.removeEventListener("visibilitychange", refreshEnvironment);
  }
  refreshEnvironment = null;
  motionQuery = null;

  if (observer) {
    observer.disconnect();
    observer = null;
  }
  isInitialized = false;

  for (const instance of activeInstances) {
    instance.destroy();
  }
  activeInstances = [];

  const attached = document.querySelectorAll<HTMLElement>("[data-tilt-attached='true']");
  for (const el of Array.from(attached)) {
    delete el.dataset.tiltAttached;
    el.style.transform = "";
    el.style.transformStyle = "";
    el.style.transition = "";
    const glares = el.querySelectorAll(".spatial-glare-overlay");
    for (const g of Array.from(glares)) {
      g.remove();
    }
  }
}
