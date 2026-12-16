import { readFile } from "node:fs/promises";
import { BoundedLruCache } from "../../packages/runtime/runtime-safety.js";
import { courses, type ContentLesson } from "./content.js";
import {
  validateCheckpointBank,
  type CheckpointBank,
} from "./checkpoint-bank.js";

const rawBankCache = new BoundedLruCache<string, CheckpointBank>({
  maxEntries: 64,
  ttlMs: 30 * 60_000,
});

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
    let bank = rawBankCache.get(variant);
    if (!bank) {
      bank = JSON.parse(
        await readFile(
          new URL(`./checkpoint-banks/${variant}`, import.meta.url),
          "utf8",
        ),
      ) as CheckpointBank;
      rawBankCache.set(variant, bank);
    }
    const selected = {
      ...bank,
      entries: bank.entries
        .filter((entry) => required.has(entry.lessonId))
        .map((entry) => structuredClone(entry)),
    };
    if (!validateCheckpointBank(selected, pinnedRequiredLessons).length)
      return selected;
  }
  throw new Error("No authored checkpoint bank matches this pinned curriculum");
}
