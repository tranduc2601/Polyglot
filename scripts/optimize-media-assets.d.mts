export const MAX_AUDIO_DURATION_DRIFT_SECONDS: number;
export const OPUS_PRE_SKIP_MS: number;
export const AAC_PRIMING_MS: number;

export interface TranscodedAudioCodecEntry {
  bytes: number;
  sha256: string;
  durationDeltaMs: number;
  savingsPercent: number;
  preSkipMs?: number;
  primingMs?: number;
}

export interface StagedAudioCodecEntry extends TranscodedAudioCodecEntry {
  relativePath: string;
}

export interface AudioEntryRecord {
  sourceRelativePath: string;
  sourceBytes: number;
  sourceWavSha256: string;
  durationSeconds: number;
  reused: boolean;
  opus: StagedAudioCodecEntry;
  aac?: StagedAudioCodecEntry;
}

export interface CliMediaOptions {
  publicRoot: string;
  outDir: string;
  textures: boolean;
  audioSample: number;
  audioAll: boolean;
  concurrency: number;
  verifyOnly: boolean;
  allowInPlace: boolean;
  resume: boolean;
  activeOnly: boolean;
  dualAac: boolean;
}

export function safeJoin(baseDir: string, relPath: string): string;
export function validateOutputDirectorySafety(
  outDir: string,
  publicRoot: string,
  allowInPlace?: boolean,
): string;
export function analyzeMediaFootprint(publicRoot: string): Promise<{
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
    files: Array<{ name: string; bytes: number }>;
  };
  assistantPngBytes: number;
}>;
export function buildOpusFfmpegArgs(wavPath: string, oggPath: string): string[];
export function buildAacFfmpegArgs(wavPath: string, m4aPath: string): string[];
export function transcodeAudioVariant(options: {
  wavPath: string;
  opusPath: string;
  aacPath?: string | null;
  maxDriftSeconds?: number;
}): Promise<{
  sourceBytes: number;
  sourceWavSha256: string;
  durationSeconds: number;
  opus: TranscodedAudioCodecEntry;
  aac?: TranscodedAudioCodecEntry;
}>;
export function transcodeWavPair(options: {
  wavPath: string;
  opusPath: string;
  aacPath: string;
}): Promise<{
  sourceBytes: number;
  sourceWavSha256: string;
  durationSeconds: number;
  opus: TranscodedAudioCodecEntry;
  aac?: TranscodedAudioCodecEntry;
}>;
export function convertAudioSampleToOpusAac(options: {
  publicRoot: string;
  outDir: string;
  sampleCount?: number;
  all?: boolean;
  concurrency?: number;
  allowInPlace?: boolean;
  resume?: boolean;
  activeOnly?: boolean;
  dualAac?: boolean;
}): Promise<{
  convertedCount: number;
  totalAvailableWavs: number;
  sourceBytes: number;
  opusTotalBytes: number;
  aacTotalBytes: number;
  opusSavingsPercent: number;
  aacSavingsPercent: number;
  entries: AudioEntryRecord[];
}>;
export function verifyStagedMediaManifest(
  manifestPath: string,
  stagedRoot: string,
): Promise<{ ok: boolean; checkedFiles: number; generatedAt: string }>;
export function runMediaOptimization(options: {
  publicRoot?: string;
  outDir: string;
  textures?: boolean;
  audioSample?: number;
  audioAll?: boolean;
  concurrency?: number;
  allowInPlace?: boolean;
  resume?: boolean;
  activeOnly?: boolean;
  dualAac?: boolean;
}): Promise<{
  manifestPath: string;
  manifest: {
    schemaVersion: number;
    generatedAt: string;
    publicRoot: string;
    footprint: Awaited<ReturnType<typeof analyzeMediaFootprint>>;
    summary: {
      textures: {
        count: number;
        totalSourceBytes: number;
        totalWebp2kBytes: number;
        totalWebp1kBytes: number;
      };
      audio: {
        convertedCount: number;
        totalAvailableWavs: number;
        sourceBytes: number;
        opusTotalBytes: number;
        aacTotalBytes: number;
        opusSavingsPercent: number;
        aacSavingsPercent: number;
      };
    };
    textures: Array<{
      tier: string;
      sourceName: string;
      relativePath: string;
      sourceBytes: number;
      outputBytes: number;
      savingsPercent: number;
      sha256: string;
    }>;
    audio: AudioEntryRecord[];
  };
  textures: {
    convertedFiles: Array<{
      tier: string;
      sourceName: string;
      relativePath: string;
      sourceBytes: number;
      outputBytes: number;
      savingsPercent: number;
      sha256: string;
    }>;
    totalSourceBytes: number;
    totalWebp2kBytes: number;
    totalWebp1kBytes: number;
  };
  audio: Awaited<ReturnType<typeof convertAudioSampleToOpusAac>>;
}>;
export function parseCliArgs(argv: string[]): CliMediaOptions;
