import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const CANARY_STAGES = [5, 25, 100];

export function nextCanaryWeight(currentWeight) {
  const idx = CANARY_STAGES.indexOf(Number(currentWeight));
  if (idx < 0) return CANARY_STAGES[0];
  return CANARY_STAGES[Math.min(CANARY_STAGES.length - 1, idx + 1)];
}

/**
 * Evaluates canary health telemetry (5xx error ratio & P99 latency) and either advances
 * weight along `5 -> 25 -> 100` or triggers automatic rollback (`canaryWeight: 0`).
 */
export function evaluateCanaryStep(input) {
  const currentWeight = Number(input.currentWeight ?? 5);
  const maxErrorRatio = Number(input.maxErrorRatio ?? 0.01);
  const maxP99Ms = Number(input.maxP99Ms ?? 1000);
  const errorRatio = Number(input.errorRatio ?? 0);
  const p99Ms = Number(input.p99Ms ?? 0);

  const breaches = [];
  if (errorRatio > maxErrorRatio) breaches.push(`error_ratio:${errorRatio}`);
  if (p99Ms > maxP99Ms) breaches.push(`p99_ms:${p99Ms}`);

  if (breaches.length > 0) {
    return {
      ok: false,
      action: "rollback",
      rollback: true,
      stableWeight: 100,
      canaryWeight: 0,
      breaches,
    };
  }

  const nextWeight = nextCanaryWeight(currentWeight);
  return {
    ok: true,
    action: nextWeight === 100 && currentWeight === 100 ? "complete" : "promote",
    rollback: false,
    stableWeight: 100 - nextWeight,
    canaryWeight: nextWeight,
    breaches: [],
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const currentWeight = Number(process.argv.find((a) => a.startsWith("--weight="))?.slice(9) ?? "5");
  const errorRatio = Number(process.argv.find((a) => a.startsWith("--error-ratio="))?.slice(14) ?? "0");
  const p99Ms = Number(process.argv.find((a) => a.startsWith("--p99-ms="))?.slice(9) ?? "120");
  const decision = evaluateCanaryStep({ currentWeight, errorRatio, p99Ms });
  console.log(JSON.stringify(decision, null, 2));
  if (decision.rollback) process.exitCode = 1;
}
