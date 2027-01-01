import { stat } from "node:fs/promises";
import {
  computeMigrationChecksum,
  isSkipStartupMigrations,
  readSchemaMigrationChecksum,
  verifySkipStartupMigrations,
  writeSchemaMigrationSentinel,
  type Database,
} from "../../../packages/runtime/database.js";
import {
  courses,
  lessons,
  zeroStartCourses,
  annotatedZeroStartLessons,
  vietnameseCourses,
  annotatedVietnameseLessons,
} from "../content.js";
import { seededLessonRevisions } from "../curriculum/seed-revisions.js";
import {
  migrateCurriculumReleases,
  preserveExistingCurricula,
} from "../curriculum-releases.js";
import { migrateCurriculumUpgrades } from "../curriculum-upgrades.js";
import { migratePlacementIntegrity } from "../placement-integrity.js";
import { migratePlacementEvidence } from "../placement-evidence.js";
import { installVaultLessons } from "../vault-lessons.js";
import { migrateStreaks } from "../streak.js";
import { migratePet } from "../pet.js";

const LEARNING_BOOT_SENTINEL_VERSION = "learning-boot-sentinel-v1";
const LEARNING_BOOT_SCHEMA_TAG = "learning-boot-v2";
const VAULT_LESSONS_URL = new URL("../../../data/vault/lessons.json", import.meta.url);

let cachedBaseSeedHash: string | undefined;

function getBaseSeedHash(): string {
  if (!cachedBaseSeedHash) {
    cachedBaseSeedHash = computeMigrationChecksum(
      JSON.stringify({
        schema: LEARNING_BOOT_SCHEMA_TAG,
        courses,
        lessons,
        zeroStartCourses,
        vietnameseCourses,
        annotatedZeroStartLessons,
        annotatedVietnameseLessons,
        seededLessonRevisions,
      }),
    );
  }
  return cachedBaseSeedHash;
}

async function learningBootstrapChecksum(zeroStartEnabled: boolean): Promise<string> {
  let vaultSig = "absent";
  try {
    const info = await stat(VAULT_LESSONS_URL);
    vaultSig = `${info.size}:${Math.trunc(info.mtimeMs)}`;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== "ENOENT") {
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "vault_lessons_stat_failed",
          code: code ?? null,
          errorName: err instanceof Error ? err.name : "UnknownError",
        }),
      );
    }
  }
  return computeMigrationChecksum(
    `${getBaseSeedHash()}:${zeroStartEnabled ? "1" : "0"}:${vaultSig}`,
  );
}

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

async function applySeededLessonRevisions(tx: Pick<Database, "query">) {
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
}

export async function migrateLearningCore(
  db: Database,
  zeroStartOptions: { enabled: boolean },
) {
  if (isSkipStartupMigrations(db)) {
    await verifySkipStartupMigrations(db, [
      "learning-001",
      "learning-streak-freezes-idx-001",
    ]);
    return;
  }
  const bootFingerprint = await learningBootstrapChecksum(zeroStartOptions.enabled);
  const recordedSentinel = await readSchemaMigrationChecksum(
    db,
    LEARNING_BOOT_SENTINEL_VERSION,
  );
  if (recordedSentinel === bootFingerprint) {
    await db.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content) SELECT l.id,l.version,l.content FROM lessons l WHERE NOT EXISTS (SELECT 1 FROM lesson_revisions r WHERE r.lesson_id=l.id AND r.version=l.version) ON CONFLICT(lesson_id,version) DO NOTHING",
    );
    if (seededLessonRevisions.length > 0) {
      const pending = await db.query(
        `SELECT 1 FROM lessons l
         JOIN UNNEST($1::text[], $2::integer[]) AS s(id, version) ON s.id=l.id AND s.version=l.version
         WHERE NOT EXISTS (SELECT 1 FROM lesson_revisions later WHERE later.lesson_id=l.id AND later.version>l.version)
         LIMIT 1`,
        [
          seededLessonRevisions.map((item) => item.before.id),
          seededLessonRevisions.map((item) => item.before.version),
        ],
      );
      if (pending.rows.length > 0) {
        await db.transaction(applySeededLessonRevisions);
      }
    }
    return;
  }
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
    if (courses.length > 0) {
      await tx.query(
        `INSERT INTO courses(id,language,content,published)
         SELECT c.id, c.language, c.content::jsonb, false
         FROM UNNEST($1::text[], $2::text[], $3::text[]) AS c(id, language, content)
         ON CONFLICT(id) DO NOTHING`,
        [
          courses.map((course) => course.id),
          courses.map((course) => course.language),
          courses.map((course) => JSON.stringify(course)),
        ],
      );
    }
    if (lessons.length > 0) {
      await tx.query(
        `INSERT INTO lessons(id,course_id,version,content)
         SELECT l.id, l.course_id, l.version, l.content::jsonb
         FROM UNNEST($1::text[], $2::text[], $3::integer[], $4::text[]) AS l(id, course_id, version, content)
         ON CONFLICT(id) DO NOTHING`,
        [
          lessons.map((lesson) => lesson.id),
          lessons.map((lesson) => lesson.courseId),
          lessons.map((lesson) => lesson.version),
          lessons.map((lesson) => JSON.stringify(lesson)),
        ],
      );
    }
    await tx.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content) SELECT id,version,content FROM lessons ON CONFLICT(lesson_id,version) DO NOTHING",
    );
    await applySeededLessonRevisions(tx);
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
  await db.migrate(
    "learning-user-docs-001",
    `
    CREATE TABLE IF NOT EXISTS user_study_documents (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL,
      title TEXT NOT NULL,
      source_format TEXT NOT NULL CHECK (source_format IN ('txt','md','pdf','docx','paste')),
      source_filename TEXT,
      language TEXT NOT NULL CHECK (language IN ('en','zh')),
      char_count INTEGER NOT NULL CHECK (char_count > 0 AND char_count <= 120000),
      cleaned_text TEXT NOT NULL,
      sections JSONB NOT NULL DEFAULT '[]',
      vocabulary JSONB NOT NULL DEFAULT '[]',
      quiz_questions JSONB NOT NULL DEFAULT '[]',
      writing_pack JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS user_study_documents_user_created_idx ON user_study_documents(user_id, created_at DESC, id DESC);
    CREATE TABLE IF NOT EXISTS user_study_doc_attempts (
      id UUID PRIMARY KEY,
      doc_id UUID NOT NULL REFERENCES user_study_documents(id) ON DELETE CASCADE,
      user_id UUID NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('quiz','dictation','summary')),
      score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
      submission JSONB NOT NULL DEFAULT '{}',
      feedback JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS user_study_doc_attempts_doc_user_idx ON user_study_doc_attempts(doc_id, user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS user_study_doc_attempts_user_created_idx ON user_study_doc_attempts(user_id, created_at DESC);
    `,
  );
  await writeSchemaMigrationSentinel(
    db,
    LEARNING_BOOT_SENTINEL_VERSION,
    bootFingerprint,
  );
}
