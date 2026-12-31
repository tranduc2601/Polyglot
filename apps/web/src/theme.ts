import type { ThemeMode } from "../../../packages/contracts/index.js";
import { readStored } from "./storage.js";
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

export function resolveLampDarkActive(themeMode: ThemeMode): boolean {
  if (themeMode === "dark") return true;
  if (themeMode === "light") return false;
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "dark") return true;
    if (attr === "light") return false;
  }
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}
const GUEST_THEME_OWNER = "__guest__";
const themeMemoryByStorage = new WeakMap<object, Map<string, ThemeMode>>();
const defaultThemeMemory = new Map<string, ThemeMode>();

function getThemeMemory(storage?: object): Map<string, ThemeMode> {
  if (!storage) return defaultThemeMemory;
  let map = themeMemoryByStorage.get(storage);
  if (!map) {
    map = new Map<string, ThemeMode>();
    themeMemoryByStorage.set(storage, map);
  }
  return map;
}

function readThemeValue(
  storageKey: string,
  storage?: Pick<Storage, "getItem">,
): ThemeMode {
  const value = readStored(storage, storageKey);
  return isThemeMode(value) ? value : "system";
}
export const readThemeMode = (
  owner: string | null,
  storage?: Pick<Storage, "getItem">,
): ThemeMode => {
  const active = readThemeValue("polyglot.theme.active", storage);
  const bucket = storage ? themeMemoryByStorage.get(storage) : defaultThemeMemory;
  const keyName = owner === null ? GUEST_THEME_OWNER : owner;
  const cached = bucket?.get(keyName);
  if (isThemeMode(cached)) return cached;
  return owner === null ? active : "system";
};
export const readActiveTheme = (storage?: Pick<Storage, "getItem">) =>
  readThemeValue("polyglot.theme.active", storage);
export function rememberTheme(
  owner: string | null,
  mode: ThemeMode,
  storage?: Pick<Storage, "setItem">,
) {
  getThemeMemory(storage).set(owner === null ? GUEST_THEME_OWNER : owner, mode);
  try {
    const target = storage ?? window.localStorage;
    target.setItem("polyglot.theme.active", mode);
  } catch {}
}
const PRESET_THEME_COLOR: Record<ThemePreset, { dark: string; light: string }> = {
  "noir-gold": { dark: "#060608", light: "#FAFAFA" },
  "obsidian-navy": { dark: "#050811", light: "#F7F3EC" },
  "emerald-jade": { dark: "#060F0D", light: "#F3FAF7" },
  "sapphire-ivory": { dark: "#090C14", light: "#F5F4FA" },
};

function syncThemeColorMeta(presetRaw: string | undefined, resolvedTheme: "light" | "dark"): void {
  const preset: ThemePreset = isThemePreset(presetRaw) ? presetRaw : DEFAULT_THEME_PRESET;
  const color = PRESET_THEME_COLOR[preset][resolvedTheme];
  if (color) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  }
}

export function paintTheme(mode: ThemeMode, systemDark: boolean) {
  const root = document.documentElement,
    resolved = resolveTheme(mode, systemDark);
  if (root.dataset.theme !== resolved) root.dataset.theme = resolved;
  if (root.dataset.themeMode !== mode) root.dataset.themeMode = mode;
  if (root.style.colorScheme !== resolved) root.style.colorScheme = resolved;
  root.style.removeProperty("background-color");
  syncThemeColorMeta(root.dataset.themePreset, resolved);
}

export const THEME_PRESETS = [
  "noir-gold",
  "obsidian-navy",
  "emerald-jade",
  "sapphire-ivory",
] as const;

export type ThemePreset = (typeof THEME_PRESETS)[number];

export const DEFAULT_THEME_PRESET: ThemePreset = "noir-gold";

export const isThemePreset = (value: unknown): value is ThemePreset =>
  value === "noir-gold" ||
  value === "obsidian-navy" ||
  value === "emerald-jade" ||
  value === "sapphire-ivory";

const presetMemoryByStorage = new WeakMap<object, Map<string, ThemePreset>>();
const defaultPresetMemory = new Map<string, ThemePreset>();

function getPresetMemory(storage?: object): Map<string, ThemePreset> {
  if (!storage) return defaultPresetMemory;
  let map = presetMemoryByStorage.get(storage);
  if (!map) {
    map = new Map<string, ThemePreset>();
    presetMemoryByStorage.set(storage, map);
  }
  return map;
}

function readStoredPreset(
  storageKey: string,
  storage?: Pick<Storage, "getItem">,
): ThemePreset {
  const value = readStored(storage, storageKey);
  return isThemePreset(value) ? value : DEFAULT_THEME_PRESET;
}

export const readThemePreset = (
  owner: string | null,
  storage?: Pick<Storage, "getItem">,
): ThemePreset => {
  const active = readStoredPreset("polyglot.themePreset.active", storage);
  const bucket = storage ? presetMemoryByStorage.get(storage) : defaultPresetMemory;
  const keyName = owner === null ? GUEST_THEME_OWNER : owner;
  const cached = bucket?.get(keyName);
  if (isThemePreset(cached)) return cached;
  return owner === null ? active : DEFAULT_THEME_PRESET;
};

export const readActiveThemePreset = (
  storage?: Pick<Storage, "getItem">,
): ThemePreset => readStoredPreset("polyglot.themePreset.active", storage);

export function rememberThemePreset(
  owner: string | null,
  preset: ThemePreset,
  storage?: Pick<Storage, "setItem">,
): void {
  getPresetMemory(storage).set(owner === null ? GUEST_THEME_OWNER : owner, preset);
  try {
    const target = storage ?? window.localStorage;
    target.setItem("polyglot.themePreset.active", preset);
  } catch {}
}

export function clearAccountThemeCache(): void {
  for (const keyName of Array.from(defaultThemeMemory.keys())) {
    if (keyName !== GUEST_THEME_OWNER) defaultThemeMemory.delete(keyName);
  }
  for (const keyName of Array.from(defaultPresetMemory.keys())) {
    if (keyName !== GUEST_THEME_OWNER) defaultPresetMemory.delete(keyName);
  }
}

export function paintThemePreset(preset: ThemePreset): void {
  const root = document.documentElement;
  if (root.dataset.themePreset !== preset) root.dataset.themePreset = preset;
  root.style.removeProperty("background-color");
  const resolved = root.dataset.theme === "light" ? "light" : "dark";
  syncThemeColorMeta(preset, resolved);
}
