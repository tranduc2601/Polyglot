import { readFile } from "node:fs/promises";
import { courses, type ContentLesson } from "./content.js";
import {
  validateCheckpointBank,
  type CheckpointBank,
} from "./checkpoint-bank.js";

export async function loadCheckpointBank(
  courseId: string,
  pinnedRequiredLessons: ContentLesson[],
): Promise<CheckpointBank> {
  if (!courses.some((course) => course.id === courseId))
    throw new Error("No authored checkpoint bank for this course");
  const variants = [`${courseId}.json`];
  if (courseId === "en-c1" || courseId === "zh-8")
    variants.push(`history/${courseId}-items-1.json`);
  const required = new Set(pinnedRequiredLessons.map((lesson) => lesson.id));
  for (const variant of variants) {
    const bank: CheckpointBank = JSON.parse(
      await readFile(
        new URL(`./checkpoint-banks/${variant}`, import.meta.url),
        "utf8",
      ),
    );
    const selected = {
      ...bank,
      entries: bank.entries.filter((entry) => required.has(entry.lessonId)),
    };
    if (!validateCheckpointBank(selected, pinnedRequiredLessons).length)
      return selected;
  }
  throw new Error("No authored checkpoint bank matches this pinned curriculum");
}
