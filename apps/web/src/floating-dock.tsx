import React, { useContext, useEffect, useId, useRef, useState } from "react";
import {
  BookOpen,
  ClockCounterClockwise,
  DotsThreeOutline,
  FolderOpen,
  Gear,
  House,
  MagnifyingGlass,
  PawPrint,
  PencilLine,
  SignOut,
  Sparkle,
  SquaresFour,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react";
import type { Locale, User } from "../../../packages/contracts/index.js";
import { AppIcon } from "./app-icons.js";
import { AppContext } from "./context.js";
import { translator, type CopyKey } from "./i18n.js";
import { unlockAllFeaturesLabel } from "./onboarding-state.js";

const PRIMARY_ITEMS: [string, CopyKey, typeof House][] = [
  ["home", "home", House],
  ["courses", "courses", BookOpen],
  ["pet", "pet", PawPrint],
  ["workshop", "games", PencilLine],
  ["library", "library", FolderOpen],
];

const SECONDARY_ITEMS: [string, CopyKey, typeof House][] = [
  ["practice", "practice", UsersThree],
  ["history", "history", ClockCounterClockwise],
  ["rankings", "ranking", Trophy],
  ["settings", "settings", Gear],
];

const SECONDARY_ROUTE_SET = new Set(["practice", "history", "rankings", "settings", "admin"]);

export interface FloatingGlassDockProps {
  page: string;
  go: (route: string) => void;
  user: User;
  onLogout: () => void;
  locale: Locale;
  onOpenLookup: () => void;
}

export function FloatingGlassDock({
  page,
  go,
  user,
  onLogout,
  locale,
  onOpenLookup,
}: FloatingGlassDockProps) {
  const appContext = useContext(AppContext);
  const beginnerOnly = Boolean(appContext?.beginnerDisclosureActive);
  const visibleSecondaryItems = beginnerOnly
    ? SECONDARY_ITEMS.filter(
        ([route]) => route !== "rankings" && route !== "mock-exams",
      )
    : SECONDARY_ITEMS;
  const t = translator(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const dockRef = useRef<HTMLElement>(null);
  const popoverId = useId();
  const normalizedPage = page === "dashboard" ? "home" : page;
  const secondaryActive = SECONDARY_ROUTE_SET.has(normalizedPage);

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
  const moreLabel =
    locale === "vi" ? "Thêm" : locale === "zh" ? "更多" : "More";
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
              <AppIcon name="close" size={15} />
            </button>
          </div>

          <div className="basic-popover-grid">
            {visibleSecondaryItems.map(([route, labelKey, Icon]) => {
              const active = normalizedPage === route;
              const text = t(labelKey);
              return (
                <button
                  key={route}
                  type="button"
                  className={`basic-popover-item ${active ? "active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    closeMenu();
                    go(route);
                  }}
                >
                  <Icon size={17} weight={active ? "fill" : "bold"} aria-hidden="true" />
                  <span>{text}</span>
                </button>
              );
            })}
            {user.role !== "learner" && (
              <button
                type="button"
                className={`basic-popover-item ${normalizedPage === "admin" ? "active" : ""}`}
                aria-current={normalizedPage === "admin" ? "page" : undefined}
                onClick={() => {
                  closeMenu();
                  go("admin");
                }}
              >
                <SquaresFour size={17} weight={normalizedPage === "admin" ? "fill" : "bold"} aria-hidden="true" />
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
              <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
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
                <Sparkle size={17} weight="bold" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="basic-popover-logout"
              data-testid="dock-logout-trigger"
              onClick={() => {
                closeMenu();
                onLogout();
              }}
              aria-label={t("logout")}
              title={t("logout")}
            >
              <SignOut size={17} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="basic-floating-dock-pill">
        {PRIMARY_ITEMS.map(([route, labelKey, Icon]) => {
          const active = normalizedPage === route;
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
              className={`basic-dock-item ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              title={label}
              onClick={() => {
                closeMenu();
                go(route);
              }}
            >
              <Icon size={18} weight={active ? "fill" : "bold"} aria-hidden="true" />
              <span className="basic-dock-label">{label}</span>
            </button>
          );
        })}

        <span className="basic-dock-divider" aria-hidden="true" />

        <button
          type="button"
          className={`basic-dock-item basic-dock-more-btn ${secondaryActive || menuOpen ? "active" : ""}`}
          aria-expanded={menuOpen}
          aria-controls={popoverId}
          aria-label={moreLabel}
          title={moreLabel}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <DotsThreeOutline size={18} weight={menuOpen ? "fill" : "bold"} aria-hidden="true" />
          <span className="basic-dock-label">{moreLabel}</span>
        </button>
      </div>
    </nav>
  );
}
