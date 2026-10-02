import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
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
} from "@phosphor-icons/react";
import type { Locale, User } from "../../../packages/contracts/index.js";
import { api } from "./api.js";
import { translator, type CopyKey } from "./i18n.js";
import { AppContext } from "./context.js";
import { Alert } from "./ui.js";
import { Dashboard, Catalog, CoursePage, History, Settings } from "./study.js";
import { LessonPage } from "./lesson.js";
import { Practice, Rankings } from "./community.js";
import { Library } from "./library.js";
import { Workshop } from "./workshop.js";
import { Admin } from "./admin.js";
import "./style.css";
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
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem("polyglot.locale");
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
    [error, setError] = useState("");
  const go = (next: string) => {
    location.hash = next;
    setPath(next);
    window.scrollTo(0, 0);
  };
  const refresh = () => setRevision((n) => n + 1);
  useEffect(() => {
    api<User>("/me")
      .then((u) => {
        setUser(u);
        setLocale(
          ["vi", "en", "zh"].includes(u.uiLocale)
            ? (u.uiLocale as Locale)
            : "en",
        );
      })
      .catch(() => {})
      .finally(() => setBooting(false));
    const change = () => setPath(location.hash.slice(1) || "home");
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem("polyglot.locale", locale);
  }, [locale]);
  async function changeLocale(next: Locale) {
    setLocale(next);
    if (user)
      try {
        await api("/me/preferences", "PATCH", { uiLocale: next });
      } catch (e) {
        setError((e as Error).message);
      }
  }
  const localePicker = (
    <label className="locale-picker">
      <span>VI / EN / 中文</span>
      <select
        aria-label="Ngôn ngữ giao diện"
        value={locale}
        onChange={(e) => void changeLocale(e.target.value as Locale)}
      >
        <option value="vi">Tiếng Việt</option>
        <option value="en">English</option>
        <option value="zh">中文</option>
      </select>
    </label>
  );
  if (booting) return <div className="boot">{t("loading")}</div>;
  if (!user)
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
          {localePicker}
          <Auth
            locale={locale}
            onUser={(u) => {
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
      </div>
    );
  const [page, id] = path.split("/");
  let content: React.ReactNode;
  switch (page) {
    case "courses":
      content = id ? <CoursePage id={id} /> : <Catalog />;
      break;
    case "lesson":
      content = <LessonPage key={path} lessonId={id!} />;
      break;
    case "placement":
      content = <LessonPage key={path} courseId={id!} />;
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
      content = <Rankings />;
      break;
    case "settings":
      content = <Settings />;
      break;
    case "admin":
      content = user.role === "learner" ? <Alert>403</Alert> : <Admin />;
      break;
    default:
      content = <Dashboard />;
  }
  return (
    <AppContext.Provider value={{ locale, t, user, go, refresh, revision }}>
      <div className="app-shell">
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
              onClick={() =>
                void api("/auth/logout", "POST", {})
                  .then(() => {
                    setUser(null);
                    go("home");
                  })
                  .catch((e) => setError(e.message))
              }
            >
              <SignOut size={20} weight="bold" />
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <span>LEARN / PRACTICE / REMEMBER</span>
            {localePicker}
          </header>
          <main>
            <Alert>{error}</Alert>
            {content}
          </main>
          <footer className="app-footer">
            polyglot · {t("foundationNotice")}
          </footer>
        </div>
      </div>
    </AppContext.Provider>
  );
}
function Auth({
  locale,
  onUser,
}: {
  locale: Locale;
  onUser: (u: User) => void;
}) {
  const t = translator(locale);
  const [register, setRegister] = useState(false),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="auth-form">
      <span className="eyebrow">START WHERE YOU ARE</span>
      <h2>{t(register ? "createAccount" : "login")}</h2>
      <div className="tabs">
        <button
          className={!register ? "selected" : ""}
          onClick={() => setRegister(false)}
        >
          {t("login")}
        </button>
        <button
          className={register ? "selected" : ""}
          onClick={() => setRegister(true)}
        >
          {t("createAccount")}
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          api<{ user: User }>(
            register ? "/auth/register" : "/auth/login",
            "POST",
            register
              ? { name, email, password, uiLocale: locale }
              : { email, password },
          )
            .then((r) => onUser(r.user))
            .catch((e) => setError(e.message))
            .finally(() => setBusy(false));
        }}
      >
        {register && (
          <label>
            {t("name")}
            <input
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        <label>
          {t("email")}
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          {t("password")}
          <input
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <Alert>{error}</Alert>
        <button className="primary" disabled={busy}>
          {busy ? t("loading") : t(register ? "register" : "login")}
        </button>
      </form>
      <p className="muted">{t("ageNotice")}</p>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
