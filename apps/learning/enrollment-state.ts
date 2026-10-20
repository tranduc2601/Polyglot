import type { Enrollment } from "../../packages/contracts/index.js";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { enrollmentReleaseSelect } from "./curriculum-releases.js";

export interface EnrollmentRow {
  curriculum_revision: number;
  id: string;
  user_id: string;
  course_id: string;
  language: string;
  goals: string[];
  explanation_locale: string;
  show_pinyin: boolean;
  show_phonetics: boolean | null;
  placement_level: number | null;
  completed_lessons: string[];
  skill_profile: Enrollment["skillProfile"];
  release_id: string;
  required_lesson_ids: string[];
}

export async function lockCourseLifecycle(
  client: SqlClient,
  mode: Database["mode"],
  userId: string,
  courseId: string,
) {
  if (mode === "postgres")
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      JSON.stringify(["learning-course", userId, courseId]),
    ]);
}

export async function ownedEnrollment(
  client: SqlClient,
  userId: string,
  courseId: string,
  lock = false,
) {
  // Hydrate the release after acquiring the enrollment lock, including after a wait.
  if (
    lock &&
    !(
      await client.query(
        "SELECT id FROM enrollments WHERE user_id=$1 AND course_id=$2 FOR UPDATE",
        [userId, courseId],
      )
    ).rows.length
  )
    throw new AppError(409, "ENROLLMENT_REQUIRED", "Hãy chọn khóa học trước.");
  const row = (
    await client.query<EnrollmentRow>(
      `${enrollmentReleaseSelect} WHERE e.user_id=$1 AND e.course_id=$2`,
      [userId, courseId],
    )
  ).rows[0];
  if (!row)
    throw new AppError(409, "ENROLLMENT_REQUIRED", "Hãy chọn khóa học trước.");
  return row;
}
