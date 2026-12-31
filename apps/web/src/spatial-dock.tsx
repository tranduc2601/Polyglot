import React, { useState, useRef, useEffect, useContext, useId } from "react";
import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/dist/icons/MagnifyingGlass";
import { PawPrintIcon as PawPrint } from "@phosphor-icons/react/dist/icons/PawPrint";
import { SignInIcon as SignIn } from "@phosphor-icons/react/dist/icons/SignIn";
import { SignOutIcon as SignOut } from "@phosphor-icons/react/dist/icons/SignOut";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import { SquaresFourIcon as SquaresFour } from "@phosphor-icons/react/dist/icons/SquaresFour";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import type { User, Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { AppContext } from "./context.js";
import { translator } from "./i18n.js";
import { spatialAudio } from "./spatial-audio.js";
import { unlockAllFeaturesLabel } from "./onboarding-state.js";
import {
  SHELL_DOCK_ICON_SIZE,
  SHELL_MENU_ICON,
  SHELL_POPOVER_ICON_SIZE,
  SHELL_POPOVER_SECONDARY_ITEMS,
  SHELL_PRIMARY_DOCK_ITEMS,
  SHELL_SECONDARY_ROUTE_SET,
  resolveDockRouteLabel,
  resolvePracticeMoreLabel,
  usePetAttentionCount,
} from "./shell/dock-config.js";

const PRIMARY_SPATIAL_TABS = SHELL_PRIMARY_DOCK_ITEMS;

const MenuIcon = SHELL_MENU_ICON;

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
  const petAttention = usePetAttentionCount();
  const widgetRef = useRef<HTMLElement>(null);
  const menuId = useId();
  const menuLabel = locale === "vi" ? "Điều hướng không gian" : locale === "zh" ? "空间导航" : "Spatial navigation";
  const practiceMoreLabel = resolvePracticeMoreLabel(locale);
  const normalizedPage =
    !page || page === "dashboard"
      ? "home"
      : page === "study" || page === "study-plan" || page === "daily-study-plan"
        ? "srs"
        : page;
  const isMyDocsRoute =
    typeof location !== "undefined" &&
    (location.hash === "#library/my-docs" || location.hash === "#library?tab=my-docs");
  const secondaryActive = SHELL_SECONDARY_ROUTE_SET.has(normalizedPage);
  const isHomeRoute = normalizedPage === "home";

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
      className={["celestial-moon-widget", !isHomeRoute ? "is-subroute" : "", isOpen ? "open" : ""].filter(Boolean).join(" ")}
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
          <span className="moon-menu-title">{practiceMoreLabel}</span>
          <button
            type="button"
            className="moon-menu-close-btn"
            onClick={closeMenu}
            aria-label={locale === "vi" ? "Đóng menu" : locale === "zh" ? "关闭菜单" : "Close menu"}
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="moon-menu-items">
          {SHELL_POPOVER_SECONDARY_ITEMS
            .filter(
              ([route]) =>
                !(
                  app?.beginnerDisclosureActive &&
                  (route === "rankings" || route === "exams" || route === "mock-exams")
                ),
            )
            .map(([route, labelKey, Icon]) => {
            const isActive =
              route === "library/my-docs"
                ? isMyDocsRoute
                : route === "library"
                  ? normalizedPage === "library" && !isMyDocsRoute
                  : normalizedPage === route ||
                    (route === "exams" && normalizedPage === "mock-exams") ||
                    (route === "mock-exams" && normalizedPage === "exams");
            const textLabel = resolveDockRouteLabel(route, labelKey, locale, t);
            const RenderedIcon = route === "pet" ? PawPrint : Icon;
            return (
              <button
                key={route}
                type="button"
                className={`moon-nav-item ${isActive ? "active" : ""}`}
                data-route={route}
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
                  <RenderedIcon size={SHELL_POPOVER_ICON_SIZE} weight={isActive ? "fill" : "bold"} aria-hidden="true" />
                </span>
                <span
                  className="moon-item-label"
                  style={isActive ? { paddingRight: "14px", overflow: "hidden", textOverflow: "ellipsis" } : undefined}
                >
                  {textLabel}
                </span>
                {route === "pet" && petAttention > 0 && (
                  <span className="dock-attention-dot" data-testid="spatial-pet-attention" aria-hidden="true" />
                )}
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
                <SquaresFour size={SHELL_POPOVER_ICON_SIZE} weight={page === "admin" ? "fill" : "bold"} aria-hidden="true" />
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
              <MagnifyingGlass size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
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
                <Sparkle size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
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
                <SignOut size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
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
              <SignIn size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
              <span>{t("login")}</span>
            </button>
          )}
        </div>
      </div>

      <div
        className="spatial-control-pill"
        data-testid="spatial-control-pill"
        aria-label={menuLabel}
      >
        {PRIMARY_SPATIAL_TABS.map(([route, labelKey, Icon]) => {
          const isActive = normalizedPage === route;
          const label = resolveDockRouteLabel(route, labelKey, locale, t);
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
              <Icon size={SHELL_DOCK_ICON_SIZE} weight={isActive ? "fill" : "bold"} aria-hidden="true" />
              {route === "pet" && petAttention > 0 && (
                <span className="dock-attention-dot" data-testid="spatial-pet-attention" aria-hidden="true" />
              )}
              <span className="spatial-dock-label">{label}</span>
            </button>
          );
        })}
        <span className="spatial-dock-divider" aria-hidden="true" />
        <button
          type="button"
          className={`celestial-moon-button ${secondaryActive || isOpen ? "active" : ""}`}
          data-testid="spatial-practice-more-btn"
          onClick={() => {
            spatialAudio.playClickSound();
            setIsOpen(!isOpen);
          }}
          aria-expanded={isOpen}
          aria-controls={menuId}
          aria-label={practiceMoreLabel}
          title={practiceMoreLabel}
        >
          <MenuIcon size={SHELL_DOCK_ICON_SIZE} weight={isOpen ? "fill" : "bold"} aria-hidden="true" />
          {petAttention > 0 && (
            <span className="dock-attention-dot" data-testid="spatial-more-pet-attention" aria-hidden="true" />
          )}
          <span>{practiceMoreLabel}</span>
        </button>
      </div>
    </nav>
  );
}
