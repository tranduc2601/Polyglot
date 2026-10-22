import React from "react";
import type { Locale, ThemeMode } from "../../../packages/contracts/index.js";
import { translator } from "./i18n.js";
import { Sun, Moon, Desktop } from "@phosphor-icons/react";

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
  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Desktop;

  return (
    <label className="theme-picker picker-control" aria-busy={disabled}>
      <span className="picker-label">
        <Icon size={14} weight="bold" className="picker-icon" />
        <span className="picker-text">{t("appearance")}</span>
      </span>
      <select
        data-theme-picker
        aria-label={t("appearance")}
        value={mode}
        disabled={disabled}
        onChange={(event) => void onChange(event.target.value as ThemeMode)}
      >
        <option value="light">{t("themeLight")}</option>
        <option value="dark">{t("themeDark")}</option>
        <option value="system">{t("themeSystem")}</option>
      </select>
    </label>
  );
}
