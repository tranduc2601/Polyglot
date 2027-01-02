import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

const NOTEBOOK_VISIT_STORAGE_KEY = "polyglot.auth.notebook-visit.v1";

function removeStorageKeysByPrefix(
  storage: Pick<Storage, "length" | "key" | "removeItem">,
  prefix: string,
) {
  const matched: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && key.startsWith(prefix)) matched.push(key);
  }
  for (const key of matched) storage.removeItem(key);
}

const FloatingGlassDock = lazy(() =>
  import("./floating-dock.js").then((m) => ({ default: m.FloatingGlassDock })),
);
const GlobalLookupPalette = lazy(() =>
  import("./global-lookup-palette.js").then((m) => ({
    default: m.GlobalLookupPalette,
  })),
);
const KeyboardShortcutsModal = lazy(() =>
  import("./shortcuts-modal.js").then((m) => ({
    default: m.KeyboardShortcutsModal,
  })),
);
const GuidedTour = lazy(() =>
  import("./guided-tour.js").then((m) => ({ default: m.GuidedTour })),
);
import { readTourState } from "./tour-state.js";
const SpatialPortalButton = lazy(() =>
  import("./spatial-portal.js").then((m) => ({
    default: m.SpatialPortalButton,
  })),
);
const PetCompanionPage = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./pet-route.css"),
    import("./pet.js"),
  ]).then(([, , m]) => ({ default: m.PetCompanionPage })),
);
const LazyToastViewport = lazy(() =>
  import("./toast.js").then((m) => ({ default: m.ToastViewport })),
);
const StudyAssistant = lazy(() =>
  import("./lesson-assistant.js").then((m) => ({
    default: m.StudyAssistant,
  })),
);
import type { LegalPageId } from "./legal-pages.js";
const LegalPages = lazy(() =>
  import("./legal-pages.js").then((m) => ({ default: m.LegalPages })),
);
const WorkspaceRouteContent = lazy(() =>
  import("./workspace-routes.js").then((m) => ({
    default: m.WorkspaceRouteContent,
  })),
);
const WorkspaceGuestBanner = lazy(() =>
  import("./workspace-routes.js").then((m) => ({
    default: m.WorkspaceGuestBanner,
  })),
);
const WorkspaceAssistantDock = lazy(() =>
  import("./workspace-routes.js").then((m) => ({
    default: m.WorkspaceAssistantDock,
  })),
);
const WorkspaceOverlays = lazy(() =>
  import("./workspace-routes.js").then((m) => ({
    default: m.WorkspaceOverlays,
  })),
);
import {
  disclosureVisibility,
  readOnboardingMode,
  shouldShowNavRoute,
  writeOnboardingMode,
  type OnboardingMode,
} from "./onboarding-state.js";
import type {
  Locale,
  User,
  ThemeMode,
  PresentationMode,
  UserPreferences,
} from "../../../packages/contracts/index.js";
import { api, clearApiReadCache, fetchSession, type DisplayError } from "./api.js";
import type { CopyKey } from "./i18n.js";
import { coreTranslator, type CoreCopyKey } from "./core-i18n.js";
import { AppContext, type AppContextValue } from "./context.js";
import { AppErrorBoundary } from "./error-boundary.js";
import { Alert, AppLoader } from "./ui.js";
const BootLoadingOverlay = lazy(() =>
  import("./boot-loading-overlay.js").then((m) => ({
    default: m.BootLoadingOverlay,
  })),
);
import {
  isRepeatVisitFastPath,
  markAppHydratedOnce,
  reportLoadingProgress,
  useLoadingProgress,
} from "./loading-progress.js";
const GrammarHub = lazy(() =>
  Promise.all([import("./learning-tools.css"), import("./grammar-hub.js")]).then(
    ([, m]) => ({ default: m.GrammarHub }),
  ),
);
const Library = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./vault-route.css"),
    import("./user-docs-studio.css"),
    import("./library.js"),
  ]).then(([, , , m]) => ({ default: m.Library })),
);
import { PresentationPicker } from "./presentation-picker.js";
import {
  isThemeMode,
  resolveTheme,
  readActiveTheme,
  readThemeMode,
  rememberTheme,
  paintTheme,
  type ThemePreset,
  isThemePreset,
  readActiveThemePreset,
  readThemePreset,
  rememberThemePreset,
  paintThemePreset,
  clearAccountThemeCache,
} from "./theme.js";
import {
  initSmoothScroll,
  destroySmoothScroll,
  scrollToTopImmediate,
} from "./smooth-scroll.js";
import {
  isPresentationMode,
  readActivePresentationMode,
  readPresentationMode,
  rememberPresentationMode,
  paintPresentationMode,
  detectWebGLSupport,
  clearAccountPresentationCache,
} from "./presentation.js";
import { CinematicScene, SpatialWorld } from "./deferred-scenes.js";
import type {
  CinematicEarthController,
  EarthBeaconCountry,
  HoveredBeaconOverlay,
} from "./cinematic-scene.js";
const LightPullCord = lazy(() =>
  import("./shell/LightPullCord.js").then((m) => ({ default: m.LightPullCord })),
);
import {
  AuthThemeToggle,
  GUEST_LANDING_ROUTE,
} from "./auth-theme-toggle.js";
const AuthCinematicForm = lazy(() =>
  import("./auth-cinematic-form.js").then((m) => ({
    default: m.AuthCinematicForm,
  })),
);
const BasicAuth = lazy(() =>
  import("./auth-form.js").then((m) => ({ default: m.Auth })),
);
const AuthShowcase = lazy(() =>
  import("./auth-form.js").then((m) => ({ default: m.AuthShowcase })),
);
const HangingBookLamp = lazy(() =>
  import("./book-hanging-lamp.js").then((m) => ({ default: m.HangingBookLamp })),
);
import {
  createGuestContextUser,
  isGuestRouteAllowed,
} from "./guest-route-utils.js";
import {
  COOKIE_NOTICE_STORAGE_KEY,
  readCookieConsent,
} from "./cookie-consent-state.js";
const LazyCookieConsentBanner = lazy(() =>
  import("./cookie-consent.js").then((m) => ({
    default: m.CookieConsentBanner,
  })),
);
import "./fonts.css";
import "./tokens-core.css";
import "./guest-cookie.css";

let fullI18nMod: typeof import("./i18n.js") | null = null;
let fullI18nPromise: Promise<typeof import("./i18n.js") | null> | null = null;
function ensureFullI18n(): Promise<typeof import("./i18n.js") | null> {
  if (fullI18nMod) return Promise.resolve(fullI18nMod);
  if (!fullI18nPromise) {
    fullI18nPromise = import("./i18n.js")
      .then((mod) => {
        fullI18nMod = mod;
        return mod;
      })
      .catch(() => null);
  }
  return fullI18nPromise;
}

function CookieConsentBanner(props: {
  locale: Locale;
  onNavigateLegal?: () => void;
  onChange?: (state: unknown) => void;
}) {
  if (readCookieConsent() !== null) return null;
  return (
    <Suspense fallback={null}>
      <LazyCookieConsentBanner {...props} />
    </Suspense>
  );
}

function ToastViewport({ locale, eager = false }: { locale: Locale; eager?: boolean }) {
  const [mounted, setMounted] = useState(
    () => eager || (typeof navigator !== "undefined" && navigator.onLine === false),
  );
  useEffect(() => {
    if (eager) {
      setMounted(true);
      return;
    }
    if (mounted) return;
    const activate = () => setMounted(true);
    const onToast = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string; tone?: string }>).detail;
      setMounted(true);
      if (detail?.message) {
        void import("./toast.js").then(() => {
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("polyglot:toast", { detail }));
          }, 40);
        });
      }
    };
    window.addEventListener("polyglot:toast", onToast, { once: true });
    window.addEventListener("offline", activate, { once: true });
    window.addEventListener("polyglot.sw-update-available", activate, { once: true });
    window.addEventListener("polyglot:sw-update", activate, { once: true });
    return () => {
      window.removeEventListener("polyglot:toast", onToast);
      window.removeEventListener("offline", activate);
      window.removeEventListener("polyglot.sw-update-available", activate);
      window.removeEventListener("polyglot:sw-update", activate);
    };
  }, [eager, mounted]);
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <LazyToastViewport locale={locale} />
    </Suspense>
  );
}

let workspaceStylesPromise: Promise<unknown> | null = null;
function ensureWorkspaceStyles(): Promise<unknown> {
  if (!workspaceStylesPromise) {
    workspaceStylesPromise = import("./style.css")
      .then(() => import("./layout-repairs.css"))
      .then(() => import("./physics-320px-hardening.css"))
      .then(() => import("./specificity-theme-repair.css"))
      .then(() => import("./impeccable-polish.css"))
      .catch(() => {});
  }
  return workspaceStylesPromise;
}

let loadedCinematicRuntime: typeof import("./cinematic-runtime.js") | null = null;
function scrollPageToTop() {
  scrollToTopImmediate();
}
import { CoreIcon } from "./core-icons.js";
import type { AppIconName, AppIconProps } from "./app-icons.js";
const LazyWorkspaceIcon = lazy(() =>
  import("./app-icons.js").then((m) => ({ default: m.AppIcon })),
);
function ShellIcon(props: AppIconProps) {
  return (
    <Suspense fallback={<span style={{ display: "inline-block", width: props.size ?? 18, height: props.size ?? 18 }} aria-hidden="true" />}>
      <LazyWorkspaceIcon {...props} />
    </Suspense>
  );
}
const UnifiedTopbar = lazy(() =>
  import("./shell/UnifiedTopbar.js").then((m) => ({ default: m.UnifiedTopbar })),
);
const StarCursorTrail = lazy(() =>
  import("./shell/StarCursorTrail.js").then((m) => ({ default: m.StarCursorTrail })),
);
const LightSunbeamOverlay = lazy(() =>
  import("./shell/LightSunbeamOverlay.js").then((m) => ({ default: m.LightSunbeamOverlay })),
);

function DeferredPublicAssistant({ locale }: { locale: Locale }) {
  const [activated, setActivated] = useState(false);
  useEffect(() => {
    const onOpen = () => setActivated(true);
    window.addEventListener("polyglot.open-assistant", onOpen, { once: true });
    return () => window.removeEventListener("polyglot.open-assistant", onOpen);
  }, []);
  if (activated) {
    return (
      <Suspense fallback={null}>
        <StudyAssistant
          scope={null}
          explanation={locale}
          locale={locale}
          publicMode
          initialOpen
          onEnsureStyles={() => void import("./learning-tools.css")}
        />
      </Suspense>
    );
  }
  const label =
    locale === "vi"
      ? "Mở trợ lý học tập"
      : locale === "zh"
        ? "打开学习助手"
        : "Open study assistant";
  return (
    <button
      type="button"
      className="assistant-bubble"
      aria-label={label}
      aria-expanded={false}
      aria-controls="lesson-assistant"
      onClick={() => setActivated(true)}
    >
      <CoreIcon name="message" size={24} color="currentColor" aria-hidden="true" />
    </button>
  );
}

function DeferredEffects() {
  const [mountTrail, setMountTrail] = useState(false);
  const [mountSunbeam, setMountSunbeam] = useState(false);
  const [adminFlat, setAdminFlat] = useState(
    () => typeof document !== "undefined" && document.documentElement.dataset.adminFlat === "true",
  );
  useEffect(() => {
    const syncAdminFlat = () => {
      setAdminFlat(document.documentElement.dataset.adminFlat === "true");
    };
    window.addEventListener("polyglot:admin-flat", syncAdminFlat);
    window.addEventListener("hashchange", syncAdminFlat);
    syncAdminFlat();
    const finePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointer = (event: PointerEvent) => {
      if (
        event.pointerType !== "touch" &&
        document.documentElement.dataset.adminFlat !== "true"
      ) {
        setMountTrail(true);
      }
    };
    if (finePointer) {
      window.addEventListener("pointermove", onPointer, { passive: true, once: true });
    }
    const timer = window.setTimeout(() => {
      setMountSunbeam(true);
    }, 1200);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("polyglot:admin-flat", syncAdminFlat);
      window.removeEventListener("hashchange", syncAdminFlat);
      if (finePointer) {
        window.removeEventListener("pointermove", onPointer);
      }
    };
  }, []);
  if (adminFlat) return null;
  return (
    <Suspense fallback={null}>
      {mountSunbeam ? <LightSunbeamOverlay /> : null}
      {mountTrail ? <StarCursorTrail /> : null}
    </Suspense>
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function transitionRoute(applyUpdate: () => void, focusMain = true): void {
  if (typeof document === "undefined") {
    applyUpdate();
    return;
  }
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      updateCallbackDone?: Promise<void>;
      ready?: Promise<void>;
      finished?: Promise<void>;
    };
  };
  const focusTarget = () => {
    if (!focusMain) return;
    requestAnimationFrame(() => {
      const main = document.getElementById("main-content");
      if (main && document.activeElement !== main) {
        main.dataset.programmaticFocus = "true";
        main.addEventListener(
          "blur",
          () => {
            delete main.dataset.programmaticFocus;
          },
          { once: true },
        );
        main.focus({ preventScroll: true });
      }
    });
  };
  const crossingSpatialShell =
    document.documentElement.dataset.presentationMode === "cinematic" &&
    (Boolean(document.querySelector(".spatial-world-universe")) ||
      ["", "#", "#home", "#dashboard"].includes(window.location.hash));
  if (
    typeof doc.startViewTransition === "function" &&
    !crossingSpatialShell &&
    !document.hidden &&
    !prefersReducedMotion()
  ) {
    try {
      const transition = doc.startViewTransition(() => {
        flushSync(applyUpdate);
      });
      void transition?.updateCallbackDone?.catch(() => {});
      void transition?.ready?.catch(() => {});
      void transition?.finished?.then(focusTarget, () => {});
      return;
    } catch {
    }
  }
  applyUpdate();
  focusTarget();
}

const PawPrintIcon: AppIconName = "paw-print";

const navigation: [string, CoreCopyKey, AppIconName][] = [
  ["home", "home", "home"],
  ["courses", "courses", "book-open"],
  ["grammar", "reading", "layers"],
  ["srs", "review", "cards"],
  ["pet", "pet", PawPrintIcon],
  ["practice", "practice", "users"],
  ["workshop", "games", "pencil"],
  ["library", "library", "folder-open"],
  ["history", "history", "history"],
  ["rankings", "ranking", "trophy"],
  ["settings", "settings", "settings"],
];
export const CINEMATIC_TOPBAR_ROUTES = new Set(["home", "courses", "grammar", "pet", "library", "rankings"]);

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  zh: "中文",
  vi: "Tiếng Việt",
};

export function normalizeHashRoute(raw: string): string {
  const trimmed = raw.replace(/^[#/]+/, "");
  if (!trimmed || trimmed === "main-content") return "home";
  if (trimmed.startsWith("legal/")) {
    const legalSub = trimmed.slice("legal/".length);
    if (LEGAL_PAGE_SET.has(legalSub)) return legalSub;
  }
  if (trimmed === "catalog") return "courses";
  if (trimmed.startsWith("catalog/")) {
    return `courses/${trimmed.slice("catalog/".length)}`;
  }
  if (trimmed === "library?tab=my-docs" || trimmed === "library/my-docs") {
    return "library/my-docs";
  }
  if (trimmed === "exams") return "mock-exams";
  if (trimmed.startsWith("exams/")) {
    return `mock-exams/${trimmed.slice("exams/".length)}`;
  }
  if (
    trimmed === "study" ||
    trimmed === "study-plan" ||
    trimmed.startsWith("study-plan/") ||
    trimmed === "daily-study-plan"
  ) {
    return "srs";
  }
  return trimmed;
}

function toCanonicalHashRoute(route: string): string {
  if (route === "mock-exams") return "exams";
  if (route.startsWith("mock-exams/")) {
    return `exams/${route.slice("mock-exams/".length)}`;
  }
  return route;
}

export function resolveAuthenticatedRoute(
  route: string,
  isAuthenticated: boolean,
): string {
  const head = route.split("/").filter(Boolean)[0] || "home";
  if (isAuthenticated && (head === "login" || head === "signup")) {
    return "home";
  }
  return route;
}

export function discardAccountVaultNotes(
  storage: Pick<Storage, "length" | "key" | "removeItem">,
  userId: string,
) {
  const rawPrefix = `polyglot.vault.note.${userId}.`;
  const encodedPrefix = `polyglot.vault.note.${encodeURIComponent(userId)}.`;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && (key.startsWith(rawPrefix) || key.startsWith(encodedPrefix))) {
        keys.push(key);
      }
    }
    for (const key of keys) storage.removeItem(key);
  } catch {}
}

const LEGAL_PAGE_SET = new Set<string>(["privacy", "terms", "cookies", "credits"]);

export const ANONYMOUS_DEVICE_STORAGE_ALLOWLIST: ReadonlySet<string> = new Set<string>([
  "polyglot.theme.active",
  "polyglot.themePreset.active",
  "polyglot.presentation.active",
  "polyglot.locale",
  "polyglot.motion3d",
  "polyglot.cursor-trail",
  "polyglot.sidebar_open",
  "polyglot.spatial-audio.muted",
  COOKIE_NOTICE_STORAGE_KEY,
  NOTEBOOK_VISIT_STORAGE_KEY,
  "polyglot.theme",
  "polyglot.themePreset",
  "polyglot.boot.hydrated.v1",
  "polyglot.guest-exploring",
]);

const POLYGLOT_STORAGE_KEY_RE = /^polyglot[._]/i;

export function purgeClientPrivacyStorage(
  userId?: string | null,
  storage?: Pick<Storage, "length" | "key" | "removeItem">,
  idb?: Pick<IDBFactory, "deleteDatabase">,
  sessionStore?: Pick<Storage, "length" | "key" | "removeItem">,
) {
  const sweepStorage = (
    target: Pick<Storage, "length" | "key" | "removeItem"> | undefined,
  ) => {
    if (!target) return;
    try {
      if (userId) {
        const encoded = encodeURIComponent(userId);
        removeStorageKeysByPrefix(target, `polyglot.exam-observation.${encoded}.`);
        removeStorageKeysByPrefix(target, `polyglot.exam-review.${encoded}:`);
        discardAccountVaultNotes(target, userId);
      }
      const keysToRemove: string[] = [];
      for (let i = 0; i < target.length; i++) {
        const key = target.key(i);
        if (!key || !POLYGLOT_STORAGE_KEY_RE.test(key)) continue;
        if (ANONYMOUS_DEVICE_STORAGE_ALLOWLIST.has(key)) continue;
        keysToRemove.push(key);
      }
      for (const key of keysToRemove) target.removeItem(key);
    } catch {}
  };

  const targetLocal =
    storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  const targetSession =
    sessionStore ??
    (storage ? undefined : typeof sessionStorage !== "undefined" ? sessionStorage : undefined);

  sweepStorage(targetLocal);
  sweepStorage(targetSession);
  clearAccountThemeCache();
  clearAccountPresentationCache();

  const targetIdb =
    idb ?? (typeof indexedDB !== "undefined" ? indexedDB : undefined);
  if (targetIdb && typeof targetIdb.deleteDatabase === "function") {
    for (const dbName of ["polyglot.local-speaking", "polyglot-offline-srs"]) {
      try {
        targetIdb.deleteDatabase(dbName);
      } catch {}
    }
  }
}

export interface ClientErrorEntry {
  kind: "error" | "unhandledrejection" | "boundary";
  message: string;
  source?: string;
  route?: string;
  timestamp: number;
}

const MAX_CLIENT_ERRORS = 30;
const MAX_CLIENT_ERROR_BEACONS = 5;
const clientErrorRing: ClientErrorEntry[] = [];
const clientErrorBeaconKeys = new Set<string>();
let clientErrorBeaconsSent = 0;

function sanitizeClientErrorMessage(raw: unknown): string {
  const base =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
        ? raw
        : String(raw ?? "Unknown error");
  return base
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[redacted-token]")
    .replace(/[A-Za-z]:\\[^\s)'"`]+/g, "[redacted-path]")
    .replace(/\/(?:Users|home|var|tmp|etc|opt|srv|root)\/[^\s)'"`]+/g, "[redacted-path]")
    .replace(/\?[^\s)]+/g, "")
    .slice(0, 240);
}

function sanitizeClientErrorSource(source: unknown): string | undefined {
  if (typeof source !== "string" || !source.trim()) return undefined;
  return source.split("?")[0]!.slice(0, 120);
}

function sanitizeClientErrorRoute(route: unknown): string {
  const fallback =
    typeof window !== "undefined" && typeof window.location?.hash === "string"
      ? window.location.hash.replace(/^#/, "") || "/"
      : "/";
  const raw = typeof route === "string" && route.trim() ? route : fallback;
  return (
    raw
      .split("?")[0]!
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted]")
      .replace(/\b[a-f0-9]{24,}\b/gi, "[id]")
      .trim()
      .slice(0, 120) || "/"
  );
}

function readClientReleaseTag(): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  const raw = typeof metaEnv?.VITE_APP_RELEASE === "string" ? metaEnv.VITE_APP_RELEASE : "web";
  return raw.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 40) || "web";
}

function isBrowserProductionRuntime(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const metaEnv = (import.meta as unknown as { env?: { PROD?: boolean } }).env;
  return metaEnv?.PROD === true;
}

export function sendClientErrorBeacon(
  entry: {
    kind: ClientErrorEntry["kind"];
    message: string;
    route?: string;
    release?: string;
  },
  options?: { force?: boolean },
): boolean {
  if (!options?.force && !isBrowserProductionRuntime()) return false;
  if (clientErrorBeaconsSent >= MAX_CLIENT_ERROR_BEACONS) return false;
  const route = sanitizeClientErrorRoute(entry.route);
  const message = sanitizeClientErrorMessage(entry.message);
  const release = (entry.release ?? readClientReleaseTag())
    .replace(/[^A-Za-z0-9._-]/g, "")
    .slice(0, 40) || "web";
  const dedupeKey = `${entry.kind}|${route}|${message}`;
  if (clientErrorBeaconKeys.has(dedupeKey)) return false;
  clientErrorBeaconKeys.add(dedupeKey);
  clientErrorBeaconsSent += 1;

  const body = JSON.stringify({
    kind: entry.kind,
    route,
    message,
    release,
  });

  try {
    const hasCsrfCookie =
      typeof document !== "undefined" &&
      /(?:^|;\s*)polyglot_csrf=/.test(document.cookie || "");
    if (
      !hasCsrfCookie &&
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      typeof Blob !== "undefined"
    ) {
      const queued = navigator.sendBeacon(
        "/api/v1/client-errors",
        new Blob([body], { type: "application/json" }),
      );
      if (queued) return true;
    }
    if (typeof fetch === "function") {
      void fetch("/api/v1/client-errors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
        credentials: "omit",
      }).catch(() => {});
      return true;
    }
  } catch {}
  return false;
}

export function recordClientError(
  entry: Omit<ClientErrorEntry, "timestamp"> & { timestamp?: number },
): void {
  const sanitizedMessage = sanitizeClientErrorMessage(entry.message);
  const sanitizedRoute = sanitizeClientErrorRoute(entry.route);
  clientErrorRing.push({
    kind: entry.kind,
    message: sanitizedMessage,
    ...(entry.source ? { source: sanitizeClientErrorSource(entry.source) } : {}),
    route: sanitizedRoute,
    timestamp: entry.timestamp ?? Date.now(),
  });
  while (clientErrorRing.length > MAX_CLIENT_ERRORS) {
    clientErrorRing.shift();
  }
  sendClientErrorBeacon({
    kind: entry.kind,
    route: sanitizedRoute,
    message: sanitizedMessage,
  });
}

export function getRecentClientErrors(): ClientErrorEntry[] {
  return clientErrorRing.slice();
}

export function clearRecentClientErrorsForTests(): void {
  clientErrorRing.length = 0;
  clientErrorBeaconKeys.clear();
  clientErrorBeaconsSent = 0;
}

export function installClientErrorListeners(
  target?: Pick<Window, "addEventListener" | "removeEventListener">,
): () => void {
  const win = target ?? (typeof window !== "undefined" ? window : undefined);
  if (!win || typeof win.addEventListener !== "function") return () => {};
  const onError = (event: Event) => {
    const errEvent = event as ErrorEvent;
    recordClientError({
      kind: "error",
      message: sanitizeClientErrorMessage(errEvent.message || errEvent.error || "Script error"),
      source: sanitizeClientErrorSource(errEvent.filename),
    });
  };
  const onRejection = (event: Event) => {
    const rejEvent = event as PromiseRejectionEvent;
    recordClientError({
      kind: "unhandledrejection",
      message: sanitizeClientErrorMessage(rejEvent.reason ?? "Unhandled rejection"),
    });
  };
  const onBoundary = (event: Event) => {
    const detail = (event as CustomEvent<{ message?: unknown; label?: unknown }>).detail;
    recordClientError({
      kind: "boundary",
      message: sanitizeClientErrorMessage(detail?.message ?? "Component boundary error"),
      source: sanitizeClientErrorSource(detail?.label),
    });
  };
  win.addEventListener("error", onError);
  win.addEventListener("unhandledrejection", onRejection);
  win.addEventListener("polyglot:client-error-boundary", onBoundary);
  return () => {
    win.removeEventListener("error", onError);
    win.removeEventListener("unhandledrejection", onRejection);
    win.removeEventListener("polyglot:client-error-boundary", onBoundary);
  };
}

export function NetworkStatusBanner({
  locale,
  reconnecting,
  maintenance,
}: {
  locale: Locale;
  reconnecting: boolean;
  maintenance: boolean;
}) {
  if (!reconnecting && !maintenance) return null;
  const copy = coreTranslator(locale);
  const text = maintenance ? copy("networkMaintenance") : copy("networkReconnecting");
  return (
    <div
      className={`presentation-recovery-notice ${maintenance ? "notice-warning" : "notice-info"}`}
      role="status"
      aria-live="polite"
      data-testid="network-status-banner"
      data-network-state={maintenance ? "maintenance" : "reconnecting"}
    >
      <span
        className="notice-icon"
        aria-hidden="true"
        style={{ display: "inline-flex", alignItems: "center" }}
      >
        {maintenance ? (
          <CoreIcon name="warning" tone="rose" size={16} />
        ) : (
          <CoreIcon name="info" tone="cyan" size={16} />
        )}
      </span>
      <span className="notice-text">{text}</span>
    </div>
  );
}

let initialSessionProbePromise: ReturnType<typeof fetchSession> | null =
  typeof window !== "undefined" ? fetchSession() : null;

let initialAuthCssPromise: Promise<unknown> | null = null;
if (typeof window !== "undefined") {
  const bootHash = normalizeHashRoute(location.hash.slice(1).split("#")[0] || "home");
  const bootPage = bootHash.split("/").filter(Boolean)[0] || "home";
  if (bootPage === "login" || bootPage === "signup") {
    const bootView = new URLSearchParams(location.search).get("view");
    const bootMode =
      bootView === "basic"
        ? "basic"
        : bootView === "cinematic"
          ? "cinematic"
          : readActivePresentationMode();
    initialAuthCssPromise = Promise.all([
      import("./auth-core.css"),
      bootMode === "cinematic"
        ? import("./auth-3d-cinematic.css")
        : Promise.all([import("./auth-2d-book.css"), import("./auth-form.js")]),
    ]).catch(() => {});
  }
}

function consumeInitialSessionProbe(signal: AbortSignal) {
  if (initialSessionProbePromise) {
    const pending = initialSessionProbePromise;
    initialSessionProbePromise = null;
    return pending;
  }
  return fetchSession(signal);
}

function App() {
  const [examMode, setExamModeState] = useState(false);
  const [examMeta, setExamMeta] = useState<{
    attemptId?: string;
    attemptKind?: "placement" | "mock" | "checkpoint";
  } | null>(null);
  const setExamMode = useCallback(
    (
      active: boolean,
      meta?: { attemptId?: string; attemptKind?: "placement" | "mock" | "checkpoint" },
    ) => {
      setExamModeState(active);
      setExamMeta(active ? (meta ?? null) : null);
    },
    [],
  );
  const [studyFocus, setStudyFocus] = useState(false);
  const viewParam = new URLSearchParams(location.search).get("view");
  const basicRecovery = viewParam === "basic";
  const cinematicRequested = viewParam === "cinematic";
  const [locale, setLocale] = useState<Locale>(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("polyglot.locale");
    } catch {}
    return ["vi", "en", "zh"].includes(saved ?? "")
      ? (saved as Locale)
      : navigator.language.startsWith("zh")
        ? "zh"
        : navigator.language.startsWith("vi")
          ? "vi"
          : "en";
  });
  const [fullI18nReady, setFullI18nReady] = useState(() => Boolean(fullI18nMod));
  const t = useCallback(
    (key: CopyKey): string => {
      if (fullI18nMod) return fullI18nMod.translator(locale)(key);
      const core = coreTranslator(locale);
      const value = (core as (k: string) => string | undefined)(key);
      return value ?? key;
    },
    [locale, fullI18nReady],
  );
  const [path, setPath] = useState(() =>
      normalizeHashRoute(location.hash.slice(1).split("#")[0] || "home"),
    ),
    [user, setUser] = useState<User | null>(null),
    [adminNetworkAllowed, setAdminNetworkAllowed] = useState(true),
    [booting, setBooting] = useState(() => {
      if (typeof window === "undefined") return true;
      const bootPage = normalizeHashRoute(location.hash.slice(1).split("#")[0] || "home").split("/").filter(Boolean)[0] || "home";
      const hasSessionHint =
        (typeof document !== "undefined" && /(?:^|;\s*)polyglot_csrf=/.test(document.cookie || "")) ||
        (() => {
          try {
            return sessionStorage.getItem("polyglot.auth.active") === "1";
          } catch {
            return false;
          }
        })();
      const cinematicIntent = !basicRecovery && (cinematicRequested || readActivePresentationMode() === "cinematic");
      const guestFlag = (() => { try { return sessionStorage.getItem("polyglot.guest-exploring") === "1"; } catch { return false; } })();
      if (!hasSessionHint && !cinematicIntent && !guestFlag && !LEGAL_PAGE_SET.has(bootPage) && !isGuestRouteAllowed(bootPage)) {
        return false;
      }
      return true;
    }),
    [bootError, setBootError] = useState<DisplayError>(""),
    [bootAttempt, setBootAttempt] = useState(0),
    [revision, setRevision] = useState(0),
    [error, setError] = useState<DisplayError>(""),
    [streakDays, setStreakDays] = useState(0);
  const effectivePath = resolveAuthenticatedRoute(path, Boolean(user));
  const routeSegments = effectivePath.split("/").filter(Boolean);
  const page = routeSegments[0] || "home";
  const routeId = routeSegments[1];
  const earthControllerRef = useRef<CinematicEarthController | null>(null);
  const [hoveredBeacon, setHoveredBeacon] = useState<HoveredBeaconOverlay | null>(null);
  const [authRegisterMode, setAuthRegisterMode] = useState(
    () => page === "signup",
  );
  const [mobileAuthTarget, setMobileAuthTarget] = useState<"login" | "signup" | null>(
    () => (page === "signup" ? "signup" : page === "login" ? "login" : null),
  );
  const [authInputFocused, setAuthInputFocused] = useState(false);
  useEffect(() => {
    if (page === "signup") setAuthRegisterMode(true);
    else if (page === "login") setAuthRegisterMode(false);
  }, [page]);
  useEffect(() => {
    if (!user) return;
    const rawHead = path.split("/").filter(Boolean)[0] || "home";
    if (rawHead === "login" || rawHead === "signup") {
      routeRef.current = "home";
      setPath("home");
      if (typeof location !== "undefined" && typeof history !== "undefined") {
        history.replaceState(null, "", `${location.pathname}${location.search}#home`);
      }
    }
  }, [user, path]);
  const [themeMode, setThemeMode] = useState<ThemeMode>(readActiveTheme);
  const [themePreset, setThemePreset] = useState<ThemePreset>(readActiveThemePreset);
  const [presentationMode, setPresentationMode] = useState<PresentationMode>(
    () =>
      basicRecovery
        ? "basic"
        : cinematicRequested
          ? "cinematic"
          : readActivePresentationMode(),
  );
  const [activeCourseLanguage, setActiveCourseLanguageState] = useState<string>(
    () => {
      try {
        const saved = localStorage.getItem("polyglot.activeLanguage");
        if (saved === "en" || saved === "zh") return saved;
      } catch {}
      return "en";
    },
  );
  const [pendingPreferences, setPendingPreferences] = useState(0);
  const [onboardingMode, setOnboardingMode] = useState<OnboardingMode>(() =>
    readOnboardingMode(null),
  );
  const [completedZeroStartLessons, setCompletedZeroStartLessons] = useState(0);
  const navDisclosure = useMemo(
    () =>
      disclosureVisibility({
        onboardingMode,
        completedZeroStartLessons,
      }),
    [onboardingMode, completedZeroStartLessons],
  );
  const beginnerDisclosureActive = navDisclosure.beginnerOnly;

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 820px)").matches : false,
  );

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("polyglot.sidebar_open", String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 820px)");
    const syncDrawer = () => {
      setIsMobileViewport(mq.matches);
      if (mq.matches) setIsSidebarOpen(false);
    };
    syncDrawer();
    mq.addEventListener("change", syncDrawer);
    return () => mq.removeEventListener("change", syncDrawer);
  }, []);

  const switchActiveCourseLanguage = useCallback((lang: string) => {
    const normalized = lang === "zh" ? "zh" : "en";
    setActiveCourseLanguageState(normalized);
    try {
      localStorage.setItem("polyglot.activeLanguage", normalized);
      if (user?.id) localStorage.setItem(`polyglot.catalog.${user.id}`, normalized);
    } catch {}
    window.dispatchEvent(
      new CustomEvent("polyglot.course-language-changed", {
        detail: { language: normalized },
      }),
    );
  }, [user?.id]);

  useEffect(() => {
    if (!routeId) return;
    if (
      page === "courses" ||
      page === "lesson" ||
      page === "placement" ||
      page === "checkpoint"
    ) {
      if (routeId.startsWith("zh-") && activeCourseLanguage !== "zh") {
        switchActiveCourseLanguage("zh");
      } else if (routeId.startsWith("en-") && activeCourseLanguage !== "en") {
        switchActiveCourseLanguage("en");
      }
    }
  }, [page, routeId, activeCourseLanguage, switchActiveCourseLanguage]);

  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem("polyglot.guest-exploring") === "1";
    } catch {
      return false;
    }
  });
  const [cookieAcknowledged, setCookieAcknowledged] = useState<boolean>(
    () => readCookieConsent() !== null,
  );
  const [networkStatus, setNetworkStatus] = useState<{
    reconnecting: boolean;
    maintenance: boolean;
  }>({ reconnecting: false, maintenance: false });
  useEffect(() => {
    const shell = document.getElementById("auth-mobile-cold-shell");
    if (!shell) return;
    let frameId = 0;
    let innerId = 0;
    let waits = 0;
    const scheduleRemove = () => {
      const hasFcp =
        typeof performance !== "undefined" &&
        typeof performance.getEntriesByType === "function" &&
        performance.getEntriesByType("paint").some((entry) => entry.name === "first-contentful-paint");
      if (!hasFcp && waits < 30) {
        waits += 1;
        frameId = requestAnimationFrame(scheduleRemove);
        return;
      }
      frameId = requestAnimationFrame(() => {
        innerId = requestAnimationFrame(() => shell.remove());
      });
    };
    frameId = requestAnimationFrame(scheduleRemove);
    return () => {
      cancelAnimationFrame(frameId);
      if (innerId) cancelAnimationFrame(innerId);
    };
  }, []);
  useEffect(() => installClientErrorListeners(), []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onNetworkStatus = (event: Event) => {
      const detail = (event as CustomEvent<{ reconnecting?: boolean; maintenance?: boolean }>).detail;
      setNetworkStatus({
        reconnecting: Boolean(detail?.reconnecting),
        maintenance: Boolean(detail?.maintenance),
      });
    };
    window.addEventListener("polyglot:network-status", onNetworkStatus);
    return () => window.removeEventListener("polyglot:network-status", onNetworkStatus);
  }, []);
  const [recoveryNotice, setRecoveryNotice] = useState<{
    type: "info" | "warning";
    text: string;
  } | null>(() => {
    if (basicRecovery) {
      return {
        type: "info",
        text:
          locale === "vi"
            ? "Đang dùng chế độ Cơ bản (2D) nhẹ nhàng — bạn có thể bật lại 3D bất kỳ lúc nào."
            : locale === "zh"
              ? "当前使用轻量基础模式 (2D)，可随时切回 3D 空间。"
              : "Basic 2D view active — switch back to 3D anytime.",
      };
    }
    return null;
  });
  const preferenceSession = useRef({ controller: new AbortController(), writes: Promise.resolve() }),
    account = useRef(user);
  account.current = user;
  useLayoutEffect(() => {
    const session = { controller: new AbortController(), writes: Promise.resolve() };
    preferenceSession.current = session;
    setPendingPreferences(0);
    return () => session.controller.abort();
  }, [user?.id]);
  useLayoutEffect(() => {
    if (booting) return;
    const next =
      user && isThemeMode(user.themeMode)
        ? user.themeMode
        : readThemeMode(user?.id ?? null);
    setThemeMode(next);
    paintTheme(next, matchMedia("(prefers-color-scheme: dark)").matches);
    rememberTheme(user?.id ?? null, next);

    const nextPreset = readThemePreset(user?.id ?? null);
    setThemePreset(nextPreset);
    paintThemePreset(nextPreset);
    rememberThemePreset(user?.id ?? null, nextPreset);

    const desiredPresentation = basicRecovery
      ? "basic"
      : cinematicRequested
        ? "cinematic"
        : user && isPresentationMode(user.presentationMode)
          ? user.presentationMode
          : readPresentationMode(user?.id ?? null);
    const nextPresentation: PresentationMode =
      desiredPresentation === "cinematic" && !detectWebGLSupport()
        ? "basic"
        : desiredPresentation;
    setPresentationMode(nextPresentation);
    paintPresentationMode(nextPresentation);
    rememberPresentationMode(user?.id ?? null, nextPresentation);

    setOnboardingMode(readOnboardingMode(user?.id ?? null));
    setCompletedZeroStartLessons(0);
  }, [user?.id, booting]);
  useLayoutEffect(() => {
    if (booting) return;
    const media = matchMedia("(prefers-color-scheme: dark)"),
      update = () => {
        paintThemePreset(themePreset);
        paintTheme(themeMode, media.matches);
      };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [themeMode, themePreset, booting]);
  useEffect(() => {
    if (examMode || page === "placement") {
      void import("./exam-focus.css");
    }
  }, [examMode, page]);
  useEffect(() => {
    setStudyFocus(false);
  }, [page]);
  useEffect(() => {
    if (!examMode || !examMeta?.attemptId) return;
    const attemptId = examMeta.attemptId;
    const attemptKind = examMeta.attemptKind ?? "placement";
    const endpoint =
      attemptKind === "mock"
        ? `/mock-attempts/${encodeURIComponent(attemptId)}/devtools-signal`
        : `/attempts/${encodeURIComponent(attemptId)}/devtools-signal`;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    void import("./exam-devtools-guard.js")
      .then((mod) => {
        if (cancelled) return;
        cleanup = mod.startExamDevToolsGuard({
          attemptId,
          attemptKind,
          presentationMode,
          report: async (payload) => {
            await api(endpoint, "POST", payload);
          },
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [examMode, examMeta?.attemptId, examMeta?.attemptKind, presentationMode]);
  useEffect(() => {
    if (booting) return;
    const inSpatialGlobe =
      presentationMode === "cinematic" &&
      (!user || page === "home" || page === "dashboard");
    if (inSpatialGlobe || examMode || studyFocus) {
      destroySmoothScroll();
      return;
    }
    return initSmoothScroll();
  }, [booting, presentationMode, user?.id, page, examMode, studyFocus]);
  useLayoutEffect(() => {
    if (typeof document === "undefined") return;
    if (page === "admin") {
      document.documentElement.dataset.adminFlat = "true";
    } else {
      delete document.documentElement.dataset.adminFlat;
    }
    window.dispatchEvent(new Event("polyglot:admin-flat"));
  }, [page]);
  useEffect(() => {
    if (!recoveryNotice || recoveryNotice.type !== "info") return;
    const timer = window.setTimeout(() => {
      setRecoveryNotice((current) => (current === recoveryNotice ? null : current));
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [recoveryNotice]);
  useLayoutEffect(() => {
    if (booting) return;
    paintPresentationMode(presentationMode);
    if (presentationMode === "cinematic" && page !== "admin") {
      let cancelled = false;
      let cleanup = () => {};
      const interactive =
        !examMode &&
        !studyFocus &&
        Boolean(user) &&
        page !== "home" &&
        page !== "dashboard";
      void import("./cinematic-runtime.js")
        .then((mod) => {
          if (cancelled) return;
          loadedCinematicRuntime = mod;
          cleanup = mod.startCinematicRuntime({
            interactive,
            glass: !examMode && !studyFocus,
            smoothScroll: false,
          });
        })
        .catch(() => {});
      return () => {
        cancelled = true;
        cleanup();
      };
    } else if (loadedCinematicRuntime) {
      loadedCinematicRuntime.stopCinematicRuntime({ smoothScroll: false });
    }
  }, [presentationMode, booting, examMode, studyFocus, page, user?.id]);
  const routeRef = useRef(path);
  routeRef.current = path;
  const examModeRef = useRef(examMode);
  examModeRef.current = examMode;
  const postLoginRouteRef = useRef<string | null>(null);
  const go = useCallback((next: string) => {
    const normalizedInput = next.startsWith("#") ? next.slice(1) : next;
    const [cleanRoute, sectionAnchor] = normalizedInput.split("#");
    const targetRoute = resolveAuthenticatedRoute(
      normalizeHashRoute(cleanRoute || "home"),
      Boolean(account.current),
    );
    const publicRoute = toCanonicalHashRoute(targetRoute);
    const canonicalHash = sectionAnchor ? `${publicRoute}#${sectionAnchor}` : publicRoute;
    if (typeof window !== "undefined" && window.innerWidth < 820) {
      setIsSidebarOpen(false);
    }
    setError("");
    if (targetRoute === routeRef.current && !sectionAnchor) return;
    const leavePromise = examMode
      ? import("./exam-session.js").then((m) => m.leaveActiveExam())
      : Promise.resolve(true);
    void leavePromise
      .then((allowed) => {
        if (!allowed) return;
        const applyNav = () => {
          routeRef.current = targetRoute;
          location.hash = canonicalHash;
          setPath(targetRoute);
          if (sectionAnchor) {
            requestAnimationFrame(() => {
              document.getElementById(sectionAnchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          } else {
            scrollPageToTop();
          }
        };
        transitionRoute(applyNav, !sectionAnchor);
      })
      .catch(setError);
  }, []);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  const [lookupActivated, setLookupActivated] = useState(false);
  const [shortcutsActivated, setShortcutsActivated] = useState(false);
  useEffect(() => {
    if (lookupActivated) return;
    const triggerLookup = (reemitOpen: boolean) => {
      setLookupActivated(true);
      if (reemitOpen) {
        void import("./global-lookup-palette.js").then(() => {
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("polyglot:open-lookup-palette"));
          }, 30);
        });
      }
    };
    const onOpenEvent = () => triggerLookup(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        triggerLookup(true);
      }
    };
    const onMouseUp = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (
        target?.closest(
          '[data-lookup-scope="study"], .lesson-workspace, .grammar-hub-page, .vault-reader, .user-docs-reader, .library-workspace, .course-workspace, .reading-passage',
        )
      ) {
        triggerLookup(false);
      }
    };
    window.addEventListener("polyglot:open-lookup-palette", onOpenEvent);
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("polyglot:open-lookup-palette", onOpenEvent);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mouseup", onMouseUp);
    };
  }, [lookupActivated]);
  useEffect(() => {
    if (shortcutsActivated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "?" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      setShortcutsActivated(true);
      void import("./shortcuts-modal.js").then(() => {
        window.setTimeout(() => {
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }));
        }, 30);
      });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcutsActivated]);
  useEffect(() => {
    if (!user?.id) {
      setStreakDays(0);
      return;
    }
    const controller = new AbortController();
    const onHomeRoute = page === "home" || page === "dashboard";
    if (!onHomeRoute) {
      api<{ streak?: number }>("/dashboard", "GET", undefined, controller.signal)
        .then((d) => {
          if (typeof d?.streak === "number" && Number.isFinite(d.streak)) {
            setStreakDays(d.streak);
          }
        })
        .catch(() => {});
    }
    const handleStreak = (event: Event) => {
      const value = (event as CustomEvent<{ streak?: number }>).detail?.streak;
      if (typeof value === "number" && Number.isFinite(value)) {
        setStreakDays(value);
      }
    };
    window.addEventListener("polyglot:streak-updated", handleStreak);
    return () => {
      controller.abort();
      window.removeEventListener("polyglot:streak-updated", handleStreak);
    };
  }, [user?.id, revision, page]);
  useEffect(() => {
    const controller = new AbortController();
    const repeat = isRepeatVisitFastPath();
    if (bootAttempt > 0) setBooting(true);
    setBootError("");
    reportLoadingProgress("app", repeat ? 0.6 : 0.18, "session", true);
    const initialCinematicIntent =
      !basicRecovery &&
      (cinematicRequested || readActivePresentationMode() === "cinematic");
    const earlyPreloadTasks: Promise<unknown>[] = [];
    if (initialCinematicIntent && detectWebGLSupport()) {
      void import("./cinematic-scene.js").catch(() => {});
      earlyPreloadTasks.push(
        import("./cinematic-runtime.js")
          .then((mod) => {
            loadedCinematicRuntime = mod;
          })
          .catch(() => {}),
      );
    }
    consumeInitialSessionProbe(controller.signal)
      .then(async (session) => {
        if (controller.signal.aborted) return;
        const resolvedUser = session.authenticated && session.user ? session.user : null;
        const resolvedLocale: Locale =
          resolvedUser && ["vi", "en", "zh"].includes(resolvedUser.uiLocale)
            ? (resolvedUser.uiLocale as Locale)
            : locale;
        const desiredPresentation: PresentationMode = basicRecovery
          ? "basic"
          : cinematicRequested
            ? "cinematic"
            : resolvedUser && isPresentationMode(resolvedUser.presentationMode)
              ? resolvedUser.presentationMode
              : readPresentationMode(resolvedUser?.id ?? null);
        let settledPresentation: PresentationMode = desiredPresentation;
        if (desiredPresentation === "cinematic" && !detectWebGLSupport()) {
          settledPresentation = "basic";
          setRecoveryNotice({
            type: "warning",
            text:
              resolvedLocale === "vi"
                ? "Trình duyệt hoặc thiết bị chưa hỗ trợ WebGL/3D. Hệ thống tự động duy trì chế độ Cơ bản (Basic)."
                : resolvedLocale === "zh"
                  ? "当前环境未检测到 WebGL/3D 硬件加速支持。已自动保留基础模式 (Basic)。"
                  : "WebGL/3D hardware acceleration is not supported. Retaining Basic mode.",
          });
        }
        paintPresentationMode(settledPresentation);
        setPresentationMode(settledPresentation);
        rememberPresentationMode(resolvedUser?.id ?? null, settledPresentation);

        const preloadTasks: Promise<unknown>[] = [...earlyPreloadTasks];
        if (settledPresentation === "cinematic" && !loadedCinematicRuntime) {
          void import("./cinematic-scene.js").catch(() => {});
          preloadTasks.push(
            import("./cinematic-runtime.js")
              .then((mod) => {
                loadedCinematicRuntime = mod;
              })
              .catch(() => {}),
          );
        }
        if (resolvedUser) {
          try {
            sessionStorage.setItem("polyglot.auth.active", "1");
          } catch {}
          reportLoadingProgress("app", 0.72, "hydrate", true);
          preloadTasks.push(ensureWorkspaceStyles());
          preloadTasks.push(
            ensureFullI18n().then((mod) => {
              if (mod) setFullI18nReady(true);
            }),
          );
          account.current = resolvedUser;
          setUser(resolvedUser);
          setAdminNetworkAllowed(session.adminNetworkAllowed ?? true);
          setLocale(resolvedLocale);
          if (preloadTasks.length > 0) await Promise.all(preloadTasks);
          return;
        }
        reportLoadingProgress("app", 0.75, "hydrate", true);
        try {
          sessionStorage.removeItem("polyglot.auth.active");
        } catch {}
        account.current = null;
        setUser(null);
        setAdminNetworkAllowed(true);
        purgeClientPrivacyStorage(null);
        if (!LEGAL_PAGE_SET.has(page) && !isGuestRouteAllowed(page)) {
          preloadTasks.push(
            initialAuthCssPromise ?? import("./auth-experience.css").catch(() => {}),
          );
        } else {
          preloadTasks.push(ensureWorkspaceStyles());
          preloadTasks.push(
            ensureFullI18n().then((mod) => {
              if (mod) setFullI18nReady(true);
            }),
          );
        }
        if (preloadTasks.length > 0) await Promise.all(preloadTasks);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setBootError(err instanceof Error ? err : new Error("Connection failed"));
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        reportLoadingProgress("app", 1, "ready", false);
        markAppHydratedOnce();
        setBooting(false);
      });
    return () => controller.abort();
  }, [bootAttempt]);
  const appLoadState = useLoadingProgress("app");
  useEffect(() => {
    const normalizeLegacyExamsHash = (rawValue: string) => {
      const [rawRoute, rawAnchor] = rawValue.split("#");
      const trimmed = (rawRoute || "").replace(/^\/+/, "");
      if (trimmed === "mock-exams" || trimmed.startsWith("mock-exams/")) {
        const publicRoute = toCanonicalHashRoute(trimmed);
        const canonicalHash = rawAnchor ? `#${publicRoute}#${rawAnchor}` : `#${publicRoute}`;
        window.history.replaceState(null, "", canonicalHash);
      }
    };
    normalizeLegacyExamsHash(location.hash.slice(1));
    const change = () => {
      const rawNext = location.hash.slice(1) || "home";
      if (rawNext === "main-content") {
        history.replaceState(
          null,
          "",
          `${location.pathname}${location.search}#${toCanonicalHashRoute(routeRef.current)}`,
        );
        const main = document.getElementById("main-content");
        if (main) {
          main.focus({ preventScroll: false });
          main.scrollIntoView({ block: "start" });
        }
        return;
      }
      normalizeLegacyExamsHash(rawNext);
      const [next, sectionAnchor] = rawNext.split("#");
      const rawTargetRoute = normalizeHashRoute(next || "home");
      const targetRoute = resolveAuthenticatedRoute(rawTargetRoute, Boolean(account.current));
      if (targetRoute !== rawTargetRoute && typeof history !== "undefined") {
        history.replaceState(
          null,
          "",
          `${location.pathname}${location.search}#${toCanonicalHashRoute(targetRoute)}`,
        );
      }
      setError("");
      if (targetRoute === routeRef.current && !sectionAnchor) return;
      if (examModeRef.current) {
        history.replaceState(null, "", `${location.pathname}${location.search}#${toCanonicalHashRoute(routeRef.current)}`);
        go(rawNext);
        return;
      }
      transitionRoute(() => {
        routeRef.current = targetRoute;
        setPath(targetRoute);
        if (sectionAnchor) {
          requestAnimationFrame(() => {
            document.getElementById(sectionAnchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        } else {
          scrollPageToTop();
        }
      }, !sectionAnchor);
    };
    const onAuthExpired = () => {
      if (!account.current) return;
      const expiredUserId = account.current.id;
      if (routeRef.current && routeRef.current !== "home") {
        postLoginRouteRef.current = routeRef.current;
      }
      purgeClientPrivacyStorage(expiredUserId);
      account.current = null;
      setUser(null);
      setRecoveryNotice({
        type: "warning",
        text:
          locale === "vi"
            ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục."
            : locale === "zh"
              ? "登录状态已过期，请重新登录以继续当前学习。"
              : "Your session expired. Sign in again to resume where you left off.",
      });
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("polyglot.auth-expired", onAuthExpired);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("polyglot.auth-expired", onAuthExpired);
    };
  }, [go, locale]);
  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem("polyglot.locale", locale);
    } catch {}
  }, [locale]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import("./pwa-register.js")
        .then((mod) => mod.registerPolyglotServiceWorker())
        .catch(() => {});
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import("./seo.js")
        .then((mod) => mod.applyRouteSeo(page, routeId, locale))
        .catch(() => {});
    }, 600);
    return () => window.clearTimeout(timer);
  }, [page, routeId, locale]);
  async function savePreferences(patch: UserPreferences) {
    if (!user) return;
    const userId = user.id;
    const session = preferenceSession.current;
    setPendingPreferences((n) => n + 1);
    const operation = session.writes.then(async () => {
      if (account.current?.id !== userId || preferenceSession.current !== session) return;
      const updated = await api<User>("/me/preferences", "PATCH", patch, session.controller.signal);
      if (account.current?.id === userId && preferenceSession.current === session) {
        account.current = updated;
        setUser(updated);
      }
    });
    session.writes = operation.catch(() => {});
    try {
      await operation;
    } finally {
      if (preferenceSession.current === session) setPendingPreferences((n) => Math.max(0, n - 1));
    }
  }
  async function changeLocale(next: Locale) {
    setLocale(next);
    if (!user) return;
    const userId = user.id;
    const session = preferenceSession.current;
    try {
      await savePreferences({ uiLocale: next });
    } catch (e) {
      if (account.current?.id === userId && preferenceSession.current === session) setError(e as Error);
    }
  }
  async function changeTheme(next: ThemeMode) {
    if (!isThemeMode(next)) return;
    const userId = user?.id ?? null;
    const session = preferenceSession.current;
    const previous = themeMode;
    const prefersDark =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-color-scheme: dark)").matches;
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.dataset.themeSwitching = "true";
      root.removeAttribute("data-theme-transition");
      paintTheme(next, prefersDark);
      rememberTheme(userId, next);
      try {
        flushSync(() => {
          setThemeMode(next);
        });
      } catch {
        setThemeMode(next);
      }
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          delete root.dataset.themeSwitching;
        }),
      );
    } else {
      paintTheme(next, prefersDark);
      rememberTheme(userId, next);
      setThemeMode(next);
    }
    if (userId) {
      try {
        await savePreferences({ themeMode: next });
      } catch (e) {
        if (
          account.current?.id === userId &&
          preferenceSession.current === session
        ) {
          setThemeMode(previous);
          paintTheme(previous, prefersDark);
          rememberTheme(userId, previous);
          setError(e as Error);
        }
      }
    }
  }
  const changeThemeRef = useRef(changeTheme);
  changeThemeRef.current = changeTheme;
  const stableChangeTheme = useCallback(
    (next: ThemeMode) => changeThemeRef.current(next),
    [],
  );
  const navigateHome = useCallback(() => go("home"), [go]);
  const navigateSettings = useCallback(() => go("settings"), [go]);
  function changeThemePreset(next: ThemePreset) {
    if (!isThemePreset(next)) return;
    const userId = user?.id ?? null;
    setThemePreset(next);
    paintThemePreset(next);
    rememberThemePreset(userId, next);
  }
  function changeOnboardingMode(next: OnboardingMode) {
    const userId = user?.id ?? null;
    setOnboardingMode(next);
    writeOnboardingMode(userId, next);
    if (userId) {
      void api("/adaptive-preferences", "PUT", { onboardingMode: next }).catch(
        () => {},
      );
    }
  }
  async function changePresentationMode(next: PresentationMode) {
    if (!isPresentationMode(next)) return;
    const userId = user?.id ?? null;
    const session = preferenceSession.current;
    const previous = presentationMode;
    if (next === "cinematic") {
      if (!detectWebGLSupport()) {
        setRecoveryNotice({
          type: "warning",
          text:
            locale === "vi"
              ? "Trình duyệt hoặc thiết bị chưa hỗ trợ WebGL/3D. Hệ thống tự động duy trì chế độ Cơ bản (Basic)."
              : locale === "zh"
                ? "当前环境未检测到 WebGL/3D 硬件加速支持。已自动保留基础模式 (Basic)。"
                : "WebGL/3D hardware acceleration is not supported. Retaining Basic mode.",
        });
        setPresentationMode("basic");
        paintPresentationMode("basic");
        rememberPresentationMode(userId, "basic");
        return;
      }
      const url = new URL(location.href);
      if (url.searchParams.has("view")) {
        url.searchParams.delete("view");
        history.replaceState(null, "", url);
      }
      setRecoveryNotice(null);
    } else if (next === "basic") {
      void import("./floating-dock.js").catch(() => {});
      const url = new URL(location.href);
      url.searchParams.set("view", "basic");
      history.replaceState(null, "", url);
      setRecoveryNotice({
        type: "info",
        text:
          locale === "vi"
            ? "Đã chuyển sang chế độ Cơ bản (2D). Tiến trình học và bài đang làm được bảo lưu."
            : locale === "zh"
              ? "已切换至极简基础模式 (2D)。学习进度与草稿已完整保留。"
              : "Switched to Basic mode (2D). Learning progress and drafts are preserved.",
      });
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.presentationSwitching = "true";
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          delete document.documentElement.dataset.presentationSwitching;
        }),
      );
    }
    paintPresentationMode(next);
    setPresentationMode(next);
    rememberPresentationMode(userId, next);
    if (userId) {
      try {
        await savePreferences({ presentationMode: next });
      } catch (e) {
        if (account.current?.id === userId && preferenceSession.current === session) {
          paintPresentationMode(previous);
          setPresentationMode(previous);
          rememberPresentationMode(userId, previous);
          setError(e as Error);
        }
      }
    }
  }
  const localeTooltip =
    locale === "vi"
      ? `Ngôn ngữ giao diện: ${LANGUAGE_NAMES[locale] ?? locale}`
      : locale === "zh"
        ? `系统界面语言：${LANGUAGE_NAMES[locale] ?? locale}`
        : `Interface language: ${LANGUAGE_NAMES[locale] ?? locale}`;
  const learningLangTooltip =
    locale === "vi"
      ? `Ngôn ngữ đang học: ${LANGUAGE_NAMES[activeCourseLanguage] ?? activeCourseLanguage}`
      : locale === "zh"
        ? `正在学习的课程语言：${LANGUAGE_NAMES[activeCourseLanguage] ?? activeCourseLanguage}`
        : `Learning language: ${LANGUAGE_NAMES[activeCourseLanguage] ?? activeCourseLanguage}`;
  const sidebarCollapseLabel =
    locale === "vi"
      ? "Thu gọn thanh điều hướng"
      : locale === "zh"
        ? "收起导航栏"
        : "Collapse navigation sidebar";
  const sidebarExpandLabel =
    locale === "vi"
      ? "Mở rộng thanh điều hướng"
      : locale === "zh"
        ? "展开导航栏"
        : "Expand navigation sidebar";

  const localeSelectControl = (
    <select
      id="ui-locale-select"
      name="uiLocale"
      aria-label="Ngôn ngữ giao diện"
      title={localeTooltip}
      value={locale}
      disabled={pendingPreferences > 0}
      onChange={(e) => void changeLocale(e.target.value as Locale)}
    >
      <option value="vi">Tiếng Việt</option>
      <option value="en">English</option>
      <option value="zh">中文</option>
    </select>
  );

  const localePicker = (
    <label
      className="locale-picker picker-control icon-select-control"
      title={localeTooltip}
    >
      <span className="picker-label" aria-hidden="true">
        <CoreIcon name="globe" size={18} strokeWidth={2} className="picker-icon text-cyan" aria-hidden="true" />
      </span>
      {localeSelectControl}
    </label>
  );
  const guestContextUser = useMemo(() => createGuestContextUser(locale), [locale]);
  const isGuestShellActive =
    !user &&
    !LEGAL_PAGE_SET.has(page) &&
    page !== "login" &&
    page !== "signup" &&
    (guestMode || isGuestRouteAllowed(page));
  const appContextValue = useMemo<AppContextValue | null>(
    () =>
      user || isGuestShellActive
        ? {
            locale,
            t,
            user: user ?? guestContextUser,
            isGuest: !user,
            adminNetworkAllowed,
            updateUser: (next) => {
              if (account.current?.id === next.id) {
                account.current = next;
                setUser(next);
              }
            },
            go,
            refresh,
            revision,
            setExamMode,
            studyFocus,
            setStudyFocus,
            themeMode,
            changeTheme: stableChangeTheme,
            themePreset,
            changeThemePreset,
            presentationMode,
            changePresentationMode,
            preferencesBusy: pendingPreferences > 0,
            savePreferences: user ? savePreferences : undefined,
            activeCourseLanguage,
            setActiveCourseLanguage: switchActiveCourseLanguage,
            streakDays,
            onboardingMode,
            completedZeroStartLessons,
            beginnerDisclosureActive,
            changeOnboardingMode,
            setCompletedZeroStartLessons,
          }
        : null,
    [
      user,
      isGuestShellActive,
      guestContextUser,
      adminNetworkAllowed,
      locale,
      go,
      refresh,
      revision,
      themeMode,
      themePreset,
      studyFocus,
      presentationMode,
      pendingPreferences,
      activeCourseLanguage,
      streakDays,
      onboardingMode,
      completedZeroStartLessons,
      beginnerDisclosureActive,
    ],
  );
  useEffect(() => {
    if (booting) return;
    if (!user && !LEGAL_PAGE_SET.has(page) && !isGuestShellActive) {
      void import("./auth-core.css");
      void (presentationMode !== "cinematic" && presentationMode !== "basic"
        ? import("./auth-experience.css")
        : presentationMode === "cinematic"
          ? import("./auth-3d-cinematic.css")
          : import("./auth-2d-book.css"));
      return;
    }
    if (!user) {
      void ensureWorkspaceStyles();
      void ensureFullI18n().then((mod) => {
        if (mod) setFullI18nReady(true);
      });
      return;
    }
    void ensureWorkspaceStyles();
    void ensureFullI18n().then((mod) => {
      if (mod) setFullI18nReady(true);
    });
  }, [booting, user?.id, page, isGuestShellActive, presentationMode]);

  const handleSkipToMain = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      const main = document.getElementById("main-content");
      if (main) {
        main.focus({ preventScroll: false });
        main.scrollIntoView({ block: "start" });
      }
    },
    [],
  );
  const handleAuthenticatedUser = (u: User) => {
    account.current = u;
    try {
      sessionStorage.removeItem("polyglot.guest-exploring");
      sessionStorage.setItem("polyglot.auth.active", "1");
    } catch {}
    setGuestMode(false);
    setUser(u);
    if (u.role !== "learner") {
      void fetchSession()
        .then((probe) => {
          setAdminNetworkAllowed(probe.adminNetworkAllowed ?? true);
        })
        .catch(() => {});
    } else {
      setAdminNetworkAllowed(true);
    }
    setBootError("");
    setLocale(
      ["vi", "en", "zh"].includes(u.uiLocale) ? (u.uiLocale as Locale) : "en",
    );
    const target = postLoginRouteRef.current ?? "home";
    postLoginRouteRef.current = null;
    go(target);
  };
  const enterGuestMode = () => {
    try {
      sessionStorage.setItem("polyglot.guest-exploring", "1");
    } catch {}
    routeRef.current = GUEST_LANDING_ROUTE;
    if (typeof location !== "undefined") {
      location.hash = GUEST_LANDING_ROUTE;
    }
    setPath(GUEST_LANDING_ROUTE);
    setGuestMode(true);
  };
  const openAuthRoute = (mode: "login" | "signup") => {
    try {
      sessionStorage.removeItem("polyglot.guest-exploring");
    } catch {}
    setGuestMode(false);
    go(mode);
  };
  if (booting) {
    return (
      <Suspense fallback={null}>
        <BootLoadingOverlay
          variant="fullscreen"
          progress={appLoadState.progress || (isRepeatVisitFastPath() ? 65 : 20)}
          phase={appLoadState.phase}
          locale={locale}
          fastRepeat={isRepeatVisitFastPath()}
        />
      </Suspense>
    );
  }
  if (bootError && !user) {
    return (
      <div className="boot boot-error">
        <Alert>{bootError}</Alert>
        <button
          type="button"
          className="primary"
          onClick={() => setBootAttempt((n) => n + 1)}
        >
          {t("retry")}
        </button>
      </div>
    );
  }
  const isLegalPage = LEGAL_PAGE_SET.has(page);
  const isAuthPage = page === "login" || page === "signup";
  const showSpatialWorld =
    !isLegalPage &&
    !isAuthPage &&
    !isGuestShellActive &&
    presentationMode === "cinematic" &&
    Boolean(user) &&
    (page === "home" || page === "dashboard");
  const isCanonicalAuthView = !user && !isLegalPage && !isGuestShellActive && !showSpatialWorld;
  const workspaceSceneVariant =
    page === "courses" && routeId
      ? "course"
      : page === "courses"
        ? "catalog"
        : "home";
  const focusEarthCountry: EarthBeaconCountry =
    activeCourseLanguage === "zh" || activeCourseLanguage === "vi"
      ? activeCourseLanguage
      : "en";
  const effectiveAuthRegister =
    page === "signup" ? true : page === "login" ? false : authRegisterMode;
  const cinematicAuthMode = isCanonicalAuthView
    ? effectiveAuthRegister
      ? "signup"
      : "login"
    : "";
  const persistentEarthNode =
    presentationMode === "cinematic" && page !== "admin" ? (
      isCanonicalAuthView ? (
        <CinematicScene
          key="persistent-cinematic-earth"
          variant="auth"
          interactive
          hidden={isLegalPage}
          focusCountry={focusEarthCountry}
          authMode={cinematicAuthMode}
          authInputFocused={authInputFocused}
          controllerRef={earthControllerRef}
        />
      ) : (
        <CinematicScene
          key="persistent-cinematic-earth"
          variant={showSpatialWorld ? "spatial-home" : workspaceSceneVariant}
          interactive={showSpatialWorld || (!examMode && !studyFocus)}
          staticMode={!showSpatialWorld && (examMode || studyFocus)}
          hidden={isLegalPage}
          focusCountry={focusEarthCountry}
          authMode=""
          authInputFocused={false}
          controllerRef={earthControllerRef}
          onBeaconHover={showSpatialWorld ? setHoveredBeacon : undefined}
        />
      )
    ) : null;
  const finalizeClientSessionPurge = (activeUserId: string) => {
    if (account.current?.id !== activeUserId) return false;
    window.dispatchEvent(new Event("polyglot.account-leaving"));
    try {
      clearApiReadCache();
      const encoded = encodeURIComponent(activeUserId);
      removeStorageKeysByPrefix(localStorage, `polyglot.exam-observation.${encoded}.`);
      removeStorageKeysByPrefix(localStorage, `polyglot.exam-review.${encoded}:`);
      discardAccountVaultNotes(localStorage, activeUserId);
      purgeClientPrivacyStorage(activeUserId);
      sessionStorage.removeItem("polyglot.last_placement_grade");
      sessionStorage.removeItem(`polyglot.last_placement_grade:${activeUserId}`);
    } catch {}
    account.current = null;
    setAuthRegisterMode(false);
    try {
      sessionStorage.removeItem("polyglot.auth.active");
    } catch {}
    setUser(null);
    return true;
  };
  const handleLogout = () => {
    if (!user) return;
    const activeUserId = user.id;
    void api("/auth/logout", "POST", {})
      .then(() => {
        if (!finalizeClientSessionPurge(activeUserId)) return;
        go("home");
      })
      .catch((e) => setError(e));
  };
  const handleAccountDeleted = () => {
    if (!user) return;
    const activeUserId = user.id;
    if (!finalizeClientSessionPurge(activeUserId)) return;
    const deletedStatus =
      locale === "vi"
        ? "Tài khoản và dữ liệu cá nhân của bạn đã được xóa vĩnh viễn."
        : locale === "zh"
          ? "您的账户及个人数据已永久删除。"
          : "Your account and personal data have been permanently deleted.";
    setRecoveryNotice({ type: "info", text: deletedStatus });
    go("login");
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("polyglot:toast", {
          detail: { message: deletedStatus, tone: "success" },
        }),
      );
    }, 60);
  };
  if (!user && isLegalPage) {
    return (
      <>
        {persistentEarthNode}
        <AppContext.Provider value={appContextValue}>
          <AppErrorBoundary locale={locale} resetKey={page} label={`legal:${page}`}>
            <main id="main-content" tabIndex={-1}>
              <Suspense fallback={<AppLoader variant="route" label={t("loading")} />}>
                <LegalPages page={page as LegalPageId} locale={locale} />
              </Suspense>
            </main>
          </AppErrorBoundary>
        </AppContext.Provider>
      </>
    );
  }
  if (showSpatialWorld) {
    return (
      <>
        {persistentEarthNode}
        <AppContext.Provider value={appContextValue}>
          <AppErrorBoundary locale={locale} label="spatial-world">
            <SpatialWorld
              locale={locale}
              changeLocale={changeLocale}
              themeMode={themeMode}
              changeTheme={stableChangeTheme}
              presentationMode={presentationMode}
              changePresentationMode={changePresentationMode}
              pendingPreferences={pendingPreferences}
              streakDays={streakDays}
              user={user ?? undefined}
              onNavigate={user ? go : undefined}
              onLogout={user ? handleLogout : undefined}
              onOpenAuth={() => openAuthRoute("login")}
              onUser={handleAuthenticatedUser}
              earthControllerRef={earthControllerRef}
              hoveredBeacon={hoveredBeacon}
            />
            {!user && (
              <Suspense fallback={null}>
                <StudyAssistant
                  scope={null}
                  explanation={locale}
                  locale={locale}
                  publicMode
                  onEnsureStyles={() => void import("./learning-tools.css")}
                />
              </Suspense>
            )}
            <ToastViewport locale={locale} eager />
            <CookieConsentBanner
              locale={locale}
              onNavigateLegal={() => go("cookies")}
              onChange={() => setCookieAcknowledged(true)}
            />
          </AppErrorBoundary>
        </AppContext.Provider>
      </>
    );
  }
  if (!user && !isGuestShellActive) {
    const bookFormSide = effectiveAuthRegister ? "left" : "right";
    return (
      <>
        {persistentEarthNode}
        <div className="auth-layout" data-auth-mode={presentationMode}>
        {presentationMode !== "cinematic" && !isMobileViewport && (
          <Suspense fallback={null}>
            <HangingBookLamp
              themeMode={themeMode}
              locale={locale}
              onToggleTheme={stableChangeTheme}
            />
          </Suspense>
        )}
        <a
          href="#main-content"
          className="visually-hidden skip-link"
          onClick={handleSkipToMain}
        >
          {locale === "vi" ? "Bỏ qua đến nội dung chính" : locale === "zh" ? "跳至主要内容" : "Skip to main content"}
        </a>
        <div className="auth-panel-controls header-controls">
          {localePicker}
          {presentationMode === "cinematic" ? (
            <div className="theme-picker-cord-wrap">
              <AuthThemeToggle
                locale={locale}
                mode={themeMode}
                onChange={stableChangeTheme}
                disabled={pendingPreferences > 0}
              />
              <Suspense fallback={null}>
                <LightPullCord
                  locale={locale}
                  themeMode={themeMode}
                  onChangeTheme={stableChangeTheme}
                  disabled={pendingPreferences > 0}
                />
              </Suspense>
            </div>
          ) : (
            <AuthThemeToggle
              locale={locale}
              mode={themeMode}
              onChange={stableChangeTheme}
              disabled={pendingPreferences > 0}
            />
          )}
          <PresentationPicker
            locale={locale}
            mode={presentationMode}
            onChange={changePresentationMode}
            disabled={pendingPreferences > 0}
            iconOnly
          />
        </div>
        {recoveryNotice && recoveryNotice.type === "warning" && (
          <div
            className="presentation-recovery-notice notice-warning auth-floating-notice"
            role="status"
          >
            <span className="notice-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
              <CoreIcon name="warning" tone="rose" size={16} />
            </span>
            <span className="notice-text">{recoveryNotice.text}</span>
            <button
              type="button"
              className="notice-dismiss-btn"
              aria-label={locale === "vi" ? "Đóng" : locale === "zh" ? "关闭" : "Dismiss"}
              onClick={() => setRecoveryNotice(null)}
            >
              <CoreIcon name="close" size={15} />
            </button>
          </div>
        )}
        <div
          className="auth-book-spread"
          data-auth-spread={presentationMode}
          data-book-form-side={bookFormSide}
        >
          {presentationMode !== "cinematic" && !isMobileViewport && (
            <Suspense
              fallback={
                <div className="auth-story" data-showcase-mode="basic">
                  <div className="auth-story-editorial" data-spread-folio={effectiveAuthRegister ? "notes" : "contents"}>
                    <div className="auth-bookplate-main">
                      <a className="wordmark" href="#login">
                        polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
                      </a>
                      <h1>{t("welcome")}</h1>
                      <p className="auth-bookplate-subtitle">{t("intro")}</p>
                    </div>
                  </div>
                </div>
              }
            >
              <AuthShowcase
                locale={locale}
                presentationMode={presentationMode}
                isRegister={effectiveAuthRegister}
                onTryGuest={enterGuestMode}
                showGlassChip={false}
              />
            </Suspense>
          )}
          <main id="main-content" tabIndex={-1} className="auth-panel">
            <div className="auth-cinematic-brand">
              <a className="wordmark" href="#login">
                polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
              </a>
              {presentationMode === "cinematic" ? (
                <h1 className="auth-cinematic-tagline">{t("welcome")}</h1>
              ) : (
                <p className="auth-cinematic-tagline">{t("welcome")}</p>
              )}
            </div>
            <NetworkStatusBanner
              locale={locale}
              reconnecting={networkStatus.reconnecting}
              maintenance={networkStatus.maintenance}
            />
            {presentationMode === "cinematic" ? (
              <Suspense fallback={null}>
                <AuthCinematicForm
                  locale={locale}
                  initialRegister={page === "signup" ? true : page === "login" ? false : undefined}
                  onTryGuest={enterGuestMode}
                  onInputFocusChange={setAuthInputFocused}
                  onModeChange={(isReg) => {
                    setAuthRegisterMode(isReg);
                    if (isAuthPage) go(isReg ? "signup" : "login");
                  }}
                  onUser={(u) => {
                    setAuthInputFocused(false);
                    setAuthRegisterMode(false);
                    handleAuthenticatedUser(u);
                  }}
                />
              </Suspense>
            ) : isMobileViewport && mobileAuthTarget === null && !isAuthPage ? (
              <>
                <div
                  className="auth-form auth-card-liquid auth-mobile-book-shell"
                  data-auth-presentation="basic"
                  data-mobile-book-open="false"
                  onPointerEnter={() => void import("./auth-form.js")}
                  onPointerDown={() => void import("./auth-form.js")}
                >
                  <div
                    className="auth-mobile-hardcover"
                    data-testid="auth-mobile-hardcover"
                    role="button"
                    tabIndex={0}
                    aria-label={t("mobileOpenNotebook")}
                    onClick={() => setMobileAuthTarget("login")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setMobileAuthTarget("login");
                      }
                    }}
                  >
                    <div className="auth-mobile-cover-spine" aria-hidden="true" />
                    <div className="auth-mobile-cover-edges" aria-hidden="true" />
                    <div className="auth-mobile-cover-face">
                      <div
                        className="auth-mobile-cover-wordmark"
                        data-testid="auth-mobile-cover-wordmark"
                      >
                        polyglot<span className="auth-mobile-cover-dot">.</span>
                      </div>
                    </div>
                  </div>
                  <nav
                    className="auth-mobile-ribbons"
                    data-testid="auth-mobile-ribbons"
                    aria-label={t("mobileRibbonsNavLabel")}
                  >
                    <button
                      type="button"
                      className="auth-mobile-ribbon is-login is-lower is-inviting"
                      data-testid="auth-mobile-ribbon-login"
                      aria-label={t("mobileRibbonLogin")}
                      title={t("mobileRibbonLogin")}
                      onClick={() => setMobileAuthTarget("login")}
                    >
                      <span className="auth-mobile-ribbon-sheen" aria-hidden="true" />
                      <CoreIcon name="sign-in" size={15} className="auth-mobile-ribbon-icon" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="auth-mobile-ribbon is-signup"
                      data-testid="auth-mobile-ribbon-signup"
                      aria-label={t("mobileRibbonSignup")}
                      title={t("mobileRibbonSignup")}
                      onClick={() => setMobileAuthTarget("signup")}
                    >
                      <span className="auth-mobile-ribbon-sheen" aria-hidden="true" />
                      <CoreIcon name="user" size={15} className="auth-mobile-ribbon-icon" aria-hidden="true" />
                    </button>
                  </nav>
                </div>
                <div
                  className="auth-mobile-cover-guest-wrap"
                  data-testid="auth-mobile-cover-guest-wrap"
                >
                  <button
                    type="button"
                    className="auth-mobile-guest-link is-cover-margin"
                    data-testid="auth-mobile-guest-link"
                    onClick={enterGuestMode}
                  >
                    <span>
                      {locale === "vi"
                        ? "Trải nghiệm không cần đăng nhập"
                        : locale === "zh"
                          ? "免登录立即体验"
                          : "Explore without signing in"}
                    </span>
                    <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </>
            ) : (
              <Suspense
                fallback={
                  <div
                    className="auth-form auth-card-liquid auth-mobile-book-shell"
                    data-auth-presentation="basic"
                    data-mobile-book-open="false"
                  >
                    <div className="auth-mobile-hardcover" aria-hidden="true">
                      <div className="auth-mobile-cover-face">
                        <div className="auth-mobile-cover-wordmark">
                          polyglot<span className="auth-mobile-cover-dot">.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                }
              >
                <BasicAuth
                  locale={locale}
                  initialRegister={
                    page === "signup" || mobileAuthTarget === "signup"
                      ? true
                      : page === "login" || mobileAuthTarget === "login"
                        ? false
                        : undefined
                  }
                  presentationMode={presentationMode}
                  onTryGuest={enterGuestMode}
                  onInputFocusChange={setAuthInputFocused}
                  onModeChange={(isReg) => {
                    setAuthRegisterMode(isReg);
                    if (isAuthPage) go(isReg ? "signup" : "login");
                  }}
                  onUser={(u) => {
                    setAuthInputFocused(false);
                    setAuthRegisterMode(false);
                    handleAuthenticatedUser(u);
                  }}
                />
              </Suspense>
            )}
          </main>
        </div>
        <DeferredPublicAssistant locale={locale} />
        <ToastViewport locale={locale} />
        <CookieConsentBanner
          locale={locale}
          onNavigateLegal={() => go("cookies")}
          onChange={() => setCookieAcknowledged(true)}
        />
      </div>
      </>
    );
  }
  const isGuest = !user;
  const shellUser = user ?? guestContextUser;
  const notFound = (
    <section className="not-found-stage" data-testid="route-not-found-stage">
      <div className="card not-found-card" data-testid="route-not-found-card" role="status">
        <div className="not-found-badge" aria-hidden="true">
          <ShellIcon name="compass" size={18} strokeWidth={2} />
          <span>404</span>
        </div>
        <h1>
          {locale === "vi"
            ? "Không tìm thấy trang"
            : locale === "zh"
              ? "未找到页面"
              : "Page not found"}
        </h1>
        <p className="not-found-desc">
          {locale === "vi"
            ? "Liên kết này không tồn tại hoặc đã được thay đổi. Bạn có thể quay về trang chính hoặc khám phá danh sách khóa học."
            : locale === "zh"
              ? "该页面链接不存在或已变更。您可以返回首页或继续浏览全部课程。"
              : "This page does not exist or may have moved. Head back home or explore available courses."}
        </p>
        <div className="not-found-actions">
          <button
            type="button"
            className="primary"
            data-testid="not-found-home-btn"
            onClick={() => go("home")}
          >
            <ShellIcon name="home" size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t("home")}</span>
          </button>
          <button
            type="button"
            className="secondary"
            data-testid="not-found-courses-btn"
            onClick={() => go("courses")}
          >
            <ShellIcon name="graduation-cap" size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t("courses")}</span>
          </button>
        </div>
      </div>
    </section>
  );
  let content: React.ReactNode;
  if (!user && page === "grammar") {
    content = <GrammarHub key={`guest:${routeId ?? "index"}`} id={routeId} />;
  } else if (user) {
    switch (page) {
      case "grammar":
        content = <GrammarHub key={`${user.id}:${routeId ?? "index"}`} id={routeId} />;
        break;
      case "pet":
        content = <PetCompanionPage key={user.id} />;
        break;
      case "library":
        content = <Library initialTab={routeId === "my-docs" ? "my-docs" : "vault"} />;
        break;
      default:
        content = (
          <WorkspaceRouteContent
            user={user}
            page={page}
            routeId={routeId}
            path={path}
            locale={locale}
            isGuestAllowed={isGuestRouteAllowed(page)}
            notFound={notFound}
            go={go}
            openAuthRoute={openAuthRoute}
            handleLogout={handleLogout}
            onAccountDeleted={handleAccountDeleted}
          />
        );
    }
  } else {
    content = (
      <WorkspaceRouteContent
        user={null}
        page={page}
        routeId={routeId}
        path={path}
        locale={locale}
        isGuestAllowed={isGuestRouteAllowed(page)}
        notFound={notFound}
        go={go}
        openAuthRoute={openAuthRoute}
        handleLogout={handleLogout}
        onAccountDeleted={handleAccountDeleted}
      />
    );
  }

  const isStudySurface =
    page === "lesson" ||
    page === "placement" ||
    page === "checkpoint" ||
    page === "srs" ||
    page === "mock-attempt";

  return (
    <>
      {persistentEarthNode}
      <AppContext.Provider value={appContextValue}>
        <div
          className={["app-shell", examMode ? "exam-focus" : "", studyFocus && !examMode ? "study-focus" : ""].filter(Boolean).join(" ")}
          data-sidebar={isSidebarOpen ? "open" : "closed"}
          data-study-surface={isStudySurface ? "active" : undefined}
        >
          <a
            href="#main-content"
            className="visually-hidden skip-link"
            onClick={handleSkipToMain}
          >
            {locale === "vi" ? "Bỏ qua đến nội dung chính" : locale === "zh" ? "跳至主要内容" : "Skip to main content"}
          </a>
        {isSidebarOpen && presentationMode !== "cinematic" && (
          <div
            className="sidebar-backdrop"
            aria-hidden="true"
            onClick={toggleSidebar}
          />
        )}
        <aside
          className={`sidebar ${isSidebarOpen ? "is-open" : "is-closed"}`}
          data-sidebar={isSidebarOpen ? "open" : "closed"}
          inert={isMobileViewport && !isSidebarOpen ? true : undefined}
        >
          <div className="sidebar-header-row">
            <a className="wordmark" href="#home">
              polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="sidebar-close-btn icon-circle-button"
              aria-label={sidebarCollapseLabel}
              title={sidebarCollapseLabel}
              onClick={toggleSidebar}
            >
              <ShellIcon name="panel-left-close" size={18} />
            </button>
          </div>
          <nav aria-label={locale === "vi" ? "Điều hướng chính" : locale === "zh" ? "主导航" : "Primary navigation"}>
            {navigation
              .filter(([route]) => shouldShowNavRoute(route, navDisclosure))
              .map(([route, label, iconName]) => (
              <button
                type="button"
                key={route}
                className={page === route ? "nav-item selected" : "nav-item"}
                aria-current={page === route ? "page" : undefined}
                onClick={() => go(route)}
              >
                <ShellIcon name={iconName} size={20} strokeWidth={2} aria-hidden="true" />
                {route === "grammar"
                  ? locale === "vi"
                    ? "Ngữ pháp"
                    : locale === "zh"
                      ? "语法"
                      : "Grammar"
                  : route === "srs"
                    ? locale === "vi"
                      ? "Ôn tập"
                      : locale === "zh"
                        ? "复习"
                        : "Review"
                    : t(label)}
              </button>
            ))}
            {!isGuest && shellUser.role !== "learner" && adminNetworkAllowed && (
              <button
                type="button"
                className={page === "admin" ? "nav-item selected" : "nav-item"}
                aria-current={page === "admin" ? "page" : undefined}
                onClick={() => go("admin")}
              >
                <ShellIcon name="squares-four" size={20} strokeWidth={2} aria-hidden="true" />
                {t("admin")}
              </button>
            )}
          </nav>
          <div className="sidebar-footer">
            <div className="avatar">{shellUser.name.slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{shellUser.name}</strong>
              <small>
                {isGuest
                  ? locale === "vi"
                    ? "Chế độ khách"
                    : locale === "zh"
                      ? "访客模式"
                      : "Guest mode"
                  : shellUser.role === "learner"
                    ? locale === "vi"
                      ? "Học viên"
                      : locale === "zh"
                        ? "学习者"
                        : "Learner"
                    : shellUser.role}
              </small>
            </div>
            <button
              className="icon-button"
              aria-label={isGuest ? t("login") : t("logout")}
              onClick={isGuest ? () => openAuthRoute("login") : handleLogout}
            >
              <ShellIcon name="sign-out" size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </aside>
        <div className="workspace" data-sidebar={isSidebarOpen ? "open" : "closed"}>
          <Suspense fallback={null}>
          <UnifiedTopbar
            className="topbar dynamic-glass-bar"
            locale={locale}
            activeCourseLanguage={activeCourseLanguage}
            streakDays={isGuest ? 0 : streakDays}
            themeMode={themeMode}
            onChangeTheme={stableChangeTheme}
            presentationMode={presentationMode}
            onChangePresentationMode={changePresentationMode}
            preferencesBusy={pendingPreferences > 0}
            user={user}
            onNavigateHome={isGuest ? () => go("courses") : navigateHome}
            onOpenAuth={isGuest ? () => openAuthRoute("login") : undefined}
            onOpenProfile={isGuest ? undefined : navigateSettings}
            leadingSlot={
              <button
                type="button"
                className="sidebar-toggle-btn icon-circle-button header-icon-btn"
                data-testid="sidebar-toggle-btn"
                onClick={toggleSidebar}
                aria-label={isSidebarOpen ? sidebarCollapseLabel : sidebarExpandLabel}
                title={isSidebarOpen ? sidebarCollapseLabel : sidebarExpandLabel}
                aria-expanded={isSidebarOpen}
              >
                <ShellIcon name={isSidebarOpen ? "panel-left-close" : "panel-left-open"} size={18} />
              </button>
            }
            learningSelectSlot={
              <select
                id="learning-language-select"
                name="learningLanguage"
                data-testid="learning-language-select"
                aria-label={
                  locale === "vi"
                    ? "Ngôn ngữ học"
                    : locale === "zh"
                      ? "学习语言"
                      : "Learning language"
                }
                title={learningLangTooltip}
                value={activeCourseLanguage}
                onChange={(e) => switchActiveCourseLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="zh">中文</option>
              </select>
            }
            localeSelectSlot={localeSelectControl}
          />
          </Suspense>
          <NetworkStatusBanner
            locale={locale}
            reconnecting={networkStatus.reconnecting}
            maintenance={networkStatus.maintenance}
          />
          {recoveryNotice && (
            <div
              className={`presentation-recovery-notice ${recoveryNotice.type === "warning" ? "notice-warning" : "notice-info"}`}
              role="status"
            >
              <span className="notice-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                {recoveryNotice.type === "warning" ? <CoreIcon name="warning" tone="rose" size={16} /> : <CoreIcon name="info" tone="cyan" size={16} />}
              </span>
              <span className="notice-text">{recoveryNotice.text}</span>
              <button
                type="button"
                className="notice-dismiss-btn"
                aria-label={locale === "vi" ? "Đóng" : locale === "zh" ? "关闭" : "Dismiss"}
                onClick={() => setRecoveryNotice(null)}
              >
                <CoreIcon name="close" size={15} />
              </button>
            </div>
          )}
          {!examMode && (
            <CookieConsentBanner
              locale={locale}
              onNavigateLegal={() => go("cookies")}
              onChange={() => setCookieAcknowledged(true)}
            />
          )}
          <main id="main-content" tabIndex={-1}>
            {isGuest && (
              <Suspense fallback={null}>
                <WorkspaceGuestBanner
                  locale={locale}
                  onSignIn={() => openAuthRoute("login")}
                  onSignUp={() => openAuthRoute("signup")}
                />
              </Suspense>
            )}
            <Alert onDismiss={() => setError("")}>{error}</Alert>
            <div className="route-stage-view" key={page}>
              <AppErrorBoundary locale={locale} resetKey={path} label={`route:${page || "home"}`}>
                <Suspense fallback={<AppLoader variant="route" label={t("loading")} />}>
                  {content}
                </Suspense>
              </AppErrorBoundary>
            </div>
          </main>
          {page !== "admin" && (
            <footer className="app-footer">
              <span>polyglot</span>
              <nav
                className="app-footer-links"
                aria-label={locale === "vi" ? "Pháp lý và ghi công" : locale === "zh" ? "法律与致谢" : "Legal and attributions"}
              >
                <a href="/about">{locale === "vi" ? "Giới thiệu" : locale === "zh" ? "关于" : "About"}</a>
                <a href="/contact">{locale === "vi" ? "Liên hệ" : locale === "zh" ? "联系" : "Contact"}</a>
                <a href="#privacy">{locale === "vi" ? "Quyền riêng tư" : locale === "zh" ? "隐私" : "Privacy"}</a>
                <a href="#terms">{locale === "vi" ? "Điều khoản" : locale === "zh" ? "条款" : "Terms"}</a>
                <a href="#cookies">Cookie</a>
                <a href="#credits">{locale === "vi" ? "Ghi công" : locale === "zh" ? "致谢" : "Credits"}</a>
              </nav>
            </footer>
          )}
          {!examMode && !studyFocus && (
            <div className="global-assistant-dock">
              {presentationMode === "cinematic" && page === "spatial-phonetics" && (
                <Suspense fallback={null}>
                  <SpatialPortalButton className="spatial-portal-floating" />
                </Suspense>
              )}
              <Suspense fallback={null}>
                <WorkspaceAssistantDock
                  path={path}
                  isGuest={isGuest}
                  locale={locale}
                  shellUserId={shellUser.id}
                  guestAssistant={
                    <Suspense fallback={null}>
                      <StudyAssistant scope={null} explanation={locale} locale={locale} publicMode />
                    </Suspense>
                  }
                />
              </Suspense>
            </div>
          )}
          <AppErrorBoundary locale={locale} resetKey={shellUser.id} inline label="lookup-palette">
            <Suspense fallback={null}>
              {lookupActivated && (
                <GlobalLookupPalette
                  locale={locale}
                  examMode={examMode}
                  userId={shellUser.id}
                  onNavigate={go}
                />
              )}
              {shortcutsActivated && (
                <KeyboardShortcutsModal locale={locale} examMode={examMode} />
              )}
            </Suspense>
          </AppErrorBoundary>
          {!isGuest && !examMode && !studyFocus && page !== "admin" && cookieAcknowledged && readTourState(shellUser.id)?.dismissed !== true && (
            <AppErrorBoundary locale={locale} resetKey={shellUser.id} inline label="guided-tour">
              <Suspense fallback={null}>
                <GuidedTour
                  userId={shellUser.id}
                  page={page || "home"}
                  locale={locale}
                  examMode={examMode}
                  studyFocus={studyFocus}
                />
              </Suspense>
            </AppErrorBoundary>
          )}
        </div>
        {!examMode && !studyFocus && presentationMode === "basic" && page !== "admin" && (
          <Suspense fallback={null}>
            <FloatingGlassDock
              page={page || "home"}
              go={go}
              user={shellUser}
              isGuest={isGuest}
              onLogout={handleLogout}
              onOpenAuth={() => openAuthRoute("login")}
              locale={locale}
              onOpenLookup={() =>
                window.dispatchEvent(new CustomEvent("polyglot:open-lookup-palette"))
              }
            />
          </Suspense>
        )}
        <Suspense fallback={null}>
          <WorkspaceOverlays
            locale={locale}
            examMode={examMode}
            studyFocus={studyFocus}
            isGuest={isGuest}
            page={page}
            user={user}
            presentationMode={presentationMode}
            go={go}
            handleLogout={handleLogout}
            openAuthRoute={openAuthRoute}
          />
        </Suspense>
        <ToastViewport locale={locale} eager />
      </div>
      </AppContext.Provider>
    </>
  );
}
const rootElement = typeof document !== "undefined" ? document.getElementById("root") : null;
if (rootElement) {
  window.addEventListener("vite:preloadError", (event) => {
    try {
      const key = "polyglot:chunk-reload-ts";
      const last = Number(sessionStorage.getItem(key) || "0");
      const now = Date.now();
      if (!last || now - last > 15_000) {
        sessionStorage.setItem(key, String(now));
        event.preventDefault();
        window.location.reload();
      }
    } catch {}
  });
  const initialHash = typeof location !== "undefined" ? location.hash.slice(1).toLowerCase() : "";
  if (initialHash.startsWith("lesson/") || initialHash === "library" || initialHash.startsWith("library/")) {
    void import("./workspace-routes.js");
  }
  if (typeof navigator !== "undefined" && "modelContext" in navigator) {
    void import("./webmcp.js")
      .then((mod) => mod.registerPolyglotWebMcp())
      .catch(() => {});
  }
  createRoot(rootElement).render(
    <AppErrorBoundary label="root">
      <App />
      <DeferredEffects />
    </AppErrorBoundary>,
  );
}
