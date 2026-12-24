import { createHash, randomUUID } from "node:crypto";
import { workFeedback } from "../../packages/runtime/work-feedback.js";
import type { WorkFeedback } from "../../packages/contracts/productive-work.js";
import { runRead, type Database } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  productiveLength,
  type ProductiveWork,
  type SaveProductiveWork,
} from "../../packages/contracts/productive-work.js";
import type { ContentLesson } from "./content.js";
import type { LearningUnit } from "../../packages/contracts/learning-unit.js";
import { validateWritingPractice } from "./writing-practice.js";
import {
  requireCourseAccess,
  entryAssessmentRequired,
} from "./course-access.js";

type Task = LearningUnit["tasks"][number];
interface WorkRow {
  practice: ProductiveWork["practice"];
  feedback: WorkFeedback | null;
  id: string;
  user_id: string;
  lesson_id: string;
  lesson_version: number;
  task_id: string;
  snapshot: { task: Task; title: Record<string, string>; language: string };
  text: string;
  checks: boolean[];
  status: ProductiveWork["status"];
  revision: number;
  updated_at: Date;
}
const view = (row: WorkRow): ProductiveWork => ({
  practice: row.practice ?? null,
  feedback: row.feedback ?? null,
  id: row.id,
  lessonId: row.lesson_id,
  lessonVersion: row.lesson_version,
  taskId: row.task_id,
  kind: row.snapshot.task.kind,
  language: row.snapshot.language,
  title: row.snapshot.title,
  text: row.text,
  checks: row.checks,
  status: row.status,
  revision: row.revision,
  updatedAt: new Date(row.updated_at).toISOString(),
});
const hashInput = (input: SaveProductiveWork) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        input.lessonId,
        input.lessonVersion,
        input.taskId,
        input.expectedRevision,
        input.text,
        input.checks,
        input.action,
        ...(input.practice !== undefined ? [["practice", input.practice]] : []),
      ]),
    )
    .digest("hex");

export async function createProductiveWorkRepository(db: Database) {
  await db.migrate(
    "learning-work-001",
    `
    CREATE TABLE learning_work_accounts(user_id UUID PRIMARY KEY);
    CREATE TABLE learning_work(
      id UUID PRIMARY KEY,user_id UUID NOT NULL,lesson_id TEXT NOT NULL,lesson_version INTEGER NOT NULL,task_id TEXT NOT NULL,
      snapshot JSONB NOT NULL,text TEXT NOT NULL,checks JSONB NOT NULL DEFAULT '[]',
      status TEXT NOT NULL CHECK(status IN('draft','submitted','self-reviewed')),revision INTEGER NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(user_id,lesson_id,lesson_version,task_id));
    CREATE INDEX learning_work_owner_idx ON learning_work(user_id,updated_at DESC);
    CREATE TABLE learning_work_commands(user_id UUID NOT NULL,request_id UUID NOT NULL,payload_hash TEXT NOT NULL,result JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(user_id,request_id));
    CREATE INDEX learning_work_commands_time_idx ON learning_work_commands(user_id,created_at);
  `,
  );
  await db.migrate(
    "learning-work-002",
    `ALTER TABLE learning_work ADD COLUMN feedback JSONB;
    CREATE TABLE learning_work_feedback(work_id UUID NOT NULL REFERENCES learning_work(id),user_id UUID NOT NULL,
      revision INTEGER NOT NULL,feedback JSONB NOT NULL,PRIMARY KEY(work_id,revision));
    CREATE INDEX learning_work_feedback_owner ON learning_work_feedback(user_id,work_id,revision DESC);`,
  );
  await db.migrate(
    "learning-work-003",
    "ALTER TABLE learning_work ADD COLUMN practice JSONB;",
  );
  return {
    async feedbackHistory(principal: Principal, workId: string) {
      return (
        await runRead<{ feedback: WorkFeedback }>(
          db,
          "SELECT feedback FROM learning_work_feedback WHERE user_id=$1 AND work_id=$2 ORDER BY revision DESC LIMIT 50",
          [principal.userId, workId],
        )
      ).rows.map((row) => row.feedback);
    },
    async list(principal: Principal, lessonId: string) {
      return (
        await runRead<WorkRow>(
          db,
          "SELECT id,user_id,lesson_id,lesson_version,task_id,snapshot,text,checks,status,revision,updated_at,feedback,practice FROM learning_work WHERE user_id=$1 AND lesson_id=$2 ORDER BY lesson_version DESC,task_id LIMIT 50",
          [principal.userId, lessonId],
        )
      ).rows.map(view);
    },
    async history(principal: Principal) {
      return (
        await runRead<WorkRow>(
          db,
          "SELECT id,user_id,lesson_id,lesson_version,task_id,snapshot,text,checks,status,revision,updated_at,feedback,practice FROM learning_work WHERE user_id=$1 ORDER BY updated_at DESC,id LIMIT 50",
          [principal.userId],
        )
      ).rows.map((row) => {
        const {
          text: _text,
          checks: _checks,
          practice: _practice,
          ...summary
        } = view(row);
        return summary;
      });
    },
    async save(principal: Principal, input: SaveProductiveWork) {
      const digest = hashInput(input);
      return db.transaction(async (tx) => {
        await tx.query(
          "INSERT INTO learning_work_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING",
          [principal.userId],
        );
        await tx.query(
          "SELECT user_id FROM learning_work_accounts WHERE user_id=$1 FOR UPDATE",
          [principal.userId],
        );
        const command = (
          await tx.query<{ payload_hash: string; result: ProductiveWork }>(
            "SELECT payload_hash,result FROM learning_work_commands WHERE user_id=$1 AND request_id=$2",
            [principal.userId, input.requestId],
          )
        ).rows[0];
        if (command) {
          if (command.payload_hash !== digest)
            throw new AppError(
              409,
              "WORK_REPLAY_MISMATCH",
              "Yêu cầu đã được lưu với nội dung khác.",
            );
          return command.result;
        }
        const current = (
          await tx.query<WorkRow>(
            "SELECT id,user_id,lesson_id,lesson_version,task_id,snapshot,text,checks,status,revision,updated_at,feedback,practice FROM learning_work WHERE user_id=$1 AND lesson_id=$2 AND lesson_version=$3 AND task_id=$4",
            [
              principal.userId,
              input.lessonId,
              input.lessonVersion,
              input.taskId,
            ],
          )
        ).rows[0];
        if ((current?.revision ?? 0) !== input.expectedRevision)
          throw new AppError(
            409,
            "WORK_CONFLICT",
            "Bài đã được lưu ở nơi khác. Giữ bản nháp này và tải bản trên server trước khi sửa tiếp.",
          );
        const lesson = (
          await tx.query<{ content: ContentLesson; language: string }>(
            `
          SELECT candidate.content,c.language FROM (
            SELECT content,course_id FROM lessons WHERE id=$1 AND version=$2
            UNION ALL SELECT content,content->>'courseId' AS course_id FROM lesson_revisions WHERE lesson_id=$1 AND version=$2
          ) candidate JOIN courses c ON c.id=candidate.course_id JOIN languages l ON l.code=c.language
          WHERE c.published=true AND l.state='published' LIMIT 1`,
            [input.lessonId, input.lessonVersion],
          )
        ).rows[0];
        if (!lesson)
          throw new AppError(
            404,
            "LESSON_NOT_FOUND",
            "Không tìm thấy phiên bản bài học.",
          );
        const enrollment = (
          await tx.query<{ placement_level: number | null }>(
            "SELECT placement_level FROM enrollments WHERE user_id=$1 AND course_id=$2 FOR UPDATE",
            [principal.userId, lesson.content.courseId],
          )
        ).rows[0];
        if (!enrollment)
          throw new AppError(
            409,
            "ENROLLMENT_REQUIRED",
            "Hãy chọn khóa học trước.",
          );
        await requireCourseAccess(tx, principal, lesson.content.courseId);
        if (
          await entryAssessmentRequired(
            tx,
            principal.userId,
            lesson.content.courseId,
            enrollment.placement_level,
          )
        )
          throw new AppError(
            409,
            "PLACEMENT_REQUIRED",
            "Hãy kiểm tra đầu vào trước khi bắt đầu bài học.",
          );
        if (
          !current &&
          !(
            await tx.query(
              `SELECT 1 FROM enrollments e JOIN curriculum_release_lessons p ON p.release_id=e.release_id
           WHERE e.user_id=$1 AND e.course_id=$2 AND p.lesson_id=$3 AND p.lesson_version=$4
           UNION ALL SELECT 1 FROM vault_course_lessons s JOIN enrollments e ON e.course_id=s.course_id
           WHERE e.user_id=$1 AND s.course_id=$2 AND s.lesson_id=$3 AND s.lesson_version=$4`,
              [
                principal.userId,
                lesson.content.courseId,
                input.lessonId,
                input.lessonVersion,
              ],
            )
          ).rows.length
        )
          throw new AppError(
            404,
            "LESSON_NOT_FOUND",
            "Không tìm thấy phiên bản bài học trong giáo trình đã đăng ký.",
          );
        const task =
          current?.snapshot.task ??
          lesson.content.unit?.tasks.find((item) => item.id === input.taskId);
        if (!task)
          throw new AppError(
            404,
            "WORK_TASK_NOT_FOUND",
            "Không tìm thấy nhiệm vụ luyện tập.",
          );
        if (
          task.practiceTier &&
          task.practiceTier !== "paragraph" &&
          input.text.length > 2048
        )
          throw new AppError(
            422,
            "WORK_LENGTH",
            "Bài luyện ngắn không được vượt quá 2048 ký tự.",
          );
        const practice =
          input.practice === undefined
            ? (current?.practice ?? null)
            : input.practice;
        if (input.practice !== undefined || practice)
          validateWritingPractice(
            task,
            lesson.language,
            practice,
            input.action !== "save",
          );
        const length = productiveLength(input.text, task.lengthUnit);
        if (
          input.action !== "save" &&
          practice?.mode !== "drawing" &&
          (length < task.minLength || length > task.maxLength)
        )
          throw new AppError(
            422,
            "WORK_LENGTH",
            "Bài luyện chưa đáp ứng độ dài yêu cầu.",
          );
        if (input.action === "self-review") {
          if (
            !current ||
            current.status === "draft" ||
            current.text !== input.text ||
            JSON.stringify(current.practice ?? null) !==
              JSON.stringify(practice)
          )
            throw new AppError(
              409,
              "WORK_SUBMIT_REQUIRED",
              "Hãy lưu bản nộp trước khi tự đánh giá.",
            );
          if (input.checks.length !== task.rubric.length)
            throw new AppError(
              400,
              "WORK_REVIEW_INVALID",
              "Hãy đánh giá đủ các tiêu chí của bài luyện.",
            );
        }
        const count = (
          await tx.query<{ count: string }>(
            "SELECT count(*)::text FROM learning_work_commands WHERE user_id=$1 AND created_at >= (date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')",
            [principal.userId],
          )
        ).rows[0]!.count;
        if (Number(count) >= 500)
          throw new AppError(
            429,
            "WORK_SAVE_LIMIT",
            "Đã đạt giới hạn lưu trong ngày. Hãy thử lại ngày mai.",
          );
        const status =
          input.action === "self-review"
            ? "self-reviewed"
            : input.action === "submit"
              ? "submitted"
              : "draft";
        const checks = input.action === "self-review" ? input.checks : [];
        const snapshot = current?.snapshot ?? {
          task,
          title: lesson.content.title,
          language: lesson.language,
        };
        const feedback =
          input.action === "submit" && practice?.mode !== "drawing"
            ? workFeedback({
                text: input.text,
                language: snapshot.language,
                revision: input.expectedRevision + 1,
                task: snapshot.task,
                pronunciation: lesson.content.unit?.pronunciation ?? [],
                createdAt: new Date(
                  (await tx.query<{ clock: Date }>("SELECT now() AS clock"))
                    .rows[0]!.clock,
                ).toISOString(),
              })
            : input.action === "self-review"
              ? (current?.feedback ?? null)
              : null;
        const saved = (
          await tx.query<WorkRow>(
            `
          INSERT INTO learning_work(id,user_id,lesson_id,lesson_version,task_id,snapshot,text,checks,status,revision,feedback,practice)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
          ON CONFLICT(user_id,lesson_id,lesson_version,task_id) DO UPDATE SET text=EXCLUDED.text,checks=EXCLUDED.checks,status=EXCLUDED.status,revision=EXCLUDED.revision,feedback=EXCLUDED.feedback,practice=EXCLUDED.practice,updated_at=now()
          RETURNING *`,
            [
              current?.id ?? randomUUID(),
              principal.userId,
              input.lessonId,
              input.lessonVersion,
              input.taskId,
              JSON.stringify(snapshot),
              input.text,
              JSON.stringify(checks),
              status,
              input.expectedRevision + 1,
              feedback ? JSON.stringify(feedback) : null,
              practice ? JSON.stringify(practice) : null,
            ],
          )
        ).rows[0]!;
        const result = view(saved);
        if (feedback && input.action === "submit")
          await tx.query(
            "INSERT INTO learning_work_feedback(work_id,user_id,revision,feedback) VALUES($1,$2,$3,$4)",
            [
              saved.id,
              principal.userId,
              saved.revision,
              JSON.stringify(feedback),
            ],
          );
        await tx.query(
          "INSERT INTO learning_work_commands(user_id,request_id,payload_hash,result) VALUES($1,$2,$3,$4)",
          [principal.userId, input.requestId, digest, JSON.stringify(result)],
        );
        await tx.query(
          "DELETE FROM learning_work_commands WHERE user_id=$1 AND created_at<now()-interval '30 days'",
          [principal.userId],
        );
        return result;
      });
    },
  };
}
