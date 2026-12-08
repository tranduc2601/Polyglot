export interface MediaFootprint {
  publicRoot: string;
  audio: {
    wavCount: number;
    wavBytes: number;
    jsonCount: number;
    jsonBytes: number;
    otherBytes: number;
    totalBytes: number;
  };
  textures: {
    count: number;
    totalBytes: number;
    files: { name: string; bytes: number }[];
  };
  assistantPngBytes: number;
}

export function safeJoin(baseDir: string, relPath: string): string;
export function validateOutputDirectorySafety(outDir: string, publicRoot: string, allowInPlace?: boolean): string;
export function analyzeMediaFootprint(publicRoot: string): Promise<MediaFootprint>;
export function convertTexturesToWebp(opts: { publicRoot: string; outDir: string; allowInPlace?: boolean }): Promise<{
  convertedFiles: { tier: string; sourceName: string; relativePath: string; sourceBytes: number; outputBytes: number; savingsPercent: number; sha256: string }[];
  totalSourceBytes: number;
  totalWebp2kBytes: number;
  totalWebp1kBytes: number;
}>;
export function convertAudioSampleToOpusAac(opts: {
  publicRoot: string;
  outDir: string;
  sampleCount?: number;
  all?: boolean;
  concurrency?: number;
  allowInPlace?: boolean;
  resume?: boolean;
}): Promise<{
  convertedCount: number;
  totalAvailableWavs: number;
  sourceBytes: number;
  opusTotalBytes: number;
  aacTotalBytes: number;
  opusSavingsPercent: number;
  aacSavingsPercent: number;
  entries: {
    sourceRelativePath: string;
    sourceBytes: number;
    durationSeconds: number;
    opus: { relativePath: string; bytes: number; sha256: string; durationDeltaMs: number; savingsPercent: number };
    aac: { relativePath: string; bytes: number; sha256: string; durationDeltaMs: number; savingsPercent: number };
  }[];
}>;
export function verifyStagedMediaManifest(manifestPath: string, stagedRoot: string): Promise<{ ok: boolean; checkedFiles: number; generatedAt: string }>;
export function runMediaOptimization(opts: {
  publicRoot?: string;
  outDir: string;
  textures?: boolean;
  audioSample?: number;
  audioAll?: boolean;
  concurrency?: number;
  allowInPlace?: boolean;
  resume?: boolean;
}): Promise<{
  manifestPath: string;
  manifest: {
    schemaVersion: number;
    generatedAt: string;
    publicRoot: string;
    footprint: MediaFootprint;
    summary: Record<string, unknown>;
    textures: { tier: string; sourceName: string; relativePath: string; sourceBytes: number; outputBytes: number; savingsPercent: number; sha256: string }[];
    audio: {
      sourceRelativePath: string;
      sourceBytes: number;
      durationSeconds: number;
      opus: { relativePath: string; bytes: number; sha256: string; durationDeltaMs: number; savingsPercent: number };
      aac: { relativePath: string; bytes: number; sha256: string; durationDeltaMs: number; savingsPercent: number };
    }[];
  };
  textures: Awaited<ReturnType<typeof convertTexturesToWebp>>;
  audio: Awaited<ReturnType<typeof convertAudioSampleToOpusAac>>;
}>;
