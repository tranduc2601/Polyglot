import type { ContentQuestion } from "./content.js";
import type { DiagnosticSnapshot } from "./diagnostic.js";

export interface PlacementTiming {
  version: "placement-timing-v1" | "placement-timing-v2";
  durationSeconds: number;
  readingUnits: number;
  typingUnits: number;
  readingUnitsPerMinute: number;
  typingUnitsPerMinute: number;
  questionCount: number;
}
export function placementTiming(
  questions: Pick<ContentQuestion, "id" | "type" | "answer">[],
  reading: Pick<DiagnosticSnapshot, "passages" | "questionPassages">,
  language: string,
): PlacementTiming {
  const ids = new Set(questions.map((q) => q.id)),
    passages = new Map(reading.passages.map((p) => [p.id, p]));
  if (
    !["en", "zh", "vi"].includes(language) ||
    !questions.length ||
    questions.length > 96 ||
    ids.size !== questions.length ||
    !passages.size ||
    passages.size !== reading.passages.length ||
    Object.keys(reading.questionPassages).length !== ids.size ||
    questions.some((q) => !passages.has(reading.questionPassages[q.id]!)) ||
    Object.keys(reading.questionPassages).some((id) => !ids.has(id)) ||
    new Set(Object.values(reading.questionPassages)).size !== passages.size ||
    reading.passages.some(
      (p) =>
        !p.text.trim() ||
        p.audioLocale.toLowerCase().split("-")[0] !== language,
    )
  )
    throw Error("Invalid issued placement timing scope");
  const units = (text: string) =>
    language === "zh"
      ? (text
          .normalize("NFKC")
          .match(/\p{Script=Han}|[\p{Script=Latin}\p{N}]+/gu)?.length ?? 0)
      : (text.normalize("NFKC").match(/[\p{L}\p{N}]+/gu)?.length ?? 0);
  const readingUnits = reading.passages.reduce(
    (sum, p) => sum + units(p.text),
    0,
  );
  const typingUnits = questions
    .filter((q) => q.type === "typing")
    .reduce((sum, q) => sum + units(q.answer), 0);
  const readingUnitsPerMinute = language === "zh" ? 180 : 120,
    typingUnitsPerMinute = language === "zh" ? 20 : 25;
  const durationSeconds = Math.max(
    1800,
    Math.ceil(
      ((readingUnits * 60) / readingUnitsPerMinute +
        (typingUnits * 60) / typingUnitsPerMinute +
        questions.length * 45 +
        120) /
        60,
    ) * 60,
  );
  if (!Number.isFinite(durationSeconds) || durationSeconds > 14400)
    throw Error("Placement duration exceeds supported timing policy");
  return {
    version: "placement-timing-v1",
    durationSeconds,
    readingUnits,
    typingUnits,
    readingUnitsPerMinute,
    typingUnitsPerMinute,
    questionCount: questions.length,
  };
}
