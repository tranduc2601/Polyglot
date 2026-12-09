import React, { useRef, useState, useEffect } from "react";
import { AppIcon } from "./app-icons.js";
import type { AssessmentPassage } from "../../../packages/contracts/index.js";

const PlayIcon = ({ size = 16 }: { size?: number }) => <AppIcon name="play" size={size} />;
const PauseIcon = ({ size = 16 }: { size?: number }) => <AppIcon name="pause" size={size} />;
const ArrowCounterClockwiseIcon = ({ size = 14 }: { size?: number }) => <AppIcon name="rotate-ccw" size={size} />;
const SpeakerHighIcon = ({ size = 15, color }: { size?: number; color?: string }) => <AppIcon name="volume" size={size} color={color} />;

export function readingParagraphs(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(
      /\s+(?=[\p{L}][\p{L}\p{M}'’-]{0,24}(?: [\p{L}][\p{L}\p{M}'’-]{0,20})?[:：]\s*\S)/gu,
      "\n",
    )
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function AssessmentPassageView({
  passage,
  readingLabel,
  listeningLabel,
}: {
  passage?: AssessmentPassage;
  readingLabel: string;
  listeningLabel: string;
}) {
  const listening = passage?.kind === "listening";
  const label = listening ? listeningLabel : readingLabel;
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [passage?.audio?.sha256]);

  function togglePlay() {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      void audioRef.current.play();
      setIsPlaying(true);
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }

  function restart() {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    void audioRef.current.play();
    setIsPlaying(true);
  }

  const formatSecs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <section className="card assessment-reading" aria-label={label}>
      <h2>{label}</h2>
      {listening && passage?.audio ? (
        <div className="liquid-glass-audio-player">
          <div className="audio-player-status-bar">
            <span className="audio-status-pill">
              <SpeakerHighIcon size={14} color="#38BDF8" />
              <span>Bài nghe kiểm tra đầu vào</span>
            </span>
            <span className="audio-time-counter">
              {formatSecs(currentTime)} / {formatSecs(duration || 0)}
            </span>
          </div>

          <div className="audio-player-controls-row">
            <button
              type="button"
              className="audio-play-toggle-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? "Tạm dừng" : "Phát âm thanh"}
            >
              {isPlaying ? (
                <PauseIcon size={18} />
              ) : (
                <PlayIcon size={18} />
              )}
            </button>

            <div className="audio-progress-bar-slot">
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = val;
                  setCurrentTime(val);
                }}
                className="audio-timeline-slider"
              />
            </div>

            <button
              type="button"
              className="audio-restart-btn"
              onClick={restart}
              title="Nghe lại từ đầu"
              aria-label="Nghe lại từ đầu"
            >
              <ArrowCounterClockwiseIcon size={16} />
            </button>
          </div>

          <p className="audio-listening-hint">
            Lắng nghe kỹ đoạn âm thanh và chọn đáp án chính xác ở cột câu hỏi bên phải.
          </p>

          {/* Standard HTML5 audio element preserved for tests and native audio */}
          <audio
            ref={audioRef}
            key={passage.audio.sha256}
            controls
            preload="none"
            src={passage.audio.src}
            aria-label={label}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onEnded={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            style={{ width: "100%", maxWidth: "100%", marginTop: "12px" }}
          />
        </div>
      ) : (
        <div
          className="assessment-passage-body"
          lang={passage?.audioLocale}
          style={{ minWidth: 0 }}
        >
          {readingParagraphs(passage?.text ?? "").map((line, index) => (
            <p className="target-text" key={index}>
              {line}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

