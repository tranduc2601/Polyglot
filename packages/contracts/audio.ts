export interface AudioToken {
  startOffset: number;
  endOffset: number;
  startSeconds: number;
  endSeconds: number;
}

export interface AudioAlignment {
  schemaVersion: 1;
  method: "native-duration-v1" | "acoustic-forced-v1" | "measured-composite-v1";
  textSha256: string;
  wavSha256: string;
  tokens: AudioToken[];
}

export type AudioLanguage = "en" | "zh" | "vi";

export interface AudioAsset {
  id: string;
  language: AudioLanguage;
  text: string;
  src: string;
  contentHash: string;
  sha256: string;
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  source: "local-tts";
  voice: string;
  synthetic: true;
  reviewStatus: "pending" | "reviewed";
  alignment?: AudioAlignment;
  alignmentSrc?: string;
  alignmentSha256?: string;
}

const sha256 = /^[a-f0-9]{64}$/;

export function audioAlignment(
  asset: AudioAsset,
  textSha256: string,
): AudioAlignment | null {
  const candidate = asset.alignment;
  if (
    !candidate ||
    typeof candidate !== "object" ||
    Array.isArray(candidate) ||
    candidate.schemaVersion !== 1 ||
    (candidate.method !== "native-duration-v1" &&
      candidate.method !== "acoustic-forced-v1" &&
      candidate.method !== "measured-composite-v1") ||
    !sha256.test(textSha256) ||
    candidate.textSha256 !== textSha256 ||
    !sha256.test(asset.sha256) ||
    candidate.wavSha256 !== asset.sha256 ||
    !Number.isFinite(asset.durationSeconds) ||
    asset.durationSeconds <= 0 ||
    !Array.isArray(candidate.tokens) ||
    !candidate.tokens.length ||
    candidate.tokens.length > asset.text.length
  )
    return null;
  let offset = 0,
    time = 0;
  for (const token of candidate.tokens) {
    if (
      !token ||
      !Number.isInteger(token.startOffset) ||
      !Number.isInteger(token.endOffset) ||
      token.startOffset < offset ||
      token.endOffset <= token.startOffset ||
      token.endOffset > asset.text.length ||
      !Number.isFinite(token.startSeconds) ||
      !Number.isFinite(token.endSeconds) ||
      token.startSeconds < time ||
      token.endSeconds <= token.startSeconds ||
      token.endSeconds > asset.durationSeconds + 0.001 ||
      /[\p{L}\p{N}]/u.test(asset.text.slice(offset, token.startOffset)) ||
      !/[\p{L}\p{N}]/u.test(
        asset.text.slice(token.startOffset, token.endOffset),
      )
    )
      return null;
    offset = token.endOffset;
    time = token.endSeconds;
  }
  return /[\p{L}\p{N}]/u.test(asset.text.slice(offset)) ? null : candidate;
}

export function activeAudioToken(
  alignment: AudioAlignment,
  seconds: number,
): number {
  if (!Number.isFinite(seconds) || seconds < 0) return -1;
  let left = 0,
    right = alignment.tokens.length - 1;
  while (left <= right) {
    const middle = (left + right) >>> 1,
      token = alignment.tokens[middle]!;
    if (seconds < token.startSeconds) right = middle - 1;
    else if (seconds >= token.endSeconds) left = middle + 1;
    else return middle;
  }
  return -1;
}

export function findAudioSample(
  manifest: unknown,
  text: string,
  locale: string,
): AudioAsset | null {
  if (!manifest || typeof manifest !== "object") return null;
  const data = manifest as { schemaVersion?: unknown; assets?: unknown };
  if (data.schemaVersion !== 1 || !Array.isArray(data.assets)) return null;
  const language = locale.toLowerCase().split("-")[0];
  if (language !== "zh" && language !== "en" && language !== "vi") return null;
  const expectedText = text.normalize("NFC").trim();
  const sample = data.assets.find((item: unknown) => {
    if (!item || typeof item !== "object") return false;
    const a = item as AudioAsset;
    return (
      a.language === language &&
      typeof a.text === "string" &&
      a.text.normalize("NFC").trim() === expectedText &&
      typeof a.src === "string" &&
      new RegExp(`^/audio/${language}/[a-f0-9]{64}\\.wav$`).test(a.src) &&
      sha256.test(a.contentHash) &&
      sha256.test(a.sha256) &&
      a.src === `/audio/${language}/${a.contentHash}.wav` &&
      ((a.alignmentSrc === undefined && a.alignmentSha256 === undefined) ||
        (a.alignmentSrc === `/audio/${language}/${a.contentHash}.json` &&
          typeof a.alignmentSha256 === "string" &&
          sha256.test(a.alignmentSha256))) &&
      Number.isFinite(a.durationSeconds) &&
      a.durationSeconds > 0 &&
      Number.isInteger(a.sampleRate) &&
      a.sampleRate > 0 &&
      a.channels === 1 &&
      a.source === "local-tts" &&
      a.synthetic === true
    );
  });
  return sample ?? null;
}
