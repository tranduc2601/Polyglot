import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";

export type PcmMeasure = { sampleRate: number; seconds: number };

type CachedManifest = {
  mtimeMs: number;
  size: number;
  sha256: string;
  manifest: unknown;
};

type CachedWav = {
  mtimeMs: number;
  size: number;
  sha256: string;
  measured: PcmMeasure;
};

const MAX_MANIFEST_BYTES = 32 * 1024 * 1024;
const MAX_WAV_BYTES = 20 * 1024 * 1024;
const MAX_MANIFEST_CACHE = 32;
const MAX_WAV_CACHE = 512;

const manifestCache = new Map<string, CachedManifest>();
const wavCache = new Map<string, CachedWav>();

function touchSet<T>(cache: Map<string, T>, key: string, value: T, maxEntries: number) {
  if (cache.has(key)) cache.delete(key);
  else if (cache.size >= maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

export function clearAudioManifestCaches() {
  manifestCache.clear();
  wavCache.clear();
}

export function resolveSafeMediaPath(publicRoot: string, relativeSrc: string): string {
  const root = resolve(publicRoot);
  const candidate = resolve(root, relativeSrc.replace(/^\/+/, ""));
  const rel = relative(root, candidate);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error("Audio path escapes public root");
  }
  return candidate;
}

export async function loadCachedAudioManifest(
  publicRoot: string,
): Promise<{ manifest: unknown; sha256: string }> {
  const manifestPath = resolveSafeMediaPath(publicRoot, "audio/manifest.json");
  const info = await stat(manifestPath);
  if (info.size > MAX_MANIFEST_BYTES)
    throw new Error("Audio manifest exceeds 32 MiB limit");
  const cached = manifestCache.get(manifestPath);
  if (cached && cached.mtimeMs === info.mtimeMs && cached.size === info.size) {
    touchSet(manifestCache, manifestPath, cached, MAX_MANIFEST_CACHE);
    return { manifest: cached.manifest, sha256: cached.sha256 };
  }
  const bytes = await readFile(manifestPath);
  if (bytes.length > MAX_MANIFEST_BYTES)
    throw new Error("Audio manifest exceeds 32 MiB limit");
  const entry: CachedManifest = {
    mtimeMs: info.mtimeMs,
    size: info.size,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    manifest: JSON.parse(bytes.toString("utf8")),
  };
  touchSet(manifestCache, manifestPath, entry, MAX_MANIFEST_CACHE);
  return { manifest: entry.manifest, sha256: entry.sha256 };
}

export async function verifyCachedPcmWav(
  publicRoot: string,
  asset: { src: string; sha256: string; sampleRate: number; durationSeconds: number },
  measurePcm: (wav: Buffer) => PcmMeasure,
  durationTolerance: number,
): Promise<PcmMeasure> {
  const wavPath = resolveSafeMediaPath(publicRoot, asset.src);
  const info = await stat(wavPath);
  if (info.size > MAX_WAV_BYTES)
    throw new Error("Audio WAV exceeds 20 MiB limit");
  const cached = wavCache.get(wavPath);
  let entry: CachedWav;
  if (cached && cached.mtimeMs === info.mtimeMs && cached.size === info.size) {
    touchSet(wavCache, wavPath, cached, MAX_WAV_CACHE);
    entry = cached;
  } else {
    const wav = await readFile(wavPath);
    if (wav.length > MAX_WAV_BYTES)
      throw new Error("Audio WAV exceeds 20 MiB limit");
    entry = {
      mtimeMs: info.mtimeMs,
      size: info.size,
      sha256: createHash("sha256").update(wav).digest("hex"),
      measured: measurePcm(wav),
    };
    touchSet(wavCache, wavPath, entry, MAX_WAV_CACHE);
  }
  if (entry.sha256 !== asset.sha256)
    throw new Error("Checkpoint audio bytes do not match");
  if (
    entry.measured.sampleRate !== asset.sampleRate ||
    Math.abs(entry.measured.seconds - asset.durationSeconds) > durationTolerance
  ) {
    throw new Error("Checkpoint audio duration does not match PCM frames");
  }
  return entry.measured;
}
