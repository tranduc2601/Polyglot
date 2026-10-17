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
    <label className="theme-picker" aria-busy={disabled}>
      <span>{t("appearance")}</span>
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
