import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface DustMote {
  nx: number;
  ny: number;
  depth: number;
  radius: number;
  phase: number;
  speed: number;
}

function isDarkThemeActive(): boolean {
  if (typeof document === "undefined") return true;
  const attr = document.documentElement.dataset.theme;
  if (attr === "dark") return true;
  if (attr === "light") return false;
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

function createDustMotes(count: number): DustMote[] {
  const motes: DustMote[] = [];
  let seed = 42197;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    motes.push({
      nx: next(),
      ny: next(),
      depth: 0.3 + next() * 0.7,
      radius: 0.65 + next() * 1.15,
      phase: next() * Math.PI * 2,
      speed: 0.35 + next() * 0.65,
    });
  }
  return motes;
}

const DUST_MOTES = createDustMotes(76);

export function AuthAmbientBackdrop() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const locate = () =>
      document.querySelector<HTMLElement>(".auth-layout > .auth-story") ??
      document.querySelector<HTMLElement>(".auth-story");
    const found = locate();
    if (found) {
      found.setAttribute("data-liquid-glass", "off");
      found.removeAttribute("data-liquid-glass-active");
      setHost(found);
      return;
    }
    const raf = requestAnimationFrame(() => {
      const delayed = locate();
      if (delayed) {
        delayed.setAttribute("data-liquid-glass", "off");
        delayed.removeAttribute("data-liquid-glass-active");
        setHost(delayed);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!host || typeof window === "undefined" || typeof document === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let startTime = performance.now();
    let targetPx = 0;
    let targetPy = 0;
    let smoothPx = 0;
    let smoothPy = 0;

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(0, rect.width);
      height = Math.max(0, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(width * dpr));
      const nextH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    const drawRing = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      tilt: number,
      spin: number,
      strokeFront: string,
      strokeBack: string,
      nodeColor: string,
      nodeGlow: string,
      lineWidth: number,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = strokeBack;
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      ctx.strokeStyle = strokeFront;
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      const nx = Math.cos(spin) * rx;
      const ny = Math.sin(spin) * ry;
      const glow = ctx.createRadialGradient(nx, ny, 0, nx, ny, 14);
      glow.addColorStop(0, nodeGlow);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(nx, ny, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = nodeColor;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = (elapsedSec: number) => {
      if (width < 2 || height < 2 || canvas.width <= 0 || canvas.height <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const dark = isDarkThemeActive();
      const breathe = Math.sin(elapsedSec * 0.42);
      const px = smoothPx * 22;
      const py = smoothPy * 16;

      const beamX = width * 0.68 + px * 1.15;
      const beamY = height * 0.24 + py * 0.9;
      const beamRadius = Math.max(width, height) * 0.85;
      const beam = ctx.createRadialGradient(beamX, beamY, 0, beamX, beamY, beamRadius);
      if (dark) {
        beam.addColorStop(0, "rgba(203, 219, 240, 0.21)");
        beam.addColorStop(0.32, "rgba(125, 177, 245, 0.10)");
        beam.addColorStop(0.68, "rgba(148, 163, 184, 0.035)");
        beam.addColorStop(1, "rgba(10, 11, 13, 0)");
      } else {
        beam.addColorStop(0, "rgba(255, 255, 255, 0.78)");
        beam.addColorStop(0.4, "rgba(217, 209, 194, 0.36)");
        beam.addColorStop(0.75, "rgba(63, 68, 78, 0.06)");
        beam.addColorStop(1, "rgba(245, 242, 235, 0)");
      }
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width * 0.66 + px * 0.7, height * 0.14 + py * 0.5);
      ctx.rotate(-0.46 + smoothPx * 0.06);
      const cone = ctx.createLinearGradient(0, -height * 0.2, 0, height * 0.95);
      if (dark) {
        cone.addColorStop(0, "rgba(226, 232, 240, 0.12)");
        cone.addColorStop(0.45, "rgba(148, 163, 184, 0.048)");
        cone.addColorStop(1, "rgba(10, 11, 13, 0)");
      } else {
        cone.addColorStop(0, "rgba(255, 255, 255, 0.52)");
        cone.addColorStop(0.5, "rgba(63, 68, 78, 0.055)");
        cone.addColorStop(1, "rgba(245, 242, 235, 0)");
      }
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(-width * 0.08, -height * 0.25);
      ctx.lineTo(width * 0.14, -height * 0.25);
      ctx.lineTo(width * 0.42, height * 0.95);
      ctx.lineTo(-width * 0.34, height * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const cx = width * 0.66 + px;
      const cy = height * 0.5 + py;
      const baseR = Math.min(width * 0.46, height * 0.34) * (1 + breathe * 0.024);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18 + smoothPx * 0.05);
      for (let m = 0; m < 4; m++) {
        const phase = (m * Math.PI) / 4 + elapsedSec * 0.055;
        const rx = Math.max(12, Math.abs(Math.cos(phase)) * baseR * 0.92);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, baseR * 0.92, 0, 0, Math.PI * 2);
        ctx.strokeStyle = dark
          ? "rgba(203, 213, 225, 0.14)"
          : "rgba(36, 34, 31, 0.12)";
        ctx.lineWidth = 0.95;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.92, 0, Math.PI * 2);
      ctx.strokeStyle = dark
        ? "rgba(226, 232, 240, 0.26)"
        : "rgba(36, 34, 31, 0.24)";
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.restore();

      drawRing(
        cx,
        cy,
        baseR * 1.18,
        baseR * 0.42,
        -0.36 + smoothPy * 0.07,
        elapsedSec * 0.24,
        dark ? "rgba(226, 232, 240, 0.42)" : "rgba(36, 34, 31, 0.34)",
        dark ? "rgba(148, 163, 184, 0.14)" : "rgba(36, 34, 31, 0.12)",
        dark ? "#F8FAFC" : "#181715",
        dark ? "rgba(226, 232, 240, 0.65)" : "rgba(36, 34, 31, 0.28)",
        1.35,
      );

      drawRing(
        cx,
        cy,
        baseR * 0.96,
        baseR * 0.34,
        0.54 - smoothPx * 0.06,
        -elapsedSec * 0.19 + 1.8,
        dark ? "rgba(147, 197, 253, 0.38)" : "rgba(63, 68, 78, 0.28)",
        dark ? "rgba(147, 197, 253, 0.12)" : "rgba(63, 68, 78, 0.10)",
        dark ? "#BAE6FD" : "#3F444E",
        dark ? "rgba(147, 197, 253, 0.58)" : "rgba(63, 68, 78, 0.24)",
        1.2,
      );

      drawRing(
        cx,
        cy,
        baseR * 1.44,
        baseR * 0.52,
        0.12 + smoothPy * 0.04,
        elapsedSec * 0.12 + 3.6,
        dark ? "rgba(203, 213, 225, 0.28)" : "rgba(36, 34, 31, 0.22)",
        dark ? "rgba(148, 163, 184, 0.09)" : "rgba(36, 34, 31, 0.08)",
        dark ? "#E2E8F0" : "#524E47",
        dark ? "rgba(226, 232, 240, 0.45)" : "rgba(63, 68, 78, 0.18)",
        1.05,
      );

      for (let i = 0; i < DUST_MOTES.length; i++) {
        const m = DUST_MOTES[i]!;
        const driftX = (m.nx * width + px * m.depth * 0.9 + Math.sin(elapsedSec * 0.18 + m.phase) * 6 + width) % width;
        const driftY = (m.ny * height + py * m.depth * 0.9 + Math.cos(elapsedSec * 0.15 + m.phase) * 6 + height) % height;
        const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(elapsedSec * m.speed + m.phase));
        const r = m.radius * (0.85 + m.depth * 0.55);
        ctx.fillStyle = dark
          ? `rgba(226, 232, 240, ${(0.22 + twinkle * 0.56 * m.depth).toFixed(3)})`
          : `rgba(36, 34, 31, ${(0.12 + twinkle * 0.30 * m.depth).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(driftX, driftY, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden || reducedMq.matches) return;
      smoothPx += (targetPx - smoothPx) * 0.06;
      smoothPy += (targetPy - smoothPy) * 0.06;
      render((now - startTime) / 1000);
      rafId = requestAnimationFrame(tick);
    };

    const startOrRenderOnce = () => {
      syncSize();
      if (document.hidden) {
        stopLoop();
        return;
      }
      if (reducedMq.matches) {
        stopLoop();
        smoothPx = 0;
        smoothPy = 0;
        render(0);
        return;
      }
      render((performance.now() - startTime) / 1000);
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMq.matches || e.pointerType === "touch") return;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const rx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ry = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetPx = Math.max(-1, Math.min(1, rx));
      targetPy = Math.max(-1, Math.min(1, ry));
    };

    const onPointerLeave = () => {
      targetPx = 0;
      targetPy = 0;
    };

    const onThemeChange = () => {
      if (reducedMq.matches) {
        render(0);
      }
    };

    const themeObserver = new MutationObserver(onThemeChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncSize();
            if (reducedMq.matches) render(0);
          })
        : null;
    resizeObserver?.observe(host);

    window.addEventListener("resize", startOrRenderOnce, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    document.addEventListener("visibilitychange", startOrRenderOnce);
    reducedMq.addEventListener("change", startOrRenderOnce);

    startTime = performance.now();
    startOrRenderOnce();

    return () => {
      stopLoop();
      themeObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", startOrRenderOnce);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      document.removeEventListener("visibilitychange", startOrRenderOnce);
      reducedMq.removeEventListener("change", startOrRenderOnce);
    };
  }, [host]);

  if (!host) return null;

  return createPortal(
    <canvas
      ref={canvasRef}
      className="auth-ambient-backdrop-canvas"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        display: "block",
      }}
    />,
    host,
  );
}
