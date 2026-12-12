import {
  scoreDevToolsSignals,
  type DevToolsScoreResult,
  type DevToolsSignalSample,
} from "../../../packages/contracts/exam-devtools.js";

const NATIVE_CONSOLE_REFS = (() => {
  const fnToString = Function.prototype.toString;
  const checkNative = (fn: unknown): boolean => {
    if (typeof fn !== "function") return false;
    try {
      return fnToString.call(fn).includes("[native code]");
    } catch {
      return false;
    }
  };
  return Object.freeze({
    log: console.log,
    table: console.table,
    dir: console.dir,
    debug: console.debug,
    fnToString,
    tableInitiallyNative: checkNative(console.table),
    logInitiallyNative: checkNative(console.log),
  });
})();

export function detectConsoleTamper(targetConsole: Console = console): boolean {
  try {
    const t = targetConsole.table;
    const l = targetConsole.log;
    const d = targetConsole.dir;
    const g = targetConsole.debug;
    if (
      typeof t !== "function" ||
      typeof l !== "function" ||
      typeof d !== "function" ||
      typeof g !== "function"
    ) {
      return true;
    }
    if (t === l || t === g) {
      return true;
    }
    if (
      t !== NATIVE_CONSOLE_REFS.table ||
      l !== NATIVE_CONSOLE_REFS.log ||
      d !== NATIVE_CONSOLE_REFS.dir ||
      g !== NATIVE_CONSOLE_REFS.debug
    ) {
      return true;
    }
    if (
      NATIVE_CONSOLE_REFS.tableInitiallyNative &&
      !NATIVE_CONSOLE_REFS.fnToString.call(t).includes("[native code]")
    ) {
      return true;
    }
    if (
      NATIVE_CONSOLE_REFS.logInitiallyNative &&
      !NATIVE_CONSOLE_REFS.fnToString.call(l).includes("[native code]")
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function isMobileOrNarrowViewport(): boolean {
  if (typeof window === "undefined") return false;
  const w = window.innerWidth || 0;
  const h = window.innerHeight || 0;
  if (w > 0 && w < 768) return true;
  if (h > 0 && h < 500) return true;
  try {
    if (window.matchMedia?.("(pointer: coarse)").matches) return true;
  } catch {}
  if (
    typeof navigator !== "undefined" &&
    /Mobi|Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "")
  ) {
    return true;
  }
  return false;
}

function measureWindowDeltaTriggered(isMobile: boolean): boolean {
  if (isMobile || typeof window === "undefined") return false;
  const widthDiff = (window.outerWidth || 0) - (window.innerWidth || 0);
  const heightDiff = (window.outerHeight || 0) - (window.innerHeight || 0);
  return widthDiff > 220 || heightDiff > 240;
}

function measureConsoleLatencyMs(): number {
  try {
    const start = performance.now();
    NATIVE_CONSOLE_REFS.table.call(console, []);
    const end = performance.now();
    return Math.max(0, end - start);
  } catch {
    return 0;
  }
}

function measureFormatterTrapTriggered(): boolean {
  let triggered = false;
  try {
    const probe: Record<string, unknown> = {};
    Object.defineProperty(probe, "id", {
      get() {
        triggered = true;
        return "";
      },
      configurable: true,
    });
    NATIVE_CONSOLE_REFS.debug.call(console, probe);
  } catch {}
  return triggered;
}

function measureBoundedDebuggerLatencyMs(allowed: boolean): number {
  if (!allowed || typeof document !== "undefined" && document.hidden) {
    return 0;
  }
  const start = performance.now();
  debugger;
  const end = performance.now();
  return Math.max(0, end - start);
}

export function probeDevToolsSignals(options: {
  presentationMode: "basic" | "cinematic";
  allowDebuggerProbe: boolean;
}): DevToolsSignalSample {
  const isMobileOrNarrow = isMobileOrNarrowViewport();
  const windowDeltaTriggered = measureWindowDeltaTriggered(isMobileOrNarrow);
  const consoleTampered = detectConsoleTamper(console);
  const consoleLatencyMs = measureConsoleLatencyMs();
  const formatterTriggered = measureFormatterTrapTriggered();
  const debuggerLatencyMs = measureBoundedDebuggerLatencyMs(
    options.allowDebuggerProbe && !isMobileOrNarrow,
  );

  return {
    windowDeltaTriggered,
    isMobileOrNarrow,
    consoleLatencyMs,
    consoleTampered,
    formatterTriggered,
    debuggerLatencyMs,
    presentationMode: options.presentationMode,
  };
}

export function evaluateExamDevToolsGuard(options: {
  presentationMode: "basic" | "cinematic";
  allowDebuggerProbe: boolean;
}): DevToolsScoreResult {
  const sample = probeDevToolsSignals(options);
  return scoreDevToolsSignals(sample);
}

export interface ExamDevToolsReportPayload {
  score: number;
  flagged: boolean;
  reasons: string[];
  presentationMode: "basic" | "cinematic";
}

export function startExamDevToolsGuard(config: {
  attemptId: string;
  attemptKind: "placement" | "mock" | "checkpoint";
  presentationMode: "basic" | "cinematic";
  report: (payload: ExamDevToolsReportPayload) => Promise<void>;
  intervalMs?: number;
  maxSweeps?: number;
  maxDebuggerProbes?: number;
}): () => void {
  let stopped = false;
  let sweeps = 0;
  let debuggerProbes = 0;
  let lastReportedScore = 0;
  const maxSweeps = config.maxSweeps ?? 6;
  const maxDebuggerProbes = config.maxDebuggerProbes ?? 2;
  const intervalMs = config.intervalMs ?? 8000;

  const runSweep = () => {
    if (stopped || sweeps >= maxSweeps) return;
    sweeps += 1;
    const allowDebuggerProbe = debuggerProbes < maxDebuggerProbes;
    if (allowDebuggerProbe) debuggerProbes += 1;
    const sample = probeDevToolsSignals({
      presentationMode: config.presentationMode,
      allowDebuggerProbe,
    });
    if (sample.debuggerLatencyMs > 250) {
      debuggerProbes = maxDebuggerProbes;
    }
    const result = scoreDevToolsSignals(sample);
    if ((result.score >= 30 || result.flagged) && result.score > lastReportedScore) {
      lastReportedScore = result.score;
      void config
        .report({
          score: result.score,
          flagged: result.flagged,
          reasons: result.reasons,
          presentationMode: config.presentationMode,
        })
        .catch(() => {});
    }
  };

  const timer = setInterval(runSweep, intervalMs);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
