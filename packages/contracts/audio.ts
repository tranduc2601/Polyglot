export interface AudioAsset {
  id: string;
  language: "en" | "zh";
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
  if (language !== "zh" && language !== "en") return null;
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
