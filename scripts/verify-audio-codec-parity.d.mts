export const MAX_PARITY_DRIFT_MS: number;
export const MAX_PARITY_CHAO_MAE: number;
export const MIN_PARITY_CORRELATION: number;
export const MIN_VOICED_RECALL: number;

export interface ParityMetricInput {
  driftMs: number;
  mae: number;
  correlation: number;
  voicedRecall?: number;
  pacingRegression?: boolean;
  boundaryMismatch?: boolean;
}

export interface ParitySampleResult {
  id: string;
  language: string;
  src: string;
  driftMs: number;
  mae: number;
  correlation: number;
  voicedRecall: number;
  pacingRegression: boolean;
  boundaryMismatch: boolean;
  voicedWav: number;
  voicedOpus: number;
  ok: boolean;
  reasons: string[];
}

export interface CodecParityReport {
  ok: boolean;
  checked: number;
  maxDriftMs: number;
  meanChaoMae: number;
  minCorrelation: number;
  failures: ParitySampleResult[];
  samples: ParitySampleResult[];
}

export function evaluateParityMetrics(input: ParityMetricInput): {
  ok: boolean;
  reasons: string[];
};

export function verifyCodecParity(options?: {
  publicRoot?: string;
  compressedRoot?: string;
  sampleCount?: number;
}): Promise<CodecParityReport>;

export function parseParityCliArgs(argv: string[]): {
  publicRoot: string;
  compressedRoot: string;
  sampleCount: number;
};
