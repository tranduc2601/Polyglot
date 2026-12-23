import { useSyncExternalStore } from "react";

export type LoadingChannel = "app" | "pet3d" | "world3d";
export type LoadingPhase =
  | "session"
  | "hydrate"
  | "assets"
  | "shaders"
  | "ready";

export interface LoadingChannelState {
  progress: number;
  phase: LoadingPhase;
  active: boolean;
}

const DEFAULT_STATE: LoadingChannelState = {
  progress: 0,
  phase: "session",
  active: false,
};

const states = new Map<LoadingChannel, LoadingChannelState>();
const listeners = new Set<() => void>();

const HYDRATED_KEY = "polyglot.boot.hydrated.v1";

function notify() {
  for (const fn of listeners) fn();
}

export function reportLoadingProgress(
  channel: LoadingChannel,
  ratio: number,
  phase: LoadingPhase,
  active = ratio < 1,
): void {
  const clamped = Math.max(0, Math.min(100, Math.round(ratio * 100)));
  const prev = states.get(channel) ?? DEFAULT_STATE;
  const nextProgress = active ? Math.max(prev.progress, clamped) : 100;
  if (
    prev.progress === nextProgress &&
    prev.phase === phase &&
    prev.active === active
  ) {
    return;
  }
  states.set(channel, {
    progress: nextProgress,
    phase,
    active,
  });
  notify();
}

export function resetLoadingProgress(channel: LoadingChannel): void {
  states.set(channel, { progress: 0, phase: "assets", active: true });
  notify();
}

export function getLoadingProgress(channel: LoadingChannel): LoadingChannelState {
  return states.get(channel) ?? DEFAULT_STATE;
}

export function useLoadingProgress(channel: LoadingChannel): LoadingChannelState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => getLoadingProgress(channel),
    () => DEFAULT_STATE,
  );
}

export function isRepeatVisitFastPath(): boolean {
  if (typeof sessionStorage === "undefined") return false;
  try {
    return sessionStorage.getItem(HYDRATED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markAppHydratedOnce(): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(HYDRATED_KEY, "1");
  } catch {
    // Ignore private browsing quota errors
  }
}
