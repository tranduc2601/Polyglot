export const INACTIVITY_REVISIT_MS = 30 * 24 * 60 * 60 * 1000;

const TOUR_ROUTES = [
  "home",
  "courses",
  "pet",
  "workshop",
  "library",
  "practice",
  "settings",
] as const;

export type TourRoute = (typeof TOUR_ROUTES)[number];

export interface TourState {
  completedWelcome: boolean;
  visitedRoutes: string[];
  lastActiveAt: number;
  dismissed?: boolean;
}

export interface TourTrigger {
  trigger: "first_visit" | "returning_30d" | "first_route";
  tourId: string;
}

const TOUR_KEY_PREFIX = "polyglot_tour_state:";

export interface SimpleStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getStorage(custom?: SimpleStorage | null): SimpleStorage | null {
  if (custom) return custom;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function normalizeTourRoute(rawRoute: string): string {
  const head = (rawRoute || "home").split("/")[0]?.trim().toLowerCase() || "home";
  if (head === "" || head === "dashboard") return "home";
  return head;
}

function isSupportedTourRoute(route: string): route is TourRoute {
  return (TOUR_ROUTES as readonly string[]).includes(route);
}

export function readTourState(
  userId?: string | null,
  storage?: SimpleStorage | null,
): TourState | null {
  if (!userId) return null;
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(`${TOUR_KEY_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TourState>;
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.lastActiveAt !== "number" || !Number.isFinite(parsed.lastActiveAt)) {
      return null;
    }
    return {
      completedWelcome: Boolean(parsed.completedWelcome),
      visitedRoutes: Array.isArray(parsed.visitedRoutes)
        ? parsed.visitedRoutes.filter((r): r is string => typeof r === "string")
        : [],
      lastActiveAt: parsed.lastActiveAt,
      ...(parsed.dismissed ? { dismissed: true } : {}),
    };
  } catch {
    return null;
  }
}

export function writeTourState(
  userId: string,
  state: TourState,
  storage?: SimpleStorage | null,
): void {
  if (!userId) return;
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.setItem(`${TOUR_KEY_PREFIX}${userId}`, JSON.stringify(state));
  } catch {}
}

export function evaluateTourTrigger(
  state: TourState | null,
  rawRoute: string,
  now = Date.now(),
): TourTrigger | null {
  if (state?.dismissed) {
    return null;
  }
  const route = normalizeTourRoute(rawRoute);
  if (!state) {
    return { trigger: "first_visit", tourId: "welcome" };
  }
  if (now - state.lastActiveAt >= INACTIVITY_REVISIT_MS) {
    return { trigger: "returning_30d", tourId: "welcome" };
  }
  if (!state.completedWelcome) {
    return { trigger: "first_visit", tourId: "welcome" };
  }
  if (isSupportedTourRoute(route) && !state.visitedRoutes.includes(route)) {
    return { trigger: "first_route", tourId: route };
  }
  return null;
}

export function completeTour(
  prev: TourState | null,
  tourId: string,
  rawRoute: string,
  now = Date.now(),
): TourState {
  const route = normalizeTourRoute(rawRoute);
  const visited = new Set(prev?.visitedRoutes ?? []);
  if (isSupportedTourRoute(route)) {
    visited.add(route);
  }
  if (tourId === "welcome") {
    visited.add("home");
  } else if (isSupportedTourRoute(tourId)) {
    visited.add(tourId);
  }
  return {
    completedWelcome: tourId === "welcome" ? true : Boolean(prev?.completedWelcome),
    visitedRoutes: [...visited],
    lastActiveAt: now,
  };
}

export function dismissAllTours(
  prev: TourState | null,
  rawRoute: string,
  now = Date.now(),
): TourState {
  const route = normalizeTourRoute(rawRoute);
  const visited = new Set<string>([...(prev?.visitedRoutes ?? []), ...TOUR_ROUTES]);
  if (isSupportedTourRoute(route)) {
    visited.add(route);
  }
  return {
    completedWelcome: true,
    visitedRoutes: [...visited],
    lastActiveAt: now,
    dismissed: true,
  };
}

export function touchTourActivity(prev: TourState, now = Date.now()): TourState {
  return {
    ...prev,
    lastActiveAt: now,
  };
}
