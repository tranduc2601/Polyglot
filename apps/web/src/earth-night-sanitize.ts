import {
  CanvasTexture,
  SRGBColorSpace,
  Texture,
} from "three";

/**
 * Strip uniform polar cyan noise from NASA night imagery while retaining warm amber city lights.
 */
export function sanitizeNightCityLightsTexture(
  source: Texture,
  maxWidth = 1024,
): CanvasTexture | null {
  const img = source.image as HTMLImageElement | HTMLCanvasElement | undefined;
  if (!img || typeof document === "undefined") return null;
  const w = Math.max(256, Math.min(1024, Math.round(maxWidth)));
  const h = Math.max(128, Math.round(w / 2));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const poleFadeStart = h * 0.08;
  const poleFadeEnd = h * 0.16;
  for (let y = 0; y < h; y++) {
    const edgeDist = Math.min(y, h - 1 - y);
    const polarMask =
      edgeDist <= poleFadeStart
        ? 0
        : edgeDist >= poleFadeEnd
          ? 1
          : (edgeDist - poleFadeStart) / (poleFadeEnd - poleFadeStart);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx]!;
      const g = data[idx + 1]!;
      const b = data[idx + 2]!;
      // Suppress cool blue/cyan ocean & polar background; preserve warm amber city lights
      if (polarMask === 0 || b > r + 6) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
      } else {
        const warmFloor = Math.max(0, r - b * 0.85);
        const boost = warmFloor > 8 ? polarMask : 0;
        data[idx] = Math.round(r * boost);
        data[idx + 1] = Math.round(g * boost * 0.88);
        data[idx + 2] = Math.round(b * boost * 0.45);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const cleanTex = new CanvasTexture(canvas);
  cleanTex.colorSpace = SRGBColorSpace;
  cleanTex.needsUpdate = true;
  return cleanTex;
}
