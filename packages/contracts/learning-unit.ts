export type LocalizedText = Record<string, string>;
export type WritingTier = "glyph" | "word" | "sentence" | "paragraph";
export interface PhoneticAnnotation {
  startOffset: number;
  endOffset: number;
  notation: "ipa" | "pinyin";
  value: string;
  sourceRevision: string;
}
export function phoneticSpans(
  text: string,
  notation: PhoneticAnnotation["notation"],
) {
  return [
    ...text.matchAll(
      notation === "pinyin"
        ? /\p{Script=Han}/gu
        : /[A-Za-z]+(?:['’][A-Za-z]+)?/gu,
    ),
  ].map((match) => ({
    startOffset: match.index,
    endOffset: match.index + match[0].length,
  }));
}
export interface LearningUnit {
  band: string;
  objectives: LocalizedText[];
  readingTranslation: LocalizedText;
  teachingPoints: {
    title: LocalizedText;
    explanation: LocalizedText;
    examples: { text: string; translation: LocalizedText; pinyin?: string }[];
  }[];
  pronunciation: {
    text: string;
    pinyin?: string;
    annotations?: PhoneticAnnotation[];
    guide: LocalizedText;
  }[];
  tasks: {
    id: string;
    kind: "writing" | "speaking";
    practiceTier?: WritingTier;
    optional?: boolean;
    prompt: LocalizedText;
    model: string;
    minLength: number;
    maxLength: number;
    lengthUnit: "words" | "characters";
    rubric: LocalizedText[];
  }[];
  review: LocalizedText[];
  sources: { title: string; url: string }[];
}

export function validWritingTasks(tasks: LearningUnit["tasks"]): boolean {
  if (new Set(tasks.map((task) => task.id)).size !== tasks.length) return false;
  return tasks.every((task) => {
    if (task.practiceTier === undefined && task.optional === undefined)
      return true;
    if (
      task.kind !== "writing" ||
      !["glyph", "word", "sentence", "paragraph"].includes(
        task.practiceTier ?? "",
      ) ||
      typeof task.optional !== "boolean"
    )
      return false;
    if (task.practiceTier === "paragraph") return task.optional === true;
    if (
      !task.model ||
      task.model.length > 1024 ||
      (task.model.match(/\p{Script=Han}/gu)?.length ?? 0) > 64 ||
      task.model !== task.model.normalize("NFC")
    )
      return false;
    return (
      task.practiceTier !== "glyph" ||
      [
        ...new Intl.Segmenter("und", { granularity: "grapheme" }).segment(
          task.model,
        ),
      ].length === 1
    );
  });
}
