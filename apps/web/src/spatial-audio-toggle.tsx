import React, { useState, useContext, useEffect } from "react";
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
  const presentationMode = propMode ?? app?.presentationMode ?? "basic";
  const locale = propLocale ?? app?.locale ?? "vi";
  const [muted, setMuted] = useState(() => spatialAudio.isMuted());
  useEffect(() => {
    const refresh = () => setMuted(spatialAudio.isMuted());
    window.addEventListener("polyglot:spatial-audio", refresh);
    return () => window.removeEventListener("polyglot:spatial-audio", refresh);
  }, []);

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
      ? `Bật/Tắt âm học và vi xúc giác 3D (${muted ? "Âm tắt" : "Đang bật"})`
      : locale === "zh"
        ? `开启/关闭 3D 触觉与物理音效（${muted ? "静音" : "触感音"}）`
        : `Toggle 3D spatial haptics and acoustic feedback (${muted ? "Muted" : "Haptics"})`;

  return (
    <button
      type="button"
      className={`spatial-audio-btn picker-control header-icon-btn ${muted ? "muted" : "active"}`}
      onClick={toggle}
      aria-label={label}
      aria-pressed={!muted}
      title={title}
    >
      {muted ? (
        <SpeakerSlash size={18} weight="bold" className="picker-icon" aria-hidden="true" />
      ) : (
        <SpeakerHigh size={18} weight="bold" className="picker-icon" aria-hidden="true" />
      )}
    </button>
  );
}
