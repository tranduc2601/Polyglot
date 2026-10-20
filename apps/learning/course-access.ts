import type { Course } from "../../packages/contracts/index.js";
import type { ContentLesson } from "./content.js";
import type { SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import type { CourseAccessState } from "../../packages/contracts/course-checkpoint.js";

export async function hasCourseAccessSchema(client: SqlClient) {
  return (
    (
      await client.query(
        "SELECT 1 FROM schema_migrations WHERE version='learning-010'",
      )
    ).rows.length > 0
  );
}

export async function requireCourseAccess(
  client: SqlClient,
  principal: Pick<Principal, "userId" | "role"> | undefined,
  courseId: string,
) {
  if (
    !(await hasCourseAccessSchema(client)) ||
    (principal && principal.role !== "learner")
  )
    return;
  if (!principal)
    throw new AppError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.");
  if (
    !(
      await client.query(
        "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id=$2",
        [principal.userId, courseId],
      )
    ).rows.length
  )
    throw new AppError(
      403,
      "COURSE_ACCESS_REQUIRED",
      "Hãy kiểm tra đầu vào ở trình độ phù hợp hoặc hoàn thành kiểm tra của khóa trước để mở bài học.",
    );
}

export async function courseAccessState(
  client: SqlClient,
  userId: string | undefined,
  courseId: string,
): Promise<CourseAccessState | undefined> {
  if (!(await hasCourseAccessSchema(client))) return undefined;
  const row = (
    await client.query<{
      id: string | null;
      placement_level: number | null;
      minimum_level: number;
      granted: boolean;
      language: string;
    }>(
      `SELECT e.id,e.placement_level,c.language,b.minimum_level,EXISTS(SELECT 1 FROM course_access_grants g WHERE g.user_id=$1 AND g.target_course_id=c.id) AS granted
     FROM courses c JOIN curriculum_heads h ON h.course_id=c.id LEFT JOIN enrollments e ON e.course_id=c.id AND e.user_id=$1
     JOIN curriculum_releases r ON r.id=COALESCE(e.release_id,h.release_id) AND r.sealed
     JOIN LATERAL (SELECT min((v.content->>'level')::integer) AS minimum_level FROM curriculum_release_lessons p
       JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version WHERE p.release_id=r.id AND p.required) b ON b.minimum_level IS NOT NULL
     WHERE c.id=$2`,
      [userId ?? null, courseId],
    )
  ).rows[0];
  if (!row)
    throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
  const recommended =
    row.placement_level !== null
      ? ((
          await client.query<{ id: string }>(
            `SELECT c.id FROM courses c JOIN languages l ON l.code=c.language JOIN curriculum_heads h ON h.course_id=c.id JOIN curriculum_releases r ON r.id=h.release_id AND r.sealed
     JOIN LATERAL (SELECT min((v.content->>'level')::integer) AS minimum_level FROM curriculum_release_lessons p JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version WHERE p.release_id=r.id AND p.required) b ON b.minimum_level IS NOT NULL
     WHERE c.language=$1 AND c.id<>$2 AND c.published AND l.state='published' AND b.minimum_level<=$3 AND (NOT $4::boolean OR b.minimum_level>$5)
     ORDER BY b.minimum_level DESC,(r.course->>'level'='Foundation'),c.id LIMIT 1`,
            [
              row.language,
              courseId,
              row.placement_level,
              row.granted,
              row.minimum_level,
            ],
          )
        ).rows[0]?.id ?? null)
      : null;
  return {
    state: row.granted
      ? "granted"
      : !row.id
        ? "enrollment-required"
        : row.placement_level === null
          ? "placement-required"
          : "level-required",
    minimumLevel: row.minimum_level,
    placementLevel: row.placement_level,
    recommendedCourseId: recommended,
  };
}

export interface CourseEntryPolicy {
  revision: string;
  courseId: string;
  releaseId: string;
  language: string;
  minimumLevel: number;
}

export function courseEntryPolicy(
  course: Course,
  releaseId: string,
  pinnedRequiredLessons: ContentLesson[],
): CourseEntryPolicy {
  if (
    !releaseId.trim() ||
    !pinnedRequiredLessons.length ||
    pinnedRequiredLessons.length > 300 ||
    new Set(pinnedRequiredLessons.map((l) => l.id)).size !==
      pinnedRequiredLessons.length ||
    pinnedRequiredLessons.some(
      (l) =>
        l.courseId !== course.id ||
        l.audioLocale.toLowerCase().split("-")[0] !== course.language ||
        !Number.isInteger(l.level) ||
        l.level < 1 ||
        l.level > 10,
    )
  )
    throw new Error("Invalid pinned course-entry scope");
  return {
    revision: "course-entry-v1",
    courseId: course.id,
    releaseId,
    language: course.language,
    minimumLevel: Math.min(...pinnedRequiredLessons.map((l) => l.level)),
  };
}

export function placementQualifiesForEntry(
  policy: CourseEntryPolicy,
  serverPlacementLevel: number | null,
  coveredDiagnosticLevels: number[] = [],
) {
  if (
    policy.revision !== "course-entry-v1" ||
    !Number.isInteger(policy.minimumLevel) ||
    policy.minimumLevel < 1 ||
    policy.minimumLevel > 10
  )
    throw new Error("Unsupported issued course-entry policy");
  return (
    serverPlacementLevel !== null &&
    Number.isInteger(serverPlacementLevel) &&
    serverPlacementLevel >= policy.minimumLevel &&
    serverPlacementLevel <= 10 &&
    (policy.minimumLevel === 1 ||
      Array.from(
        { length: policy.minimumLevel },
        (_, index) => index + 1,
      ).every((level) => coveredDiagnosticLevels.includes(level)))
  );
}
