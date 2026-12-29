import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Lesson, Locale } from "../../../packages/contracts/index.js";
import type { AudioAsset } from "../../../packages/contracts/audio.js";
import {
  gradeDictationAttempt,
  segmentAlignmentIntoSentences,
  segmentPlainTextIntoSentences,
  type DictationGradeResult,
  type DictationSentenceSegment,
} from "../../../packages/contracts/dictation-engine.js";
import { createMinedCard, upsertMinedCard } from "../../../packages/contracts/sentence-mining.js";
import { useApp } from "./context.js";
import {
  lookupAudioSample,
  lookupCompressedAudioVariant,
  readVerifiedAudioAsset,
  resolveAudioAsset,
  textDigest,
} from "./audio-data.js";
import { readMinedCards, saveMinedCards } from "./click-to-mine.js";
import { ChineseInput } from "./chinese-input.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AppIcon } from "./app-icons.js";

const DEFAULT_PASSAGES: Record<"zh" | "en" | "vi", string> = {
  zh: "我是学生。你是老师吗？我不是老师。",
  en: "Where do you live? I live in Hanoi. What do you study? I study English.",
  vi: "Xin chào! Hôm nay trời rất đẹp. Cho tôi một ly cà phê sữa đá nhé.",
};

function dictationCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "交互式听写实验室",
      subtitle: "按 MFA 句子分段精准切播（支持 0.65x 慢放、繁体等价校验与错词一键收藏）",
      play: "播放本句",
      repeat: "重听",
      speed: "语速",
      blurHint: "遮罩提示",
      revealHint: "显示原文对比",
      inputPlaceholder: "听录音并在此输入听到的句子…",
      check: "核对听写",
      saveMissed: "+ 收藏漏听词到生词卡",
      savedNotice: "已收入本地生词复习队列。",
      disclaimer: "仅供私人听写训练参考，不作为官方考试成绩。",
    };
  }
  if (locale === "en") {
    return {
      title: "Interactive Dictation Studio",
      subtitle: "MFA sentence-clipped playback (0.65x/0.75x/1x speed, token diff, Trad/Simp equivalence & 1-click SRS mining)",
      play: "Play Segment",
      repeat: "Repeat",
      speed: "Speed",
      blurHint: "Mask Transcript",
      revealHint: "Reveal Transcript",
      inputPlaceholder: "Listen carefully and type what you hear…",
      check: "Check Dictation",
      saveMissed: "+ Save Missed Words to SRS",
      savedNotice: "Saved missed terms to local SRS mining queue.",
      disclaimer: "Private self-study check only — not a certified exam score.",
    };
  }
  return {
    title: "Phòng Chép Chính Tả Theo Đoạn",
    subtitle: "Cắt từng câu chuẩn MFA (tốc độ 0.65x/0.75x/1x, tô màu đối chiếu từng từ & lưu từ nghe sót)",
    play: "Phát câu này",
    repeat: "Nghe lại",
    speed: "Tốc độ",
    blurHint: "Ẩn đáp án",
    revealHint: "Hiện chữ mẫu",
    inputPlaceholder: "Nghe âm thanh và chép lại nguyên văn tại đây…",
    check: "Chấm chính tả",
    saveMissed: "+ Lưu từ nghe sót vào SRS",
    savedNotice: "Đã lưu từ nghe sót vào hàng đợi thẻ ngữ cảnh.",
    disclaimer: "Công cụ tự luyện chính tả nội bộ — không tính điểm thi chứng chỉ.",
  };
}

export interface DictationStudioProps {
  locale?: Locale;
  language?: "zh" | "en" | "vi";
  lesson?: Lesson | null;
}

export function DictationStudio({
  locale = "vi",
  language = "zh",
  lesson,
}: DictationStudioProps) {
  const app = useApp();
  const userId = app?.user?.id || "guest";
  const c = dictationCopy(locale);

  const sourceText = useMemo(
    () => (lesson?.text?.trim() ? lesson.text.trim() : DEFAULT_PASSAGES[language]),
    [lesson?.text, language],
  );
  const audioLocale =
    lesson?.audioLocale || (language === "zh" ? "zh-CN" : language === "vi" ? "vi-VN" : "en-US");

  const [verifiedAsset, setVerifiedAsset] = useState<AudioAsset | null>(null);
  const [verifiedUrl, setVerifiedUrl] = useState<string>("");
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [rate, setRate] = useState<number>(0.75);
  const [revealText, setRevealText] = useState(false);
  const [answer, setAnswer] = useState("");
  const [grade, setGrade] = useState<DictationGradeResult | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopEndRef = useRef<number | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;
    const ac = new AbortController();
    let blobUrl = "";

    async function loadSample() {
      if (!sourceText || typeof fetch !== "function" || typeof crypto === "undefined") {
        setVerifiedAsset(null);
        setVerifiedUrl("");
        return;
      }
      try {
        const clean = sourceText.normalize("NFC").trim();
        const [digest, match] = await Promise.all([
          textDigest(clean),
          lookupAudioSample(clean, audioLocale, ac.signal),
        ]);
        if (!active) return;
        if (!match) {
          setVerifiedAsset(null);
          setVerifiedUrl("");
          return;
        }
        const [resolved, compressedManifest] = await Promise.all([
          resolveAudioAsset(match, digest, ac.signal),
          lookupCompressedAudioVariant(match.src, ac.signal),
        ]);
        const verified = await readVerifiedAudioAsset(
          resolved,
          compressedManifest,
          ac.signal,
        );
        if (!active) return;
        blobUrl = URL.createObjectURL(verified.blob);
        setVerifiedAsset(resolved);
        setVerifiedUrl(blobUrl);
      } catch {
        if (active) {
          setVerifiedAsset(null);
          setVerifiedUrl("");
        }
      }
    }

    void loadSample();
    return () => {
      active = false;
      ac.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [sourceText, audioLocale]);

  const segments: DictationSentenceSegment[] = useMemo(() => {
    if (verifiedAsset?.alignment) {
      const mfaSegs = segmentAlignmentIntoSentences(
        verifiedAsset.text,
        verifiedAsset.alignment,
      );
      if (mfaSegs.length) return mfaSegs;
    }
    const plain = segmentPlainTextIntoSentences(sourceText);
    return plain.map((sentence, idx) => ({
      index: idx,
      text: sentence,
      startSeconds: 0,
      endSeconds: 0,
      tokenCount: sentence.length,
    }));
  }, [verifiedAsset, sourceText]);

  const safeIndex = Math.min(segmentIndex, Math.max(0, segments.length - 1));
  const currentSegment = segments[safeIndex] ?? {
    index: 0,
    text: sourceText,
    startSeconds: 0,
    endSeconds: 0,
    tokenCount: sourceText.length,
  };

  useEffect(() => {
    setSegmentIndex(0);
    setAnswer("");
    setGrade(null);
    setRevealText(false);
    setSavedFeedback(false);
  }, [sourceText, language]);

  useEffect(() => {
    return () => {
      cancelSpeechRef.current?.();
    };
  }, []);

  function playSegment() {
    cancelSpeechRef.current?.();
    if (verifiedUrl && audioRef.current && currentSegment.endSeconds > currentSegment.startSeconds) {
      const el = audioRef.current;
      el.pause();
      stopEndRef.current = currentSegment.endSeconds;
      el.currentTime = Math.max(0, currentSegment.startSeconds - 0.03);
      el.playbackRate = rate;
      void el.play().catch(() => {
        cancelSpeechRef.current = playDialogueSpeech(
          currentSegment.text,
          audioLocale,
          undefined,
          undefined,
          { rate },
        );
      });
      return;
    }
    cancelSpeechRef.current = playDialogueSpeech(
      currentSegment.text,
      audioLocale,
      undefined,
      undefined,
      { rate },
    );
  }

  function handleCheck() {
    setGrade(
      gradeDictationAttempt({
        expectedText: currentSegment.text,
        learnerText: answer,
        language,
      }),
    );
    setSavedFeedback(false);
  }

  function handleSaveMissed() {
    if (!grade || !grade.missedTerms.length) return;
    let queue = readMinedCards(userId);
    for (const term of grade.missedTerms.slice(0, 6)) {
      const card = createMinedCard({
        term,
        sentence: currentSegment.text,
        language,
        sourceTitle:
          lesson?.title?.[locale] ||
          lesson?.title?.en ||
          lesson?.title?.vi ||
          "Dictation Studio",
      });
      queue = upsertMinedCard(queue, card);
    }
    saveMinedCards(userId, queue);
    setSavedFeedback(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("polyglot:mined-cards-changed"));
    }
  }

  return (
    <section
      className="card"
      data-testid="dictation-studio"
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: "10px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(16, 185, 129, 0.14)",
              color: "#10B981",
            }}
          >
            <AppIcon name="headphones" tone="emerald" size={18} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{c.title}</h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{c.subtitle}</p>
          </div>
        </div>
        <span style={{ fontSize: "0.78rem", color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
          {safeIndex + 1} / {segments.length}
        </span>
      </div>

      {verifiedUrl && (
        <audio
          ref={audioRef}
          src={verifiedUrl}
          preload="auto"
          onTimeUpdate={(e) => {
            if (
              stopEndRef.current !== null &&
              e.currentTarget.currentTime >= stopEndRef.current + 0.04
            ) {
              e.currentTarget.pause();
              stopEndRef.current = null;
            }
          }}
          style={{ display: "none" }}
        />
      )}

      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
        {segments.map((seg, idx) => (
          <button
            key={seg.index}
            type="button"
            aria-pressed={idx === safeIndex}
            onClick={() => {
              setSegmentIndex(idx);
              setAnswer("");
              setGrade(null);
              setSavedFeedback(false);
            }}
            style={{
              minHeight: 34,
              padding: "4px 10px",
              borderRadius: "999px",
              border: "1px solid var(--border)",
              background: idx === safeIndex ? "rgba(16, 185, 129, 0.2)" : "transparent",
              color: "var(--ink)",
              fontWeight: 600,
              cursor: "pointer",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            #{idx + 1}
          </button>
        ))}

        <div style={{ display: "inline-flex", gap: "4px", marginLeft: "auto" }} role="group" aria-label={c.speed}>
          {[0.65, 0.75, 1.0].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setRate(v)}
              aria-pressed={rate === v}
              className={`studio-chip ${rate === v ? "is-active" : ""}`}
            >
              {v}x
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button type="button" className="primary" onClick={playSegment} style={{ minHeight: 40, display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <AppIcon name="volume" size={16} />
          <span>{grade ? c.repeat : c.play} ({rate}x)</span>
        </button>
        <button
          type="button"
          onClick={() => setRevealText((prev) => !prev)}
          aria-pressed={revealText}
          style={{ minHeight: 40 }}
        >
          {revealText ? c.blurHint : c.revealHint}
        </button>
      </div>

      <div className="dictation-transcript-box">
        <div
          style={{
            padding: "12px 14px",
            borderRadius: "10px",
            border: "1px dashed var(--border)",
            filter: revealText ? "none" : "blur(6px)",
            userSelect: revealText ? "text" : "none",
            transition: "filter 0.2s ease",
          }}
          aria-hidden={!revealText}
        >
          {currentSegment.text}
        </div>
        {!revealText && (
          <span className="dictation-blur-caption" aria-hidden="true">
            {locale === "vi"
              ? "Đang ẩn chữ mẫu để luyện nghe"
              : locale === "zh"
                ? "原句已隐藏，请先听写"
                : "Transcript hidden while listening"}
          </span>
        )}
      </div>

      {language === "zh" ? (
        <ChineseInput
          enabled
          multiline
          locale={locale}
          rows={3}
          value={answer}
          placeholder={c.inputPlaceholder}
          onChange={(e) => {
            setAnswer(e.currentTarget.value);
            setGrade(null);
          }}
          style={{ width: "100%", padding: "10px", borderRadius: "10px" }}
        />
      ) : (
        <textarea
          rows={3}
          value={answer}
          placeholder={c.inputPlaceholder}
          onChange={(e) => {
            setAnswer(e.target.value);
            setGrade(null);
          }}
          style={{
            width: "100%",
            padding: "10px",
            borderRadius: "10px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--ink)",
          }}
        />
      )}

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="primary" disabled={!answer.trim()} onClick={handleCheck} style={{ minHeight: 40 }}>
          {c.check}
        </button>
        {grade && grade.missedTerms.length > 0 && (
          <button type="button" onClick={handleSaveMissed} style={{ minHeight: 40 }}>
            {c.saveMissed} ({grade.missedTerms.length})
          </button>
        )}
      </div>

      {savedFeedback && (
        <div role="status" style={{ fontSize: "0.84rem", color: "var(--success, #1C7E55)" }}>
          {c.savedNotice}
        </div>
      )}

      {grade && (
        <div
          role="status"
          data-testid="dictation-grade-result"
          style={{
            padding: "12px",
            borderRadius: "12px",
            border: "1px solid var(--border)",
            display: "grid",
            gap: "8px",
          }}
        >
          <div style={{ fontWeight: 700 }}>
            {Math.round(grade.accuracy * 100)}% ({grade.correctCount}/{grade.expectedCount})
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {grade.tokens.map((tok, i) => {
              const bg =
                tok.kind === "correct"
                  ? "rgba(16, 185, 129, 0.16)"
                  : tok.kind === "missing"
                    ? "rgba(244, 63, 94, 0.2)"
                    : tok.kind === "substituted"
                      ? "rgba(245, 158, 11, 0.22)"
                      : "rgba(148, 163, 184, 0.18)";
              const label =
                tok.kind === "correct"
                  ? tok.expected
                  : tok.kind === "missing"
                    ? `[-${tok.expected}]`
                    : tok.kind === "substituted"
                      ? `${tok.actual} -> ${tok.expected}`
                      : `[+${tok.actual}]`;
              return (
                <span
                  key={i}
                  data-diff-kind={tok.kind}
                  style={{
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: bg,
                    fontSize: "0.9rem",
                  }}
                >
                  {label}
                </span>
              );
            })}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{c.disclaimer}</div>
        </div>
      )}
    </section>
  );
}
