import type { PresentationMode } from "../../../packages/contracts/index.js";
import { readStored } from "./storage.js";

export const isPresentationMode = (value: unknown): value is PresentationMode =>
  value === "basic" || value === "cinematic";

const GUEST_PRESENTATION_OWNER = "__guest__";
const presentationMemoryByStorage = new WeakMap<
  object,
  Map<string, PresentationMode>
>();
const defaultPresentationMemory = new Map<string, PresentationMode>();

function getPresentationMemory(storage?: object): Map<string, PresentationMode> {
  if (!storage) return defaultPresentationMemory;
  let map = presentationMemoryByStorage.get(storage);
  if (!map) {
    map = new Map<string, PresentationMode>();
    presentationMemoryByStorage.set(storage, map);
  }
  return map;
}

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
): PresentationMode => {
  const active = readPresentationValue("polyglot.presentation.active", storage);
  const bucket = storage
    ? presentationMemoryByStorage.get(storage)
    : defaultPresentationMemory;
  const keyName = owner === null ? GUEST_PRESENTATION_OWNER : owner;
  const cached = bucket?.get(keyName);
  if (isPresentationMode(cached)) return cached;
  return owner === null ? active : "basic";
};

export const readActivePresentationMode = (
  storage?: Pick<Storage, "getItem">,
): PresentationMode => readPresentationValue("polyglot.presentation.active", storage);

export function rememberPresentationMode(
  owner: string | null,
  mode: PresentationMode,
  storage?: Pick<Storage, "setItem">,
) {
  getPresentationMemory(storage).set(
    owner === null ? GUEST_PRESENTATION_OWNER : owner,
    mode,
  );
  try {
    const target = storage ?? window.localStorage;
    target.setItem("polyglot.presentation.active", mode);
  } catch {}
}

export function clearAccountPresentationCache(): void {
  for (const keyName of Array.from(defaultPresentationMemory.keys())) {
    if (keyName !== GUEST_PRESENTATION_OWNER) {
      defaultPresentationMemory.delete(keyName);
    }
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
