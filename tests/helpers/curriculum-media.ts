import { mkdtemp, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContentLesson } from "../../apps/learning/content.js";
import { verifyCurriculumAudio } from "../../apps/learning/curriculum-media.js";

export async function verifyMissingCurriculumAudio(lessons: ContentLesson[]) {
  const root = await mkdtemp(
    join(tmpdir(), "polyglot-missing-curriculum-media-"),
  );
  try {
    return await verifyCurriculumAudio(lessons, root);
  } finally {
    await rmdir(root);
  }
}
