import { createHash } from "node:crypto";
import type { ContentLesson } from "../apps/learning/content.js";
import { vietnameseLessons } from "../apps/learning/curriculum/index.js";

export interface AudioInput {
  id: string;
  language: "en" | "zh" | "vi";
  text: string;
}

export interface BuildAudioCatalogOptions {
  includeVietnamese?: boolean;
}

function lessonInputs(lesson: ContentLesson): AudioInput[] {
  const language: AudioInput["language"] | null = lesson.audioLocale.startsWith(
    "zh",
  )
    ? "zh"
    : lesson.audioLocale.startsWith("en")
      ? "en"
      : lesson.audioLocale.startsWith("vi")
        ? "vi"
        : null;
  if (!language)
    throw Error(`Unsupported audio language: ${lesson.audioLocale}`);
  return [
    { id: lesson.id, language, text: lesson.text },
    ...lesson.vocabulary.map((word, i) => ({
      id: `${lesson.id}-vocabulary-${i + 1}`,
      language,
      text: word.term,
    })),
    ...(lesson.unit?.pronunciation ?? []).map((item, i) => ({
      id: `${lesson.id}-pronunciation-${i + 1}`,
      language,
      text: item.text,
    })),
    ...(lesson.unit?.teachingPoints ?? []).flatMap((point, i) =>
      point.examples.map((example, j) => ({
        id: `${lesson.id}-example-${i + 1}-${j + 1}`,
        language,
        text: example.text,
      })),
    ),
    ...(lesson.unit?.tasks ?? []).map((task) => ({
      id: `${task.id}-model`,
      language,
      text: task.model,
    })),
  ];
}

export function buildAudioCatalog(
  current: readonly ContentLesson[],
  retained: unknown = [],
  historical: readonly ContentLesson[] = [],
  options?: BuildAudioCatalogOptions,
): AudioInput[] {
  if (!Array.isArray(retained))
    throw Error("Retained audio catalog must be an array");
  const result: AudioInput[] = [];
  const ids = new Map<string, string>();
  const sources = new Set<string>();
  function append(value: unknown, published = false) {
    const item = value as Partial<AudioInput> | null;
    if (
      !item ||
      typeof item.id !== "string" ||
      !item.id.trim() ||
      item.id.length > 512 ||
      /[\u0000-\u001f]/u.test(item.id) ||
      !["en", "zh", "vi"].includes(item.language ?? "") ||
      typeof item.text !== "string" ||
      !item.text.trim()
    )
      throw Error("Invalid audio catalog input or language");
    const key = `${item.language}:${item.text}`;
    let id = item.id;
    if (published) {
      if (ids.has(id)) throw Error(`Duplicate retained audio ID: ${id}`);
      if (sources.has(key))
        throw Error(`Duplicate retained audio source: ${id}`);
    } else {
      if (sources.has(key)) return;
      if (ids.has(id))
        id += `--${createHash("sha256").update(key).digest("hex")}`;
      if (ids.has(id)) throw Error(`Audio source ID collision: ${id}`);
    }
    ids.set(id, key);
    sources.add(key);
    result.push({
      id,
      language: item.language as AudioInput["language"],
      text: item.text,
    });
  }
  for (const item of retained) append(item, true);
  for (const lesson of [...historical, ...current])
    for (const item of lessonInputs(lesson)) append(item);
  append({ id: "zh-tones-ma", language: "zh", text: "妈。麻。马。骂。" });
  if (options?.includeVietnamese === true) {
    for (const lesson of vietnameseLessons)
      for (const item of lessonInputs(lesson)) append(item);
  }
  return result;
}
