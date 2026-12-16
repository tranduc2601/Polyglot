export function runLatencyBench(options?: {
  iterations?: number;
  createService?: unknown;
  createAppCache?: unknown;
}): Promise<{
  ok: boolean;
  runtimeBacked: boolean;
  iterations: number;
  loaderCalls: number;
  totalMs: number;
  throughputRps: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  metricsVerified: boolean;
}>;
