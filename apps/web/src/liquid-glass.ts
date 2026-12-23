/**
 * Polyglot Platform — Optical Liquid Glass Refraction Engine
 *
 * Generates SVG Snell-law squircle displacement maps + RGB chromatic dispersion +
 * curved specular Fresnel rims for Chromium `backdrop-filter: url(#...)`, with
 * crisp non-muddy optical fallback on engines without SVG backdrop refraction.
 * Loaded dynamically inside `cinematic-runtime.ts` (0 KB in Basic mode).
 */

export type LiquidGlassVariant = "slab" | "card" | "pill";

export interface LiquidGlassPreset {
  bezelRatio: number;
  minBezel: number;
  maxBezel: number;
  scale: number;
  chromaticSpread: number;
  rippleAmp: number;
  specularStrength: number;
}

export const LIQUID_GLASS_PRESETS: Record<LiquidGlassVariant, LiquidGlassPreset> = {
  slab: {
    bezelRatio: 0.20,
    minBezel: 24,
    maxBezel: 46,
    scale: 62,
    chromaticSpread: 0.20,
    rippleAmp: 0.11,
    specularStrength: 0.96,
  },
  card: {
    bezelRatio: 0.22,
    minBezel: 18,
    maxBezel: 32,
    scale: 44,
    chromaticSpread: 0.18,
    rippleAmp: 0.08,
    specularStrength: 0.90,
  },
  pill: {
    bezelRatio: 0.36,
    minBezel: 12,
    maxBezel: 20,
    scale: 28,
    chromaticSpread: 0.15,
    rippleAmp: 0.04,
    specularStrength: 0.85,
  },
};

export const LIQUID_GLASS_SELECTOR = [
  "body [data-liquid-glass]:not([data-liquid-glass='off'])",
  ".spatial-course-capsule",
  ".spatial-hud-topbar",
  ".spatial-course-toggle-pill",
  ".spatial-control-pill",
  ".celestial-moon-menu",
  ".spatial-auth-modal-card",
  ".spatial-hud-card",
  ".canvas-instruction-pill",
  ".workspace .direct-action-deck",
  ".workspace .continue-card",
  ".workspace .review-card",
  ".workspace .calendar-card",
  ".workspace .course-card",
  ".workspace .stat-card",
  ".workspace .placement-card",
  ".workspace .card",
  ".workspace form",
  ".workspace .panel",
  ".workspace .settings-card",
  ".workspace .quick-srs-widget",
  ".workspace .mock-exam-card",
  ".workspace .admin-table-wrap",
  ".workspace .curriculum-admin",
  ".workspace .admin-exam-reviews",
  ".workspace .vault-filter-panel",
  ".workspace .lesson-card",
  ".workspace .lesson-search-bar-panel",
  ".workspace .unit-card",
  ".workspace .vault-card",
  ".workspace .vault-resource-card",
  ".workspace .vault-detail-drawer",
  ".vault-drawer-panel",
  ".workspace .rank-hero-strip",
  ".workspace .podium-card",
  ".workspace .game-arena-card",
  ".workspace .game-card",
  ".workspace .pet-stage-card",
  ".workspace .pet-mission-card",
  ".auth-card-liquid",
  ".auth-panel",
  ".auth-story",
  ".spatial-modal-content",
  ".modal-panel",
  ".workspace .topbar",
].join(", ");

const SVG_CONTAINER_ID = "polyglot-liquid-glass-defs";
const FILTER_PREFIX = "polyglot-lg-";
const MAX_CACHED_FILTERS = 24;
const MAX_MAP_DIM = 96;

interface FilterCacheEntry {
  id: string;
  key: string;
  filterEl: SVGElement;
}

const filterCache = new Map<string, FilterCacheEntry>();
let filterSeq = 0;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function computeLiquidGlassVectors(
  width: number,
  height: number,
  radius: number,
  preset: LiquidGlassPreset,
): {
  width: number;
  height: number;
  dispRgba: Uint8ClampedArray;
  specRgba: Uint8ClampedArray;
} {
  const safeW = Math.max(16, Math.round(width));
  const safeH = Math.max(16, Math.round(height));
  const maxR = Math.min(safeW, safeH) / 2;
  const r = clamp(radius, 0, maxR);
  const bezel = clamp(
    Math.min(safeW, safeH) * preset.bezelRatio,
    Math.min(preset.minBezel, maxR),
    Math.max(4, Math.min(preset.maxBezel, maxR)),
  );

  const count = safeW * safeH * 4;
  const dispRgba = new Uint8ClampedArray(count);
  const specRgba = new Uint8ClampedArray(count);

  const halfW = safeW / 2;
  const halfH = safeH / 2;
  const innerW = Math.max(0, halfW - r);
  const innerH = Math.max(0, halfH - r);

  // Air (1.0) -> optical glass (1.52) normalization
  const etaInv = 1 / 1.52;

  // Directional studio light vectors for crisp upper bevel + bottom cyan caustic
  const lx1 = -0.25;
  const ly1 = -0.92;
  const lz1 = 0.30;
  const len1 = Math.hypot(lx1, ly1, lz1);
  const lTopX = lx1 / len1;
  const lTopY = ly1 / len1;
  const lTopZ = lz1 / len1;

  const lx2 = 0.45;
  const ly2 = 0.82;
  const lz2 = 0.35;
  const len2 = Math.hypot(lx2, ly2, lz2);
  const lBotX = lx2 / len2;
  const lBotY = ly2 / len2;
  const lBotZ = lz2 / len2;

  for (let py = 0; py < safeH; py++) {
    const cy = py + 0.5 - halfH;
    const ay = Math.abs(cy);
    const qy = ay - innerH;
    const vNorm = (py + 0.5) / safeH;

    for (let px = 0; px < safeW; px++) {
      const idx = (py * safeW + px) * 4;
      const cx = px + 0.5 - halfW;
      const ax = Math.abs(cx);
      const qx = ax - innerW;
      const uNorm = (px + 0.5) / safeW;

      const mx = Math.max(qx, 0);
      const my = Math.max(qy, 0);
      const outDist = Math.hypot(mx, my);
      const inDist = Math.min(Math.max(qx, qy), 0);
      const sdf = outDist + inDist - r;

      if (sdf > 0) {
        dispRgba[idx] = 128;
        dispRgba[idx + 1] = 128;
        dispRgba[idx + 2] = 128;
        dispRgba[idx + 3] = 255;
        continue;
      }

      // Outward unit normal at rounded-rectangle boundary
      let nx = 0;
      let ny = 0;
      if (outDist > 1e-5) {
        nx = ((cx >= 0 ? 1 : -1) * mx) / outDist;
        ny = ((cy >= 0 ? 1 : -1) * my) / outDist;
      } else if (qx >= qy) {
        nx = cx >= 0 ? 1 : -1;
      } else {
        ny = cy >= 0 ? 1 : -1;
      }

      const depth = -sdf;
      if (depth >= bezel) {
        if (preset.rippleAmp > 0) {
          const waveA =
            Math.sin(uNorm * 4.4 + vNorm * 2.1) *
            Math.cos(vNorm * 3.8 - uNorm * 1.7);
          const waveB =
            Math.cos(uNorm * 3.9 - vNorm * 2.5) *
            Math.sin(vNorm * 4.2 + uNorm * 1.4);
          dispRgba[idx] = Math.round(128 + clamp(waveA * preset.rippleAmp, -1, 1) * 127);
          dispRgba[idx + 1] = Math.round(128 + clamp(waveB * preset.rippleAmp, -1, 1) * 127);
        } else {
          dispRgba[idx] = 128;
          dispRgba[idx + 1] = 128;
        }
        dispRgba[idx + 2] = 128;
        dispRgba[idx + 3] = 255;
        continue;
      }

      const t = depth / Math.max(1e-4, bezel);

      // Convex squircle dome: (1 - (1 - t)^4)^0.25 with broad optical lens rim
      const omt = 1 - t;
      const omt2 = omt * omt;
      const omt3 = omt2 * omt;
      const omt4 = omt2 * omt2;
      const dome = Math.sqrt(Math.sqrt(Math.max(1e-6, 1 - omt4)));
      const dSafe = Math.max(1e-4, dome);
      const rawSlope = Math.min(3.5, omt3 / (dSafe * dSafe * dSafe));
      const bezelMag = Math.pow(omt, 1.28);
      const snellWeight = clamp(rawSlope * (1 - etaInv * 0.45), 0.2, 1.4);
      const opticalMag = clamp(bezelMag * (0.76 + 0.24 * snellWeight), 0, 1);

      // Smooth interior fluid optical waves faded smoothly inward from bezel
      let rippleX = 0;
      let rippleY = 0;
      if (preset.rippleAmp > 0) {
        const interiorFade = 0.28 + 0.72 * Math.sin(t * Math.PI * 0.5);
        const waveA =
          Math.sin(uNorm * 4.4 + vNorm * 2.1) *
          Math.cos(vNorm * 3.8 - uNorm * 1.7);
        const waveB =
          Math.cos(uNorm * 3.9 - vNorm * 2.5) *
          Math.sin(vNorm * 4.2 + uNorm * 1.4);
        rippleX = waveA * preset.rippleAmp * interiorFade;
        rippleY = waveB * preset.rippleAmp * interiorFade;
      }

      const dx = clamp(-nx * opticalMag + rippleX, -1, 1);
      const dy = clamp(-ny * opticalMag + rippleY, -1, 1);

      dispRgba[idx] = Math.round(128 + dx * 127);
      dispRgba[idx + 1] = Math.round(128 + dy * 127);
      dispRgba[idx + 2] = 128;
      dispRgba[idx + 3] = 255;

      // 3D curved bevel normal for specular Fresnel lip + lower cyan caustic
      if (preset.specularStrength > 0) {
        const nz = 1 / Math.hypot(nx * rawSlope, ny * rawSlope, 1);
        const bnx = nx * rawSlope * nz;
        const bny = ny * rawSlope * nz;
        const fresnel = Math.pow(clamp(1 - nz, 0, 1), 1.6);
        const edgeEnvelope = Math.pow(omt, 1.45);

        const topDot = clamp(bnx * lTopX + bny * lTopY + nz * lTopZ, 0, 1);
        const topCatch = topDot * topDot * topDot;
        const botCatch = Math.pow(
          clamp(bnx * lBotX + bny * lBotY + nz * lBotZ, 0, 1),
          2.6,
        );

        const topIntensity =
          (topCatch * 0.92 + fresnel * 0.38) *
          edgeEnvelope *
          preset.specularStrength;
        const botIntensity =
          (botCatch * 0.62 + fresnel * 0.22) *
          edgeEnvelope *
          preset.specularStrength;

        const rCol = clamp((topIntensity * 255 + botIntensity * 110) * 1.0, 0, 255);
        const gCol = clamp((topIntensity * 255 + botIntensity * 212) * 1.0, 0, 255);
        const bCol = clamp((topIntensity * 255 + botIntensity * 252) * 1.0, 0, 255);
        const aCol = clamp(Math.max(topIntensity, botIntensity) * 235, 0, 255);

        specRgba[idx] = Math.round(rCol);
        specRgba[idx + 1] = Math.round(gCol);
        specRgba[idx + 2] = Math.round(bCol);
        specRgba[idx + 3] = Math.round(aCol);
      }
    }
  }

  return { width: safeW, height: safeH, dispRgba, specRgba };
}

export function supportsSvgBackdropRefraction(): boolean {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof CSS === "undefined" ||
    typeof CSS.supports !== "function"
  ) {
    return false;
  }
  const hasBackdrop =
    CSS.supports("backdrop-filter", "url(#a)") ||
    CSS.supports("-webkit-backdrop-filter", "url(#a)");
  if (!hasBackdrop) return false;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isBlink = /Chrome|Chromium|Edg|OPR|CriOS/.test(ua);
  const isGecko = /Firefox|FxiOS/.test(ua);
  return isBlink && !isGecko;
}

export function buildLiquidGlassFilterMarkup(
  id: string,
  width: number,
  height: number,
  dispDataUrl: string,
  specDataUrl: string,
  preset: LiquidGlassPreset,
  singlePass = false,
): string {
  const safeW = Math.max(16, Math.round(width));
  const safeH = Math.max(16, Math.round(height));
  const spread = clamp(preset.chromaticSpread, 0, 0.4);
  const scaleG = Math.max(1, Math.round(preset.scale));

  if (singlePass || spread <= 0) {
    return [
      `<filter id="${id}" x="0%" y="0%" width="100%" height="100%" filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`,
      `<feImage href="${dispDataUrl}" xlink:href="${dispDataUrl}" x="0" y="0" width="${safeW}" height="${safeH}" preserveAspectRatio="none" result="dispMap" />`,
      `<feDisplacementMap in="SourceGraphic" in2="dispMap" scale="${scaleG}" xChannelSelector="R" yChannelSelector="G" result="refracted" />`,
      `<feImage href="${specDataUrl}" xlink:href="${specDataUrl}" x="0" y="0" width="${safeW}" height="${safeH}" preserveAspectRatio="none" result="specMap" />`,
      `<feBlend in="refracted" in2="specMap" mode="screen" />`,
      `</filter>`,
    ].join("");
  }

  const scaleR = Math.max(scaleG + 1, Math.round(preset.scale * (1 + spread)));
  const scaleB = Math.max(1, Math.round(preset.scale * (1 - spread)));

  return [
    `<filter id="${id}" x="0%" y="0%" width="100%" height="100%" filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`,
    `<feImage href="${dispDataUrl}" xlink:href="${dispDataUrl}" x="0" y="0" width="${safeW}" height="${safeH}" preserveAspectRatio="none" result="dispMap" />`,
    `<feDisplacementMap in="SourceGraphic" in2="dispMap" scale="${scaleR}" xChannelSelector="R" yChannelSelector="G" result="dispR" />`,
    `<feDisplacementMap in="SourceGraphic" in2="dispMap" scale="${scaleG}" xChannelSelector="R" yChannelSelector="G" result="dispG" />`,
    `<feDisplacementMap in="SourceGraphic" in2="dispMap" scale="${scaleB}" xChannelSelector="R" yChannelSelector="G" result="dispB" />`,
    `<feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chanR" />`,
    `<feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chanG" />`,
    `<feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="chanB" />`,
    `<feBlend in="chanR" in2="chanG" mode="screen" result="rg" />`,
    `<feBlend in="rg" in2="chanB" mode="screen" result="rgb" />`,
    `<feComposite in="rgb" in2="dispG" operator="in" result="refracted" />`,
    `<feImage href="${specDataUrl}" xlink:href="${specDataUrl}" x="0" y="0" width="${safeW}" height="${safeH}" preserveAspectRatio="none" result="specMap" />`,
    `<feBlend in="refracted" in2="specMap" mode="screen" />`,
    `</filter>`,
  ].join("");
}

function rgbaToPngDataUrl(
  width: number,
  height: number,
  rgba: Uint8ClampedArray,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const imgData = ctx.createImageData(width, height);
  imgData.data.set(rgba);
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL("image/png");
}

export function resolveVariant(el: Element): LiquidGlassVariant {
  const attr = el.getAttribute("data-liquid-glass");
  if (attr === "slab" || attr === "card" || attr === "pill") return attr;
  if (
    el.classList.contains("spatial-hud-topbar") ||
    el.classList.contains("spatial-course-toggle-pill") ||
    el.classList.contains("spatial-control-pill") ||
    el.classList.contains("canvas-instruction-pill") ||
    el.classList.contains("topbar")
  ) {
    return "pill";
  }
  if (
    el.classList.contains("spatial-course-capsule") ||
    el.classList.contains("celestial-moon-menu") ||
    el.classList.contains("spatial-auth-modal-card") ||
    el.classList.contains("spatial-hud-card") ||
    el.classList.contains("direct-action-deck") ||
    el.classList.contains("auth-card-liquid") ||
    el.classList.contains("auth-panel") ||
    el.classList.contains("auth-story") ||
    el.classList.contains("vault-drawer-panel") ||
    el.classList.contains("vault-detail-drawer") ||
    el.classList.contains("spatial-modal-content") ||
    el.classList.contains("pet-stage-card") ||
    el.classList.contains("settings-card")
  ) {
    return "slab";
  }
  return "card";
}

function isReducedMode(
  reducedTransparencyQuery: MediaQueryList | null,
  forcedColorsQuery: MediaQueryList | null,
): boolean {
  return Boolean(reducedTransparencyQuery?.matches || forcedColorsQuery?.matches);
}

let activeTeardown: (() => void) | null = null;

export function destroyLiquidGlass(): void {
  activeTeardown?.();
  activeTeardown = null;
}

export function initLiquidGlass(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }
  destroyLiquidGlass();

  const root = document.documentElement;
  const canRefract = supportsSvgBackdropRefraction();
  const reducedTransparencyQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-transparency: reduce)")
      : null;
  const forcedColorsQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(forced-colors: active)")
      : null;
  const reducedMotionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  const finePointerQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(hover: hover) and (pointer: fine)")
      : null;

  let svgEl: SVGSVGElement | null = null;
  let defsEl: SVGDefsElement | null = null;

  const ensureSvgContainer = (): SVGDefsElement | null => {
    if (defsEl?.isConnected) return defsEl;
    const existing = document.getElementById(SVG_CONTAINER_ID);
    if (existing instanceof SVGSVGElement) {
      svgEl = existing;
      const d = existing.querySelector("defs");
      if (d) {
        defsEl = d;
        return defsEl;
      }
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = SVG_CONTAINER_ID;
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    svg.style.position = "fixed";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.pointerEvents = "none";
    svg.style.overflow = "hidden";
    svg.style.opacity = "0";
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    svg.appendChild(defs);
    document.body.appendChild(svg);
    svgEl = svg;
    defsEl = defs;
    return defsEl;
  };

  const trackedElements = new Set<HTMLElement>();
  const elementFilterKey = new WeakMap<HTMLElement, string>();

  const clearElementGlass = (el: HTMLElement) => {
    el.removeAttribute("data-liquid-glass-active");
    el.style.removeProperty("--lg-filter");
    el.style.removeProperty("--lg-mx");
    el.style.removeProperty("--lg-my");
    elementFilterKey.delete(el);
  };

  const getOrCreateFilterId = (
    w: number,
    h: number,
    r: number,
    variant: LiquidGlassVariant,
  ): string | null => {
    const qW = Math.max(32, Math.round(w / 64) * 64);
    const qH = Math.max(32, Math.round(h / 64) * 64);
    const qR = Math.max(0, Math.round(r / 8) * 8);
    const key = `${variant}:${qW}x${qH}:${qR}`;

    const cached = filterCache.get(key);
    if (cached && cached.filterEl.isConnected) {
      filterCache.delete(key);
      filterCache.set(key, cached);
      return cached.id;
    }

    const defs = ensureSvgContainer();
    if (!defs) return null;

    const maxEdge = Math.max(qW, qH);
    const ratio = maxEdge > MAX_MAP_DIM ? MAX_MAP_DIM / maxEdge : 1;
    const mapW = Math.max(16, Math.round(qW * ratio));
    const mapH = Math.max(16, Math.round(qH * ratio));
    const mapR = qR * ratio;
    const preset = LIQUID_GLASS_PRESETS[variant];
    const scaledPreset: LiquidGlassPreset = {
      ...preset,
      minBezel: Math.max(3, Math.round(preset.minBezel * ratio)),
      maxBezel: Math.max(6, Math.round(preset.maxBezel * ratio)),
    };

    const { dispRgba, specRgba } = computeLiquidGlassVectors(
      mapW,
      mapH,
      mapR,
      scaledPreset,
    );
    const dispDataUrl = rgbaToPngDataUrl(mapW, mapH, dispRgba);
    const specDataUrl = rgbaToPngDataUrl(mapW, mapH, specRgba);
    if (!dispDataUrl || !specDataUrl) return null;

    const id = `${FILTER_PREFIX}${++filterSeq}`;
    const markup = buildLiquidGlassFilterMarkup(
      id,
      qW,
      qH,
      dispDataUrl,
      specDataUrl,
      preset,
      true,
    );
    const wrapper = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wrapper.innerHTML = markup;
    const filterEl = wrapper.firstElementChild;
    if (!(filterEl instanceof SVGElement)) return null;

    while (filterCache.size >= MAX_CACHED_FILTERS) {
      const oldestKey = filterCache.keys().next().value;
      if (!oldestKey) break;
      const oldest = filterCache.get(oldestKey);
      filterCache.delete(oldestKey);
      oldest?.filterEl.remove();
      if (oldest) {
        const evictedRef = `url(#${oldest.id})`;
        for (const tracked of trackedElements) {
          if (tracked.style.getPropertyValue("--lg-filter") === evictedRef) {
            tracked.style.removeProperty("--lg-filter");
            elementFilterKey.delete(tracked);
          }
        }
      }
    }

    defs.appendChild(filterEl);
    filterCache.set(key, { id, key, filterEl });
    return id;
  };

  const readGlassMetric = (el: HTMLElement, refractActive: boolean) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 24) return null;
    const parsedRadius = refractActive
      ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 18
      : 18;
    return { el, width: rect.width, height: rect.height, parsedRadius };
  };

  const commitGlassMetric = (
    metric: NonNullable<ReturnType<typeof readGlassMetric>>,
    refractActive: boolean,
  ) => {
    const { el, width, height, parsedRadius } = metric;
    el.setAttribute("data-liquid-glass-active", "true");
    if (!refractActive) {
      el.style.removeProperty("--lg-filter");
      elementFilterKey.delete(el);
      return;
    }
    const variant = resolveVariant(el);
    const qW = Math.max(32, Math.round(width / 64) * 64);
    const qH = Math.max(32, Math.round(height / 64) * 64);
    const qR = Math.max(0, Math.round(parsedRadius / 8) * 8);
    const targetKey = `${variant}:${qW}x${qH}:${qR}`;

    if (elementFilterKey.get(el) === targetKey && el.style.getPropertyValue("--lg-filter")) {
      return;
    }
    const id = getOrCreateFilterId(width, height, parsedRadius, variant);
    if (id) {
      el.style.setProperty("--lg-filter", `url(#${id})`);
      elementFilterKey.set(el, targetKey);
    }
  };

  const applyElementGlass = (el: HTMLElement, refractActive: boolean) => {
    const metric = readGlassMetric(el, refractActive);
    if (metric) commitGlassMetric(metric, refractActive);
  };

  let scanRaf: number | null = null;
  const resizeObserver =
    typeof ResizeObserver === "function"
      ? new ResizeObserver((entries) => {
          const reduced = isReducedMode(reducedTransparencyQuery, forcedColorsQuery);
          if (reduced) return;
          const refractActive = canRefract && !reduced;
          const metrics = entries
            .map((entry) =>
              entry.target instanceof HTMLElement && trackedElements.has(entry.target)
                ? readGlassMetric(entry.target, refractActive)
                : null,
            )
            .filter((m): m is NonNullable<typeof m> => m !== null);
          for (const metric of metrics) {
            commitGlassMetric(metric, refractActive);
          }
        })
      : null;

  const scanTargets = () => {
    scanRaf = null;
    const reduced = isReducedMode(reducedTransparencyQuery, forcedColorsQuery);
    if (reduced) {
      root.setAttribute("data-liquid-glass", "reduced");
      for (const el of Array.from(trackedElements)) {
        clearElementGlass(el);
        resizeObserver?.unobserve(el);
        trackedElements.delete(el);
      }
      return;
    }

    root.setAttribute("data-liquid-glass", canRefract ? "refract" : "fallback");
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(LIQUID_GLASS_SELECTOR),
    );
    const eligible = new Set<HTMLElement>();

    for (const el of candidates) {
      if (el === root || el === document.body) continue;
      if (el.getAttribute("data-liquid-glass") === "off") continue;
      if (el.closest(".exam-focus, .study-focus, [data-liquid-glass='off']")) continue;
      const parentGlass = el.parentElement?.closest<HTMLElement>(LIQUID_GLASS_SELECTOR);
      if (
        parentGlass &&
        parentGlass !== root &&
        parentGlass !== document.body &&
        parentGlass.getAttribute("data-liquid-glass") !== "off"
      ) {
        continue;
      }
      eligible.add(el);
    }

    for (const oldEl of Array.from(trackedElements)) {
      if (!oldEl.isConnected || !eligible.has(oldEl)) {
        if (oldEl.isConnected) clearElementGlass(oldEl);
        resizeObserver?.unobserve(oldEl);
        trackedElements.delete(oldEl);
      }
    }

    // Phase 1 (DOM reads before writes to avoid interleaved layout reflows)
    const measured: NonNullable<ReturnType<typeof readGlassMetric>>[] = [];
    for (const el of eligible) {
      if (!trackedElements.has(el)) {
        trackedElements.add(el);
        resizeObserver?.observe(el);
      }
      const m = readGlassMetric(el, canRefract);
      if (m) measured.push(m);
    }
    // Phase 2 (DOM writes)
    for (const m of measured) {
      commitGlassMetric(m, canRefract);
    }
  };

  const scheduleScan = () => {
    if (scanRaf !== null) return;
    if (typeof requestAnimationFrame === "function") {
      scanRaf = requestAnimationFrame(scanTargets);
    } else {
      scanTargets();
    }
  };

  let mutationTimer: ReturnType<typeof setTimeout> | null = null;
  const scheduleDebouncedScan = () => {
    if (mutationTimer !== null) clearTimeout(mutationTimer);
    mutationTimer = setTimeout(() => {
      mutationTimer = null;
      scheduleScan();
    }, 120);
  };

  const mutationObserver =
    typeof MutationObserver === "function"
      ? new MutationObserver((records) => {
          for (const r of records) {
            if (r.target instanceof Element && r.target.closest(`#${SVG_CONTAINER_ID}`)) {
              return;
            }
          }
          scheduleDebouncedScan();
        })
      : null;

  const rootHost = document.getElementById("root");
  if (rootHost) {
    mutationObserver?.observe(rootHost, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-liquid-glass"],
    });
  }
  mutationObserver?.observe(document.body, { childList: true });

  // Delegated pointermove Fresnel glint tracking (throttled, paused during scroll)
  let hoverRaf: number | null = null;
  let hoveredCard: HTMLElement | null = null;
  let isScrolling = false;
  let scrollIdleTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPointerUpdate = 0;

  const onScroll = () => {
    isScrolling = true;
    if (scrollIdleTimer !== null) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => {
      scrollIdleTimer = null;
      isScrolling = false;
    }, 140);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (
      isScrolling ||
      reducedMotionQuery?.matches ||
      (finePointerQuery && !finePointerQuery.matches) ||
      isReducedMode(reducedTransparencyQuery, forcedColorsQuery)
    ) {
      return;
    }
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - lastPointerUpdate < 48) return;
    const target =
      e.target instanceof Element
        ? e.target.closest<HTMLElement>("[data-liquid-glass-active]")
        : null;
    if (!target || target.closest(".exam-focus, .study-focus, [data-liquid-glass='off']")) return;
    lastPointerUpdate = now;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const mx = `${clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100).toFixed(1)}%`;
    const my = `${clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100).toFixed(1)}%`;
    hoveredCard = target;
    if (hoverRaf !== null) cancelAnimationFrame(hoverRaf);
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = null;
      if (!isScrolling && hoveredCard === target && target.isConnected) {
        target.style.setProperty("--lg-mx", mx);
        target.style.setProperty("--lg-my", my);
      }
    });
  };

  const onPointerOut = (e: PointerEvent) => {
    if (!hoveredCard) return;
    const related =
      typeof Node !== "undefined" && e.relatedTarget instanceof Node
        ? e.relatedTarget
        : null;
    if (related && hoveredCard.contains(related)) return;
    hoveredCard.style.removeProperty("--lg-mx");
    hoveredCard.style.removeProperty("--lg-my");
    hoveredCard = null;
  };

  if (typeof window !== "undefined") {
    window.addEventListener?.("scroll", onScroll, { passive: true });
  }
  document.addEventListener?.("pointermove", onPointerMove, { passive: true });
  document.addEventListener?.("pointerout", onPointerOut, { passive: true });

  const onEnvChange = () => scheduleScan();
  reducedTransparencyQuery?.addEventListener?.("change", onEnvChange);
  forcedColorsQuery?.addEventListener?.("change", onEnvChange);

  scanTargets();

  const cleanup = () => {
    if (mutationTimer !== null) {
      clearTimeout(mutationTimer);
      mutationTimer = null;
    }
    if (scrollIdleTimer !== null) {
      clearTimeout(scrollIdleTimer);
      scrollIdleTimer = null;
    }
    if (scanRaf !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(scanRaf);
      scanRaf = null;
    }
    if (hoverRaf !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(hoverRaf);
      hoverRaf = null;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener?.("scroll", onScroll);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener?.("pointermove", onPointerMove);
      document.removeEventListener?.("pointerout", onPointerOut);
      document.getElementById(SVG_CONTAINER_ID)?.remove();
    }
    reducedTransparencyQuery?.removeEventListener?.("change", onEnvChange);
    forcedColorsQuery?.removeEventListener?.("change", onEnvChange);
    mutationObserver?.disconnect();
    resizeObserver?.disconnect();
    for (const el of Array.from(trackedElements)) {
      clearElementGlass(el);
    }
    trackedElements.clear();
    hoveredCard = null;
    filterCache.clear();
    svgEl?.remove();
    svgEl = null;
    defsEl = null;
    root.removeAttribute("data-liquid-glass");
  };

  activeTeardown = cleanup;
  return cleanup;
}
