export type DevToolsSignalReason =
  | "window_delta"
  | "console_latency"
  | "console_tamper"
  | "formatter_getter"
  | "debugger_pause";

export interface DevToolsSignalSample {
  windowDeltaTriggered: boolean;
  isMobileOrNarrow: boolean;
  consoleLatencyMs: number;
  consoleTampered: boolean;
  formatterTriggered: boolean;
  debuggerLatencyMs: number;
  presentationMode: "basic" | "cinematic";
}

export interface DevToolsScoreResult {
  score: number;
  flagged: boolean;
  reasons: DevToolsSignalReason[];
  certifiedExamScore: false;
}

export const DEVTOOLS_FLAG_THRESHOLD = 55;

export function scoreDevToolsSignals(
  sample: DevToolsSignalSample,
): DevToolsScoreResult {
  let score = 0;
  const reasons: DevToolsSignalReason[] = [];

  if (!sample.isMobileOrNarrow && sample.windowDeltaTriggered) {
    score += 25;
    reasons.push("window_delta");
  }

  if (
    Number.isFinite(sample.consoleLatencyMs) &&
    sample.consoleLatencyMs >= 35
  ) {
    score += 20;
    reasons.push("console_latency");
  }

  if (sample.consoleTampered) {
    score += 35;
    reasons.push("console_tamper");
  }

  if (sample.formatterTriggered) {
    score += 30;
    reasons.push("formatter_getter");
  }

  if (
    Number.isFinite(sample.debuggerLatencyMs) &&
    sample.debuggerLatencyMs >= 80
  ) {
    score += 40;
    reasons.push("debugger_pause");
  }

  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  return {
    score: clamped,
    flagged: clamped >= DEVTOOLS_FLAG_THRESHOLD,
    reasons,
    certifiedExamScore: false,
  };
}
