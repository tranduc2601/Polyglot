import { foldTraditionalChinese } from "./multilingual-search.js";

export const GRAMMAR_LANGUAGES = ["en", "zh", "vi"] as const;
export type GrammarLanguage = (typeof GRAMMAR_LANGUAGES)[number];

export const GRAMMAR_LEVELS = [
  "A0",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
  "HSK0",
  "HSK1",
  "HSK2",
  "HSK3",
  "HSK4",
  "HSK5",
  "HSK6",
  "HSK7-9",
] as const;
export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number];

export const GRAMMAR_DRILL_KINDS = [
  "cloze",
  "reflex_choice",
  "tile_order",
  "spot_error",
  "audio_recall",
] as const;
export type GrammarDrillKind = (typeof GRAMMAR_DRILL_KINDS)[number];

export interface GrammarLocalizedText {
  vi: string;
  en: string;
  zh: string;
}

export interface GrammarExample {
  target: string;
  pinyin?: string;
  ipa?: string;
  gloss: GrammarLocalizedText;
  highlightSpan?: [number, number];
}

export interface GrammarMistake {
  wrong: string;
  right: string;
  why: GrammarLocalizedText;
}

export interface GrammarMicroDrill {
  id: string;
  kind: GrammarDrillKind;
  prompt: GrammarLocalizedText;
  stem: string;
  options?: string[];
  answer: string;
  rationale: GrammarLocalizedText;
}

export interface GrammarPoint {
  id: string;
  version: 1;
  language: GrammarLanguage;
  level: GrammarLevel;
  lessonIds: string[];
  pattern: string;
  formula: string;
  explanation: GrammarLocalizedText;
  contrastiveNote?: GrammarLocalizedText;
  examples: GrammarExample[];
  commonMistakes: GrammarMistake[];
  microDrills: GrammarMicroDrill[];
}

export interface GrammarValidationResult {
  ok: boolean;
  errors: string[];
}

const GRAMMAR_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const HAN_CHAR_RE = /\p{Script=Han}/u;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateLocalized(
  value: unknown,
  path: string,
  errors: string[],
): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object with vi, en, zh`);
    return;
  }
  for (const locale of ["vi", "en", "zh"] as const) {
    if (!isNonEmptyString(value[locale])) {
      errors.push(`${path}.${locale} must be a non-empty string`);
    }
  }
}

export function validateGrammarPoint(
  value: unknown,
): { ok: true; value: GrammarPoint } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!isRecord(value)) {
    return { ok: false, errors: ["GrammarPoint must be an object"] };
  }
  if (typeof value.id !== "string" || !GRAMMAR_ID_RE.test(value.id)) {
    errors.push("id must match /^[a-z0-9][a-z0-9-]{2,80}$/");
  }
  if (value.version !== 1) {
    errors.push("version must equal 1");
  }
  if (
    typeof value.language !== "string" ||
    !(GRAMMAR_LANGUAGES as readonly string[]).includes(value.language)
  ) {
    errors.push("language must be one of en, zh, vi");
  }
  if (
    typeof value.level !== "string" ||
    !(GRAMMAR_LEVELS as readonly string[]).includes(value.level)
  ) {
    errors.push("level must be a valid CEFR or HSK level");
  }
  if (
    !Array.isArray(value.lessonIds) ||
    value.lessonIds.length === 0 ||
    !value.lessonIds.every(isNonEmptyString)
  ) {
    errors.push("lessonIds must be a non-empty array of non-empty strings");
  }
  if (!isNonEmptyString(value.pattern)) {
    errors.push("pattern must be a non-empty string");
  }
  if (!isNonEmptyString(value.formula)) {
    errors.push("formula must be a non-empty string");
  }
  validateLocalized(value.explanation, "explanation", errors);
  if (value.contrastiveNote !== undefined) {
    validateLocalized(value.contrastiveNote, "contrastiveNote", errors);
  }
  if (
    !Array.isArray(value.examples) ||
    value.examples.length < 2 ||
    value.examples.length > 3
  ) {
    errors.push("examples must contain 2 to 3 items");
  } else {
    value.examples.forEach((example, idx) => {
      if (!isRecord(example)) {
        errors.push(`examples[${idx}] must be an object`);
        return;
      }
      if (!isNonEmptyString(example.target)) {
        errors.push(`examples[${idx}].target must be a non-empty string`);
      }
      if (example.pinyin !== undefined && !isNonEmptyString(example.pinyin)) {
        errors.push(`examples[${idx}].pinyin must be a non-empty string`);
      }
      if (example.ipa !== undefined && !isNonEmptyString(example.ipa)) {
        errors.push(`examples[${idx}].ipa must be a non-empty string`);
      }
      validateLocalized(example.gloss, `examples[${idx}].gloss`, errors);
      if (example.highlightSpan !== undefined) {
        const span = example.highlightSpan;
        const targetLen =
          typeof example.target === "string" ? example.target.length : 0;
        if (
          !Array.isArray(span) ||
          span.length !== 2 ||
          !Number.isInteger(span[0]) ||
          !Number.isInteger(span[1]) ||
          span[0] < 0 ||
          span[1] <= span[0] ||
          span[1] > targetLen
        ) {
          errors.push(`examples[${idx}].highlightSpan is out of bounds`);
        }
      }
    });
  }
  if (
    !Array.isArray(value.commonMistakes) ||
    value.commonMistakes.length < 1 ||
    value.commonMistakes.length > 2
  ) {
    errors.push("commonMistakes must contain 1 to 2 items");
  } else {
    value.commonMistakes.forEach((mistake, idx) => {
      if (!isRecord(mistake)) {
        errors.push(`commonMistakes[${idx}] must be an object`);
        return;
      }
      if (!isNonEmptyString(mistake.wrong)) {
        errors.push(`commonMistakes[${idx}].wrong must be a non-empty string`);
      }
      if (!isNonEmptyString(mistake.right)) {
        errors.push(`commonMistakes[${idx}].right must be a non-empty string`);
      }
      validateLocalized(mistake.why, `commonMistakes[${idx}].why`, errors);
    });
  }
  if (
    !Array.isArray(value.microDrills) ||
    value.microDrills.length < 3 ||
    value.microDrills.length > 5
  ) {
    errors.push("microDrills must contain 3 to 5 items");
  } else {
    value.microDrills.forEach((drill, idx) => {
      if (!isRecord(drill)) {
        errors.push(`microDrills[${idx}] must be an object`);
        return;
      }
      if (!isNonEmptyString(drill.id)) {
        errors.push(`microDrills[${idx}].id must be a non-empty string`);
      }
      if (
        typeof drill.kind !== "string" ||
        !(GRAMMAR_DRILL_KINDS as readonly string[]).includes(drill.kind)
      ) {
        errors.push(`microDrills[${idx}].kind is invalid`);
      }
      validateLocalized(drill.prompt, `microDrills[${idx}].prompt`, errors);
      if (!isNonEmptyString(drill.stem)) {
        errors.push(`microDrills[${idx}].stem must be a non-empty string`);
      }
      if (drill.kind === "reflex_choice") {
        if (
          !Array.isArray(drill.options) ||
          drill.options.length < 2 ||
          !drill.options.every(isNonEmptyString)
        ) {
          errors.push(`microDrills[${idx}].options must have at least 2 items`);
        }
      } else if (drill.options !== undefined) {
        if (
          !Array.isArray(drill.options) ||
          !drill.options.every(isNonEmptyString)
        ) {
          errors.push(`microDrills[${idx}].options must be non-empty strings`);
        }
      }
      if (!isNonEmptyString(drill.answer)) {
        errors.push(`microDrills[${idx}].answer must be a non-empty string`);
      }
      validateLocalized(drill.rationale, `microDrills[${idx}].rationale`, errors);
    });
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: value as unknown as GrammarPoint };
}

export function normalizeGrammarAnswer(value: string): string {
  const folded = foldTraditionalChinese(value.normalize("NFKC"))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (HAN_CHAR_RE.test(folded)) {
    return folded.replace(/\s+/g, "");
  }
  return folded;
}

export function evaluateGrammarDrill(
  drill: GrammarMicroDrill,
  submission: { text?: string; tiles?: string[] },
): { passed: boolean; normalizedExpected: string; normalizedActual: string } {
  const normalizedExpected = normalizeGrammarAnswer(drill.answer);
  const rawActual = Array.isArray(submission.tiles)
    ? submission.tiles.join(HAN_CHAR_RE.test(drill.answer) ? "" : " ")
    : (submission.text ?? "");
  const normalizedActual = normalizeGrammarAnswer(rawActual);
  return {
    passed: Boolean(normalizedActual && normalizedActual === normalizedExpected),
    normalizedExpected,
    normalizedActual,
  };
}
