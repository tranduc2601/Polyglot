import React from "react";
import type { Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { translator } from "./i18n.js";
import { Sparkle, Cube } from "@phosphor-icons/react";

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
  const t = translator(locale);
  const isCinematic = mode === "cinematic";

  return (
    <label className="presentation-picker picker-control" aria-busy={disabled}>
      <span className="picker-label">
        {isCinematic ? (
          <Sparkle size={14} weight="fill" className="picker-icon text-cyan" />
        ) : (
          <Cube size={14} weight="bold" className="picker-icon" />
        )}
        <span className="picker-text">{t("presentation")}</span>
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
  );
}
