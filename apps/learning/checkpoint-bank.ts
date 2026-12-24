import { createHash } from "node:crypto";
import type { ContentLesson } from "./content-types.js";

export interface CheckpointChoice {
  prompt: string;
  options: string[];
  answer: string;
  feedback: string;
  objectiveIndex: number;
}
export interface CheckpointBank {
  schemaVersion: 1;
  courseId: string;
  revision: string;
  blueprintRevision: string;
  provenance: "AI-SYNTHESIZED" | "original" | "licensed";
  reviewStatus: "author-checked";
  license?: string;
  attribution?: string;
  entries: {
    lessonId: string;
    sourceSha256: string;
    reading: CheckpointChoice;
    listening: CheckpointChoice;
  }[];
}

export function checkpointSourceSha256(lesson: ContentLesson) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        lesson.text,
        (lesson.unit?.objectives ?? []).map((o) => [o.vi, o.en, o.zh]),
      ]),
    )
    .digest("hex");
}

const normalized = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const normalizedChoice = (value: string) =>
  value.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
const text = (value: unknown, maximum: number): value is string =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.length <= maximum;

function validItem(item: CheckpointChoice | undefined, lesson: ContentLesson) {
  return (
    !!item &&
    text(item.prompt, 500) &&
    text(item.feedback, 1000) &&
    Array.isArray(item.options) &&
    item.options.length === 4 &&
    item.options.every((option) => text(option, 250)) &&
    new Set(item.options.map(normalizedChoice)).size === 4 &&
    text(item.answer, 250) &&
    item.options.includes(item.answer) &&
    Number.isInteger(item.objectiveIndex) &&
    item.objectiveIndex >= 0 &&
    item.objectiveIndex < (lesson.unit?.objectives.length ?? 0)
  );
}

export function validateCheckpointBank(
  bank: CheckpointBank,
  lessons: ContentLesson[],
) {
  const issues: { code: string; lessonId?: string }[] = [];
  const issue = (code: string, lessonId?: string) =>
    issues.push({ code, ...(lessonId ? { lessonId } : {}) });
  if (
    bank.schemaVersion !== 1 ||
    !text(bank.revision, 100) ||
    !text(bank.blueprintRevision, 100) ||
    !["AI-SYNTHESIZED", "original", "licensed"].includes(bank.provenance) ||
    bank.reviewStatus !== "author-checked" ||
    (bank.provenance === "licensed" &&
      (!text(bank.license, 500) || !text(bank.attribution, 2000))) ||
    !Array.isArray(bank.entries)
  ) {
    issue("BANK_METADATA_REQUIRED");
    return issues;
  }
  if (
    !lessons.length ||
    lessons.some((lesson) => lesson.courseId !== bank.courseId)
  )
    issue("COURSE_MISMATCH");
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const seen = new Set<string>();
  if (
    lessons.length === 0 ||
    lessons.length > 300 ||
    byId.size !== lessons.length ||
    bank.entries.length !== lessons.length
  )
    issue("INCOMPLETE_COVERAGE");
  for (const entry of bank.entries) {
    const lesson = byId.get(entry?.lessonId);
    if (!lesson) {
      issue("UNKNOWN_LESSON", entry?.lessonId);
      continue;
    }
    if (seen.has(entry.lessonId)) issue("DUPLICATE_LESSON", entry.lessonId);
    seen.add(entry.lessonId);
    if (entry.sourceSha256 !== checkpointSourceSha256(lesson))
      issue("STALE_SOURCE", entry.lessonId);
    for (const item of [entry.reading, entry.listening]) {
      if (!validItem(item, lesson)) {
        issue("INVALID_ITEM", entry.lessonId);
        continue;
      }
      if (
        lesson.questions.some(
          (q) => normalized(q.prompt) === normalized(item.prompt),
        )
      )
        issue("PRACTICE_QUESTION_REUSED", entry.lessonId);
    }
    if (
      text(entry.reading?.prompt, 500) &&
      text(entry.listening?.prompt, 500) &&
      normalized(entry.reading.prompt) === normalized(entry.listening.prompt)
    )
      issue("REPEATED_ITEM", entry.lessonId);
  }
  if (seen.size !== byId.size) issue("INCOMPLETE_COVERAGE");
  return issues;
}
