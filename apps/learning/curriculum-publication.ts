import { createHash, randomUUID } from "node:crypto";
import { advisoryLock, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { requireRole } from "../../packages/runtime/http.js";
import type { Course } from "../../packages/contracts/index.js";
import type {
  PublishCurriculumRelease,
  RollbackCurriculumRelease,
  CurriculumPublicationReceipt,
  CurriculumRelease,
  CurriculumValidationReport,
} from "../../packages/contracts/curriculum-release.js";
import type { ContentLesson } from "./content.js";
import { validateCurriculumRelease } from "./curriculum-releases.js";
import { verifyCurriculumAudio } from "./curriculum-media.js";

type Pending = { hash: string; result: Promise<CurriculumPublicationReceipt> };
const stateByDatabase = new WeakMap<
  Database,
  { busy: boolean; pending: Map<string, Pending> }
>();
const commandDigest = (courseId: string, c: PublishCurriculumRelease) =>
  createHash("sha256")
    .update(
      JSON.stringify({
        courseId,
        expectedHeadRevision: c.expectedHeadRevision,
        requiredLessonIds: c.requiredLessonIds,
        optionalLessonIds: c.optionalLessonIds,
        lessonVersions: Object.entries(c.lessonVersions).sort(([a], [b]) =>
          a.localeCompare(b),
        ),
        frameworkRef: {
          examFamily: c.frameworkRef.examFamily,
          version: c.frameworkRef.version,
          sourceUrl: c.frameworkRef.sourceUrl,
          targetBand: c.frameworkRef.targetBand,
        },
        blueprintRef: c.blueprintRef,
      }),
    )
    .digest("hex");

function publicationState(db: Database) {
  let state = stateByDatabase.get(db);
  if (!state) {
    state = { busy: false, pending: new Map() };
    stateByDatabase.set(db, state);
  }
  return state;
}

async function inspectCurriculum(
  db: Database,
  courseId: string,
  command: PublishCurriculumRelease,
) {
  const selected = [...command.requiredLessonIds, ...command.optionalLessonIds];
  if (selected.length > 300)
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Mỗi lần phát hành tối đa 300 bài.",
    );
  const snapshot = await db.transaction(async (tx) => {
    const row = (
      await tx.query<{ content: Course }>(
        "SELECT content FROM courses WHERE id=$1 FOR UPDATE",
        [courseId],
      )
    ).rows[0];
    if (!row)
      throw new AppError(404, "COURSE_NOT_FOUND", "Không tìm thấy khóa học.");
    const head = (
      await tx.query<{ revision: number }>(
        "SELECT revision FROM curriculum_heads WHERE course_id=$1",
        [courseId],
      )
    ).rows[0];
    if ((head?.revision ?? 0) !== command.expectedHeadRevision)
      throw new AppError(
        409,
        "RELEASE_CONFLICT",
        "Bản phát hành hiện tại đã thay đổi.",
      );
    const units = (
      await tx.query<{ content: ContentLesson }>(
        "SELECT content FROM lessons WHERE course_id=$1 ORDER BY (content->>'position')::integer,id",
        [courseId],
      )
    ).rows.map((r) => r.content);
    return { course: row.content, units };
  });
  const issues = validateCurriculumRelease({
    ...command,
    course: snapshot.course,
    lessons: snapshot.units,
    audioReady: () => true,
  });
  const units = selected.flatMap((id) =>
    snapshot.units.filter((l) => l.id === id),
  );
  if (issues.length)
    return { snapshot, units, selected, issues, media: undefined };
  if (
    Object.keys(command.lessonVersions).length !== selected.length ||
    units.some((l) => command.lessonVersions[l.id] !== l.version)
  )
    throw new AppError(
      409,
      "VERSION_CONFLICT",
      "Phiên bản bài đã thay đổi. Hãy duyệt lại.",
    );
  const state = publicationState(db);
  if (state.busy)
    throw new AppError(
      429,
      "CURRICULUM_BUSY",
      "Đang kiểm tra âm thanh của giáo trình.",
    );
  state.busy = true;
  let media: Awaited<ReturnType<typeof verifyCurriculumAudio>>;
  try {
    media = await verifyCurriculumAudio(units);
  } finally {
    state.busy = false;
  }
  for (const unit of units)
    if (!media.manifestSha256 || !media.ready[unit.id])
      issues.push({ code: "AUDIO_NOT_READY", lessonId: unit.id });
  return { snapshot, units, selected, issues, media };
}

export async function checkCurriculumRelease(
  db: Database,
  principal: Principal,
  courseId: string,
  command: PublishCurriculumRelease,
): Promise<CurriculumValidationReport> {
  requireRole(principal, "editor");
  const checked = await inspectCurriculum(db, courseId, command);
  return {
    valid: checked.issues.length === 0,
    issues: checked.issues,
    ...(checked.media?.manifestSha256
      ? { audioManifestSha256: checked.media.manifestSha256 }
      : {}),
  };
}

export async function publishCurriculumRelease(
  db: Database,
  principal: Principal,
  courseId: string,
  command: PublishCurriculumRelease,
) {
  requireRole(principal, "admin");
  const state = publicationState(db);
  const key = `${principal.userId}:${command.requestId}`,
    hash = commandDigest(courseId, command);
  const running = state.pending.get(key);
  if (running) {
    if (running.hash !== hash)
      throw new AppError(
        409,
        "RELEASE_REPLAY_MISMATCH",
        "Yêu cầu phát hành đã đổi nội dung.",
      );
    return running.result;
  }
  if (state.pending.size >= 32)
    throw new AppError(
      429,
      "CURRICULUM_BUSY",
      "Đang kiểm tra giáo trình. Hãy thử lại.",
    );
  const result = publish();
  state.pending.set(key, { hash, result });
  try {
    return await result;
  } finally {
    state.pending.delete(key);
  }

  async function replay(client: SqlClient) {
    const previous = (
      await client.query<{
        payload_hash: string;
        result: CurriculumPublicationReceipt;
      }>(
        "SELECT payload_hash,result FROM curriculum_publication_commands WHERE actor=$1 AND request_id=$2",
        [principal.userId, command.requestId],
      )
    ).rows[0];
    if (previous && previous.payload_hash !== hash)
      throw new AppError(
        409,
        "RELEASE_REPLAY_MISMATCH",
        "Yêu cầu phát hành đã đổi nội dung.",
      );
    return previous?.result;
  }
  async function publish(): Promise<CurriculumPublicationReceipt> {
    const previous = await replay(db);
    if (previous) return previous;
    const { snapshot, units, selected, issues, media } =
      await inspectCurriculum(db, courseId, command);
    if (issues.length) {
      if (issues.some((i) => i.code === "AUDIO_NOT_READY"))
        throw new AppError(
          409,
          "CURRICULUM_AUDIO_NOT_READY",
          "Âm thanh hoặc phần theo dõi chữ chưa đủ hoặc không toàn vẹn.",
        );
      throw new AppError(
        409,
        "CURRICULUM_INCOMPLETE",
        "Giáo trình chưa đủ nội dung, bản dịch hoặc nguồn tham chiếu.",
      );
    }
    return db.transaction(async (tx) => {
      await advisoryLock(tx, db.mode, `curriculum-publish:${principal.userId}`);
      const completed = await replay(tx);
      if (completed) return completed;
      await tx.query("SELECT id FROM courses WHERE id=$1 FOR UPDATE", [
        courseId,
      ]);
      const head = (
        await tx.query<{ revision: number }>(
          "SELECT revision FROM curriculum_heads WHERE course_id=$1",
          [courseId],
        )
      ).rows[0];
      if ((head?.revision ?? 0) !== command.expectedHeadRevision)
        throw new AppError(
          409,
          "RELEASE_CONFLICT",
          "Bản phát hành hiện tại đã thay đổi.",
        );
      const current = (
        await tx.query<{ id: string; version: number }>(
          "SELECT id,version FROM lessons WHERE course_id=$1 AND id=ANY($2::text[])",
          [courseId, selected],
        )
      ).rows;
      if (
        current.length !== units.length ||
        current.some((l) => command.lessonVersions[l.id] !== l.version)
      )
        throw new AppError(
          409,
          "VERSION_CONFLICT",
          "Bài học đã đổi trong lúc kiểm tra âm thanh.",
        );
      const next = (
        await tx.query<{ revision: number }>(
          "SELECT COALESCE(max(revision),0)+1 AS revision FROM curriculum_releases WHERE course_id=$1",
          [courseId],
        )
      ).rows[0]!.revision;
      const id = randomUUID();
      const release: CurriculumRelease = {
        id,
        courseId,
        revision: next,
        requiredLessonIds: command.requiredLessonIds,
        optionalLessonIds: command.optionalLessonIds,
        frameworkRef: command.frameworkRef,
        blueprintRef: command.blueprintRef,
        status: "published",
        validationPolicy: "curriculum-v1",
        audioManifestSha256: media!.manifestSha256!,
      };
      await tx.query(
        "INSERT INTO curriculum_releases(id,course_id,revision,content,course) VALUES($1,$2,$3,$4,$5)",
        [
          id,
          courseId,
          next,
          JSON.stringify(release),
          JSON.stringify({
            ...snapshot.course,
            lessonCount: command.requiredLessonIds.length,
          }),
        ],
      );
      const required = new Set(command.requiredLessonIds);
      if (units.length > 0) {
        await tx.query(
          `INSERT INTO curriculum_release_lessons(release_id,lesson_id,lesson_version,ordinal,required)
           SELECT $1, t.id, t.ver, t.ord, t.req
           FROM unnest($2::text[], $3::int[], $4::int[], $5::boolean[]) AS t(id, ver, ord, req)`,
          [
            id,
            units.map((u) => u.id),
            units.map((u) => u.version),
            units.map((_u, i) => i + 1),
            units.map((u) => required.has(u.id)),
          ],
        );
      }
      await tx.query("UPDATE curriculum_releases SET sealed=true WHERE id=$1", [
        id,
      ]);
      const headRevision = (head?.revision ?? 0) + 1;
      await tx.query(
        "INSERT INTO curriculum_heads(course_id,release_id,revision) VALUES($1,$2,$3) ON CONFLICT(course_id) DO UPDATE SET release_id=EXCLUDED.release_id,revision=EXCLUDED.revision",
        [courseId, id, headRevision],
      );
      await tx.query("UPDATE courses SET published=true WHERE id=$1", [
        courseId,
      ]);
      await tx.query(
        "INSERT INTO content_audit(id,actor,action,resource) VALUES($1,$2,'curriculum.publish',$3)",
        [randomUUID(), principal.userId, id],
      );
      const receipt = { release, headRevision };
      await tx.query(
        "INSERT INTO curriculum_publication_commands(actor,request_id,payload_hash,result) VALUES($1,$2,$3,$4)",
        [principal.userId, command.requestId, hash, JSON.stringify(receipt)],
      );
      return receipt;
    });
  }
}

export async function rollbackCurriculumRelease(
  db: Database,
  principal: Principal,
  courseId: string,
  command: RollbackCurriculumRelease,
): Promise<CurriculumPublicationReceipt> {
  requireRole(principal, "admin");
  const hash = createHash("sha256")
    .update(
      JSON.stringify({
        action: "rollback",
        courseId,
        releaseId: command.releaseId,
        expectedHeadRevision: command.expectedHeadRevision,
      }),
    )
    .digest("hex");
  return db.transaction(async (tx) => {
    await advisoryLock(tx, db.mode, `curriculum-publish:${principal.userId}`);
    const previous = (
      await tx.query<{
        payload_hash: string;
        result: CurriculumPublicationReceipt;
      }>(
        "SELECT payload_hash,result FROM curriculum_publication_commands WHERE actor=$1 AND request_id=$2",
        [principal.userId, command.requestId],
      )
    ).rows[0];
    if (previous) {
      if (previous.payload_hash !== hash)
        throw new AppError(
          409,
          "RELEASE_REPLAY_MISMATCH",
          "Yêu cầu phát hành đã đổi nội dung.",
        );
      return previous.result;
    }
    await tx.query("SELECT id FROM courses WHERE id=$1 FOR UPDATE", [courseId]);
    const head = (
      await tx.query<{ revision: number }>(
        "SELECT revision FROM curriculum_heads WHERE course_id=$1",
        [courseId],
      )
    ).rows[0];
    if (!head || head.revision !== command.expectedHeadRevision)
      throw new AppError(
        409,
        "RELEASE_CONFLICT",
        "Bản phát hành hiện tại đã thay đổi.",
      );
    const target = (
      await tx.query<{ content: CurriculumRelease }>(
        "SELECT content FROM curriculum_releases WHERE id=$1 AND course_id=$2 AND sealed",
        [command.releaseId, courseId],
      )
    ).rows[0];
    if (!target)
      throw new AppError(
        404,
        "RELEASE_NOT_FOUND",
        "Không tìm thấy phiên bản giáo trình.",
      );
    const receipt = {
      release: target.content,
      headRevision: head.revision + 1,
    };
    await tx.query(
      "UPDATE curriculum_heads SET release_id=$2,revision=$3 WHERE course_id=$1",
      [courseId, command.releaseId, receipt.headRevision],
    );
    await tx.query(
      "INSERT INTO content_audit(id,actor,action,resource) VALUES($1,$2,'curriculum.rollback',$3)",
      [randomUUID(), principal.userId, command.releaseId],
    );
    await tx.query(
      "INSERT INTO curriculum_publication_commands(actor,request_id,payload_hash,result) VALUES($1,$2,$3,$4)",
      [principal.userId, command.requestId, hash, JSON.stringify(receipt)],
    );
    return receipt;
  });
}
