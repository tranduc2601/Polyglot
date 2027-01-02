import React, { useId, useState } from "react";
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
  const enGroupLabelId = useId();
  const zhGroupLabelId = useId();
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
      className="voice-profile-section"
      data-testid="voice-profile-picker"
      style={{
        display: "grid",
        gap: "12px",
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

      <div className="voice-profile-grid">
        <div className="voice-profile-column">
          <span id={enGroupLabelId} className="voice-group-label">{copy.enLabel}</span>
          <div role="group" aria-labelledby={enGroupLabelId} className="voice-profile-chips">
            {enProfiles.map((p) => (
              <button
                key={p.id}
                type="button"
                data-voice-id={p.id}
                aria-pressed={profiles.en === p.id}
                onClick={() => updateProfiles({ en: p.id as SavedVoiceProfiles["en"] })}
                className={`studio-chip ${profiles.en === p.id ? "is-active" : ""}`}
              >
                {p.label[locale]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="voice-preview-btn"
            onClick={() => playDialogueSpeech("Good morning! Let's practice pronunciation together.", profiles.en)}
          >
            <AppIcon name="volume" size={14} />
            <span>{copy.preview}</span>
          </button>
        </div>

        <div className="voice-profile-column">
          <span id={zhGroupLabelId} className="voice-group-label">{copy.zhLabel}</span>
          <div role="group" aria-labelledby={zhGroupLabelId} className="voice-profile-chips">
            {zhProfiles.map((p) => (
              <button
                key={p.id}
                type="button"
                data-voice-id={p.id}
                aria-pressed={profiles.zh === p.id}
                onClick={() => updateProfiles({ zh: p.id as SavedVoiceProfiles["zh"] })}
                className={`studio-chip ${profiles.zh === p.id ? "is-active" : ""}`}
              >
                {p.label[locale]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="voice-preview-btn"
            onClick={() => playDialogueSpeech("你好，很高兴和你一起练习发音。", profiles.zh)}
          >
            <AppIcon name="volume" size={14} />
            <span>{copy.preview}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
