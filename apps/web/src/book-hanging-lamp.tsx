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

export function applyLampSwipeImpulse(
  current: LampPhysicsState,
  deltaX: number,
  deltaY = 0,
): LampPhysicsState {
  const dx = Math.max(-28, Math.min(28, Number.isFinite(deltaX) ? deltaX : 0));
  const dy = Math.max(-18, Math.min(18, Number.isFinite(deltaY) ? deltaY : 0));
  return {
    ...current,
    omega: Math.max(-3.0, Math.min(3.0, current.omega - dx * 0.085)),
    vy: Math.max(-120, Math.min(120, current.vy + dy * 4.5)),
  };
}

export function computeLampSpotlightTransform(theta: number): {
  swayX: number;
  tiltDeg: number;
} {
  const clamped = Number.isFinite(theta)
    ? Math.max(-0.42, Math.min(0.42, theta))
    : 0;
  const deg = (clamped * 180) / Math.PI;
  return {
    swayX: Number((-Math.sin(clamped) * 145).toFixed(1)),
    tiltDeg: Number((deg * 0.65).toFixed(2)),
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

export interface HangingBookLampProps {
  themeMode: ThemeMode;
  locale: Locale;
  onToggleTheme?: (nextTheme: "light" | "dark") => void;
}

export const HangingBookLamp = React.memo(function HangingBookLamp({
  themeMode,
  locale,
  onToggleTheme,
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
  const hoverLastXRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    movedPx: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0, movedPx: 0 });

  const physicsRef = useRef<LampPhysicsState>(
    createInitialLampState(darkActive, false),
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
    const { swayX, tiltDeg } = computeLampSpotlightTransform(s.theta);
    if (spotlightRef.current) {
      spotlightRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
      spotlightRef.current.style.setProperty("--lamp-sway-x", `${swayX.toFixed(1)}px`);
      spotlightRef.current.style.setProperty("--lamp-tilt-deg", `${tiltDeg.toFixed(2)}deg`);
    }
    if (wrapperRef.current) {
      wrapperRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
      wrapperRef.current.dataset.lampAngle = deg.toFixed(2);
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
    if (!rafRef.current) {
      lastTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    targetActiveRef.current = darkActive;
    const wasDark = prevDarkRef.current;
    prevDarkRef.current = darkActive;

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

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    hoverLastXRef.current = e.clientX;
    if (!darkActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    const entryDelta = e.clientX >= centerX ? -9 : 9;
    physicsRef.current = applyLampSwipeImpulse(physicsRef.current, entryDelta, 0);
    startLoop();
  };

  const handlePointerLeave = () => {
    hoverLastXRef.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    suppressClickRef.current = false;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    if (darkActive) {
      physicsRef.current = {
        ...physicsRef.current,
        vy: physicsRef.current.vy + 24,
      };
      startLoop();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (d.active && d.pointerId === e.pointerId) {
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.movedPx += Math.hypot(dx, dy);
      if (darkActive) {
        physicsRef.current = applyLampSwipeImpulse(physicsRef.current, dx, dy);
        startLoop();
      }
      return;
    }
    if (!darkActive) return;
    const prevX = hoverLastXRef.current;
    hoverLastXRef.current = e.clientX;
    if (prevX === null) return;
    const dx = e.clientX - prevX;
    if (Math.abs(dx) >= 1) {
      physicsRef.current = applyLampSwipeImpulse(physicsRef.current, dx * 0.9, 0);
      startLoop();
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    suppressClickRef.current = d.movedPx >= 10;
    d.active = false;
    d.pointerId = -1;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    if (darkActive) {
      startLoop();
    }
  };

  const handleToggleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onToggleTheme?.(darkActive ? "light" : "dark");
  };

  const lampLabel = darkActive
    ? locale === "vi"
      ? "Tắt đèn treo và chuyển sang chế độ sáng"
      : locale === "zh"
        ? "关闭悬吊阅读灯并切换为浅色模式"
        : "Switch off hanging lamp and change to light mode"
    : locale === "vi"
      ? "Bật đèn treo và chuyển sang chế độ tối"
      : locale === "zh"
        ? "打开悬吊阅读灯并切换为深色模式"
        : "Turn on hanging lamp and change to dark mode";

  const initialTransform = `translate(110, ${(darkActive ? LAMP_SETTLED_Y : LAMP_RETRACTED_Y).toFixed(2)}) rotate(0, 0, 0)`;

  return (
    <div
      ref={wrapperRef}
      className={`auth-hanging-lamp-layer ${darkActive ? "is-active" : "is-retracted"}`}
      data-testid="book-hanging-lamp"
      data-lamp-active={darkActive ? "true" : "false"}
      data-lamp-angle="0.00"
    >
      <div
        ref={spotlightRef}
        className="auth-lamp-spotlight"
        aria-hidden="true"
      />
      <button
        type="button"
        className="auth-lamp-toggle-btn"
        data-testid="book-hanging-lamp-toggle"
        aria-label={lampLabel}
        title={lampLabel}
        aria-pressed={darkActive}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onClick={handleToggleClick}
      >
        <svg
          className="auth-lamp-svg"
          viewBox="0 0 220 104"
          width="220"
          height="104"
          aria-hidden="true"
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
          {!darkActive && (
            <g className="auth-lamp-unlit-switch" transform="translate(110, 0)">
              <rect x="-14" y="0" width="28" height="6" rx="3" fill="#64748B" opacity="0.55" />
              <line x1="0" y1="6" x2="0" y2="24" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
              <circle cx="0" cy="27" r="4.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
            </g>
          )}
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
      </button>
    </div>
  );
});
