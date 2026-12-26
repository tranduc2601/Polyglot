import {
  AdditiveBlending,
  CanvasTexture,
  PointsMaterial,
  Texture,
} from "three";

export const STAR_COLORS = [0xf8fafc, 0xbae6fd, 0x7dd3fc, 0xfde68a] as const;

export function createStarTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Star texture requires a 2D canvas");
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 30);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.18, "rgba(255,255,255,0.95)");
  glow.addColorStop(0.5, "rgba(255,255,255,0.3)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

export function createStarMaterial(map: Texture, size = 1.4, opacity = 0.85) {
  const material = new PointsMaterial({
    map,
    size: Math.min(size, 2.25),
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "gl_PointSize = size;",
      "gl_PointSize = min(size, 4.5);",
    );
  };
  material.customProgramCacheKey = () => "radial-stars-4.5px";
  return material;
}
