import React, { useState, useRef, useEffect, useContext, useId } from "react";
import {
  House,
  BookOpen,
  PawPrint,
  UsersThree,
  PencilLine,
  FolderOpen,
  ClockCounterClockwise,
  MagnifyingGlass,
  Trophy,
  Gear,
  SquaresFour,
  SignOut,
  SignIn,
  X,
} from "@phosphor-icons/react";
import type { User, Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { AppContext } from "./context.js";
import { translator } from "./i18n.js";
import { spatialAudio } from "./spatial-audio.js";
import type { CopyKey } from "./i18n.js";
import { unlockAllFeaturesLabel } from "./onboarding-state.js";

const PRIMARY_SPATIAL_TABS: [string, CopyKey, typeof House][] = [
  ["home", "home", House],
  ["courses", "courses", BookOpen],
  ["pet", "pet", PawPrint],
  ["workshop", "games", PencilLine],
  ["library", "library", FolderOpen],
];

const navigationItems: [string, CopyKey, typeof House][] = [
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

export interface SpatialDockProps {
  page?: string;
  go: (route: string) => void;
  user?: User | null;
  onLogout?: () => void;
  onOpenAuth?: () => void;
  locale?: Locale;
  presentationMode?: PresentationMode;
}

export function SpatialDock({
  page,
  go,
  user,
  onLogout,
  onOpenAuth,
  locale: propLocale,
  presentationMode: propPresentationMode,
}: SpatialDockProps) {
  const app = useContext(AppContext);
  const locale = propLocale ?? app?.locale ?? "vi";
  const t = app?.t ?? translator(locale);
  const presentationMode = propPresentationMode ?? app?.presentationMode ?? "cinematic";
  const [isOpen, setIsOpen] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const menuLabel = locale === "vi" ? "Điều hướng không gian" : locale === "zh" ? "空间导航" : "Spatial navigation";
  const isSubRoute = Boolean(page && page !== "home" && page !== "dashboard");

  function closeMenu() {
    if (widgetRef.current?.contains(document.activeElement))
      widgetRef.current.querySelector<HTMLButtonElement>(".celestial-moon-button")?.focus();
    setIsOpen(false);
  }


  // Close when clicking outside
  useEffect(() => {
    if (!isOpen || presentationMode !== "cinematic") return;
    function handleClickOutside(event: MouseEvent) {
      if (
        widgetRef.current &&
        !widgetRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, presentationMode]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen || presentationMode !== "cinematic") return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMenu();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, presentationMode]);

  if (presentationMode !== "cinematic") return null;

  return (
    <nav
      ref={widgetRef}
      className={`celestial-moon-widget ${isSubRoute ? "is-subroute" : ""} ${isOpen ? "open" : ""}`}
      aria-label={menuLabel}
    >
      {isOpen && (
        <div
          className="moon-menu-backdrop"
          aria-hidden="true"
          onClick={closeMenu}
        />
      )}
      {/* Floating Liquid-Glass Orbital Menu */}
      <div
        className={`celestial-moon-menu ${isOpen ? "active" : ""}`}
        id={menuId}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="moon-menu-header">
          <span className="moon-menu-title">Polyglot</span>
          <button
            type="button"
            className="moon-menu-close-btn"
            onClick={closeMenu}
            aria-label={locale === "vi" ? "Đóng menu" : locale === "zh" ? "关闭菜单" : "Close menu"}
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="moon-menu-items">
          {navigationItems
            .filter(
              ([route]) =>
                !(
                  app?.beginnerDisclosureActive &&
                  (route === "rankings" || route === "mock-exams")
                ),
            )
            .map(([route, labelKey, Icon]) => {
            const isActive = page === route;
            const textLabel = t(labelKey);
            return (
              <button
                key={route}
                type="button"
                className={`moon-nav-item ${isActive ? "active" : ""}`}
                onClick={() => {
                  spatialAudio.playClickSound();
                  go(route);
                  closeMenu();
                }}
                title={textLabel}
                aria-label={textLabel}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="moon-item-icon">
                  <Icon size={18} weight={isActive ? "fill" : "bold"} />
                </span>
                <span className="moon-item-label">{textLabel}</span>
                {isActive && <span className="moon-item-active-dot" />}
              </button>
            );
          })}

          {user && user.role !== "learner" && (
            <button
              type="button"
              className={`moon-nav-item ${page === "admin" ? "active" : ""}`}
              onClick={() => {
                spatialAudio.playClickSound();
                go("admin");
                closeMenu();
              }}
              title={t("admin")}
              aria-label={t("admin")}
              aria-current={page === "admin" ? "page" : undefined}
            >
              <span className="moon-item-icon">
                <SquaresFour size={18} weight={page === "admin" ? "fill" : "bold"} />
              </span>
              <span className="moon-item-label">{t("admin")}</span>
              {page === "admin" && <span className="moon-item-active-dot" />}
            </button>
          )}
        </div>

        <div className="moon-menu-divider" />

        <div className="moon-menu-footer">
          <button
            type="button"
            className="moon-nav-item"
            data-testid="moon-lookup-trigger"
            onClick={() => {
              spatialAudio.playClickSound();
              closeMenu();
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("polyglot:open-lookup-palette"));
              }
            }}
          >
            <span className="moon-item-icon">
              <MagnifyingGlass size={16} weight="bold" />
            </span>
            <span className="moon-item-label">
              {locale === "vi" ? "Tra cứu nhanh (Ctrl+K)" : locale === "zh" ? "快捷搜索 (Ctrl+K)" : "Quick lookup (Ctrl+K)"}
            </span>
          </button>
          {app?.beginnerDisclosureActive && app.changeOnboardingMode && (
            <button
              type="button"
              className="moon-nav-item"
              data-testid="moon-unlock-all-btn"
              onClick={() => {
                spatialAudio.playClickSound();
                app.changeOnboardingMode?.("standard");
                closeMenu();
              }}
            >
              <span className="moon-item-icon">
                <SquaresFour size={16} weight="bold" />
              </span>
              <span className="moon-item-label">
                {unlockAllFeaturesLabel(locale)}
              </span>
            </button>
          )}
          {user ? (
            <div className="moon-user-row">
              <div
                className="spatial-dock-avatar"
                title={`${user.name} (${user.role})`}
                aria-label={`${user.name} (${user.role})`}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="moon-user-info">
                <strong className="moon-user-name">{user.name}</strong>
                <span className="moon-user-role">{user.role}</span>
              </div>
              <button
                type="button"
                className="moon-auth-btn moon-logout-btn"
                onClick={() => {
                  spatialAudio.playClickSound();
                  closeMenu();
                  onLogout?.();
                }}
                title={t("logout")}
                aria-label={t("logout")}
              >
                <SignOut size={16} weight="bold" />
                <span>{t("logout")}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="moon-auth-btn moon-login-btn"
              onClick={() => {
                spatialAudio.playClickSound();
                closeMenu();
                onOpenAuth?.();
              }}
              title={t("login")}
              aria-label={t("login")}
            >
              <SignIn size={16} weight="bold" />
              <span>{t("login")}</span>
            </button>
          )}
        </div>
      </div>

      <div className="spatial-control-pill" aria-label={menuLabel}>
      {!isSubRoute && (
        <>
          {PRIMARY_SPATIAL_TABS.map(([route, labelKey, Icon]) => {
            const normalizedPage = !page || page === "dashboard" ? "home" : page;
            const isActive = normalizedPage === route;
            const label =
              route === "workshop"
                ? locale === "vi"
                  ? "Xưởng viết"
                  : locale === "zh"
                    ? "书写工坊"
                    : "Workshop"
                : t(labelKey);
            return (
              <button
                key={route}
                type="button"
                className={`spatial-dock-tab ${isActive ? "active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                aria-label={label}
                title={label}
                onClick={() => {
                  spatialAudio.playClickSound();
                  go(route);
                  closeMenu();
                }}
              >
                <Icon size={18} weight={isActive ? "fill" : "bold"} aria-hidden="true" />
                <span className="spatial-dock-label">{label}</span>
              </button>
            );
          })}
          <span className="spatial-dock-divider" aria-hidden="true" />
        </>
      )}
      <button
        type="button"
        className={`celestial-moon-button ${isOpen ? "active" : ""}`}
        onClick={() => {
          spatialAudio.playClickSound();
          setIsOpen(!isOpen);
        }}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={menuLabel}
        title={menuLabel}
      >
        <SquaresFour size={18} weight={isOpen ? "fill" : "bold"} aria-hidden="true" /><span>{locale === "zh" ? "导航" : "Menu"}</span>
      </button>
      </div>
    </nav>
  );
}
