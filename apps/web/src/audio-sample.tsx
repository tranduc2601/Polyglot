import { useEffect, useRef, useState } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import {
  findAudioSample,
  type AudioAsset,
} from "../../../packages/contracts/audio.js";
import { useApp } from "./context.js";

let catalog: Promise<unknown> | undefined;
function loadCatalog() {
  catalog ??= fetch("/audio/manifest.json", { cache: "no-cache" })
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

export function AudioSample({
  lesson,
}: {
  lesson: Pick<Lesson, "text" | "audioLocale">;
}) {
  const { t } = useApp();
  const audio = useRef<HTMLAudioElement>(null);
  const [asset, setAsset] = useState<AudioAsset | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [rate, setRate] = useState(1);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setAsset(null);
    setPlaying(false);
    setLoading(true);
    setFailed(false);
    loadCatalog()
      .then((data) => {
        if (active)
          setAsset(findAudioSample(data, lesson.text, lesson.audioLocale));
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [lesson.text, lesson.audioLocale, retry]);
  useEffect(() => {
    const element = audio.current;
    if (element) element.playbackRate = rate;
  }, [rate, asset]);
  useEffect(() => {
    const element = audio.current;
    return () => {
      element?.pause();
    };
  }, [asset]);
  return (
    <div className="audio-sample">
      {asset && (
        <audio
          ref={audio}
          src={asset.src}
          preload="metadata"
          onEnded={() => setPlaying(false)}
          onPause={() => setPlaying(false)}
          onError={() => {
            setFailed(true);
            setPlaying(false);
          }}
        />
      )}
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          const element = audio.current;
          if (!asset || !element) {
            catalog = undefined;
            setRetry((value) => value + 1);
            return;
          }
          if (playing) {
            element.pause();
            return;
          }
          setFailed(false);
          if (element.ended) element.currentTime = 0;
          void element
            .play()
            .then(() => setPlaying(true))
            .catch(() => setFailed(true));
        }}
      >
        {loading
          ? t("loading")
          : !asset
            ? t("retry")
            : t(playing ? "stopAudio" : "listen")}
      </button>
      {asset && (
        <select
          aria-label={t("audioSpeed")}
          value={rate}
          onChange={(e) => setRate(Number(e.target.value))}
        >
          <option value={0.75}>0.75×</option>
          <option value={1}>1×</option>
          <option value={1.25}>1.25×</option>
        </select>
      )}
      <small role={failed ? "status" : undefined}>
        {failed || (!loading && !asset)
          ? t("audioUnavailable")
          : asset
            ? t("audioSource")
            : ""}
      </small>
    </div>
  );
}
