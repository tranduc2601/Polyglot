import React, { useState, useContext } from "react";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import type { Locale, PresentationMode } from "../../../packages/contracts/index.js";
import { spatialAudio } from "./spatial-audio.js";
import { AppContext } from "./context.js";

export function SpatialAudioToggle({
  presentationMode: propMode,
  locale: propLocale,
}: {
  presentationMode?: PresentationMode;
  locale?: Locale;
} = {}) {
  const app = useContext(AppContext);
  const presentationMode = propMode ?? app?.presentationMode ?? "cinematic";
  const locale = propLocale ?? app?.locale ?? "vi";
  const [muted, setMuted] = useState(() => spatialAudio.isMuted());

  if (presentationMode !== "cinematic") return null;

  const toggle = () => {
    const next = spatialAudio.toggleMuted();
    setMuted(next);
    if (!next) {
      spatialAudio.playClickSound();
    }
  };

  const label =
    locale === "vi"
      ? muted
        ? "Âm tắt"
        : "Haptics"
      : locale === "zh"
        ? muted
          ? "静音"
          : "触感音"
        : muted
          ? "Muted"
          : "Haptics";

  const title =
    locale === "vi"
      ? "Bật/Tắt âm học và vi xúc giác 3D (Web Audio)"
      : locale === "zh"
        ? "开启/关闭 3D 触觉与物理音效"
        : "Toggle 3D spatial haptics and acoustic feedback";

  return (
    <button
      type="button"
      className={`spatial-audio-btn picker-control ${muted ? "muted" : "active"}`}
      onClick={toggle}
      aria-label={label}
      title={title}
    >
      <span className="picker-label">
        {muted ? (
          <SpeakerSlash size={15} weight="bold" className="picker-icon" color="#94a3b8" />
        ) : (
          <SpeakerHigh size={15} weight="bold" className="picker-icon" color="#38bdf8" />
        )}
        <span className="picker-text">{label}</span>
      </span>
    </button>
  );
}
