import React, { useEffect, useId, useRef, useState } from "react";
import type { Locale, ThemeMode } from "../../../packages/contracts/index.js";

export const LAMP_RETRACTED_Y = -124;
export const LAMP_SETTLED_Y = 0;

export interface LampPhysicsState {
  y: number;
  vy: number;
  theta: number;
  omega: number;
  light: number;
}

export function resolveLampDarkActive(themeMode: ThemeMode): boolean {
  if (themeMode === "dark") return true;
  if (themeMode === "light") return false;
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "dark") return true;
    if (attr === "light") return false;
  }
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

export function createInitialLampState(
  active: boolean,
  reducedMotion = false,
): LampPhysicsState {
  if (reducedMotion) {
    return {
      y: active ? LAMP_SETTLED_Y : LAMP_RETRACTED_Y,
      vy: 0,
      theta: 0,
      omega: 0,
      light: active ? 1 : 0,
    };
  }
  return {
    y: LAMP_RETRACTED_Y,
    vy: 0,
    theta: active ? 0.045 : 0,
    omega: active ? 0.68 : 0,
    light: 0,
  };
}

export function stepLampPhysics(
  current: LampPhysicsState,
  targetActive: boolean,
  rawDt: number,
): { state: LampPhysicsState; settled: boolean } {
  const dt = Math.max(0.004, Math.min(0.032, Number.isFinite(rawDt) ? rawDt : 0.016));
  const targetY = targetActive ? LAMP_SETTLED_Y : LAMP_RETRACTED_Y;
  const stiffnessY = targetActive ? 32 : 54;
  const dampingY = targetActive ? 10.6 : 14.5;

  const ay = (targetY - current.y) * stiffnessY - current.vy * dampingY;
  let vy = current.vy + ay * dt;
  let y = current.y + vy * dt;

  const pendulumGravity = 16.5;
  const pendulumDamping = 2.4;
  const alpha = -pendulumGravity * Math.sin(current.theta) - pendulumDamping * current.omega;
  let omega = current.omega + alpha * dt;
  let theta = Math.max(-0.42, Math.min(0.42, current.theta + omega * dt));

  const descentRatio = Math.max(
    0,
    Math.min(1, (y - LAMP_RETRACTED_Y) / (LAMP_SETTLED_Y - LAMP_RETRACTED_Y)),
  );
  const targetLight = targetActive ? Math.max(0, (descentRatio - 0.16) / 0.84) : 0;
  const lightRate = targetActive ? 8.2 : 10.5;
  let light = current.light + (targetLight - current.light) * Math.min(1, dt * lightRate);
  light = Math.max(0, Math.min(1, light));

  const yClose = Math.abs(targetY - y) < 0.25 && Math.abs(vy) < 0.6;
  const swayClose = Math.abs(theta) < 0.002 && Math.abs(omega) < 0.008;
  const lightClose = Math.abs(targetLight - light) < 0.006;

  if (yClose && swayClose && lightClose) {
    y = targetY;
    vy = 0;
    theta = 0;
    omega = 0;
    light = targetActive ? 1 : 0;
    return {
      state: { y, vy, theta, omega, light },
      settled: true,
    };
  }

  return {
    state: { y, vy, theta, omega, light },
    settled: false,
  };
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export interface HangingBookLampProps {
  themeMode: ThemeMode;
  locale: Locale;
}

export const HangingBookLamp = React.memo(function HangingBookLamp({
  themeMode,
  locale,
}: HangingBookLampProps) {
  const uid = useId().replace(/:/g, "");
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    resolveLampDarkActive(themeMode),
  );
  const darkActive = themeMode === "dark" ? true : themeMode === "light" ? false : systemDark;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const assemblyRef = useRef<SVGGElement | null>(null);
  const bulbGlowRef = useRef<SVGCircleElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const targetActiveRef = useRef(darkActive);
  const prevDarkRef = useRef<boolean | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0 });

  const physicsRef = useRef<LampPhysicsState>(
    createInitialLampState(darkActive, prefersReducedMotion()),
  );

  useEffect(() => {
    if (themeMode !== "system" || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [themeMode]);

  const applyVisualState = (s: LampPhysicsState) => {
    const deg = (s.theta * 180) / Math.PI;
    if (assemblyRef.current) {
      assemblyRef.current.setAttribute(
        "transform",
        `translate(110, ${s.y.toFixed(2)}) rotate(${deg.toFixed(2)}, 0, 0)`,
      );
    }
    if (bulbGlowRef.current) {
      bulbGlowRef.current.setAttribute("opacity", (s.light * 0.92).toFixed(3));
    }
    const swayPx = Math.sin(s.theta) * 95;
    if (spotlightRef.current) {
      spotlightRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
      spotlightRef.current.style.setProperty("--lamp-sway-x", `${swayPx.toFixed(1)}px`);
    }
    if (wrapperRef.current) {
      wrapperRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
    }
  };

  const stopLoop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  };

  const tick = (now: number) => {
    rafRef.current = 0;
    const dt = lastTimeRef.current ? (now - lastTimeRef.current) / 1000 : 0.016;
    lastTimeRef.current = now;
    const next = stepLampPhysics(physicsRef.current, targetActiveRef.current, dt);
    physicsRef.current = next.state;
    applyVisualState(next.state);
    if (!next.settled) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      lastTimeRef.current = 0;
    }
  };

  const startLoop = () => {
    if (prefersReducedMotion()) {
      const snapped = createInitialLampState(targetActiveRef.current, true);
      physicsRef.current = snapped;
      applyVisualState(snapped);
      return;
    }
    if (!rafRef.current) {
      lastTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    targetActiveRef.current = darkActive;
    const wasDark = prevDarkRef.current;
    prevDarkRef.current = darkActive;

    if (prefersReducedMotion()) {
      stopLoop();
      const snapped = createInitialLampState(darkActive, true);
      physicsRef.current = snapped;
      applyVisualState(snapped);
      return;
    }

    if (darkActive) {
      if (wasDark === null || wasDark === false) {
        physicsRef.current = {
          y: Math.min(physicsRef.current.y, LAMP_RETRACTED_Y + 8),
          vy: 18,
          theta: 0.055,
          omega: 0.72,
          light: physicsRef.current.light,
        };
      }
      startLoop();
    } else {
      if (wasDark === true) {
        physicsRef.current = {
          ...physicsRef.current,
          omega: physicsRef.current.omega - 0.35,
        };
        startLoop();
      } else {
        const retracted = createInitialLampState(false, true);
        physicsRef.current = retracted;
        applyVisualState(retracted);
      }
    }
  }, [darkActive]);

  useEffect(() => () => stopLoop(), []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!darkActive || (e.pointerType === "mouse" && e.button !== 0)) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    if (!prefersReducedMotion()) {
      physicsRef.current = {
        ...physicsRef.current,
        vy: physicsRef.current.vy + 34,
        omega: physicsRef.current.omega + (e.clientX % 2 === 0 ? 0.55 : -0.55),
      };
      startLoop();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId || prefersReducedMotion()) return;
    const dx = Math.max(-24, Math.min(24, e.clientX - d.lastX));
    const dy = Math.max(-18, Math.min(18, e.clientY - d.lastY));
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    physicsRef.current = {
      ...physicsRef.current,
      omega: Math.max(-2.6, Math.min(2.6, physicsRef.current.omega - dx * 0.032)),
      vy: Math.max(-120, Math.min(120, physicsRef.current.vy + dy * 4.5)),
    };
    startLoop();
  };

  const finishPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    d.pointerId = -1;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    startLoop();
  };

  const lampLabel =
    locale === "vi"
      ? "Đèn đọc sách treo trần chế độ tối"
      : locale === "zh"
        ? "深色模式悬吊阅读灯"
        : "Dark mode hanging reading lamp";

  const initialTransform = `translate(110, ${(darkActive ? LAMP_SETTLED_Y : LAMP_RETRACTED_Y).toFixed(2)}) rotate(0, 0, 0)`;

  return (
    <div
      ref={wrapperRef}
      className={`auth-hanging-lamp-layer ${darkActive ? "is-active" : "is-retracted"}`}
      data-testid="book-hanging-lamp"
      data-lamp-active={darkActive ? "true" : "false"}
      aria-hidden={!darkActive || undefined}
    >
      <div
        ref={spotlightRef}
        className="auth-lamp-spotlight"
        aria-hidden="true"
      />
      <svg
        className="auth-lamp-svg"
        viewBox="0 0 220 104"
        width="220"
        height="104"
        role="img"
        aria-label={lampLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
      >
        <defs>
          <linearGradient id={`lampShade-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <radialGradient id={`lampBulbHalo-${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FDFBF7" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#F8FAFC" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`lampReflector-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FDFBF7" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <g ref={assemblyRef} transform={initialTransform}>
          <line
            x1="0"
            y1="-140"
            x2="0"
            y2="30"
            stroke="#334155"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <line
            x1="0"
            y1="-140"
            x2="0"
            y2="30"
            stroke="#64748B"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <rect x="-6" y="26" width="12" height="10" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <circle
            ref={bulbGlowRef}
            cx="0"
            cy="68"
            r="30"
            fill={`url(#lampBulbHalo-${uid})`}
            opacity={darkActive ? "0.92" : "0"}
          />
          <path
            d="M -9 36 C -16 38 -32 48 -44 62 L 44 62 C 32 48 16 38 9 36 Z"
            fill={`url(#lampShade-${uid})`}
            stroke="#475569"
            strokeWidth="1.1"
          />
          <ellipse cx="0" cy="62" rx="44" ry="5.8" fill={`url(#lampReflector-${uid})`} />
          <ellipse cx="0" cy="63" rx="12" ry="5.4" fill="#FDFBF7" />
        </g>
      </svg>
    </div>
  );
});
