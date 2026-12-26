import { randomUUID } from "node:crypto";
import { enrollmentReleaseSelect } from "./curriculum-releases.js";
import {
  curriculumUpgradePreview,
  curriculumUpgradeHistory,
  upgradeCurriculum,
} from "./curriculum-upgrades.js";
import type {
  CurriculumRelease,
  PublishCurriculumRelease,
  RollbackCurriculumRelease,
  UpgradeCurriculum,
} from "../../packages/contracts/curriculum-release.js";
import {
  publishCurriculumRelease,
  checkCurriculumRelease,
  rollbackCurriculumRelease,
} from "./curriculum-publication.js";
import { hasMigration, readClientOf, type Database } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { BoundedLruCache } from "../../packages/runtime/runtime-safety.js";
import type { Course, Enrollment } from "../../packages/contracts/index.js";
import type { ContentLesson } from "./content.js";
import { studyPlan } from "./study-plan.js";
import { validWritingTasks } from "../../packages/contracts/learning-unit.js";
import { validPhoneticAnnotations } from "./phonetics.js";
import { ownedEnrollment, type EnrollmentRow } from "./enrollment-state.js";
import { createCourseCheckpointRepository } from "./checkpoint-repository.js";
import {
  hasCourseAccessSchema,
  isZeroStartCourse,
  reusePlacementAccess,
} from "./course-access.js";
import type { IssueCheckpoint } from "../../packages/contracts/course-checkpoint.js";
import { installVaultLessons } from "./vault-lessons.js";
import { streakCalendar } from "./streak.js";
import { installZeroStartCourses, migrateLearningCore } from "./repo/migrations.js";
import {
  createCatalogReadHandlers,
  LESSON_SEARCH_CACHE_TTL_MS,
  MAX_LESSON_SEARCH_CACHE,
  type LessonSearchCacheEntry,
} from "./repo/catalog-read.js";
import { createAttemptHandlers } from "./repo/attempts.js";
import { eraseLearningUserData } from "./repo/erasure.js";

export { installZeroStartCourses };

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

  await migrateLearningCore(db, zeroStartOptions);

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

  const catalogRead = createCatalogReadHandlers({
    db,
    readClient,
    lessonSearchCache,
    ensureVaultLessons,
    checkpointRepository,
  });

  const attempts = createAttemptHandlers({
    db,
    readClient,
    placementOptions,
    checkpointRepository,
    requireCheckpoints,
    getCourse: catalogRead.getCourse,
    getLesson: catalogRead.getLesson,
  });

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
    placementAnswerReview: attempts.placementAnswerReview,
    attempt: attempts.attempt,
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
    curriculumReleases: catalogRead.curriculumReleases,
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
    catalog: catalogRead.catalog,
    course: catalogRead.course,
    sampleLesson: catalogRead.sampleLesson,
    searchLessons: catalogRead.searchLessons,
    lesson: catalogRead.lesson,
    supplementalLessons: catalogRead.supplementalLessons,
    ownedLessonVersion: catalogRead.ownedLessonVersion,
    lessonContext: catalogRead.lessonContext,
    async enroll(
      principal: Principal,
      input: { courseId: string; goals: string[] },
    ) {
      const course = await catalogRead.getCourse(input.courseId);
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
          enrollmentReleaseSelect + " WHERE e.user_id=$1 ORDER BY e.created_at",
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
    issue: attempts.issue,
    placementPreparation: attempts.placementPreparation,
    issuePlacement: attempts.issuePlacement,
    activeAttempt: attempts.activeAttempt,
    savePlacementAnswers: attempts.savePlacementAnswers,
    submit: attempts.submit,
    async studyPlan(principal: Principal) {
      return studyPlan(db, principal.userId, principal.ianaTimezone);
    },
    review: attempts.review,
    history: attempts.history,
    async dashboard(principal: Principal) {
      const hasSrs = await hasMigration(db, "learning-srs-perf-001");
      const [enrollmentRows, activities, calendar, due, dueSrs] = await Promise.all([
        readClient
          .query<EnrollmentRow>(
            enrollmentReleaseSelect + " WHERE e.user_id=$1 ORDER BY e.created_at",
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
    activeExam: attempts.activeExam,
    abandonPlacement: attempts.abandonPlacement,
    cancelAttempt: attempts.cancelAttempt,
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
          await tx.query<{ content: CurriculumRelease | null }>(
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
    eraseUserData(userId: string) {
      return eraseLearningUserData(db, userId);
    },
  };
}
