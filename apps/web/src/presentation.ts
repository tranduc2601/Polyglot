import type { PresentationMode } from "../../../packages/contracts/index.js";
import { readStored } from "./storage.js";

export const isPresentationMode = (value: unknown): value is PresentationMode =>
  value === "basic" || value === "cinematic";

const key = (owner: string | null) =>
  owner === null
    ? "polyglot.presentation.guest"
    : `polyglot.presentation.account.${owner}`;

function readPresentationValue(
  storageKey: string,
  storage?: Pick<Storage, "getItem">,
): PresentationMode {
  const value = readStored(storage, storageKey);
  return isPresentationMode(value) ? value : "basic";
}

export const readPresentationMode = (
  owner: string | null,
  storage?: Pick<Storage, "getItem">,
): PresentationMode => readPresentationValue(key(owner), storage);

export const readActivePresentationMode = (
  storage?: Pick<Storage, "getItem">,
): PresentationMode => readPresentationValue("polyglot.presentation.active", storage);

export function rememberPresentationMode(
  owner: string | null,
  mode: PresentationMode,
  storage?: Pick<Storage, "setItem">,
) {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(key(owner), mode);
    target.setItem("polyglot.presentation.active", mode);
  } catch {
    /* Mode changes still apply in-memory when browser storage is unavailable. */
  }
}

export function paintPresentationMode(mode: PresentationMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.presentationMode = mode;
}

let cachedWebGLSupport: boolean | null = null;

export function resetWebGLSupportCache() {
  cachedWebGLSupport = null;
}

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (!window.WebGL2RenderingContext) {
    cachedWebGLSupport = false;
    return false;
  }
  let gl: WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement("canvas");
    gl = canvas.getContext("webgl2", {
      failIfMajorPerformanceCaveat: true,
    }) as WebGL2RenderingContext | null;
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugInfo) {
      const renderer = String(
        gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? "",
      );
      if (
        /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render Driver/i.test(
          renderer,
        )
      ) {
        cachedWebGLSupport = false;
        return false;
      }
    }
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  } finally {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
