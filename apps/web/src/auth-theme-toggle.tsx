import React from "react";
import type { Locale, ThemeMode } from "../../../packages/contracts/index.js";
import { coreTranslator } from "./core-i18n.js";
import { CoreIcon } from "./core-icons.js";
import { resolveLampDarkActive } from "./theme.js";

export const GUEST_LANDING_ROUTE = "courses" as const;

export function AuthThemeToggle({
  locale,
  mode,
  onChange,
  disabled,
}: {
  locale: Locale;
  mode: ThemeMode;
  onChange: (value: "light" | "dark") => void | Promise<void>;
  disabled?: boolean;
}) {
  const t = coreTranslator(locale);
  const isDark = resolveLampDarkActive(mode);
  const label = isDark ? t("switchToLightMode") : t("switchToDarkMode");

  return (
    <button
      type="button"
      className="header-icon-btn auth-theme-toggle-btn"
      data-testid="auth-theme-toggle"
      data-theme-icon={isDark ? "moon" : "sun"}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      disabled={disabled}
      onClick={() => void onChange(isDark ? "light" : "dark")}
    >
      <CoreIcon name={isDark ? "moon" : "sun"} size={18} aria-hidden="true" />
    </button>
  );
}
