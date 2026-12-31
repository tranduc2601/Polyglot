import React, { Fragment, memo, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import {
  activeAudioToken,
  audioAlignment,
  type AudioAlignment,
  type AudioAsset,
} from "../../../packages/contracts/audio.js";
import { useApp } from "./context.js";
import {
  lookupAudioSample,
  lookupCompressedAudioVariant,
  readVerifiedAudioAsset,
  resolveAudioAsset,
  textDigest,
} from "./audio-data.js";
import {
  SpeakerBadge,
  computeDialogueTurnSpans,
  computeFullPassageProgressRatio,
  estimateTurnDurationMs,
  mapProgressRatioToTurn,
  parseDialogueTurnsWithOffsets,
  playDialogueSpeech,
} from "./dialogue-speech.js";
import { PhoneticText } from "./phonetic-text.js";
import {
  ensureHanziPinyinLoaded,
  extractLessonPhoneticAnnotations,
  isHanziPinyinLoaded,
} from "./lesson-phonetics.js";

type SampleLesson = Pick<Lesson, "text" | "audioLocale"> &
  Partial<Pick<Lesson, "vocabulary" | "unit">>;

export interface ActiveCharRange {
  startOffset: number;
  endOffset: number;
}

function splitParagraphSpans(text: string): { startOffset: number; endOffset: number }[] {
  if (!/\n\s*\n/.test(text)) {
    return [{ startOffset: 0, endOffset: text.length }];
  }
  const spans: { startOffset: number; endOffset: number }[] = [];
  const separator = /\n\s*\n+/g;
  let cursor = 0;
  for (const match of text.matchAll(separator)) {
    const end = match.index ?? cursor;
    const raw = text.slice(cursor, end);
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (trimmed) {
      spans.push({
        startOffset: cursor + lead,
        endOffset: cursor + lead + trimmed.length,
      });
    }
    cursor = end + match[0].length;
  }
  if (cursor < text.length) {
    const raw = text.slice(cursor);
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (trimmed) {
      spans.push({
        startOffset: cursor + lead,
        endOffset: cursor + lead + trimmed.length,
      });
    }
  }
  return spans.length > 0 ? spans : [{ startOffset: 0, endOffset: text.length }];
}

export const SampleText = memo(function SampleText({
  text,
  alignment,
  current,
  activeTurnIndex = -1,
  activeCharRange = null,
  lesson,
  showPhonetics,
  pinyinReady: _pinyinReady,
}: {
  text: string;
  alignment: AudioAlignment | null;
  current: number;
  activeTurnIndex?: number;
  activeCharRange?: ActiveCharRange | null;
  lesson: SampleLesson;
  showPhonetics?: boolean;
  pinyinReady?: boolean;
}) {
  const activeAlignmentToken =
    alignment && current >= 0 ? alignment.tokens[current] ?? null : null;

  const isRangeActive = (startOffset: number, endOffset: number): boolean => {
    if (
      activeAlignmentToken &&
      activeAlignmentToken.startOffset < endOffset &&
      activeAlignmentToken.endOffset > startOffset
    ) {
      return true;
    }
    if (
      activeCharRange &&
      activeCharRange.startOffset < endOffset &&
      activeCharRange.endOffset > startOffset
    ) {
      return true;
    }
    return false;
  };

  const renderPlainSegment = (segStart: number, segEnd: number, keyPrefix: string) => {
    if (segEnd <= segStart) return null;
    const sliceTokens = alignment
      ? alignment.tokens.filter(
          (token) => token.startOffset < segEnd && token.endOffset > segStart,
        )
      : [];

    if (sliceTokens.length > 0) {
      let cursor = segStart;
      return (
        <>
          {sliceTokens.map((token) => {
            const tokStart = Math.max(segStart, token.startOffset);
            const tokEnd = Math.min(segEnd, token.endOffset);
            const gap = text.slice(cursor, tokStart);
            cursor = tokEnd;
            return (
              <Fragment key={`${keyPrefix}-t-${tokStart}`}>
                {gap}
                <span
                  className="audio-token"
                  data-current={isRangeActive(tokStart, tokEnd) ? "true" : undefined}
                >
                  {text.slice(tokStart, tokEnd)}
                </span>
              </Fragment>
            );
          })}
          {text.slice(cursor, segEnd)}
        </>
      );
    }

    const segmentText = text.slice(segStart, segEnd);
    const wordMatches = [...segmentText.matchAll(/[\p{L}\p{N}'’-]+/gu)];
    if (wordMatches.length === 0) return segmentText;
    let cursor = 0;
    return (
      <>
        {wordMatches.map((match) => {
          const localStart = match.index ?? 0;
          const localEnd = localStart + match[0].length;
          const gap = segmentText.slice(cursor, localStart);
          cursor = localEnd;
          const absStart = segStart + localStart;
          const absEnd = segStart + localEnd;
          return (
            <Fragment key={`${keyPrefix}-w-${absStart}`}>
              {gap}
              <span
                className="audio-token"
                data-current={isRangeActive(absStart, absEnd) ? "true" : undefined}
              >
                {match[0]}
              </span>
            </Fragment>
          );
        })}
        {segmentText.slice(cursor)}
      </>
    );
  };

  const renderUnifiedSlice = (sliceStart: number, sliceEnd: number, keyPrefix: string) => {
    if (sliceEnd <= sliceStart) return null;
    if (!showPhonetics) {
      return renderPlainSegment(sliceStart, sliceEnd, keyPrefix);
    }
    const sliceText = text.slice(sliceStart, sliceEnd);
    const annotations = extractLessonPhoneticAnnotations(sliceText, lesson as Lesson);
    if (annotations.length === 0) {
      return renderPlainSegment(sliceStart, sliceEnd, keyPrefix);
    }
    let cursor = sliceStart;
    return (
      <>
        {annotations.map((ann, idx) => {
          const annStart = sliceStart + ann.startOffset;
          const annEnd = sliceStart + ann.endOffset;
          const prefix = renderPlainSegment(cursor, annStart, `${keyPrefix}-p-${idx}`);
          cursor = annEnd;
          const wordText = text.slice(annStart, annEnd);
          return (
            <Fragment key={`${keyPrefix}-r-${annStart}`}>
              {prefix}
              <span
                className="audio-token audio-ruby-token"
                data-current={isRangeActive(annStart, annEnd) ? "true" : undefined}
              >
                <PhoneticText
                  text={wordText}
                  annotations={[{ ...ann, startOffset: 0, endOffset: wordText.length }]}
                  show={true}
                />
              </span>
            </Fragment>
          );
        })}
        {renderPlainSegment(cursor, sliceEnd, `${keyPrefix}-tail`)}
      </>
    );
  };

  const turns = parseDialogueTurnsWithOffsets(text);
  const hasStructuredDialogue =
    turns.length > 1 || (turns.length === 1 && Boolean(turns[0]?.speaker));

  if (hasStructuredDialogue) {
    return (
      <div className="dialogue-sample-list">
        {turns.map((turn, i) => {
          const isTurnActive =
            i === activeTurnIndex ||
            (activeTurnIndex < 0 && isRangeActive(turn.startOffset, turn.endOffset));
          return turn.speaker ? (
            <div
              className="dialogue-turn-row"
              data-active-turn={isTurnActive ? "true" : undefined}
              key={i}
            >
              <SpeakerBadge speaker={turn.speaker} />
              <span className="dialogue-turn-content">
                {renderUnifiedSlice(turn.startOffset, turn.endOffset, `turn-${i}`)}
              </span>
            </div>
          ) : (
            <p
              className="dialogue-intro-prose"
              data-active-turn={isTurnActive ? "true" : undefined}
              key={i}
            >
              {renderUnifiedSlice(turn.startOffset, turn.endOffset, `intro-${i}`)}
            </p>
          );
        })}
      </div>
    );
  }

  const paragraphs = splitParagraphSpans(text);
  if (paragraphs.length > 1) {
    return (
      <div className="reading-prose-list">
        {paragraphs.map((span, idx) => (
          <p className="reading-prose-paragraph" key={idx}>
            {renderUnifiedSlice(span.startOffset, span.endOffset, `para-${idx}`)}
          </p>
        ))}
      </div>
    );
  }

  return <>{renderUnifiedSlice(0, text.length, "prose")}</>;
});

export function AudioSample({
  lesson,
  hideText = false,
  showPhonetics = false,
  defaultRate = 1,
}: {
  lesson: SampleLesson;
  hideText?: boolean;
  showPhonetics?: boolean;
  defaultRate?: number;
}) {
  const { t } = useApp(),
    audio = useRef<HTMLAudioElement>(null);
  const speedSelectId = useId();
  const positionRangeId = useId();
  const reader = useRef<HTMLDivElement>(null);
  const [asset, setAsset] = useState<AudioAsset | null>(null);
  const [alignment, setAlignment] = useState<AudioAlignment | null>(null);
  const [playing, setPlaying] = useState(false),
    [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false),
    [failed, setFailed] = useState(false);
  const [rate, setRate] = useState(defaultRate),
    [retry, setRetry] = useState(0),
    [seconds, setSeconds] = useState(0);
  const prepared = useRef<string | null>(null),
    pending = useRef<AbortController | null>(null),
    cancelTtsRef = useRef<(() => void) | null>(null);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsUnavailable, setTtsUnavailable] = useState(false);
  const [activeTurnIndex, setActiveTurnIndex] = useState(-1);
  const [activeCharRange, setActiveCharRange] = useState<ActiveCharRange | null>(null);
  const [pinyinReady, setPinyinReady] = useState(isHanziPinyinLoaded);
  const ttsProgressRef = useRef({
    turnIndex: -1,
    startedAt: 0,
    charRatio: 0,
    lastRatio: 0,
  });
  const sourceText = String(lesson.text ?? "").normalize("NFC").trim();
  const dialogueTurns = useMemo(
    () => parseDialogueTurnsWithOffsets(sourceText),
    [sourceText],
  );
  const turnSpans = useMemo(
    () => computeDialogueTurnSpans(dialogueTurns),
    [dialogueTurns],
  );
  const estimatedTotalDurationSeconds = useMemo(() => {
    if (!dialogueTurns.length) return 1;
    const totalMs = dialogueTurns.reduce(
      (sum, turn) => sum + estimateTurnDurationMs(turn.text, rate, lesson.audioLocale) + 260,
      0,
    );
    return Math.max(1, totalMs / 1000);
  }, [dialogueTurns, rate, lesson.audioLocale]);
  const effectiveDuration = asset?.durationSeconds ?? estimatedTotalDurationSeconds;
  const hasMultiSpeakerDialogue = useMemo(() => {
    const speakers = new Set(
      dialogueTurns
        .filter((turn) => Boolean(turn.speaker))
        .map((turn) => turn.speaker.trim().toLowerCase()),
    );
    return speakers.size >= 2;
  }, [dialogueTurns]);
  const speechAvailable =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const preferDialogueTts = (!asset || failed) && hasMultiSpeakerDialogue && speechAvailable && !ttsUnavailable;
  const current = !ttsPlaying && alignment ? activeAudioToken(alignment, seconds) : -1;
  useEffect(() => {
    if (!showPhonetics || pinyinReady || !/\p{Script=Han}/u.test(sourceText)) {
      return;
    }
    let alive = true;
    void ensureHanziPinyinLoaded().then(() => {
      if (alive && isHanziPinyinLoaded()) setPinyinReady(true);
    });
    return () => {
      alive = false;
    };
  }, [showPhonetics, pinyinReady, sourceText]);
  useEffect(() => {
    const region = reader.current;
    if (!region || (current < 0 && activeTurnIndex < 0)) return;
    const follow = () => {
      if (region.scrollHeight <= region.clientHeight + 2) return;
      const marker =
        region.querySelector<HTMLElement>('[data-current="true"]') ??
        region.querySelector<HTMLElement>('[data-active-turn="true"]');
      if (!marker) return;
      const area = region.getBoundingClientRect(),
        word = marker.getBoundingClientRect();
      const top = area.top + region.clientTop,
        bottom = top + region.clientHeight;
      if (word.top < top || word.bottom > bottom)
        region.scrollTop +=
          word.top - top - (region.clientHeight - word.height) / 2;
    };
    follow();
    const resize = new ResizeObserver(follow);
    resize.observe(region);
    return () => resize.disconnect();
  }, [current, activeTurnIndex, alignment]);
  useEffect(() => {
    let active = true;
    const resolving = new AbortController();
    cancelTtsRef.current?.();
    cancelTtsRef.current = null;
    setTtsPlaying(false);
    setTtsUnavailable(false);
    setActiveTurnIndex(-1);
    setActiveCharRange(null);
    ttsProgressRef.current = { turnIndex: -1, startedAt: 0, charRatio: 0, lastRatio: 0 };
    setAsset(null);
    setAlignment(null);
    setPlaying(false);
    setLoading(true);
    setBuffering(false);
    setFailed(false);
    setSeconds(0);
    if (reader.current) reader.current.scrollTop = 0;
    void Promise.all([
      lookupAudioSample(sourceText, lesson.audioLocale, resolving.signal),
      textDigest(sourceText),
    ])
      .then(async ([selected, digest]) => {
        if (!active) return;
        const found = selected
          ? await resolveAudioAsset(selected, digest, resolving.signal)
          : null;
        if (active) {
          setAsset(found);
          setAlignment(found ? audioAlignment(found, digest) : null);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      resolving.abort();
    };
  }, [sourceText, lesson.audioLocale, retry]);
  useEffect(() => {
    setRate(defaultRate);
  }, [defaultRate]);
  useEffect(() => {
    const element = audio.current;
    if (element) {
      element.defaultPlaybackRate = rate;
      element.playbackRate = rate;
    }
  }, [rate, asset]);
  useEffect(() => {
    const element = audio.current;
    return () => {
      pending.current?.abort();
      pending.current = null;
      element?.pause();
      if (prepared.current) URL.revokeObjectURL(prepared.current);
      prepared.current = null;
    };
  }, [asset]);
  useEffect(() => {
    if (!playing || ttsPlaying) return;
    let frame: number;
    let lastEmit = 0;
    const follow = (now: number) => {
      if (audio.current && now - lastEmit >= 90) {
        lastEmit = now;
        setSeconds(audio.current.currentTime);
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [playing, ttsPlaying]);
  useEffect(() => {
    if (!ttsPlaying || activeTurnIndex < 0 || !turnSpans.length) return;
    let frame: number;
    const follow = (now: number) => {
      const state = ttsProgressRef.current;
      const turn = dialogueTurns[activeTurnIndex];
      const span = turnSpans[activeTurnIndex];
      if (turn && span) {
        const estMs = estimateTurnDurationMs(turn.text, rate, lesson.audioLocale);
        const elapsedFraction = state.startedAt > 0 ? Math.min(0.98, (now - state.startedAt) / estMs) : 0;
        const turnFraction = Math.max(state.charRatio, elapsedFraction);
        const rawRatio = computeFullPassageProgressRatio(turnSpans, activeTurnIndex, turnFraction);
        const nextRatio = Math.max(state.lastRatio, Math.min(span.endRatio, rawRatio));
        state.lastRatio = nextRatio;
        setSeconds(nextRatio * effectiveDuration);
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [ttsPlaying, activeTurnIndex, turnSpans, dialogueTurns, rate, lesson.audioLocale, effectiveDuration]);
  useEffect(() => {
    return () => {
      cancelTtsRef.current?.();
      cancelTtsRef.current = null;
    };
  }, []);
  const sync = () => {
    if (audio.current) setSeconds(audio.current.currentTime);
  };
  const stopDialogueTts = () => {
    cancelTtsRef.current?.();
    cancelTtsRef.current = null;
    setTtsPlaying(false);
    setPlaying(false);
    setActiveTurnIndex(-1);
    setActiveCharRange(null);
  };

  const startDialogueTts = (startTurnIndex = 0, speechRate = rate, preserveSeekRatio = false) => {
    cancelTtsRef.current?.();
    cancelTtsRef.current = null;
    audio.current?.pause();
    const clampedStart = Math.max(0, Math.min(startTurnIndex, Math.max(0, turnSpans.length - 1)));
    const startSpan = turnSpans[clampedStart];
    const startRatio = startSpan ? startSpan.startRatio : 0;
    ttsProgressRef.current = {
      turnIndex: clampedStart,
      startedAt: 0,
      charRatio: 0,
      lastRatio: preserveSeekRatio ? Math.max(startRatio, Math.min(startSpan?.endRatio ?? 1, ttsProgressRef.current.lastRatio)) : startRatio,
    };
    setTtsPlaying(true);
    setPlaying(true);
    setActiveTurnIndex(clampedStart);
    setActiveCharRange(null);
    setSeconds(ttsProgressRef.current.lastRatio * effectiveDuration);
    let failedSync = false;
    const cancel = playDialogueSpeech(
      sourceText,
      lesson.audioLocale,
      () => {
        setTtsPlaying(false);
        setPlaying(false);
        setActiveTurnIndex(-1);
        setActiveCharRange(null);
        ttsProgressRef.current = {
          turnIndex: -1,
          startedAt: 0,
          charRatio: 1,
          lastRatio: 1,
        };
        setSeconds(effectiveDuration);
        cancelTtsRef.current = null;
      },
      () => {
        failedSync = true;
        setTtsUnavailable(true);
        setTtsPlaying(false);
        setPlaying(false);
        setActiveTurnIndex(-1);
        setActiveCharRange(null);
        ttsProgressRef.current = { turnIndex: -1, startedAt: 0, charRatio: 0, lastRatio: 0 };
        setSeconds(0);
        cancelTtsRef.current = null;
        if (asset && audio.current && !failed) {
          void playStaticAsset(false);
        }
      },
      {
        rate: speechRate,
        startTurnIndex: clampedStart,
        onTurnChange: (turnIdx) => {
          setActiveTurnIndex(turnIdx);
          if (turnIdx >= 0 && turnSpans[turnIdx]) {
            const span = turnSpans[turnIdx]!;
            const nextRatio = Math.max(ttsProgressRef.current.lastRatio, span.startRatio);
            ttsProgressRef.current = {
              turnIndex: turnIdx,
              startedAt: 0,
              charRatio: 0,
              lastRatio: nextRatio,
            };
            setSeconds(nextRatio * effectiveDuration);
          }
        },
        onTurnStart: (turnIdx) => {
          const now = typeof performance !== "undefined" ? performance.now() : Date.now();
          if (ttsProgressRef.current.turnIndex !== turnIdx || ttsProgressRef.current.startedAt === 0) {
            ttsProgressRef.current.turnIndex = turnIdx;
            ttsProgressRef.current.startedAt = now;
          }
        },
        onBoundary: (range) => {
          setActiveCharRange(
            range
              ? { startOffset: range.startOffset, endOffset: range.endOffset }
              : null,
          );
          if (range && turnSpans[range.turnIndex] && dialogueTurns[range.turnIndex]) {
            const turn = dialogueTurns[range.turnIndex]!;
            const span = turnSpans[range.turnIndex]!;
            const turnLen = Math.max(1, turn.endOffset - turn.startOffset);
            const charFraction = Math.max(0, Math.min(1, (range.startOffset - turn.startOffset) / turnLen));
            const nextRatio = Math.max(
              ttsProgressRef.current.lastRatio,
              computeFullPassageProgressRatio(turnSpans, range.turnIndex, charFraction),
            );
            ttsProgressRef.current.charRatio = Math.max(ttsProgressRef.current.charRatio, charFraction);
            ttsProgressRef.current.lastRatio = Math.min(span.endRatio, nextRatio);
            setSeconds(ttsProgressRef.current.lastRatio * effectiveDuration);
          }
        },
      },
    );
    if (!failedSync) {
      cancelTtsRef.current = cancel;
    }
  };

  async function playStaticAsset(restart = false) {
    const element = audio.current;
    if (!asset || !element) return;
    if (playing && !ttsPlaying && !restart) {
      element.pause();
      return;
    }
    const controller = new AbortController();
    pending.current?.abort();
    pending.current = controller;
    setFailed(false);
    setBuffering(true);
    try {
      if (!prepared.current) {
        const compressedManifest = await lookupCompressedAudioVariant(
          asset.src,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const verified = await readVerifiedAudioAsset(
          asset,
          compressedManifest,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        prepared.current = URL.createObjectURL(verified.blob);
        element.src = prepared.current;
        element.defaultPlaybackRate = rate;
        element.playbackRate = rate;
      }
      if (restart || element.ended) {
        element.currentTime = 0;
        setSeconds(0);
      }
      element.defaultPlaybackRate = rate;
      element.playbackRate = rate;
      await element.play();
    } catch {
      if (!controller.signal.aborted) {
        setFailed(true);
        setPlaying(false);
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBuffering(false);
      }
    }
  }

  async function play(restart = false) {
    const element = audio.current;
    if (!asset || !element || failed) {
      if (ttsPlaying && !restart) {
        stopDialogueTts();
        return;
      }
      startDialogueTts(0, rate);
      return;
    }
    await playStaticAsset(restart);
  }
  const isAudioActive = playing || ttsPlaying;
  return (
    <div className="audio-sample">
      {!hideText && (
        <div
          className="target-text audio-sample-text"
          lang={lesson.audioLocale}
          ref={reader}
          tabIndex={0}
          role="group"
          aria-label={t("audioText")}
        >
          <SampleText
            text={sourceText}
            alignment={alignment}
            current={current}
            activeTurnIndex={activeTurnIndex}
            activeCharRange={activeCharRange}
            lesson={lesson}
            showPhonetics={showPhonetics}
            pinyinReady={pinyinReady}
          />
        </div>
      )}
      {asset && (
        <audio
          ref={audio}
          src={asset.src}
          preload="none"
          onPlay={() => {
            if (audio.current) {
              audio.current.defaultPlaybackRate = rate;
              audio.current.playbackRate = rate;
            }
            setPlaying(true);
          }}
          onEnded={() => {
            setPlaying(false);
            sync();
          }}
          onPause={() => {
            setPlaying(false);
            sync();
          }}
          onTimeUpdate={sync}
          onSeeked={sync}
          onLoadedMetadata={() => {
            if (audio.current) {
              audio.current.defaultPlaybackRate = rate;
              audio.current.playbackRate = rate;
            }
            sync();
          }}
          onError={() => {
            setFailed(true);
            setPlaying(false);
          }}
        />
      )}
      <div className="audio-controls">
        <button
          type="button"
          className="primary audio-play-btn"
          data-playing={isAudioActive ? "true" : undefined}
          aria-pressed={isAudioActive}
          disabled={loading || buffering}
          onClick={() => {
            void play();
          }}
        >
          {loading || buffering
            ? t("loading")
            : t(isAudioActive ? "stopAudio" : "listen")}
        </button>
        {(asset || preferDialogueTts) && (
          <>
            <button
              type="button"
              disabled={buffering}
              onClick={() => {
                void play(true);
              }}
            >
              {t("replayAudio")}
            </button>
            <select
              id={speedSelectId}
              name="audioPlaybackSpeed"
              aria-label={t("audioSpeed")}
              value={rate}
              onChange={(e) => {
                const nextRate = Number(e.target.value);
                setRate(nextRate);
                if (ttsPlaying) {
                  startDialogueTts(Math.max(0, activeTurnIndex), nextRate, true);
                }
              }}
            >
              <option value={0.75}>0.75×</option>
              <option value={0.85}>0.85×</option>
              <option value={1}>1×</option>
              <option value={1.25}>1.25×</option>
            </select>
            {(asset || (preferDialogueTts && turnSpans.length > 0)) && (
              <input
                id={positionRangeId}
                name="audioPlaybackPosition"
                className="audio-position"
                type="range"
                aria-label={t("audioPosition")}
                min={0}
                max={effectiveDuration}
                step={0.01}
                value={Math.min(seconds, effectiveDuration)}
                disabled={(!prepared.current && !preferDialogueTts) || buffering}
                onChange={(e) => {
                  const nextSec = Number(e.target.value);
                  if (preferDialogueTts && turnSpans.length > 0) {
                    const ratio = effectiveDuration > 0 ? Math.max(0, Math.min(1, nextSec / effectiveDuration)) : 0;
                    const { turnIndex } = mapProgressRatioToTurn(turnSpans, ratio);
                    ttsProgressRef.current = {
                      turnIndex,
                      startedAt: 0,
                      charRatio: 0,
                      lastRatio: ratio,
                    };
                    setSeconds(nextSec);
                    if (ttsPlaying) {
                      startDialogueTts(turnIndex, rate, true);
                    } else {
                      setActiveTurnIndex(turnIndex);
                    }
                    return;
                  }
                  if (audio.current) {
                    audio.current.currentTime = nextSec;
                    sync();
                  }
                }}
              />
            )}
          </>
        )}
      </div>
      <small role={failed ? "status" : undefined} style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
        <span>{failed ? t("audioUnavailable") : ""}</span>
        {failed && asset && (
          <button
            type="button"
            className="mini-pill"
            data-testid="audio-retry-btn"
            onClick={() => {
              setFailed(false);
              prepared.current = "";
              void play(true);
            }}
          >
            {t("retry")}
          </button>
        )}
      </small>
    </div>
  );
}
