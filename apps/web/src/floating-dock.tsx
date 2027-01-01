import React, { useContext, useEffect, useId, useRef, useState } from "react";
import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/dist/icons/MagnifyingGlass";
import { SignOutIcon as SignOut } from "@phosphor-icons/react/dist/icons/SignOut";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import { SquaresFourIcon as SquaresFour } from "@phosphor-icons/react/dist/icons/SquaresFour";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import type { Locale, User } from "../../../packages/contracts/index.js";
import { AppContext } from "./context.js";
import { translator } from "./i18n.js";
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

const MenuIcon = SHELL_MENU_ICON;

export interface FloatingGlassDockProps {
  page: string;
  go: (route: string) => void;
  user: User;
  isGuest?: boolean;
  onLogout: () => void;
  onOpenAuth?: () => void;
  locale: Locale;
  onOpenLookup: () => void;
}

export function FloatingGlassDock({
  page,
  go,
  user,
  isGuest = false,
  onLogout,
  onOpenAuth,
  locale,
  onOpenLookup,
}: FloatingGlassDockProps) {
  const appContext = useContext(AppContext);
  const beginnerOnly = Boolean(appContext?.beginnerDisclosureActive);
  const visibleSecondaryItems = beginnerOnly
    ? SHELL_POPOVER_SECONDARY_ITEMS.filter(
        ([route]) => route !== "rankings" && route !== "exams" && route !== "mock-exams",
      )
    : SHELL_POPOVER_SECONDARY_ITEMS;
  const t = translator(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const dockRef = useRef<HTMLElement>(null);
  const popoverId = useId();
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
  const petAttention = usePetAttentionCount();

  const closeMenu = () => {
    setMenuOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        dockRef.current?.querySelector<HTMLButtonElement>(".basic-dock-more-btn")?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const dockLabel =
    locale === "vi" ? "Thanh điều hướng nổi" : locale === "zh" ? "悬浮导航栏" : "Floating navigation bar";
  const moreLabel = resolvePracticeMoreLabel(locale);
  const lookupLabel =
    locale === "vi" ? "Tra cứu nhanh (Ctrl+K)" : locale === "zh" ? "快捷搜索 (Ctrl+K)" : "Quick lookup (Ctrl+K)";

  return (
    <nav
      ref={dockRef}
      className={`basic-floating-dock ${menuOpen ? "is-menu-open" : ""}`}
      data-testid="basic-floating-dock"
      aria-label={dockLabel}
    >
      {menuOpen && (
        <div
          id={popoverId}
          className="basic-floating-popover"
          role="dialog"
          aria-label={moreLabel}
        >
          <div className="basic-popover-head">
            <div className="basic-popover-user">
              <div className="avatar" aria-hidden="true">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="basic-popover-user-meta">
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
            </div>
            <button
              type="button"
              className="basic-popover-close"
              onClick={closeMenu}
              aria-label={locale === "vi" ? "Đóng menu" : locale === "zh" ? "关闭菜单" : "Close menu"}
            >
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>

          <div className="basic-popover-grid">
            {visibleSecondaryItems.map(([route, labelKey, Icon]) => {
              const active =
                route === "library/my-docs"
                  ? isMyDocsRoute
                  : route === "library"
                    ? normalizedPage === "library" && !isMyDocsRoute
                    : normalizedPage === route ||
                      (route === "exams" && normalizedPage === "mock-exams") ||
                      (route === "mock-exams" && normalizedPage === "exams");
              const text = resolveDockRouteLabel(route, labelKey, locale, t);
              return (
                <button
                  key={route}
                  type="button"
                  className={`basic-popover-item ${active ? "active" : ""}`}
                  data-route={route}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    closeMenu();
                    go(route);
                  }}
                >
                  <Icon size={SHELL_POPOVER_ICON_SIZE} weight={active ? "fill" : "bold"} aria-hidden="true" />
                  <span>{text}</span>
                  {route === "pet" && petAttention > 0 && (
                    <span className="dock-attention-dot" data-testid="dock-pet-attention" aria-hidden="true" />
                  )}
                </button>
              );
            })}
            {user.role !== "learner" && appContext?.adminNetworkAllowed !== false && (
              <button
                type="button"
                className={`basic-popover-item ${normalizedPage === "admin" ? "active" : ""}`}
                aria-current={normalizedPage === "admin" ? "page" : undefined}
                onClick={() => {
                  closeMenu();
                  go("admin");
                }}
              >
                <SquaresFour size={SHELL_POPOVER_ICON_SIZE} weight={normalizedPage === "admin" ? "fill" : "bold"} aria-hidden="true" />
                <span>{t("admin")}</span>
              </button>
            )}
          </div>

          <div className="basic-popover-footer">
            <button
              type="button"
              className="basic-popover-utility"
              data-testid="dock-lookup-trigger"
              onClick={() => {
                closeMenu();
                onOpenLookup();
              }}
              aria-label={lookupLabel}
              title={lookupLabel}
            >
              <MagnifyingGlass size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
            </button>
            {beginnerOnly && appContext?.changeOnboardingMode && (
              <button
                type="button"
                className="basic-popover-utility"
                data-testid="dock-unlock-all-btn"
                onClick={() => {
                  closeMenu();
                  appContext.changeOnboardingMode?.("standard");
                }}
                aria-label={unlockAllFeaturesLabel(locale)}
                title={unlockAllFeaturesLabel(locale)}
              >
                <Sparkle size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="basic-popover-logout"
              data-testid={isGuest ? "dock-signin-trigger" : "dock-logout-trigger"}
              onClick={() => {
                closeMenu();
                if (isGuest) {
                  onOpenAuth?.();
                } else {
                  onLogout();
                }
              }}
              aria-label={isGuest ? t("login") : t("logout")}
              title={isGuest ? t("login") : t("logout")}
            >
              <SignOut size={SHELL_POPOVER_ICON_SIZE} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="basic-floating-dock-pill">
        {SHELL_PRIMARY_DOCK_ITEMS.map(([route, labelKey, Icon]) => {
          const active = normalizedPage === route;
          const label = resolveDockRouteLabel(route, labelKey, locale, t);
          return (
            <button
              key={route}
              type="button"
              className={active ? "basic-dock-item active" : "basic-dock-item"}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              title={label}
              onClick={() => {
                closeMenu();
                go(route);
              }}
            >
              <Icon size={SHELL_DOCK_ICON_SIZE} weight={active ? "fill" : "bold"} aria-hidden="true" />
              {route === "pet" && petAttention > 0 && (
                <span className="dock-attention-dot" data-testid="dock-pet-attention" aria-hidden="true" />
              )}
              <span className="basic-dock-label">{label}</span>
            </button>
          );
        })}

        <span className="basic-dock-divider" aria-hidden="true" />

        <button
          type="button"
          className={`basic-dock-item basic-dock-more-btn ${secondaryActive || menuOpen ? "active" : ""}`}
          data-testid="dock-practice-more-btn"
          aria-expanded={menuOpen}
          aria-controls={popoverId}
          aria-label={moreLabel}
          title={moreLabel}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <MenuIcon size={SHELL_DOCK_ICON_SIZE} weight={menuOpen ? "fill" : "bold"} aria-hidden="true" />
          {petAttention > 0 && (
            <span className="dock-attention-dot" data-testid="dock-more-pet-attention" aria-hidden="true" />
          )}
          <span className="basic-dock-label">{moreLabel}</span>
        </button>
      </div>
    </nav>
  );
}
