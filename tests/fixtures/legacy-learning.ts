import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { Database } from "../../packages/runtime/database.js";
import { courses, type ContentLesson } from "../../apps/learning/content.js";

// Historical database setup only: never delete or unseal a published release to fake an old DB.
export async function seedLegacyLearning(db: Database, units: ContentLesson[]) {
  const existing = (
    await db.query<{ name: string | null }>(
      "SELECT to_regclass('curriculum_releases')::text AS name",
    )
  ).rows[0];
  if (existing?.name)
    throw Error(
      "Legacy fixture requires a database before curriculum-release migration",
    );
  const fixture = JSON.parse(
    readFileSync(
      new URL("./learning-schema-007.json", import.meta.url),
      "utf8",
    ),
  ) as { migrations: { version: string; sql: string; sha256: string }[] };
  for (const migration of fixture.migrations) {
    if (
      createHash("sha256").update(migration.sql).digest("hex") !==
      migration.sha256
    )
      throw Error("Historical schema fixture changed");
    await db.migrate(migration.version, migration.sql);
  }
  await db.transaction(async (tx) => {
    for (const [code, name, state] of [
      ["en", "English", "published"],
      ["zh", "中文", "published"],
      ["vi", "Tiếng Việt", "draft"],
    ])
      await tx.query(
        "INSERT INTO languages(code,name,state) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        [code, name, state],
      );
    for (const id of new Set(units.map((l) => l.courseId))) {
      const course = courses.find((c) => c.id === id);
      if (!course) throw Error("Unknown historical course");
      await tx.query(
        "INSERT INTO courses(id,language,content) VALUES($1,$2,$3)",
        [
          id,
          course.language,
          JSON.stringify({
            ...course,
            lessonCount: units.filter((l) => l.courseId === id).length,
          }),
        ],
      );
    }
    for (const unit of units) {
      await tx.query(
        "INSERT INTO lessons(id,course_id,version,content) VALUES($1,$2,$3,$4)",
        [unit.id, unit.courseId, unit.version, JSON.stringify(unit)],
      );
      await tx.query(
        "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,$2,$3)",
        [unit.id, unit.version, JSON.stringify(unit)],
      );
    }
  });
}
