import { readFile } from "node:fs/promises";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import type { ContentLesson } from "./content.js";
import type { SupplementalLessonPage } from "../../packages/contracts/vault.js";

export interface VaultLesson extends ContentLesson {
  vaultSource: {
    sourcePath: string;
    sourceHash: string;
    resourceId: string;
    originalUnit: string;
  };
}
function foundationCopy(lesson: VaultLesson, courseId: string): VaultLesson {
  const id = lesson.id.replace(
    `vault-${lesson.courseId}-`,
    `vault-${courseId}-`,
  );
  return {
    ...lesson,
    id,
    courseId,
    questions: lesson.questions.map((question, i) => ({
      ...question,
      id: `${id}-q${i + 1}`,
    })),
    ...(lesson.unit
      ? {
          unit: {
            ...lesson.unit,
            tasks: lesson.unit.tasks.map((task, i) => ({
              ...task,
              id: `${id}-${task.kind}-${i}`,
            })),
          },
        }
      : {}),
  };
}
export async function installVaultLessons(db: Database, input?: VaultLesson[]) {
  await db.migrate(
    "learning-vault-001",
    `
    CREATE TABLE vault_course_lessons(
      course_id TEXT NOT NULL REFERENCES courses(id),source_path TEXT NOT NULL,unit_key TEXT NOT NULL,
      lesson_id TEXT NOT NULL REFERENCES lessons(id),lesson_version INTEGER NOT NULL,
      resource_id TEXT NOT NULL,source_hash TEXT NOT NULL,
      PRIMARY KEY(course_id,source_path,unit_key),
      FOREIGN KEY(lesson_id,lesson_version) REFERENCES lesson_revisions(lesson_id,version));
    CREATE INDEX vault_course_lesson_id ON vault_course_lessons(lesson_id,lesson_version);
  `,
  );
  await db.migrate(
    "learning-vault-002",
    `CREATE TABLE vault_lesson_completions(
    user_id UUID NOT NULL,lesson_id TEXT NOT NULL,lesson_version INTEGER NOT NULL,
    attempt_id UUID NOT NULL UNIQUE REFERENCES learning_attempts(id),completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,lesson_id,lesson_version),
    FOREIGN KEY(lesson_id,lesson_version) REFERENCES lesson_revisions(lesson_id,version));`,
  );
  let lessons = input;
  if (!lessons) {
    try {
      const data = JSON.parse(
        await readFile(
          new URL("../../data/vault/lessons.json", import.meta.url),
          "utf8",
        ),
      ) as { schemaVersion: number; lessons: VaultLesson[] };
      if (data.schemaVersion !== 1 || !Array.isArray(data.lessons))
        throw Error("Invalid vault lesson manifest");
      lessons = data.lessons;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
      throw new AppError(
        503,
        "VAULT_UNAVAILABLE",
        "Không đọc được bài học mở rộng.",
      );
    }
    lessons = lessons.flatMap((lesson) => [
      lesson,
      ...(lesson.courseId === "en-a1"
        ? [foundationCopy(lesson, "en-everyday")]
        : lesson.courseId === "zh-1"
          ? [foundationCopy(lesson, "zh-foundations")]
          : []),
    ]);
  }
  let installed = 0;
  await db.transaction(async (tx) => {
    for (const lesson of lessons) {
      if (
        !/^vault-[a-z0-9-]{4,100}$/.test(lesson.id) ||
        !/^[a-f0-9]{64}$/.test(lesson.vaultSource?.sourceHash ?? "") ||
        !lesson.text?.trim() ||
        !lesson.vocabulary?.length ||
        !lesson.questions?.length ||
        lesson.questions.some(
          (question) =>
            !question.answer?.trim() ||
            (question.type === "choice" &&
              (!question.options?.includes(question.answer) ||
                question.options.length !== 4)),
        )
      ) {
        throw new AppError(
          503,
          "VAULT_UNAVAILABLE",
          "Bài học mở rộng không hợp lệ.",
        );
      }
      if (
        !(
          await tx.query(
            "SELECT 1 FROM courses c JOIN languages l ON l.code=c.language WHERE c.id=$1 AND c.published AND l.state='published'",
            [lesson.courseId],
          )
        ).rows.length
      )
        continue;
      await tx.query(
        "INSERT INTO lessons(id,course_id,version,content) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING",
        [lesson.id, lesson.courseId, lesson.version, JSON.stringify(lesson)],
      );
      await tx.query(
        "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,$2,$3) ON CONFLICT(lesson_id,version) DO NOTHING",
        [lesson.id, lesson.version, JSON.stringify(lesson)],
      );
      const pinned = (
        await tx.query(
          "SELECT 1 FROM lesson_revisions WHERE lesson_id=$1 AND version=$2 AND content=$3::jsonb",
          [lesson.id, lesson.version, JSON.stringify(lesson)],
        )
      ).rows.length;
      if (!pinned)
        throw new AppError(
          409,
          "VAULT_VERSION_CONFLICT",
          "Phiên bản bài học mở rộng đã tồn tại.",
        );
      await tx.query(
        `INSERT INTO vault_course_lessons(course_id,source_path,unit_key,lesson_id,lesson_version,resource_id,source_hash)
        VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(course_id,source_path,unit_key) DO UPDATE SET
        lesson_id=EXCLUDED.lesson_id,lesson_version=EXCLUDED.lesson_version,resource_id=EXCLUDED.resource_id,source_hash=EXCLUDED.source_hash`,
        [
          lesson.courseId,
          lesson.vaultSource.sourcePath,
          lesson.vaultSource.originalUnit,
          lesson.id,
          lesson.version,
          lesson.vaultSource.resourceId,
          lesson.vaultSource.sourceHash,
        ],
      );
      installed++;
    }
  });
  return installed;
}

export async function supplementalLessons(
  db: SqlClient,
  courseId: string,
  page = 1,
  pageSize = 8,
  userId?: string,
): Promise<SupplementalLessonPage> {
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 50
  )
    throw new AppError(400, "INVALID_INPUT", "Phân trang không hợp lệ.");
  const total = Number(
    (
      await db.query<{ total: string }>(
        "SELECT count(*) AS total FROM vault_course_lessons WHERE course_id=$1",
        [courseId],
      )
    ).rows[0]!.total,
  );
  const rows = (
    await db.query<{
      content: VaultLesson;
      resource_id: string;
      completed: boolean;
    }>(
      `SELECT r.content,v.resource_id,c.attempt_id IS NOT NULL AS completed FROM vault_course_lessons v
    JOIN lesson_revisions r ON r.lesson_id=v.lesson_id AND r.version=v.lesson_version
    LEFT JOIN vault_lesson_completions c ON c.user_id=$4 AND c.lesson_id=v.lesson_id AND c.lesson_version=v.lesson_version
    WHERE v.course_id=$1 ORDER BY (r.content->>'position')::int,v.lesson_id LIMIT $2 OFFSET $3`,
      [courseId, pageSize, (page - 1) * pageSize, userId ?? null],
    )
  ).rows;
  return {
    courseId,
    items: rows.map(({ content: lesson, resource_id, completed }) => ({
      id: lesson.id,
      courseId,
      title: lesson.title,
      skill: "reading",
      level: lesson.level,
      minutes: lesson.minutes,
      position: lesson.position,
      version: lesson.version,
      optional: true,
      completed,
      sourceResourceId: resource_id,
    })),
    total,
    page,
    pageSize,
    hasNextPage: page * pageSize < total,
  };
}
