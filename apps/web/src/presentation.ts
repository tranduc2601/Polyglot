import type { PresentationMode } from "../../../packages/contracts/index.js";

export const isPresentationMode = (value: unknown): value is PresentationMode =>
  value === "basic" || value === "cinematic";

const key = (owner: string | null) =>
  owner === null
    ? "polyglot.presentation.guest"
    : `polyglot.presentation.account.${owner}`;

function readStored(
  storageKey: string,
  storage?: Pick<Storage, "getItem">,
): PresentationMode {
  try {
    const value = (storage ?? window.localStorage).getItem(storageKey);
    return isPresentationMode(value) ? value : "basic";
  } catch {
    return "basic";
  }
}

export const readPresentationMode = (
  owner: string | null,
  storage?: Pick<Storage, "getItem">,
): PresentationMode => readStored(key(owner), storage);

export const readActivePresentationMode = (
  storage?: Pick<Storage, "getItem">,
): PresentationMode => readStored("polyglot.presentation.active", storage);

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

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGL2RenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}
