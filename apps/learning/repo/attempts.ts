import { randomUUID, createHash } from "node:crypto";
import { hasMigration, runRead, type Database, type SqlClient } from "../../../packages/runtime/database.js";
import { AppError, type Principal } from "../../../packages/runtime/security.js";
import {
  publicQuestion,
  type Attempt,
  type Course,
  type Enrollment,
  type ExamIntegrity,
  type Grade,
} from "../../../packages/contracts/index.js";
import {
  normalizeAnswer,
  publicLesson,
  type ContentLesson,
} from "../content.js";
import { diagnosticBank, diagnosticLevel } from "../diagnostic.js";
import { placementTiming } from "../placement-timing.js";
import { placementQuestion } from "../placement-choices.js";
import { ownedEnrollment } from "../enrollment-state.js";
import { effectiveRelease, releaseLessons } from "../curriculum-releases.js";
import {
  courseEntryPolicy,
  entryAssessmentRequired,
  hasCourseAccessSchema,
  placementQualifiesForEntry,
} from "../course-access.js";
import {
  finalizePlacementIntegrity,
  initialPlacementIntegrity,
  placementReview,
} from "../placement-integrity.js";
import {
  addFourSkillPlacement,
  fourSkillOutcome,
  fourSkillProfile,
} from "../placement-four-skills.js";
import { readPlacementEvidence } from "../placement-evidence.js";
import { recordStreakActivity } from "../streak.js";
import { recordPetMissionEvent } from "../pet.js";
import { recordImplicitRecommenderOutcome } from "../recommender.js";
import type { createCourseCheckpointRepository } from "../checkpoint-repository.js";

export interface AttemptRow {
  id: string;
  user_id: string;
  lesson_id: string;
  course_id: string;
  language: string;
  mode: "practice" | "exam" | "placement";
  content: ContentLesson;
  expires_at: Date;
  saved_answers: Record<string, string>;
  answer_revision: number;
  submitted_at: Date | null;
  cancelled_at: Date | null;
  payload_hash: string | null;
  exam_integrity: ExamIntegrity | null;
}

export const digestAnswers = (answers: Record<string, string>) =>
  createHash("sha256")
    .update(
      JSON.stringify(
        Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)),
      ),
    )
    .digest("hex");

export function requireOfferedChoices(
  questions: ContentLesson["questions"],
  answers: Record<string, string>,
) {
  if (
    questions.some(
      (q) =>
        q.type === "choice" &&
        answers[q.id]?.trim() &&
        !q.options?.includes(answers[q.id]!),
    )
  )
    throw new AppError(
      400,
      "INVALID_ANSWER",
      "Hãy chọn một đáp án được cung cấp.",
    );
}

export const attemptView = (row: AttemptRow) => ({
  id: row.id,
  language: row.language,
  courseId: row.course_id,
  lessonId: row.lesson_id,
  mode: row.mode,
  ...(row.content.fourSkills
    ? { placement: row.content.fourSkills.public }
    : {}),
  ...(row.mode === "placement" && (row.exam_integrity || !row.submitted_at)
    ? { integrity: row.exam_integrity ?? initialPlacementIntegrity() }
    : {}),
  questions: publicLesson(row.content).questions.map((question) => ({
    ...question,
    ...(row.content.diagnostic || row.content.assessmentReading
      ? {
          passageId:
            row.content.fourSkills?.questionPassages[question.id] ??
            (row.content.diagnostic ?? row.content.assessmentReading)!
              .questionPassages[question.id],
        }
      : row.content.unit
        ? { passageId: row.content.id }
        : {}),
  })),
  ...(row.content.diagnostic || row.content.assessmentReading
    ? {
        passages: [
          ...(row.content.fourSkills?.listeningPassages ?? []),
          ...(row.content.diagnostic ?? row.content.assessmentReading)!
            .passages,
        ],
      }
    : row.content.unit
      ? {
          passages: [
            {
              id: row.content.id,
              text: row.content.text,
              audioLocale: row.content.audioLocale,
            },
          ],
        }
      : {}),
  expiresAt: new Date(row.expires_at).toISOString(),
  ...(row.mode === "placement" && row.content.assessmentTiming
    ? {
        timing: {
          version: row.content.assessmentTiming.version,
          durationSeconds: row.content.assessmentTiming.durationSeconds,
        },
      }
    : {}),
  ...(row.mode === "placement"
    ? { savedAnswers: row.saved_answers, answerRevision: row.answer_revision }
    : {}),
});

export function createAttemptHandlers(deps: {
  db: Database;
  readClient: SqlClient;
  placementOptions: { fourSkills?: boolean; publicRoot?: string };
  checkpointRepository: () => Promise<Awaited<ReturnType<typeof createCourseCheckpointRepository>> | null>;
  requireCheckpoints: () => Promise<Awaited<ReturnType<typeof createCourseCheckpointRepository>>>;
  getCourse: (id: string) => Promise<Course>;
  getLesson: (id: string, principal?: Principal, client?: SqlClient) => Promise<ContentLesson>;
}) {
  const {
    db,
    readClient,
    placementOptions,
    checkpointRepository,
    requireCheckpoints,
    getCourse,
    getLesson,
  } = deps;

  async function activeAttempt(
    principal: Principal,
    input: {
      lessonId?: string;
      courseId?: string;
      scope?: "course-checkpoint";
    },
    tx: SqlClient = db,
  ) {
    if (input.scope === "course-checkpoint") {
      if (!input.courseId || input.lessonId)
        throw new AppError(
          400,
          "INVALID_INPUT",
          "Hãy chọn đúng khóa học của lượt kiểm tra.",
        );
      return (await requireCheckpoints()).active(principal, input.courseId);
    }
    const row = input.lessonId
      ? (
          await tx.query<AttemptRow>(
            "SELECT id,user_id,lesson_id,course_id,language,mode,content,expires_at,saved_answers,answer_revision,submitted_at,cancelled_at,payload_hash,exam_integrity FROM learning_attempts WHERE user_id=$1 AND lesson_id=$2 AND submitted_at IS NULL AND cancelled_at IS NULL AND mode<>'placement' AND expires_at>now() ORDER BY created_at DESC,id DESC LIMIT 1",
            [principal.userId, input.lessonId],
          )
        ).rows[0]
      : input.courseId
        ? (
            await tx.query<AttemptRow>(
              "SELECT id,user_id,lesson_id,course_id,language,mode,content,expires_at,saved_answers,answer_revision,submitted_at,cancelled_at,payload_hash,exam_integrity FROM learning_attempts WHERE user_id=$1 AND course_id=$2 AND submitted_at IS NULL AND cancelled_at IS NULL AND mode='placement' ORDER BY created_at DESC,id DESC LIMIT 1",
              [principal.userId, input.courseId],
            )
          ).rows[0]
        : undefined;
    return row ? attemptView(row) : null;
  }

  async function selectedPlacement(
    tx: SqlClient,
    principal: Principal,
    courseId: string,
    course: Course,
    retakeOf?: string,
  ) {
    const release = await effectiveRelease(tx, courseId, principal.userId);
    if (!release)
      throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
    const contentRows = (await releaseLessons(tx, release.id)).map(
      (content) => ({ content }),
    );
    const legacyBank = contentRows
      .flatMap(({ content }) =>
        content.questions.map((question) =>
          placementQuestion(content, question, principal.userId),
        ),
      )
      .slice(0, 6);
    const accessSchema = await hasCourseAccessSchema(tx);
    const rich =
      accessSchema ||
      (course.level !== "Foundation" &&
        contentRows.some((row) => row.content.unit));
    const richRows = rich
      ? (
          await tx.query<{ content: ContentLesson }>(
            "SELECT s.content FROM curriculum_heads h LEFT JOIN enrollments e ON e.course_id=h.course_id AND e.user_id=$2 JOIN curriculum_releases r ON r.id=COALESCE(e.release_id,h.release_id) AND r.sealed JOIN curriculum_release_lessons p ON p.release_id=r.id AND p.required JOIN lesson_revisions s ON s.lesson_id=p.lesson_id AND s.version=p.lesson_version JOIN courses c ON c.id=h.course_id JOIN languages l ON l.code=c.language WHERE c.language=$1 AND c.published=true AND l.state='published' AND r.course->>'level'<>'Foundation' AND s.content->'unit' IS NOT NULL ORDER BY (s.content->>'level')::integer,(s.content->>'position')::integer",
            [course.language, principal.userId],
          )
        ).rows
      : [];
    const diagnosticSeed =
      accessSchema && retakeOf
        ? `${principal.userId}:retake:${retakeOf}`
        : principal.userId;
    const diagnostic = richRows.length
      ? diagnosticBank(
          richRows.map((row) => row.content),
          principal.userId,
          diagnosticSeed,
        )
      : null;
    const bank = diagnostic?.questions ?? legacyBank;
    if (!bank.length)
      throw new AppError(
        409,
        "ASSESSMENT_UNAVAILABLE",
        "Khóa học chưa có bài kiểm tra đầu vào.",
      );
    const snapshot = {
      ...contentRows[0]!.content,
      id: `placement-${courseId}`,
      questions: bank,
      ...(accessSchema
        ? {
            placementAccess: {
              policy: courseEntryPolicy(
                release.course,
                release.id,
                contentRows
                  .map((r) => r.content)
                  .filter((l) =>
                    release.content.requiredLessonIds.includes(l.id),
                  ),
              ),
              coveredDiagnosticLevels: diagnostic
                ? [...new Set(Object.values(diagnostic.snapshot.levels))].sort(
                    (a, b) => a - b,
                  )
                : [],
            },
          }
        : {}),
      ...(diagnostic
        ? {
            diagnostic: diagnostic.snapshot,
            unit: undefined,
            text: "",
            vocabulary: [],
            explanation: {},
          }
        : {
            assessmentReading: {
              questionPassages: Object.fromEntries(
                contentRows.flatMap(({ content }) =>
                  content.questions
                    .filter((q) => legacyBank.some((b) => b.id === q.id))
                    .map((q) => [q.id, content.id]),
                ),
              ),
              passages: contentRows
                .filter(({ content }) =>
                  content.questions.some((q) =>
                    legacyBank.some((b) => b.id === q.id),
                  ),
                )
                .map(({ content }) => ({
                  id: content.id,
                  text: content.text,
                  audioLocale: content.audioLocale,
                })),
            },
          }),
    };
    let timing;
    try {
      timing = placementTiming(
        bank,
        snapshot.diagnostic ?? snapshot.assessmentReading!,
        course.language,
      );
    } catch {
      throw new AppError(
        409,
        "ASSESSMENT_UNAVAILABLE",
        "Hãy kiểm tra lại nội dung và thời lượng bài đầu vào.",
      );
    }
    const prepared = { ...snapshot, assessmentTiming: timing };
    const result =
      placementOptions.fourSkills === false
        ? prepared
        : await addFourSkillPlacement(
            prepared,
            course.language,
            placementOptions.publicRoot,
          );
    if (
      !result.assessmentTiming ||
      result.assessmentTiming.durationSeconds > 14400
    )
      throw new AppError(
        409,
        "ASSESSMENT_UNAVAILABLE",
        "Thời lượng đề vượt giới hạn.",
      );
    return result as typeof prepared;
  }

  function placementPreview(
    principal: Principal,
    courseId: string,
    snapshot: Awaited<ReturnType<typeof selectedPlacement>>,
    retakeOf?: string,
  ) {
    return {
      id: createHash("sha256")
        .update(
          JSON.stringify([
            principal.userId,
            courseId,
            retakeOf ?? null,
            snapshot,
          ]),
        )
        .digest("hex"),
      courseId,
      retakeOf: retakeOf ?? null,
      questionCount: snapshot.questions.length,
      durationSeconds: snapshot.assessmentTiming.durationSeconds,
      timingPolicyRevision: snapshot.assessmentTiming.version,
      ...(snapshot.fourSkills ? { placement: snapshot.fourSkills.public } : {}),
    };
  }

  return {
    activeAttempt,
    async placementAnswerReview(principal: Principal, id: string) {
      const row = (
        await db.query<AttemptRow & { result: Grade | null }>(
          "SELECT a.id,a.user_id,a.lesson_id,a.course_id,a.language,a.mode,a.content,a.expires_at,a.saved_answers,a.answer_revision,a.submitted_at,a.cancelled_at,a.payload_hash,a.exam_integrity,r.result FROM learning_attempts a LEFT JOIN learning_results r ON r.attempt_id=a.id WHERE a.id=$1 AND a.user_id=$2",
          [id, principal.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
      if (row.mode !== "placement" || !row.submitted_at || !row.result)
        throw new AppError(
          409,
          "ATTEMPT_NOT_FINISHED",
          "Finish this placement before reviewing its answers.",
        );
      if (
        (row.result.outcome === "abandoned" ||
          row.result.outcome === "tab-switch-limit") &&
        row.content.placementAccess
      )
        throw new AppError(
          403,
          "REVIEW_UNAVAILABLE",
          "Không thể xem đáp án cho lượt kiểm tra đầu vào đã bỏ dở.",
        );
      if (row.result.review) return row.result.review;
      const known = digestAnswers(row.saved_answers) === row.payload_hash;
      return placementReview(row.content, known ? row.saved_answers : {}).map(
        (question) => ({
          ...question,
          correct:
            row.result!.feedback.find((item) => item.questionId === question.id)
              ?.correct ?? false,
          selectionKnown: known,
        }),
      );
    },
    async attempt(principal: Principal, id: string): Promise<Attempt> {
      const checkpoints = await checkpointRepository();
      if (checkpoints && (await checkpoints.hasAttempt(principal, id)))
        return checkpoints.get(principal, id);
      const row = (
        await db.query<AttemptRow>(
          "SELECT id,user_id,lesson_id,course_id,language,mode,content,expires_at,saved_answers,answer_revision,submitted_at,cancelled_at,payload_hash,exam_integrity FROM learning_attempts WHERE id=$1 AND user_id=$2",
          [id, principal.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "ATTEMPT_NOT_FOUND",
          "Không tìm thấy lượt bài.",
        );
      const result = row.submitted_at
        ? (
            await db.query<{ result: Grade }>(
              "SELECT result FROM learning_results WHERE attempt_id=$1",
              [id],
            )
          ).rows[0]?.result
        : undefined;
      return {
        ...attemptView(row),
        state: row.cancelled_at
          ? "cancelled"
          : row.submitted_at
            ? "submitted"
            : "open",
        ...(result ? { result } : {}),
      };
    },
    async issue(
      principal: Principal,
      input: { lessonId: string; mode: "practice" | "exam" },
    ) {
      let lesson = await getLesson(input.lessonId, principal);
      const enrollment = await ownedEnrollment(
        db,
        principal.userId,
        lesson.courseId,
      );
      if (
        await entryAssessmentRequired(
          db,
          principal.userId,
          lesson.courseId,
          enrollment.placement_level,
        )
      )
        throw new AppError(
          409,
          "PLACEMENT_REQUIRED",
          "Hãy kiểm tra đầu vào trước khi bắt đầu bài học.",
        );
      return db.transaction(async (tx) => {
        await ownedEnrollment(tx, principal.userId, lesson.courseId, true);
        lesson = await getLesson(input.lessonId, principal, tx);
        const active = await activeAttempt(
          principal,
          { lessonId: lesson.id },
          tx,
        );
        if (active) return active;
        await tx.query(
          "UPDATE learning_attempts SET cancelled_at=now() WHERE user_id=$1 AND course_id=$2 AND lesson_id=$3 AND submitted_at IS NULL AND cancelled_at IS NULL AND mode<>'placement' AND expires_at<=now()",
          [principal.userId, lesson.courseId, lesson.id],
        );
        const row = (
          await tx.query<AttemptRow>(
            `INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,now()+interval '20 minutes') RETURNING *`,
            [
              randomUUID(),
              principal.userId,
              lesson.courseId,
              lesson.id,
              enrollment.language,
              input.mode,
              JSON.stringify(lesson),
            ],
          )
        ).rows[0]!;
        return attemptView(row);
      });
    },
    async placementPreparation(
      principal: Principal,
      courseId: string,
      retakeOf?: string,
    ) {
      const course = await getCourse(courseId);
      await ownedEnrollment(readClient, principal.userId, courseId);
      const activeRow = (
        await runRead<AttemptRow & { expired: boolean }>(
          db,
          "SELECT id,user_id,lesson_id,course_id,language,mode,content,expires_at,saved_answers,answer_revision,submitted_at,cancelled_at,payload_hash,exam_integrity, (expires_at <= clock_timestamp()) AS expired FROM learning_attempts WHERE user_id=$1 AND course_id=$2 AND submitted_at IS NULL AND cancelled_at IS NULL AND mode='placement' ORDER BY created_at DESC,id DESC LIMIT 1",
          [principal.userId, courseId],
        )
      ).rows[0];
      if (activeRow) {
        return {
          attempt: attemptView(activeRow),
          preview: null,
          attemptExpired: Boolean(activeRow.expired),
        };
      }
      const completed = (
        await runRead<AttemptRow & { result: Grade }>(
          db,
          `SELECT a.id,a.user_id,a.lesson_id,a.course_id,a.language,a.mode,a.content,a.expires_at,a.saved_answers,a.answer_revision,a.submitted_at,a.cancelled_at,a.payload_hash,a.exam_integrity,r.result FROM learning_attempts a JOIN learning_results r ON r.attempt_id=a.id WHERE a.user_id=$1 AND a.course_id=$2 AND a.mode='placement' ORDER BY a.created_at DESC,a.id DESC LIMIT 1`,
          [principal.userId, courseId],
        )
      ).rows[0];
      if (completed && retakeOf !== completed.id)
        return {
          attempt: {
            ...attemptView(completed),
            state: "submitted" as const,
            result: completed.result,
          },
          preview: null,
          attemptExpired: false,
        };
      if (retakeOf && !completed)
        throw new AppError(
          409,
          "RETAKE_UNAVAILABLE",
          "Hãy hoàn tất đầu vào trước khi làm lại.",
        );
      const snapshot = await selectedPlacement(
        readClient,
        principal,
        courseId,
        course,
        retakeOf,
      );
      return {
        attempt: null,
        preview: placementPreview(principal, courseId, snapshot, retakeOf),
        attemptExpired: false,
      };
    },
    async issuePlacement(
      principal: Principal,
      courseId: string,
      retakeOf?: string,
      previewId?: string,
    ) {
      const course = await getCourse(courseId);
      return db.transaction(async (tx) => {
        await ownedEnrollment(tx, principal.userId, courseId, true);
        const active = await activeAttempt(principal, { courseId }, tx);
        if (active) return active;
        const completed = (
          await tx.query<AttemptRow & { result: Grade }>(
            `SELECT a.id,a.user_id,a.lesson_id,a.course_id,a.language,a.mode,a.content,a.expires_at,a.saved_answers,a.answer_revision,a.submitted_at,a.cancelled_at,a.payload_hash,a.exam_integrity,r.result FROM learning_attempts a JOIN learning_results r ON r.attempt_id=a.id
           WHERE a.user_id=$1 AND a.course_id=$2 AND a.mode='placement'
           ORDER BY a.created_at DESC,a.id DESC LIMIT 1`,
            [principal.userId, courseId],
          )
        ).rows[0];
        if (completed && retakeOf !== completed.id)
          return { ...attemptView(completed), result: completed.result };
        if (retakeOf && !completed)
          throw new AppError(
            409,
            "RETAKE_UNAVAILABLE",
            "Complete a placement before retaking it.",
          );
        if (retakeOf && (await hasCourseAccessSchema(tx))) {
          const recent = (
            await tx.query<{ count: string; retry_after: number | null }>(
              `SELECT count(*)::text AS count,
                GREATEST(1, ceil(extract(epoch FROM (min(created_at) + interval '1 hour') - clock_timestamp())))::int AS retry_after
               FROM learning_attempts
               WHERE user_id=$1 AND course_id=$2 AND mode='placement' AND created_at>clock_timestamp()-interval '1 hour'`,
              [principal.userId, courseId],
            )
          ).rows[0]!;
          if (Number(recent.count) >= 3)
            throw new AppError(
              429,
              "PLACEMENT_RETAKE_COOLDOWN",
              "Bạn vừa làm lại bài kiểm tra đầu vào nhiều lần. Hãy chờ một chút rồi thử lại.",
              {
                reason: "placement_retake_limit",
                retryAfterSeconds: recent.retry_after ?? 3600,
              },
            );
        }
        const snapshot = await selectedPlacement(
          tx,
          principal,
          courseId,
          course,
          retakeOf,
        );
        const timing = snapshot.assessmentTiming;
        const preview = placementPreview(
          principal,
          courseId,
          snapshot,
          retakeOf,
        );
        if (previewId && previewId !== preview.id)
          throw new AppError(
            409,
            "PLACEMENT_PREVIEW_CHANGED",
            "Đề hoặc thời lượng đã thay đổi. Hãy xem lại trước khi bắt đầu.",
          );
        const row = (
          await tx.query<AttemptRow>(
            `WITH stamp AS MATERIALIZED (SELECT clock_timestamp() AS issued_at)
        INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,created_at,expires_at)
        SELECT $1,$2,$3,$4,$5,'placement',$6,stamp.issued_at,stamp.issued_at+$7*interval '1 second' FROM stamp RETURNING *`,
            [
              randomUUID(),
              principal.userId,
              courseId,
              snapshot.id,
              course.language,
              JSON.stringify(snapshot),
              timing.durationSeconds,
            ],
          )
        ).rows[0]!;
        return attemptView(row);
      });
    },
    async savePlacementAnswers(
      principal: Principal,
      id: string,
      answers: Record<string, string>,
      expectedRevision: number,
    ) {
      const checkpoints = await checkpointRepository();
      if (checkpoints && (await checkpoints.hasAttempt(principal, id)))
        return checkpoints.saveAnswers(
          principal,
          id,
          answers,
          expectedRevision,
        );
      return db.transaction(async (tx) => {
        const row = (
          await tx.query<AttemptRow & { cancelled_at: Date | null }>(
            "SELECT id,user_id,lesson_id,course_id,language,mode,content,expires_at,saved_answers,answer_revision,submitted_at,cancelled_at,payload_hash,exam_integrity FROM learning_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
            [id, principal.userId],
          )
        ).rows[0];
        if (!row)
          throw new AppError(
            404,
            "ATTEMPT_NOT_FOUND",
            "Không tìm thấy lượt bài.",
          );
        if (row.mode !== "placement")
          throw new AppError(
            409,
            "NOT_PLACEMENT",
            "Chỉ lưu đáp án cho lượt kiểm tra đầu vào.",
          );
        if (row.cancelled_at || row.submitted_at)
          throw new AppError(
            409,
            "ATTEMPT_CLOSED",
            "Lượt kiểm tra đã kết thúc.",
          );
        if (
          Object.keys(answers).some(
            (key) => !row.content.questions.some((q) => q.id === key),
          )
        )
          throw new AppError(
            400,
            "UNKNOWN_ANSWER",
            "Đáp án không thuộc lượt bài này.",
          );
        const view = async () => ({
          answers: row.saved_answers,
          revision: row.answer_revision,
          serverTime: new Date(
            (
              await tx.query<{ server_time: Date }>(
                "SELECT clock_timestamp() AS server_time",
              )
            ).rows[0]!.server_time,
          ).toISOString(),
        });
        if (
          row.answer_revision === expectedRevision + 1 &&
          digestAnswers(row.saved_answers) === digestAnswers(answers)
        )
          return view();
        const valid = (
          await tx.query<{ valid: boolean }>(
            "SELECT expires_at>clock_timestamp() AS valid FROM learning_attempts WHERE id=$1",
            [id],
          )
        ).rows[0]!.valid;
        if (!valid)
          throw new AppError(409, "ATTEMPT_EXPIRED", "Lượt bài đã hết hạn.");
        if (row.answer_revision !== expectedRevision)
          throw new AppError(
            409,
            "ANSWER_CONFLICT",
            "Đáp án đã thay đổi trên thiết bị khác. Tải lại lượt kiểm tra để tiếp tục.",
          );
        requireOfferedChoices(row.content.questions, answers);
        const updated = (
          await tx.query<Pick<AttemptRow, "saved_answers" | "answer_revision">>(
            `WITH stamp AS MATERIALIZED (SELECT clock_timestamp() AS accepted_at)
           UPDATE learning_attempts a SET saved_answers=$2,answer_revision=answer_revision+1
           FROM stamp WHERE a.id=$1 AND a.expires_at>stamp.accepted_at RETURNING a.saved_answers,a.answer_revision`,
            [id, JSON.stringify(answers)],
          )
        ).rows[0];
        if (!updated)
          throw new AppError(409, "ATTEMPT_EXPIRED", "Lượt bài đã hết hạn.");
        row.saved_answers = updated.saved_answers;
        row.answer_revision = updated.answer_revision;
        return view();
      });
    },
    async submit(
      principal: Principal,
      id: string,
      answers: Record<string, string>,
      deadlineOnly = false,
    ): Promise<Grade> {
      const checkpoints = await checkpointRepository();
      if (checkpoints && (await checkpoints.hasAttempt(principal, id)))
        return checkpoints.submit(principal, id, answers, deadlineOnly);
      return db.transaction(async (tx) => {
        const attempt = (
          await tx.query<AttemptRow & { valid: boolean }>(
            "SELECT id,user_id,lesson_id,course_id,language,mode,content,expires_at,saved_answers,answer_revision,submitted_at,cancelled_at,payload_hash,exam_integrity, expires_at>clock_timestamp() AS valid FROM learning_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
            [id, principal.userId],
          )
        ).rows[0];
        if (!attempt)
          throw new AppError(
            404,
            "ATTEMPT_NOT_FOUND",
            "Không tìm thấy lượt bài.",
          );
        if (attempt.cancelled_at)
          throw new AppError(
            409,
            "ATTEMPT_CANCELLED",
            "Lượt bài đã được dừng.",
          );
        if (deadlineOnly) {
          if (attempt.mode !== "placement")
            throw new AppError(
              409,
              "NOT_PLACEMENT",
              "Chỉ kết thúc lượt kiểm tra đầu vào.",
            );
          answers = attempt.saved_answers;
        }
        const payloadHash = digestAnswers(answers);
        if (attempt.submitted_at) {
          const existing = (
            await tx.query<{ result: Grade }>(
              "SELECT result FROM learning_results WHERE attempt_id=$1",
              [id],
            )
          ).rows[0]!.result;
          if (existing.integrity?.terminationReason) return existing;
          if (!deadlineOnly && attempt.payload_hash !== payloadHash)
            throw new AppError(
              409,
              "ALREADY_SUBMITTED",
              "Lượt bài đã được nộp với đáp án khác.",
            );
          return existing;
        }
        const alive = attempt.valid;
        if (alive && deadlineOnly)
          throw new AppError(
            409,
            "ATTEMPT_NOT_EXPIRED",
            "Lượt kiểm tra vẫn còn thời gian.",
          );
        if (!alive && !deadlineOnly)
          throw new AppError(409, "ATTEMPT_EXPIRED", "Lượt bài đã hết hạn.");
        const questions = attempt.content.questions;
        if (
          Object.keys(answers).some(
            (key) => !questions.some((question) => question.id === key),
          )
        )
          throw new AppError(
            400,
            "UNKNOWN_ANSWER",
            "Đáp án không thuộc lượt bài này.",
          );
        if (!deadlineOnly) requireOfferedChoices(questions, answers);
        const feedback = questions.map((question) => ({
          questionId: question.id,
          correct:
            question.type === "choice"
              ? !!answers[question.id]?.trim() &&
                question.options?.includes(answers[question.id]!) === true &&
                answers[question.id] === question.answer
              : !!question.answer.trim() &&
                normalizeAnswer(answers[question.id] ?? "") ===
                  normalizeAnswer(question.answer),
          ...(attempt.mode === "practice"
            ? { explanation: question.feedback }
            : {}),
        }));
        const correct = feedback.filter((item) => item.correct).length;
        const result: Grade = {
          attemptId: id,
          score: Math.round((correct / questions.length) * 100),
          correct,
          total: questions.length,
          feedback,
          assisted: attempt.mode === "practice",
          ...(deadlineOnly ? { outcome: "deadline" as const } : {}),
          ...(attempt.mode === "placement"
            ? {
                integrity:
                  attempt.exam_integrity ?? initialPlacementIntegrity(),
                review: placementReview(attempt.content, answers),
              }
            : {}),
        };
        if (attempt.mode === "placement" && attempt.content.fourSkills) {
          Object.assign(
            result,
            fourSkillOutcome(
              attempt.content,
              result,
              await readPlacementEvidence(tx, principal.userId, id),
            ),
          );
        }
        if (await hasMigration(tx, "learning-011")) {
          await tx.query(
            "UPDATE learning_attempts SET submitted_at=now(),payload_hash=$2,lesson_submitted_answers=$3,observation_answered_ids=$4 WHERE id=$1",
            [
              id,
              payloadHash,
              JSON.stringify(answers),
              JSON.stringify(
                questions.filter((q) => answers[q.id]?.trim()).map((q) => q.id),
              ),
            ],
          );
        } else {
          await tx.query(
            "UPDATE learning_attempts SET submitted_at=now(),payload_hash=$2,lesson_submitted_answers=$3 WHERE id=$1",
            [id, payloadHash, JSON.stringify(answers)],
          );
        }
        await tx.query(
          "INSERT INTO learning_results(attempt_id,user_id,result) VALUES ($1,$2,$3)",
          [id, principal.userId, JSON.stringify(result)],
        );
        const enrollment = await ownedEnrollment(
          tx,
          principal.userId,
          attempt.course_id,
          true,
        );
        if (attempt.mode === "placement") {
          const level = attempt.content.diagnostic
            ? diagnosticLevel(
                questions,
                attempt.content.diagnostic,
                new Set(
                  feedback
                    .filter((item) => item.correct)
                    .map((item) => item.questionId),
                ),
              )
            : result.score >= 80
              ? 2
              : 1;
          const profile: Enrollment["skillProfile"] = {};
          for (const skill of [
            "reading",
            "listening",
            "speaking",
            "typing",
            "handwriting",
          ] as const) {
            const items = questions.filter(
              (question) => question.skill === skill,
            );
            const hits = items.filter(
              (question) =>
                feedback.find((item) => item.questionId === question.id)
                  ?.correct,
            ).length;
            profile[skill] = items.length
              ? {
                  status: "assessed",
                  score: Math.round((hits / items.length) * 100),
                }
              : { status: "unassessed" };
          }
          if (result.skillBreakdown)
            Object.assign(profile, fourSkillProfile(result.skillBreakdown));
          await tx.query(
            "UPDATE enrollments SET placement_level=$3,skill_profile=$4 WHERE user_id=$1 AND course_id=$2",
            [
              principal.userId,
              attempt.course_id,
              level,
              JSON.stringify(profile),
            ],
          );
          const entry = attempt.content.placementAccess;
          if (
            entry &&
            (await hasCourseAccessSchema(tx)) &&
            entry.policy.courseId === attempt.course_id &&
            entry.policy.language === attempt.language &&
            placementQualifiesForEntry(
              entry.policy,
              level,
              entry.coveredDiagnosticLevels,
            )
          )
            await tx.query(
              "INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision) VALUES($1,$2,$2,$3,'placement',$4) ON CONFLICT(user_id,target_course_id) DO NOTHING",
              [principal.userId, attempt.course_id, id, entry.policy.revision],
            );
        } else {
          if (attempt.content.vaultSource && result.score >= 70) {
            await tx.query(
              `INSERT INTO vault_lesson_completions(user_id,lesson_id,lesson_version,attempt_id)
              VALUES($1,$2,$3,$4) ON CONFLICT(user_id,lesson_id,lesson_version) DO NOTHING`,
              [
                principal.userId,
                attempt.lesson_id,
                attempt.content.version,
                id,
              ],
            );
          }
          if (
            !attempt.content.vaultSource &&
            result.score >= 70 &&
            !enrollment.completed_lessons.includes(attempt.lesson_id)
          ) {
            await tx.query(
              "UPDATE enrollments SET completed_lessons=$3 WHERE user_id=$1 AND course_id=$2",
              [
                principal.userId,
                attempt.course_id,
                JSON.stringify([
                  ...enrollment.completed_lessons,
                  attempt.lesson_id,
                ]),
              ],
            );
          }
          const wrongCounts = new Map<string, number>();
          const rightIds = new Set<string>();
          for (const item of feedback) {
            if (!item.correct) {
              wrongCounts.set(
                item.questionId,
                (wrongCounts.get(item.questionId) ?? 0) + 1,
              );
            } else {
              rightIds.add(item.questionId);
            }
          }
          if (wrongCounts.size) {
            const ids: string[] = [];
            const qids: string[] = [];
            const cnts: number[] = [];
            for (const [qid, cnt] of wrongCounts) {
              ids.push(randomUUID());
              qids.push(qid);
              cnts.push(cnt);
            }
            await tx.query(
              `INSERT INTO review_items(id,user_id,course_id,lesson_id,question_id,mistakes)
               SELECT u.id,$1,$2,$3,u.qid,u.cnt
               FROM unnest($4::uuid[],$5::text[],$6::integer[]) AS u(id,qid,cnt)
               ON CONFLICT(user_id,course_id,question_id)
               DO UPDATE SET mistakes=review_items.mistakes+EXCLUDED.mistakes,due_at=now()`,
              [
                principal.userId,
                attempt.course_id,
                attempt.lesson_id,
                ids,
                qids,
                cnts,
              ],
            );
          }
          if (rightIds.size) {
            await tx.query(
              "UPDATE review_items SET due_at=now()+interval '2 days' WHERE user_id=$1 AND course_id=$2 AND question_id = ANY($3::text[])",
              [principal.userId, attempt.course_id, [...rightIds]],
            );
          }
          const activityId = randomUUID();
          await tx.query(
            "INSERT INTO activity_events(id,user_id,course_id,language,attempt_id,kind) VALUES ($1,$2,$3,$4,$5,$6)",
            [
              activityId,
              principal.userId,
              attempt.course_id,
              attempt.language,
              id,
              "lesson",
            ],
          );
          if (result.score >= 70) {
            await recordStreakActivity(tx, principal, "lesson", id, { legacyActivityId: activityId });
            await recordPetMissionEvent(tx, principal, "lesson_pass", id);
          }
          if (attempt.language === "en" || attempt.language === "zh" || attempt.language === "vi") {
            await recordImplicitRecommenderOutcome(tx, {
              userId: principal.userId,
              language: attempt.language,
              arm: "next_curriculum_lesson",
              itemId: `lesson:${attempt.lesson_id}`,
              completed: result.score >= 70,
              accuracy: Math.max(0, Math.min(1, result.score / 100)),
            });
          }
        }
        return result;
      });
    },
    async review(principal: Principal) {
      const rows = (
        await readClient.query<{
          id: string;
          course_id: string;
          lesson_id: string;
          question_id: string;
          mistakes: number;
          due_at: Date;
          title: ContentLesson["title"];
          question: ContentLesson["questions"][number] | null;
        }>(
          `SELECT r.id,r.course_id,r.lesson_id,r.question_id,r.mistakes,r.due_at,l.content->'title' AS title,q.question
           FROM review_items r
           JOIN lessons l ON l.id=r.lesson_id
           LEFT JOIN LATERAL (
             SELECT q AS question
             FROM jsonb_array_elements(l.content->'questions') q
             WHERE q->>'id'=r.question_id
             LIMIT 1
           ) q ON true
           WHERE r.user_id=$1 AND r.due_at<=now()
           ORDER BY r.due_at
           LIMIT 50`,
          [principal.userId],
        )
      ).rows;
      return rows.map((row) => ({
        id: row.id,
        courseId: row.course_id,
        lessonId: row.lesson_id,
        mistakes: row.mistakes,
        dueAt: new Date(row.due_at).toISOString(),
        title: row.title,
        question: row.question ? publicQuestion(row.question) : undefined,
      }));
    },
    async history(principal: Principal) {
      const rows = (
        await readClient.query<{
          id: string;
          mode: string;
          lesson_title: ContentLesson["title"] | null;
          lesson_version: number | null;
          result: Grade;
          created_at: Date;
          course_id: string;
          language: string;
          checkpoint_title: Course["title"] | null;
        }>(
          `SELECT a.id,a.mode,a.content->'title' AS lesson_title,CASE WHEN a.content ? 'version' THEN (a.content->>'version')::integer ELSE NULL END AS lesson_version,a.course_id,a.language,r.result,r.created_at,cr.course->'title' AS checkpoint_title
           FROM learning_results r JOIN learning_attempts a ON a.id=r.attempt_id
           LEFT JOIN curriculum_releases cr ON cr.id=(r.result#>>'{checkpoint,releaseId}')::uuid
           WHERE r.user_id=$1 ORDER BY r.created_at DESC,r.attempt_id DESC LIMIT 50`,
          [principal.userId],
        )
      ).rows;
      return rows.map((row) => ({
        id: row.id,
        courseId: row.course_id,
        language: row.language,
        ...(row.result.checkpoint
          ? {
              scope: "course-checkpoint" as const,
              title: row.checkpoint_title ?? {
                vi: "Kiểm tra cuối khóa",
                en: "Course checkpoint",
                zh: "课程测评",
              },
              releaseId: row.result.checkpoint.releaseId,
            }
          : { title: row.lesson_title!, lessonVersion: row.lesson_version! }),
        mode: row.mode,
        result: row.result,
        createdAt: new Date(row.created_at).toISOString(),
      }));
    },
    async activeExam(principal: Principal) {
      return (
        (
          await db.query(
            "SELECT id FROM learning_attempts WHERE user_id=$1 AND mode IN ('exam','placement') AND submitted_at IS NULL AND cancelled_at IS NULL AND expires_at>now() LIMIT 1",
            [principal.userId],
          )
        ).rows.length > 0
      );
    },
    async abandonPlacement(principal: Principal, id: string) {
      return db.transaction(
        async (tx) =>
          (await finalizePlacementIntegrity(tx, principal, id, "abandoned"))
            .result!,
      );
    },
    async cancelAttempt(principal: Principal, id: string) {
      const checkpoints = await checkpointRepository();
      if (checkpoints && (await checkpoints.hasAttempt(principal, id)))
        return checkpoints.cancel(principal, id);
      const owned = (
        await db.query<{ mode: string }>(
          "SELECT mode FROM learning_attempts WHERE id=$1 AND user_id=$2",
          [id, principal.userId],
        )
      ).rows[0];
      if (owned?.mode === "placement") {
        await db.transaction((tx) =>
          finalizePlacementIntegrity(tx, principal, id, "abandoned"),
        );
        return { cancelled: true };
      }
      const row = (
        await db.query(
          "UPDATE learning_attempts SET cancelled_at=COALESCE(cancelled_at,now()) WHERE id=$1 AND user_id=$2 AND submitted_at IS NULL RETURNING id",
          [id, principal.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "ATTEMPT_NOT_FOUND",
          "Không tìm thấy lượt bài đang làm.",
        );
      return { cancelled: true };
    },
  };
}
