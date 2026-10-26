import { createLearningApp } from "../../apps/learning/app.js";
import { createLearningRepository } from "../../apps/learning/repository.js";
import {
  courses,
  lessons,
  writingLessons,
} from "../../apps/learning/content.js";
import type { Database } from "../../packages/runtime/database.js";
import { publishFixtureCurriculum } from "./curriculum-head.js";

async function installLegacyFixtures(db: Database) {
  const originalIds = new Set(writingLessons.map((l) => l.id));
  for (const course of courses) {
    const head = await db.query(
      "SELECT 1 FROM curriculum_heads WHERE course_id=$1",
      [course.id],
    );
    if (head.rows.length) continue;
    await publishFixtureCurriculum(
      db,
      course.id,
      lessons.filter((l) => l.courseId === course.id && originalIds.has(l.id)),
    );
  }
}

export async function createLegacyLearningRepository(db: Database) {
  const repository = await createLearningRepository(db, undefined, {
    fourSkills: false,
  });
  await installLegacyFixtures(db);
  return repository;
}

export async function createLegacyLearningApp(
  options: Parameters<typeof createLearningApp>[0],
) {
  const app = await createLearningApp({
    ...options,
    placement: { fourSkills: false, ...options.placement },
  });
  try {
    await installLegacyFixtures(options.db);
    return app;
  } catch (error) {
    await app.close();
    throw error;
  }
}
