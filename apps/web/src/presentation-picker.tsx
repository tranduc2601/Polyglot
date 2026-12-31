import React from "react";
import type { Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { coreTranslator } from "./core-i18n.js";
import { CoreIcon } from "./core-icons.js";

export function PresentationPicker({
  locale,
  mode,
  onChange,
  disabled,
  iconOnly = false,
}: {
  locale: Locale;
  mode: PresentationMode;
  onChange: (value: PresentationMode) => void | Promise<void>;
  disabled?: boolean;
  iconOnly?: boolean;
}) {
  const isCinematic = mode === "cinematic";
  const nextMode: PresentationMode = isCinematic ? "basic" : "cinematic";
  const t = coreTranslator(locale);

  const basicOptionText =
    locale === "vi"
      ? "2D Cơ bản"
      : locale === "zh"
        ? "2D 基础"
        : "2D Basic";

  const cinematicOptionText =
    locale === "vi"
      ? "3D Không gian"
      : locale === "zh"
        ? "3D 空间"
        : "3D Spatial";

  const currentOptionText = isCinematic ? cinematicOptionText : basicOptionText;
  const nextOptionText = isCinematic ? basicOptionText : cinematicOptionText;
  const ariaLabel = `${t("presentation")}: ${currentOptionText}`;
  const tooltip =
    locale === "vi"
      ? `${currentOptionText} — Nhấn để chuyển sang ${nextOptionText}`
      : locale === "zh"
        ? `${currentOptionText} — 点击切换至 ${nextOptionText}`
        : `${currentOptionText} — Click to switch to ${nextOptionText}`;

  return (
    <button
      type="button"
      data-presentation-picker
      data-presentation-value={mode}
      className={`presentation-picker picker-control ${isCinematic ? "active-cinematic" : "active-basic"} ${iconOnly ? "header-icon-btn" : "presentation-toggle-pill"}`.trim()}
      aria-label={ariaLabel}
      aria-pressed={isCinematic}
      aria-busy={disabled}
      title={tooltip}
      disabled={disabled}
      onClick={() => void onChange(nextMode)}
    >
      <CoreIcon
        name="cube"
        size={18}
        className="picker-icon"
        aria-hidden="true"
      />
      {!iconOnly && (
        <span className="presentation-toggle-text">{currentOptionText}</span>
      )}
    </button>
  );
}
