import React from "react";
import { Monitor, Moon, Sun } from "./shell/phosphor-types.js";
import type { Locale, ThemeMode } from "../../../packages/contracts/index.js";
import { translator } from "./i18n.js";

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
        <Sun size={18} weight="bold" aria-hidden="true" />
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
        <Moon size={18} weight="bold" aria-hidden="true" />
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
        <Monitor size={18} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}
