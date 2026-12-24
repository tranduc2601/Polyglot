import {
  migrateCurriculumReleases,
  preserveExistingCurricula,
  effectiveRelease,
  releaseLessons,
  enrollmentReleaseSelect,
} from "./curriculum-releases.js";
import { randomUUID, createHash } from "node:crypto";
import {
  migrateCurriculumUpgrades,
  curriculumUpgradePreview,
  curriculumUpgradeHistory,
  upgradeCurriculum,
} from "./curriculum-upgrades.js";
import type { UpgradeCurriculum } from "../../packages/contracts/curriculum-release.js";
import {
  publishCurriculumRelease,
  checkCurriculumRelease,
  rollbackCurriculumRelease,
} from "./curriculum-publication.js";
import type {
  PublishCurriculumRelease,
  RollbackCurriculumRelease,
} from "../../packages/contracts/curriculum-release.js";
import { seededLessonRevisions } from "./curriculum/seed-revisions.js";
import { courseDescription } from "./course-description.js";
import { hasMigration, readClientOf, runRead, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { recordImplicitRecommenderOutcome } from "./recommender.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { BoundedLruCache } from "../../packages/runtime/runtime-safety.js";
import {
  publicQuestion,
  type Enrollment,
  type Grade,
  type Course,
  type Attempt,
} from "../../packages/contracts/index.js";
import {
  courses,
  lessons,
  zeroStartCourses,
  annotatedZeroStartLessons,
  vietnameseCourses,
  annotatedVietnameseLessons,
  normalizeAnswer,
  publicLesson,
  type ContentLesson,
} from "./content.js";
import { diagnosticBank, diagnosticLevel } from "./diagnostic.js";
import { placementTiming } from "./placement-timing.js";
import { studyPlan } from "./study-plan.js";
import { placementQuestion } from "./placement-choices.js";
import { validWritingTasks } from "../../packages/contracts/learning-unit.js";
import { validPhoneticAnnotations } from "./phonetics.js";
import { ownedEnrollment, type EnrollmentRow } from "./enrollment-state.js";
import { createCourseCheckpointRepository } from "./checkpoint-repository.js";
import {
  courseEntryPolicy,
  placementQualifiesForEntry,
  hasCourseAccessSchema,
  isZeroStartCourse,
  requireCourseAccess,
  courseAccessState,
  entryAssessmentRequired,
  reusePlacementAccess,
} from "./course-access.js";
import type { IssueCheckpoint } from "../../packages/contracts/course-checkpoint.js";
import {
  finalizePlacementIntegrity,
  initialPlacementIntegrity,
  migratePlacementIntegrity,
  placementReview,
} from "./placement-integrity.js";
import type { ExamIntegrity } from "../../packages/contracts/index.js";
import { installVaultLessons, supplementalLessons } from "./vault-lessons.js";
import {
  addFourSkillPlacement,
  fourSkillOutcome,
  fourSkillProfile,
} from "./placement-four-skills.js";
import {
  migratePlacementEvidence,
  readPlacementEvidence,
} from "./placement-evidence.js";

interface AttemptRow {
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
const viewEnrollment = (row: EnrollmentRow): Enrollment => ({
  curriculumRevision: row.curriculum_revision,
  id: row.id,
  courseId: row.course_id,
  language: row.language,
  goals: row.goals,
  explanationLocale: row.explanation_locale,
  showPinyin: row.show_pinyin,
  showPhonetics: row.show_phonetics ?? row.show_pinyin,
  placementLevel: row.placement_level,
  completedLessons: row.completed_lessons,
  skillProfile: row.skill_profile,
  releaseId: row.release_id,
  requiredLessonIds: row.required_lesson_ids,
});
const digestAnswers = (answers: Record<string, string>) =>
  createHash("sha256")
    .update(
      JSON.stringify(
        Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)),
      ),
    )
    .digest("hex");
function requireOfferedChoices(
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
const attemptView = (row: AttemptRow) => ({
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

import { migrateStreaks, recordStreakActivity, streakCalendar } from "./streak.js";
import { migratePet, recordPetMissionEvent } from "./pet.js";
import {
  expandMultilingualQuery,
  normalizeSearchText,
  scoreMultilingualMatch,
  type LessonSearchHit,
  type LessonSearchResponse,
} from "../../packages/contracts/multilingual-search.js";

const MAX_LESSON_SEARCH_CACHE = 256;
const LESSON_SEARCH_CACHE_TTL_MS = 60_000;

type LessonSearchCacheEntry = {
  primary: string;
  secondary: string;
  tags: string[];
  hitMeta: Omit<LessonSearchHit, "score" | "strictMatch">;
};

export async function installZeroStartCourses(db: Database) {
  const bootCourses = [...zeroStartCourses, ...vietnameseCourses];
  const bootLessons = [...annotatedZeroStartLessons, ...annotatedVietnameseLessons];
  await db.transaction(async (tx) => {
    for (const [code, name, state] of [
      ["en", "English", "published"],
      ["zh", "中文", "published"],
      ["vi", "Tiếng Việt", "published"],
    ] as const) {
      await tx.query(
        "INSERT INTO languages(code,name,state) VALUES ($1,$2,$3) ON CONFLICT(code) DO UPDATE SET name=EXCLUDED.name,state='published'",
        [code, name, state],
      );
    }
    if (bootCourses.length > 0) {
      await tx.query(
        `INSERT INTO courses(id,language,content,published)
         SELECT c.id, c.language, c.content::jsonb, true
         FROM UNNEST($1::text[], $2::text[], $3::text[]) AS c(id, language, content)
         ON CONFLICT(id) DO UPDATE SET content=EXCLUDED.content, published=true`,
        [
          bootCourses.map((c) => c.id),
          bootCourses.map((c) => c.language),
          bootCourses.map((c) => JSON.stringify(c)),
        ],
      );
    }
    if (bootLessons.length > 0) {
      await tx.query(
        `INSERT INTO lessons(id,course_id,version,content)
         SELECT l.id, l.course_id, l.version, l.content::jsonb
         FROM UNNEST($1::text[], $2::text[], $3::integer[], $4::text[]) AS l(id, course_id, version, content)
         ON CONFLICT(id) DO NOTHING`,
        [
          bootLessons.map((l) => l.id),
          bootLessons.map((l) => l.courseId),
          bootLessons.map((l) => l.version),
          bootLessons.map((l) => JSON.stringify(l)),
        ],
      );
    }
    await tx.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content) SELECT id,version,content FROM lessons WHERE course_id=ANY($1::text[]) ON CONFLICT(lesson_id,version) DO NOTHING",
      [bootCourses.map((course) => course.id)],
    );
  });
  await db.transaction(preserveExistingCurricula);
}

export async function createLearningRepository(
  db: Database,
  checkpointOptions: { enabled: boolean; publicRoot?: string } = {
    enabled: false,
  },
  placementOptions: { fourSkills?: boolean; publicRoot?: string } = {
    fourSkills: true,
  },
  zeroStartOptions: { enabled: boolean } = {
    enabled: false,
  },
) {
  const readClient = readClientOf(db);
  const lessonSearchCache = new BoundedLruCache<string, LessonSearchCacheEntry>({
    maxEntries: MAX_LESSON_SEARCH_CACHE,
    ttlMs: LESSON_SEARCH_CACHE_TTL_MS,
  });
  await db.migrate(
    "learning-001",
    `
    CREATE TABLE languages (code TEXT PRIMARY KEY, name TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('draft','published')), readiness JSONB NOT NULL DEFAULT '{}');
    CREATE TABLE courses (id TEXT PRIMARY KEY, language TEXT NOT NULL REFERENCES languages(code), content JSONB NOT NULL, published BOOLEAN NOT NULL DEFAULT true);
    CREATE TABLE lessons (id TEXT PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses(id), version INTEGER NOT NULL, content JSONB NOT NULL, UNIQUE(id,version));
    CREATE TABLE enrollments (id UUID PRIMARY KEY, user_id UUID NOT NULL, course_id TEXT NOT NULL REFERENCES courses(id), language TEXT NOT NULL,
      goals JSONB NOT NULL DEFAULT '[]', explanation_locale TEXT NOT NULL DEFAULT 'vi', show_pinyin BOOLEAN NOT NULL DEFAULT true,
      placement_level INTEGER, completed_lessons JSONB NOT NULL DEFAULT '[]', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(user_id,course_id));
    CREATE TABLE learning_attempts (id UUID PRIMARY KEY, user_id UUID NOT NULL, course_id TEXT NOT NULL, lesson_id TEXT NOT NULL,
      language TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('practice','exam','placement')), content JSONB NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL, submitted_at TIMESTAMPTZ, payload_hash TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE INDEX attempts_owner_idx ON learning_attempts(user_id,created_at DESC);
    CREATE TABLE learning_results (attempt_id UUID PRIMARY KEY REFERENCES learning_attempts(id), user_id UUID NOT NULL, result JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE activity_events (id UUID PRIMARY KEY, user_id UUID NOT NULL, course_id TEXT NOT NULL, language TEXT NOT NULL, attempt_id UUID NOT NULL UNIQUE,
      kind TEXT NOT NULL, server_time TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE learner_timezones (user_id UUID PRIMARY KEY, timezone TEXT NOT NULL);
    CREATE TABLE daily_credits (user_id UUID NOT NULL, day TEXT NOT NULL, activity_id UUID NOT NULL REFERENCES activity_events(id), PRIMARY KEY(user_id,day));
    CREATE TABLE review_items (id UUID PRIMARY KEY, user_id UUID NOT NULL, course_id TEXT NOT NULL, lesson_id TEXT NOT NULL, question_id TEXT NOT NULL,
      due_at TIMESTAMPTZ NOT NULL DEFAULT now(), mistakes INTEGER NOT NULL DEFAULT 1, UNIQUE(user_id,course_id,question_id));
    CREATE TABLE content_audit (id UUID PRIMARY KEY, actor UUID NOT NULL, action TEXT NOT NULL, resource TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
  `,
  );
  await db.migrate(
    "learning-002",
    "ALTER TABLE enrollments ADD COLUMN skill_profile JSONB NOT NULL DEFAULT '{}'; ALTER TABLE learning_attempts ADD COLUMN cancelled_at TIMESTAMPTZ;",
  );
  await db.migrate(
    "learning-003",
    `CREATE TABLE lesson_revisions(lesson_id TEXT NOT NULL,version INTEGER NOT NULL,content JSONB NOT NULL,actor UUID,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(lesson_id,version)); INSERT INTO lesson_revisions(lesson_id,version,content) SELECT id,version,content FROM lessons;`,
  );
  await db.migrate(
    "learning-004",
    `WITH duplicates AS (SELECT id,row_number() OVER(PARTITION BY user_id,lesson_id ORDER BY created_at DESC,id DESC) AS position FROM learning_attempts WHERE submitted_at IS NULL AND cancelled_at IS NULL AND expires_at>now()) UPDATE learning_attempts SET cancelled_at=now() WHERE id IN(SELECT id FROM duplicates WHERE position>1);`,
  );
  await db.migrate(
    "learning-005",
    "CREATE INDEX lessons_course_idx ON lessons(course_id); CREATE INDEX review_owner_course_due_idx ON review_items(user_id,course_id,due_at); CREATE INDEX enrollments_owner_created_idx ON enrollments(user_id,created_at DESC,id);",
  );
  await db.migrate(
    "learning-006",
    "ALTER TABLE learning_attempts ADD COLUMN saved_answers JSONB NOT NULL DEFAULT '{}'; ALTER TABLE learning_attempts ADD COLUMN answer_revision INTEGER NOT NULL DEFAULT 0;",
  );
  await db.migrate(
    "learning-007",
    "ALTER TABLE enrollments ADD COLUMN show_phonetics BOOLEAN;",
  );
  await db.migrate("learning-lesson-answers-001", "ALTER TABLE learning_attempts ADD COLUMN lesson_submitted_answers JSONB;");
  await db.migrate(
    "learning-indexes-v5c-001",
    `
    CREATE INDEX IF NOT EXISTS learning_attempts_active_idx ON learning_attempts(user_id, course_id, created_at DESC) WHERE submitted_at IS NULL AND cancelled_at IS NULL;
    CREATE INDEX IF NOT EXISTS learning_results_user_created_idx ON learning_results(user_id, created_at DESC, attempt_id DESC);
    CREATE INDEX IF NOT EXISTS activity_events_user_time_idx ON activity_events(user_id, server_time DESC);
    CREATE INDEX IF NOT EXISTS review_items_user_due_idx ON review_items(user_id, due_at);
    CREATE INDEX IF NOT EXISTS enrollments_user_created_idx ON enrollments(user_id, created_at);
    CREATE INDEX IF NOT EXISTS lessons_course_version_idx ON lessons(course_id, version DESC);
    `,
  );
  await migrateCurriculumReleases(db);
  await migrateCurriculumUpgrades(db);
  await migratePlacementIntegrity(db);
  await migratePlacementEvidence(db);
  await db.transaction(preserveExistingCurricula);
  await db.transaction(async (tx) => {
    for (const [code, name, state] of [
      ["en", "English", "published"],
      ["zh", "中文", "published"],
      ["vi", "Tiếng Việt", "draft"],
    ]) {
      await tx.query(
        "INSERT INTO languages(code,name,state) VALUES ($1,$2,$3) ON CONFLICT(code) DO NOTHING",
        [code, name, state],
      );
    }
    for (const course of courses)
      await tx.query(
        "INSERT INTO courses(id,language,content,published) VALUES ($1,$2,$3,false) ON CONFLICT(id) DO NOTHING",
        [course.id, course.language, JSON.stringify(course)],
      );
    for (const lesson of lessons)
      await tx.query(
        "INSERT INTO lessons(id,course_id,version,content) VALUES ($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING",
        [lesson.id, lesson.courseId, lesson.version, JSON.stringify(lesson)],
      );
    await tx.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content) SELECT id,version,content FROM lessons ON CONFLICT(lesson_id,version) DO NOTHING",
    );
    for (const { before, after } of seededLessonRevisions) {
      await tx.query(
        "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,$2,$3) ON CONFLICT(lesson_id,version) DO NOTHING",
        [before.id, before.version, JSON.stringify(before)],
      );
      const original = JSON.stringify(before);
      const eligible = await tx.query(
        `SELECT l.id FROM lessons l JOIN lesson_revisions r ON r.lesson_id=l.id AND r.version=l.version
         WHERE l.id=$1 AND l.version=$2 AND l.content=$3::jsonb AND r.content=l.content AND r.actor IS NULL
         AND NOT EXISTS (SELECT 1 FROM lesson_revisions later WHERE later.lesson_id=l.id AND later.version>l.version)
         FOR UPDATE OF l`,
        [before.id, before.version, original],
      );
      if (!eligible.rows.length) continue;
      await tx.query(
        "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,$2,$3)",
        [after.id, after.version, JSON.stringify(after)],
      );
      await tx.query("UPDATE lessons SET version=$2,content=$3 WHERE id=$1", [
        after.id,
        after.version,
        JSON.stringify(after),
      ]);
    }
  });
  if (zeroStartOptions.enabled) await installZeroStartCourses(db);
  await installVaultLessons(db);
  await migrateStreaks(db);
  await db.query("INSERT INTO learning_streak_accounts(user_id,timezone) SELECT user_id,timezone FROM learner_timezones ON CONFLICT(user_id) DO NOTHING");
  await db.migrate("learning-streak-attempt-zone-v5a-001", "ALTER TABLE learning_attempts ADD COLUMN streak_timezone TEXT,ADD COLUMN streak_timezone_revision INTEGER");
  await migratePet(db);
  await db.migrate("learning-adaptive-preferences-001", `CREATE TABLE IF NOT EXISTS learning_adaptive_preferences (
      user_id UUID PRIMARY KEY,
      onboarding_mode TEXT NOT NULL DEFAULT 'zero_start' CHECK (onboarding_mode IN ('zero_start','standard')),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  await db.migrate(
    "learning-indexes-v6-001",
    `
    CREATE INDEX IF NOT EXISTS learning_attempts_active_exam_idx ON learning_attempts(user_id, expires_at DESC) WHERE mode IN ('exam','placement') AND submitted_at IS NULL AND cancelled_at IS NULL;
    CREATE INDEX IF NOT EXISTS learning_attempts_user_course_lesson_idx ON learning_attempts(user_id, course_id, lesson_id);
    CREATE INDEX IF NOT EXISTS learning_attempts_placement_hist_idx ON learning_attempts(user_id, course_id, created_at DESC, id DESC) WHERE mode='placement';
    CREATE INDEX IF NOT EXISTS pet_activity_receipts_lookup_idx ON pet_activity_receipts(user_id, event_kind, created_at DESC);
    `,
  );
  await db.migrate(
    "learning-perf-002",
    `
    WITH duplicates AS (
      SELECT id, row_number() OVER (PARTITION BY user_id, course_id, lesson_id ORDER BY created_at DESC, id DESC) AS position
      FROM learning_attempts
      WHERE submitted_at IS NULL AND cancelled_at IS NULL AND mode <> 'placement'
    )
    UPDATE learning_attempts SET cancelled_at = now() WHERE id IN (SELECT id FROM duplicates WHERE position > 1);
    CREATE UNIQUE INDEX IF NOT EXISTS learning_attempts_one_open_lesson_idx ON learning_attempts(user_id, course_id, lesson_id) WHERE submitted_at IS NULL AND cancelled_at IS NULL AND mode <> 'placement';
    CREATE INDEX IF NOT EXISTS learning_attempts_submitted_idx ON learning_attempts(user_id, submitted_at DESC) WHERE submitted_at IS NOT NULL AND cancelled_at IS NULL;
    CREATE INDEX IF NOT EXISTS learning_attempts_placement_lang_submitted_idx ON learning_attempts(user_id, language, submitted_at DESC, id DESC) WHERE mode='placement' AND submitted_at IS NOT NULL AND cancelled_at IS NULL;
    CREATE INDEX IF NOT EXISTS learning_attempts_active_lesson_idx ON learning_attempts(user_id, lesson_id, created_at DESC, id DESC) WHERE submitted_at IS NULL AND cancelled_at IS NULL AND mode <> 'placement';
    CREATE INDEX IF NOT EXISTS curriculum_upgrades_owner_rev_idx ON curriculum_upgrades(user_id, enrollment_id, after_revision DESC);
    CREATE INDEX IF NOT EXISTS lesson_revisions_course_id_idx ON lesson_revisions((content->>'courseId'), lesson_id);
    DROP INDEX IF EXISTS lessons_course_idx;
    CREATE TABLE IF NOT EXISTS learning_notes (
      user_id UUID NOT NULL,
      target_kind TEXT NOT NULL CHECK (target_kind IN ('lesson', 'vault', 'general')),
      target_id TEXT NOT NULL,
      content TEXT NOT NULL CHECK (char_length(content) <= 4000),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, target_kind, target_id)
    );
    CREATE INDEX IF NOT EXISTS learning_notes_user_updated_idx ON learning_notes(user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS learning_streak_freezes (
      user_id UUID PRIMARY KEY,
      available_count INTEGER NOT NULL DEFAULT 1 CHECK (available_count >= 0 AND available_count <= 10),
      last_used_day TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    `,
  );
  await db.migrate(
    "learning-streak-freezes-idx-001",
    "CREATE INDEX IF NOT EXISTS learning_streak_freezes_updated_idx ON learning_streak_freezes(updated_at DESC);",
  );
  let vaultPublishedSignature: string | undefined;
  let vaultInstallation: Promise<number> | undefined;
  async function ensureVaultLessons() {
    const signature = (
      await db.query<{ id: string }>(
        "SELECT c.id FROM courses c JOIN languages l ON l.code=c.language WHERE c.published AND l.state='published' ORDER BY c.id",
      )
    ).rows
      .map((row) => row.id)
      .join(",");
    if (signature === vaultPublishedSignature) return;
    if (vaultInstallation) {
      await vaultInstallation;
      return ensureVaultLessons();
    }
    vaultInstallation = installVaultLessons(db);
    try {
      await vaultInstallation;
      vaultPublishedSignature = signature;
    } finally {
      vaultInstallation = undefined;
    }
  }
  let checkpointEngine:
    ReturnType<typeof createCourseCheckpointRepository> | undefined;
  async function checkpointRepository() {
    if (checkpointEngine) return checkpointEngine;
    const present =
      checkpointOptions.enabled || (await hasMigration(db, "learning-010"));
    if (!present) return null;
    return (checkpointEngine ??= createCourseCheckpointRepository(db, {
      publicRoot: checkpointOptions.publicRoot,
      issuanceEnabled: checkpointOptions.enabled,
    }));
  }
  async function requireCheckpoints() {
    const engine = await checkpointRepository();
    if (!engine)
      throw new AppError(
        503,
        "CHECKPOINTS_UNAVAILABLE",
        "Chưa thể mở bài kiểm tra cuối khóa. Hãy thử lại sau.",
      );
    return engine;
  }
  await checkpointRepository();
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
    async checkpointIssueReceipt(
      principal: Principal,
      courseId: string,
      requestId: string,
    ) {
      return (await requireCheckpoints()).issueReceipt(
        principal,
        courseId,
        requestId,
      );
    },
    async checkpointEligibility(
      principal: Principal,
      courseId: string,
      mode?: "exam" | "practice",
    ) {
      return (await requireCheckpoints()).eligibility(
        principal,
        courseId,
        mode,
      );
    },
    async issueCheckpoint(
      principal: Principal,
      courseId: string,
      input: IssueCheckpoint,
    ) {
      return (await requireCheckpoints()).issue(principal, courseId, input);
    },
    async checkpointSkillProfile(principal: Principal, courseId: string) {
      return (await requireCheckpoints()).skillProfile(principal, courseId);
    },
    reusePlacementAccess(
      principal: Principal,
      courseId: string,
      attemptId: string,
    ) {
      return reusePlacementAccess(db, principal, courseId, attemptId);
    },
    async checkpointPracticeContext(
      principal: Principal,
      attemptId: string,
      questionId: string,
    ) {
      return (await requireCheckpoints()).practiceContext(
        principal,
        attemptId,
        questionId,
      );
    },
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
    curriculumUpgradePreview(principal: Principal, id: string) {
      return curriculumUpgradePreview(db, principal, id);
    },
    curriculumUpgradeHistory(
      principal: Principal,
      id: string,
      beforeRevision?: number,
    ) {
      return curriculumUpgradeHistory(db, principal, id, beforeRevision);
    },
    upgradeCurriculum(
      principal: Principal,
      id: string,
      command: UpgradeCurriculum,
    ) {
      return upgradeCurriculum(db, principal, id, command);
    },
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
    rollbackCurriculumRelease(
      principal: Principal,
      courseId: string,
      command: RollbackCurriculumRelease,
    ) {
      return rollbackCurriculumRelease(db, principal, courseId, command);
    },
    checkCurriculumRelease(
      principal: Principal,
      courseId: string,
      command: PublishCurriculumRelease,
    ) {
      return checkCurriculumRelease(db, principal, courseId, command);
    },
    publishCurriculumRelease(
      principal: Principal,
      courseId: string,
      command: PublishCurriculumRelease,
    ) {
      return publishCurriculumRelease(db, principal, courseId, command);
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
    async enroll(
      principal: Principal,
      input: { courseId: string; goals: string[] },
    ) {
      const course = await getCourse(input.courseId);
      return db.transaction(async (tx) => {
        const row = (
          await tx.query<EnrollmentRow>(
            `INSERT INTO enrollments(id,user_id,course_id,language,goals,release_id) VALUES ($1,$2,$3,$4,$5,(SELECT release_id FROM curriculum_heads WHERE course_id=$3))
          ON CONFLICT(user_id,course_id) DO UPDATE SET goals=EXCLUDED.goals RETURNING *`,
            [
              randomUUID(),
              principal.userId,
              input.courseId,
              course.language,
              JSON.stringify(input.goals),
            ],
          )
        ).rows[0]!;
        if (
          isZeroStartCourse(input.courseId) &&
          (await hasCourseAccessSchema(tx))
        ) {
          await tx.query(
            `INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision)
             VALUES ($1,$2,$2,NULL,'legacy','zero-start-v1')
             ON CONFLICT(user_id,target_course_id) DO NOTHING`,
            [principal.userId, input.courseId],
          );
        }
        return viewEnrollment(
          await ownedEnrollment(tx, principal.userId, row.course_id),
        );
      });
    },
    async enrollments(principal: Principal) {
      return (
        await readClient.query<EnrollmentRow>(
          `${enrollmentReleaseSelect} WHERE e.user_id=$1 ORDER BY e.created_at`,
          [principal.userId],
        )
      ).rows.map(viewEnrollment);
    },
    async preferences(
      principal: Principal,
      id: string,
      input: {
        explanationLocale?: string;
        showPinyin?: boolean;
        showPhonetics?: boolean;
        goals?: string[];
      },
    ) {
      const row = (
        await db.query<EnrollmentRow>(
          "UPDATE enrollments SET explanation_locale=COALESCE($3,explanation_locale),show_pinyin=COALESCE($4,show_pinyin),goals=COALESCE($5::jsonb,goals),show_phonetics=COALESCE($4,show_phonetics) WHERE id=$1 AND user_id=$2 RETURNING *",
          [
            id,
            principal.userId,
            input.explanationLocale ?? null,
            input.showPhonetics ?? input.showPinyin ?? null,
            input.goals === undefined ? null : JSON.stringify(input.goals),
          ],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "ENROLLMENT_NOT_FOUND",
          "Không tìm thấy khóa đã đăng ký.",
        );
      return viewEnrollment(
        await ownedEnrollment(db, principal.userId, row.course_id),
      );
    },
    async adaptivePreferences(principal: Principal): Promise<{
      onboardingMode: "zero_start" | "standard";
      updatedAt: string | null;
    }> {
      const row = (
        await readClient.query<{ onboarding_mode: string; updated_at: Date }>(
          "SELECT onboarding_mode, updated_at FROM learning_adaptive_preferences WHERE user_id=$1",
          [principal.userId],
        )
      ).rows[0];
      return {
        onboardingMode:
          row?.onboarding_mode === "standard" ? "standard" : "zero_start",
        updatedAt: row?.updated_at
          ? new Date(row.updated_at).toISOString()
          : null,
      };
    },
    async saveAdaptivePreferences(
      principal: Principal,
      input: { onboardingMode: "zero_start" | "standard" },
    ): Promise<{
      onboardingMode: "zero_start" | "standard";
      updatedAt: string;
    }> {
      const row = (
        await db.query<{ onboarding_mode: string; updated_at: Date }>(
          `INSERT INTO learning_adaptive_preferences(user_id, onboarding_mode, updated_at)
           VALUES ($1, $2, now())
           ON CONFLICT (user_id) DO UPDATE
           SET onboarding_mode=EXCLUDED.onboarding_mode, updated_at=now()
           RETURNING onboarding_mode, updated_at`,
          [principal.userId, input.onboardingMode],
        )
      ).rows[0]!;
      return {
        onboardingMode:
          row.onboarding_mode === "standard" ? "standard" : "zero_start",
        updatedAt: new Date(row.updated_at).toISOString(),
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
    activeAttempt,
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
            (id) => !row.content.questions.some((q) => q.id === id),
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
    async studyPlan(principal: Principal) {
      return studyPlan(db, principal.userId, principal.ianaTimezone);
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
    async dashboard(principal: Principal) {
      const hasSrs = await hasMigration(db, "learning-srs-perf-001");
      const [enrollmentRows, activities, calendar, due, dueSrs] = await Promise.all([
        readClient
          .query<EnrollmentRow>(
            `${enrollmentReleaseSelect} WHERE e.user_id=$1 ORDER BY e.created_at`,
            [principal.userId],
          )
          .then((r) => r.rows),
        readClient
          .query<{ count: string }>(
            "SELECT count(*)::text AS count FROM activity_events WHERE user_id=$1",
            [principal.userId],
          )
          .then((r) => r.rows[0]!.count),
        streakCalendar(db, principal),
        readClient
          .query<{ count: string }>(
            "SELECT count(*)::text AS count FROM review_items WHERE user_id=$1 AND due_at<=now()",
            [principal.userId],
          )
          .then((r) => Number(r.rows[0]!.count)),
        hasSrs
          ? readClient
              .query<{ count: string }>(
                "SELECT count(*)::text AS count FROM learning_srs_cards WHERE user_id=$1 AND due_at<=now() AND state='active' AND (buried_until IS NULL OR buried_until<=now())",
                [principal.userId],
              )
              .then((r) => Number(r.rows[0]!.count))
          : Promise.resolve(0),
      ]);
      return {
        enrollments: enrollmentRows.map(viewEnrollment),
        completed: enrollmentRows.reduce(
          (sum, row) => sum + row.completed_lessons.length,
          0,
        ),
        studySessions: Number(activities),
        streak: calendar.streak,
        dueReview: due + dueSrs,
        activeDays: calendar.days,
        streakTimezone: calendar.timezone,
        serverTime: calendar.serverTime,
      };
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
    async languages() {
      return (await db.query("SELECT code, name, state, readiness FROM languages ORDER BY code")).rows;
    },
    async adminCourses() {
      return (
        await db.query(
          "SELECT id,language,content,published FROM courses ORDER BY id",
        )
      ).rows;
    },
    async adminLesson(id: string) {
      const row = (
        await db.query<{ content: ContentLesson }>(
          "SELECT content FROM lessons WHERE id=$1",
          [id],
        )
      ).rows[0];
      if (!row)
        throw new AppError(404, "LESSON_NOT_FOUND", "Không tìm thấy bài học.");
      return row.content;
    },
    async addCourse(principal: Principal, course: Course) {
      return db.transaction(async (tx) => {
        if (
          !(
            await tx.query("SELECT code FROM languages WHERE code=$1", [
              course.language,
            ])
          ).rows.length
        )
          throw new AppError(
            404,
            "LANGUAGE_NOT_FOUND",
            "Hãy thêm ngôn ngữ trước.",
          );
        const inserted = await tx.query(
          "INSERT INTO courses(id,language,content,published) VALUES($1,$2,$3,false) ON CONFLICT(id) DO NOTHING RETURNING id",
          [course.id, course.language, JSON.stringify(course)],
        );
        if (!inserted.rows.length)
          throw new AppError(409, "COURSE_EXISTS", "Mã khóa học đã tồn tại.");
        await tx.query(
          "INSERT INTO content_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, "course.create", course.id],
        );
        return course;
      });
    },
    async saveLesson(
      principal: Principal,
      id: string,
      expectedVersion: number,
      lesson: ContentLesson,
    ) {
      if (lesson.id !== id)
        throw new AppError(400, "ID_MISMATCH", "Mã bài không khớp.");
      if (
        lesson.unit &&
        !validPhoneticAnnotations(lesson.unit, lesson.audioLocale)
      )
        throw new AppError(
          400,
          "INVALID_PHONETIC_ANNOTATION",
          "Phiên âm không khớp văn bản, vị trí từ hoặc phiên bản nguồn.",
        );
      if (lesson.unit && !validWritingTasks(lesson.unit.tasks))
        throw new AppError(
          400,
          "INVALID_WRITING_TASK",
          "Kiểm tra bậc luyện viết, mẫu chữ, tính tùy chọn và mã nhiệm vụ.",
        );
      if (
        new Set(lesson.questions.map((q) => q.id)).size !==
        lesson.questions.length
      )
        throw new AppError(400, "DUPLICATE_QUESTION", "Mã câu hỏi bị trùng.");
      for (const question of lesson.questions)
        if (
          question.type === "choice" &&
          !question.options?.includes(question.answer)
        )
          throw new AppError(
            400,
            "INVALID_ANSWER",
            "Đáp án phải thuộc lựa chọn.",
          );
      return db.transaction(async (tx) => {
        const course = (
          await tx.query("SELECT id FROM courses WHERE id=$1 FOR UPDATE", [
            lesson.courseId,
          ])
        ).rows[0];
        if (!course)
          throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa.");
        const qIds = lesson.questions.map((q) => q.id);
        const dupRow = qIds.length
          ? (
              await tx.query<{ exists: boolean }>(
                `SELECT (
                   EXISTS(
                     SELECT 1 FROM lessons l
                     CROSS JOIN LATERAL jsonb_array_elements(l.content->'questions') q
                     WHERE l.course_id=$1 AND l.id<>$2 AND (q->>'id')=ANY($3::text[])
                   )
                   OR EXISTS(
                     SELECT 1 FROM lesson_revisions r
                     CROSS JOIN LATERAL jsonb_array_elements(r.content->'questions') q
                     WHERE r.content->>'courseId'=$1 AND r.lesson_id<>$2 AND (q->>'id')=ANY($3::text[])
                   )
                 ) AS exists`,
                [lesson.courseId, id, qIds],
              )
            ).rows[0]
          : undefined;
        if (dupRow?.exists)
          throw new AppError(
            409,
            "DUPLICATE_QUESTION",
            "Mã câu hỏi phải duy nhất trong khóa học.",
          );
        const previous = (
          await tx.query<{
            version: number;
            course_id: string;
            content: ContentLesson;
          }>(
            "SELECT version,course_id,content FROM lessons WHERE id=$1 FOR UPDATE",
            [id],
          )
        ).rows[0];
        if ((previous?.version ?? 0) !== expectedVersion)
          throw new AppError(
            409,
            "VERSION_CONFLICT",
            "Bài đã được sửa. Hãy tải phiên bản mới.",
          );
        if (previous && previous.course_id !== lesson.courseId)
          throw new AppError(
            409,
            "COURSE_IMMUTABLE",
            "Không chuyển bài sang khóa khác.",
          );
        const content = { ...lesson, version: expectedVersion + 1 };
        if (previous)
          await tx.query(
            "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
            [id, previous.version, JSON.stringify(previous.content)],
          );
        await tx.query(
          "INSERT INTO lesson_revisions(lesson_id,version,content,actor) VALUES($1,$2,$3,$4)",
          [id, content.version, JSON.stringify(content), principal.userId],
        );
        await tx.query(
          "INSERT INTO lessons(id,course_id,version,content) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO UPDATE SET version=EXCLUDED.version,content=EXCLUDED.content",
          [id, lesson.courseId, content.version, JSON.stringify(content)],
        );
        await tx.query(
          "INSERT INTO content_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
          [
            randomUUID(),
            principal.userId,
            "lesson.revise",
            `${id}:${content.version}`,
          ],
        );
        return content;
      });
    },
    async readiness(
      principal: Principal,
      code: string,
      readiness: {
        curriculum: boolean;
        translations: boolean;
        audio: boolean;
        assessment: boolean;
        evidence: string;
      },
    ) {
      return db.transaction(async (tx) => {
        const row = (
          await tx.query(
            "UPDATE languages SET readiness=$2 WHERE code=$1 RETURNING code",
            [code, JSON.stringify(readiness)],
          )
        ).rows[0];
        if (!row)
          throw new AppError(
            404,
            "LANGUAGE_NOT_FOUND",
            "Không tìm thấy ngôn ngữ.",
          );
        await tx.query(
          "INSERT INTO content_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, "language.review", code],
        );
        return { code, readiness };
      });
    },
    async addLanguage(
      principal: Principal,
      input: { code: string; name: string },
    ) {
      return db.transaction(async (tx) => {
        try {
          await tx.query(
            "INSERT INTO languages(code,name,state) VALUES ($1,$2,'draft')",
            [input.code, input.name],
          );
        } catch (error) {
          if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "23505"
          )
            throw new AppError(
              409,
              "LANGUAGE_EXISTS",
              "Ngôn ngữ này đã tồn tại.",
            );
          throw error;
        }
        await tx.query(
          "INSERT INTO content_audit(id,actor,action,resource) VALUES ($1,$2,$3,$4)",
          [randomUUID(), principal.userId, "language.create", input.code],
        );
        return { code: input.code, name: input.name, state: "draft" };
      });
    },
    async publishLanguage(principal: Principal, code: string) {
      return db.transaction(async (tx) => {
        const language = (
          await tx.query<{ readiness: Record<string, unknown> }>(
            "SELECT readiness FROM languages WHERE code=$1 FOR UPDATE",
            [code],
          )
        ).rows[0];
        if (!language)
          throw new AppError(
            404,
            "LANGUAGE_NOT_FOUND",
            "Không tìm thấy ngôn ngữ.",
          );
        const rows = (
          await tx.query<{ content: Course; count: string }>(
            "SELECT c.content,count(s.id)::text AS count FROM courses c LEFT JOIN lessons s ON s.course_id=c.id WHERE c.language=$1 GROUP BY c.id,c.content",
            [code],
          )
        ).rows;
        if (
          !rows.length ||
          rows.some((r) => Number(r.count) < r.content.lessonCount) ||
          !["curriculum", "translations", "audio", "assessment"].every(
            (key) => language.readiness[key] === true,
          ) ||
          typeof language.readiness.evidence !== "string" ||
          language.readiness.evidence.length < 20
        )
          throw new AppError(
            409,
            "LANGUAGE_INCOMPLETE",
            "Cần đủ bài học và hồ sơ duyệt giáo trình, bản dịch, audio, chấm.",
          );
        await tx.query(
          "SELECT id FROM courses WHERE language=$1 ORDER BY id FOR UPDATE",
          [code],
        );
        const releases = (
          await tx.query<{
            content:
              | import("../../packages/contracts/curriculum-release.js").CurriculumRelease
              | null;
          }>(
            `SELECT r.content FROM courses c LEFT JOIN curriculum_heads h ON h.course_id=c.id
           LEFT JOIN curriculum_releases r ON r.id=h.release_id AND r.sealed WHERE c.language=$1`,
            [code],
          )
        ).rows;
        if (
          releases.some(
            (r) =>
              r.content?.validationPolicy !== "curriculum-v1" ||
              r.content.requiredLessonIds.length < 20,
          )
        )
          throw new AppError(
            409,
            "CURRICULUM_RELEASE_REQUIRED",
            "Mỗi khóa cần một giáo trình đã kiểm chứng với ít nhất 20 bài bắt buộc.",
          );
        await tx.query("UPDATE languages SET state='published' WHERE code=$1", [
          code,
        ]);
        await tx.query("UPDATE courses SET published=true WHERE language=$1", [
          code,
        ]);
        await tx.query(
          "INSERT INTO content_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, "language.publish", code],
        );
        return { code, state: "published" };
      });
    },
    lessonSearchCacheStats() {
      return lessonSearchCache.stats();
    },
    async eraseUserData(userId: string) {
      return db.transaction(async (tx) => {
        const hasTable = async (tableName: string) =>
          Boolean(
            (await tx.query<{ name: string | null }>("SELECT to_regclass($1) AS name", [tableName]))
              .rows[0]?.name,
          );
        if (await hasTable("exam_observation_events")) {
          await tx.query("DELETE FROM exam_observation_events WHERE user_id=$1", [userId]);
        }
        if (await hasTable("exam_observation_epochs")) {
          await tx.query("DELETE FROM exam_observation_epochs WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_srs_review_log")) {
          await tx.query("DELETE FROM learning_srs_review_log WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_srs_cards")) {
          await tx.query("DELETE FROM learning_srs_cards WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_srs_commands")) {
          await tx.query("DELETE FROM learning_srs_commands WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_srs_accounts")) {
          await tx.query("DELETE FROM learning_srs_accounts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_fsrs_profiles")) {
          await tx.query("DELETE FROM learning_fsrs_profiles WHERE user_id=$1", [userId]);
        }
        if (await hasTable("pet_activity_receipts")) {
          await tx.query("DELETE FROM pet_activity_receipts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("pet_commands")) {
          await tx.query("DELETE FROM pet_commands WHERE user_id=$1", [userId]);
        }
        if (await hasTable("pet_mission_progress")) {
          await tx.query("DELETE FROM pet_mission_progress WHERE user_id=$1", [userId]);
        }
        if (await hasTable("pet_food_inventory")) {
          await tx.query("DELETE FROM pet_food_inventory WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learner_pet_collection")) {
          await tx.query("DELETE FROM learner_pet_collection WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learner_pets")) {
          await tx.query("DELETE FROM learner_pets WHERE user_id=$1", [userId]);
        }
        if (await hasTable("study_share_cards")) {
          await tx.query("DELETE FROM study_share_cards WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_work_feedback")) {
          await tx.query("DELETE FROM learning_work_feedback WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_work_commands")) {
          await tx.query("DELETE FROM learning_work_commands WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_work")) {
          await tx.query("DELETE FROM learning_work WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_work_accounts")) {
          await tx.query("DELETE FROM learning_work_accounts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_clinic_resolutions")) {
          await tx.query("DELETE FROM learning_clinic_resolutions WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_clinic_accounts")) {
          await tx.query("DELETE FROM learning_clinic_accounts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_streak_events")) {
          await tx.query("DELETE FROM learning_streak_events WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_streak_freezes")) {
          await tx.query("DELETE FROM learning_streak_freezes WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_streak_accounts")) {
          await tx.query("DELETE FROM learning_streak_accounts WHERE user_id=$1", [userId]);
        }
        await tx.query("DELETE FROM daily_credits WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM activity_events WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM learner_timezones WHERE user_id=$1", [userId]);
        if (await hasTable("learning_notes")) {
          await tx.query("DELETE FROM learning_notes WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_onboarding_profiles")) {
          await tx.query("DELETE FROM learning_onboarding_profiles WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_adaptive_preferences")) {
          await tx.query("DELETE FROM learning_adaptive_preferences WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_concept_mastery")) {
          await tx.query("DELETE FROM learning_concept_mastery WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_skill_signals")) {
          await tx.query("DELETE FROM learning_skill_signals WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_recommender_events")) {
          await tx.query("DELETE FROM learning_recommender_events WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_recommender_policy")) {
          await tx.query("DELETE FROM learning_recommender_policy WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_vault_progress")) {
          await tx.query("DELETE FROM learning_vault_progress WHERE user_id=$1", [userId]);
        }
        if (await hasTable("vault_lesson_completions")) {
          await tx.query("DELETE FROM vault_lesson_completions WHERE user_id=$1", [userId]);
        }
        if (await hasTable("content_quality_user_reports")) {
          await tx.query("DELETE FROM content_quality_user_reports WHERE user_id=$1", [userId]);
        }
        await tx.query("DELETE FROM review_items WHERE user_id=$1", [userId]);
        if (await hasTable("learning_mock_stage_commands")) {
          await tx.query(
            "DELETE FROM learning_mock_stage_commands WHERE attempt_id IN (SELECT id FROM learning_mock_attempts WHERE user_id=$1)",
            [userId],
          );
        }
        if (await hasTable("learning_mock_issue_commands")) {
          await tx.query("DELETE FROM learning_mock_issue_commands WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_mock_progress")) {
          await tx.query(
            "DELETE FROM learning_mock_progress WHERE attempt_id IN (SELECT id FROM learning_mock_attempts WHERE user_id=$1)",
            [userId],
          );
        }
        if (await hasTable("learning_mock_attempts")) {
          await tx.query("DELETE FROM learning_mock_attempts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_placement_evidence_commands")) {
          await tx.query("DELETE FROM learning_placement_evidence_commands WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_placement_evidence")) {
          await tx.query("DELETE FROM learning_placement_evidence WHERE user_id=$1", [userId]);
        }
        if (await hasTable("learning_exam_devtools_flags")) {
          await tx.query("DELETE FROM learning_exam_devtools_flags WHERE user_id=$1", [userId]);
        }
        if (await hasTable("api_idempotency_keys")) {
          await tx.query("DELETE FROM api_idempotency_keys WHERE user_id=$1::text", [userId]);
        }
        if (await hasTable("checkpoint_issue_receipts")) {
          await tx.query(
            "DELETE FROM learning_results WHERE user_id=$1 AND attempt_id NOT IN (SELECT id FROM learning_attempts WHERE user_id=$1 AND scope='course-checkpoint')",
            [userId],
          );
          await tx.query(
            "DELETE FROM learning_attempts WHERE user_id=$1 AND scope<>'course-checkpoint' AND id NOT IN (SELECT attempt_id FROM checkpoint_issue_receipts WHERE user_id=$1) AND id NOT IN (SELECT source_attempt_id FROM course_access_grants WHERE user_id=$1 AND source_attempt_id IS NOT NULL) AND id NOT IN (SELECT attempt_id FROM checkpoint_skill_evidence WHERE user_id=$1)",
            [userId],
          );
        } else {
          await tx.query("DELETE FROM learning_results WHERE user_id=$1", [userId]);
          await tx.query("DELETE FROM learning_attempts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("curriculum_upgrades")) {
          await tx.query(
            "DELETE FROM enrollments WHERE user_id=$1 AND id NOT IN (SELECT enrollment_id FROM curriculum_upgrades WHERE user_id=$1)",
            [userId],
          );
        } else {
          await tx.query("DELETE FROM enrollments WHERE user_id=$1", [userId]);
        }
        return { erased: true, userId };
      });
    },
  };
}
