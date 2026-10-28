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
  const [themeMode, setThemeMode] = useState<ThemeMode>(readActiveTheme),
    [presentationMode, setPresentationMode] =
      useState<PresentationMode>(() => basicRecovery ? "basic" : readActivePresentationMode()),
    [pendingPreferences, setPendingPreferences] = useState(0);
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
    if (next === "basic") {
      const url = new URL(location.href);
      url.searchParams.set("view", "basic");
      history.replaceState(null, "", url);
      setPresentationMode(next);
      rememberPresentationMode(userId, next);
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
    if (next === "cinematic" && basicRecovery) {
      const url = new URL(location.href);
      url.searchParams.delete("view");
      history.replaceState(null, "", url);
    }
    setPresentationMode(next);
    rememberPresentationMode(userId, next);
  }
  const localePicker = (
    <label className="locale-picker picker-control">
      <span className="picker-label">
        <Globe size={14} weight="bold" className="picker-icon" />
        <span className="picker-text">VI / EN / 中文</span>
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
          <StudyAssistant
            scope={{ kind: "product" }}
            explanation={locale}
            locale={locale}
            publicMode
          />
        </div>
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
      }}
    >
      <div className={examMode ? "app-shell exam-focus" : "app-shell"}>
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
        <aside className="sidebar">
          <a className="wordmark" href="#home">
            polyglot<span>●</span>
          </a>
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
        <div className="workspace">
          <header className="topbar">
            <span>LEARN / PRACTICE / REMEMBER</span>
            <div className="header-controls">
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
              <SpatialPortalButton />
              <SpatialAudioToggle />
            </div>
          </header>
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
