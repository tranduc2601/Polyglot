import type { Locale } from "./index.js";
import type { ClinicMistake } from "./mistake-clinic.js";
import { foldTraditionalChinese } from "./multilingual-search.js";

export type MicroDrillMode =
  | "cloze"
  | "audio_recall"
  | "reflex_choice"
  | "hanzi_stroke";

export interface MicroDrillStep {
  id: string;
  mistakeId: string;
  mode: MicroDrillMode;
  language: string;
  prompt: string;
  expectedAnswer: string;
  choices?: string[];
  hanziChar?: string;
  audioSrc?: string;
  speakText?: string;
  rationale: string;
  estimatedSeconds: number;
}

export interface RescueDrillBundle {
  steps: MicroDrillStep[];
  estimatedTotalSeconds: number;
  method: "local-clinic-micro-drill-v1";
  certifiedScore: false;
}

export interface RescueSummary {
  total: number;
  passed: number;
  passedMistakeIds: string[];
  accuracy: number;
  certifiedScore: false;
  method: "local-clinic-micro-drill-v1";
}

const SAFE_AUDIO_SRC_RE = /^\/audio\/[a-zA-Z0-9/_.-]+$/u;
const HAN_RE = /\p{Script=Han}/u;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildClozePrompt(m: ClinicMistake): string {
  const ctx = m.context?.text?.trim();
  const ans = m.expectedAnswer.trim();
  if (ctx && ans) {
    const replaced = ctx.replace(new RegExp(escapeRegExp(ans), "i"), "_____");
    if (replaced !== ctx) return `${m.prompt}\n${replaced}`;
    return `${m.prompt}\n${ctx}`;
  }
  return m.prompt;
}

function deriveMode(m: ClinicMistake): MicroDrillMode {
  if (Array.isArray(m.options) && m.options.length >= 2) {
    return "reflex_choice";
  }
  if (
    (m.context?.audio?.src && SAFE_AUDIO_SRC_RE.test(m.context.audio.src)) ||
    m.skill === "listening"
  ) {
    return "audio_recall";
  }
  if (
    (m.skill === "handwriting" || m.language === "zh") &&
    HAN_RE.test(m.expectedAnswer)
  ) {
    return "hanzi_stroke";
  }
  return "cloze";
}

/**
 * Selects up to `maxItems` diverse unresolved mistakes and packages a <=180s rescue drill bundle.
 */
export function buildRescueDrillBundle(
  mistakes: readonly ClinicMistake[],
  options?: { maxItems?: number; locale?: Locale },
): RescueDrillBundle {
  const cap = Math.max(1, Math.min(5, options?.maxItems ?? 5));
  const picked: ClinicMistake[] = [];
  const pickedIds = new Set<string>();
  const seenBuckets = new Set<string>();

  for (const m of mistakes) {
    if (picked.length >= cap) break;
    const bucket = `${m.language}::${m.skill}`;
    if (!seenBuckets.has(bucket) && !pickedIds.has(m.id)) {
      seenBuckets.add(bucket);
      pickedIds.add(m.id);
      picked.push(m);
    }
  }
  for (const m of mistakes) {
    if (picked.length >= cap) break;
    if (!pickedIds.has(m.id)) {
      pickedIds.add(m.id);
      picked.push(m);
    }
  }

  const secondsPerStep = Math.min(35, Math.floor(180 / Math.max(1, picked.length)));

  const steps: MicroDrillStep[] = picked.map((m, idx) => {
    const mode = deriveMode(m);
    const hanMatch = HAN_RE.exec(foldTraditionalChinese(m.expectedAnswer));
    const hanziChar = hanMatch ? hanMatch[0] : undefined;
    const safeAudio =
      m.context?.audio?.src && SAFE_AUDIO_SRC_RE.test(m.context.audio.src)
        ? m.context.audio.src
        : undefined;

    let choices: string[] | undefined;
    if (mode === "reflex_choice") {
      const merged = new Set<string>();
      for (const opt of m.options) {
        if (opt.trim()) merged.add(opt.trim());
        if (merged.size >= 4) break;
      }
      if (m.expectedAnswer.trim()) merged.add(m.expectedAnswer.trim());
      choices = Array.from(merged).slice(0, 4);
    }

    return {
      id: `drill-${idx}-${m.id}`,
      mistakeId: m.id,
      mode,
      language: m.language,
      prompt: mode === "cloze" ? buildClozePrompt(m) : m.prompt,
      expectedAnswer: m.expectedAnswer,
      ...(choices ? { choices } : {}),
      ...(hanziChar ? { hanziChar } : {}),
      ...(safeAudio ? { audioSrc: safeAudio } : {}),
      speakText: m.context?.text?.trim() || m.expectedAnswer,
      rationale: m.rationale,
      estimatedSeconds: secondsPerStep,
    };
  });

  const totalSec = steps.reduce((s, step) => s + step.estimatedSeconds, 0);
  return {
    steps,
    estimatedTotalSeconds: Math.min(180, totalSec),
    method: "local-clinic-micro-drill-v1",
    certifiedScore: false,
  };
}

function normalizeDrillText(value: string): string {
  return foldTraditionalChinese(value.normalize("NFKC"))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Evaluates a learner response (text answer or completed Hanzi stroke practice).
 */
export function evaluateDrillStep(
  step: MicroDrillStep,
  submission: { text?: string; strokePassed?: boolean },
): { passed: boolean; normalizedExpected: string; normalizedActual: string } {
  const normalizedExpected = normalizeDrillText(step.expectedAnswer);
  if (step.mode === "hanzi_stroke" && submission.strokePassed === true) {
    return {
      passed: true,
      normalizedExpected,
      normalizedActual: step.hanziChar ?? normalizedExpected,
    };
  }
  const normalizedActual = normalizeDrillText(submission.text ?? "");
  return {
    passed: Boolean(normalizedActual && normalizedActual === normalizedExpected),
    normalizedExpected,
    normalizedActual,
  };
}

/**
 * Aggregates micro-drill completion results without implying proficiency certification.
 */
export function computeRescueSummary(
  steps: readonly MicroDrillStep[],
  passedByStepId: Readonly<Record<string, boolean>>,
): RescueSummary {
  const passedIds = new Set<string>();
  let passed = 0;
  for (const step of steps) {
    if (passedByStepId[step.id]) {
      passed += 1;
      passedIds.add(step.mistakeId);
    }
  }
  const total = steps.length;
  return {
    total,
    passed,
    passedMistakeIds: Array.from(passedIds),
    accuracy: total > 0 ? Number((passed / total).toFixed(4)) : 0,
    certifiedScore: false,
    method: "local-clinic-micro-drill-v1",
  };
}
