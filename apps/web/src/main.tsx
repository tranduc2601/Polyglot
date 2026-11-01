import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { GlobalAssistant } from "./global-assistant.js";
import { discardAccountObservations } from "./exam-outbox.js";
import { discardAccountReviewRequests } from "./exam-review-pending.js";
import { StudyAssistant } from "./lesson-assistant.js";
import {
  BookOpen,
  House,
  UsersThree,
  PencilLine,
  FolderOpen,
  ClockCounterClockwise,
  Trophy,
  Gear,
  SquaresFour,
  SignOut,
  Globe,
} from "@phosphor-icons/react";
import type {
  Locale,
  User,
  ThemeMode,
  PresentationMode,
  UserPreferences,
} from "../../../packages/contracts/index.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { isValidBirthDate } from "../../../packages/contracts/age.js";
import { translator, type CopyKey } from "./i18n.js";
import { AppContext } from "./context.js";
import { Alert } from "./ui.js";
import { Dashboard, Catalog, CoursePage, History, Settings } from "./study.js";
import { LessonPage } from "./lesson.js";
import { CourseCheckpointPage } from "./course-checkpoint.js";
import { MockExamCatalog, MockExamWorkspace } from "./mock-exams.js";
import { AppIcon } from "./app-icons.js";
import { LivingFlameEffect } from "./living-flame-effect.js";
import { MistakeClinicPage } from "./mistake-clinic.js";
import { DailyStudyPlan } from "./daily-study-plan.js";
import { Practice, Rankings } from "./community.js";
import { Library } from "./library.js";
import { Workshop } from "./workshop.js";
import { Admin } from "./admin.js";
import { ThemePicker } from "./theme-picker.js";
import { PresentationPicker } from "./presentation-picker.js";
import {
  isThemeMode,
  readActiveTheme,
  readThemeMode,
  rememberTheme,
  paintTheme,
} from "./theme.js";
import {
  isPresentationMode,
  readActivePresentationMode,
  readPresentationMode,
  rememberPresentationMode,
  paintPresentationMode,
  detectWebGLSupport,
} from "./presentation.js";
import { CinematicScene, SpatialWorld } from "./deferred-scenes.js";
import { initSmoothScroll, destroySmoothScroll } from "./smooth-scroll.js";
import { initSpatialTilt, destroySpatialTilt } from "./spatial-tilt.js";
import {
  initSpatialOrchestrator,
  destroySpatialOrchestrator,
} from "./spatial-orchestrator.js";
import { SpatialPortalButton } from "./spatial-portal.js";
import { SpatialAudioToggle } from "./spatial-audio-toggle.js";
import { SpatialDock } from "./spatial-dock.js";
import { Auth } from "./auth-form.js";
import { leaveActiveExam } from "./exam-session.js";
import "./style.css";
import "./cinematic.css";
import "./exam-focus.css";
import "./media-controls.css";
import "./layout-repairs.css";
const navigation: [string, CopyKey, typeof House][] = [
  ["home", "home", House],
  ["courses", "courses", BookOpen],
  ["practice", "practice", UsersThree],
  ["workshop", "games", PencilLine],
  ["library", "library", FolderOpen],
  ["history", "history", ClockCounterClockwise],
  ["rankings", "ranking", Trophy],
  ["settings", "settings", Gear],
];
function App() {
  const [examMode, setExamMode] = useState(false);
  const basicRecovery = new URLSearchParams(location.search).get("view") === "basic";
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
    [path, setPath] = useState(location.hash.slice(1) || "home"),
    [revision, setRevision] = useState(0),
    [error, setError] = useState<DisplayError>("");
  const [themeMode, setThemeMode] = useState<ThemeMode>(readActiveTheme);
  const [presentationMode, setPresentationMode] = useState<PresentationMode>(
    () => (basicRecovery ? "basic" : readActivePresentationMode()),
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

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("polyglot.sidebar_open");
      if (saved !== null) return saved === "true";
    } catch {}
    if (typeof window !== "undefined") {
      return window.innerWidth >= 820;
    }
    return true;
  });

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("polyglot.sidebar_open", String(next));
      } catch {}
      return next;
    });
  };

  const switchActiveCourseLanguage = (lang: string) => {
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
  };

  const [recoveryNotice, setRecoveryNotice] = useState<{
    type: "info" | "warning";
    text: string;
  } | null>(() => {
    if (basicRecovery) {
      return {
        type: "info",
        text:
          locale === "vi"
            ? "Đang hiển thị chế độ Cơ bản (Basic) an toàn theo yêu cầu tham số đường dẫn."
            : locale === "zh"
              ? "已根据 URL 参数进入安全的基础模式 (Basic)。"
              : "Safe Basic mode active via URL parameter.",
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

    const nextPresentation =
      basicRecovery ? "basic" : user && isPresentationMode(user.presentationMode)
        ? user.presentationMode
        : readPresentationMode(user?.id ?? null);
    setPresentationMode(nextPresentation);
    paintPresentationMode(nextPresentation);
    rememberPresentationMode(user?.id ?? null, nextPresentation);
  }, [user?.id, booting]);
  useLayoutEffect(() => {
    if (booting) return;
    const media = matchMedia("(prefers-color-scheme: dark)"),
      update = () => paintTheme(themeMode, media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [themeMode, booting]);
  useLayoutEffect(() => {
    if (booting) return;
    paintPresentationMode(presentationMode);
    if (presentationMode === "cinematic") {
      const cleanupScroll = initSmoothScroll();
      const cleanupTilt = initSpatialTilt();
      const cleanupOrchestrator = initSpatialOrchestrator();
      return () => {
        cleanupScroll();
        cleanupTilt();
        cleanupOrchestrator();
      };
    } else {
      destroySmoothScroll();
      destroySpatialTilt();
      destroySpatialOrchestrator();
    }
  }, [presentationMode, booting]);
  const routeRef = useRef(path);
  routeRef.current = path;
  const go = (next: string) => {
    if (next === routeRef.current) return;
    void leaveActiveExam().then((allowed) => {
      if (!allowed) return;
      routeRef.current = next;
    location.hash = next;
    setPath(next);
    window.scrollTo(0, 0);
    }).catch(setError);
  };
  const refresh = () => setRevision((n) => n + 1);
  useEffect(() => {
    api<User>("/me")
      .then((u) => {
        account.current = u;
        setUser(u);
        setLocale(
          ["vi", "en", "zh"].includes(u.uiLocale)
            ? (u.uiLocale as Locale)
            : "en",
        );
      })
      .catch(() => {})
      .finally(() => setBooting(false));
    const change = () => {
      const next = location.hash.slice(1) || "home";
      if (next === routeRef.current) return;
      history.replaceState(null, "", `${location.pathname}${location.search}#${routeRef.current}`);
      go(next);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem("polyglot.locale", locale);
    } catch {}
  }, [locale]);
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
    if (userId) {
      try {
        await savePreferences({ themeMode: next });
      } catch (e) {
        if (account.current?.id === userId && preferenceSession.current === session) setError(e as Error);
        return;
      }
      if (account.current?.id !== userId || preferenceSession.current !== session) return;
    }
    setThemeMode(next);
    rememberTheme(userId, next);
  }
  async function changePresentationMode(next: PresentationMode) {
    if (!isPresentationMode(next)) return;
    const userId = user?.id ?? null;
    const session = preferenceSession.current;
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
        rememberPresentationMode(userId, "basic");
        return;
      }
      if (basicRecovery) {
        const url = new URL(location.href);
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
    if (userId) {
      try {
        await savePreferences({ presentationMode: next });
      } catch (e) {
        if (account.current?.id === userId && preferenceSession.current === session) setError(e as Error);
        return;
      }
      if (account.current?.id !== userId || preferenceSession.current !== session) return;
    }
    setPresentationMode(next);
    rememberPresentationMode(userId, next);
  }
  const localePicker = (
    <label className="locale-picker picker-control" title="Ngôn ngữ giao diện">
      <span className="picker-label" aria-hidden="true">
        <span className="pill-dot dot-cyan" />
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
  if (booting) return <div className="boot">{t("loading")}</div>;
  if (!user) {
    if (presentationMode === "cinematic") {
      return (
        <>
        <SpatialWorld
          locale={locale}
          changeLocale={changeLocale}
          themeMode={themeMode}
          changeTheme={changeTheme}
          presentationMode={presentationMode}
          changePresentationMode={changePresentationMode}
          pendingPreferences={pendingPreferences}
          onUser={(u) => {
            account.current = u;
            setUser(u);
            setLocale(
              ["vi", "en", "zh"].includes(u.uiLocale)
                ? (u.uiLocale as Locale)
                : "en",
            );
            go("home");
          }}
        />
        <StudyAssistant scope={null} explanation={locale} locale={locale} publicMode />
        </>
      );
    }

    return (
      <div className="auth-layout">
        <div className="auth-story">
          <a className="wordmark" href="#home">
            polyglot<span>●</span>
          </a>
          <div>
            <span className="eyebrow">YOUR DAILY LANGUAGE SPACE</span>
            <h1>{t("welcome")}</h1>
            <p>{t("intro")}</p>
            <div className="language-print">
              <span>Hello.</span>
              <span>你好。</span>
              <span>Xin chào.</span>
            </div>
          </div>
          <small>ENGLISH / 中文 — FOUNDATION</small>
        </div>
        <div className="auth-panel">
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
                {recoveryNotice.type === "warning" ? <AppIcon name="warning" tone="amber" size={16} /> : <AppIcon name="info" tone="cyan" size={16} />}
              </span>
              <span className="notice-text">{recoveryNotice.text}</span>
              <button
                type="button"
                className="notice-dismiss-btn"
                aria-label="Đóng"
                onClick={() => setRecoveryNotice(null)}
              >
                ✕
              </button>
            </div>
          )}
          <Auth
            locale={locale}
            onUser={(u) => {
              account.current = u;
              setUser(u);
              setLocale(
                ["vi", "en", "zh"].includes(u.uiLocale)
                  ? (u.uiLocale as Locale)
                  : "en",
              );
              go("home");
            }}
          />
        </div>
        <StudyAssistant scope={null} explanation={locale} locale={locale} publicMode />
      </div>
    );
  }
  const [page, id] = path.split("/");
  let content: React.ReactNode;
  switch (page) {
    case "srs":
      content = <DailyStudyPlan key={user.id} />;
      break;
    case "clinic":
      content = <MistakeClinicPage key={`${user.id}:${id ?? "all"}`} id={id} />;
      break;
    case "mock-exams":
      content = <MockExamCatalog key={`${user.id}:${id ?? "all"}`} sourcePath={id} />;
      break;
    case "mock-attempt":
      content = <MockExamWorkspace key={`${user.id}:${id}`} id={id!} />;
      break;
    case "courses":
      content = id ? (
        <CoursePage key={`${user.id}:${id}`} id={id} />
      ) : (
        <Catalog key={user.id} />
      );
      break;
    case "lesson":
      content = <LessonPage key={`${user.id}:${path}`} lessonId={id!} />;
      break;
    case "placement":
      content = <LessonPage key={`${user.id}:${path}`} courseId={id!} />;
      break;
    case "checkpoint":
      content = (
        <CourseCheckpointPage key={`${user.id}:${id}`} courseId={id!} />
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
      content = <Dashboard />;
  }
  const handleLogout = () => {
    void api("/auth/logout", "POST", {})
      .then(() => {
        if (account.current?.id !== user.id) return;
        window.dispatchEvent(new Event("polyglot.account-leaving"));
        try {
          discardAccountObservations(localStorage, user.id);
          discardAccountReviewRequests(localStorage, user.id);
        } catch {}
        account.current = null;
        setUser(null);
        go("home");
      })
      .catch((e) => setError(e));
  };

  if (presentationMode === "cinematic" && (page === "home" || !page)) {
    return (
      <AppContext.Provider
        value={{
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
          themeMode,
          changeTheme,
          presentationMode,
          changePresentationMode,
          preferencesBusy: pendingPreferences > 0,
          savePreferences,
          activeCourseLanguage,
          setActiveCourseLanguage: switchActiveCourseLanguage,
        }}
      >
        <SpatialWorld
          locale={locale}
          changeLocale={changeLocale}
          themeMode={themeMode}
          changeTheme={changeTheme}
          presentationMode={presentationMode}
          changePresentationMode={changePresentationMode}
          pendingPreferences={pendingPreferences}
          user={user}
          onNavigate={go}
          onLogout={handleLogout}
          onUser={(u) => {
            account.current = u;
            setUser(u);
            setLocale(
              ["vi", "en", "zh"].includes(u.uiLocale)
                ? (u.uiLocale as Locale)
                : "en",
            );
            go("home");
          }}
        />
      </AppContext.Provider>
    );
  }

  return (
    <AppContext.Provider
      value={{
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
        themeMode,
        changeTheme,
        presentationMode,
        changePresentationMode,
        preferencesBusy: pendingPreferences > 0,
        savePreferences,
        activeCourseLanguage,
        setActiveCourseLanguage: switchActiveCourseLanguage,
      }}
    >
      <div
        className={examMode ? "app-shell exam-focus" : "app-shell"}
        data-sidebar={isSidebarOpen ? "open" : "closed"}
      >
        {presentationMode === "cinematic" && (
          <CinematicScene
            interactive={!examMode}
            staticMode={examMode}
            variant={
              page === "courses"
                ? "catalog"
                : page === "course"
                  ? "course"
                  : "home"
            }
          />
        )}
        <aside
          className={`sidebar ${isSidebarOpen ? "is-open" : "is-closed"}`}
          data-sidebar={isSidebarOpen ? "open" : "closed"}
        >
          <div className="sidebar-header-row">
            <a className="wordmark" href="#home">
              polyglot<span>●</span>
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
          <span className="nav-caption">STUDY SPACE</span>
          <nav>
            {navigation.map(([route, label, Icon]) => (
              <button
                key={route}
                className={page === route ? "nav-item selected" : "nav-item"}
                onClick={() => go(route)}
              >
                <Icon size={20} weight="bold" />
                {t(label)}
              </button>
            ))}
            {user.role !== "learner" && (
              <button className="nav-item" onClick={() => go("admin")}>
                <SquaresFour size={20} weight="bold" />
                {t("admin")}
              </button>
            )}
          </nav>
          <div className="sidebar-footer">
            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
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
          <header className="topbar dynamic-glass-bar" aria-label="iOS Dynamic Glass Bar">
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
              {/* 1-Tap Course Pill: Chuyển đổi ngôn ngữ học trực tiếp 1 cú chạm */}
              <div className="course-track-pill" role="group" aria-label="Ngôn ngữ khóa học">
                <button
                  type="button"
                  className={`track-btn ${activeCourseLanguage === "en" ? "active" : ""}`}
                  onClick={() => switchActiveCourseLanguage("en")}
                  aria-pressed={activeCourseLanguage === "en"}
                  title="Khóa Tiếng Anh (English Track)"
                >
                  <span className="track-flag">EN</span>
                  <span className="track-label">English</span>
                  {activeCourseLanguage === "en" && <span className="track-active-dot" />}
                </button>
                <button
                  type="button"
                  className={`track-btn ${activeCourseLanguage === "zh" ? "active" : ""}`}
                  onClick={() => switchActiveCourseLanguage("zh")}
                  aria-pressed={activeCourseLanguage === "zh"}
                  title="Khóa Tiếng Trung (Chinese Track)"
                >
                  <span className="track-flag">ZH</span>
                  <span className="track-label">中文</span>
                  {activeCourseLanguage === "zh" && <span className="track-active-dot" />}
                </button>
              </div>
              <div className="header-streak-indicator" style={{ display: "inline-flex", alignItems: "center", marginLeft: "10px" }} title="Chuỗi ngày học (Daily Streak)">
                <LivingFlameEffect streakDays={12} size="xs" showNumber={true} />
              </div>
            </div>
            <div className="glass-bar-controls header-controls">
              {localePicker}
              {presentationMode !== "cinematic" && (
                <ThemePicker
                  locale={locale}
                  mode={themeMode}
                  onChange={changeTheme}
                  disabled={pendingPreferences > 0}
                />
              )}
              <PresentationPicker
                locale={locale}
                mode={presentationMode}
                onChange={changePresentationMode}
                disabled={pendingPreferences > 0}
              />
              <SpatialPortalButton />
              <SpatialAudioToggle />
            </div>
          </header>
          {recoveryNotice && (
            <div
              className={`presentation-recovery-notice ${recoveryNotice.type === "warning" ? "notice-warning" : "notice-info"}`}
              role="status"
            >
              <span className="notice-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                {recoveryNotice.type === "warning" ? <AppIcon name="warning" tone="amber" size={16} /> : <AppIcon name="info" tone="cyan" size={16} />}
              </span>
              <span className="notice-text">{recoveryNotice.text}</span>
              <button
                type="button"
                className="notice-dismiss-btn"
                aria-label="Đóng"
                onClick={() => setRecoveryNotice(null)}
              >
                ✕
              </button>
            </div>
          )}
          <main>
            <Alert>{error}</Alert>
            {content}
          </main>
          <footer className="app-footer">polyglot</footer>
          {!examMode && <GlobalAssistant
            key={`${user.id}:${path}`}
            path={path}
            locale={locale}
          />}
        </div>
        {!examMode && <SpatialDock
          page={page || "home"}
          go={go}
          user={user}
          onLogout={handleLogout}
        />}
      </div>
    </AppContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
