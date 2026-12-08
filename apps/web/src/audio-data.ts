import {
  audioAlignment,
  type AudioAsset,
} from "../../../packages/contracts/audio.js";

export async function textDigest(text: string): Promise<string> {
  return hex(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  );
}
function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
}
export async function readVerifiedAudio(
  src: string,
  sha256: string,
  signal: AbortSignal,
): Promise<Blob> {
  const response = await fetch(src, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    cache: "no-cache",
  });
  const bytes = await readBytes(response, 20 * 1024 * 1024);
  if (hex(await crypto.subtle.digest("SHA-256", bytes)) !== sha256)
    throw new Error("Audio integrity check failed");
  return new Blob([bytes], { type: "audio/wav" });
}

export async function resolveAudioAsset(
  asset: AudioAsset,
  textSha256: string,
  signal: AbortSignal,
): Promise<AudioAsset> {
  if (!asset.alignmentSrc) return asset;
  if (
    asset.alignmentSrc !== asset.src.replace(/\.wav$/, ".json") ||
    !/^[a-f0-9]{64}$/.test(asset.alignmentSha256 ?? "")
  )
    throw new Error("Invalid audio metadata reference");
  const response = await fetch(asset.alignmentSrc, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    cache: "no-cache",
  });
  const bytes = await readBytes(response, 1024 * 1024);
  if (
    hex(await crypto.subtle.digest("SHA-256", bytes)) !== asset.alignmentSha256
  )
    throw new Error("Audio metadata integrity check failed");
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("Invalid audio metadata");
  for (const key of [
    "language",
    "text",
    "src",
    "contentHash",
    "sha256",
    "durationSeconds",
    "sampleRate",
    "channels",
    "source",
    "voice",
    "synthetic",
    "reviewStatus",
  ] as const)
    if (parsed[key] !== asset[key])
      throw new Error("Audio metadata does not match this sample");
  const resolved = { ...asset, alignment: parsed.alignment };
  if (!audioAlignment(resolved, textSha256))
    throw new Error("Invalid audio alignment");
  return resolved;
}

async function readBytes(
  response: Response,
  limit: number,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!response.ok || !response.body) throw new Error("Audio unavailable");
  if (Number(response.headers.get("content-length")) > limit) {
    await response.body.cancel();
    throw new Error("Audio size limit exceeded");
  }
  const reader = response.body.getReader(),
    chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > limit) throw new Error("Audio size limit exceeded");
      chunks.push(new Uint8Array(chunk.value));
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

let audioCatalogPromise: Promise<unknown> | undefined;

/**
 * Single-flight loader for the verified local audio manifest (`/audio/manifest.json`).
 */
export function loadAudioCatalog(): Promise<unknown> {
  audioCatalogPromise ??= fetch("/audio/manifest.json", {
    cache: "no-cache",
    signal: AbortSignal.timeout(10000),
  })
    .then((response) => {
      if (!response.ok) throw new Error("Audio catalog unavailable");
      return response.json();
    })
    .catch((err) => {
      audioCatalogPromise = undefined;
      throw err;
    });
  return audioCatalogPromise;
}
