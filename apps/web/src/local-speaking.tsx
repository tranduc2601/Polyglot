import { useEffect, useRef, useState } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { recordingCopy } from "./recording-copy.js";
import type { SpeakingFeedback } from "../../../packages/contracts/speaking-feedback.js";
import {
  RecordingFeedback,
  SpeakingResult,
  SpeakingPreparation,
} from "./speaking-feedback.js";
import { api, ApiError } from "./api.js";
import { readSpeakingHistory, isExamContext } from './speaking-history-policy.js';
import { errorMessage } from '../../../packages/contracts/errors.js';
import {
  deleteLocalRecording,
  listLocalRecordings,
  saveLocalRecording,
  RecordingStorageError,
  LOCAL_RECORDING_LIMITS,
  type LocalRecording,
} from "./local-recordings.js";
type Stage = "idle" | "starting" | "recording" | "saving";
export function LocalSpeaking({
  lesson,
  taskId,
  onTranscript,
  explanation,
}: {
  lesson: Lesson;
  taskId: string;
  explanation?: string;
  onTranscript?: (value: string) => void;
}) {
  const { user, isGuest, locale, t } = useApp(),
    copy = recordingCopy(locale);
  const scope = {
    owner: user.id,
    lessonId: lesson.id,
    version: lesson.version,
    taskId,
  };
  const supported =
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined";
  const modeKey = `polyglot.speaking-mode.${JSON.stringify([user.id, lesson.audioLocale])}`;
  const [practiceMode, setPracticeMode] = useState<"free" | "sample">(() => {
      try {
        return localStorage.getItem(modeKey) === "sample" ? "sample" : "free";
      } catch {
        return "free";
      }
    }),
    [sampleIndex, setSampleIndex] = useState(0);
  const [consent, setConsent] = useState(false),
    [feedback, setFeedback] = useState<SpeakingFeedback[]>([]),
    [feedbackFailed, setFeedbackFailed] = useState(false),
    [feedbackBlocked, setFeedbackBlocked] = useState(false),
    [recognitionAvailable, setRecognitionAvailable] = useState(false),
    [recognitionProvider, setRecognitionProvider] = useState<
      "local" | "openai" | null
    >(null),
    [stage, setStage] = useState<Stage>("idle"),
    [seconds, setSeconds] = useState(0),
    [micLevel, setMicLevel] = useState(0),
    [clips, setClips] = useState<LocalRecording[]>([]),
    [pending, setPending] = useState<LocalRecording | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const alive = useRef(true),
    active = useRef(false),
    recorder = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    discard = useRef(false),
    audioContextRef = useRef<AudioContext | null>(null),
    analyserRef = useRef<AnalyserNode | null>(null),
    animFrameRef = useRef<number | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    ticker = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const feedbackController = useRef<AbortController | null>(null);
  async function loadFeedback(signal: AbortSignal) {
    setFeedbackFailed(false);
    if (isExamContext()) {
      setFeedbackBlocked(true);
      setFeedback([]);
      return;
    }
    try {
      const result = await readSpeakingHistory(<T,>(path:string)=>api<T>(path,'GET',undefined,signal),
        `/tutor/speaking/history?lessonId=${encodeURIComponent(lesson.id)}&lessonVersion=${lesson.version}&taskId=${encodeURIComponent(taskId)}`);
      if(!alive.current||signal.aborted)return;
      setFeedbackBlocked(result.blocked);
      if(result.blocked){setFeedback([]);return;}
      const data=result.items;
      if (
        !Array.isArray(data) ||
        data.some(
          (item) =>
            !item ||
            typeof item.transcript !== "string" ||
            !item.feedback ||
            item.lessonId !== lesson.id ||
            item.lessonVersion !== lesson.version ||
            item.taskId !== taskId,
        )
      )
        throw new Error("Invalid speaking history");
      if (alive.current && !signal.aborted) setFeedback(data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.code === 'EXAM_NO_HINTS')) {
        if (alive.current && !signal.aborted) {
          setFeedbackBlocked(true);
          setFeedback([]);
        }
        return;
      }
      if (alive.current && !signal.aborted) setFeedbackFailed(true);
    }
  }
  async function refresh() {
    setLoading(true);
    try {
      const items = await listLocalRecordings(scope);
      if (alive.current) setClips(items);
    } catch {
      if (alive.current) setError(copy.failed);
    } finally {
      if (alive.current) setLoading(false);
    }
  }
  function release() {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        void audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setMicLevel(0);
    const current = recorder.current;
    recorder.current = null;
    if (current) {
      current.onstop = null;
      current.onerror = null;
      current.ondataavailable = null;
      if (current.state !== "inactive") current.stop();
    }
    clearTimeout(timer.current);
    clearInterval(ticker.current);
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }
  useEffect(() => {
    alive.current = true;
    void refresh();
    if (isGuest) {
      return () => {
        alive.current = false;
        discard.current = true;
        release();
      };
    }
    const controller = new AbortController();
    feedbackController.current = controller;
    void api<{
      speech: {
        recognitionAvailable?: boolean;
        recognitionProvider?: "local" | "openai" | null;
      };
    }>("/capabilities", "GET", undefined, controller.signal)
      .then((data) => {
        if (alive.current) {
          setRecognitionAvailable(!!data.speech.recognitionAvailable);
          setRecognitionProvider(data.speech.recognitionProvider ?? null);
        }
      })
      .catch(() => {});
    void loadFeedback(controller.signal);
    return () => {
      alive.current = false;
      discard.current = true;
      controller.abort();
      feedbackController.current?.abort();
      release();
    };
  }, []);
  async function keep(clip: LocalRecording) {
    setStage("saving");
    setPending(clip);
    setError("");
    try {
      await saveLocalRecording(clip);
      if (alive.current) {
        setPending(null);
        await refresh();
      }
    } catch (e) {
      if (alive.current)
        setError(
          e instanceof RecordingStorageError
            ? e.code === "QUOTA"
              ? copy.quota
              : copy.tooLarge
            : copy.storage,
        );
    } finally {
      if (alive.current) {
        active.current = false;
        setStage("idle");
      }
    }
  }
  async function start() {
    if (!consent || !supported || active.current || pending) return;
    active.current = true;
    setStage("starting");
    setError("");
    discard.current = false;
    setSeconds(0);
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      if (!alive.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      let startLiveMeter: (() => void) | null = null;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") {
            await ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaStreamSource(media);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          audioContextRef.current = ctx;
          analyserRef.current = analyser;
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          let lastLevelEmit = 0;
          let lastLevelValue = -1;
          const updateLevel = (now: number) => {
            if (!alive.current || recorder.current?.state !== "recording") return;
            if (now - lastLevelEmit >= 80) {
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i]!;
              }
              const avg = sum / (dataArray.length || 1);
              const nextLevel = Math.min(100, Math.round((avg / 128) * 100));
              if (Math.abs(nextLevel - lastLevelValue) >= 3 || (nextLevel === 0 && lastLevelValue !== 0)) {
                lastLevelValue = nextLevel;
                setMicLevel(nextLevel);
              }
              lastLevelEmit = now;
            }
            animFrameRef.current = requestAnimationFrame(updateLevel);
          };
          startLiveMeter = () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
            animFrameRef.current = requestAnimationFrame(updateLevel);
          };
        }
      } catch {}
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const current = new MediaRecorder(media, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 64000,
      });
      recorder.current = current;
      const chunks: Blob[] = [];
      let bytes = 0;
      const began = performance.now();
      current.ondataavailable = (event) => {
        if (!alive.current || recorder.current !== current) return;
        if (event.data.size) {
          chunks.push(event.data);
          bytes += event.data.size;
          if (
            bytes > LOCAL_RECORDING_LIMITS.clipBytes &&
            current.state === "recording"
          )
            current.stop();
        }
      };
      current.onerror = () => {
        if (!alive.current || recorder.current !== current) return;
        discard.current = true;
        release();
        if (alive.current) {
          active.current = false;
          setStage("idle");
          setError(copy.unavailable);
        }
      };
      current.onstop = () => {
        if (recorder.current !== current) return;
        release();
        if (!alive.current || discard.current) {
          if (alive.current) {
            active.current = false;
            setStage("idle");
          }
          return;
        }
        const clip: LocalRecording = {
          ...scope,
          practiceMode,
          sampleIndex,
          id: crypto.randomUUID(),
          blob: new Blob(chunks, {
            type: current.mimeType || mimeType || "audio/webm",
          }),
          durationSeconds: (performance.now() - began) / 1000,
          createdAt: new Date().toISOString(),
        };
        void keep(clip);
      };
      current.start(250);
      setStage("recording");
      startLiveMeter?.();
      timer.current = setTimeout(() => {
        if (recorder.current === current && current.state === "recording")
          current.stop();
      }, LOCAL_RECORDING_LIMITS.seconds * 1000);
      ticker.current = setInterval(() => {
        if (alive.current && recorder.current === current)
          setSeconds(Math.floor((performance.now() - began) / 1000));
      }, 250);
    } catch (err) {
      release();
      if (alive.current) {
        active.current = false;
        setStage("idle");
        const errName = err instanceof DOMException ? err.name : "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          setError(copy.micDenied);
        } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          setError(copy.micNotFound);
        } else if (errName === "NotReadableError" || errName === "TrackStartError") {
          setError(copy.micInUse);
        } else {
          setError(copy.unavailable);
        }
      }
    }
  }
  const [links, setLinks] = useState<
    { clip: LocalRecording; url: string; unsaved: boolean }[]
  >([]);
  useEffect(() => {
    const next = [
      ...(pending ? [{ clip: pending, unsaved: true }] : []),
      ...clips.map((clip) => ({ clip, unsaved: false })),
    ].map((entry) => ({ ...entry, url: URL.createObjectURL(entry.clip.blob) }));
    setLinks(next);
    return () => next.forEach((entry) => URL.revokeObjectURL(entry.url));
  }, [clips, pending]);
  return (
    <section className="local-recordings" aria-label={copy.title}>
      <div className="local-recordings-header">
        <h3>{copy.title}</h3>
      </div>
      <SpeakingPreparation
        lesson={lesson}
        taskId={taskId}
        mode={practiceMode}
        sampleIndex={sampleIndex}
        disabled={stage !== "idle"}
        onMode={(mode) => {
          setPracticeMode(mode);
          try {
            localStorage.setItem(modeKey, mode);
          } catch {}
        }}
        onSample={setSampleIndex}
      />
      {!supported && <p className="unsupported-alert">{copy.unsupported}</p>}
      <label className="record-consent">
        <input
          type="checkbox"
          checked={consent}
          disabled={stage !== "idle"}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>{copy.consent}</span>
      </label>

      {/* Microphone Live Meter (Cyan/Amber) & Timer */}
      {stage === "recording" && (
        <div className="mic-meter-live-card" aria-label="Microphone volume meter">
          <div className="mic-meter-header">
            <span className="mic-live-indicator">
              <span className="mic-pulse-dot" />
              <span className="mic-live-label">{copy.recording}</span>
            </span>
            <span className="mic-level-pct">{micLevel}%</span>
          </div>
          <div className="mic-visualizer-wave">
            {[0.4, 0.7, 1.1, 0.8, 1.4, 1.2, 0.6, 1.3, 0.9, 0.5].map((scale, i) => {
              const h = Math.min(100, Math.max(15, Math.round(micLevel * scale)));
              return (
                <span
                  key={i}
                  className="mic-spectrum-bar"
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>
          <div className="mic-meter-track">
            <div
              className="mic-meter-bar"
              style={{ width: `${Math.max(6, micLevel)}%` }}
            />
          </div>
        </div>
      )}

      <div className="action-row">
        <button
          type="button"
          disabled={
            !supported || !consent || stage !== "idle" || loading || !!pending
          }
          onClick={() => void start()}
        >
          {stage === "starting" ? copy.preparing : copy.start}
        </button>
        {stage === "recording" && (
          <>
            <output role="timer" aria-live="off" aria-label={copy.timer}>
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </output>
            <button
              type="button"
              onClick={() => {
                if (recorder.current?.state === "recording")
                  recorder.current.stop();
              }}
            >
              {copy.stop}
            </button>
            <button
              type="button"
              onClick={() => {
                discard.current = true;
                if (recorder.current?.state === "recording")
                  recorder.current.stop();
              }}
            >
              {copy.discard}
            </button>
          </>
        )}
      </div>
      {supported && !consent && stage === "idle" && (
        <p className="field-hint" role="note">
          {copy.consentHint}
        </p>
      )}
      {stage === "saving" && <p role="status">{copy.saving}</p>}
      {error && <p role="alert">{error}</p>}
      {(feedbackBlocked || isExamContext()) && (
        <p role="status" className="exam-no-hints-status">
          {errorMessage('EXAM_NO_HINTS', locale)}
        </p>
      )}
      {feedbackFailed && (
        <p role="alert">
          {copy.feedbackFailure}{" "}
          <button
            type="button"
            onClick={() => {
              feedbackController.current?.abort();
              const controller = new AbortController();
              feedbackController.current = controller;
              void loadFeedback(controller.signal);
            }}
          >
            {copy.feedbackRetry}
          </button>
        </p>
      )}
      {pending && (
        <p>
          {copy.retained}{" "}
          <button
            type="button"
            disabled={stage !== "idle"}
            onClick={() => {
              if (active.current) return;
              active.current = true;
              void keep(pending);
            }}
          >
            {copy.retry}
          </button>
        </p>
      )}
      {!loading && !links.length && <p>{copy.empty}</p>}
      {links.map(({ clip, url, unsaved }) => (
        <article key={clip.id}>
          <p>
            {unsaved ? copy.retained : copy.saved} ·{" "}
            <time dateTime={clip.createdAt}>
              {new Date(clip.createdAt).toLocaleString(locale)}
            </time>{" "}
            · {Math.round(clip.durationSeconds)}s
          </p>
          <audio src={url} controls preload="metadata" />
          {(recognitionAvailable ||
            feedback.some((item) => item.clipId === clip.id)) && (
            <RecordingFeedback
              clip={clip}
              lesson={lesson}
              taskId={taskId}
              processor={recognitionProvider ?? undefined}
              results={feedback.filter((item) => item.clipId === clip.id)}
              explanation={explanation}
              onTranscript={onTranscript}
              onResult={(result) =>
                setFeedback((items) => [
                  result,
                  ...items.filter(
                    (item) => item.requestId !== result.requestId,
                  ),
                ])
              }
            />
          )}
          <div className="action-row">
            <a
              href={url}
              download={`${lesson.id}-v${lesson.version}-${clip.id}.${clip.blob.type.includes("mp4") ? "mp4" : clip.blob.type.includes("ogg") ? "ogg" : "webm"}`}
            >
              {copy.download}
            </a>
            <button
              type="button"
              disabled={stage !== "idle"}
              onClick={() => {
                if (unsaved) {
                  setPending(null);
                  setError("");
                  return;
                }
                setError("");
                void deleteLocalRecording(user.id, clip.id)
                  .then(() => {
                    if (alive.current) void refresh();
                  })
                  .catch(() => {
                    if (alive.current) setError(copy.failed);
                  });
              }}
            >
              {copy.remove}
            </button>
          </div>
        </article>
      ))}
      {feedback
        .filter((item) => !links.some((link) => link.clip.id === item.clipId))
        .map((item) => (
          <details key={item.requestId}>
            <summary>{new Date(item.createdAt).toLocaleString(locale)}</summary>
            <SpeakingResult
              result={item}
              explanation={explanation}
              lesson={lesson}
              taskId={taskId}
              onTranscript={onTranscript}
            />
          </details>
        ))}
      {error && !pending && stage === "idle" && (
        <button
          type="button"
          onClick={() => {
            setError("");
            void refresh();
          }}
        >
          {t("retry")}
        </button>
      )}
    </section>
  );
}
