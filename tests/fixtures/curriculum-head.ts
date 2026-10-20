import { randomUUID } from "node:crypto";
import type { Database } from "../../packages/runtime/database.js";
import type { Course } from "../../packages/contracts/index.js";
import type { ContentLesson } from "../../apps/learning/content.js";
import type { CurriculumRelease } from "../../packages/contracts/curriculum-release.js";

// Trusted tiny snapshots isolate unrelated tests from the production twenty-lesson/media gate.
export async function publishFixtureCurriculum(
  db: Database,
  courseId: string,
  units: ContentLesson[],
  validationPolicy: CurriculumRelease["validationPolicy"] = "legacy-preserved",
) {
  return db.transaction(async (tx) => {
    const course = (
      await tx.query<{ content: Course }>(
        "SELECT content FROM courses WHERE id=$1 FOR UPDATE",
        [courseId],
      )
    ).rows[0]!.content;
    const revision = (
      await tx.query<{ revision: number }>(
        "SELECT COALESCE(max(revision),0)+1 AS revision FROM curriculum_releases WHERE course_id=$1",
        [courseId],
      )
    ).rows[0]!.revision;
    const id = randomUUID();
    const release: CurriculumRelease = {
      id,
      courseId,
      revision,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "custom",
        version: "test-fixture-1",
        sourceUrl: `urn:polyglot:test-fixture:${id}`,
        targetBand: "Test fixture",
      },
      blueprintRef: "test-only",
      status: "published",
      validationPolicy,
    };
    await tx.query(
      "INSERT INTO curriculum_releases(id,course_id,revision,content,course) VALUES($1,$2,$3,$4,$5)",
      [
        id,
        courseId,
        revision,
        JSON.stringify(release),
        JSON.stringify({ ...course, lessonCount: units.length }),
      ],
    );
    for (const [index, unit] of units.entries()) {
      await tx.query(
        "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        [unit.id, unit.version, JSON.stringify(unit)],
      );
      await tx.query(
        "INSERT INTO curriculum_release_lessons VALUES($1,$2,$3,$4,true)",
        [id, unit.id, unit.version, index + 1],
      );
    }
    await tx.query("UPDATE curriculum_releases SET sealed=true WHERE id=$1", [
      id,
    ]);
    await tx.query(
      "INSERT INTO curriculum_heads(course_id,release_id) VALUES($1,$2) ON CONFLICT(course_id) DO UPDATE SET release_id=EXCLUDED.release_id,revision=curriculum_heads.revision+1",
      [courseId, id],
    );
    await tx.query("UPDATE courses SET published=true WHERE id=$1", [courseId]);
    return id;
  });
}
