import React, { useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  VOICE_PROFILES,
  readSavedVoiceProfiles,
  saveVoiceProfiles,
  type SavedVoiceProfiles,
} from "../../../packages/contracts/voice-profiles.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AppIcon } from "./app-icons.js";

function voiceCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "区域口音语音包偏好",
      subtitle: "自选英式/美式/澳式英语与大陆/台湾华语朗读口音",
      enLabel: "英语口音",
      zhLabel: "汉语口音",
      preview: "试听",
      saved: "已保存",
    };
  }
  if (locale === "en") {
    return {
      title: "Regional Voice Accent Profiles",
      subtitle: "Choose preferred English (US/UK/AU) and Mandarin (CN/TW) speech synthesis accents",
      enLabel: "English Accent",
      zhLabel: "Chinese Accent",
      preview: "Test",
      saved: "Saved",
    };
  }
  return {
    title: "Tùy Chọn Giọng Đọc Vùng Miền",
    subtitle: "Chọn giọng Anh (Mỹ/Anh/Úc) và Quan thoại (Đại lục/Đài Loan) cho bài đọc & hội thoại",
    enLabel: "Giọng Tiếng Anh",
    zhLabel: "Giọng Tiếng Trung",
    preview: "Nghe thử",
    saved: "Đã lưu",
  };
}

export interface VoiceProfilePickerProps {
  locale?: Locale;
  onChange?: (profiles: SavedVoiceProfiles) => void;
}

export function VoiceProfilePicker({
  locale = "vi",
  onChange,
}: VoiceProfilePickerProps) {
  const copy = voiceCopy(locale);
  const [profiles, setProfiles] = useState<SavedVoiceProfiles>(() => readSavedVoiceProfiles());
  const [savedFlag, setSavedFlag] = useState(false);

  const enProfiles = VOICE_PROFILES.filter((p) => p.baseLanguage === "en");
  const zhProfiles = VOICE_PROFILES.filter((p) => p.baseLanguage === "zh");

  function updateProfiles(patch: Partial<SavedVoiceProfiles>) {
    const next = saveVoiceProfiles({ ...profiles, ...patch });
    setProfiles(next);
    setSavedFlag(true);
    onChange?.(next);
  }

  return (
    <section
      className="card"
      data-testid="voice-profile-picker"
      data-liquid-glass="card"
      style={{
        display: "grid",
        gap: "12px",
        padding: "16px",
        borderRadius: "var(--radius, 16px)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--ink)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: "10px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(96, 165, 250, 0.14)",
              color: "#60A5FA",
            }}
          >
            <AppIcon name="volume" tone="sapphire" size={17} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "0.96rem", fontWeight: 700 }}>{copy.title}</h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "var(--muted)" }}>{copy.subtitle}</p>
          </div>
        </div>
        {savedFlag && (
          <span style={{ fontSize: "0.78rem", color: "#10B981", fontWeight: 600 }}>{copy.saved}</span>
        )}
      </div>

      <div style={{ display: "grid", gap: "10px", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <div style={{ display: "grid", gap: "6px" }}>
          <label style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{copy.enLabel}</label>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {enProfiles.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={profiles.en === p.id}
                onClick={() => updateProfiles({ en: p.id as SavedVoiceProfiles["en"] })}
                style={{
                  minHeight: 36,
                  padding: "4px 10px",
                  borderRadius: "9px",
                  border: "1px solid var(--border)",
                  background: profiles.en === p.id ? "rgba(96, 165, 250, 0.2)" : "transparent",
                  color: "var(--ink)",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                }}
              >
                {p.label[locale]} ({p.id})
              </button>
            ))}
            <button
              type="button"
              onClick={() => playDialogueSpeech("Good morning! Let's practice pronunciation together.", profiles.en)}
              style={{ minHeight: 36, padding: "4px 10px", borderRadius: "9px", border: "1px solid var(--border)", cursor: "pointer" }}
            >
              {copy.preview}
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gap: "6px" }}>
          <label style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{copy.zhLabel}</label>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {zhProfiles.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={profiles.zh === p.id}
                onClick={() => updateProfiles({ zh: p.id as SavedVoiceProfiles["zh"] })}
                style={{
                  minHeight: 36,
                  padding: "4px 10px",
                  borderRadius: "9px",
                  border: "1px solid var(--border)",
                  background: profiles.zh === p.id ? "rgba(225, 29, 72, 0.2)" : "transparent",
                  color: "var(--ink)",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                }}
              >
                {p.label[locale]} ({p.id})
              </button>
            ))}
            <button
              type="button"
              onClick={() => playDialogueSpeech("你好，很高兴和你一起练习发音。", profiles.zh)}
              style={{ minHeight: 36, padding: "4px 10px", borderRadius: "9px", border: "1px solid var(--border)", cursor: "pointer" }}
            >
              {copy.preview}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
