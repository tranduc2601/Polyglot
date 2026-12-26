import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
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
const DEFAULT_VAULT_LESSONS_URL = new URL(
  "../../data/vault/lessons.json",
  import.meta.url,
);
const MAX_VAULT_LESSONS_CACHE_ENTRIES = 16;

interface VaultLessonsCacheEntry {
  mtimeMs: number;
  size: number;
  lessons: VaultLesson[];
}

const vaultLessonsFileCache = new Map<string, VaultLessonsCacheEntry>();
let vaultLessonsCacheHits = 0;
let vaultLessonsCacheMisses = 0;

export function getVaultLessonsCacheStats() {
  return {
    hits: vaultLessonsCacheHits,
    misses: vaultLessonsCacheMisses,
    entries: vaultLessonsFileCache.size,
  };
}

function expandVaultLessons(rawLessons: VaultLesson[]): VaultLesson[] {
  return rawLessons.flatMap((lesson) => [
    lesson,
    ...(lesson.courseId === "en-a1"
      ? [foundationCopy(lesson, "en-everyday")]
      : lesson.courseId === "zh-1"
        ? [foundationCopy(lesson, "zh-foundations")]
        : []),
  ]);
}

export async function loadVaultLessonsFile(
  fileLocation: URL | string = DEFAULT_VAULT_LESSONS_URL,
): Promise<VaultLesson[]> {
  const cacheKey =
    fileLocation instanceof URL ? fileLocation.href : resolve(fileLocation);
  let fileInfo: Awaited<ReturnType<typeof stat>>;
  try {
    fileInfo = await stat(fileLocation);
  } catch (error) {
    vaultLessonsFileCache.delete(cacheKey);
    throw error;
  }
  const cached = vaultLessonsFileCache.get(cacheKey);
  if (
    cached &&
    cached.mtimeMs === fileInfo.mtimeMs &&
    cached.size === fileInfo.size
  ) {
    vaultLessonsCacheHits += 1;
    return structuredClone(cached.lessons);
  }
  vaultLessonsCacheMisses += 1;
  try {
    const data = JSON.parse(await readFile(fileLocation, "utf8")) as {
      schemaVersion: number;
      lessons: VaultLesson[];
    };
    if (data.schemaVersion !== 1 || !Array.isArray(data.lessons)) {
      throw Error("Invalid vault lesson manifest");
    }
    const expanded = expandVaultLessons(data.lessons);
    if (
      !vaultLessonsFileCache.has(cacheKey) &&
      vaultLessonsFileCache.size >= MAX_VAULT_LESSONS_CACHE_ENTRIES
    ) {
      const oldestKey = vaultLessonsFileCache.keys().next().value;
      if (oldestKey !== undefined) vaultLessonsFileCache.delete(oldestKey);
    }
    vaultLessonsFileCache.set(cacheKey, {
      mtimeMs: fileInfo.mtimeMs,
      size: fileInfo.size,
      lessons: expanded,
    });
    return structuredClone(expanded);
  } catch (error) {
    vaultLessonsFileCache.delete(cacheKey);
    throw error;
  }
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
      lessons = await loadVaultLessonsFile();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
      throw new AppError(
        503,
        "VAULT_UNAVAILABLE",
        "Không đọc được bài học mở rộng.",
      );
    }
  }
  let installed = 0;
  await db.transaction(async (tx) => {
    const validLessons: VaultLesson[] = [];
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
      validLessons.push(lesson);
    }
    if (!validLessons.length) return;
    const courseIds = [...new Set(validLessons.map((l) => l.courseId))];
    const publishedCourses = new Set(
      (
        await tx.query<{ id: string }>(
          "SELECT c.id FROM courses c JOIN languages l ON l.code=c.language WHERE c.id=ANY($1::text[]) AND c.published AND l.state='published'",
          [courseIds],
        )
      ).rows.map((r) => r.id),
    );
    const eligible = validLessons.filter((l) => publishedCourses.has(l.courseId));
    if (!eligible.length) return;

    const lessonIds = eligible.map((l) => l.id);
    const lessonCourses = eligible.map((l) => l.courseId);
    const lessonVersions = eligible.map((l) => l.version);
    const lessonJsons = eligible.map((l) => JSON.stringify(l));

    await tx.query(
      `INSERT INTO lessons(id,course_id,version,content)
       SELECT t.id,t.cid,t.ver,t.content::jsonb
       FROM unnest($1::text[],$2::text[],$3::int[],$4::text[]) AS t(id,cid,ver,content)
       ON CONFLICT(id) DO NOTHING`,
      [lessonIds, lessonCourses, lessonVersions, lessonJsons],
    );
    await tx.query(
      `INSERT INTO lesson_revisions(lesson_id,version,content)
       SELECT t.id,t.ver,t.content::jsonb
       FROM unnest($1::text[],$2::int[],$3::text[]) AS t(id,ver,content)
       ON CONFLICT(lesson_id,version) DO NOTHING`,
      [lessonIds, lessonVersions, lessonJsons],
    );
    const pinnedCount = Number(
      (
        await tx.query<{ cnt: string }>(
          `SELECT count(*)::text AS cnt
           FROM unnest($1::text[],$2::int[],$3::text[]) AS t(id,ver,content)
           JOIN lesson_revisions r ON r.lesson_id=t.id AND r.version=t.ver AND r.content=t.content::jsonb`,
          [lessonIds, lessonVersions, lessonJsons],
        )
      ).rows[0]?.cnt ?? 0,
    );
    if (pinnedCount !== eligible.length) {
      throw new AppError(
        409,
        "VAULT_VERSION_CONFLICT",
        "Phiên bản bài học mở rộng đã tồn tại.",
      );
    }
    await tx.query(
      `INSERT INTO vault_course_lessons(course_id,source_path,unit_key,lesson_id,lesson_version,resource_id,source_hash)
       SELECT t.cid,t.spath,t.ukey,t.lid,t.lver,t.rid,t.shash
       FROM unnest($1::text[],$2::text[],$3::text[],$4::text[],$5::int[],$6::text[],$7::text[])
         AS t(cid,spath,ukey,lid,lver,rid,shash)
       ON CONFLICT(course_id,source_path,unit_key) DO UPDATE SET
         lesson_id=EXCLUDED.lesson_id,lesson_version=EXCLUDED.lesson_version,
         resource_id=EXCLUDED.resource_id,source_hash=EXCLUDED.source_hash`,
      [
        lessonCourses,
        eligible.map((l) => l.vaultSource.sourcePath),
        eligible.map((l) => l.vaultSource.originalUnit),
        lessonIds,
        lessonVersions,
        eligible.map((l) => l.vaultSource.resourceId),
        eligible.map((l) => l.vaultSource.sourceHash),
      ],
    );
    installed = eligible.length;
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
