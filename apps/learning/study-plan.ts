import type { Database } from "../../packages/runtime/database.js";
import type {
  Enrollment,
  Course,
  LessonSummary,
} from "../../packages/contracts/index.js";
import type {
  StudyPlan,
  StudyPlanEnrollment,
} from "../../packages/contracts/study-plan.js";
import { hasCourseAccessSchema } from "./course-access.js";
import { ianaTimezone } from "../../packages/runtime/iana-timezone.js";

type Owned = {
  id: string;
  course_id: string;
  language: string;
  goals: string[];
  placement_level: number | null;
  skill_profile: Enrollment["skillProfile"];
  title: Course["title"];
  level: number;
  next: (LessonSummary & { version: number }) | null;
  review: StudyPlanEnrollment["review"];
  practice: StudyPlanEnrollment["practice"];
};

export async function studyPlan(
  db: Database,
  userId: string,
  timezone?: string,
): Promise<StudyPlan> {
  const zone = ianaTimezone(timezone ?? "Asia/Saigon");
  return db.transaction(async (tx) => {
    const clock = (
      await tx.query<{ server_time: Date; day: string }>(
        "SELECT now() AS server_time,to_char(now() AT TIME ZONE $1,'YYYY-MM-DD') AS day",
        [zone],
      )
    ).rows[0]!;
    const enrolled = (
      await tx.query<Owned>(
        `
      WITH owned AS (
        SELECT e.*,r.course->'title' AS title FROM enrollments e
        JOIN curriculum_releases r ON r.id=e.release_id AND r.sealed
        JOIN courses c ON c.id=e.course_id JOIN languages g ON g.code=c.language
        WHERE e.user_id=$1 AND c.published AND g.state='published'
        ORDER BY e.created_at DESC,e.id LIMIT 20
      ), pinned AS (
        SELECT e.id AS enrollment_id,e.course_id,s.lesson_id AS id,s.lesson_version AS version,v.content
        FROM owned e JOIN curriculum_release_lessons s ON s.release_id=e.release_id
        JOIN lesson_revisions v ON v.lesson_id=s.lesson_id AND v.version=s.lesson_version
        WHERE s.required
      )
      SELECT e.id,e.course_id,e.language,e.goals,e.placement_level,e.skill_profile,e.title,
        bounds.level,unit.next,coalesce(recall.review,'[]'::jsonb) AS review,
        coalesce(written.practice,'[]'::jsonb) AS practice
      FROM owned e
      JOIN LATERAL (SELECT min((content->>'level')::int) AS level FROM pinned WHERE enrollment_id=e.id) bounds ON bounds.level IS NOT NULL
      LEFT JOIN LATERAL (
        SELECT jsonb_build_object('id',s.id,'courseId',s.course_id,'title',s.content->'title',
          'skill',s.content->>'skill','level',(s.content->>'level')::int,
          'minutes',(s.content->>'minutes')::int,'position',(s.content->>'position')::int,
          'version',s.version) AS next
        FROM pinned s WHERE s.enrollment_id=e.id
          AND (s.content->>'level')::int>=COALESCE(e.placement_level,bounds.level)
          AND NOT e.completed_lessons ? s.id
        ORDER BY (s.content->>'position')::int,s.id LIMIT 1
      ) unit ON true
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(items.item ORDER BY items.mistakes DESC,items.due_at,items.lesson_id) AS review
        FROM (
          SELECT r.lesson_id,sum(r.mistakes)::int AS mistakes,min(r.due_at) AS due_at,
            jsonb_build_object('id',r.lesson_id,'title',s.content->'title',
              'mistakes',sum(r.mistakes)::int,'questionCount',count(*)::int,'dueAt',min(r.due_at)) AS item
          FROM review_items r JOIN pinned s ON s.id=r.lesson_id AND s.enrollment_id=e.id
          WHERE r.user_id=$1 AND r.course_id=e.course_id AND r.due_at<=now()
          GROUP BY r.lesson_id,s.content->'title'
          ORDER BY sum(r.mistakes) DESC,min(r.due_at),r.lesson_id LIMIT 3
        ) items
      ) recall ON true
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(items.item ORDER BY items.updated_at DESC) AS practice FROM (
          SELECT w.updated_at,jsonb_build_object('lessonId',w.lesson_id,'title',s.content->'title',
            'kind',w.snapshot->'task'->>'kind','inputRevision',evaluated.feedback->'inputRevision',
            'issues',evaluated.feedback->'issues') AS item
          FROM learning_work w JOIN lesson_revisions s ON s.lesson_id=w.lesson_id AND s.version=w.lesson_version
          JOIN LATERAL (SELECT feedback FROM learning_work_feedback f WHERE f.work_id=w.id AND f.user_id=w.user_id ORDER BY revision DESC LIMIT 1) evaluated ON true
          WHERE w.user_id=$1 AND s.content->>'courseId'=e.course_id
            AND jsonb_array_length(evaluated.feedback->'issues')>0
          ORDER BY w.updated_at DESC LIMIT 3
        ) items
      ) written ON true
      ORDER BY e.created_at DESC,e.id
    `,
        [userId],
      )
    ).rows;
    const grants = (await hasCourseAccessSchema(tx))
      ? (
          await tx.query<{ target_course_id: string; source_kind: string }>(
            "SELECT target_course_id,source_kind FROM course_access_grants WHERE user_id=$1",
            [userId],
          )
        ).rows
      : null;
    const accessible = grants && new Set(grants.map((r) => r.target_course_id));
    const earned = new Set(
      grants
        ?.filter((r) => r.source_kind === "checkpoint")
        .map((r) => r.target_course_id),
    );
    const available = enrolled.length
      ? (
          await tx.query<{
            id: string;
            language: string;
            title: Course["title"];
            label: string;
            level: number;
          }>(
            `
      SELECT c.id,c.language,r.course->'title' AS title,r.course->>'level' AS label,
        min((s.content->>'level')::int) AS level
      FROM courses c JOIN curriculum_heads h ON h.course_id=c.id
      JOIN curriculum_releases r ON r.id=h.release_id AND r.sealed
      JOIN curriculum_release_lessons p ON p.release_id=r.id AND p.required
      JOIN lesson_revisions s ON s.lesson_id=p.lesson_id AND s.version=p.lesson_version
      JOIN languages g ON g.code=c.language
      WHERE c.published AND g.state='published' AND c.language=ANY($1::text[])
      GROUP BY c.id,c.language,r.course ORDER BY level,c.id
    `,
            [[...new Set(enrolled.map((e) => e.language))]],
          )
        ).rows
      : [];
    return {
      serverTime: new Date(clock.server_time).toISOString(),
      day: clock.day,
      timezone: zone,
      enrollmentLimit: 20,
      enrollments: enrolled.map((e) => {
        const blocked = accessible !== null && !accessible.has(e.course_id);
        const placement =
          e.placement_level ?? (earned.has(e.course_id) ? e.level : null);
        const course =
          placement === null
            ? undefined
            : available.find(
                (c) =>
                  c.language === e.language &&
                  c.level >=
                    (!e.next && e.level >= placement ? e.level + 1 : placement),
              );
        const suggest =
          placement !== null &&
          course?.id !== e.course_id &&
          (e.level !== placement || !e.next)
            ? course
            : undefined;
        return {
          enrollmentId: e.id,
          courseId: e.course_id,
          language: e.language,
          title: e.title,
          placementLevel: e.placement_level,
          goals: e.goals,
          practice: blocked ? [] : e.practice,
          placementRecommendations: (
            ["listening", "reading", "typing", "speaking"] as const
          )
            .flatMap((skill) => {
              const result = e.skill_profile[skill];
              return result?.status === "assessed" &&
                typeof result.score === "number" &&
                Number.isFinite(result.score) &&
                result.score >= 0 &&
                result.score < 70
                ? [
                    {
                      skill: skill === "typing" ? ("writing" as const) : skill,
                      score: result.score,
                      reason: "measured-weakness" as const,
                    },
                  ]
                : [];
            })
            .sort((a, b) => a.score - b.score),
          weakSkills: (["reading", "typing"] as const)
            .flatMap((skill) => {
              const result = e.skill_profile[skill];
              return result?.status === "assessed" &&
                typeof result.score === "number" &&
                Number.isFinite(result.score) &&
                result.score >= 0 &&
                result.score < 70
                ? [{ skill, score: result.score }]
                : [];
            })
            .sort((a, b) => a.score - b.score),
          status: blocked
            ? "course-access-required"
            : placement === null
              ? "placement-required"
              : suggest
                ? "course-suggested"
                : e.level < placement
                  ? "course-unavailable"
                  : e.next
                    ? "ready"
                    : "complete",
          suggestedCourse: suggest
            ? { id: suggest.id, title: suggest.title, level: suggest.label }
            : null,
          next: blocked || placement === null || suggest ? null : e.next,
          review: blocked ? [] : e.review,
        };
      }),
    };
  });
}
