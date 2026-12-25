export const PAGE_FLIP_COMMIT_PROGRESS = 0.35;
export const PAGE_FLIP_COMMIT_VELOCITY = 0.55;
export const PAGE_FLIP_DRAG_DEADZONE_PX = 6;

export type PageFlipDirection = "forward" | "backward";

const INTERACTIVE_TAGS = new Set([
  "INPUT",
  "BUTTON",
  "A",
  "LABEL",
  "SELECT",
  "TEXTAREA",
  "OPTION",
]);

export function isInteractiveFormElement(
  tagName: string,
  isCurlTrigger: boolean,
): boolean {
  if (isCurlTrigger) return false;
  return INTERACTIVE_TAGS.has(tagName.toUpperCase());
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

export function resolveFoldShadowOpacity(progress: number): number {
  const p = clampFlipProgress(progress);
  return Number((Math.sin(p * Math.PI) * 0.42).toFixed(3));
}
