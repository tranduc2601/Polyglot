import type { ThemeMode } from "../../../packages/contracts/index.js";
export const isThemeMode = (value: unknown): value is ThemeMode =>
  value === "light" || value === "dark" || value === "system";
export function resolveTheme(
  mode: ThemeMode,
  systemDark: boolean,
): "light" | "dark" {
  return mode === "dark" || (mode === "system" && systemDark)
    ? "dark"
    : "light";
}
const key = (owner: string | null) =>
  owner === null ? "polyglot.theme.guest" : `polyglot.theme.account.${owner}`;
function readStored(
  storageKey: string,
  storage?: Pick<Storage, "getItem">,
): ThemeMode {
  try {
    const value = (storage ?? window.localStorage).getItem(storageKey);
    return isThemeMode(value) ? value : "system";
  } catch {
    return "system";
  }
}
export const readThemeMode = (
  owner: string | null,
  storage?: Pick<Storage, "getItem">,
) => readStored(key(owner), storage);
export const readActiveTheme = (storage?: Pick<Storage, "getItem">) =>
  readStored("polyglot.theme.active", storage);
export function rememberTheme(
  owner: string | null,
  mode: ThemeMode,
  storage?: Pick<Storage, "setItem">,
) {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(key(owner), mode);
    target.setItem("polyglot.theme.active", mode);
  } catch {
    /* Color changes still work when browser storage is unavailable. */
  }
}
export function paintTheme(mode: ThemeMode, systemDark: boolean) {
  const root = document.documentElement,
    resolved = resolveTheme(mode, systemDark);
  root.dataset.theme = resolved;
  root.dataset.themeMode = mode;
  root.style.colorScheme = resolved;
  root.style.removeProperty("background-color");
  const color = getComputedStyle(root).getPropertyValue("--page").trim();
  if (color)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", color);
}
