import { useEffect, useRef, useState } from "react";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert } from "./ui.js";
export async function pcmWav(blob: Blob, startSeconds = 0) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    if (
      decoded.duration > 181 ||
      startSeconds < 0 ||
      startSeconds >= decoded.duration
    )
      throw new Error("Choose a shorter recording segment");
    const duration = Math.min(30, decoded.duration - startSeconds);
    const offline = new OfflineAudioContext(
        1,
        Math.floor(duration * 16000),
        16000,
      ),
      source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0, startSeconds, duration);
    const buffer = await offline.startRendering(),
      samples = buffer.getChannelData(0),
      bytes = new ArrayBuffer(44 + samples.length * 2),
      view = new DataView(bytes);
    const write = (at: number, value: string) => {
      for (let i = 0; i < value.length; i++)
        view.setUint8(at + i, value.charCodeAt(i));
    };
    write(0, "RIFF");
    view.setUint32(4, bytes.byteLength - 8, true);
    write(8, "WAVE");
    write(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true);
    view.setUint32(28, 32000, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, "data");
    view.setUint32(40, samples.length * 2, true);
    samples.forEach((sample, i) =>
      view.setInt16(
        44 + i * 2,
        Math.max(-1, Math.min(1, sample)) * 32767,
        true,
      ),
    );
    let binary = "";
    for (const byte of new Uint8Array(bytes))
      binary += String.fromCharCode(byte);
    return btoa(binary);
  } finally {
    await context.close();
  }
}
export function SpeechPractice({ lessonId }: { lessonId: string }) {
  const { t, isGuest } = useApp();
  const capabilities = useData<{ speech: { available: boolean } }>(
    isGuest ? "" : "/capabilities",
  );
  const [consent, setConsent] = useState(false),
    [recording, setRecording] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [score, setScore] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    mounted = useRef(true);
  const starting = useRef(false);
  useEffect(
    () => () => {
      mounted.current = false;
      clearTimeout(timer.current);
      if (recorder.current?.state === "recording") {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      stream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  async function start() {
    if (
      !consent ||
      !capabilities.data?.speech?.available ||
      starting.current ||
      recording ||
      busy
    )
      return;
    starting.current = true;
    setBusy(true);
    setError("");
    setScore(null);
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      if (!mounted.current) {
        acquired.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = acquired;
      const chunks: Blob[] = [];
      recorder.current = new MediaRecorder(stream.current);
      recorder.current.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.current.onstop = () => {
        clearTimeout(timer.current);
        stream.current?.getTracks().forEach((track) => track.stop());
        if (!mounted.current) return;
        setRecording(false);
        setBusy(true);
        pcmWav(new Blob(chunks, { type: recorder.current?.mimeType }))
          .then((wav) => {
            if (!mounted.current) throw new Error("Recording cancelled");
            return api<{ score: number }>(`/tutor/pronunciation`, "POST", {
              lessonId,
              wav,
              consent: true,
            });
          })
          .then((result) => {
            if (mounted.current) setScore(result.score);
          })
          .catch((e) => {
            if (mounted.current) setError(e);
          })
          .finally(() => {
            if (mounted.current) setBusy(false);
          });
      };
      recorder.current.start();
      setRecording(true);
      timer.current = setTimeout(() => {
        if (recorder.current?.state === "recording") recorder.current.stop();
      }, 30000);
    } catch (e) {
      stream.current?.getTracks().forEach((track) => track.stop());
      if (mounted.current) setError(e as Error);
    } finally {
      starting.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  if (!capabilities.data?.speech?.available && !capabilities.error) return null;
  return (
    <div className="speech-practice">
      <h3>{t("spoken")}</h3>
      {capabilities.data?.speech?.available ? (
        <>
          <label className="check-label">
            <input
              type="checkbox"
              checked={consent}
              disabled={recording || busy}
              onChange={(event) => setConsent(event.target.checked)}
            />
            {t("audioConsent")}
          </label>
          <button
            disabled={!consent || busy}
            onClick={() => {
              if (recording) recorder.current?.stop();
              else void start();
            }}
          >
            {busy
              ? t("loading")
              : t(recording ? "stopRecording" : "recordVoice")}
          </button>
          <small>{t("recordLimit")}</small>
          {score !== null && (
            <>
              <h2>{score}%</h2>
              <p>{t("speechCalibration")}</p>
            </>
          )}
        </>
      ) : capabilities.error ? (
        <Alert>{capabilities.error}</Alert>
      ) : (
        <p className="muted">{t("speechUnavailable")}</p>
      )}
      <Alert>{error}</Alert>
    </div>
  );
}
