import { memo, useEffect, useRef, useState } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import {
  activeAudioToken,
  audioAlignment,
  findAudioSample,
  type AudioAlignment,
  type AudioAsset,
} from "../../../packages/contracts/audio.js";
import { useApp } from "./context.js";
import {
  loadAudioCatalog,
  loadCompressedAudioManifest,
  readVerifiedAudioAsset,
  resolveAudioAsset,
  textDigest,
} from "./audio-data.js";
import {
  SpeakerBadge,
  parseDialogueTurns,
  parseDialogueLine,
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

const SampleText = memo(function SampleText({
  text,
  alignment,
  current,
  lesson,
  showPhonetics,
  pinyinReady: _pinyinReady,
}: {
  text: string;
  alignment: AudioAlignment | null;
  current: number;
  lesson: SampleLesson;
  showPhonetics?: boolean;
  pinyinReady?: boolean;
}) {
  const renderAnnotatedChunk = (chunk: string) => {
    if (!showPhonetics) return chunk;
    const ann = extractLessonPhoneticAnnotations(chunk, lesson as Lesson);
    if (ann.length === 0) return chunk;
    return <PhoneticText text={chunk} annotations={ann} show={true} />;
  };

  if (!alignment || (showPhonetics && current < 0)) {
    const turns = parseDialogueTurns(text);
    if (turns.length > 1) {
      return (
        <div className="dialogue-sample-list">
          {turns.map((turn, i) =>
            turn.speaker ? (
              <div className="dialogue-turn-row" key={i}>
                <SpeakerBadge speaker={turn.speaker} />
                <span className="dialogue-turn-content">
                  {renderAnnotatedChunk(turn.text)}
                </span>
              </div>
            ) : (
              <p className="dialogue-intro-prose" key={i}>
                {renderAnnotatedChunk(turn.text)}
              </p>
            ),
          )}
        </div>
      );
    }
    const singleMatch = parseDialogueLine(text);
    if (singleMatch) {
      return (
        <div className="dialogue-turn-row">
          <SpeakerBadge speaker={singleMatch.speaker} />
          <span className="dialogue-turn-content">
            {renderAnnotatedChunk(singleMatch.text)}
          </span>
        </div>
      );
    }
    return <>{renderAnnotatedChunk(text)}</>;
  }
  let offset = 0;
  const parts = alignment.tokens.map((token, index) => {
    const gap = text.slice(offset, token.startOffset);
    offset = token.endOffset;
    return (
      <span key={token.startOffset}>
        {gap}
        <span
          className="audio-token"
          data-current={index === current ? "true" : undefined}
        >
          {text.slice(token.startOffset, token.endOffset)}
        </span>
      </span>
    );
  });
  return (
    <>
      {parts}
      {text.slice(offset)}
    </>
  );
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
  const [pinyinReady, setPinyinReady] = useState(isHanziPinyinLoaded);
  const sourceText = lesson.text.normalize("NFC").trim();
  const current = alignment ? activeAudioToken(alignment, seconds) : -1;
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
    if (!region || current < 0) return;
    const follow = () => {
      const marker = region.querySelector<HTMLElement>('[data-current="true"]');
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
  }, [current, alignment]);
  useEffect(() => {
    let active = true;
    const resolving = new AbortController();
    setAsset(null);
    setAlignment(null);
    setPlaying(false);
    setLoading(true);
    setBuffering(false);
    setFailed(false);
    setSeconds(0);
    if (reader.current) reader.current.scrollTop = 0;
    void Promise.all([loadAudioCatalog(), textDigest(sourceText)])
      .then(async ([data, digest]) => {
        if (!active) return;
        const selected = findAudioSample(data, sourceText, lesson.audioLocale);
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
    if (!playing) return;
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
  }, [playing]);
  useEffect(() => {
    return () => {
      cancelTtsRef.current?.();
      cancelTtsRef.current = null;
    };
  }, []);
  const sync = () => {
    if (audio.current) setSeconds(audio.current.currentTime);
  };
  async function play(restart = false) {
    const element = audio.current;
    if (!asset || !element || failed) {
      if (ttsPlaying) {
        cancelTtsRef.current?.();
        cancelTtsRef.current = null;
        setTtsPlaying(false);
        setPlaying(false);
        return;
      }
      setTtsPlaying(true);
      setPlaying(true);
      cancelTtsRef.current = playDialogueSpeech(
        sourceText,
        lesson.audioLocale,
        () => {
          setTtsPlaying(false);
          setPlaying(false);
          cancelTtsRef.current = null;
        },
        () => {
          setTtsPlaying(false);
          setPlaying(false);
          cancelTtsRef.current = null;
        },
        { rate },
      );
      return;
    }
    if (playing && !restart) {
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
        const compressedManifest = await loadCompressedAudioManifest();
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
          disabled={loading || buffering}
          onClick={() => {
            void play();
          }}
        >
          {loading || buffering
            ? t("loading")
            : t(playing || ttsPlaying ? "stopAudio" : "listen")}
        </button>
        {asset && (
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
              aria-label={t("audioSpeed")}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            >
              <option value={0.75}>0.75×</option>
              <option value={0.85}>0.85×</option>
              <option value={1}>1×</option>
              <option value={1.25}>1.25×</option>
            </select>
            <input
              className="audio-position"
              type="range"
              aria-label={t("audioPosition")}
              min={0}
              max={asset.durationSeconds}
              step={0.01}
              value={Math.min(seconds, asset.durationSeconds)}
              disabled={!prepared.current || buffering}
              onChange={(e) => {
                if (audio.current) {
                  audio.current.currentTime = Number(e.target.value);
                  sync();
                }
              }}
            />
          </>
        )}
      </div>
      <small role={failed ? "status" : undefined}>
        {failed || (!loading && !asset) ? t("audioUnavailable") : ""}
      </small>
    </div>
  );
}
