export function checkSloHealth(options?: {
  baseUrl?: string;
  internalKey?: string;
  maxErrorRatio?: number;
  maxP99Ms?: number;
}): Promise<{
  ok: boolean;
  checkedAt: string;
  liveOk: boolean;
  readyOk: boolean;
  metricsOk: boolean;
  totalRequests: number;
  totalErrors: number;
  errorRatio: number;
  worstP99Ms: number;
  breaches: string[];
}>;
