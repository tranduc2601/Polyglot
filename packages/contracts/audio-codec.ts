export interface AudioCodecCandidate {
  codec: "opus" | "aac" | "wav";
  src: string;
  mimeType: string;
  sha256?: string;
  primingOffsetSeconds?: number;
}

export interface CompressedAudioVariant {
  sourceWavSha256?: string;
  opus?: string;
  aac?: string;
  opusSha256?: string;
  aacSha256?: string;
  opusBytes?: number;
  aacBytes?: number;
  opusPreSkipMs?: number;
  aacPrimingMs?: number;
  durationSeconds?: number;
}

export interface CompressedAudioManifest {
  schemaVersion: number;
  generatedAt?: string;
  count?: number;
  variants: Record<string, CompressedAudioVariant>;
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
    !url.includes("\\") &&
    !/[?#]/.test(url) &&
    /\.(ogg|opus|m4a|wav)$/i.test(url)
  );
}

/**
 * Negotiates compressed audio codecs cleanly with guaranteed WAV fallback.
 * Ordered: Opus 32k -> AAC 48k -> verified SHA-256 WAV source.
 */
export function selectOptimalAudioSources(
  asset: { src: string; contentHash: string; language: "en" | "zh" | "vi"; sha256?: string },
  compressed?: CompressedAudioVariant,
  canPlay: (mimeType: string) => boolean = defaultCanPlay,
): AudioCodecCandidate[] {
  if (asset.language !== "en" && asset.language !== "zh" && asset.language !== "vi") {
    return [];
  }
  const candidates: AudioCodecCandidate[] = [];

  if (compressed?.opus && isSafeRelativeAudioUrl(compressed.opus)) {
    if (canPlay(DEFAULT_MIME_BY_CODEC.opus)) {
      candidates.push({
        codec: "opus",
        src: compressed.opus,
        mimeType: DEFAULT_MIME_BY_CODEC.opus,
        ...(compressed.opusSha256 ? { sha256: compressed.opusSha256 } : {}),
        ...(typeof compressed.opusPreSkipMs === "number" && Number.isFinite(compressed.opusPreSkipMs)
          ? { primingOffsetSeconds: Number((compressed.opusPreSkipMs / 1000).toFixed(6)) }
          : {}),
      });
    }
  }

  if (compressed?.aac && isSafeRelativeAudioUrl(compressed.aac)) {
    if (canPlay(DEFAULT_MIME_BY_CODEC.aac)) {
      candidates.push({
        codec: "aac",
        src: compressed.aac,
        mimeType: DEFAULT_MIME_BY_CODEC.aac,
        ...(compressed.aacSha256 ? { sha256: compressed.aacSha256 } : {}),
        ...(typeof compressed.aacPrimingMs === "number" && Number.isFinite(compressed.aacPrimingMs)
          ? { primingOffsetSeconds: Number((compressed.aacPrimingMs / 1000).toFixed(6)) }
          : {}),
      });
    }
  }

  if (isSafeRelativeAudioUrl(asset.src)) {
    candidates.push({
      codec: "wav",
      src: asset.src,
      mimeType: DEFAULT_MIME_BY_CODEC.wav,
      ...(asset.sha256 ? { sha256: asset.sha256 } : {}),
    });
  }

  return candidates;
}
