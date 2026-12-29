import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  activeAudioToken,
  type AudioAsset,
} from "../../../packages/contracts/audio.js";
import {
  analyzeWordLevelPacingAndPitch,
  type WordPacingPitchResult,
} from "../../../packages/contracts/alignment-pacing.js";
import {
  CHINESE_TONE_TEMPLATES,
  ENGLISH_INTONATION_TEMPLATES,
  VIETNAMESE_TONE_TEMPLATES,
  compareToneContours,
  extractPitchContour,
  normalizeToChaoScale,
  shadowingCopy,
  type ToneComparisonResult,
} from "../../../packages/contracts/pitch-tracker.js";
import {
  lookupAudioSample,
  lookupCompressedAudioVariant,
  readVerifiedAudioAsset,
  resolveAudioAsset,
  textDigest,
} from "./audio-data.js";
import type {
  PitchWorkerRequest,
  PitchWorkerResponse,
} from "./pitch-analysis-worker.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AppIcon } from "./app-icons.js";

function runLocalPitchAnalysis(
  pcm: Float32Array,
  sampleRate: number,
  targetPoints: readonly number[],
  verifiedAsset: AudioAsset | null,
): {
  comparison: ToneComparisonResult;
  pacingResult: WordPacingPitchResult | null;
} {
  const contour = extractPitchContour(pcm, sampleRate);
  const chao = normalizeToChaoScale(contour);
  const comparison = compareToneContours(chao, targetPoints);
  const pacingResult = verifiedAsset?.alignment
    ? analyzeWordLevelPacingAndPitch({
        pcm,
        sampleRate,
        text: verifiedAsset.text,
        alignment: verifiedAsset.alignment,
        targetContourPoints: targetPoints,
        precomputedContour: contour,
      })
    : null;
  return { comparison, pacingResult };
}

export interface ShadowingPhrasePreset {
  id: string;
  language: "zh" | "en" | "vi";
  text: string;
  romanization: string;
  meaning: Record<Locale, string>;
  templatePoints: readonly number[];
  templateLabel: Record<Locale, string>;
}

const PRESETS: readonly ShadowingPhrasePreset[] = [
  {
    id: "zh-ma1",
    language: "zh",
    text: "妈 (mā) — Thanh 1 ngang cao",
    romanization: "mā [55]",
    meaning: { vi: "mẹ (Thanh 1: giữ đều cao)", en: "mother (Tone 1: flat high)", zh: "妈妈（第一声 55）" },
    templatePoints: CHINESE_TONE_TEMPLATES[1].points,
    templateLabel: CHINESE_TONE_TEMPLATES[1].label,
  },
  {
    id: "zh-ma2",
    language: "zh",
    text: "麻 (má) — Thanh 2 đi lên",
    romanization: "má [35]",
    meaning: { vi: "vừng / tê (Thanh 2: hỏi lên)", en: "hemp (Tone 2: rising)", zh: "芝麻（第二声 35）" },
    templatePoints: CHINESE_TONE_TEMPLATES[2].points,
    templateLabel: CHINESE_TONE_TEMPLATES[2].label,
  },
  {
    id: "zh-ma3",
    language: "zh",
    text: "马 (mǎ) — Thanh 3 xuống rồi lên",
    romanization: "mǎ [214]",
    meaning: { vi: "ngựa (Thanh 3: trũng sâu rồi vút)", en: "horse (Tone 3: dipping)", zh: "马匹（第三声 214）" },
    templatePoints: CHINESE_TONE_TEMPLATES[3].points,
    templateLabel: CHINESE_TONE_TEMPLATES[3].label,
  },
  {
    id: "zh-ma4",
    language: "zh",
    text: "骂 (mà) — Thanh 4 giáng mạnh",
    romanization: "mà [51]",
    meaning: { vi: "mắng (Thanh 4: rơi dứt khoát)", en: "scold (Tone 4: sharp fall)", zh: "责骂（第四声 51）" },
    templatePoints: CHINESE_TONE_TEMPLATES[4].points,
    templateLabel: CHINESE_TONE_TEMPLATES[4].label,
  },
  {
    id: "en-fall",
    language: "en",
    text: "We shipped the release on schedule.",
    romanization: "Statement Fall",
    meaning: { vi: "Câu trần thuật xuống giọng ở cuối", en: "Statement falling pitch contour", zh: "陈述句句末降调" },
    templatePoints: ENGLISH_INTONATION_TEMPLATES.statement_fall.points,
    templateLabel: ENGLISH_INTONATION_TEMPLATES.statement_fall.label,
  },
  {
    id: "en-rise",
    language: "en",
    text: "Did you activate your campus card?",
    romanization: "Yes/No Rise",
    meaning: { vi: "Câu hỏi Yes/No lên giọng cuối câu", en: "Yes/No question rising contour", zh: "一般疑问句句末升调" },
    templatePoints: ENGLISH_INTONATION_TEMPLATES.yes_no_rise.points,
    templateLabel: ENGLISH_INTONATION_TEMPLATES.yes_no_rise.label,
  },
  {
    id: "vi-ngang",
    language: "vi",
    text: "ma — Thanh ngang bằng đều",
    romanization: "ma [33]",
    meaning: { vi: "ma (thanh ngang: giữ đều giọng)", en: "ghost (ngang tone: mid level)", zh: "鬼（平声中平）" },
    templatePoints: VIETNAMESE_TONE_TEMPLATES.ngang.points,
    templateLabel: VIETNAMESE_TONE_TEMPLATES.ngang.label,
  },
  {
    id: "vi-huyen",
    language: "vi",
    text: "mà — Thanh huyền xuống nhẹ",
    romanization: "mà [21]",
    meaning: { vi: "mà (thanh huyền: hạ giọng êm)", en: "but/which (huyền tone: low falling)", zh: "而（玄声低降）" },
    templatePoints: VIETNAMESE_TONE_TEMPLATES.huyen.points,
    templateLabel: VIETNAMESE_TONE_TEMPLATES.huyen.label,
  },
  {
    id: "vi-sac",
    language: "vi",
    text: "má — Thanh sắc vút cao",
    romanization: "má [35]",
    meaning: { vi: "má (thanh sắc: đi lên cao dứt)", en: "cheek/mom (sắc tone: high rising)", zh: "母亲/脸颊（锐声高升）" },
    templatePoints: VIETNAMESE_TONE_TEMPLATES.sac.points,
    templateLabel: VIETNAMESE_TONE_TEMPLATES.sac.label,
  },
  {
    id: "vi-hoi",
    language: "vi",
    text: "mả — Thanh hỏi trũng nhẹ",
    romanization: "mả [313]",
    meaning: { vi: "mả (thanh hỏi: hạ thấp rồi hồi nhẹ)", en: "tomb (hỏi tone: dipping-rising)", zh: "坟墓（问声曲折）" },
    templatePoints: VIETNAMESE_TONE_TEMPLATES.hoi.points,
    templateLabel: VIETNAMESE_TONE_TEMPLATES.hoi.label,
  },
  {
    id: "vi-nga",
    language: "vi",
    text: "mã — Thanh ngã ngắt cổ họng",
    romanization: "mã [325]",
    meaning: { vi: "mã (thanh ngã: ngắt giữa rồi vút cao)", en: "horse/code (ngã tone: creaky rising)", zh: "马/编码（跌声喉塞升）" },
    templatePoints: VIETNAMESE_TONE_TEMPLATES.nga.points,
    templateLabel: VIETNAMESE_TONE_TEMPLATES.nga.label,
  },
  {
    id: "vi-nang",
    language: "vi",
    text: "mạ — Thanh nặng dứt thấp",
    romanization: "mạ [21ʔ]",
    meaning: { vi: "mạ (thanh nặng: rơi thấp dứt gọn)", en: "rice seedling (nặng tone: low glottal)", zh: "秧苗（重声低短促）" },
    templatePoints: VIETNAMESE_TONE_TEMPLATES.nang.points,
    templateLabel: VIETNAMESE_TONE_TEMPLATES.nang.label,
  },
];

export interface ShadowingStudioProps {
  locale?: Locale;
  language?: "zh" | "en" | "vi";
  initialText?: string;
  lessonText?: string;
  audioLocale?: string;
}

export function ShadowingStudio({
  locale = "vi",
  language = "zh",
  initialText,
  lessonText,
  audioLocale,
}: ShadowingStudioProps) {
  const copy = shadowingCopy(locale);
  const filteredPresets = useMemo(
    () => PRESETS.filter((p) => p.language === language),
    [language],
  );
  const [selectedId, setSelectedId] = useState(
    () => filteredPresets[0]?.id ?? PRESETS[0]!.id,
  );
  const activePreset = useMemo(
    () => filteredPresets.find((p) => p.id === selectedId) ?? filteredPresets[0] ?? PRESETS[0]!,
    [filteredPresets, selectedId],
  );

  const [rate, setRate] = useState<number>(0.75);
  const [loopAb, setLoopAb] = useState(false);
  const loopAbRef = useRef(loopAb);
  loopAbRef.current = loopAb;
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState("");
  const [comparison, setComparison] = useState<ToneComparisonResult | null>(null);
  const [useLessonSource, setUseLessonSource] = useState<boolean>(
    () => Boolean(lessonText?.trim()),
  );
  const [verifiedAsset, setVerifiedAsset] = useState<AudioAsset | null>(null);
  const [verifiedAudioUrl, setVerifiedAudioUrl] = useState<string>("");
  const [activeTokenIndex, setActiveTokenIndex] = useState<number>(-1);
  const [pacingResult, setPacingResult] = useState<WordPacingPitchResult | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const loopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const sampleRateRef = useRef<number>(24000);
  const workerRef = useRef<Worker | null>(null);
  const analysisSeqRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    analysisSeqRef.current += 1;
    setSelectedId(filteredPresets[0]?.id ?? PRESETS[0]!.id);
    setComparison(null);
    setPacingResult(null);
  }, [filteredPresets]);

  useEffect(() => {
    setUseLessonSource(Boolean(lessonText?.trim()));
  }, [lessonText]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      analysisSeqRef.current += 1;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      workerRef.current?.terminate();
      workerRef.current = null;
      cancelSpeechRef.current?.();
      if (loopTimerRef.current) clearTimeout(loopTimerRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      pcmChunksRef.current = [];
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const normalizedLessonText = lessonText?.trim() || "";
  const spokenPhrase =
    useLessonSource && normalizedLessonText
      ? normalizedLessonText
      : initialText?.trim() || activePreset.text.split(" — ")[0]!;
  const effectiveAudioLocale =
    audioLocale || (language === "zh" ? "zh-CN" : language === "vi" ? "vi-VN" : "en-US");

  useEffect(() => {
    let active = true;
    const ac = new AbortController();
    let createdObjectUrl = "";

    async function resolveSample() {
      if (!spokenPhrase || typeof fetch !== "function" || typeof crypto === "undefined") {
        setVerifiedAsset(null);
        setVerifiedAudioUrl("");
        setActiveTokenIndex(-1);
        return;
      }
      try {
        const cleanPhrase = spokenPhrase.normalize("NFC").trim();
        const [digest, sample] = await Promise.all([
          textDigest(cleanPhrase),
          lookupAudioSample(cleanPhrase, effectiveAudioLocale, ac.signal),
        ]);
        if (!active) return;
        if (!sample) {
          setVerifiedAsset(null);
          setVerifiedAudioUrl("");
          setActiveTokenIndex(-1);
          return;
        }
        const [resolved, compressedManifest] = await Promise.all([
          resolveAudioAsset(sample, digest, ac.signal),
          lookupCompressedAudioVariant(sample.src, ac.signal),
        ]);
        const verified = await readVerifiedAudioAsset(
          resolved,
          compressedManifest,
          ac.signal,
        );
        if (!active) return;
        createdObjectUrl = URL.createObjectURL(verified.blob);
        setVerifiedAsset(resolved);
        setVerifiedAudioUrl(createdObjectUrl);
        setActiveTokenIndex(-1);
      } catch {
        if (active) {
          setVerifiedAsset(null);
          setVerifiedAudioUrl("");
          setActiveTokenIndex(-1);
        }
      }
    }

    void resolveSample();
    return () => {
      active = false;
      ac.abort();
      if (createdObjectUrl) URL.revokeObjectURL(createdObjectUrl);
    };
  }, [spokenPhrase, effectiveAudioLocale]);

  function handlePlayModel() {
    cancelSpeechRef.current?.();
    if (loopTimerRef.current) clearTimeout(loopTimerRef.current);

    if (verifiedAudioUrl && audioElRef.current) {
      const el = audioElRef.current;
      el.pause();
      el.currentTime = 0;
      el.playbackRate = rate;
      setActiveTokenIndex(0);
      void el.play().catch(() => {
        // Browser autoplay/media fallback to synthesis
        cancelSpeechRef.current = playDialogueSpeech(
          spokenPhrase,
          effectiveAudioLocale,
          undefined,
          undefined,
          { rate },
        );
      });
      return;
    }

    const playOnce = () => {
      cancelSpeechRef.current = playDialogueSpeech(
        spokenPhrase,
        effectiveAudioLocale,
        () => {
          if (loopAbRef.current && mountedRef.current) {
            loopTimerRef.current = setTimeout(playOnce, 650);
          }
        },
        undefined,
        { rate },
      );
    };
    playOnce();
  }

  async function handleToggleRecording() {
    if (recording) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      setRecording(false);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      const chunks = pcmChunksRef.current;
      pcmChunksRef.current = [];
      const total = chunks.reduce((s, c) => s + c.length, 0);
      const merged = new Float32Array(total);
      let off = 0;
      for (const chunk of chunks) {
        merged.set(chunk, off);
        off += chunk.length;
      }
      const seq = ++analysisSeqRef.current;
      const sampleRate = sampleRateRef.current;
      const targetPoints = activePreset.templatePoints;
      const currentAsset = verifiedAsset;

      if (typeof Worker === "function") {
        const fallbackCopy = new Float32Array(merged);
        const applySyncFallback = () => {
          if (!mountedRef.current || seq !== analysisSeqRef.current) return;
          const out = runLocalPitchAnalysis(fallbackCopy, sampleRate, targetPoints, currentAsset);
          setComparison(out.comparison);
          setPacingResult(out.pacingResult);
        };
        try {
          const worker =
            workerRef.current ??
            new Worker(new URL("./pitch-analysis-worker.ts", import.meta.url), {
              type: "module",
            });
          workerRef.current = worker;
          worker.onmessage = (ev: MessageEvent<PitchWorkerResponse>) => {
            if (!mountedRef.current || ev.data.id !== analysisSeqRef.current) return;
            if (ev.data.error || !ev.data.comparison) {
              applySyncFallback();
              return;
            }
            setComparison(ev.data.comparison);
            setPacingResult(ev.data.pacingResult ?? null);
          };
          worker.onerror = () => {
            worker.terminate();
            if (workerRef.current === worker) workerRef.current = null;
            applySyncFallback();
          };
          const payload: PitchWorkerRequest = {
            id: seq,
            pcm: merged,
            sampleRate,
            targetPoints,
            text: currentAsset?.text,
            alignment: currentAsset?.alignment,
          };
          worker.postMessage(payload, [merged.buffer]);
          return;
        } catch {
          applySyncFallback();
          return;
        }
      }

      const out = runLocalPitchAnalysis(merged, sampleRate, targetPoints, currentAsset);
      setComparison(out.comparison);
      setPacingResult(out.pacingResult);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") {
      setMicError(copy.micUnavailable);
      return;
    }

    analysisSeqRef.current += 1;
    setMicError("");
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ctx = new AudioContext();
        if (ctx.state === "suspended") {
          await ctx.resume().catch(() => {});
        }
        sampleRateRef.current = ctx.sampleRate;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);

        mediaStreamRef.current = stream;
        audioCtxRef.current = ctx;
        pcmChunksRef.current = [];
        setRecording(true);

        const startedAt = Date.now();
        const buf = new Float32Array(analyser.fftSize);
        const pump = () => {
          if (!mountedRef.current || !mediaStreamRef.current) {
            rafIdRef.current = null;
            return;
          }
          if (Date.now() - startedAt > 30_000) {
            rafIdRef.current = null;
            mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
            mediaStreamRef.current = null;
            if (audioCtxRef.current) {
              void audioCtxRef.current.close().catch(() => {});
              audioCtxRef.current = null;
            }
            setRecording(false);
            return;
          }
          analyser.getFloatTimeDomainData(buf);
          pcmChunksRef.current.push(new Float32Array(buf));
          rafIdRef.current = requestAnimationFrame(pump);
        };
        rafIdRef.current = requestAnimationFrame(pump);
      } catch (err) {
        stream?.getTracks().forEach((t) => t.stop());
        if (ctx) void ctx.close().catch(() => {});
        mediaStreamRef.current = null;
        audioCtxRef.current = null;
        if (mountedRef.current) {
          const errName = err instanceof DOMException ? err.name : "";
          setMicError(
            errName === "NotAllowedError" || errName === "PermissionDeniedError"
              ? `${copy.micUnavailable} (PermissionDenied)`
              : errName === "NotFoundError"
                ? `${copy.micUnavailable} (NoMic)`
                : copy.micUnavailable,
          );
        }
      }
  }

  // Render Chao 1..5 overlay SVG
  const width = 360;
  const height = 148;
  const padX = 28;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toCoords = (vals: readonly number[]) =>
    vals.map((val, i) => {
      const x = padX + (i / Math.max(1, vals.length - 1)) * innerW;
      const clamped = Math.min(5, Math.max(1, val));
      const y = padY + ((5 - clamped) / 4) * innerH;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ");

  const targetPath = toCoords(activePreset.templatePoints);
  const learnerPath = comparison?.learnerResampled.length ? toCoords(comparison.learnerResampled) : "";

  return (
    <section
      className="card"
      data-testid="shadowing-studio"
      data-liquid-glass="card"
      style={{
        display: "grid",
        gap: "14px",
        padding: "18px",
        borderRadius: "var(--radius, 16px)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--ink)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: "10px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(225, 29, 72, 0.14)",
              color: "#F43F5E",
            }}
          >
            <AppIcon name="mic" tone="crimson" size={18} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{copy.title}</h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{copy.subtitle}</p>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <label style={{ fontSize: "0.82rem", color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span>{copy.targetPhrase}</span>
          <select
            value={activePreset.id}
            onChange={(e) => {
              analysisSeqRef.current += 1;
              setUseLessonSource(false);
              setSelectedId(e.target.value);
              setComparison(null);
              setPacingResult(null);
            }}
            style={{ padding: "6px 10px", borderRadius: "10px", background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--border)" }}
          >
            {filteredPresets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.text}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "inline-flex", gap: "4px" }} role="group" aria-label={copy.speed}>
          {[0.65, 0.75, 1.0].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setRate(v)}
              aria-pressed={rate === v}
              style={{
                minHeight: 36,
                padding: "4px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border)",
                background: rate === v ? "rgba(96, 165, 250, 0.2)" : "transparent",
                color: "var(--ink)",
                fontVariantNumeric: "tabular-nums",
                cursor: "pointer",
              }}
            >
              {v}x
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLoopAb((v) => !v)}
          aria-pressed={loopAb}
          style={{
            minHeight: 36,
            padding: "4px 10px",
            borderRadius: "8px",
            border: "1px solid var(--border)",
            background: loopAb ? "rgba(225, 29, 72, 0.16)" : "transparent",
            color: "var(--ink)",
            cursor: "pointer",
          }}
        >
          {copy.loopAb}
        </button>

        {normalizedLessonText && (
          <button
            type="button"
            onClick={() => {
              setUseLessonSource((prev) => !prev);
              setPacingResult(null);
            }}
            aria-pressed={useLessonSource}
            style={{
              minHeight: 36,
              padding: "4px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: useLessonSource ? "rgba(16, 185, 129, 0.18)" : "transparent",
              color: "var(--ink)",
              cursor: "pointer",
              fontSize: "0.82rem",
              fontWeight: 600,
            }}
          >
            {locale === "zh"
              ? "当前课文音频"
              : locale === "en"
                ? "Current Lesson Audio"
                : "Âm thanh bài học"}
          </button>
        )}
      </div>

      {verifiedAudioUrl && (
        <audio
          ref={audioElRef}
          src={verifiedAudioUrl}
          preload="auto"
          onTimeUpdate={(e) => {
            if (!verifiedAsset?.alignment) return;
            const idx = activeAudioToken(
              verifiedAsset.alignment,
              e.currentTarget.currentTime,
            );
            setActiveTokenIndex(idx);
          }}
          onEnded={() => {
            setActiveTokenIndex(-1);
            if (loopAb) {
              loopTimerRef.current = setTimeout(() => {
                handlePlayModel();
              }, 650);
            }
          }}
          style={{ display: "none" }}
        />
      )}

      <div style={{ padding: "12px", borderRadius: "12px", border: "1px solid var(--border)", display: "grid", gap: "8px" }}>
        {verifiedAsset?.alignment ? (
          <div
            data-testid="shadowing-karaoke-strip"
            style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center", fontSize: "1.1rem", fontWeight: 700 }}
          >
            {verifiedAsset.alignment.tokens.map((tok, index) => {
              const wordMetric = pacingResult?.words[index];
              const isCurrent = index === activeTokenIndex;
              const paceBg =
                wordMetric?.pacingStatus === "steady"
                  ? "rgba(16, 185, 129, 0.18)"
                  : wordMetric?.pacingStatus === "rushed"
                    ? "rgba(245, 158, 11, 0.22)"
                    : wordMetric?.pacingStatus === "slow"
                      ? "rgba(96, 165, 250, 0.22)"
                      : wordMetric?.pacingStatus === "quiet"
                        ? "rgba(244, 63, 94, 0.2)"
                        : "transparent";
              return (
                <button
                  key={`${tok.startOffset}-${index}`}
                  type="button"
                  data-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    if (!audioElRef.current) return;
                    audioElRef.current.currentTime = tok.startSeconds;
                    audioElRef.current.playbackRate = rate;
                    setActiveTokenIndex(index);
                    void audioElRef.current.play().catch(() => {});
                  }}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "8px",
                    border: isCurrent
                      ? "1px solid rgba(225, 29, 72, 0.7)"
                      : "1px solid var(--border)",
                    background: isCurrent ? "rgba(225, 29, 72, 0.2)" : paceBg,
                    color: "var(--ink)",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  title={
                    wordMetric
                      ? `${wordMetric.pacingStatus} (${wordMetric.meanFrequencyHz ?? "-"} Hz · ${Math.round(wordMetric.nativeDurationSeconds * 1000)}ms)`
                      : `${Math.round((tok.endSeconds - tok.startSeconds) * 1000)}ms`
                  }
                >
                  {verifiedAsset.text.slice(tok.startOffset, tok.endOffset)}
                </button>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: "1.15rem", fontWeight: 700 }}>{spokenPhrase}</div>
        )}
        <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
          {useLessonSource && normalizedLessonText
            ? locale === "zh"
              ? `逐词对齐音频 (${verifiedAsset?.alignment ? "MFA 对齐已就绪" : "语音合成兜底"})`
              : locale === "en"
                ? `Word-aligned lesson audio (${verifiedAsset?.alignment ? "MFA alignment active" : "Speech fallback"})`
                : `Âm thanh bài học căn từng từ (${verifiedAsset?.alignment ? "MFA sẵn sàng" : "Giọng đọc dự phòng"})`
            : `${activePreset.romanization} · ${activePreset.meaning[locale]}`}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={activePreset.templateLabel[locale]}
        style={{ width: "100%", height: "auto", maxHeight: 165 }}
      >
        {[1, 2, 3, 4, 5].map((level) => {
          const y = padY + ((5 - level) / 4) * innerH;
          return (
            <g key={level}>
              <line x1={padX} y1={y} x2={padX + innerW} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
              <text x={8} y={y + 3} fontSize="9.5" fill="var(--muted)" style={{ fontVariantNumeric: "tabular-nums" }}>
                {level}
              </text>
            </g>
          );
        })}
        <path
          d={targetPath}
          fill="none"
          stroke="#60A5FA"
          strokeWidth="2.5"
          strokeDasharray="6 4"
          strokeLinecap="round"
        />
        {learnerPath && (
          <path
            d={learnerPath}
            fill="none"
            stroke="#F43F5E"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </svg>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
        <button
          type="button"
          onClick={handlePlayModel}
          style={{
            minHeight: 44,
            padding: "8px 14px",
            borderRadius: "10px",
            border: "1px solid var(--border)",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <AppIcon name="volume" tone="sapphire" size={16} />
          <span>{copy.listen} ({rate}x)</span>
        </button>

        <button
          type="button"
          className="primary"
          onClick={() => void handleToggleRecording()}
          style={{
            minHeight: 44,
            padding: "8px 16px",
            borderRadius: "10px",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <AppIcon name="mic" size={16} />
          <span>{recording ? copy.stop : copy.record}</span>
        </button>
      </div>

      {micError && (
        <div role="status" style={{ fontSize: "0.84rem", color: "#F43F5E" }}>
          {micError}
        </div>
      )}

      {comparison && (
        <div role="status" style={{ padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--border)", fontSize: "0.86rem", display: "grid", gap: "6px" }}>
          <div>
            {comparison.hints.map((hint) => copy.hints[hint]).join(" · ")} (MAE: {comparison.mae.toFixed(2)} Chao)
          </div>
          {pacingResult && (
            <div data-testid="shadowing-word-pacing" style={{ fontSize: "0.82rem", color: "var(--ink)" }}>
              {locale === "zh"
                ? `语速比 ${pacingResult.overallTempoRatio}x (${pacingResult.overallPaceLabel}) · 已分析 ${pacingResult.words.length} 词`
                : locale === "en"
                  ? `Tempo ratio ${pacingResult.overallTempoRatio}x (${pacingResult.overallPaceLabel}) across ${pacingResult.words.length} aligned tokens`
                  : `Tỉ lệ nhịp độ ${pacingResult.overallTempoRatio}x (${pacingResult.overallPaceLabel}) trên ${pacingResult.words.length} từ đã căn nhịp`}
            </div>
          )}
          <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{copy.disclaimer}</div>
        </div>
      )}
    </section>
  );
}
