import type { Locale, User } from "../../../packages/contracts/index.js";

export type GuestRouteAccess = "public" | "auth-screen" | "auth-required";

export const GUEST_PUBLIC_ROUTES = new Set<string>([
  "courses",
  "grammar",
  "lesson",
  "workshop",
  "privacy",
  "terms",
  "cookies",
  "credits",
]);

export const GUEST_AUTH_SCREEN_ROUTES = new Set<string>(["login", "signup"]);

export function getGuestRouteAccess(page: string): GuestRouteAccess {
  if (GUEST_AUTH_SCREEN_ROUTES.has(page)) return "auth-screen";
  if (GUEST_PUBLIC_ROUTES.has(page)) return "public";
  return "auth-required";
}

export function isGuestRouteAllowed(page: string): boolean {
  return getGuestRouteAccess(page) === "public";
}

export function createGuestContextUser(locale: Locale): User {
  return {
    id: "guest",
    name:
      locale === "vi" ? "Khách trải nghiệm" : locale === "zh" ? "访客体验" : "Guest Explorer",
    email: "",
    role: "learner",
    uiLocale: locale,
    timezone: "UTC",
    ageAssurance: "unverified",
    dateOfBirth: null,
    themeMode: "system",
    presentationMode: "basic",
  };
}
