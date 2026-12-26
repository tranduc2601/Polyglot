import { randomUUID } from "node:crypto";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import type { Course } from "../../packages/contracts/index.js";
import type { CurriculumRelease } from "../../packages/contracts/curriculum-release.js";
import type { ContentLesson } from "./content-types.js";
import type { FrameworkReference } from "../../packages/contracts/curriculum-release.js";
import { validPhoneticAnnotations } from "./phonetics.js";
import { validWritingTasks } from "../../packages/contracts/learning-unit.js";
export { verifyCurriculumAudio } from "./curriculum-media.js";

export interface CurriculumPublication {
  course: Course;
  lessons: ContentLesson[];
  requiredLessonIds: string[];
  optionalLessonIds: string[];
  frameworkRef: FrameworkReference;
  blueprintRef: string;
  audioReady: (lesson: ContentLesson) => boolean;
}

export function validateCurriculumRelease(input: CurriculumPublication) {
  const issues: { code: string; lessonId?: string }[] = [];
  const issue = (code: string, lessonId?: string) =>
    issues.push({ code, ...(lessonId ? { lessonId } : {}) });
  const localized = (value: Record<string, string> | undefined) =>
    ["vi", "en", "zh"].every(
      (locale) =>
        typeof value?.[locale] === "string" && value[locale]!.trim().length > 0,
    );
  const selected = [...input.requiredLessonIds, ...input.optionalLessonIds];
  if (input.requiredLessonIds.length < 20) issue("REQUIRED_LESSON_COUNT");
  if (new Set(selected).size !== selected.length) issue("DUPLICATE_LESSON_ID");
  if (new Set(input.lessons.map((l) => l.id)).size !== input.lessons.length)
    issue("DUPLICATE_LESSON_ID");
  if (
    !input.blueprintRef.trim() ||
    !input.frameworkRef.version.trim() ||
    !input.frameworkRef.targetBand.trim() ||
    !/^https:\/\/[^\s]+$/.test(input.frameworkRef.sourceUrl)
  )
    issue("FRAMEWORK_REFERENCE_REQUIRED");
  if (!localized(input.course.title) || !localized(input.course.description))
    issue("COURSE_TRANSLATIONS_REQUIRED");
  const texts = new Set<string>(),
    positions = new Set<number>(),
    questions = new Set<string>();
  for (const id of selected) {
    const lesson = input.lessons.find((l) => l.id === id);
    if (!lesson) {
      issue("LESSON_NOT_FOUND", id);
      continue;
    }
    if (lesson.courseId !== input.course.id)
      issue("LESSON_COURSE_MISMATCH", id);
    const text = lesson.text
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\p{P}\p{Z}\s]/gu, "");
    if (!text || texts.has(text)) issue("DUPLICATE_LESSON_CONTENT", id);
    texts.add(text);
    if (
      !Number.isInteger(lesson.position) ||
      lesson.position < 1 ||
      positions.has(lesson.position)
    )
      issue("INVALID_LESSON_SEQUENCE", id);
    positions.add(lesson.position);
    const unit = lesson.unit;
    if (
      !unit ||
      unit.objectives.length < 2 ||
      !unit.objectives.every(localized)
    )
      issue("OBJECTIVES_REQUIRED", id);
    if (
      !localized(lesson.title) ||
      !localized(lesson.explanation) ||
      !localized(unit?.readingTranslation) ||
      !lesson.vocabulary.length ||
      !lesson.vocabulary.every((v) => localized(v.meaning))
    )
      issue("TRANSLATIONS_REQUIRED", id);
    if (
      !unit?.teachingPoints.length ||
      !unit.teachingPoints.every(
        (p) =>
          localized(p.title) &&
          localized(p.explanation) &&
          p.examples.length > 0 &&
          p.examples.every((e) => e.text.trim() && localized(e.translation)),
      )
    )
      issue("TEACHING_POINTS_REQUIRED", id);
    if (
      !unit ||
      !["writing", "speaking"].every((kind) =>
        unit.tasks.some((t) => t.kind === kind && !t.optional),
      ) ||
      !unit.tasks.every(
        (t) =>
          t.model.trim() &&
          localized(t.prompt) &&
          t.rubric.length >= 2 &&
          t.rubric.every(localized),
      ) ||
      !validWritingTasks(unit.tasks)
    )
      issue("PRODUCTIVE_MODALITIES_REQUIRED", id);
    if (
      !unit?.pronunciation.length ||
      unit.pronunciation.some((item) => !item.annotations?.length) ||
      !validPhoneticAnnotations(unit, lesson.audioLocale)
    )
      issue("INVALID_PHONETIC_ANNOTATION", id);
    if (lesson.questions.length < 3) issue("QUESTIONS_REQUIRED", id);
    for (const q of lesson.questions) {
      if (questions.has(q.id)) issue("DUPLICATE_QUESTION_ID", id);
      questions.add(q.id);
      if (
        !q.prompt.trim() ||
        !q.answer.trim() ||
        !q.feedback.trim() ||
        (q.type === "choice" &&
          (!q.options?.includes(q.answer) ||
            new Set(q.options).size !== q.options.length))
      )
        issue("INVALID_ANSWER_KEY", id);
    }
    const p = lesson.provenance;
    if (
      !p ||
      !["original", "AI-SYNTHESIZED", "licensed"].includes(p.kind) ||
      !p.revision.trim() ||
      !["vi", "en", "zh"].every((locale) =>
        p.reviewedLocales.includes(locale),
      ) ||
      (p.kind === "licensed" && (!p.license?.trim() || !p.attribution?.trim()))
    )
      issue("PROVENANCE_REQUIRED", id);
    if (!input.audioReady(lesson)) issue("AUDIO_NOT_READY", id);
  }
  return issues;
}

export async function migrateCurriculumReleases(db: Database) {
  await db.migrate(
    "learning-008",
    `
    CREATE TABLE curriculum_releases (
      id UUID PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses(id),
      revision INTEGER NOT NULL CHECK(revision>0), content JSONB NOT NULL,
      course JSONB NOT NULL, sealed BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(course_id,revision), UNIQUE(id,course_id)
    );
    CREATE TABLE curriculum_release_lessons (
      release_id UUID NOT NULL REFERENCES curriculum_releases(id),
      lesson_id TEXT NOT NULL, lesson_version INTEGER NOT NULL,
      ordinal INTEGER NOT NULL CHECK(ordinal>0), required BOOLEAN NOT NULL,
      PRIMARY KEY(release_id,lesson_id), UNIQUE(release_id,ordinal),
      FOREIGN KEY(lesson_id,lesson_version) REFERENCES lesson_revisions(lesson_id,version)
    );
    CREATE INDEX release_lesson_revision_idx ON curriculum_release_lessons(lesson_id,lesson_version);
    CREATE TABLE curriculum_heads (
      course_id TEXT PRIMARY KEY REFERENCES courses(id), release_id UUID NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
      FOREIGN KEY(release_id,course_id) REFERENCES curriculum_releases(id,course_id)
    );
    CREATE TABLE curriculum_publication_commands (
      actor UUID NOT NULL, request_id UUID NOT NULL, payload_hash TEXT NOT NULL,
      result JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY(actor,request_id)
    );
    ALTER TABLE enrollments ADD COLUMN release_id UUID;
    ALTER TABLE enrollments ADD CONSTRAINT enrollment_release_course_fk
      FOREIGN KEY(release_id,course_id) REFERENCES curriculum_releases(id,course_id);
    CREATE FUNCTION protect_curriculum_release() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF OLD.sealed THEN RAISE EXCEPTION 'Curriculum release is immutable'; END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER immutable_release BEFORE UPDATE OR DELETE ON curriculum_releases
      FOR EACH ROW EXECUTE FUNCTION protect_curriculum_release();
    CREATE FUNCTION protect_curriculum_release_lesson() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP<>'INSERT' THEN
        IF (SELECT sealed FROM curriculum_releases WHERE id=OLD.release_id) THEN
          RAISE EXCEPTION 'Curriculum release lessons are immutable';
        END IF;
      END IF;
      IF TG_OP<>'DELETE' THEN
        IF (SELECT sealed FROM curriculum_releases WHERE id=NEW.release_id) THEN
          RAISE EXCEPTION 'Curriculum release lessons are immutable';
        END IF;
        RETURN NEW;
      END IF;
      RETURN OLD;
    END $$;
    CREATE TRIGGER immutable_release_lessons BEFORE INSERT OR UPDATE OR DELETE ON curriculum_release_lessons
      FOR EACH ROW EXECUTE FUNCTION protect_curriculum_release_lesson();
    CREATE FUNCTION protect_released_lesson_revision() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF EXISTS (SELECT 1 FROM curriculum_release_lessons s JOIN curriculum_releases r ON r.id=s.release_id
        WHERE s.lesson_id=OLD.lesson_id AND s.lesson_version=OLD.version AND r.sealed) THEN
        RAISE EXCEPTION 'Released lesson revision is immutable';
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER immutable_released_lesson_revision BEFORE UPDATE OR DELETE ON lesson_revisions
      FOR EACH ROW EXECUTE FUNCTION protect_released_lesson_revision();
  `,
  );
}

// Preserve only published data that existed before seeding new drafts.
export async function preserveExistingCurricula(tx: SqlClient) {
  const rows = (
    await tx.query<{ id: string; content: Course }>(
      `SELECT c.id,c.content FROM courses c WHERE c.published AND NOT EXISTS
      (SELECT 1 FROM curriculum_heads h WHERE h.course_id=c.id) ORDER BY c.id FOR UPDATE OF c`,
    )
  ).rows;
  const knownHeads = new Set(
    rows.length > 0
      ? (
          await tx.query<{ course_id: string }>(
            "SELECT course_id FROM curriculum_heads WHERE course_id = ANY($1::text[])",
            [rows.map((r) => r.id)],
          )
        ).rows.map((r) => r.course_id)
      : [],
  );
  for (const row of rows) {
    if (knownHeads.has(row.id)) continue;
    const units = (
      await tx.query<{ content: ContentLesson }>(
        "SELECT content FROM lessons WHERE course_id=$1 ORDER BY (content->>'position')::integer,id",
        [row.id],
      )
    ).rows.map((r) => r.content);
    if (!units.length) continue;
    const id = randomUUID();
    const release: CurriculumRelease = {
      id,
      courseId: row.id,
      revision: 1,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      frameworkRef: {
        examFamily: "custom",
        version: "legacy-snapshot-1",
        sourceUrl: `urn:polyglot:legacy-snapshot:${id}`,
        targetBand: row.content.level,
      },
      blueprintRef: "legacy-preserved",
      status: "published",
      validationPolicy: "legacy-preserved",
    };
    await tx.query(
      "INSERT INTO curriculum_releases(id,course_id,revision,content,course) VALUES($1,$2,1,$3,$4)",
      [
        id,
        row.id,
        JSON.stringify(release),
        JSON.stringify({ ...row.content, lessonCount: units.length }),
      ],
    );
    if (units.length > 0) {
      const unitIds = units.map((u) => u.id);
      const unitVersions = units.map((u) => u.version);
      const unitContents = units.map((u) => JSON.stringify(u));
      const unitOrdinals = units.map((_u, index) => index + 1);
      await tx.query(
        `INSERT INTO lesson_revisions(lesson_id,version,content)
         SELECT t.id, t.ver, t.content::jsonb
         FROM unnest($1::text[], $2::int[], $3::text[]) AS t(id, ver, content)
         ON CONFLICT DO NOTHING`,
        [unitIds, unitVersions, unitContents],
      );
      await tx.query(
        `INSERT INTO curriculum_release_lessons(release_id,lesson_id,lesson_version,ordinal,required)
         SELECT $1, t.id, t.ver, t.ord, true
         FROM unnest($2::text[], $3::int[], $4::int[]) AS t(id, ver, ord)`,
        [id, unitIds, unitVersions, unitOrdinals],
      );
    }
    await tx.query("UPDATE curriculum_releases SET sealed=true WHERE id=$1", [
      id,
    ]);
    await tx.query(
      "INSERT INTO curriculum_heads(course_id,release_id) VALUES($1,$2)",
      [row.id, id],
    );
  }
  await tx.query(
    "UPDATE enrollments e SET release_id=h.release_id FROM curriculum_heads h WHERE e.course_id=h.course_id AND e.release_id IS NULL",
  );
}

export const enrollmentReleaseSelect = `SELECT e.*,r.content->'requiredLessonIds' AS required_lesson_ids
  FROM enrollments e JOIN curriculum_releases r ON r.id=e.release_id AND r.sealed`;

export async function effectiveRelease(
  client: SqlClient,
  courseId: string,
  userId?: string,
) {
  return (
    await client.query<{
      id: string;
      course: Course;
      content: CurriculumRelease;
    }>(
      `
    SELECT r.id,r.course,r.content FROM curriculum_heads h
    LEFT JOIN enrollments e ON e.course_id=h.course_id AND e.user_id=$2
    JOIN curriculum_releases r ON r.id=COALESCE(e.release_id,h.release_id) AND r.sealed
    JOIN courses c ON c.id=h.course_id JOIN languages l ON l.code=c.language
    WHERE h.course_id=$1 AND c.published AND l.state='published'`,
      [courseId, userId ?? null],
    )
  ).rows[0];
}

export async function releaseLessons(client: SqlClient, releaseId: string) {
  return (
    await client.query<{ content: ContentLesson }>(
      `
    SELECT v.content FROM curriculum_release_lessons s JOIN lesson_revisions v
    ON v.lesson_id=s.lesson_id AND v.version=s.lesson_version
    WHERE s.release_id=$1 ORDER BY s.ordinal`,
      [releaseId],
    )
  ).rows.map((r) => r.content);
}
