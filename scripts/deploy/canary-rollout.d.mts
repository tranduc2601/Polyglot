export const CANARY_STAGES: readonly number[];
export function nextCanaryWeight(currentWeight: number): number;
export function evaluateCanaryStep(input: {
  currentWeight?: number;
  errorRatio?: number;
  p99Ms?: number;
  maxErrorRatio?: number;
  maxP99Ms?: number;
}): {
  ok: boolean;
  action: "promote" | "complete" | "rollback";
  rollback: boolean;
  stableWeight: number;
  canaryWeight: number;
  breaches: string[];
};
