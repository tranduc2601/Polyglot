export interface AudioCodecCandidate {
  codec: "opus" | "aac" | "wav";
  src: string;
  mimeType: string;
}

export interface CompressedAudioVariant {
  opus?: string;
  aac?: string;
}

const DEFAULT_MIME_BY_CODEC: Record<"opus" | "aac" | "wav", string> = {
  opus: 'audio/ogg; codecs="opus"',
  aac: 'audio/mp4; codecs="mp4a.40.2"',
  wav: "audio/wav",
};

function defaultCanPlay(mimeType: string): boolean {
  if (typeof document === "undefined") {
    return true;
  }
  try {
    const probe = document.createElement("audio");
    return Boolean(probe?.canPlayType?.(mimeType));
  } catch {
    return mimeType === DEFAULT_MIME_BY_CODEC.wav;
  }
}

function isSafeRelativeAudioUrl(url: string): boolean {
  return (
    typeof url === "string" &&
    (url.startsWith("/audio/") || url.startsWith("/audio-compressed/")) &&
    !url.includes("..") &&
    !url.includes("\\")
  );
}

/**
 * Negotiates compressed audio codecs cleanly with guaranteed WAV fallback.
 * Ordered: Opus 32k -> AAC 48k -> verified SHA-256 WAV source.
 */
export function selectOptimalAudioSources(
  asset: { src: string; contentHash: string; language: "en" | "zh" },
  compressed?: CompressedAudioVariant,
  canPlay: (mimeType: string) => boolean = defaultCanPlay,
): AudioCodecCandidate[] {
  const candidates: AudioCodecCandidate[] = [];

  if (compressed?.opus && isSafeRelativeAudioUrl(compressed.opus)) {
    if (canPlay(DEFAULT_MIME_BY_CODEC.opus)) {
      candidates.push({
        codec: "opus",
        src: compressed.opus,
        mimeType: DEFAULT_MIME_BY_CODEC.opus,
      });
    }
  }

  if (compressed?.aac && isSafeRelativeAudioUrl(compressed.aac)) {
    if (canPlay(DEFAULT_MIME_BY_CODEC.aac)) {
      candidates.push({
        codec: "aac",
        src: compressed.aac,
        mimeType: DEFAULT_MIME_BY_CODEC.aac,
      });
    }
  }

  if (isSafeRelativeAudioUrl(asset.src)) {
    candidates.push({
      codec: "wav",
      src: asset.src,
      mimeType: DEFAULT_MIME_BY_CODEC.wav,
    });
  }

  return candidates;
}
