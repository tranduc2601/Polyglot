import {
  audioAlignment,
  findAudioSample,
  type AudioAsset,
} from "../../../packages/contracts/audio.js";
import {
  selectOptimalAudioSources,
  type CompressedAudioManifest,
  type CompressedAudioVariant,
} from "../../../packages/contracts/audio-codec.js";

const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;

export interface VerifiedAudioPayload {
  blob: Blob;
  codec: "opus" | "aac" | "wav";
  src: string;
  mimeType: string;
  primingOffsetSeconds: number;
}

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
/**
 * Resolves static/audio asset paths against optional `VITE_CDN_BASE_URL` while rejecting
 * unsafe protocols so local relative delivery remains zero-config and $0 by default.
 */
export function resolveCdnAssetUrl(path: string, cdnBase?: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const rawBase =
    (cdnBase ?? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_CDN_BASE_URL)?.trim() ??
    "";
  if (!rawBase) return path;
  try {
    const parsed = new URL(rawBase);
    const isLocalHttp =
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
    if (parsed.protocol !== "https:" && !isLocalHttp) {
      return path;
    }
    const basePath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${basePath}${normalizedPath}`;
  } catch {
    return path;
  }
}

export async function readVerifiedAudio(
  src: string,
  sha256: string,
  signal: AbortSignal,
  mimeType = "audio/wav",
): Promise<Blob> {
  if (!SHA256_HEX_RE.test(sha256)) {
    throw new Error("Invalid audio SHA-256 reference");
  }
  const response = await fetch(resolveCdnAssetUrl(src), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    cache: "no-cache",
  });
  const bytes = await readBytes(response, 20 * 1024 * 1024);
  if (hex(await crypto.subtle.digest("SHA-256", bytes)) !== sha256)
    throw new Error("Audio integrity check failed");
  return new Blob([bytes], { type: mimeType });
}

function resolveCompressedVariant(
  asset: AudioAsset,
  compressed: CompressedAudioManifest | CompressedAudioVariant | null | undefined,
): CompressedAudioVariant | undefined {
  if (!compressed || typeof compressed !== "object") return undefined;
  let variant: CompressedAudioVariant | undefined;
  if (
    "variants" in compressed &&
    compressed.variants &&
    typeof compressed.variants === "object" &&
    !Array.isArray(compressed.variants)
  ) {
    variant = compressed.variants[asset.src];
  } else {
    variant = compressed as CompressedAudioVariant;
  }
  if (!variant || typeof variant !== "object") return undefined;
  if (
    typeof variant.sourceWavSha256 === "string" &&
    variant.sourceWavSha256 !== asset.sha256
  ) {
    return undefined;
  }
  return variant;
}

export async function readVerifiedAudioAsset(
  asset: AudioAsset,
  compressed: CompressedAudioManifest | CompressedAudioVariant | null | undefined,
  signal: AbortSignal,
  canPlay?: (mimeType: string) => boolean,
): Promise<VerifiedAudioPayload> {
  const variant = resolveCompressedVariant(asset, compressed);
  const candidates = selectOptimalAudioSources(asset, variant, canPlay);
  let lastError: unknown;

  for (const candidate of candidates) {
    const expectedSha = candidate.codec === "wav" ? asset.sha256 : candidate.sha256;
    if (typeof expectedSha !== "string" || !SHA256_HEX_RE.test(expectedSha)) {
      continue;
    }
    try {
      const blob = await readVerifiedAudio(
        candidate.src,
        expectedSha,
        signal,
        candidate.mimeType,
      );
      return {
        blob,
        codec: candidate.codec,
        src: candidate.src,
        mimeType: candidate.mimeType,
        primingOffsetSeconds: candidate.primingOffsetSeconds ?? 0,
      };
    } catch (err) {
      if (signal.aborted) throw err;
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Audio unavailable");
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
  let parsed: Record<string, unknown> & { alignment?: AudioAsset["alignment"] };
  try {
    const raw = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw new Error("Invalid audio metadata");
    parsed = raw as Record<string, unknown> & { alignment?: AudioAsset["alignment"] };
  } catch {
    throw new Error("Invalid audio metadata");
  }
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
let compressedAudioManifestPromise: Promise<CompressedAudioManifest | null> | undefined;
const audioSampleLookupCache = new Map<string, Promise<AudioAsset | null>>();
const compressedVariantLookupCache = new Map<
  string,
  Promise<CompressedAudioManifest | null>
>();

export function resetCompressedAudioManifestCacheForTests(): void {
  compressedAudioManifestPromise = undefined;
  compressedVariantLookupCache.clear();
}

export async function lookupAudioSample(
  text: string,
  locale: string,
  signal?: AbortSignal,
): Promise<AudioAsset | null> {
  const language = locale.toLowerCase().split("-")[0];
  if (language !== "zh" && language !== "en" && language !== "vi") return null;
  const normalized = text.normalize("NFC").trim();
  if (!normalized) return null;
  const digest = await textDigest(normalized);
  if (signal?.aborted) return null;
  const cacheKey = `${language}:${digest}`;
  let pending = audioSampleLookupCache.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      try {
        const lookupUrl = resolveCdnAssetUrl(
          `/audio/lookup?language=${encodeURIComponent(language)}&textSha256=${encodeURIComponent(digest)}`,
        );
        const response = await fetch(lookupUrl, {
          cache: "no-cache",
          signal: AbortSignal.timeout(5000),
        });
        if (response.ok) {
          const payload = (await response.json()) as unknown;
          return findAudioSample(payload, text, locale);
        }
      } catch {}
      const catalog = await loadAudioCatalog();
      return findAudioSample(catalog, text, locale);
    })().catch((err) => {
      audioSampleLookupCache.delete(cacheKey);
      throw err;
    });
    audioSampleLookupCache.set(cacheKey, pending);
  }
  return pending;
}

export function lookupCompressedAudioVariant(
  src: string,
  signal?: AbortSignal,
): Promise<CompressedAudioManifest | null> {
  if (!/^\/audio\/(?:en|zh|vi)\/[a-f0-9]{64}\.wav$/.test(src)) {
    return loadCompressedAudioManifest();
  }
  let pending = compressedVariantLookupCache.get(src);
  if (!pending) {
    pending = (async () => {
      try {
        const lookupUrl = resolveCdnAssetUrl(
          `/audio-compressed/lookup?src=${encodeURIComponent(src)}`,
        );
        const response = await fetch(lookupUrl, {
          cache: "no-cache",
          signal: signal
            ? AbortSignal.any([signal, AbortSignal.timeout(5000)])
            : AbortSignal.timeout(5000),
        });
        if (response.ok) {
          const parsed = (await response.json()) as unknown;
          if (
            parsed &&
            typeof parsed === "object" &&
            !Array.isArray(parsed) &&
            typeof (parsed as { variants?: unknown }).variants === "object" &&
            (parsed as { variants?: unknown }).variants !== null &&
            !Array.isArray((parsed as { variants?: unknown }).variants)
          ) {
            return parsed as CompressedAudioManifest;
          }
        }
      } catch {
        if (signal?.aborted) return null;
      }
      return loadCompressedAudioManifest();
    })().catch(() => {
      compressedVariantLookupCache.delete(src);
      return null;
    });
    compressedVariantLookupCache.set(src, pending);
  }
  return pending;
}

/**
 * Optional single-flight loader for `/audio-compressed/audio-compressed-manifest.json`.
 * Returns `null` silently on 404 or invalid payload so dev mode and offline fallback stay intact.
 */
export function loadCompressedAudioManifest(): Promise<CompressedAudioManifest | null> {
  compressedAudioManifestPromise ??= fetch(
    resolveCdnAssetUrl("/audio-compressed/audio-compressed-manifest.json"),
    {
      cache: "no-cache",
      signal: AbortSignal.timeout(5000),
    },
  )
    .then(async (response) => {
      if (!response.ok) return null;
      const parsed = (await response.json()) as unknown;
      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        typeof (parsed as { variants?: unknown }).variants !== "object" ||
        (parsed as { variants?: unknown }).variants === null ||
        Array.isArray((parsed as { variants?: unknown }).variants)
      ) {
        return null;
      }
      return parsed as CompressedAudioManifest;
    })
    .catch(() => null);
  return compressedAudioManifestPromise;
}

/**
 * Single-flight loader for the verified local audio manifest (`/audio/manifest.json`).
 */
export function loadAudioCatalog(): Promise<unknown> {
  audioCatalogPromise ??= fetch(resolveCdnAssetUrl("/audio/manifest.json"), {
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
