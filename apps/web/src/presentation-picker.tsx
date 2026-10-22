import React from "react";
import type { Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { translator } from "./i18n.js";
import { Sparkle, Cube } from "@phosphor-icons/react";

export function PresentationPicker({
  locale,
  mode,
  onChange,
  disabled,
  compact = false,
}: {
  locale: Locale;
  mode: PresentationMode;
  onChange: (value: PresentationMode) => void | Promise<void>;
  disabled?: boolean;
  compact?: boolean;
}) {
  const t = translator(locale);
  const isCinematic = mode === "cinematic";

  return (
    <div
      className={`presentation-picker-container ${compact ? "compact" : ""}`}
      aria-busy={disabled}
    >
      <label className="presentation-picker">
        <span className="picker-label">
          {isCinematic ? <Sparkle size={14} weight="fill" /> : <Cube size={14} weight="bold" />}
          {t("presentation")}
        </span>
        <select
          data-presentation-picker
          aria-label={t("presentation")}
          value={mode}
          disabled={disabled}
          onChange={(event) =>
            void onChange(event.target.value as PresentationMode)
          }
        >
          <option value="basic">{t("presentationBasic")}</option>
          <option value="cinematic">{t("presentationCinematic")}</option>
        </select>
      </label>

      {/* Tactile quick-toggle pill for direct visual feedback */}
      <div className="presentation-toggle-pills" role="radiogroup" aria-label={t("presentation")}>
        <button
          type="button"
          role="radio"
          aria-checked={mode === "basic"}
          className={`pill-btn ${mode === "basic" ? "active" : ""}`}
          disabled={disabled}
          onClick={() => void onChange("basic")}
          title={t("presentationBasic")}
        >
          <span>{locale === "vi" ? "Tối giản" : locale === "zh" ? "极简" : "Basic"}</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={mode === "cinematic"}
          className={`pill-btn pill-3d ${mode === "cinematic" ? "active" : ""}`}
          disabled={disabled}
          onClick={() => void onChange("cinematic")}
          title={t("presentationCinematic")}
        >
          <Sparkle size={12} weight={mode === "cinematic" ? "fill" : "regular"} />
          <span>{locale === "vi" ? "3D Không gian" : locale === "zh" ? "3D空间" : "Cinematic 3D"}</span>
        </button>
      </div>
    </div>
  );
}
