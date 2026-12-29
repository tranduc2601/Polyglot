import { runRead, type Database, type SqlClient } from "../../../packages/runtime/database.js";
import { AppError, type Principal } from "../../../packages/runtime/security.js";
import type { BoundedLruCache } from "../../../packages/runtime/runtime-safety.js";
import type { Course } from "../../../packages/contracts/index.js";
import {
  expandMultilingualQuery,
  normalizeSearchText,
  scoreMultilingualMatch,
  type LessonSearchHit,
  type LessonSearchResponse,
} from "../../../packages/contracts/multilingual-search.js";
import { courses, publicLesson, vietnameseLessons, zeroStartLessons, type ContentLesson } from "../content.js";
import { courseDescription } from "../course-description.js";
import { effectiveRelease, releaseLessons } from "../curriculum-releases.js";
import { courseAccessState, isZeroStartCourse, requireCourseAccess } from "../course-access.js";
import { supplementalLessons } from "../vault-lessons.js";
import type { createCourseCheckpointRepository } from "../checkpoint-repository.js";

export const MAX_LESSON_SEARCH_CACHE = 256;
export const LESSON_SEARCH_CACHE_TTL_MS = 60_000;

export type LessonSearchCacheEntry = {
  primary: string;
  secondary: string;
  tags: string[];
  hitMeta: Omit<LessonSearchHit, "score" | "strictMatch">;
};

export function createCatalogReadHandlers(deps: {
  db: Database;
  readClient: SqlClient;
  lessonSearchCache: BoundedLruCache<string, LessonSearchCacheEntry>;
  ensureVaultLessons: () => Promise<void>;
  checkpointRepository: () => Promise<Awaited<ReturnType<typeof createCourseCheckpointRepository>> | null>;
}) {
  const { db, readClient, lessonSearchCache, ensureVaultLessons, checkpointRepository } = deps;

  async function getCourse(id: string) {
    await ensureVaultLessons();
    const row = (
      await db.query<{ content: Course }>(
        "SELECT c.content FROM courses c JOIN languages l ON l.code=c.language WHERE c.id=$1 AND c.published=true AND l.state='published'",
        [id],
      )
    ).rows[0];
    if (!row)
      throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
    return row.content;
  }

  async function getLesson(
    id: string,
    principal?: Principal,
    client: SqlClient = db,
  ) {
    if (client === db) await ensureVaultLessons();
    const lookup = (
      await client.query<{ course_id: string }>(
        "SELECT course_id FROM lessons WHERE id=$1",
        [id],
      )
    ).rows[0];
    if (lookup) {
      await requireCourseAccess(client, principal, lookup.course_id);
      const release = await effectiveRelease(
        client,
        lookup.course_id,
        principal?.userId,
      );
      if (release) {
        const lesson = (
          await client.query<{ content: ContentLesson }>(
            `SELECT v.content FROM curriculum_release_lessons p JOIN lesson_revisions v
           ON v.lesson_id=p.lesson_id AND v.version=p.lesson_version
           WHERE p.release_id=$1 AND p.lesson_id=$2`,
            [release.id, id],
          )
        ).rows[0]?.content;
        if (lesson) return lesson;
      }
      const supplemental = (
        await client.query<{ content: ContentLesson }>(
          `SELECT r.content FROM vault_course_lessons v JOIN lesson_revisions r ON r.lesson_id=v.lesson_id AND r.version=v.lesson_version
         WHERE v.course_id=$1 AND v.lesson_id=$2`,
          [lookup.course_id, id],
        )
      ).rows[0]?.content;
      if (supplemental) return supplemental;
    }
    throw new AppError(404, "LESSON_NOT_FOUND", "Không tìm thấy bài học.");
  }

  return {
    getCourse,
    getLesson,
    async curriculumReleases(courseId: string) {
      const head = (
        await db.query<{ release_id: string; revision: number }>(
          "SELECT release_id,revision FROM curriculum_heads WHERE course_id=$1",
          [courseId],
        )
      ).rows[0];
      const course = (
        await db.query("SELECT id FROM courses WHERE id=$1", [courseId])
      ).rows[0];
      if (!course)
        throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
      const releases = (
        await db.query<{ content: unknown }>(
          "SELECT content FROM curriculum_releases WHERE course_id=$1 AND sealed ORDER BY revision DESC LIMIT 100",
          [courseId],
        )
      ).rows.map((r) => r.content);
      const draftLessons = (
        await db.query<{
          id: string;
          version: number;
          title: Course["title"];
          position: number;
        }>(
          "SELECT id,version,content->'title' AS title,(content->>'position')::integer AS position FROM lessons WHERE course_id=$1 ORDER BY (content->>'position')::integer,id",
          [courseId],
        )
      ).rows;
      return {
        headRevision: head?.revision ?? 0,
        publishedReleaseId: head?.release_id ?? null,
        releases,
        draftLessons,
        historyLimit: 100,
      };
    },
    async catalog(principal?: Principal) {
      const checkpoints = await checkpointRepository();
      return (
        await runRead<{ content: Course }>(
          db,
          `
        SELECT r.course AS content FROM curriculum_heads h
        LEFT JOIN enrollments e ON e.course_id=h.course_id AND e.user_id=$1
        JOIN curriculum_releases r ON r.id=COALESCE(e.release_id,h.release_id) AND r.sealed
        JOIN courses c ON c.id=h.course_id JOIN languages l ON l.code=c.language
        WHERE c.published AND l.state='published' ORDER BY c.id`,
          [principal?.userId ?? null],
        )
      ).rows.map((r) => ({
        ...r.content,
        description: courseDescription(r.content),
        checkpointAvailable: Boolean(
          checkpoints && courses.some((course) => course.id === r.content.id),
        ),
      }));
    },
    async course(id: string, principal?: Principal) {
      await ensureVaultLessons();
      const checkpoints = await checkpointRepository();
      const release = await effectiveRelease(readClient, id, principal?.userId);
      if (!release)
        throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
      const [units, supplemental, access] = await Promise.all([
        releaseLessons(readClient, release.id),
        supplementalLessons(readClient, id, 1, 8, principal?.userId),
        courseAccessState(readClient, principal?.userId, id),
      ]);
      return {
        ...release.course,
        description: courseDescription(release.course),
        access,
        checkpointAvailable: Boolean(
          checkpoints && courses.some((course) => course.id === id),
        ),
        releaseId: release.id,
        release: release.content,
        supplementalLessonCount: supplemental.total,
        supplementalLessons: supplemental,
        lessons: units.map((lesson) => ({
          id: lesson.id,
          courseId: lesson.courseId,
          title: lesson.title,
          skill: lesson.skill,
          level: lesson.level,
          position: lesson.position,
          minutes: lesson.minutes,
          version: lesson.version,
        })),
      };
    },
    async sampleLesson(courseId: string) {
      if (!isZeroStartCourse(courseId)) {
        throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy bài học mẫu công khai cho khóa học này.");
      }
      const release = await effectiveRelease(readClient, courseId, undefined);
      if (release) {
        const units = await releaseLessons(readClient, release.id);
        const first = units[0];
        if (first) return publicLesson(first);
      }
      const fallback = [...zeroStartLessons, ...vietnameseLessons].find(
        (lesson) => lesson.courseId === courseId,
      );
      if (!fallback) {
        throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
      }
      return publicLesson(fallback);
    },
    async searchLessons(
      input: { q?: string; language?: string; limit?: number },
      principal?: Principal,
    ): Promise<LessonSearchResponse> {
      const limit = Math.min(30, Math.max(1, input.limit ?? 12));
      const langFilter = input.language ?? null;
      const rawQ = input.q?.trim() ?? "";
      const toHit = (
        row: { course_id: string; course: Course; lesson: ContentLesson },
        score: number,
        strictMatch: boolean,
      ): LessonSearchHit => ({
        lessonId: row.lesson.id,
        courseId: row.course_id,
        courseTitle: row.course.title,
        courseLanguage: row.course.language,
        courseLevel: row.course.level,
        title: row.lesson.title,
        skill: row.lesson.skill,
        level: row.lesson.level,
        minutes: row.lesson.minutes,
        position: row.lesson.position,
        snippet: row.lesson.text.slice(0, 140),
        score,
        strictMatch,
      });

      if (!rawQ) {
        const starterRows = (
          await db.query<{
            course_id: string;
            course: Course;
            lesson: ContentLesson;
          }>(
            `SELECT h.course_id, r.course, v.content AS lesson
             FROM curriculum_heads h
             LEFT JOIN enrollments e ON e.course_id = h.course_id AND e.user_id = $1
             JOIN curriculum_releases r ON r.id = COALESCE(e.release_id, h.release_id) AND r.sealed
             JOIN courses c ON c.id = h.course_id
             JOIN languages l ON l.code = c.language
             JOIN curriculum_release_lessons s ON s.release_id = r.id
             JOIN lesson_revisions v ON v.lesson_id = s.lesson_id AND v.version = s.lesson_version
             WHERE c.published AND l.state = 'published'
               AND ($2::text IS NULL OR c.language = $2)
             ORDER BY (v.content->>'level')::int, (v.content->>'position')::int, h.course_id, s.ordinal
             LIMIT $3`,
            [principal?.userId ?? null, langFilter, Math.min(6, limit)],
          )
        ).rows;
        return {
          items: [],
          fallbackSuggestions: starterRows.map((row) => toHit(row, 0, false)),
          expandedTerms: [],
        };
      }

      const metaRows = (
        await db.query<{
          course_id: string;
          release_id: string;
          lesson_id: string;
          lesson_version: number;
          ordinal: number;
        }>(
          `SELECT h.course_id, r.id AS release_id, s.lesson_id, s.lesson_version, s.ordinal
           FROM curriculum_heads h
           LEFT JOIN enrollments e ON e.course_id = h.course_id AND e.user_id = $1
           JOIN curriculum_releases r ON r.id = COALESCE(e.release_id, h.release_id) AND r.sealed
           JOIN courses c ON c.id = h.course_id
           JOIN languages l ON l.code = c.language
           JOIN curriculum_release_lessons s ON s.release_id = r.id
           WHERE c.published AND l.state = 'published'
             AND ($2::text IS NULL OR c.language = $2)
           ORDER BY h.course_id, s.ordinal`,
          [principal?.userId ?? null, langFilter],
        )
      ).rows;

      const cachedDocs = new Map<string, LessonSearchCacheEntry>();
      const missingKeys: Array<{ course_id: string; release_id: string; lesson_id: string; lesson_version: number }> = [];
      for (const m of metaRows) {
        const key = `${m.course_id}:${m.release_id}:${m.lesson_id}:${m.lesson_version}`;
        const hit = lessonSearchCache.get(key);
        if (hit) cachedDocs.set(key, hit);
        else missingKeys.push(m);
      }
      if (missingKeys.length > 0) {
        const missReleaseIds = [...new Set(missingKeys.map((m) => m.release_id))];
        const missLessonIds = [...new Set(missingKeys.map((m) => m.lesson_id))];
        const missRows = (
          await db.query<{
            course_id: string;
            release_id: string;
            lesson_version: number;
            course: Course;
            lesson: ContentLesson;
          }>(
            `SELECT r.course_id, r.id AS release_id, v.version AS lesson_version, r.course, v.content AS lesson
             FROM curriculum_releases r
             JOIN curriculum_release_lessons s ON s.release_id = r.id
             JOIN lesson_revisions v ON v.lesson_id = s.lesson_id AND v.version = s.lesson_version
             WHERE r.id = ANY($1::uuid[]) AND s.lesson_id = ANY($2::text[])`,
            [missReleaseIds, missLessonIds],
          )
        ).rows;
        for (const row of missRows) {
          const key = `${row.course_id}:${row.release_id}:${row.lesson.id}:${row.lesson_version}`;
          if (cachedDocs.has(key)) continue;
          const courseDesc = courseDescription(row.course);
          const primary = normalizeSearchText(
            [
              ...Object.values(row.lesson.title ?? {}),
              ...Object.values(row.course.title ?? {}),
            ].join(" "),
          );
          const secondary = normalizeSearchText(
            [
              row.lesson.text,
              ...Object.values(row.lesson.explanation ?? {}),
              ...Object.values(courseDesc ?? {}),
              ...row.lesson.vocabulary.flatMap((v) => [
                v.term,
                v.pinyin ?? "",
                ...Object.values(v.meaning ?? {}),
              ]),
            ]
              .filter(Boolean)
              .join(" "),
          );
          const langTag =
            row.course.language === "en"
              ? "english"
              : row.course.language === "zh"
                ? "chinese"
                : "vietnamese";
          const tagsStr = [
            row.course.language,
            langTag,
            row.course.level,
            row.lesson.skill,
            row.lesson.id,
            row.course_id,
          ]
            .map(normalizeSearchText)
            .filter(Boolean)
            .join(" ");
          const entry: LessonSearchCacheEntry = {
            primary,
            secondary,
            tags: tagsStr ? [tagsStr] : [],
            hitMeta: {
              lessonId: row.lesson.id,
              courseId: row.course_id,
              courseTitle: row.course.title,
              courseLanguage: row.course.language,
              courseLevel: row.course.level,
              title: row.lesson.title,
              skill: row.lesson.skill,
              level: row.lesson.level,
              minutes: row.lesson.minutes,
              position: row.lesson.position,
              snippet: row.lesson.text.slice(0, 140),
            },
          };
          lessonSearchCache.set(key, entry);
          cachedDocs.set(key, entry);
        }
      }

      const cachedRows = metaRows
        .map((m, idx) => {
          const key = `${m.course_id}:${m.release_id}:${m.lesson_id}:${m.lesson_version}`;
          const doc = cachedDocs.get(key);
          return doc ? { idx, doc } : null;
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

      const starterFallback: LessonSearchHit[] = [...cachedRows]
        .sort(
          (a, b) =>
            a.doc.hitMeta.level - b.doc.hitMeta.level ||
            a.doc.hitMeta.position - b.doc.hitMeta.position ||
            a.doc.hitMeta.courseId.localeCompare(b.doc.hitMeta.courseId) ||
            a.idx - b.idx,
        )
        .slice(0, Math.min(6, limit))
        .map((entry) => ({
          ...entry.doc.hitMeta,
          score: 0,
          strictMatch: false,
        }));

      const expanded = expandMultilingualQuery(rawQ);
      const scored = cachedRows
        .map((entry) => {
          const match = scoreMultilingualMatch(expanded, entry.doc, true);
          return { entry, ...match };
        })
        .filter((item) => item.score > 0);

      const strictHits = scored.filter((item) => item.strictMatch);
      const chosen = (strictHits.length > 0 ? strictHits : scored)
        .sort((a, b) => {
          if (a.strictMatch !== b.strictMatch) return a.strictMatch ? -1 : 1;
          if (b.score !== a.score) return b.score - a.score;
          return (
            a.entry.doc.hitMeta.level - b.entry.doc.hitMeta.level ||
            a.entry.doc.hitMeta.position - b.entry.doc.hitMeta.position ||
            a.entry.idx - b.entry.idx
          );
        })
        .slice(0, limit)
        .map((item) => ({
          ...item.entry.doc.hitMeta,
          score: item.score,
          strictMatch: item.strictMatch,
        }));

      return {
        items: chosen,
        fallbackSuggestions: chosen.length === 0 ? starterFallback : [],
        expandedTerms: expanded.expandedTerms,
      };
    },
    async lesson(id: string, principal?: Principal) {
      await ensureVaultLessons();
      return publicLesson(await getLesson(id, principal, readClient));
    },
    async supplementalLessons(
      id: string,
      principal?: Principal,
      page = 1,
      pageSize = 8,
    ) {
      await getCourse(id);
      await requireCourseAccess(db, principal, id);
      return supplementalLessons(db, id, page, pageSize, principal?.userId);
    },
    async ownedLessonVersion(
      principal: Principal,
      id: string,
      version: number,
    ) {
      await ensureVaultLessons();
      const ownerCourse = (
        await db.query<{ course_id: string }>(
          "SELECT content->>'courseId' AS course_id FROM lesson_revisions WHERE lesson_id=$1 AND version=$2",
          [id, version],
        )
      ).rows[0]?.course_id;
      if (ownerCourse) await requireCourseAccess(db, principal, ownerCourse);
      const row = (
        await db.query<{ content: ContentLesson }>(
          `SELECT v.content FROM lesson_revisions v
         JOIN courses c ON c.id=v.content->>'courseId' AND c.published
         JOIN languages l ON l.code=c.language AND l.state='published'
         JOIN enrollments e ON e.course_id=c.id AND e.user_id=$1
         WHERE v.lesson_id=$2 AND v.version=$3 AND (
           EXISTS (SELECT 1 FROM curriculum_release_lessons p JOIN curriculum_releases r ON r.id=p.release_id AND r.sealed
             WHERE p.lesson_id=v.lesson_id AND p.lesson_version=v.version AND (
               p.release_id=e.release_id OR EXISTS (SELECT 1 FROM curriculum_upgrades u
                 WHERE u.enrollment_id=e.id AND u.user_id=$1 AND (u.from_release_id=p.release_id OR u.to_release_id=p.release_id))))
            OR EXISTS (SELECT 1 FROM vault_course_lessons s WHERE s.course_id=c.id AND s.lesson_id=v.lesson_id AND s.lesson_version=v.version)
            OR EXISTS (SELECT 1 FROM learning_attempts a WHERE a.user_id=$1 AND a.course_id=c.id
             AND a.lesson_id=v.lesson_id AND (a.content->>'version')::integer=v.version)
         ) LIMIT 1`,
          [principal.userId, id, version],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "LESSON_NOT_FOUND",
          "Không tìm thấy phiên bản bài học được phép xem.",
        );
      return publicLesson(row.content);
    },
    async lessonContext(id: string, principal?: Principal) {
      return getLesson(id, principal);
    },
  };
}
