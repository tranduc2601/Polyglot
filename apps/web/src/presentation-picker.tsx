import React from "react";
import type { Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { translator } from "./i18n.js";

function SparkleIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="picker-icon text-amber"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block", pointerEvents: "none" }}
    >
      <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
    </svg>
  );
}

function CubeIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="picker-icon text-cyan"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block", pointerEvents: "none" }}
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

export function PresentationPicker({
  locale,
  mode,
  onChange,
  disabled,
}: {
  locale: Locale;
  mode: PresentationMode;
  onChange: (value: PresentationMode) => void | Promise<void>;
  disabled?: boolean;
}) {
  const isCinematic = mode === "cinematic";
  const t = translator(locale);

  const basicOptionText =
    locale === "vi"
      ? "Cơ bản (Simple)"
      : locale === "zh"
        ? "基础模式 (Simple)"
        : "Simple";

  const cinematicOptionText =
    locale === "vi"
      ? "Không gian 3D (Earth)"
      : locale === "zh"
        ? "3D 空间 (Earth)"
        : "Earth (3D)";

  const ariaLabel = t("presentation");

  return (
    <label
      className={`presentation-picker picker-control ${isCinematic ? "active-cinematic" : "active-basic"}`}
      aria-busy={disabled}
      title={ariaLabel}
    >
      <span className="picker-label" aria-hidden="true">
        <span className={`pill-dot ${isCinematic ? "dot-amber" : "dot-cyan"}`} />
        {isCinematic ? <SparkleIcon /> : <CubeIcon />}
      </span>
      <select
        data-presentation-picker
        aria-label={ariaLabel}
        value={mode}
        disabled={disabled}
        onChange={(event) =>
          void onChange(event.target.value as PresentationMode)
        }
      >
        <option value="basic">{basicOptionText}</option>
        <option value="cinematic">{cinematicOptionText}</option>
      </select>
    </label>
  );
}
