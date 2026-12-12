import { startExamDevToolsGuard } from "./exam-devtools-guard.js";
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
import { discardAccountObservations } from "./exam-outbox.js";
import { discardAccountReviewRequests } from "./exam-review-pending.js";

const GlobalAssistant = lazy(() =>
  import("./global-assistant.js").then((m) => ({ default: m.GlobalAssistant })),
);
const FloatingGlassDock = lazy(() =>
  import("./floating-dock.js").then((m) => ({ default: m.FloatingGlassDock })),
);
const GlobalLookupPalette = lazy(() =>
  import("./global-lookup-palette.js").then((m) => ({
    default: m.GlobalLookupPalette,
  })),
);
const StudyAssistant = lazy(() =>
  import("./lesson-assistant.js").then((m) => ({ default: m.StudyAssistant })),
);
const GuidedTour = lazy(() =>
  import("./guided-tour.js").then((m) => ({ default: m.GuidedTour })),
);
import {
  disclosureVisibility,
  readOnboardingMode,
  shouldShowNavRoute,
  unlockAllFeaturesLabel,
  writeOnboardingMode,
  type OnboardingMode,
} from "./onboarding-state.js";
import {
  BookOpen,
  House,
  PawPrint,
  UsersThree,
  PencilLine,
  FolderOpen,
  ClockCounterClockwise,
  Trophy,
  Gear,
  SquaresFour,
  SignOut,
} from "@phosphor-icons/react";
import type {
  Locale,
  User,
  ThemeMode,
  PresentationMode,
  UserPreferences,
} from "../../../packages/contracts/index.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { translator, type CopyKey } from "./i18n.js";
import { AppContext, type AppContextValue } from "./context.js";
import { AppErrorBoundary } from "./error-boundary.js";
import { Alert, AppLoader } from "./ui.js";
const Dashboard = lazy(() =>
  import("./study.js").then((m) => ({ default: m.Dashboard })),
);
const Catalog = lazy(() =>
  import("./study.js").then((m) => ({ default: m.Catalog })),
);
const CoursePage = lazy(() =>
  import("./study.js").then((m) => ({ default: m.CoursePage })),
);
const History = lazy(() =>
  import("./study.js").then((m) => ({ default: m.History })),
);
const Settings = lazy(() =>
  import("./study.js").then((m) => ({ default: m.Settings })),
);
const DailyStudyPlan = lazy(() =>
  import("./daily-study-plan.js").then((m) => ({ default: m.DailyStudyPlan })),
);
import { ThemePicker } from "./theme-picker.js";
import { PresentationPicker } from "./presentation-picker.js";
import {
  isThemeMode,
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
} from "./presentation.js";
import { CinematicScene, SpatialWorld } from "./deferred-scenes.js";
import { Auth } from "./auth-form.js";
import { leaveActiveExam } from "./exam-session.js";
import { applyRouteSeo } from "./seo.js";
import { registerPolyglotServiceWorker } from "./pwa-register.js";
import "./style.css";
import "./exam-focus.css";
import "./media-controls.css";
import "./layout-repairs.css";
import "./physics-320px-hardening.css";
import "./specificity-theme-repair.css";
import "./impeccable-polish.css";

const MistakeClinicPage = lazy(() =>
  import("./mistake-clinic.js").then((m) => ({ default: m.MistakeClinicPage })),
);
const MockExamCatalog = lazy(() =>
  import("./mock-exams.js").then((m) => ({ default: m.MockExamCatalog })),
);
const MockExamWorkspace = lazy(() =>
  import("./mock-exams.js").then((m) => ({ default: m.MockExamWorkspace })),
);
const LessonPage = lazy(() =>
  import("./lesson.js").then((m) => ({ default: m.LessonPage })),
);
const CourseCheckpointPage = lazy(() =>
  import("./course-checkpoint.js").then((m) => ({
    default: m.CourseCheckpointPage,
  })),
);
const Practice = lazy(() =>
  import("./community.js").then((m) => ({ default: m.Practice })),
);
const Rankings = lazy(() =>
  import("./community.js").then((m) => ({ default: m.Rankings })),
);
const Library = lazy(() =>
  import("./library.js").then((m) => ({ default: m.Library })),
);
const Workshop = lazy(() =>
  import("./workshop.js").then((m) => ({ default: m.Workshop })),
);
const Admin = lazy(() =>
  import("./admin.js").then((m) => ({ default: m.Admin })),
);
const SpatialPortalButton = lazy(() =>
  import("./spatial-portal.js").then((m) => ({
    default: m.SpatialPortalButton,
  })),
);
const SpatialAudioToggle = lazy(() =>
  import("./spatial-audio-toggle.js").then((m) => ({
    default: m.SpatialAudioToggle,
  })),
);
const SpatialDock = lazy(() =>
  import("./spatial-dock.js").then((m) => ({ default: m.SpatialDock })),
);
const PetCompanionPage = lazy(() =>
  import("./pet.js").then((m) => ({ default: m.PetCompanionPage })),
);

let loadedCinematicRuntime: typeof import("./cinematic-runtime.js") | null = null;
function scrollPageToTop() {
  scrollToTopImmediate();
}
import { AppIcon } from "./app-icons.js";
import { LivingFlameEffect } from "./living-flame-effect.js";

const CINEMATIC_TOPBAR_ROUTES = new Set([
  "home",
  "courses",
  "pet",
  "library",
  "rankings",
]);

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
        main.focus({ preventScroll: true });
      }
    });
  };
  if (
    typeof doc.startViewTransition === "function" &&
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
      // Fall back directly when document is hidden or mid-transition
    }
  }
  applyUpdate();
  focusTarget();
}

const navigation: [string, CopyKey, typeof House][] = [
  ["home", "home", House],
  ["courses", "courses", BookOpen],
  ["pet", "pet", PawPrint],
  ["practice", "practice", UsersThree],
  ["workshop", "games", PencilLine],
  ["library", "library", FolderOpen],
  ["history", "history", ClockCounterClockwise],
  ["rankings", "ranking", Trophy],
  ["settings", "settings", Gear],
];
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
  const cinematicRequested = viewParam === "cinematic" && detectWebGLSupport();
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
  const t = translator(locale);
  const [user, setUser] = useState<User | null>(null),
    [booting, setBooting] = useState(true),
    [bootError, setBootError] = useState<DisplayError>(""),
    [bootAttempt, setBootAttempt] = useState(0),
    [path, setPath] = useState(location.hash.slice(1) || "home"),
    [revision, setRevision] = useState(0),
    [error, setError] = useState<DisplayError>(""),
    [streakDays, setStreakDays] = useState(0);
  const routeSegments = path.split("/").filter(Boolean);
  const page = routeSegments[0] || "home";
  const routeId = routeSegments[1];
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
      if (mq.matches) setIsSidebarOpen(false);
    };
    syncDrawer();
    mq.addEventListener("change", syncDrawer);
    return () => mq.removeEventListener("change", syncDrawer);
  }, []);

  const switchActiveCourseLanguage = useCallback((lang: string) => {
    setActiveCourseLanguageState(lang);
    try {
      localStorage.setItem("polyglot.activeLanguage", lang);
      if (user?.id) localStorage.setItem(`polyglot.catalog.${user.id}`, lang);
    } catch {}
    window.dispatchEvent(
      new CustomEvent("polyglot.course-language-changed", {
        detail: { language: lang },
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

    const nextPresentation = basicRecovery
      ? "basic"
      : cinematicRequested
        ? "cinematic"
        : user && isPresentationMode(user.presentationMode)
          ? user.presentationMode
          : readPresentationMode(user?.id ?? null);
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
    return startExamDevToolsGuard({
      attemptId,
      attemptKind,
      presentationMode,
      report: async (payload) => {
        await api(endpoint, "POST", payload);
      },
    });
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
    if (booting) return;
    paintPresentationMode(presentationMode);
    if (presentationMode === "cinematic") {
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
    if (typeof window !== "undefined" && window.innerWidth < 820) {
      setIsSidebarOpen(false);
    }
    if (next === routeRef.current) return;
    void leaveActiveExam()
      .then((allowed) => {
        if (!allowed) return;
        const applyNav = () => {
          routeRef.current = next;
          location.hash = next;
          setPath(next);
          scrollPageToTop();
        };
        transitionRoute(applyNav, true);
      })
      .catch(setError);
  }, []);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (!user?.id) {
      setStreakDays(0);
      return;
    }
    const controller = new AbortController();
    api<{ streak?: number }>("/dashboard", "GET", undefined, controller.signal)
      .then((d) => {
        if (typeof d?.streak === "number" && Number.isFinite(d.streak)) {
          setStreakDays(d.streak);
        }
      })
      .catch(() => {});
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
  }, [user?.id, revision]);
  useEffect(() => {
    const controller = new AbortController();
    setBooting(true);
    setBootError("");
    api<User>("/me", "GET", undefined, controller.signal)
      .then((u) => {
        if (controller.signal.aborted) return;
        account.current = u;
        setUser(u);
        setLocale(
          ["vi", "en", "zh"].includes(u.uiLocale)
            ? (u.uiLocale as Locale)
            : "en",
        );
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          account.current = null;
          setUser(null);
          return;
        }
        setBootError(err instanceof Error ? err : new Error("Connection failed"));
      })
      .finally(() => {
        if (!controller.signal.aborted) setBooting(false);
      });
    return () => controller.abort();
  }, [bootAttempt]);
  useEffect(() => {
    const change = () => {
      const next = location.hash.slice(1) || "home";
      if (next === routeRef.current) return;
      if (examModeRef.current) {
        history.replaceState(null, "", `${location.pathname}${location.search}#${routeRef.current}`);
        go(next);
        return;
      }
      transitionRoute(() => {
        routeRef.current = next;
        setPath(next);
        scrollPageToTop();
      }, true);
    };
    const onAuthExpired = () => {
      if (!account.current) return;
      if (routeRef.current && routeRef.current !== "home") {
        postLoginRouteRef.current = routeRef.current;
      }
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
    void registerPolyglotServiceWorker();
  }, []);
  useEffect(() => {
    applyRouteSeo(page, routeId, locale);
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
      document.documentElement.dataset.themeSwitching = "true";
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          delete document.documentElement.dataset.themeSwitching;
        }),
      );
    }
    setThemeMode(next);
    paintTheme(next, prefersDark);
    rememberTheme(userId, next);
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
  const localePicker = (
    <label className="locale-picker picker-control" title="Ngôn ngữ giao diện">
      <span className="picker-label" aria-hidden="true">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="picker-icon text-cyan"
          aria-hidden="true"
          style={{ flexShrink: 0, display: "block", pointerEvents: "none" }}
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      </span>
      <select
        aria-label="Ngôn ngữ giao diện"
        value={locale}
        disabled={pendingPreferences > 0}
        onChange={(e) => void changeLocale(e.target.value as Locale)}
      >
        <option value="vi">Tiếng Việt</option>
        <option value="en">English</option>
        <option value="zh">中文</option>
      </select>
    </label>
  );
  const appContextValue = useMemo<AppContextValue | null>(
    () =>
      user
        ? {
            locale,
            t,
            user,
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
            changeTheme,
            themePreset,
            changeThemePreset,
            presentationMode,
            changePresentationMode,
            preferencesBusy: pendingPreferences > 0,
            savePreferences,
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
    if (!user) return;
    const id = setTimeout(() => {
      void import("./study.js");
      void import("./daily-study-plan.js");
    }, 250);
    return () => clearTimeout(id);
  }, [user?.id]);

  const handleAuthenticatedUser = (u: User) => {
    account.current = u;
    setUser(u);
    setBootError("");
    setLocale(
      ["vi", "en", "zh"].includes(u.uiLocale) ? (u.uiLocale as Locale) : "en",
    );
    const target = postLoginRouteRef.current ?? "home";
    postLoginRouteRef.current = null;
    go(target);
  };
  if (booting) return <AppLoader variant="fullscreen" label={t("loading")} />;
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
  const showSpatialWorld =
    presentationMode === "cinematic" && (!user || page === "home" || page === "dashboard");
  const handleLogout = () => {
    if (!user) return;
    const activeUserId = user.id;
    void api("/auth/logout", "POST", {})
      .then(() => {
        if (account.current?.id !== activeUserId) return;
        window.dispatchEvent(new Event("polyglot.account-leaving"));
        try {
          discardAccountObservations(localStorage, activeUserId);
          discardAccountReviewRequests(localStorage, activeUserId);
          sessionStorage.removeItem("polyglot.last_placement_grade");
          sessionStorage.removeItem(`polyglot.last_placement_grade:${activeUserId}`);
        } catch {}
        account.current = null;
        setUser(null);
        go("home");
      })
      .catch((e) => setError(e));
  };
  if (showSpatialWorld) {
    return (
      <AppContext.Provider value={appContextValue}>
        <AppErrorBoundary locale={locale} label="spatial-world">
          <SpatialWorld
            locale={locale}
            changeLocale={changeLocale}
            themeMode={themeMode}
            changeTheme={changeTheme}
            presentationMode={presentationMode}
            changePresentationMode={changePresentationMode}
            pendingPreferences={pendingPreferences}
            user={user ?? undefined}
            onNavigate={user ? go : undefined}
            onLogout={user ? handleLogout : undefined}
            onUser={handleAuthenticatedUser}
          />
          {!user && (
            <Suspense fallback={null}>
              <StudyAssistant scope={null} explanation={locale} locale={locale} publicMode />
            </Suspense>
          )}
        </AppErrorBoundary>
      </AppContext.Provider>
    );
  }
  if (!user) {
    return (
      <div className="auth-layout">
        <a href="#main-content" className="visually-hidden skip-link">
          {locale === "vi" ? "Bỏ qua đến nội dung chính" : locale === "zh" ? "跳至主要内容" : "Skip to main content"}
        </a>
        <div className="auth-story">
          <a className="wordmark" href="#home">
            polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
          </a>
          <div>
            <h1>{t("welcome")}</h1>
            <p>{t("intro")}</p>
            <div className="language-print">
              <span>Hello.</span>
              <span>你好。</span>
              <span>Xin chào.</span>
            </div>
          </div>
          <small>ENGLISH · 中文 · TIẾNG VIỆT</small>
        </div>
        <main id="main-content" tabIndex={-1} className="auth-panel">
          <div className="auth-panel-controls header-controls">
            {localePicker}
            <ThemePicker
              locale={locale}
              mode={themeMode}
              onChange={changeTheme}
              disabled={pendingPreferences > 0}
            />
            <PresentationPicker
              locale={locale}
              mode={presentationMode}
              onChange={changePresentationMode}
              disabled={pendingPreferences > 0}
            />
          </div>
          {recoveryNotice && (
            <div
              className={`presentation-recovery-notice ${recoveryNotice.type === "warning" ? "notice-warning" : "notice-info"}`}
              role="status"
              style={{ margin: "8px 0 16px" }}
            >
              <span className="notice-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                {recoveryNotice.type === "warning" ? <AppIcon name="warning" tone="rose" size={16} /> : <AppIcon name="info" tone="cyan" size={16} />}
              </span>
              <span className="notice-text">{recoveryNotice.text}</span>
              <button
                type="button"
                className="notice-dismiss-btn"
                aria-label={locale === "vi" ? "Đóng" : locale === "zh" ? "关闭" : "Dismiss"}
                onClick={() => setRecoveryNotice(null)}
              >
                <AppIcon name="close" size={15} />
              </button>
            </div>
          )}
          <Auth locale={locale} onUser={handleAuthenticatedUser} />
        </main>
        <Suspense fallback={null}>
          <StudyAssistant scope={null} explanation={locale} locale={locale} publicMode />
        </Suspense>
      </div>
    );
  }
  const notFound = (
    <section className="card">
      <h2>
        {locale === "vi"
          ? "Không tìm thấy trang"
          : locale === "zh"
            ? "未找到页面"
            : "Page not found"}
      </h2>
      <p>
        {locale === "vi"
          ? "Liên kết này không tồn tại hoặc thiếu mã nội dung."
          : locale === "zh"
            ? "该页面链接无效或缺少资源标识。"
            : "This route does not exist or is missing a required resource ID."}
      </p>
      <button type="button" className="primary" onClick={() => go("home")}>
        {t("home")}
      </button>
    </section>
  );
  let content: React.ReactNode;
  switch (page) {
    case "home":
    case "dashboard":
      content = <Dashboard />;
      break;
    case "srs":
      content = <DailyStudyPlan key={user.id} isRoute />;
      break;
    case "clinic":
      content = <MistakeClinicPage key={`${user.id}:${routeId ?? "all"}`} id={routeId} />;
      break;
    case "mock-exams":
      content = <MockExamCatalog key={`${user.id}:${routeId ?? "all"}`} sourcePath={routeId} />;
      break;
    case "mock-attempt":
      content = routeId ? <MockExamWorkspace key={`${user.id}:${routeId}`} id={routeId} /> : notFound;
      break;
    case "courses":
      content = routeId ? (
        <CoursePage key={`${user.id}:${routeId}`} id={routeId} />
      ) : (
        <Catalog key={user.id} />
      );
      break;
    case "pet":
      content = <PetCompanionPage key={user.id} />;
      break;
    case "lesson":
      content = routeId ? <LessonPage key={`${user.id}:${path}`} lessonId={routeId} /> : notFound;
      break;
    case "placement":
      content = routeId ? <LessonPage key={`${user.id}:${path}`} courseId={routeId} /> : notFound;
      break;
    case "checkpoint":
      content = routeId ? (
        <CourseCheckpointPage key={`${user.id}:${routeId}`} courseId={routeId} />
      ) : (
        notFound
      );
      break;
    case "practice":
      content = <Practice />;
      break;
    case "workshop":
      content = <Workshop />;
      break;
    case "library":
      content = <Library />;
      break;
    case "history":
      content = <History />;
      break;
    case "rankings":
      content = <Rankings key={user.id} />;
      break;
    case "settings":
      content = <Settings />;
      break;
    case "admin":
      content =
        user.role === "learner" ? <Alert>403</Alert> : <Admin key={user.id} />;
      break;
    default:
      content = notFound;
  }

  const isStudySurface =
    page === "lesson" ||
    page === "placement" ||
    page === "checkpoint" ||
    page === "srs" ||
    page === "mock-attempt";

  return (
    <AppContext.Provider value={appContextValue}>
      <div
        className={["app-shell", examMode ? "exam-focus" : "", studyFocus && !examMode ? "study-focus" : ""].filter(Boolean).join(" ")}
        data-sidebar={isSidebarOpen ? "open" : "closed"}
        data-study-surface={isStudySurface ? "active" : undefined}
      >
        <a href="#main-content" className="visually-hidden skip-link">
          {locale === "vi" ? "Bỏ qua đến nội dung chính" : locale === "zh" ? "跳至主要内容" : "Skip to main content"}
        </a>
        {presentationMode === "cinematic" && (
          <CinematicScene
            interactive={!examMode && !studyFocus}
            staticMode={examMode || studyFocus}
            variant={
              page === "courses" && routeId
                ? "course"
                : page === "courses"
                  ? "catalog"
                  : "home"
            }
          />
        )}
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
        >
          <div className="sidebar-header-row">
            <a className="wordmark" href="#home">
              polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="sidebar-close-btn icon-circle-button"
              aria-label="Thu gọn thanh điều hướng"
              title="Thu gọn thanh điều hướng (Sidebar)"
              onClick={toggleSidebar}
            >
              <AppIcon name="panel-left-close" size={18} />
            </button>
          </div>
          <nav>
            {navigation
              .filter(([route]) => shouldShowNavRoute(route, navDisclosure))
              .map(([route, label, Icon]) => (
              <button
                key={route}
                className={page === route ? "nav-item selected" : "nav-item"}
                aria-current={page === route ? "page" : undefined}
                onClick={() => go(route)}
              >
                <Icon size={20} weight="bold" />
                {t(label)}
              </button>
            ))}
            {beginnerDisclosureActive && (
              <button
                type="button"
                className="nav-item"
                data-testid="sidebar-unlock-all-btn"
                onClick={() => changeOnboardingMode("standard")}
              >
                <SquaresFour size={20} weight="bold" />
                {unlockAllFeaturesLabel(locale)}
              </button>
            )}
            {user.role !== "learner" && (
              <button
                className={page === "admin" ? "nav-item selected" : "nav-item"}
                aria-current={page === "admin" ? "page" : undefined}
                onClick={() => go("admin")}
              >
                <SquaresFour size={20} weight="bold" />
                {t("admin")}
              </button>
            )}
          </nav>
          <div className="sidebar-footer">
            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{user.name}</strong>
              <small>
                {user.role === "learner"
                  ? locale === "vi"
                    ? "Học viên"
                    : locale === "zh"
                      ? "学习者"
                      : "Learner"
                  : user.role}
              </small>
            </div>
            <button
              className="icon-button"
              aria-label={t("logout")}
              onClick={handleLogout}
            >
              <SignOut size={20} weight="bold" />
            </button>
          </div>
        </aside>
        <div className="workspace" data-sidebar={isSidebarOpen ? "open" : "closed"}>
          <header className="topbar dynamic-glass-bar" aria-label={locale === "vi" ? "Thanh điều hướng chính" : locale === "zh" ? "主导航栏" : "Primary navigation"}>
            <div className="glass-bar-left">
              <button
                type="button"
                className="sidebar-toggle-btn icon-circle-button"
                data-testid="sidebar-toggle-btn"
                onClick={toggleSidebar}
                aria-label={isSidebarOpen ? "Thu gọn thanh điều hướng" : "Mở rộng thanh điều hướng"}
                title={isSidebarOpen ? "Thu gọn thanh điều hướng (Sidebar)" : "Mở rộng thanh điều hướng (Sidebar)"}
                aria-expanded={isSidebarOpen}
              >
                <AppIcon name={isSidebarOpen ? "panel-left-close" : "panel-left-open"} size={20} />
              </button>
              <a
                className="wordmark topbar-wordmark"
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  go("home");
                }}
                aria-label="Polyglot Home"
              >
                polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
              </a>
              {/* 1-Tap Course Pill: Chuyển đổi ngôn ngữ học trực tiếp 1 cú chạm */}
              <div className="course-track-pill" role="group" aria-label={locale === "vi" ? "Chuyển nhanh khóa học" : locale === "zh" ? "快捷切换课程" : "Quick track switch"}>
                <button
                  type="button"
                  className={`track-btn ${activeCourseLanguage === "en" ? "active" : ""}`}
                  onClick={() => switchActiveCourseLanguage("en")}
                  aria-pressed={activeCourseLanguage === "en"}
                  title={locale === "vi" ? "Khóa Tiếng Anh (English)" : locale === "zh" ? "英语课程" : "English Track"}
                >
                  <span className="track-flag">EN</span>
                  <span className="track-label">English</span>
                </button>
                <button
                  type="button"
                  className={`track-btn ${activeCourseLanguage === "zh" ? "active" : ""}`}
                  onClick={() => switchActiveCourseLanguage("zh")}
                  aria-pressed={activeCourseLanguage === "zh"}
                  title={locale === "vi" ? "Khóa Tiếng Trung (中文)" : locale === "zh" ? "中文课程" : "Chinese Track"}
                >
                  <span className="track-flag">ZH</span>
                  <span className="track-label">中文</span>
                </button>
              </div>
              <div
                className="header-streak-indicator"
                style={{ display: "inline-flex", alignItems: "center", marginLeft: "10px" }}
                title={locale === "zh" ? "连续学习天数" : locale === "vi" ? "Chuỗi ngày học liên tiếp" : "Daily streak"}
              >
                <LivingFlameEffect streakDays={streakDays} locale={locale} size="xs" showNumber={true} />
              </div>
            </div>
            {presentationMode === "cinematic" && (
              <nav className="cinematic-topbar-routes" aria-label={locale === "vi" ? "Điều hướng nhanh 3D" : locale === "zh" ? "3D 快捷导航" : "3D route navigation"}>
                {navigation
                  .filter(
                    ([route]) =>
                      CINEMATIC_TOPBAR_ROUTES.has(route) &&
                      shouldShowNavRoute(route, navDisclosure),
                  )
                  .map(([route, label, Icon]) => (
                  <button
                    key={route}
                    type="button"
                    className={`cinematic-route-pill ${page === route ? "active" : ""}`}
                    aria-current={page === route ? "page" : undefined}
                    onClick={() => go(route)}
                  >
                    <Icon size={15} weight={page === route ? "fill" : "bold"} />
                    <span>{t(label)}</span>
                  </button>
                ))}
              </nav>
            )}
            <div className="glass-bar-controls header-controls">
              {localePicker}
              <ThemePicker
                locale={locale}
                mode={themeMode}
                onChange={changeTheme}
                disabled={pendingPreferences > 0}
              />
              <PresentationPicker
                locale={locale}
                mode={presentationMode}
                onChange={changePresentationMode}
                disabled={pendingPreferences > 0}
              />
              {presentationMode === "cinematic" && (
                <Suspense fallback={null}>
                  <SpatialPortalButton />
                  <SpatialAudioToggle />
                </Suspense>
              )}
            </div>
          </header>
          {recoveryNotice && (
            <div
              className={`presentation-recovery-notice ${recoveryNotice.type === "warning" ? "notice-warning" : "notice-info"}`}
              role="status"
            >
              <span className="notice-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                {recoveryNotice.type === "warning" ? <AppIcon name="warning" tone="rose" size={16} /> : <AppIcon name="info" tone="cyan" size={16} />}
              </span>
              <span className="notice-text">{recoveryNotice.text}</span>
              <button
                type="button"
                className="notice-dismiss-btn"
                aria-label={locale === "vi" ? "Đóng" : locale === "zh" ? "关闭" : "Dismiss"}
                onClick={() => setRecoveryNotice(null)}
              >
                <AppIcon name="close" size={15} />
              </button>
            </div>
          )}
          <main id="main-content" tabIndex={-1}>
            <Alert>{error}</Alert>
            <div className="route-stage-view" key={page}>
              <AppErrorBoundary locale={locale} resetKey={path} label={`route:${page || "home"}`}>
                <Suspense fallback={<AppLoader variant="route" label={t("loading")} />}>
                  {content}
                </Suspense>
              </AppErrorBoundary>
            </div>
          </main>
          <footer className="app-footer">polyglot</footer>
          {!examMode && !studyFocus && (
            <div className="global-assistant-dock">
              <AppErrorBoundary locale={locale} resetKey={user.id} inline label="global-assistant">
                <Suspense fallback={null}>
                  <GlobalAssistant
                    key={user.id}
                    path={path}
                    locale={locale}
                  />
                </Suspense>
              </AppErrorBoundary>
            </div>
          )}
          <AppErrorBoundary locale={locale} resetKey={user.id} inline label="lookup-palette">
            <Suspense fallback={null}>
              <GlobalLookupPalette
                locale={locale}
                examMode={examMode}
                userId={user.id}
                onNavigate={go}
              />
            </Suspense>
          </AppErrorBoundary>
          {!examMode && !studyFocus && (
            <AppErrorBoundary locale={locale} resetKey={user.id} inline label="guided-tour">
              <Suspense fallback={null}>
                <GuidedTour
                  userId={user.id}
                  page={page || "home"}
                  locale={locale}
                  examMode={examMode}
                  studyFocus={studyFocus}
                />
              </Suspense>
            </AppErrorBoundary>
          )}
        </div>
        {!examMode && !studyFocus && presentationMode === "basic" && (
          <Suspense fallback={null}>
            <FloatingGlassDock
              page={page || "home"}
              go={go}
              user={user}
              onLogout={handleLogout}
              locale={locale}
              onOpenLookup={() =>
                window.dispatchEvent(new CustomEvent("polyglot:open-lookup-palette"))
              }
            />
          </Suspense>
        )}
        {!examMode && !studyFocus && presentationMode === "cinematic" && (
          <Suspense fallback={null}>
            <SpatialDock
              page={page || "home"}
              go={go}
              user={user}
              onLogout={handleLogout}
              locale={locale}
              presentationMode={presentationMode}
            />
          </Suspense>
        )}
      </div>
    </AppContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <AppErrorBoundary label="root">
    <App />
  </AppErrorBoundary>,
);
