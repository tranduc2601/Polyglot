import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { ContentLesson } from "./content-types.js";
import type {
  TargetCharacter,
  WritingWord,
} from "../../packages/contracts/writing-drills.js";
import { chinesePhonetics } from "./curriculum/chinese-phonetics.js";

type CharacterMetadata = {
  readings: { pinyin: string; meaning: string }[];
  strokeCount: number | null;
  strokeData?: TargetCharacter["strokeData"];
};
type CharacterIndex = {
  schemaVersion: number;
  sourceRevision: string;
  characters: Record<string, CharacterMetadata>;
  words: Record<string, string[][]>;
};
let cached: CharacterIndex | undefined;
let preloadPromise: Promise<void> | undefined;

function parseCharacterIndex(raw: string): CharacterIndex {
  const index = JSON.parse(raw) as CharacterIndex;
  if (
    index.schemaVersion !== 1 ||
    !/^[a-f0-9]{64}$/.test(index.sourceRevision)
  )
    throw Error("Invalid writing metadata");
  return index;
}

export function preloadWritingCharacterIndex(): Promise<void> {
  if (cached) return Promise.resolve();
  return (preloadPromise ??= readFile(
    new URL("./writing-character-index.json", import.meta.url),
    "utf8",
  )
    .then((raw) => {
      cached = parseCharacterIndex(raw);
    })
    .catch(() => {
      preloadPromise = undefined;
    }));
}

function characterIndex() {
  if (cached) return cached;
  try {
    return (cached = parseCharacterIndex(
      readFileSync(
        new URL("./writing-character-index.json", import.meta.url),
        "utf8",
      ),
    ));
  } catch {
    return {
      schemaVersion: 1,
      sourceRevision: "unavailable",
      characters: {},
      words: {},
    } satisfies CharacterIndex;
  }
}
const normalized = (value: string) =>
  value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s'’]/g, "");
function contextualSyllables(
  glyphs: string[],
  pinyin: string | undefined,
  index: CharacterIndex,
): string[] | undefined {
  if (!pinyin) return;
  const value = normalized(pinyin);
  const failed = new Set<string>();
  const split = (position: number, offset: number): string[] | undefined => {
    if (position === glyphs.length)
      return offset === value.length ? [] : undefined;
    const key = `${position}:${offset}`;
    if (failed.has(key)) return;
    for (const reading of index.characters[glyphs[position]!]!.readings) {
      const syllable = normalized(reading.pinyin);
      if (!value.startsWith(syllable, offset)) continue;
      const tail = split(position + 1, offset + syllable.length);
      if (tail) return [reading.pinyin, ...tail];
    }
    failed.add(key);
  };
  if (glyphs.every((glyph) => index.characters[glyph])) return split(0, 0);
}
export function lessonWritingDrills(lesson: ContentLesson): {
  targetCharacters: TargetCharacter[];
  keyWordsForWriting: WritingWord[];
} {
  const keyWordsForWriting = lesson.vocabulary.map((word) => ({
    term: word.term,
    meaning: { ...word.meaning },
    ...(word.pinyin ? { pinyin: word.pinyin } : {}),
  }));
  if (!lesson.audioLocale.startsWith("zh"))
    return { targetCharacters: [], keyWordsForWriting };
  const index = characterIndex(),
    seen = new Set<string>(),
    targetCharacters: TargetCharacter[] = [];
  for (const word of lesson.vocabulary) {
    const glyphs = [...word.term].filter((character) =>
      /^\p{Script=Han}$/u.test(character),
    );
    if (!glyphs.length) continue;
    const candidates = index.words[word.term] ?? [];
    const authored =
      lesson.unit?.pronunciation
        .find((item) => item.text === word.term)
        ?.annotations?.filter((annotation) => annotation.notation === "pinyin")
        .map((annotation) => annotation.value) ?? chinesePhonetics[word.term];
    const spaced = word.pinyin?.trim().split(/\s+/);
    const syllables =
      authored?.length === glyphs.length
        ? authored
        : spaced?.length === glyphs.length
          ? spaced
          : (candidates.find(
              (reading) =>
                normalized(reading.join("")) === normalized(word.pinyin ?? ""),
            ) ??
            contextualSyllables(glyphs, word.pinyin, index) ??
            candidates[0]);
    for (const [position, character] of glyphs.entries()) {
      const metadata = index.characters[character];
      const reading =
        metadata?.readings.find(
          (entry) =>
            normalized(entry.pinyin) ===
            normalized(syllables?.[position] ?? ""),
        ) ?? metadata?.readings[0];
      const pinyin = syllables?.[position] ?? reading?.pinyin ?? null;
      const identity = `${character}\n${pinyin ?? ""}`;
      if (seen.has(identity)) continue;
      seen.add(identity);
      targetCharacters.push({
        character,
        pinyin,
        meaning: word.term === character ? { ...(reading ? { en: reading.meaning } : {}), ...word.meaning } : reading ? { en: reading.meaning } : {},
        strokeCount: metadata?.strokeCount ?? null,
        wordContext: word.term,
        wordMeaning: { ...word.meaning },
        sourceRevision: index.sourceRevision,
        metadataStatus:
          reading && pinyin && metadata?.strokeCount
            ? "available"
            : reading || metadata
              ? "partial"
              : "unavailable",
        ...(metadata?.strokeData
          ? { strokeData: { ...metadata.strokeData } }
          : {}),
      });
    }
  }
  return { targetCharacters, keyWordsForWriting };
}
