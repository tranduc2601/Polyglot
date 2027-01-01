import React, { useEffect, useId, useRef, useState } from "react";
import type { Locale, ThemeMode } from "../../../packages/contracts/index.js";
import { resolveLampDarkActive } from "./theme.js";
export { resolveLampDarkActive };

export const LAMP_RETRACTED_Y = -124;
export const LAMP_SETTLED_Y = 0;
export const LAMP_MAX_THETA_RAD = 0.42;

const CORD_CLICK_DEADZONE_PX = 6;
const CORD_PULL_THRESHOLD_PX = 14;
const CORD_MAX_PULL_PX = 24;
const CORD_REST_LEN = 30;

export interface LampPhysicsState {
  y: number;
  vy: number;
  theta: number;
  omega: number;
  light: number;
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
  coneDeg: number;
} {
  const clamped = Number.isFinite(theta)
    ? Math.max(-0.42, Math.min(0.42, theta))
    : 0;
  const deg = (clamped * 180) / Math.PI;
  return {
    swayX: Number((-Math.sin(clamped) * 145).toFixed(1)),
    tiltDeg: Number((deg * 0.65).toFixed(2)),
    coneDeg: Number(deg.toFixed(2)),
  };
}

export function computeHeldLampTheta({
  deltaX,
  deltaY = 0,
  pivotHeight = 140,
}: {
  deltaX: number;
  deltaY?: number;
  pivotHeight?: number;
}): number {
  const dx = Number.isFinite(deltaX) ? deltaX : 0;
  const dy = Number.isFinite(deltaY) ? deltaY : 0;
  const arm = Math.max(80, pivotHeight + Math.max(-24, Math.min(40, dy)));
  const raw = -Math.atan2(dx, arm);
  return Math.max(-LAMP_MAX_THETA_RAD, Math.min(LAMP_MAX_THETA_RAD, raw));
}

export function resolveHeldLampState(
  current: LampPhysicsState,
  params: { deltaX: number; deltaY?: number; pivotHeight?: number },
): LampPhysicsState {
  const dy = Number.isFinite(params.deltaY) ? params.deltaY! : 0;
  const heldY = Math.max(
    LAMP_SETTLED_Y - 4,
    Math.min(LAMP_SETTLED_Y + 10, LAMP_SETTLED_Y + dy * 0.08),
  );
  return {
    ...current,
    y: heldY,
    vy: 0,
    theta: computeHeldLampTheta(params),
    omega: 0,
    light: 1,
  };
}

export function stepLampPhysics(
  current: LampPhysicsState,
  targetActive: boolean,
  rawDt: number,
  options?: { isDragging?: boolean },
): { state: LampPhysicsState; settled: boolean } {
  if (options?.isDragging) {
    return {
      state: {
        ...current,
        vy: 0,
        omega: 0,
        light: targetActive ? 1 : 0,
      },
      settled: false,
    };
  }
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
  const lampBtnRef = useRef<HTMLButtonElement | null>(null);
  const cordBtnRef = useRef<HTMLButtonElement | null>(null);
  const cordBaseRef = useRef<SVGPathElement | null>(null);
  const cordBraidRef = useRef<SVGPathElement | null>(null);
  const cordSheenRef = useRef<SVGPathElement | null>(null);
  const cordTasselRef = useRef<SVGGElement | null>(null);
  const assemblyRef = useRef<SVGGElement | null>(null);
  const bulbGlowRef = useRef<SVGCircleElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const coneSvgRef = useRef<SVGSVGElement | null>(null);
  const coneGroupRef = useRef<SVGGElement | null>(null);
  const rafRef = useRef(0);
  const cordRafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const targetActiveRef = useRef(darkActive);
  const prevDarkRef = useRef<boolean | null>(null);
  const hoverLastXRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const onToggleRef = useRef(onToggleTheme);
  onToggleRef.current = onToggleTheme;

  const lampWinCleanupRef = useRef<(() => void) | null>(null);
  const cordWinCleanupRef = useRef<(() => void) | null>(null);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    anchorX: number;
    anchorY: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTheta: number;
    lastTime: number;
    releaseOmega: number;
    movedPx: number;
  }>({
    active: false,
    pointerId: -1,
    anchorX: 0,
    anchorY: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTheta: 0,
    lastTime: 0,
    releaseOmega: 0,
    movedPx: 0,
  });

  const cordDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    movedPx: number;
    pullX: number;
    pullY: number;
    maxPullY: number;
    suppressClick: boolean;
    swayX: number;
    swayVx: number;
    recoilY: number;
    recoilVy: number;
    lastTime: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    movedPx: 0,
    pullX: 0,
    pullY: 0,
    maxPullY: 0,
    suppressClick: false,
    swayX: 0,
    swayVx: 0,
    recoilY: 0,
    recoilVy: 0,
    lastTime: 0,
  });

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

  const paintCord = (tipX: number, tipY: number) => {
    const cx = tipX * 0.45;
    const cy = Math.max(10, tipY * 0.54);
    const d = `M 0 3 Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${tipX.toFixed(2)} ${tipY.toFixed(2)}`;
    cordBaseRef.current?.setAttribute("d", d);
    cordBraidRef.current?.setAttribute("d", d);
    cordSheenRef.current?.setAttribute("d", d);
    if (cordTasselRef.current) {
      const deg = (-Math.atan2(tipX - cx, Math.max(6, tipY - cy)) * 180) / Math.PI;
      cordTasselRef.current.setAttribute(
        "transform",
        `translate(${tipX.toFixed(2)}, ${tipY.toFixed(2)}) rotate(${deg.toFixed(2)})`,
      );
    }
  };

  const stopCordLoop = () => {
    if (cordRafRef.current) {
      cancelAnimationFrame(cordRafRef.current);
      cordRafRef.current = 0;
    }
  };

  const tickCord = (now: number) => {
    cordRafRef.current = 0;
    const c = cordDragRef.current;
    if (c.active) {
      paintCord(c.pullX, CORD_REST_LEN + c.pullY);
      return;
    }
    const dt = Math.max(0.004, Math.min(0.032, c.lastTime ? (now - c.lastTime) / 1000 : 0.016));
    c.lastTime = now;
    const ax = -96 * c.swayX - 7.5 * c.swayVx;
    c.swayVx += ax * dt;
    c.swayX += c.swayVx * dt;
    const ay = -140 * c.recoilY - 12 * c.recoilVy;
    c.recoilVy += ay * dt;
    c.recoilY += c.recoilVy * dt;
    paintCord(c.swayX, Math.max(14, CORD_REST_LEN + c.recoilY));
    const settled =
      Math.abs(c.swayX) < 0.08 &&
      Math.abs(c.swayVx) < 0.2 &&
      Math.abs(c.recoilY) < 0.08 &&
      Math.abs(c.recoilVy) < 0.2;
    if (settled) {
      c.swayX = 0;
      c.swayVx = 0;
      c.recoilY = 0;
      c.recoilVy = 0;
      c.lastTime = 0;
      paintCord(0, CORD_REST_LEN);
      return;
    }
    cordRafRef.current = requestAnimationFrame(tickCord);
  };

  const startCordLoop = () => {
    if (!cordRafRef.current) {
      cordDragRef.current.lastTime = performance.now();
      cordRafRef.current = requestAnimationFrame(tickCord);
    }
  };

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
    const { swayX, tiltDeg, coneDeg } = computeLampSpotlightTransform(s.theta);
    if (spotlightRef.current) {
      spotlightRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
      spotlightRef.current.style.setProperty("--lamp-sway-x", `${swayX.toFixed(1)}px`);
      spotlightRef.current.style.setProperty("--lamp-tilt-deg", `${tiltDeg.toFixed(2)}deg`);
    }
    if (coneSvgRef.current) {
      coneSvgRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
    }
    if (coneGroupRef.current) {
      coneGroupRef.current.setAttribute(
        "transform",
        `translate(600, ${s.y.toFixed(2)}) rotate(${coneDeg.toFixed(2)}, 0, 0)`,
      );
      coneGroupRef.current.dataset.coneAngle = coneDeg.toFixed(2);
    }
    if (wrapperRef.current) {
      wrapperRef.current.style.setProperty("--lamp-light", s.light.toFixed(3));
      wrapperRef.current.dataset.lampAngle = coneDeg.toFixed(2);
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
    if (dragRef.current.active) {
      lastTimeRef.current = 0;
      return;
    }
    const dt = lastTimeRef.current ? (now - lastTimeRef.current) / 1000 : 0.016;
    lastTimeRef.current = now;
    const next = stepLampPhysics(physicsRef.current, targetActiveRef.current, dt, {
      isDragging: false,
    });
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

  useEffect(
    () => () => {
      stopLoop();
      stopCordLoop();
      lampWinCleanupRef.current?.();
      cordWinCleanupRef.current?.();
    },
    [],
  );

  const handleLampMoveCore = (clientX: number, clientY: number) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = clientX - d.lastX;
    const dy = clientY - d.lastY;
    d.lastX = clientX;
    d.lastY = clientY;
    d.movedPx += Math.hypot(dx, dy);
    if (targetActiveRef.current && d.movedPx >= CORD_CLICK_DEADZONE_PX) {
      const now = performance.now();
      const dt = Math.max(0.008, (now - d.lastTime) / 1000);
      const nextState = resolveHeldLampState(physicsRef.current, {
        deltaX: clientX - d.anchorX,
        deltaY: clientY - d.startY,
      });
      d.releaseOmega = Math.max(
        -2.6,
        Math.min(2.6, (nextState.theta - d.lastTheta) / dt),
      );
      d.lastTheta = nextState.theta;
      d.lastTime = now;
      physicsRef.current = nextState;
      applyVisualState(nextState);
    }
  };

  const finishLampPointerCore = (pointerId: number, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== pointerId) return;
    const wasDrag = d.movedPx >= CORD_CLICK_DEADZONE_PX;
    const staleMs = performance.now() - d.lastTime;
    const releaseOmega = staleMs > 90 ? 0 : d.releaseOmega * 0.45;
    suppressClickRef.current = wasDrag;
    d.active = false;
    d.pointerId = -1;
    lampWinCleanupRef.current?.();
    lampWinCleanupRef.current = null;
    if (wrapperRef.current) {
      delete wrapperRef.current.dataset.lampDragging;
    }
    try {
      if (lampBtnRef.current?.hasPointerCapture(pointerId)) {
        lampBtnRef.current.releasePointerCapture(pointerId);
      }
    } catch {}
    if (!cancelled && !wasDrag && targetActiveRef.current) {
      suppressClickRef.current = true;
      onToggleRef.current?.("light");
      return;
    }
    if (targetActiveRef.current) {
      physicsRef.current = {
        ...physicsRef.current,
        omega: releaseOmega,
      };
      startLoop();
    }
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    hoverLastXRef.current = e.clientX;
    if (!darkActive || dragRef.current.active) return;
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
    if (!darkActive) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.pointerType === "mouse") {
      e.preventDefault();
    }
    suppressClickRef.current = false;
    stopLoop();
    const rect = e.currentTarget.getBoundingClientRect();
    const anchorX = rect.left + rect.width * 0.5;
    const anchorY = rect.top;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      anchorX,
      anchorY,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTheta: physicsRef.current.theta,
      lastTime: performance.now(),
      releaseOmega: 0,
      movedPx: 0,
    };
    if (wrapperRef.current) {
      wrapperRef.current.dataset.lampDragging = "true";
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    lampWinCleanupRef.current?.();
    if (typeof window !== "undefined") {
      const onWinMove = (ev: PointerEvent) => {
        if (ev.pointerId !== dragRef.current.pointerId) return;
        handleLampMoveCore(ev.clientX, ev.clientY);
      };
      const onWinUp = (ev: PointerEvent) => finishLampPointerCore(ev.pointerId, false);
      const onWinCancel = (ev: PointerEvent) => finishLampPointerCore(ev.pointerId, true);
      window.addEventListener("pointermove", onWinMove);
      window.addEventListener("pointerup", onWinUp);
      window.addEventListener("pointercancel", onWinCancel);
      lampWinCleanupRef.current = () => {
        window.removeEventListener("pointermove", onWinMove);
        window.removeEventListener("pointerup", onWinUp);
        window.removeEventListener("pointercancel", onWinCancel);
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (d.active) return;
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

  const handleToggleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onToggleTheme?.(darkActive ? "light" : "dark");
  };

  const handleCordMoveCore = (clientX: number, clientY: number) => {
    const c = cordDragRef.current;
    if (!c.active) return;
    const rawDx = clientX - c.startX;
    const rawDy = clientY - c.startY;
    c.movedPx = Math.max(c.movedPx, Math.hypot(rawDx, rawDy));
    c.pullX = Math.max(-14, Math.min(14, rawDx * 0.45));
    c.pullY =
      rawDy <= 0
        ? Math.max(-3, rawDy * 0.2)
        : CORD_MAX_PULL_PX * (1 - Math.exp(-rawDy / 22));
    if (c.pullY > c.maxPullY) c.maxPullY = c.pullY;
    if (cordBtnRef.current) {
      if (c.pullY >= CORD_PULL_THRESHOLD_PX) {
        cordBtnRef.current.setAttribute("data-armed", "true");
      } else {
        cordBtnRef.current.removeAttribute("data-armed");
      }
    }
    paintCord(c.pullX, CORD_REST_LEN + c.pullY);
  };

  const finishCordPointerCore = (pointerId: number, cancelled: boolean) => {
    const c = cordDragRef.current;
    if (!c.active || c.pointerId !== pointerId) return;
    c.active = false;
    c.pointerId = -1;
    cordWinCleanupRef.current?.();
    cordWinCleanupRef.current = null;
    if (wrapperRef.current) {
      delete wrapperRef.current.dataset.cordDragging;
    }
    cordBtnRef.current?.removeAttribute("data-armed");
    try {
      if (cordBtnRef.current?.hasPointerCapture(pointerId)) {
        cordBtnRef.current.releasePointerCapture(pointerId);
      }
    } catch {}
    const isShortClick = c.movedPx < CORD_CLICK_DEADZONE_PX;
    const pulledEnough = c.maxPullY >= CORD_PULL_THRESHOLD_PX || c.pullY >= CORD_PULL_THRESHOLD_PX;
    c.swayX = c.pullX;
    c.swayVx = -c.pullX * 6;
    c.recoilY = c.pullY;
    c.recoilVy = -Math.max(40, c.pullY * 9);
    c.pullX = 0;
    c.pullY = 0;
    c.maxPullY = 0;
    startCordLoop();
    if (!cancelled && (isShortClick || pulledEnough)) {
      c.suppressClick = true;
      onToggleRef.current?.("dark");
    } else {
      c.suppressClick = true;
    }
  };

  const handleCordPointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (darkActive || cordDragRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const side = e.clientX < rect.left + rect.width * 0.5 ? 1 : -1;
    cordDragRef.current.swayVx += side * 28;
    startCordLoop();
  };

  const handleCordPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (darkActive) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const c = cordDragRef.current;
    c.active = true;
    c.pointerId = e.pointerId;
    c.startX = e.clientX;
    c.startY = e.clientY;
    c.movedPx = 0;
    c.pullX = 0;
    c.pullY = 0;
    c.maxPullY = 0;
    c.suppressClick = false;
    if (wrapperRef.current) {
      wrapperRef.current.dataset.cordDragging = "true";
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    cordWinCleanupRef.current?.();
    if (typeof window !== "undefined") {
      const onWinMove = (ev: PointerEvent) => {
        if (ev.pointerId !== cordDragRef.current.pointerId) return;
        handleCordMoveCore(ev.clientX, ev.clientY);
      };
      const onWinUp = (ev: PointerEvent) => finishCordPointerCore(ev.pointerId, false);
      const onWinCancel = (ev: PointerEvent) => finishCordPointerCore(ev.pointerId, true);
      window.addEventListener("pointermove", onWinMove);
      window.addEventListener("pointerup", onWinUp);
      window.addEventListener("pointercancel", onWinCancel);
      cordWinCleanupRef.current = () => {
        window.removeEventListener("pointermove", onWinMove);
        window.removeEventListener("pointerup", onWinUp);
        window.removeEventListener("pointercancel", onWinCancel);
      };
    }
  };

  const handleCordClick = () => {
    if (cordDragRef.current.suppressClick) {
      cordDragRef.current.suppressClick = false;
      return;
    }
    if (!darkActive) {
      onToggleTheme?.("dark");
    }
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

  const cordLabel =
    locale === "vi"
      ? "Kéo hoặc nhấn dây để bật đèn treo và chuyển sang chế độ tối"
      : locale === "zh"
        ? "拉动或点击灯绳打开悬吊灯并切换为深色模式"
        : "Pull or click cord to turn on hanging lamp and switch to dark mode";

  const initialTransform = `translate(110, ${(darkActive ? LAMP_SETTLED_Y : LAMP_RETRACTED_Y).toFixed(2)}) rotate(0, 0, 0)`;
  const initialConeTransform = `translate(600, ${(darkActive ? LAMP_SETTLED_Y : LAMP_RETRACTED_Y).toFixed(2)}) rotate(0, 0, 0)`;
  const initialCordD = `M 0 3 Q 0 ${(CORD_REST_LEN * 0.54).toFixed(2)} 0 ${CORD_REST_LEN.toFixed(2)}`;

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
      <svg
        ref={coneSvgRef}
        className="auth-lamp-cone-svg"
        data-testid="book-hanging-lamp-cone"
        viewBox="0 0 1200 820"
        width="1200"
        height="820"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`lampConeOuter-${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="59" x2="0" y2="720">
            <stop offset="0%" stopColor="#FDFBF7" stopOpacity="0.26" />
            <stop offset="22%" stopColor="#F8FAFC" stopOpacity="0.14" />
            <stop offset="54%" stopColor="#E2E8F0" stopOpacity="0.055" />
            <stop offset="80%" stopColor="#E2E8F0" stopOpacity="0.012" />
            <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`lampConeCore-${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="610">
            <stop offset="0%" stopColor="#FDFBF7" stopOpacity="0.34" />
            <stop offset="28%" stopColor="#F8FAFC" stopOpacity="0.15" />
            <stop offset="62%" stopColor="#E2E8F0" stopOpacity="0.035" />
            <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`lampConeFade-${uid}`} gradientUnits="userSpaceOnUse" cx="0" cy="240" r="500">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.86" />
            <stop offset="84%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <mask id={`lampConeMask-${uid}`} maskUnits="userSpaceOnUse" x="-560" y="54" width="1120" height="720">
            <rect x="-560" y="54" width="1120" height="720" fill={`url(#lampConeFade-${uid})`} />
          </mask>
          <filter id={`lampConeBlurOuter-${uid}`} x="-35%" y="-15%" width="170%" height="145%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <filter id={`lampConeBlurCore-${uid}`} x="-35%" y="-15%" width="170%" height="145%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>
        <g ref={coneGroupRef} data-cone-angle="0.00" transform={initialConeTransform}>
          <g mask={`url(#lampConeMask-${uid})`}>
            <polygon
              points="-43,59 43,59 430,720 -430,720"
              fill={`url(#lampConeOuter-${uid})`}
              filter={`url(#lampConeBlurOuter-${uid})`}
            />
            <polygon
              points="-26,60 26,60 230,610 -230,610"
              fill={`url(#lampConeCore-${uid})`}
              filter={`url(#lampConeBlurCore-${uid})`}
            />
          </g>
        </g>
      </svg>
      <button
        ref={lampBtnRef}
        type="button"
        className="auth-lamp-toggle-btn"
        data-testid="book-hanging-lamp-toggle"
        draggable={false}
        aria-label={lampLabel}
        title={lampLabel}
        aria-pressed={darkActive}
        aria-hidden={!darkActive || undefined}
        tabIndex={darkActive ? 0 : -1}
        onDragStart={(e) => e.preventDefault()}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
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
      <button
        ref={cordBtnRef}
        type="button"
        className={`auth-center-pull-cord-btn ${darkActive ? "is-hidden" : "is-visible"}`}
        data-testid="book-light-pull-cord"
        data-cord-active={darkActive ? "false" : "true"}
        aria-label={cordLabel}
        title={cordLabel}
        aria-hidden={darkActive || undefined}
        tabIndex={darkActive ? -1 : 0}
        onPointerEnter={handleCordPointerEnter}
        onPointerDown={handleCordPointerDown}
        onClick={handleCordClick}
      >
        <svg
          className="auth-center-pull-cord-svg"
          width="44"
          height="58"
          viewBox="-22 0 44 58"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`moonCordTassel-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="50%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <radialGradient id={`moonCordGlow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(59, 130, 246, 0.28)" />
              <stop offset="100%" stopColor="rgba(30, 58, 138, 0)" />
            </radialGradient>
          </defs>
          <rect x="-5" y="0" width="10" height="3.6" rx="1.6" fill="#334155" />
          <rect x="-3" y="0.7" width="6" height="1.1" rx="0.5" fill="#93C5FD" opacity="0.85" />
          <path
            ref={cordBaseRef}
            d={initialCordD}
            stroke="#1E3A8A"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={cordBraidRef}
            d={initialCordD}
            stroke="#3B82F6"
            strokeWidth="2.0"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="3.2 2.4"
          />
          <path
            ref={cordSheenRef}
            d={initialCordD}
            stroke="#DBEAFE"
            strokeWidth="1.0"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1.8 3.6"
            strokeDashoffset="1.4"
            opacity="0.9"
          />
          <g ref={cordTasselRef} transform={`translate(0, ${CORD_REST_LEN.toFixed(2)}) rotate(0)`}>
            <circle cx="0" cy="8.5" r="10.5" fill={`url(#moonCordGlow-${uid})`} />
            <ellipse cx="0" cy="0.6" rx="2.9" ry="1.8" fill="#1E293B" />
            <rect x="-3.1" y="1.4" width="6.2" height="2.3" rx="1.1" fill="#93C5FD" />
            <path
              d="M -2.6 3.5 C -5.1 7.2 -6.1 10.6 -5.3 14.0 C -4.0 14.7 -2.5 14.0 -1.9 15.0 C -0.6 15.4 0.6 15.4 1.9 15.0 C 2.5 14.0 4.0 14.7 5.3 14.0 C 6.1 10.6 5.1 7.2 2.6 3.5 Z"
              fill={`url(#moonCordTassel-${uid})`}
              stroke="rgba(15, 23, 42, 0.32)"
              strokeWidth="0.65"
            />
            <path
              d="M -2.0 4.5 C -3.3 7.8 -3.7 11.0 -3.2 13.7 M -0.5 4.3 C -0.8 8.0 -0.7 11.4 -0.5 14.5 M 1.0 4.3 C 1.3 8.0 1.4 11.4 1.1 14.4 M 2.3 4.6 C 3.5 7.9 3.9 11.0 3.4 13.6"
              stroke="#1E3A8A"
              strokeWidth="0.8"
              strokeLinecap="round"
              opacity="0.65"
            />
            <path
              d="M -1.3 5.0 C -2.0 7.8 -2.1 10.8 -1.6 13.1 M 0.3 4.9 C 0.4 7.9 0.4 10.9 0.2 13.4"
              stroke="#DBEAFE"
              strokeWidth="0.8"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
        </svg>
      </button>
    </div>
  );
});
