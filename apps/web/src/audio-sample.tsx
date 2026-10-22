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
  readVerifiedAudio,
  resolveAudioAsset,
  textDigest,
} from "./audio-data.js";

let catalog: Promise<unknown> | undefined;
function loadCatalog() {
  catalog ??= fetch("/audio/manifest.json", {
    cache: "no-cache",
    signal: AbortSignal.timeout(10000),
  })
    .then((response) => {
      if (!response.ok) throw new Error("Audio catalog unavailable");
      return response.json();
    })
    .catch((error) => {
      catalog = undefined;
      throw error;
    });
  return catalog;
}

const SampleText = memo(function SampleText({
  text,
  alignment,
  current,
}: {
  text: string;
  alignment: AudioAlignment | null;
  current: number;
}) {
  if (!alignment) return <>{text}</>;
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
}: {
  lesson: Pick<Lesson, "text" | "audioLocale">;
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
  const [rate, setRate] = useState(1),
    [retry, setRetry] = useState(0),
    [seconds, setSeconds] = useState(0);
  const prepared = useRef<string | null>(null),
    pending = useRef<AbortController | null>(null);
  const sourceText = lesson.text.normalize("NFC").trim();
  const current = alignment ? activeAudioToken(alignment, seconds) : -1;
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
    void Promise.all([loadCatalog(), textDigest(sourceText)])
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
    const element = audio.current;
    if (element) element.playbackRate = rate;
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
    const follow = () => {
      if (audio.current) setSeconds(audio.current.currentTime);
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const sync = () => {
    if (audio.current) setSeconds(audio.current.currentTime);
  };
  async function play(restart = false) {
    const element = audio.current;
    if (!asset || !element || failed) {
      catalog = undefined;
      setRetry((value) => value + 1);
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
        const blob = await readVerifiedAudio(
          asset.src,
          asset.sha256,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        prepared.current = URL.createObjectURL(blob);
        element.src = prepared.current;
        element.playbackRate = rate;
      }
      if (restart || element.ended) {
        element.currentTime = 0;
        setSeconds(0);
      }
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
      <div
        className="target-text audio-sample-text"
        lang={lesson.audioLocale}
        ref={reader}
        tabIndex={0}
        role="group"
        aria-label={t("audioText")}
      >
        <SampleText text={sourceText} alignment={alignment} current={current} />
      </div>
      {asset && (
        <audio
          ref={audio}
          src={asset.src}
          preload="none"
          onPlay={() => setPlaying(true)}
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
          onLoadedMetadata={sync}
          onError={() => {
            setFailed(true);
            setPlaying(false);
          }}
        />
      )}
      <div className="audio-controls">
        <button
          type="button"
          disabled={loading || buffering}
          onClick={() => {
            void play();
          }}
        >
          {loading || buffering
            ? t("loading")
            : !asset || failed
              ? t("retry")
              : t(playing ? "stopAudio" : "listen")}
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
