import type { AudioAlignment } from "./audio.js";
import { foldTraditionalChinese } from "./multilingual-search.js";

export interface DictationSentenceSegment {
  index: number;
  text: string;
  startSeconds: number;
  endSeconds: number;
  tokenCount: number;
}

export type DictationDiffKind = "correct" | "missing" | "extra" | "substituted";

export interface DictationDiffToken {
  kind: DictationDiffKind;
  expected?: string;
  actual?: string;
}

export interface DictationGradeResult {
  accuracy: number;
  correctCount: number;
  expectedCount: number;
  learnerCount: number;
  missedTerms: string[];
  tokens: DictationDiffToken[];
  certifiedExamScore: false;
  method: "local-token-lcs-diff";
}

const SENTENCE_END_RE = /[.!?。！？]+/u;

/**
 * Splits verified token alignment into per-sentence dictation segments with audio bounds.
 */
export function segmentAlignmentIntoSentences(
  text: string,
  alignment: AudioAlignment,
): DictationSentenceSegment[] {
  const tokens = alignment.tokens;
  if (!tokens.length) return [];

  const segments: DictationSentenceSegment[] = [];
  let sentStartOffset = tokens[0]!.startOffset;
  let sentStartSec = tokens[0]!.startSeconds;
  let count = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i]!;
    if (count === 0) {
      sentStartOffset = tok.startOffset;
      sentStartSec = tok.startSeconds;
    }
    count += 1;

    const nextTok = tokens[i + 1];
    const gapEnd = nextTok ? nextTok.startOffset : text.length;
    const gap = text.slice(tok.endOffset, gapEnd);
    const punct = SENTENCE_END_RE.exec(gap);

    if (punct || !nextTok) {
      const endOffset = punct
        ? tok.endOffset + punct.index + punct[0].length
        : gapEnd;
      const segmentText = text.slice(sentStartOffset, endOffset).trim();
      if (segmentText) {
        segments.push({
          index: segments.length,
          text: segmentText,
          startSeconds: sentStartSec,
          endSeconds: tok.endSeconds,
          tokenCount: count,
        });
      }
      count = 0;
    }
  }

  return segments;
}

/**
 * Fallback sentence splitter when no alignment metadata is present.
 */
export function segmentPlainTextIntoSentences(text: string): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const matches = clean.match(/[^.!?。！？]+[.!?。！？]?/gu);
  if (!matches) return [clean];
  return matches.map((m) => m.trim()).filter(Boolean);
}

/**
 * Tokenizes expected or learner dictation text into normalized comparable tokens.
 * Applies Traditional->Simplified folding for Mandarin and case/punctuation normalization for English.
 */
export function tokenizeForDictation(
  text: string,
  language: "en" | "zh" | "vi",
): string[] {
  const nfkc = text.normalize("NFKC").trim();
  if (!nfkc) return [];

  if (language === "zh") {
    const simplified = foldTraditionalChinese(nfkc);
    const matches = simplified.match(/\p{Script=Han}|[a-zA-Z0-9]+/gu);
    return matches ? matches.map((tok) => tok.toLowerCase()) : [];
  }

  const normalized = nfkc.normalize("NFC").replace(/[’‘`]/g, "'").toLowerCase();
  const matches = normalized.match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu);
  return matches ?? [];
}

/**
 * Grades a learner dictation attempt via O(N*M) DP LCS token diff.
 * Directional self-practice metric only (certifiedExamScore: false).
 */
export function gradeDictationAttempt(input: {
  expectedText: string;
  learnerText: string;
  language: "en" | "zh" | "vi";
}): DictationGradeResult {
  const expected = tokenizeForDictation(input.expectedText, input.language);
  const actual = tokenizeForDictation(input.learnerText, input.language);
  const n = expected.length;
  const m = actual.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (expected[i] === actual[j]) {
        dp[i]![j] = 1 + dp[i + 1]![j + 1]!;
      } else {
        dp[i]![j] = Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
      }
    }
  }

  const anchors: Array<{ i: number; j: number }> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (expected[i] === actual[j]) {
      anchors.push({ i, j });
      i += 1;
      j += 1;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      i += 1;
    } else {
      j += 1;
    }
  }
  anchors.push({ i: n, j: m });

  const tokens: DictationDiffToken[] = [];
  let prevI = 0;
  let prevJ = 0;

  for (const anchor of anchors) {
    const gapE = anchor.i - prevI;
    const gapA = anchor.j - prevJ;
    const paired = Math.min(gapE, gapA);

    for (let k = 0; k < paired; k += 1) {
      tokens.push({
        kind: "substituted",
        expected: expected[prevI + k],
        actual: actual[prevJ + k],
      });
    }
    for (let k = paired; k < gapE; k += 1) {
      tokens.push({ kind: "missing", expected: expected[prevI + k] });
    }
    for (let k = paired; k < gapA; k += 1) {
      tokens.push({ kind: "extra", actual: actual[prevJ + k] });
    }
    if (anchor.i < n && anchor.j < m) {
      tokens.push({
        kind: "correct",
        expected: expected[anchor.i],
        actual: actual[anchor.j],
      });
    }
    prevI = anchor.i + 1;
    prevJ = anchor.j + 1;
  }

  const correctCount = tokens.filter((t) => t.kind === "correct").length;
  const accuracy =
    n > 0 ? Number((correctCount / n).toFixed(4)) : m === 0 ? 1 : 0;

  const missedSet = new Set<string>();
  for (const tok of tokens) {
    if (
      (tok.kind === "missing" || tok.kind === "substituted") &&
      tok.expected
    ) {
      missedSet.add(tok.expected);
    }
  }

  return {
    accuracy,
    correctCount,
    expectedCount: n,
    learnerCount: m,
    missedTerms: Array.from(missedSet),
    tokens,
    certifiedExamScore: false,
    method: "local-token-lcs-diff",
  };
}
