import React, { useRef, useState, useEffect } from "react";
import type { AssessmentPassage } from "../../../packages/contracts/index.js";

function PlayIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
      <path d="M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65A16,16,0,0,1,64,216.13V39.87a16,16,0,0,1,24.32-13.52L232.4,114.49A15.74,15.74,0,0,1,240,128Z" />
    </svg>
  );
}

function PauseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
      <path d="M216,48V208a16,16,0,0,1-16,16H160a16,16,0,0,1-16-16V48a16,16,0,0,1,16-16h40A16,16,0,0,1,216,48ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Z" />
    </svg>
  );
}

function ArrowCounterClockwiseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
      <path d="M224,128A96,96,0,0,1,60.8,195.92a8,8,0,0,1,11.32-11.31A80,80,0,1,0,71.43,71.42L98.34,98.34A8,8,0,0,1,92.69,112H24a8,8,0,0,1-8-8V35.31a8,8,0,0,1,13.66-5.65L57.26,57.25A96,96,0,0,1,224,128Z" />
    </svg>
  );
}

function SpeakerHighIcon({ size = 15, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M160,32V224a8,8,0,0,1-12.91,6.31L77.25,176H32a16,16,0,0,1-16-16V96A16,16,0,0,1,32,80H77.25l69.84-54.31A8,8,0,0,1,160,32Zm37.66,45.66a8,8,0,0,0-11.32,11.31,56,56,0,0,1,0,79.2,8,8,0,0,0,11.32,11.32,72,72,0,0,0,0-101.83Zm22.62-22.63a8,8,0,0,0-11.31,11.32,88,88,0,0,1,0,124.45,8,8,0,0,0,11.31,11.31,104,104,0,0,0,0-147.08Z" />
    </svg>
  );
}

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

