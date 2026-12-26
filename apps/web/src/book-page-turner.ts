export const PAGE_FLIP_COMMIT_PROGRESS = 0.35;
export const PAGE_FLIP_COMMIT_VELOCITY = 0.55;
export const PAGE_FLIP_DRAG_DEADZONE_PX = 6;
export const PAGE_CURL_ANIMATION_MS = 520;
export const PAGE_CURL_SETTLE_MS = 180;
export const DESKTOP_BOOK_MIN_WIDTH_PX = 861;

export type PageFlipDirection = "forward" | "backward";
export type BookFolioSide = "left" | "right";

export interface BookSpreadLayout {
  formSide: BookFolioSide;
  showcaseSide: BookFolioSide;
  dragDirection: PageFlipDirection;
}

export interface CurlPoint {
  x: number;
  y: number;
}

export interface CurlPercentPoint {
  xPct: number;
  yPct: number;
}

export interface DiagonalPageCurlGeometry {
  active: boolean;
  progress: number;
  corner: CurlPoint;
  revealedPolygon: CurlPercentPoint[];
  outgoingPolygon: CurlPercentPoint[];
  backFacePolygon: CurlPercentPoint[];
  revealedClipPath: string;
  backFaceClipPath: string;
  foldMidXPct: number;
  foldMidYPct: number;
  foldLengthPx: number;
  foldAngleDeg: number;
  normalCssDeg: number;
  shadowOpacity: number;
  highlightOpacity: number;
}

export interface SpreadPageCurlGeometry extends DiagonalPageCurlGeometry {
  backFaceCorner: CurlPoint;
  backFaceRotationDeg: number;
  backFaceUnclippedPolygon: CurlPoint[];
  backFaceLocalClipPolygon: CurlPercentPoint[];
  backFaceLocalClipPath: string;
  backFaceLocalFoldMidXPct: number;
  backFaceLocalFoldMidYPct: number;
  backFaceLocalFoldAngleDeg: number;
  spreadWidth: number;
  spreadHeight: number;
}

const INTERACTIVE_TAGS = new Set([
  "INPUT",
  "BUTTON",
  "A",
  "LABEL",
  "SELECT",
  "TEXTAREA",
  "OPTION",
]);

export function resolveBookSpreadLayout(isRegister: boolean): BookSpreadLayout {
  if (isRegister) {
    return {
      formSide: "left",
      showcaseSide: "right",
      dragDirection: "backward",
    };
  }
  return {
    formSide: "right",
    showcaseSide: "left",
    dragDirection: "forward",
  };
}

export function shouldEnableBookPageCurl({
  presentationMode,
  viewportWidth,
}: {
  presentationMode: "basic" | "cinematic";
  reducedMotion?: boolean;
  viewportWidth?: number;
}): boolean {
  if (presentationMode === "cinematic") return false;
  if (typeof viewportWidth === "number" && viewportWidth < DESKTOP_BOOK_MIN_WIDTH_PX) {
    return false;
  }
  return true;
}

export function isInteractiveFormElement(
  tagName: string,
  isCurlTrigger: boolean,
): boolean {
  if (isCurlTrigger) return false;
  return INTERACTIVE_TAGS.has(tagName.toUpperCase());
}

export function shouldInitiateBookDrag({
  targetTagName,
  isCurlTrigger,
  hasInteractiveAncestor,
  pointerType,
  button,
}: {
  targetTagName: string;
  isCurlTrigger: boolean;
  hasInteractiveAncestor: boolean;
  pointerType?: string;
  button?: number;
}): boolean {
  if (pointerType === "mouse" && typeof button === "number" && button !== 0) {
    return false;
  }
  if (isCurlTrigger) return true;
  if (hasInteractiveAncestor) return false;
  return !isInteractiveFormElement(targetTagName, false);
}

export function clampFlipProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function computeDragFlipProgress({
  direction,
  deltaX,
  pageWidth,
}: {
  direction: PageFlipDirection;
  deltaX: number;
  pageWidth: number;
}): number {
  const effectiveWidth = Math.max(160, pageWidth * 0.78);
  const directionalDelta = direction === "forward" ? -deltaX : deltaX;
  if (directionalDelta <= 0) return 0;
  return clampFlipProgress(directionalDelta / effectiveWidth);
}

export function shouldCommitPageFlip({
  progress,
  velocityPxPerMs,
  direction,
}: {
  progress: number;
  velocityPxPerMs: number;
  direction: PageFlipDirection;
}): boolean {
  const directionalVelocity =
    direction === "forward" ? -velocityPxPerMs : velocityPxPerMs;
  return (
    clampFlipProgress(progress) >= PAGE_FLIP_COMMIT_PROGRESS ||
    directionalVelocity >= PAGE_FLIP_COMMIT_VELOCITY
  );
}

export function resolveLeafAngleDeg(
  direction: PageFlipDirection,
  progress: number,
): number {
  const p = clampFlipProgress(progress);
  const angle = direction === "forward" ? -p * 180 : -180 + p * 180;
  return angle === 0 ? 0 : angle;
}

export interface SpinePageTurnGeometry {
  active: boolean;
  progress: number;
  rotateYDeg: number;
  stripCount: 0;
  elevationScale: 1;
  transformOrigin: "left center" | "right center";
  sheenOpacity: number;
  sheenPosPct: number;
  spineShadowOpacity: number;
  castShadowOpacity: number;
  castShadowWidthPct: number;
  edgeHighlightOpacity: number;
}

export function computeSpinePageTurn({
  direction,
  progress,
}: {
  direction: PageFlipDirection;
  progress: number;
}): SpinePageTurnGeometry {
  const p = clampFlipProgress(progress);
  const arc = p <= 0.0005 || p >= 0.9995 ? 0 : Math.sin(p * Math.PI);
  const rawAngle = direction === "forward" ? -p * 180 : p * 180;
  const rotateYDeg = Math.abs(rawAngle) < 1e-4 ? 0 : Number(rawAngle.toFixed(2));
  const sheenPosPct = Number(
    (direction === "forward" ? 78 - p * 56 : 22 + p * 56).toFixed(2),
  );
  return {
    active: p > 0.001,
    progress: p,
    rotateYDeg,
    stripCount: 0,
    elevationScale: 1,
    transformOrigin: direction === "forward" ? "left center" : "right center",
    sheenOpacity: Number((arc * 0.42).toFixed(3)),
    sheenPosPct,
    spineShadowOpacity: Number((arc * 0.48).toFixed(3)),
    castShadowOpacity: Number((arc * 0.36).toFixed(3)),
    castShadowWidthPct: Number((18 + arc * 42).toFixed(2)),
    edgeHighlightOpacity: Number((arc * 0.55).toFixed(3)),
  };
}

export function resolveFoldShadowOpacity(progress: number): number {
  const p = clampFlipProgress(progress);
  return Number((Math.sin(p * Math.PI) * 0.42).toFixed(3));
}

function clipPolygonHalfPlane(
  polygon: readonly CurlPoint[],
  evalFn: (p: CurlPoint) => number,
): CurlPoint[] {
  if (polygon.length === 0) return [];
  const out: CurlPoint[] = [];
  const eps = 1e-6;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % polygon.length]!;
    const da = evalFn(a);
    const db = evalFn(b);
    const aIn = da >= -eps;
    const bIn = db >= -eps;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const denom = da - db;
      const t = Math.abs(denom) > eps ? da / denom : 0;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    } else if (!aIn && bIn) {
      const denom = da - db;
      const t = Math.abs(denom) > eps ? da / denom : 0;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      out.push(b);
    }
  }
  return out;
}

function clipPolygonToPageBox(
  polygon: readonly CurlPoint[],
  width: number,
  height: number,
): CurlPoint[] {
  let pts = clipPolygonHalfPlane(polygon, (p) => p.x);
  pts = clipPolygonHalfPlane(pts, (p) => width - p.x);
  pts = clipPolygonHalfPlane(pts, (p) => p.y);
  pts = clipPolygonHalfPlane(pts, (p) => height - p.y);
  return pts;
}

function toPercentPolygon(
  pts: readonly CurlPoint[],
  width: number,
  height: number,
): CurlPercentPoint[] {
  return pts.map((p) => ({
    xPct: Number(Math.max(0, Math.min(100, (p.x / width) * 100)).toFixed(2)),
    yPct: Number(Math.max(0, Math.min(100, (p.y / height) * 100)).toFixed(2)),
  }));
}

function formatClipPath(
  pts: readonly CurlPercentPoint[],
  fallbackX: number,
  fallbackY: number,
): string {
  if (pts.length < 3) {
    return `polygon(${fallbackX}% ${fallbackY}%, ${fallbackX}% ${fallbackY}%, ${fallbackX}% ${fallbackY}%)`;
  }
  return `polygon(${pts.map((p) => `${p.xPct}% ${p.yPct}%`).join(", ")})`;
}

export function clampCurlCornerToSpine({
  x,
  y,
  pageWidth,
  pageHeight,
  direction,
}: {
  x: number;
  y: number;
  pageWidth: number;
  pageHeight: number;
  direction: PageFlipDirection;
}): CurlPoint {
  const W = Math.max(1, Number.isFinite(pageWidth) ? pageWidth : 460);
  const H = Math.max(1, Number.isFinite(pageHeight) ? pageHeight : 560);
  const diag = Math.hypot(W, H);
  let xf = direction === "forward" ? x : W - x;
  let yf = Number.isFinite(y) ? y : H;
  if (!Number.isFinite(xf)) xf = W;
  xf = Math.max(-W, Math.min(W, xf));
  yf = Math.max(0, Math.min(H, yf));

  for (let pass = 0; pass < 2; pass++) {
    const dyBottom = yf - H;
    const rBottom = Math.hypot(xf, dyBottom);
    if (rBottom > W && rBottom > 1e-6) {
      const scale = W / rBottom;
      xf *= scale;
      yf = H + dyBottom * scale;
    }
    const rTop = Math.hypot(xf, yf);
    if (rTop > diag && rTop > 1e-6) {
      const scale = diag / rTop;
      xf *= scale;
      yf *= scale;
    }
    yf = Math.max(0, Math.min(H, yf));
    xf = Math.max(-W, Math.min(W, xf));
  }

  return {
    x: direction === "forward" ? xf : W - xf,
    y: yf,
  };
}

export function sampleCurlTrajectoryPoint({
  direction,
  progress,
  pageWidth,
  pageHeight,
}: {
  direction: PageFlipDirection;
  progress: number;
  pageWidth: number;
  pageHeight: number;
}): CurlPoint {
  const W = Math.max(1, pageWidth);
  const H = Math.max(1, pageHeight);
  const p = clampFlipProgress(progress);
  const xf = W * (1 - 2 * p);
  const lift = Math.sin(p * Math.PI) * Math.min(H * 0.32, W * 0.34);
  const y = H - lift;
  const x = direction === "forward" ? xf : W - xf;
  return clampCurlCornerToSpine({ x, y, pageWidth: W, pageHeight: H, direction });
}

export function resolveDragCurlCorner({
  direction,
  deltaX,
  deltaY,
  pageWidth,
  pageHeight,
}: {
  direction: PageFlipDirection;
  deltaX: number;
  deltaY: number;
  pageWidth: number;
  pageHeight: number;
}): CurlPoint {
  const W = Math.max(1, pageWidth);
  const H = Math.max(1, pageHeight);
  const progress = computeDragFlipProgress({ direction, deltaX, pageWidth: W });
  const naturalLift = Math.sin(progress * Math.PI) * Math.min(H * 0.28, W * 0.30);
  const rawX = direction === "forward" ? W * (1 - 2 * progress) : W * (2 * progress);
  const rawY = H + Math.min(0, deltaY) * 0.65 - naturalLift;
  return clampCurlCornerToSpine({
    x: rawX,
    y: rawY,
    pageWidth: W,
    pageHeight: H,
    direction,
  });
}

export function computeDiagonalPageCurl({
  direction,
  cornerX,
  cornerY,
  pageWidth,
  pageHeight,
}: {
  direction: PageFlipDirection;
  cornerX: number;
  cornerY: number;
  pageWidth: number;
  pageHeight: number;
}): DiagonalPageCurlGeometry {
  const W = Math.max(1, Number.isFinite(pageWidth) ? pageWidth : 460);
  const H = Math.max(1, Number.isFinite(pageHeight) ? pageHeight : 560);
  const corner = clampCurlCornerToSpine({
    x: cornerX,
    y: cornerY,
    pageWidth: W,
    pageHeight: H,
    direction,
  });
  const origin: CurlPoint = direction === "forward" ? { x: W, y: H } : { x: 0, y: H };
  const fallbackX = direction === "forward" ? 100 : 0;
  const vx = origin.x - corner.x;
  const vy = origin.y - corner.y;
  const dist = Math.hypot(vx, vy);
  const pageRect: CurlPoint[] = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];

  if (dist < 1.5) {
    const emptyClip = formatClipPath([], fallbackX, 100);
    return {
      active: false,
      progress: 0,
      corner,
      revealedPolygon: [],
      outgoingPolygon: toPercentPolygon(pageRect, W, H),
      backFacePolygon: [],
      revealedClipPath: emptyClip,
      backFaceClipPath: emptyClip,
      foldMidXPct: fallbackX,
      foldMidYPct: 100,
      foldLengthPx: 0,
      foldAngleDeg: 0,
      normalCssDeg: direction === "forward" ? 135 : 225,
      shadowOpacity: 0,
      highlightOpacity: 0,
    };
  }

  const nx = vx / dist;
  const ny = vy / dist;
  const mx = (origin.x + corner.x) * 0.5;
  const my = (origin.y + corner.y) * 0.5;
  const signedDist = (p: CurlPoint) => (p.x - mx) * nx + (p.y - my) * ny;

  const revealedRaw = clipPolygonHalfPlane(pageRect, signedDist);
  const outgoingRaw = clipPolygonHalfPlane(pageRect, (p) => -signedDist(p));
  const reflectedRaw = revealedRaw.map((p) => {
    const d = signedDist(p);
    return { x: p.x - 2 * d * nx, y: p.y - 2 * d * ny };
  });
  const backFaceRaw = clipPolygonToPageBox(reflectedRaw, W, H);

  const foldPts: CurlPoint[] = [];
  for (const p of revealedRaw) {
    if (Math.abs(signedDist(p)) <= 1e-2) {
      const dup = foldPts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.5);
      if (!dup) foldPts.push(p);
    }
  }

  let foldA: CurlPoint = foldPts[0] ?? { x: mx, y: my };
  let foldB: CurlPoint = foldPts[1] ?? { x: mx, y: my };
  let foldDx = foldB.x - foldA.x;
  let foldDy = foldB.y - foldA.y;
  const foldLengthPx = Number(Math.hypot(foldDx, foldDy).toFixed(2));
  if (foldLengthPx > 1e-3) {
    const tx = foldDx / foldLengthPx;
    const ty = foldDy / foldLengthPx;
    if (-ty * nx + tx * ny < 0) {
      const swap = foldA;
      foldA = foldB;
      foldB = swap;
      foldDx = -foldDx;
      foldDy = -foldDy;
    }
  }

  const foldMidX = (foldA.x + foldB.x) * 0.5;
  const foldMidY = (foldA.y + foldB.y) * 0.5;
  const foldAngleDeg = Number(((Math.atan2(foldDy, foldDx) * 180) / Math.PI).toFixed(2));
  const normalCssDeg = Number((((Math.atan2(ny, nx) * 180) / Math.PI + 90 + 360) % 360).toFixed(2));

  const xf = direction === "forward" ? corner.x : W - corner.x;
  const progress = clampFlipProgress((W - xf) / (2 * W));
  const arc = Math.sin(progress * Math.PI);
  const shadowOpacity = Number((Math.min(0.46, 0.14 + arc * 0.34)).toFixed(3));
  const highlightOpacity = Number((Math.min(0.88, 0.22 + arc * 0.66)).toFixed(3));

  const revealedPolygon = toPercentPolygon(revealedRaw, W, H);
  const outgoingPolygon = toPercentPolygon(outgoingRaw, W, H);
  const backFacePolygon = toPercentPolygon(backFaceRaw, W, H);

  return {
    active: revealedPolygon.length >= 3,
    progress,
    corner,
    revealedPolygon,
    outgoingPolygon,
    backFacePolygon,
    revealedClipPath: formatClipPath(revealedPolygon, fallbackX, 100),
    backFaceClipPath: formatClipPath(backFacePolygon, fallbackX, 100),
    foldMidXPct: Number(Math.max(0, Math.min(100, (foldMidX / W) * 100)).toFixed(2)),
    foldMidYPct: Number(Math.max(0, Math.min(100, (foldMidY / H) * 100)).toFixed(2)),
    foldLengthPx,
    foldAngleDeg,
    normalCssDeg,
    shadowOpacity,
    highlightOpacity,
  };
}

export function sampleSpreadCurlTrajectoryPoint({
  direction,
  progress,
  pageWidth,
  pageHeight,
}: {
  direction: PageFlipDirection;
  progress: number;
  pageWidth: number;
  pageHeight: number;
}): CurlPoint {
  const W = Math.max(1, pageWidth);
  const local = sampleCurlTrajectoryPoint({
    direction,
    progress,
    pageWidth: W,
    pageHeight,
  });
  return {
    x: direction === "forward" ? local.x + W : local.x,
    y: local.y,
  };
}

export function resolveSpreadDragCorner({
  direction,
  deltaX,
  deltaY,
  pageWidth,
  pageHeight,
}: {
  direction: PageFlipDirection;
  deltaX: number;
  deltaY: number;
  pageWidth: number;
  pageHeight: number;
}): CurlPoint {
  const W = Math.max(1, pageWidth);
  const local = resolveDragCurlCorner({
    direction,
    deltaX,
    deltaY,
    pageWidth: W,
    pageHeight,
  });
  return {
    x: direction === "forward" ? local.x + W : local.x,
    y: local.y,
  };
}

export function computeSpreadPageCurl({
  direction,
  cornerX,
  cornerY,
  pageWidth,
  pageHeight,
}: {
  direction: PageFlipDirection;
  cornerX: number;
  cornerY: number;
  pageWidth: number;
  pageHeight: number;
}): SpreadPageCurlGeometry {
  const W = Math.max(1, Number.isFinite(pageWidth) ? pageWidth : 460);
  const H = Math.max(1, Number.isFinite(pageHeight) ? pageHeight : 560);
  const S = W * 2;
  const localInX = direction === "forward" ? cornerX - W : cornerX;
  const clampedLocal = clampCurlCornerToSpine({
    x: localInX,
    y: cornerY,
    pageWidth: W,
    pageHeight: H,
    direction,
  });
  const corner: CurlPoint = {
    x: direction === "forward" ? clampedLocal.x + W : clampedLocal.x,
    y: clampedLocal.y,
  };
  const origin: CurlPoint =
    direction === "forward" ? { x: S, y: H } : { x: 0, y: H };
  const fallbackX = direction === "forward" ? 100 : 0;
  const localFallbackX = direction === "forward" ? 0 : 100;
  const vx = origin.x - corner.x;
  const vy = origin.y - corner.y;
  const dist = Math.hypot(vx, vy);
  const activePageRect: CurlPoint[] =
    direction === "forward"
      ? [
          { x: W, y: 0 },
          { x: S, y: 0 },
          { x: S, y: H },
          { x: W, y: H },
        ]
      : [
          { x: 0, y: 0 },
          { x: W, y: 0 },
          { x: W, y: H },
          { x: 0, y: H },
        ];

  if (dist < 1.5) {
    const emptyClip = formatClipPath([], fallbackX, 100);
    const emptyLocalClip = formatClipPath([], localFallbackX, 100);
    return {
      active: false,
      progress: 0,
      corner,
      backFaceCorner: corner,
      backFaceRotationDeg: 0,
      backFaceUnclippedPolygon: [],
      backFaceLocalClipPolygon: [],
      backFaceLocalClipPath: emptyLocalClip,
      backFaceLocalFoldMidXPct: localFallbackX,
      backFaceLocalFoldMidYPct: 100,
      backFaceLocalFoldAngleDeg: 0,
      spreadWidth: S,
      spreadHeight: H,
      revealedPolygon: [],
      outgoingPolygon: toPercentPolygon(activePageRect, S, H),
      backFacePolygon: [],
      revealedClipPath: emptyClip,
      backFaceClipPath: emptyClip,
      foldMidXPct: fallbackX,
      foldMidYPct: 100,
      foldLengthPx: 0,
      foldAngleDeg: 0,
      normalCssDeg: direction === "forward" ? 135 : 225,
      shadowOpacity: 0,
      highlightOpacity: 0,
    };
  }

  const nx = vx / dist;
  const ny = vy / dist;
  const mx = (origin.x + corner.x) * 0.5;
  const my = (origin.y + corner.y) * 0.5;
  const signedDist = (p: CurlPoint) => (p.x - mx) * nx + (p.y - my) * ny;
  const toLocalSheetPoint = (p: CurlPoint): CurlPoint => ({
    x: direction === "forward" ? S - p.x : W - p.x,
    y: p.y,
  });

  const revealedRaw = clipPolygonHalfPlane(activePageRect, signedDist);
  const outgoingRaw = clipPolygonHalfPlane(activePageRect, (p) => -signedDist(p));
  const reflectedRaw = revealedRaw.map((p) => {
    const d = signedDist(p);
    return { x: p.x - 2 * d * nx, y: p.y - 2 * d * ny };
  });
  const backFaceRaw = clipPolygonToPageBox(reflectedRaw, S, H);
  const backFaceUnclippedPolygon = reflectedRaw.map((p) => ({
    x: Number(p.x.toFixed(2)),
    y: Number(p.y.toFixed(2)),
  }));
  const backFaceLocalRaw = revealedRaw.map(toLocalSheetPoint);

  const foldPts: CurlPoint[] = [];
  for (const p of revealedRaw) {
    if (Math.abs(signedDist(p)) <= 1e-2) {
      const dup = foldPts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.5);
      if (!dup) foldPts.push(p);
    }
  }

  let foldA: CurlPoint = foldPts[0] ?? { x: mx, y: my };
  let foldB: CurlPoint = foldPts[1] ?? { x: mx, y: my };
  let foldDx = foldB.x - foldA.x;
  let foldDy = foldB.y - foldA.y;
  const foldLengthPx = Number(Math.hypot(foldDx, foldDy).toFixed(2));
  if (foldLengthPx > 1e-3) {
    const tx = foldDx / foldLengthPx;
    const ty = foldDy / foldLengthPx;
    if (-ty * nx + tx * ny < 0) {
      const swap = foldA;
      foldA = foldB;
      foldB = swap;
      foldDx = -foldDx;
      foldDy = -foldDy;
    }
  }

  let localFoldA = toLocalSheetPoint(foldA);
  let localFoldB = toLocalSheetPoint(foldB);
  let localFoldDx = localFoldB.x - localFoldA.x;
  let localFoldDy = localFoldB.y - localFoldA.y;
  const localFoldLength = Math.hypot(localFoldDx, localFoldDy);
  if (localFoldLength > 1e-3) {
    const ltx = localFoldDx / localFoldLength;
    const lty = localFoldDy / localFoldLength;
    if (-lty * nx - ltx * ny < 0) {
      const swap = localFoldA;
      localFoldA = localFoldB;
      localFoldB = swap;
      localFoldDx = -localFoldDx;
      localFoldDy = -localFoldDy;
    }
  }
  const localFoldMidX = (localFoldA.x + localFoldB.x) * 0.5;
  const localFoldMidY = (localFoldA.y + localFoldB.y) * 0.5;
  const backFaceLocalFoldMidXPct = Number(
    Math.max(0, Math.min(100, (localFoldMidX / W) * 100)).toFixed(2),
  );
  const backFaceLocalFoldMidYPct = Number(
    Math.max(0, Math.min(100, (localFoldMidY / H) * 100)).toFixed(2),
  );
  const backFaceLocalFoldAngleDeg = Number(
    ((Math.atan2(localFoldDy, localFoldDx) * 180) / Math.PI).toFixed(2),
  );

  const foldMidX = (foldA.x + foldB.x) * 0.5;
  const foldMidY = (foldA.y + foldB.y) * 0.5;
  const foldAngleDeg = Number(
    ((Math.atan2(foldDy, foldDx) * 180) / Math.PI).toFixed(2),
  );
  const normalCssDeg = Number(
    ((((Math.atan2(ny, nx) * 180) / Math.PI) + 90 + 360) % 360).toFixed(2),
  );

  let rawRot = ((2 * Math.atan2(ny, nx) * 180) / Math.PI) % 360;
  if (rawRot > 180) rawRot -= 360;
  if (rawRot <= -180) rawRot += 360;
  const backFaceRotationDeg =
    Math.abs(rawRot) < 1e-4 ? 0 : Number(rawRot.toFixed(2));

  const progress =
    direction === "forward"
      ? clampFlipProgress((S - corner.x) / S)
      : clampFlipProgress(corner.x / S);
  const arc = Math.sin(progress * Math.PI);
  const shadowOpacity = Number(Math.min(0.46, 0.14 + arc * 0.34).toFixed(3));
  const highlightOpacity = Number(Math.min(0.88, 0.22 + arc * 0.66).toFixed(3));

  const revealedPolygon = toPercentPolygon(revealedRaw, S, H);
  const outgoingPolygon = toPercentPolygon(outgoingRaw, S, H);
  const backFacePolygon = toPercentPolygon(backFaceRaw, S, H);
  const backFaceLocalClipPolygon = toPercentPolygon(backFaceLocalRaw, W, H);

  return {
    active: revealedPolygon.length >= 3,
    progress,
    corner,
    backFaceCorner: corner,
    backFaceRotationDeg,
    backFaceUnclippedPolygon,
    backFaceLocalClipPolygon,
    backFaceLocalClipPath: formatClipPath(
      backFaceLocalClipPolygon,
      localFallbackX,
      100,
    ),
    backFaceLocalFoldMidXPct,
    backFaceLocalFoldMidYPct,
    backFaceLocalFoldAngleDeg,
    spreadWidth: S,
    spreadHeight: H,
    revealedPolygon,
    outgoingPolygon,
    backFacePolygon,
    revealedClipPath: formatClipPath(revealedPolygon, fallbackX, 100),
    backFaceClipPath: formatClipPath(backFacePolygon, fallbackX, 100),
    foldMidXPct: Number(
      Math.max(0, Math.min(100, (foldMidX / S) * 100)).toFixed(2),
    ),
    foldMidYPct: Number(
      Math.max(0, Math.min(100, (foldMidY / H) * 100)).toFixed(2),
    ),
    foldLengthPx,
    foldAngleDeg,
    normalCssDeg,
    shadowOpacity,
    highlightOpacity,
  };
}

export const NOTEBOOK_VISIT_STORAGE_KEY = "polyglot.auth.notebook-visit.v1";
export const NOTEBOOK_VISIT_STALE_MS = 30 * 24 * 60 * 60 * 1000;
export const MOBILE_OS_EDGE_GUARD_PX = 20;
export const MOBILE_DRAG_INTENT_MIN_PX = 8;
export const MOBILE_DRAG_HORIZONTAL_RATIO = 1.25;
export const MOBILE_PAGE_TURN_ANIMATION_MS = 480;
export const MOBILE_PAGE_TURN_SETTLE_MS = 220;

export type MobileNotebookVisitState =
  | "new"
  | "returning-recent"
  | "returning-stale";

export type MobilePageTurnKind =
  | "open-cover"
  | "close-cover"
  | "interior-forward"
  | "interior-backward";

export type MobileDragIntent = "pending" | "horizontal" | "vertical";

export interface MobilePageTurnGeometry {
  active: boolean;
  kind: MobilePageTurnKind;
  progress: number;
  rotateYDeg: number;
  transformOrigin: "left center";
  sheenOpacity: number;
  sheenPosPct: number;
  spineShadowOpacity: number;
  castShadowOpacity: number;
  castShadowWidthPct: number;
  edgeHighlightOpacity: number;
}

export function classifyNotebookVisit(
  raw: string | null | undefined,
  nowMs = Date.now(),
): MobileNotebookVisitState {
  if (typeof raw !== "string" || raw.trim().length === 0) return "new";
  try {
    const parsed = JSON.parse(raw) as {
      hasAccount?: unknown;
      lastActiveAt?: unknown;
    } | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.hasAccount !== true ||
      typeof parsed.lastActiveAt !== "number" ||
      !Number.isFinite(parsed.lastActiveAt) ||
      parsed.lastActiveAt <= 0
    ) {
      return "new";
    }
    const elapsed = Math.max(0, nowMs - parsed.lastActiveAt);
    return elapsed >= NOTEBOOK_VISIT_STALE_MS
      ? "returning-stale"
      : "returning-recent";
  } catch {
    return "new";
  }
}

export function resolveMobileCoverTargetRegister(
  visitState: MobileNotebookVisitState,
): boolean {
  return visitState === "new";
}

export function serializeNotebookVisitMarker(nowMs = Date.now()): string {
  const safeNow = Number.isFinite(nowMs) && nowMs > 0 ? Math.floor(nowMs) : Date.now();
  return JSON.stringify({
    hasAccount: true,
    lastActiveAt: safeNow,
  });
}

export function shouldEnableMobileBookTurn({
  presentationMode,
  viewportWidth,
}: {
  presentationMode: "basic" | "cinematic";
  reducedMotion?: boolean;
  viewportWidth?: number;
}): boolean {
  if (presentationMode === "cinematic") return false;
  if (typeof viewportWidth !== "number") return false;
  return viewportWidth < DESKTOP_BOOK_MIN_WIDTH_PX;
}

export function isWithinMobileOsEdgeGuard({
  clientX,
  viewportWidth,
  edgeGuardPx = MOBILE_OS_EDGE_GUARD_PX,
}: {
  clientX: number;
  viewportWidth: number;
  edgeGuardPx?: number;
}): boolean {
  if (!Number.isFinite(clientX) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return true;
  }
  const guard = Math.max(MOBILE_OS_EDGE_GUARD_PX, edgeGuardPx);
  return clientX < guard || clientX > viewportWidth - guard;
}

export function classifyMobileDragIntent({
  deltaX,
  deltaY,
}: {
  deltaX: number;
  deltaY: number;
}): MobileDragIntent {
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  if (Math.hypot(absX, absY) < MOBILE_DRAG_INTENT_MIN_PX) {
    return "pending";
  }
  if (absX > absY * MOBILE_DRAG_HORIZONTAL_RATIO) {
    return "horizontal";
  }
  return "vertical";
}

export function resolveMobileDragTurnKind({
  isBookOpen,
  isRegister,
  deltaX,
}: {
  isBookOpen: boolean;
  isRegister: boolean;
  deltaX: number;
}): MobilePageTurnKind | null {
  if (deltaX === 0) return null;
  if (!isBookOpen) {
    return deltaX < 0 ? "open-cover" : null;
  }
  if (!isRegister) {
    return deltaX < 0 ? "interior-forward" : "close-cover";
  }
  return deltaX > 0 ? "interior-backward" : null;
}

export function computeMobileDragProgress({
  kind,
  deltaX,
  pageWidth,
}: {
  kind: MobilePageTurnKind;
  deltaX: number;
  pageWidth: number;
}): number {
  const effectiveWidth = Math.max(150, pageWidth * 0.72);
  const isLeftward = kind === "open-cover" || kind === "interior-forward";
  const directionalDelta = isLeftward ? -deltaX : deltaX;
  if (directionalDelta <= 0) return 0;
  return clampFlipProgress(directionalDelta / effectiveWidth);
}

export function shouldCommitMobileTurn({
  kind,
  progress,
  velocityPxPerMs,
}: {
  kind: MobilePageTurnKind;
  progress: number;
  velocityPxPerMs: number;
}): boolean {
  const isLeftward = kind === "open-cover" || kind === "interior-forward";
  const directionalVelocity = isLeftward ? -velocityPxPerMs : velocityPxPerMs;
  return (
    clampFlipProgress(progress) >= PAGE_FLIP_COMMIT_PROGRESS ||
    directionalVelocity >= PAGE_FLIP_COMMIT_VELOCITY
  );
}

export function computeMobileSpineTurn({
  kind,
  progress,
}: {
  kind: MobilePageTurnKind;
  progress: number;
}): MobilePageTurnGeometry {
  const p = clampFlipProgress(progress);
  const arc = p <= 0.0005 || p >= 0.9995 ? 0 : Math.sin(p * Math.PI);
  const isLeftward = kind === "open-cover" || kind === "interior-forward";
  const rawAngle = isLeftward ? -p * 180 : -180 + p * 180;
  const rotateYDeg = Math.abs(rawAngle) < 1e-4 ? 0 : Number(rawAngle.toFixed(2));
  const sheenPosPct = Number(
    (isLeftward ? 78 - p * 56 : 22 + p * 56).toFixed(2),
  );
  return {
    active: p > 0.001,
    kind,
    progress: p,
    rotateYDeg,
    transformOrigin: "left center",
    sheenOpacity: Number((arc * 0.42).toFixed(3)),
    sheenPosPct,
    spineShadowOpacity: Number((arc * 0.48).toFixed(3)),
    castShadowOpacity: Number((arc * 0.36).toFixed(3)),
    castShadowWidthPct: Number((18 + arc * 44).toFixed(2)),
    edgeHighlightOpacity: Number((arc * 0.56).toFixed(3)),
  };
}
