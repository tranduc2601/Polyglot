import React, { useEffect, useRef } from "react";

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  kind: "glint" | "star";
  life: number;
  maxLife: number;
  rotation: number;
  spin: number;
  color: string;
  isLight: boolean;
  twinklePhase: number;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
  color: string;
}

const STORAGE_KEY = "polyglot.cursor-trail";
const TOGGLE_EVENT = "polyglot:cursor-trail-change";
const MAX_PARTICLES = 220;
const MAX_TRAIL = 56;
const TRAIL_MAX_AGE = 0.34;
const INTERP_STEP = 4;
const SPAWN_STEP = 4;
const DARK_COLORS = ["#FFFFFF", "#E2E8F0", "#BAE6FD"];
const LIGHT_COLORS = ["#E11D48", "#F97316", "#0284C7", "#7C3AED", "#059669", "#DB2777"];

export function readCursorTrailEnabled(): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) return true;
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function isBookDraggingActive(
  doc:
    | {
        documentElement?: { dataset?: Record<string, string | undefined> };
        querySelector?: (selector: string) => unknown;
      }
    | undefined = typeof document !== "undefined" ? document : undefined,
): boolean {
  if (!doc) return false;
  if (doc.documentElement?.dataset?.bookDragging === "true") return true;
  return Boolean(
    doc.querySelector?.(
      '[data-book-dragging="true"], [data-flip-dragging="true"], [data-flip-dragging="settling"]',
    ),
  );
}

function isLightThemeActive(): boolean {
  if (typeof document === "undefined") return false;
  const theme = document.documentElement.dataset.theme;
  if (theme === "light") return true;
  if (theme === "dark") return false;
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerRadius: number,
  innerRadius: number,
  rotation: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.restore();
}

export const StarCursorTrail = React.memo(function StarCursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let enabled = readCursorTrailEnabled();
    let lightNow = isLightThemeActive();
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.max(window.innerWidth, canvas.clientWidth || 0);
    let height = Math.max(window.innerHeight, canvas.clientHeight || 0);
    let rafId = 0;
    let lastTime = 0;
    let lastMoveX = -999;
    let lastMoveY = -999;
    let spawnCarry = 0;
    let lastPointerTime = 0;
    let lastTouchTime = 0;
    let colorCursor = 0;
    let isAwake = false;
    const particles: StarParticle[] = [];
    const trail: TrailPoint[] = [];

    const resize = () => {
      if (!isAwake) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(window.innerWidth, canvas.clientWidth || 0);
      height = Math.max(window.innerHeight, canvas.clientHeight || 0);
      const nextW = Math.max(0, Math.floor(width * dpr));
      const nextH = Math.max(0, Math.floor(height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
    };

    const clearCanvas = () => {
      particles.length = 0;
      trail.length = 0;
      lastMoveX = -999;
      lastMoveY = -999;
      spawnCarry = 0;
      if (canvas.width > 0 && canvas.height > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
      }
    };

    const sleepCanvas = () => {
      stopLoop();
      clearCanvas();
      isAwake = false;
      canvas.style.visibility = "hidden";
      if (canvas.width !== 0) canvas.width = 0;
      if (canvas.height !== 0) canvas.height = 0;
    };

    const wakeCanvas = () => {
      if (isAwake) return;
      isAwake = true;
      canvas.style.visibility = "visible";
      resize();
    };

    const spawnStar = (
      x: number,
      y: number,
      lightNow: boolean,
      palette: readonly string[],
    ) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const tierRoll = Math.random();
      let kind: "glint" | "star";
      let size: number;
      let maxLife: number;
      let speed: number;
      let spread: number;

      if (tierRoll < 0.6) {
        kind = "glint";
        size = 0.7 + Math.random() * 0.7;
        maxLife = 0.18 + Math.random() * 0.16;
        speed = 4 + Math.random() * 8;
        spread = 2.5;
      } else if (tierRoll < 0.85) {
        kind = Math.random() < 0.5 ? "glint" : "star";
        size = 1.2 + Math.random() * 1.0;
        maxLife = 0.42 + Math.random() * 0.26;
        speed = 10 + Math.random() * 12;
        spread = 3.2;
      } else {
        kind = "star";
        size = 1.7 + Math.random() * 1.4;
        maxLife = 0.75 + Math.random() * 0.4;
        speed = 14 + Math.random() * 16;
        spread = 3.2;
      }

      const angle = Math.random() * Math.PI * 2;
      const offsetX = (Math.random() - Math.random()) * spread;
      const offsetY = (Math.random() - Math.random()) * spread;
      const color = palette[colorCursor % palette.length]!;
      colorCursor = (colorCursor + 1) % palette.length;
      particles.push({
        x: x + offsetX,
        y: y + offsetY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 2,
        size,
        kind,
        life: 0,
        maxLife,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 2.4,
        color,
        isLight: lightNow,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!enabled || document.hidden || isBookDraggingActive()) {
        sleepCanvas();
        return;
      }

      if (canvas.width <= 0 || canvas.height <= 0) {
        resize();
        if (canvas.width <= 0 || canvas.height <= 0) {
          return;
        }
      }

      const dt = Math.max(
        0.001,
        Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016),
      );
      lastTime = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i]!.age += dt;
        if (trail[i]!.age >= TRAIL_MAX_AGE) {
          trail.splice(i, 1);
        }
      }

      if (trail.length >= 2) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1]!;
          const curr = trail[i]!;
          const progress = i / (trail.length - 1);
          const fade = Math.max(0, 1 - curr.age / TRAIL_MAX_AGE) * progress;
          if (fade <= 0.01) continue;

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.lineWidth = 0.15 + progress * 0.95;
          ctx.globalAlpha = fade * 0.32;
          if (lightNow) {
            ctx.strokeStyle = curr.color;
          } else {
            ctx.strokeStyle = progress > 0.6 ? "#FFFFFF" : progress > 0.3 ? "#E2E8F0" : "#BAE6FD";
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      const drag = Math.pow(0.95, dt * 60);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!;
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= drag;
        p.vy *= drag;
        p.rotation += p.spin * dt;

        const t = p.life / p.maxLife;
        const twinkle = 0.78 + 0.22 * Math.sin(p.life * 22 + p.twinklePhase);
        const alpha = Math.min(1, (1 - t * t) * twinkle);
        const radius = p.size * (0.7 + 0.3 * (1 - t));

        ctx.save();
        if (p.isLight) {
          if (p.kind === "glint") {
            ctx.globalAlpha = alpha * 0.84;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawFourPointStar(ctx, p.x, p.y, radius, radius * 0.2, p.rotation);
            ctx.globalAlpha = alpha * 0.88;
            ctx.fillStyle = p.color;
            ctx.fill();
          }
          ctx.globalAlpha = alpha * 0.86;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = alpha * 0.18;
          ctx.fillStyle = "#BAE6FD";
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 1.45, 0, Math.PI * 2);
          ctx.fill();

          if (p.kind === "glint") {
            ctx.globalAlpha = alpha * 0.88;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawFourPointStar(ctx, p.x, p.y, radius, radius * 0.2, p.rotation);
            ctx.globalAlpha = alpha * 0.9;
            ctx.fillStyle = p.color;
            ctx.fill();
          }
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0 || trail.length > 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        sleepCanvas();
      }
    };

    const ensureLoop = () => {
      if (!rafId && enabled && !document.hidden) {
        wakeCanvas();
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleMove = (x: number, y: number) => {
      if (!enabled || document.hidden) return;
      if (isBookDraggingActive()) {
        sleepCanvas();
        return;
      }
      const palette = lightNow ? LIGHT_COLORS : DARK_COLORS;

      if (lastMoveX <= -900 || lastMoveY <= -900) {
        lastMoveX = x;
        lastMoveY = y;
        const c = palette[colorCursor % palette.length]!;
        trail.push({ x, y, age: 0, color: c });
        spawnStar(x, y, lightNow, palette);
        spawnStar(x, y, lightNow, palette);
        ensureLoop();
        return;
      }

      const dx = x - lastMoveX;
      const dy = y - lastMoveY;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.5) return;

      const steps = Math.min(64, Math.max(1, Math.ceil(dist / INTERP_STEP)));
      const stepDist = dist / steps;
      const prevX = lastMoveX;
      const prevY = lastMoveY;
      lastMoveX = x;
      lastMoveY = y;

      for (let s = 1; s <= steps; s++) {
        const ratio = s / steps;
        const px = prevX + dx * ratio;
        const py = prevY + dy * ratio;
        const trailColor = palette[colorCursor % palette.length]!;
        trail.push({ x: px, y: py, age: 0, color: trailColor });
        spawnCarry += stepDist;
        while (spawnCarry >= SPAWN_STEP) {
          spawnCarry -= SPAWN_STEP;
          const burstCount = Math.random() < 0.55 ? 3 : 2;
          for (let b = 0; b < burstCount; b++) {
            spawnStar(px, py, lightNow, palette);
          }
        }
        if (s % 2 === 0) {
          colorCursor = (colorCursor + 1) % palette.length;
        }
      }

      if (trail.length > MAX_TRAIL) {
        trail.splice(0, trail.length - MAX_TRAIL);
      }
      ensureLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      lastPointerTime = performance.now();
      handleMove(e.clientX, e.clientY);
    };

    const onMouseMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - lastTouchTime < 500) return;
      if (now - lastPointerTime < 16) return;
      handleMove(e.clientX, e.clientY);
    };

    const onTouchStart = () => {
      lastTouchTime = performance.now();
    };

    const applyEnabledState = (nextEnabled: boolean) => {
      enabled = nextEnabled;
      if (!enabled) {
        sleepCanvas();
      }
    };

    const onToggleEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ enabled?: boolean } | boolean | null>).detail;
      if (typeof detail === "boolean") {
        applyEnabledState(detail);
      } else if (detail && typeof detail === "object" && typeof detail.enabled === "boolean") {
        applyEnabledState(detail.enabled);
      } else {
        applyEnabledState(readCursorTrailEnabled());
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) {
        applyEnabledState(readCursorTrailEnabled());
      }
    };

    const onVisibilityChange = () => {
      if (!enabled || document.hidden) {
        sleepCanvas();
      }
    };

    const onScrollOrWheel = () => {
      if (isAwake || rafId) {
        sleepCanvas();
      }
    };

    const themeObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            lightNow = isLightThemeActive();
            if (isBookDraggingActive()) {
              sleepCanvas();
            }
          })
        : null;
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-book-dragging"],
    });
    const colorSchemeMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const onColorSchemeChange = () => {
      lightNow = isLightThemeActive();
    };
    colorSchemeMedia?.addEventListener?.("change", onColorSchemeChange);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
          })
        : null;
    resizeObserver?.observe(document.documentElement);

    sleepCanvas();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", onScrollOrWheel, { passive: true });
    window.addEventListener("wheel", onScrollOrWheel, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener(TOGGLE_EVENT, onToggleEvent);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      sleepCanvas();
      themeObserver?.disconnect();
      colorSchemeMedia?.removeEventListener?.("change", onColorSchemeChange);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScrollOrWheel);
      window.removeEventListener("wheel", onScrollOrWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener(TOGGLE_EVENT, onToggleEvent);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="star-cursor-trail-canvas"
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        visibility: "hidden",
        zIndex: 2147483000,
      }}
    />
  );
});
