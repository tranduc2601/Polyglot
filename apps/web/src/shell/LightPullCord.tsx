import React, { useEffect, useId, useRef } from "react";
import type { Locale, ThemeMode } from "../../../../packages/contracts/index.js";

export interface LightPullCordProps {
  locale: Locale;
  themeMode: ThemeMode;
  onChangeTheme: (value: ThemeMode) => void | Promise<void>;
  disabled?: boolean;
}

interface VerletNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

const NODE_COUNT = 8;
const ANCHOR_Y = 3;
const SEG_LEN = 5.4;
const REST_END_Y = ANCHOR_Y + (NODE_COUNT - 1) * SEG_LEN;
const PULL_THRESHOLD = 14;
const MAX_PULL = 32;
const GRAVITY = 1080;
const DAMPING = 0.985;
const SUBSTEPS = 2;
const CONSTRAINT_ITERS = 6;

function resolveDarkActive(themeMode: ThemeMode): boolean {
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

function createRestNodes(): VerletNode[] {
  const nodes: VerletNode[] = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    const y = ANCHOR_Y + i * SEG_LEN;
    nodes.push({ x: 0, y, ox: 0, oy: y });
  }
  return nodes;
}

function buildSmoothCordPath(nodes: VerletNode[]): string {
  const first = nodes[0]!;
  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let i = 1; i < nodes.length - 1; i++) {
    const curr = nodes[i]!;
    const next = nodes[i + 1]!;
    const midX = (curr.x + next.x) * 0.5;
    const midY = (curr.y + next.y) * 0.5;
    d += ` Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = nodes[nodes.length - 1]!;
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

export const LightPullCord = React.memo(function LightPullCord({
  locale,
  themeMode,
  onChangeTheme,
  disabled,
}: LightPullCordProps) {
  const uid = useId().replace(/:/g, "");
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const basePathRef = useRef<SVGPathElement | null>(null);
  const braidPathRef = useRef<SVGPathElement | null>(null);
  const sheenPathRef = useRef<SVGPathElement | null>(null);
  const tasselRef = useRef<SVGGElement | null>(null);
  const glowRef = useRef<SVGCircleElement | null>(null);
  const rafRef = useRef(0);
  const latestRef = useRef({ darkActive: false, disabled: Boolean(disabled), onChangeTheme });

  const stateRef = useRef({
    nodes: createRestNodes(),
    dragging: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    dragX: 0,
    dragY: REST_END_Y,
    currentPull: 0,
    maxPull: 0,
    armed: false,
    suppressClick: false,
    lastHoverX: Number.NaN,
    whipDir: 1,
    lastTime: 0,
  });

  const darkActive = resolveDarkActive(themeMode);
  latestRef.current = { darkActive, disabled: Boolean(disabled), onChangeTheme };

  const label =
    locale === "vi"
      ? darkActive
        ? "Kéo dây để bật chế độ sáng"
        : "Kéo dây để bật chế độ tối"
      : locale === "zh"
        ? darkActive
          ? "拉动灯绳切换至浅色模式"
          : "拉动灯绳切换至深色模式"
        : darkActive
          ? "Pull cord to switch to light mode"
          : "Pull cord to switch to dark mode";

  const syncSvg = () => {
    const nodes = stateRef.current.nodes;
    const d = buildSmoothCordPath(nodes);
    basePathRef.current?.setAttribute("d", d);
    braidPathRef.current?.setAttribute("d", d);
    sheenPathRef.current?.setAttribute("d", d);

    if (tasselRef.current) {
      const tip = nodes[NODE_COUNT - 1]!;
      const prev = nodes[NODE_COUNT - 3]!;
      const tx = tip.x - prev.x;
      const ty = Math.max(3, tip.y - prev.y);
      const deg = (-Math.atan2(tx, ty) * 180) / Math.PI;
      tasselRef.current.setAttribute(
        "transform",
        `translate(${tip.x.toFixed(2)}, ${tip.y.toFixed(2)}) rotate(${deg.toFixed(2)})`,
      );
    }
  };

  const stopLoop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  };

  const stepPhysics = (now: number) => {
    rafRef.current = 0;
    const s = stateRef.current;
    const nodes = s.nodes;
    const frameDt = Math.max(0.004, Math.min(0.028, s.lastTime ? (now - s.lastTime) / 1000 : 0.016));
    s.lastTime = now;

    const dt = frameDt / SUBSTEPS;
    const dt2 = dt * dt;
    const stepDamp = Math.pow(DAMPING, dt * 60);

    for (let step = 0; step < SUBSTEPS; step++) {
      for (let i = 1; i < NODE_COUNT; i++) {
        const n = nodes[i]!;
        if (s.dragging && i === NODE_COUNT - 1) {
          n.ox = n.x;
          n.oy = n.y;
          n.x = s.dragX;
          n.y = s.dragY;
          continue;
        }
        const vx = (n.x - n.ox) * stepDamp;
        const vy = (n.y - n.oy) * stepDamp;
        n.ox = n.x;
        n.oy = n.y;
        const restY = ANCHOR_Y + i * SEG_LEN;
        const elasticY = (restY - n.y) * (i === NODE_COUNT - 1 ? 150 : 62);
        const lateralRestore = -n.x * (i === NODE_COUNT - 1 ? 18 : 10);
        n.x += vx + lateralRestore * dt2;
        n.y += vy + (GRAVITY * 0.22 + elasticY) * dt2;
      }

      for (let iter = 0; iter < CONSTRAINT_ITERS; iter++) {
        nodes[0]!.x = 0;
        nodes[0]!.y = ANCHOR_Y;
        nodes[0]!.ox = 0;
        nodes[0]!.oy = ANCHOR_Y;

        for (let i = 0; i < NODE_COUNT - 1; i++) {
          const a = nodes[i]!;
          const b = nodes[i + 1]!;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          const target = s.dragging ? SEG_LEN * 1.18 : SEG_LEN;
          const stiffness = dist > target ? 0.72 : 0.56;
          const diff = ((dist - target) / dist) * stiffness;
          const moveX = dx * diff;
          const moveY = dy * diff;

          const pinA = i === 0;
          const pinB = s.dragging && i + 1 === NODE_COUNT - 1;
          if (pinA && !pinB) {
            b.x -= moveX;
            b.y -= moveY;
          } else if (!pinA && pinB) {
            a.x += moveX;
            a.y += moveY;
          } else if (!pinA && !pinB) {
            a.x += moveX * 0.5;
            a.y += moveY * 0.5;
            b.x -= moveX * 0.5;
            b.y -= moveY * 0.5;
          }
        }
      }

      for (let i = 1; i < NODE_COUNT; i++) {
        const n = nodes[i]!;
        if (n.y < ANCHOR_Y + i * 1.6) {
          n.y = ANCHOR_Y + i * 1.6;
        }
        if (n.x < -20) n.x = -20;
        if (n.x > 20) n.x = 20;
      }
    }

    syncSvg();

    let energy = 0;
    let maxDisp = 0;
    for (let i = 1; i < NODE_COUNT; i++) {
      const n = nodes[i]!;
      const dx = n.x - n.ox;
      const dy = n.y - n.oy;
      energy += dx * dx + dy * dy;
      const disp = Math.abs(n.x) + Math.abs(n.y - (ANCHOR_Y + i * SEG_LEN));
      if (disp > maxDisp) maxDisp = disp;
    }

    if (!s.dragging && energy < 0.004 && maxDisp < 0.22) {
      for (let i = 0; i < NODE_COUNT; i++) {
        const y = ANCHOR_Y + i * SEG_LEN;
        nodes[i]!.x = 0;
        nodes[i]!.y = y;
        nodes[i]!.ox = 0;
        nodes[i]!.oy = y;
      }
      s.lastTime = 0;
      syncSvg();
      return;
    }

    rafRef.current = requestAnimationFrame(stepPhysics);
  };

  const ensureLoop = () => {
    if (!rafRef.current) {
      stateRef.current.lastTime = performance.now();
      rafRef.current = requestAnimationFrame(stepPhysics);
    }
  };

  const toggleTheme = () => {
    const { darkActive: isDark, disabled: isDisabled, onChangeTheme: cb } = latestRef.current;
    if (isDisabled) return;
    void cb(isDark ? "light" : "dark");
  };

  const applyBounceRecoil = (strength: number, lateralBias: number) => {
    const s = stateRef.current;
    const nodes = s.nodes;
    s.whipDir = lateralBias !== 0 ? Math.sign(lateralBias) : -s.whipDir;
    const dir = s.whipDir || 1;
    for (let i = 1; i < NODE_COUNT; i++) {
      const ratio = i / (NODE_COUNT - 1);
      const n = nodes[i]!;
      const wave = i <= 4 ? dir * 1.15 : -dir * 0.95;
      const upKick = strength * (0.45 + 0.85 * ratio);
      const sideKick = wave * (1.8 + ratio * 3.1);
      n.y += strength * 0.22 * ratio;
      n.x += dir * ratio * 1.8;
      n.oy = n.y + upKick;
      n.ox = n.x - sideKick;
    }
    syncSvg();
    ensureLoop();
  };

  const triggerPluck = () => {
    const nodes = stateRef.current.nodes;
    for (let i = 1; i < NODE_COUNT; i++) {
      const ratio = i / (NODE_COUNT - 1);
      const n = nodes[i]!;
      n.y = ANCHOR_Y + i * SEG_LEN + 13 * ratio;
      n.x = stateRef.current.whipDir * 5.2 * ratio;
      n.oy = n.y + 4.4 * ratio;
      n.ox = n.x - stateRef.current.whipDir * 3.2 * ratio;
    }
    applyBounceRecoil(4.6, -stateRef.current.whipDir);
    toggleTheme();
  };

  useEffect(() => {
    syncSvg();
    return () => {
      stopLoop();
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || stateRef.current.dragging) return;
    stateRef.current.lastHoverX = e.clientX;
    const rect = btnRef.current?.getBoundingClientRect();
    const side = rect ? (e.clientX < rect.left + rect.width * 0.5 ? 1 : -1) : 1;
    const nodes = stateRef.current.nodes;
    for (let i = 3; i < NODE_COUNT; i++) {
      const ratio = (i - 2) / (NODE_COUNT - 3);
      nodes[i]!.ox -= side * (0.9 + ratio * 1.6);
    }
    ensureLoop();
  };

  const syncArmed = (armed: boolean) => {
    if (btnRef.current) {
      if (armed) {
        btnRef.current.setAttribute("data-armed", "true");
      } else {
        btnRef.current.removeAttribute("data-armed");
      }
    }
    if (glowRef.current) {
      glowRef.current.setAttribute("r", armed ? "16" : "11.5");
      glowRef.current.setAttribute("opacity", armed ? "1" : "0.85");
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    const s = stateRef.current;
    s.dragging = true;
    s.pointerId = e.pointerId;
    s.startX = e.clientX;
    s.startY = e.clientY;
    s.dragX = s.nodes[NODE_COUNT - 1]!.x;
    s.dragY = s.nodes[NODE_COUNT - 1]!.y;
    s.currentPull = 0;
    s.maxPull = 0;
    s.armed = false;
    s.suppressClick = true;
    syncArmed(false);
    try {
      btnRef.current?.setPointerCapture(e.pointerId);
    } catch {}
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (!s.dragging) {
      if (disabled) return;
      if (Number.isFinite(s.lastHoverX)) {
        const delta = Math.max(-16, Math.min(16, e.clientX - s.lastHoverX));
        if (Math.abs(delta) >= 1.5) {
          const impulse = delta * 0.14;
          for (let i = 3; i < NODE_COUNT; i++) {
            const ratio = (i - 2) / (NODE_COUNT - 3);
            s.nodes[i]!.ox -= impulse * (0.4 + ratio * 0.9);
          }
          ensureLoop();
        }
      }
      s.lastHoverX = e.clientX;
      return;
    }
    if (s.pointerId !== e.pointerId) return;

    const rawDy = e.clientY - s.startY;
    const rawDx = e.clientX - s.startX;
    const pullY =
      rawDy <= 0 ? Math.max(-4, rawDy * 0.25) : MAX_PULL * (1 - Math.exp(-rawDy / 22));
    const pullX = Math.max(-18, Math.min(18, rawDx * 0.6));
    s.dragX = pullX;
    s.dragY = REST_END_Y + pullY;
    s.currentPull = pullY;
    if (pullY > s.maxPull) s.maxPull = pullY;
    const nextArmed = pullY >= PULL_THRESHOLD;
    if (nextArmed !== s.armed) {
      s.armed = nextArmed;
      syncArmed(nextArmed);
    }
    ensureLoop();
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const s = stateRef.current;
    if (!s.dragging || s.pointerId !== e.pointerId) return;
    s.dragging = false;
    s.pointerId = -1;
    s.suppressClick = true;
    const shouldToggle = !cancelled && (s.maxPull >= PULL_THRESHOLD || s.currentPull >= PULL_THRESHOLD);
    s.armed = false;
    syncArmed(false);
    try {
      if (btnRef.current?.hasPointerCapture(e.pointerId)) {
        btnRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (shouldToggle) {
      const releaseStrength = Math.max(3.6, Math.min(6.2, s.maxPull * 0.24));
      applyBounceRecoil(releaseStrength, -s.dragX);
      toggleTheme();
      return;
    }
    ensureLoop();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      stateRef.current.suppressClick = true;
      triggerPluck();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (s.suppressClick) {
      s.suppressClick = false;
      return;
    }
    if (disabled || e.detail > 0) return;
    triggerPluck();
  };

  const tasselGradId = `cord-tassel-${uid}`;
  const glowGradId = `cord-tassel-glow-${uid}`;
  const cordBaseStroke = darkActive ? "#475569" : "#9F1239";
  const cordBraidStroke = darkActive ? "#94A3B8" : "#BE123C";
  const cordSheenStroke = darkActive ? "#CBD5E1" : "#FDA4AF";
  const collarFill = darkActive ? "#64748B" : "#9F1239";
  const collarRing = darkActive ? "#CBD5E1" : "#FB923C";
  const fringeStroke = darkActive ? "#818CF8" : "#EA580C";
  const fringeHiStroke = darkActive ? "#E2E8F0" : "#FED7AA";
  const initialD = buildSmoothCordPath(createRestNodes());

  return (
    <button
      ref={btnRef}
      type="button"
      className="light-pull-cord-btn"
      data-testid="light-pull-cord"
      data-liquid-glass="off"
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointerDrag(e, false)}
      onPointerCancel={(e) => finishPointerDrag(e, true)}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      style={{
        background: "transparent",
        border: "none",
        borderRadius: 0,
        boxShadow: "none",
        outline: "none",
        WebkitBackdropFilter: "none",
        backdropFilter: "none",
        overflow: "visible",
        padding: 0,
        margin: 0,
        touchAction: "none",
      }}
    >
      <svg
        width="44"
        height="72"
        viewBox="-22 0 44 72"
        fill="none"
        className="light-pull-cord-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={tasselGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={darkActive ? "#E2E8F0" : "#FB923C"} />
            <stop offset="52%" stopColor={darkActive ? "#A5B4FC" : "#EA580C"} />
            <stop offset="100%" stopColor={darkActive ? "#818CF8" : "#9F1239"} />
          </linearGradient>
          <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={darkActive ? "rgba(129, 140, 248, 0.34)" : "rgba(251, 146, 60, 0.34)"}
            />
            <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
          </radialGradient>
        </defs>

        <rect
          x="-4"
          y="0"
          width="8"
          height="3.4"
          rx="1.5"
          fill={collarFill}
        />
        <rect
          x="-2.4"
          y="0.6"
          width="4.8"
          height="1.1"
          rx="0.5"
          fill={cordSheenStroke}
          opacity="0.78"
        />

        <path
          ref={basePathRef}
          d={initialD}
          stroke={cordBaseStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={braidPathRef}
          d={initialD}
          stroke={cordBraidStroke}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="3.2 2.4"
        />
        <path
          ref={sheenPathRef}
          d={initialD}
          stroke={cordSheenStroke}
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1.8 3.8"
          strokeDashoffset="1.6"
          opacity="0.88"
        />

        <g ref={tasselRef} transform={`translate(0, ${REST_END_Y.toFixed(2)}) rotate(0)`}>
          <circle ref={glowRef} cx="0" cy="9.5" r="11.5" fill={`url(#${glowGradId})`} />
          <ellipse cx="0" cy="0.6" rx="2.9" ry="1.9" fill={collarFill} />
          <rect x="-3.1" y="1.4" width="6.2" height="2.4" rx="1.1" fill={collarRing} />
          <path
            d="M -2.7 3.6 C -5.4 7.6 -6.5 11.4 -5.7 15.0 C -4.2 15.7 -2.7 14.9 -2.0 16.0 C -0.7 16.5 0.7 16.5 2.0 16.0 C 2.7 14.9 4.2 15.7 5.7 15.0 C 6.5 11.4 5.4 7.6 2.7 3.6 Z"
            fill={`url(#${tasselGradId})`}
            stroke={darkActive ? "rgba(226, 232, 240, 0.52)" : "rgba(159, 18, 57, 0.36)"}
            strokeWidth="0.65"
          />
          <path
            d="M -2.2 4.6 C -3.6 8.2 -4.0 11.8 -3.5 14.7 M -0.6 4.4 C -0.9 8.6 -0.8 12.2 -0.6 15.6 M 1.1 4.4 C 1.4 8.6 1.5 12.2 1.2 15.5 M 2.5 4.8 C 3.8 8.3 4.2 11.8 3.7 14.6"
            stroke={fringeStroke}
            strokeWidth="0.85"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M -1.5 5.2 C -2.2 8.2 -2.3 11.4 -1.8 14.0 M 0.3 5.0 C 0.4 8.4 0.4 11.6 0.2 14.4"
            stroke={fringeHiStroke}
            strokeWidth="0.85"
            strokeLinecap="round"
            opacity="0.82"
          />
        </g>
      </svg>
    </button>
  );
});
