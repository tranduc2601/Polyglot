import type { Lesson } from "../../../packages/contracts/index.js";
import type { PhoneticAnnotation } from "../../../packages/contracts/learning-unit.js";

type GlossaryEntry = {
  term: string;
  reading: string;
  notation: PhoneticAnnotation["notation"];
};

function isAsciiLetter(ch: string | undefined): boolean {
  return Boolean(ch && /[A-Za-z]/.test(ch));
}

function collectGlossary(lesson?: Lesson | null): GlossaryEntry[] {
  if (!lesson) return [];
  const zhCourse = lesson.audioLocale.toLowerCase().startsWith("zh");
  const seen = new Map<string, GlossaryEntry>();

  const register = (rawTerm?: string, rawReading?: string) => {
    const term = rawTerm?.trim();
    const reading = rawReading?.trim();
    if (!term || !reading) return;
    const key = term.toLowerCase();
    if (seen.has(key)) return;
    const notation: PhoneticAnnotation["notation"] =
      zhCourse || /\p{Script=Han}/u.test(term) ? "pinyin" : "ipa";
    seen.set(key, { term, reading, notation });
  };

  for (const item of lesson.vocabulary ?? []) {
    register(item.term, item.pinyin);
  }
  for (const p of lesson.unit?.pronunciation ?? []) {
    register(p.text, p.pinyin);
  }
  for (const tp of lesson.unit?.teachingPoints ?? []) {
    for (const ex of tp.examples ?? []) {
      register(ex.text, ex.pinyin);
    }
  }

  return [...seen.values()].sort((a, b) => b.term.length - a.term.length);
}

let hanziPinyinMap: Record<string, string> | null = null;
let hanziLoadPromise: Promise<void> | null = null;

export function isHanziPinyinLoaded(): boolean {
  return hanziPinyinMap !== null;
}

export function ensureHanziPinyinLoaded(): Promise<void> {
  if (hanziPinyinMap) return Promise.resolve();
  if (!hanziLoadPromise) {
    hanziLoadPromise = import("./full-curriculum-hanzi-data.js")
      .then((mod) => {
        const map: Record<string, string> = {};
        const data = mod.FULL_CURRICULUM_HANZI_DATA;
        for (const ch of Object.keys(data)) {
          const py = data[ch]?.pinyin?.trim();
          if (py) map[ch] = py;
        }
        hanziPinyinMap = map;
      })
      .catch(() => {
        hanziLoadPromise = null;
      });
  }
  return hanziLoadPromise;
}

/**
 * Matches lesson vocabulary, pronunciation targets, and example phrases inside
 * arbitrary practice prompt/option text into non-overlapping `PhoneticAnnotation[]`.
 */
export function extractLessonPhoneticAnnotations(
  sourceText: string,
  lesson?: Lesson | null,
): PhoneticAnnotation[] {
  if (!sourceText || (!lesson && !hanziPinyinMap)) return [];
  const glossary = collectGlossary(lesson);
  const hasHanInText = /\p{Script=Han}/u.test(sourceText);
  const useHanziFallback =
    hanziPinyinMap !== null &&
    (Boolean(lesson?.audioLocale.toLowerCase().startsWith("zh")) || hasHanInText);
  if (glossary.length === 0 && !useHanziFallback) return [];

  const lowerText = sourceText.toLowerCase();
  const matches: PhoneticAnnotation[] = [];
  const occupied: boolean[] = new Array(sourceText.length).fill(false);

  for (const entry of glossary) {
    const needle = entry.term.toLowerCase();
    const hasHan = /\p{Script=Han}/u.test(entry.term);
    let fromIndex = 0;

    while (fromIndex < lowerText.length) {
      const idx = lowerText.indexOf(needle, fromIndex);
      if (idx < 0) break;
      const end = idx + entry.term.length;
      fromIndex = idx + 1;

      if (!hasHan) {
        if (isAsciiLetter(sourceText[idx - 1]) || isAsciiLetter(sourceText[end])) {
          continue;
        }
      }

      let overlaps = false;
      for (let i = idx; i < end; i++) {
        if (occupied[i]) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      for (let i = idx; i < end; i++) occupied[i] = true;
      matches.push({
        startOffset: idx,
        endOffset: end,
        notation: entry.notation,
        value: entry.reading,
        sourceRevision: "lesson-inline-v1",
      });
    }
  }

  if (useHanziFallback && hanziPinyinMap) {
    for (let i = 0; i < sourceText.length; i++) {
      if (occupied[i]) continue;
      const ch = sourceText[i]!;
      if (!/\p{Script=Han}/u.test(ch)) continue;
      const pinyin = hanziPinyinMap[ch];
      if (!pinyin) continue;
      occupied[i] = true;
      matches.push({
        startOffset: i,
        endOffset: i + 1,
        notation: "pinyin",
        value: pinyin,
        sourceRevision: "hanzi-curriculum-v1",
      });
    }
  }

  matches.sort((a, b) => a.startOffset - b.startOffset);
  return matches;
}
