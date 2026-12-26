import { randomUUID } from "node:crypto";
import { readClientOf, runRead, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { AppError, hashJson, type Principal } from "../../packages/runtime/security.js";
import type {
  CheckpointAttempt,
  Grade,
} from "../../packages/contracts/index.js";
import type {
  CheckpointReadiness,
  IssueCheckpoint,
  CheckpointPreview,
  CheckpointEvidence,
  CourseAccessGrant,
} from "../../packages/contracts/course-checkpoint.js";
import type { CurriculumRelease } from "../../packages/contracts/curriculum-release.js";
import {
  ownedEnrollment,
  lockCourseLifecycle,
  type EnrollmentRow,
} from "./enrollment-state.js";
import { releaseLessons } from "./curriculum-releases.js";
import { checkpointEligibility } from "./course-checkpoint.js";
import { loadCheckpointBank } from "./checkpoint-bank-registry.js";
import { buildCheckpointForm } from "./checkpoint-form.js";
import { checkpointAttemptView } from "./checkpoint-attempt.js";
import {
  prepareCheckpointMedia,
  type PreparedCheckpointSnapshot,
} from "./checkpoint-media.js";
import { scoreCheckpoint } from "./checkpoint-score.js";
import { migrateCourseCheckpoints } from "./checkpoint-migration.js";
import { streakClock, recordStreakActivity } from "./streak.js";
import { requireCourseAccess, entryAssessmentRequired } from "./course-access.js";
import { publicLesson, type ContentLesson } from "./content.js";
import { publicQuestion } from "../../packages/contracts/index.js";
import type { CheckpointPracticeContext } from "../../packages/contracts/assistant.js";

type StoredSnapshot = PreparedCheckpointSnapshot & {
  previewId: string;
  retakeOf: string | null;
};
interface CheckpointRow {
  id: string;
  user_id: string;
  course_id: string;
  language: string;
  mode: "exam" | "practice";
  content: StoredSnapshot;
  expires_at: Date;
  submitted_at: Date | null;
  cancelled_at: Date | null;
  payload_hash: string | null;
  saved_answers: Record<string, string>;
  answer_revision: number;
  answers_saved_at: Date | null;
  streak_timezone: string | null;
  streak_timezone_revision: number | null;
}
const answerHash = (answers: Record<string, string>) =>
  hashJson(Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)));

async function contextForEnrollment(
  tx: SqlClient,
  enrollment: EnrollmentRow,
  lock = false,
) {
  await requireCourseAccess(
    tx,
    { userId: enrollment.user_id, role: "learner" },
    enrollment.course_id,
  );
  const release = (
    await tx.query<{ content: CurriculumRelease }>(
      `SELECT r.content FROM curriculum_releases r JOIN courses c ON c.id=r.course_id JOIN languages l ON l.code=c.language
     WHERE r.id=$1 AND r.course_id=$2 AND r.sealed AND c.published AND l.state='published'${lock ? " FOR SHARE OF c,l" : ""}`,
      [enrollment.release_id, enrollment.course_id],
    )
  ).rows[0]?.content;
  if (!release)
    throw new AppError(
      409,
      "CHECKPOINT_UNAVAILABLE",
      "Chưa thể mở bài kiểm tra của khóa học này.",
    );
  return { enrollment, release };
}
async function ownedContext(
  tx: SqlClient,
  principal: Principal,
  courseId: string,
  lock = false,
) {
  return contextForEnrollment(
    tx,
    await ownedEnrollment(tx, principal.userId, courseId, lock),
    lock,
  );
}
async function activeRow(
  tx: SqlClient,
  principal: Principal,
  courseId: string,
) {
  return (
    await tx.query<CheckpointRow>(
      "SELECT id,user_id,course_id,language,mode,content,expires_at,submitted_at,cancelled_at,payload_hash,saved_answers,answer_revision,answers_saved_at,streak_timezone,streak_timezone_revision FROM learning_attempts WHERE user_id=$1 AND course_id=$2 AND scope='course-checkpoint' AND submitted_at IS NULL AND cancelled_at IS NULL ORDER BY created_at DESC,id DESC LIMIT 1",
      [principal.userId, courseId],
    )
  ).rows[0];
}
async function previousRow(
  tx: SqlClient,
  principal: Principal,
  courseId: string,
) {
  return (
    await tx.query<CheckpointRow>(
      "SELECT id,user_id,course_id,language,mode,content,expires_at,submitted_at,cancelled_at,payload_hash,saved_answers,answer_revision,answers_saved_at,streak_timezone,streak_timezone_revision FROM learning_attempts WHERE user_id=$1 AND course_id=$2 AND scope='course-checkpoint' ORDER BY created_at DESC,id DESC LIMIT 1",
      [principal.userId, courseId],
    )
  ).rows[0];
}
async function ownedAttempt(
  tx: SqlClient,
  principal: Principal,
  id: string,
  lock = true,
) {
  const row = (
    await tx.query<CheckpointRow>(
      `SELECT id,user_id,course_id,language,mode,content,expires_at,submitted_at,cancelled_at,payload_hash,saved_answers,answer_revision,answers_saved_at,streak_timezone,streak_timezone_revision FROM learning_attempts WHERE id=$1 AND user_id=$2 AND scope='course-checkpoint'${lock ? " FOR UPDATE" : ""}`,
      [id, principal.userId],
    )
  ).rows[0];
  if (!row)
    throw new AppError(404, "ATTEMPT_NOT_FOUND", "Không tìm thấy lượt bài.");
  return row;
}
async function view(
  tx: SqlClient,
  row: CheckpointRow,
): Promise<CheckpointAttempt> {
  const result = row.submitted_at
    ? (
        await tx.query<{ result: Grade }>(
          "SELECT result FROM learning_results WHERE attempt_id=$1",
          [row.id],
        )
      ).rows[0]?.result
    : undefined;
  if (row.submitted_at && !result)
    throw new AppError(
      500,
      "CHECKPOINT_RESULT_MISSING",
      "Chưa thể tải kết quả bài kiểm tra.",
    );
  return {
    ...checkpointAttemptView(
      {
        id: row.id,
        courseId: row.course_id,
        language: row.language,
        mode: row.mode,
        state: row.cancelled_at
          ? "cancelled"
          : row.submitted_at
            ? "submitted"
            : "open",
        expiresAt: new Date(row.expires_at).toISOString(),
        savedAnswers: row.saved_answers,
        answerRevision: row.answer_revision,
      },
      row.content,
    ),
    ...(result ? { result } : {}),
  };
}
function checkedScore(row: CheckpointRow, answers: Record<string, string>) {
  try {
    scoreCheckpoint(row.content.form, {}, row.mode === "practice");
  } catch (cause) {
    throw Object.assign(
      new AppError(
        500,
        "CHECKPOINT_SNAPSHOT_INVALID",
        "Chưa thể chấm bài kiểm tra này.",
      ),
      { cause },
    );
  }
  try {
    return scoreCheckpoint(row.content.form, answers, row.mode === "practice");
  } catch {
    throw new AppError(
      400,
      "INVALID_CHECKPOINT_ANSWER",
      "Hãy chọn một đáp án thuộc bài kiểm tra này.",
    );
  }
}

export async function createCourseCheckpointRepository(
  db: Database,
  options: { publicRoot?: string; issuanceEnabled?: boolean } = {},
) {
  await migrateCourseCheckpoints(db);
  async function prepare(
    tx: SqlClient,
    principal: Principal,
    context: Awaited<ReturnType<typeof ownedContext>>,
    mode: "exam" | "practice",
  ) {
    const { release } = context;
    const required = new Set(release.requiredLessonIds);
    const pinned = (await releaseLessons(tx, release.id)).filter((lesson) =>
      required.has(lesson.id),
    );
    const last = await previousRow(tx, principal, release.courseId);
    let form;
    try {
      const bank = await loadCheckpointBank(release.courseId, pinned);
      const formIndex =
        last?.content.form.releaseId === release.id &&
        last.content.form.bankContentSha256 === hashJson(bank)
          ? 1 - last.content.form.formIndex
          : 0;
      form = buildCheckpointForm(
        bank,
        release,
        pinned,
        formIndex,
        hashJson([principal.userId, release.id, bank.revision]),
      );
    } catch (cause) {
      throw Object.assign(
        new AppError(
          409,
          "CHECKPOINT_BANK_UNAVAILABLE",
          "Chưa có đề kiểm tra phù hợp với giáo trình đã đăng ký.",
        ),
        { cause },
      );
    }
    let media;
    try {
      media = await prepareCheckpointMedia(form, options.publicRoot);
    } catch (cause) {
      throw Object.assign(
        new AppError(
          503,
          "CHECKPOINT_MEDIA_UNAVAILABLE",
          "Chưa thể tải âm thanh của bài kiểm tra. Hãy thử lại sau.",
        ),
        { cause },
      );
    }
    const retakeOf = last?.id ?? null;
    const id = hashJson([
      principal.userId,
      release.id,
      form.formKey,
      mode,
      retakeOf,
      media.snapshot.audio,
      media.snapshot.timing,
      form.passPolicy,
      media.snapshot.progression,
    ]);
    const preview: CheckpointPreview = {
      id,
      retakeOf,
      durationSeconds: media.snapshot.timing.durationSeconds,
      timingPolicyRevision: media.snapshot.timing.version,
      passPolicy: { ...form.passPolicy },
      targetCourseId: media.snapshot.progression.targetCourseId,
      formIndex: form.formIndex,
      assisted: mode === "practice",
    };
    return {
      snapshot: {
        ...media.snapshot,
        previewId: id,
        retakeOf,
      } satisfies StoredSnapshot,
      preview,
    };
  }
  async function replayReceipt(
    tx: SqlClient,
    principal: Principal,
    requestId: string,
    payloadHash: string,
  ) {
    const receipt = (
      await tx.query<{ payload_hash: string; attempt_id: string }>(
        "SELECT payload_hash,attempt_id FROM checkpoint_issue_receipts WHERE user_id=$1 AND request_id=$2",
        [principal.userId, requestId],
      )
    ).rows[0];
    if (!receipt) return null;
    if (receipt.payload_hash !== payloadHash)
      throw new AppError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "Yêu cầu này đã được dùng cho một thao tác khác.",
      );
    return view(
      tx,
      await ownedAttempt(tx, principal, receipt.attempt_id, false),
    );
  }
  async function recordReceipt(
    tx: SqlClient,
    principal: Principal,
    input: IssueCheckpoint,
    payloadHash: string,
    attemptId: string,
  ) {
    await tx.query(
      "INSERT INTO checkpoint_issue_receipts(user_id,request_id,payload_hash,attempt_id) VALUES($1,$2,$3,$4)",
      [principal.userId, input.requestId, payloadHash, attemptId],
    );
  }
  async function savedView(tx: SqlClient, row: CheckpointRow) {
    const now = (
      await tx.query<{ server_time: Date }>(
        "SELECT clock_timestamp() AS server_time",
      )
    ).rows[0]!.server_time;
    return {
      answers: { ...row.saved_answers },
      revision: row.answer_revision,
      serverTime: new Date(now).toISOString(),
    };
  }
  return {
    async issueReceipt(
      principal: Principal,
      courseId: string,
      requestId: string,
    ) {
      return db.transaction(async (tx) => {
        const receipt = (
          await tx.query<{ attempt_id: string }>(
            `SELECT r.attempt_id FROM checkpoint_issue_receipts r
           JOIN learning_attempts a ON a.id=r.attempt_id AND a.user_id=r.user_id
           WHERE r.user_id=$1 AND r.request_id=$2 AND a.course_id=$3`,
            [principal.userId, requestId, courseId],
          )
        ).rows[0];
        return receipt
          ? view(
              tx,
              await ownedAttempt(tx, principal, receipt.attempt_id, false),
            )
          : null;
      });
    },
    async eligibility(
      principal: Principal,
      courseId: string,
      mode: "exam" | "practice" = "exam",
    ): Promise<CheckpointReadiness> {
      const reader = readClientOf(db);
      const context = await ownedContext(reader, principal, courseId);
      const eligibility = checkpointEligibility(
        context.release,
        context.enrollment.completed_lessons,
      );
      const active = await activeRow(reader, principal, courseId);
      const blockers: CheckpointReadiness["blockers"] = [];
      if (!eligibility.eligible) blockers.push("insufficient-completions");
      if (await entryAssessmentRequired(
        reader, principal.userId, courseId, context.enrollment.placement_level,
      ))
        blockers.push("placement-required");
      if (active) blockers.push("active-attempt");
      if (options.issuanceEnabled === false) blockers.push("assessment-paused");
      const prepared = !blockers.length
        ? await prepare(reader, principal, context, mode)
        : null;
      return {
        ...eligibility,
        blockers,
        activeAttemptId: active?.id ?? null,
        preview: prepared?.preview ?? null,
      };
    },
    async issue(
      principal: Principal,
      courseId: string,
      input: IssueCheckpoint,
    ): Promise<CheckpointAttempt> {
      const mode = input.mode ?? "exam";
      if (mode !== "exam" && mode !== "practice")
        throw new AppError(
          400,
          "CHECKPOINT_MODE_INVALID",
          "Hãy chọn hình thức làm bài hợp lệ.",
        );
      const payloadHash = hashJson([
        courseId,
        input.releaseId,
        input.previewId,
        input.retakeOf ?? null,
        mode,
      ]);
      return db.transaction(async (tx) => {
        await lockCourseLifecycle(tx, db.mode, principal.userId, courseId);
        const replay = await replayReceipt(
          tx,
          principal,
          input.requestId,
          payloadHash,
        );
        if (replay) return replay;
        const enrollment = await ownedEnrollment(
          tx,
          principal.userId,
          courseId,
          true,
        );
        const afterWait = await replayReceipt(
          tx,
          principal,
          input.requestId,
          payloadHash,
        );
        if (afterWait) return afterWait;
        const context = await contextForEnrollment(tx, enrollment, true);
        if (context.release.id !== input.releaseId)
          throw new AppError(
            409,
            "CURRICULUM_CHANGED",
            "Giáo trình đã thay đổi. Hãy tải lại thông tin bài kiểm tra.",
          );
        const recent = (
          await tx.query<{ count: number }>(
            "SELECT count(*)::integer AS count FROM checkpoint_issue_receipts WHERE user_id=$1 AND created_at>clock_timestamp()-interval '1 minute'",
            [principal.userId],
          )
        ).rows[0]!.count;
        if (recent >= 10)
          throw new AppError(
            429,
            "CHECKPOINT_TOO_MANY_REQUESTS",
            "Bạn đã mở nhiều yêu cầu. Hãy chờ một chút rồi thử lại.",
          );
        const active = await activeRow(tx, principal, courseId);
        if (active) {
          if (
            active.mode !== mode ||
            active.content.previewId !== input.previewId ||
            active.content.retakeOf !== (input.retakeOf ?? null)
          )
            throw new AppError(
              409,
              "CHECKPOINT_ACTIVE",
              "Hãy tiếp tục hoặc kết thúc lượt kiểm tra đang có.",
            );
          await recordReceipt(tx, principal, input, payloadHash, active.id);
          return view(tx, active);
        }
        if (options.issuanceEnabled === false)
          throw new AppError(
            503,
            "CHECKPOINTS_UNAVAILABLE",
            "Chưa thể mở lượt kiểm tra mới. Lượt đang làm và kết quả của bạn vẫn được lưu.",
          );
        if (
          !checkpointEligibility(context.release, enrollment.completed_lessons)
            .eligible
        )
          throw new AppError(
            409,
            "CHECKPOINT_INELIGIBLE",
            "Hãy hoàn thành đủ bài học bắt buộc trước khi kiểm tra.",
          );
        if (await entryAssessmentRequired(
          tx, principal.userId, courseId, enrollment.placement_level,
        ))
          throw new AppError(
            409,
            "PLACEMENT_REQUIRED",
            "Hãy hoàn thành kiểm tra đầu vào trước.",
          );
        const prepared = await prepare(tx, principal, context, mode);
        if ((input.retakeOf ?? null) !== prepared.snapshot.retakeOf)
          throw new AppError(
            409,
            "CHECKPOINT_RETAKE_REQUIRED",
            "Hãy tải lại kết quả gần nhất trước khi làm lại.",
          );
        if (input.previewId !== prepared.preview.id)
          throw new AppError(
            409,
            "CHECKPOINT_PREVIEW_CHANGED",
            "Thông tin đề hoặc thời lượng đã thay đổi. Hãy xem lại trước khi bắt đầu.",
          );
        const row = (
          await tx.query<CheckpointRow>(
            `INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at,scope,checkpoint_release_id)
           VALUES($1,$2,$3,NULL,$4,$5,$6,clock_timestamp()+$7*interval '1 second','course-checkpoint',$8) RETURNING *`,
            [
              randomUUID(),
              principal.userId,
              courseId,
              enrollment.language,
              mode,
              JSON.stringify(prepared.snapshot),
              prepared.snapshot.timing.durationSeconds,
              context.release.id,
            ],
          )
        ).rows[0]!;
        await recordReceipt(tx, principal, input, payloadHash, row.id);
        return view(tx, row);
      });
    },
    async active(principal: Principal, courseId: string) {
      const reader = readClientOf(db);
      const row = await activeRow(reader, principal, courseId);
      return row ? view(reader, row) : null;
    },
    async get(principal: Principal, id: string) {
      const reader = readClientOf(db);
      return view(reader, await ownedAttempt(reader, principal, id, false));
    },
    async practiceContext(
      principal: Principal,
      id: string,
      questionId: string,
    ): Promise<CheckpointPracticeContext> {
      const reader = readClientOf(db);
      const row = await ownedAttempt(reader, principal, id, false);
      if (
        row.mode !== "practice" ||
        (
          await runRead(
            db,
            "SELECT 1 FROM learning_attempts WHERE user_id=$1 AND mode IN ('exam','placement') AND submitted_at IS NULL AND cancelled_at IS NULL AND expires_at>clock_timestamp() LIMIT 1",
            [principal.userId],
          )
        ).rows.length
      )
        throw new AppError(
          403,
          "EXAM_NO_HINTS",
          "Không có trợ giúp trong lượt thi.",
        );
      await requireCourseAccess(reader, principal, row.course_id);
      const source = row.content.form.sources.find(
        (s) => s.questionId === questionId,
      );
      const question = row.content.form.questions.find(
        (q) => q.id === questionId,
      );
      if (!source || !question)
        throw new AppError(
          404,
          "QUESTION_NOT_FOUND",
          "Không tìm thấy câu hỏi.",
        );
      const lesson = (
        await runRead<{ content: ContentLesson }>(
          db,
          `SELECT v.content FROM curriculum_release_lessons p
        JOIN curriculum_releases r ON r.id=p.release_id AND r.sealed
        JOIN lesson_revisions v ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
        JOIN courses c ON c.id=r.course_id AND c.published JOIN languages l ON l.code=c.language AND l.state='published'
        WHERE p.release_id=$1 AND p.required AND r.course_id=$2 AND p.lesson_id=$3 AND p.lesson_version=$4`,
          [
            row.content.form.releaseId,
            row.course_id,
            source.lessonId,
            source.lessonVersion,
          ],
        )
      ).rows[0]?.content;
      if (
        !lesson ||
        lesson.courseId !== row.course_id ||
        lesson.id !== source.lessonId ||
        lesson.version !== source.lessonVersion
      )
        throw new AppError(
          409,
          "HELP_SCOPE_CHANGED",
          "Hãy mở lại nội dung trợ giúp.",
        );
      return {
        attemptId: id,
        question: structuredClone(publicQuestion(question)),
        lesson: publicLesson(lesson),
        contentSha256: hashJson([
          id,
          row.content.form.releaseId,
          row.content.form.bankContentSha256,
          source,
          publicQuestion(question),
        ]),
      };
    },
    async hasAttempt(principal: Principal, id: string) {
      return (
        (
          await runRead(
            db,
            "SELECT 1 FROM learning_attempts WHERE id=$1 AND user_id=$2 AND scope='course-checkpoint'",
            [id, principal.userId],
          )
        ).rows.length > 0
      );
    },
    async saveAnswers(
      principal: Principal,
      id: string,
      answers: Record<string, string>,
      expectedRevision: number,
    ) {
      if (
        !Number.isInteger(expectedRevision) ||
        expectedRevision < 0 ||
        expectedRevision > 1000000
      )
        throw new AppError(
          400,
          "INVALID_ANSWER_REVISION",
          "Phiên bản đáp án không hợp lệ.",
        );
      return db.transaction(async (tx) => {
        const row = await ownedAttempt(tx, principal, id);
        if (row.cancelled_at || row.submitted_at)
          throw new AppError(
            409,
            "ATTEMPT_CLOSED",
            "Lượt kiểm tra đã kết thúc.",
          );
        checkedScore(row, answers);
        if (
          row.answer_revision === expectedRevision + 1 &&
          answerHash(row.saved_answers) === answerHash(answers)
        )
          return savedView(tx, row);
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
            "Đáp án đã thay đổi trên thiết bị khác. Hãy so sánh trước khi tiếp tục.",
          );
        const streakContext = await streakClock(tx, principal);
        const updated = (
          await tx.query<CheckpointRow>(
            `WITH stamp AS MATERIALIZED (SELECT clock_timestamp() AS accepted_at)
           UPDATE learning_attempts a SET saved_answers=$2,answer_revision=answer_revision+1,answers_saved_at=stamp.accepted_at,streak_timezone=$3,streak_timezone_revision=$4
           FROM stamp WHERE a.id=$1 AND a.expires_at>stamp.accepted_at RETURNING a.*`,
            [id, JSON.stringify(answers), streakContext.timezone, streakContext.revision],
          )
        ).rows[0];
        if (!updated)
          throw new AppError(409, "ATTEMPT_EXPIRED", "Lượt bài đã hết hạn.");
        return savedView(tx, updated);
      });
    },
    async cancel(principal: Principal, id: string) {
      const row = (
        await db.query(
          "UPDATE learning_attempts SET cancelled_at=COALESCE(cancelled_at,clock_timestamp()) WHERE id=$1 AND user_id=$2 AND scope='course-checkpoint' AND submitted_at IS NULL RETURNING id",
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
    async submit(
      principal: Principal,
      id: string,
      answers: Record<string, string>,
      deadlineOnly = false,
    ): Promise<Grade> {
      return db.transaction(async (tx) => {
        const identity = await ownedAttempt(tx, principal, id, false);
        await lockCourseLifecycle(
          tx,
          db.mode,
          principal.userId,
          identity.course_id,
        );
        await ownedEnrollment(tx, principal.userId, identity.course_id, true);
        const row = await ownedAttempt(tx, principal, id);
        if (row.cancelled_at)
          throw new AppError(
            409,
            "ATTEMPT_CANCELLED",
            "Lượt bài đã được dừng.",
          );
        const acceptedAnswers = deadlineOnly ? row.saved_answers : answers;
        const payloadHash = answerHash(acceptedAnswers);
        if (row.submitted_at) {
          if (!deadlineOnly && row.payload_hash !== payloadHash)
            throw new AppError(
              409,
              "ALREADY_SUBMITTED",
              "Lượt bài đã được nộp với đáp án khác.",
            );
          return (await view(tx, row)).result!;
        }
        const clock = (
          await tx.query<{ valid: boolean; server_time: Date }>(
            `WITH stamp AS MATERIALIZED (SELECT clock_timestamp() AS server_time)
           SELECT a.expires_at>stamp.server_time AS valid,stamp.server_time FROM learning_attempts a CROSS JOIN stamp WHERE a.id=$1`,
            [id],
          )
        ).rows[0]!;
        if (deadlineOnly && clock.valid)
          throw new AppError(
            409,
            "ATTEMPT_NOT_EXPIRED",
            "Lượt kiểm tra vẫn còn thời gian.",
          );
        if (!deadlineOnly && !clock.valid)
          throw new AppError(409, "ATTEMPT_EXPIRED", "Lượt bài đã hết hạn.");
        const score = checkedScore(row, acceptedAnswers);
        const metadata = (await view(tx, row)).checkpoint;
        const assessedAt = new Date(clock.server_time).toISOString();
        const feedback = row.content.form.questions.map((question) => ({
          questionId: question.id,
          correct: acceptedAnswers[question.id] === question.answer,
          ...(row.mode === "practice"
            ? { explanation: question.feedback }
            : {}),
        }));
        await tx.query(
          "UPDATE learning_attempts SET submitted_at=$2,payload_hash=$3,submitted_answers=$4 WHERE id=$1",
          [id, clock.server_time, payloadHash, JSON.stringify(acceptedAnswers)],
        );
        let grant: CourseAccessGrant | null = null;
        const target = row.content.progression.targetCourseId;
        if (score.grantEligible && target) {
          if (
            !(
              await tx.query(
                "SELECT 1 FROM courses WHERE id=$1 AND language=$2",
                [target, row.language],
              )
            ).rows.length
          )
            throw new AppError(
              409,
              "CHECKPOINT_TARGET_UNAVAILABLE",
              "Chưa thể cấp quyền vào khóa học tiếp theo. Hãy thử lại sau.",
            );
          await tx.query(
            `INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision,created_at)
             VALUES($1,$2,$3,$4,'checkpoint',$5,$6) ON CONFLICT(user_id,target_course_id) DO NOTHING`,
            [
              principal.userId,
              target,
              row.course_id,
              id,
              row.content.progression.revision,
              clock.server_time,
            ],
          );
          const awarded = (
            await tx.query<{
              target_course_id: string;
              source_course_id: string;
              source_attempt_id: string | null;
              source_kind: CourseAccessGrant["sourceKind"];
              policy_revision: string;
              created_at: Date;
            }>(
              "SELECT target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision,created_at FROM course_access_grants WHERE user_id=$1 AND target_course_id=$2",
              [principal.userId, target],
            )
          ).rows[0]!;
          grant = {
            targetCourseId: awarded.target_course_id,
            sourceCourseId: awarded.source_course_id,
            sourceAttemptId: awarded.source_attempt_id,
            sourceKind: awarded.source_kind,
            policyRevision: awarded.policy_revision,
            createdAt: new Date(awarded.created_at).toISOString(),
          };
        }
        await tx.query(
          `INSERT INTO checkpoint_skill_evidence(attempt_id,user_id,course_id,release_id,bank_revision,blueprint_revision,policy_revision,assisted,skills,assessed_at)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            id,
            principal.userId,
            row.course_id,
            row.content.form.releaseId,
            row.content.form.bankRevision,
            row.content.form.blueprintRevision,
            score.policyVersion,
            score.assisted,
            JSON.stringify(score.skills),
            clock.server_time,
          ],
        );
        const wrong = new Set(
          feedback
            .filter((item) => !item.correct)
            .map((item) => item.questionId),
        );
        const result: Grade = {
          attemptId: id,
          score: score.score,
          correct: score.correct,
          total: score.total,
          feedback,
          assisted: score.assisted,
          ...(deadlineOnly ? { outcome: "deadline" as const } : {}),
          checkpoint: {
            ...metadata,
            meetsThreshold: score.meetsThreshold,
            assessedAt,
            skills: score.skills,
            grant,
            remediation: row.content.form.sources
              .filter((s) => wrong.has(s.questionId))
              .map((s) => ({
                lessonId: s.lessonId,
                lessonVersion: s.lessonVersion,
                skill: s.kind,
                objectiveIndex: s.objectiveIndex,
              })),
          },
        };
        await tx.query(
          "INSERT INTO learning_results(attempt_id,user_id,result,created_at) VALUES($1,$2,$3,$4)",
          [id, principal.userId, JSON.stringify(result), clock.server_time],
        );
        const activityId = randomUUID();
        const activityTime = deadlineOnly
          ? (row.answers_saved_at ?? row.expires_at)
          : clock.server_time;
        await tx.query(
          "INSERT INTO activity_events(id,user_id,course_id,language,attempt_id,kind,server_time) VALUES($1,$2,$3,$4,$5,$6,$7)",
          [
            activityId,
            principal.userId,
            row.course_id,
            row.language,
            id,
            score.assisted ? "checkpoint-practice" : "course-checkpoint",
            activityTime,
          ],
        );
        if (score.correct > 0) {
          await recordStreakActivity(tx, principal, "checkpoint", id, { legacyActivityId: activityId,
            acceptedAt: activityTime, ...(deadlineOnly && row.streak_timezone ? { acceptedTimezone: row.streak_timezone } : {}) });
        }
        return result;
      });
    },
    async skillProfile(principal: Principal, courseId: string) {
      const reader = readClientOf(db);
      await ownedEnrollment(reader, principal.userId, courseId);
      type EvidenceRow = {
        attempt_id: string;
        release_id: string;
        bank_revision: string;
        blueprint_revision: string;
        policy_revision: string;
        assessed_at: Date;
        assisted: boolean;
        skills: CheckpointEvidence["skills"];
      };
      const asEvidence = (row: EvidenceRow): CheckpointEvidence => ({
        attemptId: row.attempt_id,
        releaseId: row.release_id,
        bankRevision: row.bank_revision,
        blueprintRevision: row.blueprint_revision,
        policyRevision: row.policy_revision,
        assessedAt: new Date(row.assessed_at).toISOString(),
        assisted: row.assisted,
        skills: row.skills,
      });
      const latest = (
        await runRead<EvidenceRow>(
          db,
          "SELECT DISTINCT ON(assisted) attempt_id,release_id,bank_revision,blueprint_revision,policy_revision,assessed_at,assisted,skills FROM checkpoint_skill_evidence WHERE user_id=$1 AND course_id=$2 ORDER BY assisted,assessed_at DESC,attempt_id DESC",
          [principal.userId, courseId],
        )
      ).rows.map(asEvidence);
      const history = (
        await runRead<EvidenceRow>(
          db,
          "SELECT attempt_id,release_id,bank_revision,blueprint_revision,policy_revision,assessed_at,assisted,skills FROM checkpoint_skill_evidence WHERE user_id=$1 AND course_id=$2 ORDER BY assessed_at DESC,attempt_id DESC LIMIT 20",
          [principal.userId, courseId],
        )
      ).rows.map(asEvidence);
      return {
        courseId,
        formal: latest.find((e) => !e.assisted) ?? null,
        assisted: latest.find((e) => e.assisted) ?? null,
        history,
      };
    },
  };
}
