import React from "react";
import type { Locale, ThemeMode } from "../../../packages/contracts/index.js";
import { translator } from "./i18n.js";

function SunIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block", pointerEvents: "none" }}
    >
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block", pointerEvents: "none" }}
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function MonitorIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block", pointerEvents: "none" }}
    >
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

export function ThemePicker({
  locale,
  mode,
  onChange,
  disabled,
}: {
  locale: Locale;
  mode: ThemeMode;
  onChange: (value: ThemeMode) => void | Promise<void>;
  disabled?: boolean;
}) {
  const t = translator(locale);

  return (
    <div
      className="theme-picker-segmented"
      data-theme-picker
      role="group"
      aria-label={t("appearance")}
      aria-busy={disabled}
      title={t("appearance")}
    >
      <button
        type="button"
        className={`theme-segment-btn ${mode === "light" ? "active" : ""}`}
        onClick={() => void onChange("light")}
        disabled={disabled}
        title={t("themeLight")}
        aria-label={t("themeLight")}
        aria-pressed={mode === "light"}
        data-theme-option="light"
      >
        <SunIcon />
      </button>
      <button
        type="button"
        className={`theme-segment-btn ${mode === "dark" ? "active" : ""}`}
        onClick={() => void onChange("dark")}
        disabled={disabled}
        title={t("themeDark")}
        aria-label={t("themeDark")}
        aria-pressed={mode === "dark"}
        data-theme-option="dark"
      >
        <MoonIcon />
      </button>
      <button
        type="button"
        className={`theme-segment-btn ${mode === "system" ? "active" : ""}`}
        onClick={() => void onChange("system")}
        disabled={disabled}
        title={t("themeSystem")}
        aria-label={t("themeSystem")}
        aria-pressed={mode === "system"}
        data-theme-option="system"
      >
        <MonitorIcon />
      </button>
    </div>
  );
}
