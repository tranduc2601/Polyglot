import React from "react";
import {
  House,
  BookOpen,
  UsersThree,
  PencilLine,
  FolderOpen,
  ClockCounterClockwise,
  Trophy,
  Gear,
  SquaresFour,
  SignOut,
} from "@phosphor-icons/react";
import type { User } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { spatialAudio } from "./spatial-audio.js";
import type { CopyKey } from "./i18n.js";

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

export interface SpatialDockProps {
  page?: string;
  go: (route: string) => void;
  user: User;
  onLogout: () => void;
}

export function SpatialDock({ page, go, user, onLogout }: SpatialDockProps) {
  const { t, presentationMode } = useApp();

  if (presentationMode !== "cinematic") return null;

  return (
    <nav className="spatial-dock" aria-label="3D Spatial Navigation Dock">
      <div className="spatial-dock-glass">
        <button
          type="button"
          className="spatial-dock-brand"
          onClick={() => {
            spatialAudio.playClickSound();
            go("home");
          }}
          title="Polyglot 3D Space"
          aria-label="Polyglot 3D Home"
        >
          <span className="spatial-brand-glyph">🪐</span>
        </button>

        <div className="spatial-dock-separator" />

        <div className="spatial-dock-items" role="menubar">
          {navigation.map(([route, labelKey, Icon]) => {
            const isActive = page === route;
            const textLabel = t(labelKey);
            return (
              <button
                key={route}
                type="button"
                role="menuitem"
                className={`spatial-dock-btn ${isActive ? "active" : ""}`}
                onClick={() => {
                  spatialAudio.playClickSound();
                  go(route);
                }}
                title={textLabel}
                aria-label={textLabel}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon
                  size={20}
                  weight={isActive ? "fill" : "bold"}
                  className="spatial-dock-icon"
                />
                <span className="spatial-dock-tooltip">{textLabel}</span>
                {isActive && <span className="spatial-dock-active-glow" />}
              </button>
            );
          })}

          {user.role !== "learner" && (
            <button
              type="button"
              role="menuitem"
              className={`spatial-dock-btn ${page === "admin" ? "active" : ""}`}
              onClick={() => {
                spatialAudio.playClickSound();
                go("admin");
              }}
              title={t("admin")}
              aria-label={t("admin")}
              aria-current={page === "admin" ? "page" : undefined}
            >
              <SquaresFour
                size={20}
                weight={page === "admin" ? "fill" : "bold"}
                className="spatial-dock-icon"
              />
              <span className="spatial-dock-tooltip">{t("admin")}</span>
              {page === "admin" && <span className="spatial-dock-active-glow" />}
            </button>
          )}
        </div>

        <div className="spatial-dock-separator" />

        <div className="spatial-dock-profile">
          <div
            className="spatial-dock-avatar"
            title={`${user.name} (${user.role})`}
            aria-label={`${user.name} (${user.role})`}
          >
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <button
            type="button"
            className="spatial-dock-btn spatial-dock-logout"
            onClick={() => {
              spatialAudio.playClickSound();
              onLogout();
            }}
            title={t("logout")}
            aria-label={t("logout")}
          >
            <SignOut size={18} weight="bold" />
            <span className="spatial-dock-tooltip">{t("logout")}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
