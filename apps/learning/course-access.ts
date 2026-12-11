import type {
  Course,
  Enrollment,
  Grade,
} from "../../packages/contracts/index.js";
import type { ContentLesson } from "./content.js";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import type { CourseAccessState } from "../../packages/contracts/course-checkpoint.js";
import { diagnosticLevel } from "./diagnostic.js";
import { ownedEnrollment } from "./enrollment-state.js";

export const ZERO_START_COURSE_IDS = new Set([
  "en-a0-survival",
  "zh-hsk0-survival",
]);

export function isZeroStartCourse(courseId: string): boolean {
  return ZERO_START_COURSE_IDS.has(courseId);
}

export async function hasCourseAccessSchema(client: SqlClient) {
  return (
    (
      await client.query(
        "SELECT 1 FROM schema_migrations WHERE version='learning-010'",
      )
    ).rows.length > 0
  );
}

export async function entryAssessmentRequired(
  client: SqlClient,
  userId: string | undefined,
  courseId: string,
  placementLevel: number | null,
) {
  if (isZeroStartCourse(courseId)) return false;
  if (placementLevel !== null) return false;
  if (!userId) return true;
  return (
    !(await hasCourseAccessSchema(client)) ||
    !(
      await client.query(
        "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id=$2 AND source_kind='checkpoint'",
        [userId, courseId],
      )
    ).rows.length
  );
}

export async function requireCourseAccess(
  client: SqlClient,
  principal: Pick<Principal, "userId" | "role"> | undefined,
  courseId: string,
) {
  if (isZeroStartCourse(courseId)) return;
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
  if (isZeroStartCourse(courseId)) {
    const exists = (
      await client.query<{ id: string }>(
        "SELECT id FROM courses WHERE id=$1 AND published",
        [courseId],
      )
    ).rows[0];
    if (!exists)
      throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
    return {
      state: "granted",
      minimumLevel: 1,
      placementLevel: null,
      entryAssessmentRequired: false,
      recommendedCourseId: null,
    };
  }
  const row = (
    await client.query<{
      id: string | null;
      placement_level: number | null;
      minimum_level: number;
      granted: boolean;
      language: string;
      release_id: string;
    }>(
      `SELECT e.id,e.placement_level,c.language,r.id AS release_id,b.minimum_level,EXISTS(SELECT 1 FROM course_access_grants g WHERE g.user_id=$1 AND g.target_course_id=c.id) AS granted
     FROM courses c JOIN languages l ON l.code=c.language AND l.state='published' JOIN curriculum_heads h ON h.course_id=c.id LEFT JOIN enrollments e ON e.course_id=c.id AND e.user_id=$1
     JOIN curriculum_releases r ON r.id=COALESCE(e.release_id,h.release_id) AND r.sealed
     JOIN LATERAL (SELECT min((v.content->>'level')::integer) AS minimum_level FROM curriculum_release_lessons p
       JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version WHERE p.release_id=r.id AND p.required) b ON b.minimum_level IS NOT NULL
     WHERE c.id=$2 AND c.published`,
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
  const reusable =
    !row.granted && userId
      ? await reusablePlacement(client, userId, {
          revision: "course-entry-v1",
          courseId,
          releaseId: row.release_id,
          language: row.language,
          minimumLevel: row.minimum_level,
        })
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
    entryAssessmentRequired: await entryAssessmentRequired(
      client,
      userId,
      courseId,
      row.placement_level,
    ),
    recommendedCourseId: recommended,
    ...(reusable ? { reusablePlacement: reusable.public } : {}),
  };
}

async function reusablePlacement(
  client: SqlClient,
  userId: string,
  policy: CourseEntryPolicy,
) {
  const row = (
    await client.query<{
      id: string;
      course_id: string;
      language: string;
      content: ContentLesson;
      result: Grade;
      assessed_at: Date;
    }>(
      `SELECT a.id,a.course_id,a.language,a.content,r.result,a.submitted_at AS assessed_at
    FROM learning_attempts a JOIN learning_results r ON r.attempt_id=a.id AND r.user_id=a.user_id
    WHERE a.user_id=$1 AND a.language=$2 AND a.mode='placement' AND a.submitted_at IS NOT NULL AND a.cancelled_at IS NULL
    ORDER BY a.submitted_at DESC,a.id DESC LIMIT 1`,
      [userId, policy.language],
    )
  ).rows[0];
  if (!row) return null;
  const issued = row.content.placementAccess,
    diagnostic = row.content.diagnostic;
  if (
    !issued ||
    !diagnostic ||
    issued.policy.revision !== "course-entry-v1" ||
    issued.policy.courseId !== row.course_id ||
    issued.policy.language !== policy.language
  )
    return null;
  const questions = row.content.questions,
    feedback = row.result.feedback;
  const ids = new Set(questions.map((q) => q.id));
  if (
    !questions.length ||
    ids.size !== questions.length ||
    feedback.length !== questions.length ||
    new Set(feedback.map((f) => f.questionId)).size !== questions.length ||
    feedback.some(
      (f) => !ids.has(f.questionId) || typeof f.correct !== "boolean",
    ) ||
    row.result.total !== questions.length ||
    row.result.attemptId !== row.id
  )
    return null;
  const covered = [...new Set(Object.values(diagnostic.levels))].sort(
    (a, b) => a - b,
  );
  if (
    JSON.stringify(covered) !== JSON.stringify(issued.coveredDiagnosticLevels)
  )
    return null;
  const correct = new Set(
    feedback.filter((f) => f.correct).map((f) => f.questionId),
  );
  if (row.result.correct !== correct.size) return null;
  const level = diagnosticLevel(questions, diagnostic, correct);
  if (!placementQualifiesForEntry(policy, level, covered)) return null;
  const skillProfile: Enrollment["skillProfile"] = {};
  for (const skill of [
    "reading",
    "listening",
    "speaking",
    "typing",
    "handwriting",
  ] as const) {
    const items = questions.filter((q) => q.skill === skill);
    skillProfile[skill] = items.length
      ? {
          status: "assessed",
          score: Math.round(
            (100 * items.filter((q) => correct.has(q.id)).length) /
              items.length,
          ),
        }
      : { status: "unassessed" };
  }
  if (row.content.fourSkills && row.result.skillBreakdown) {
    const { fourSkillProfile } = await import("./placement-four-skills.js");
    Object.assign(skillProfile, fourSkillProfile(row.result.skillBreakdown));
  }
  return {
    public: {
      attemptId: row.id,
      sourceCourseId: row.course_id,
      assessedAt: new Date(row.assessed_at).toISOString(),
    },
    level,
    skillProfile,
  };
}

export async function reusePlacementAccess(
  db: Database,
  principal: Principal,
  courseId: string,
  attemptId: string,
) {
  if (!(await hasCourseAccessSchema(db)))
    throw new AppError(
      503,
      "CHECKPOINTS_UNAVAILABLE",
      "Chưa thể dùng lại kết quả đầu vào.",
    );
  return db.transaction(async (tx) => {
    const enrollment = await ownedEnrollment(
      tx,
      principal.userId,
      courseId,
      true,
    );
    const current = (await courseAccessState(tx, principal.userId, courseId))!;
    if (current.state === "granted") return current;
    if (
      !enrollment.release_id ||
      (
        await tx.query(
          "SELECT 1 FROM learning_attempts WHERE user_id=$1 AND course_id=$2 AND mode='placement' AND submitted_at IS NULL AND cancelled_at IS NULL",
          [principal.userId, courseId],
        )
      ).rows.length
    )
      throw new AppError(
        409,
        "PLACEMENT_REUSE_UNAVAILABLE",
        "Hãy hoàn tất lượt đầu vào đang mở trước khi dùng lại kết quả.",
      );
    const reusable = await reusablePlacement(tx, principal.userId, {
      revision: "course-entry-v1",
      courseId,
      releaseId: enrollment.release_id,
      language: enrollment.language,
      minimumLevel: current.minimumLevel,
    });
    if (!reusable || reusable.public.attemptId !== attemptId)
      throw new AppError(
        409,
        "PLACEMENT_REUSE_UNAVAILABLE",
        "Kết quả đầu vào không còn phù hợp. Hãy tải lại hoặc kiểm tra đầu vào.",
      );
    await tx.query(
      "UPDATE enrollments SET placement_level=$3,skill_profile=$4 WHERE user_id=$1 AND course_id=$2",
      [
        principal.userId,
        courseId,
        reusable.level,
        JSON.stringify(reusable.skillProfile),
      ],
    );
    await tx.query(
      "INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision) VALUES($1,$2,$3,$4,'placement','course-entry-transfer-v1') ON CONFLICT(user_id,target_course_id) DO NOTHING",
      [principal.userId, courseId, reusable.public.sourceCourseId, attemptId],
    );
    return (await courseAccessState(tx, principal.userId, courseId))!;
  });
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
