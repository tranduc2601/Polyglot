import { createHash, randomUUID } from "node:crypto";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { lockCourseLifecycle } from "./enrollment-state.js";
import type {
  CurriculumRelease,
  CurriculumUpgradePreview,
  CurriculumUpgradeReceipt,
  UpgradeCurriculum,
  CurriculumUpgradeHistory,
} from "../../packages/contracts/curriculum-release.js";

interface Owned {
  id: string;
  course_id: string;
  release_id: string;
  curriculum_revision: number;
  completed_lessons: string[];
}

export async function migrateCurriculumUpgrades(db: Database) {
  await db.migrate(
    "learning-009",
    `
    ALTER TABLE enrollments ADD COLUMN curriculum_revision INTEGER NOT NULL DEFAULT 1 CHECK(curriculum_revision>0);
    CREATE TABLE curriculum_upgrades (
      id UUID PRIMARY KEY, user_id UUID NOT NULL, enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
      request_id UUID NOT NULL, payload_hash TEXT NOT NULL,
      from_release_id UUID NOT NULL REFERENCES curriculum_releases(id), to_release_id UUID NOT NULL REFERENCES curriculum_releases(id),
      before_revision INTEGER NOT NULL, after_revision INTEGER NOT NULL,
      from_completed JSONB NOT NULL, result JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE(user_id,request_id), UNIQUE(enrollment_id,before_revision)
    );
    CREATE INDEX curriculum_upgrades_owner_idx ON curriculum_upgrades(user_id,enrollment_id,created_at DESC,id);
    CREATE FUNCTION protect_curriculum_upgrade() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP='DELETE' AND NOT EXISTS(SELECT 1 FROM enrollments WHERE id=OLD.enrollment_id) THEN RETURN OLD; END IF;
      RAISE EXCEPTION 'Curriculum upgrade history is immutable';
    END $$;
    CREATE TRIGGER immutable_curriculum_upgrade BEFORE UPDATE OR DELETE ON curriculum_upgrades
      FOR EACH ROW EXECUTE FUNCTION protect_curriculum_upgrade();
  `,
  );
}

async function owned(
  client: SqlClient,
  principal: Principal,
  id: string,
  lock = false,
) {
  const row = (
    await client.query<Owned>(
      `SELECT id,course_id,release_id,curriculum_revision,completed_lessons
    FROM enrollments WHERE id=$1 AND user_id=$2${lock ? " FOR UPDATE" : ""}`,
      [id, principal.userId],
    )
  ).rows[0];
  if (!row)
    throw new AppError(
      404,
      "ENROLLMENT_NOT_FOUND",
      "Không tìm thấy khóa đã đăng ký.",
    );
  return row;
}

async function preview(
  client: SqlClient,
  principal: Principal,
  e: Owned,
  lockHead = false,
): Promise<CurriculumUpgradePreview> {
  const current = (
    await client.query<{ content: CurriculumRelease }>(
      "SELECT content FROM curriculum_releases WHERE id=$1 AND sealed",
      [e.release_id],
    )
  ).rows[0];
  if (!current)
    throw new AppError(
      409,
      "ENROLLMENT_RELEASE_CONFLICT",
      "Chưa thể xác định phiên bản giáo trình đã đăng ký.",
    );
  const head = (
    await client.query<{ content: CurriculumRelease }>(
      `
    SELECT r.content FROM curriculum_heads h JOIN curriculum_releases r ON r.id=h.release_id AND r.sealed
    JOIN courses c ON c.id=h.course_id JOIN languages l ON l.code=c.language
    WHERE h.course_id=$1 AND c.published AND l.state='published'${lockHead ? " FOR SHARE OF h" : ""}`,
      [e.course_id],
    )
  ).rows[0];
  const target =
    head &&
    head.content.revision > current.content.revision &&
    head.content.validationPolicy === "curriculum-v1"
      ? head.content
      : null;
  const active = (
    await client.query<{
      id: string;
      lesson_id: string | null;
      checkpoint_kind: string | null;
      mode: string;
      expires_at: Date;
    }>(
      `
    SELECT id,lesson_id,mode,expires_at,content->>'kind' AS checkpoint_kind FROM learning_attempts WHERE user_id=$1 AND course_id=$2
    AND submitted_at IS NULL AND cancelled_at IS NULL AND expires_at>now() ORDER BY created_at DESC,id LIMIT 20`,
      [principal.userId, e.course_id],
    )
  ).rows;
  const clock = (await client.query<{ now: Date }>("SELECT now() AS now"))
    .rows[0]!.now;
  let carried: string[] = [],
    needsReview: string[] = [],
    added: string[] = [],
    retired: string[] = [];
  if (target) {
    const unchanged = (
      await client.query<{ lesson_id: string }>(
        `
      SELECT a.lesson_id FROM curriculum_release_lessons a JOIN curriculum_release_lessons b ON b.lesson_id=a.lesson_id
      JOIN lesson_revisions x ON x.lesson_id=a.lesson_id AND x.version=a.lesson_version
      JOIN lesson_revisions y ON y.lesson_id=b.lesson_id AND y.version=b.lesson_version
      WHERE a.release_id=$1 AND b.release_id=$2
      AND x.content-'id'-'courseId'-'title'-'position'-'minutes'-'version'-'provenance'
        = y.content-'id'-'courseId'-'title'-'position'-'minutes'-'version'-'provenance'`,
        [e.release_id, target.id],
      )
    ).rows;
    const same = new Set(unchanged.map((r) => r.lesson_id));
    const selected = new Set([
      ...target.requiredLessonIds,
      ...target.optionalLessonIds,
    ]);
    carried = e.completed_lessons.filter((id) => same.has(id));
    needsReview = e.completed_lessons.filter(
      (id) => selected.has(id) && !same.has(id),
    );
    const oldRequired = new Set(current.content.requiredLessonIds);
    added = target.requiredLessonIds.filter((id) => !oldRequired.has(id));
    retired = [
      ...current.content.requiredLessonIds,
      ...current.content.optionalLessonIds,
    ].filter((id) => !selected.has(id));
  }
  return {
    enrollmentId: e.id,
    enrollmentRevision: e.curriculum_revision,
    currentRelease: current.content,
    targetRelease: target,
    carriedCompletedLessonIds: carried,
    needsReviewLessonIds: needsReview,
    newRequiredLessonIds: added,
    retiredLessonIds: retired,
    activeAttempts: active.map((a) => ({
      id: a.id,
      ...(a.checkpoint_kind === "course-checkpoint"
        ? { scope: "course-checkpoint" as const, courseId: e.course_id }
        : {
            lessonId: a.lesson_id!,
            scope:
              a.mode === "placement"
                ? ("placement" as const)
                : ("lesson" as const),
          }),
      mode: a.mode,
      expiresAt: new Date(a.expires_at).toISOString(),
    })),
    canUpgrade: !!target && !active.length,
    reason: target
      ? active.length
        ? "active-attempt"
        : null
      : !head
        ? "unavailable"
        : head.content.revision < current.content.revision
          ? "rollback"
          : "current",
    serverTime: new Date(clock).toISOString(),
  };
}

export async function curriculumUpgradePreview(
  db: Database,
  principal: Principal,
  enrollmentId: string,
) {
  return db.transaction(async (tx) =>
    preview(tx, principal, await owned(tx, principal, enrollmentId)),
  );
}

export async function curriculumUpgradeHistory(
  db: Database,
  principal: Principal,
  enrollmentId: string,
  beforeRevision?: number,
): Promise<CurriculumUpgradeHistory> {
  await owned(db, principal, enrollmentId);
  const rows = (
    await db.query<{
      id: string;
      after_revision: number;
      from_release_id: string;
      to_release_id: string;
      from_revision: number;
      to_revision: number;
      from_required_count: number;
      from_completed_count: number;
      carried_count: number;
      created_at: Date;
    }>(
      `
    SELECT u.id,u.after_revision,u.from_release_id,u.to_release_id,a.revision AS from_revision,b.revision AS to_revision,
      jsonb_array_length(a.content->'requiredLessonIds') AS from_required_count,
      (SELECT count(*)::integer FROM jsonb_array_elements_text(a.content->'requiredLessonIds') ids(id) WHERE u.from_completed ? ids.id) AS from_completed_count,
      (SELECT count(*)::integer FROM jsonb_array_elements_text(b.content->'requiredLessonIds') ids(id) WHERE u.result->'carriedCompletedLessonIds' ? ids.id) AS carried_count,
      u.created_at
    FROM curriculum_upgrades u JOIN curriculum_releases a ON a.id=u.from_release_id
    JOIN curriculum_releases b ON b.id=u.to_release_id
    WHERE u.user_id=$1 AND u.enrollment_id=$2 AND ($3::integer IS NULL OR u.after_revision<$3::integer)
    ORDER BY u.after_revision DESC LIMIT 21`,
      [principal.userId, enrollmentId, beforeRevision ?? null],
    )
  ).rows;
  const page = rows.slice(0, 20);
  return {
    items: page.map((r) => ({
      id: r.id,
      enrollmentRevision: r.after_revision,
      fromReleaseId: r.from_release_id,
      toReleaseId: r.to_release_id,
      fromRevision: r.from_revision,
      toRevision: r.to_revision,
      fromRequiredCount: r.from_required_count,
      fromCompletedRequiredCount: r.from_completed_count,
      carriedRequiredCount: r.carried_count,
      createdAt: new Date(r.created_at).toISOString(),
    })),
    nextBeforeRevision: rows.length > 20 ? page.at(-1)!.after_revision : null,
  };
}

export async function upgradeCurriculum(
  db: Database,
  principal: Principal,
  enrollmentId: string,
  command: UpgradeCurriculum,
): Promise<CurriculumUpgradeReceipt> {
  const hash = createHash("sha256")
    .update(
      JSON.stringify({
        enrollmentId,
        fromReleaseId: command.fromReleaseId,
        targetReleaseId: command.targetReleaseId,
        expectedEnrollmentRevision: command.expectedEnrollmentRevision,
      }),
    )
    .digest("hex");
  return db.transaction(async (tx) => {
    if (db.mode === "postgres")
      await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        `curriculum-upgrade:${principal.userId}`,
      ]);
    await owned(tx, principal, enrollmentId);
    const previous = (
      await tx.query<{
        payload_hash: string;
        result: CurriculumUpgradeReceipt;
      }>(
        "SELECT payload_hash,result FROM curriculum_upgrades WHERE user_id=$1 AND request_id=$2",
        [principal.userId, command.requestId],
      )
    ).rows[0];
    if (previous) {
      if (previous.payload_hash !== hash)
        throw new AppError(
          409,
          "UPGRADE_REPLAY_MISMATCH",
          "Yêu cầu nâng cấp đã đổi nội dung.",
        );
      return previous.result;
    }
    const initial = await owned(tx, principal, enrollmentId);
    await lockCourseLifecycle(tx, db.mode, principal.userId, initial.course_id);
    // Match submission's attempt-before-enrollment lock order; issuing holds only the enrollment.
    await tx.query(
      `SELECT id FROM learning_attempts WHERE user_id=$1 AND course_id=$2
      AND submitted_at IS NULL AND cancelled_at IS NULL ORDER BY id FOR UPDATE`,
      [principal.userId, initial.course_id],
    );
    const enrollment = await owned(tx, principal, enrollmentId, true);
    if (
      enrollment.curriculum_revision !== command.expectedEnrollmentRevision ||
      enrollment.release_id !== command.fromReleaseId
    )
      throw new AppError(
        409,
        "ENROLLMENT_RELEASE_CONFLICT",
        "Giáo trình của tài khoản đã thay đổi. Hãy tải lại.",
      );
    const plan = await preview(tx, principal, enrollment, true);
    if (
      !plan.targetRelease ||
      plan.targetRelease.id !== command.targetReleaseId
    )
      throw new AppError(
        409,
        "RELEASE_CONFLICT",
        "Bản giáo trình được đề xuất đã thay đổi.",
      );
    if (plan.activeAttempts.length)
      throw new AppError(
        409,
        "UPGRADE_ACTIVE_ATTEMPT",
        "Hãy hoàn thành hoặc hủy lượt làm bài đang mở trước khi đổi giáo trình.",
      );
    await tx.query(
      `UPDATE learning_attempts SET cancelled_at=now() WHERE user_id=$1 AND course_id=$2
      AND submitted_at IS NULL AND cancelled_at IS NULL AND expires_at<=now()`,
      [principal.userId, enrollment.course_id],
    );
    const revision = enrollment.curriculum_revision + 1;
    await tx.query(
      "UPDATE enrollments SET release_id=$2,curriculum_revision=$3,completed_lessons=$4 WHERE id=$1",
      [
        enrollment.id,
        plan.targetRelease.id,
        revision,
        JSON.stringify(plan.carriedCompletedLessonIds),
      ],
    );
    const receipt: CurriculumUpgradeReceipt = {
      enrollmentId: enrollment.id,
      fromReleaseId: enrollment.release_id,
      toReleaseId: plan.targetRelease.id,
      enrollmentRevision: revision,
      carriedCompletedLessonIds: plan.carriedCompletedLessonIds,
      needsReviewLessonIds: plan.needsReviewLessonIds,
      previousCompletedLessonCount: enrollment.completed_lessons.length,
    };
    await tx.query(
      `INSERT INTO curriculum_upgrades(id,user_id,enrollment_id,request_id,payload_hash,from_release_id,to_release_id,
      before_revision,after_revision,from_completed,result) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        randomUUID(),
        principal.userId,
        enrollment.id,
        command.requestId,
        hash,
        enrollment.release_id,
        plan.targetRelease.id,
        enrollment.curriculum_revision,
        revision,
        JSON.stringify(enrollment.completed_lessons),
        JSON.stringify(receipt),
      ],
    );
    return receipt;
  });
}
