import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  openDatabase,
  type Database,
  type SqlClient,
} from "../../packages/runtime/database.js";
import { createLearningRepository } from "../../apps/learning/repository.js";
import { createCourseCheckpointRepository } from "../../apps/learning/checkpoint-repository.js";
import { lessons } from "../../apps/learning/content.js";
import type { CheckpointForm } from "../../apps/learning/checkpoint-form.js";
import {
  checkpointMediaFixture,
  cleanupCheckpointMedia,
} from "../fixtures/checkpoint-media.js";
import { publishFixtureCurriculum } from "../fixtures/curriculum-head.js";

function latch() {
  let release!: () => void;
  const promise = new Promise<void>((done) => {
    release = done;
  });
  return { promise, release };
}
async function bounded<T>(promise: Promise<T>, label: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(Error("Owned native checkpoint phase timed out: " + label)),
          8000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

test("native PostgreSQL: checkpoint submit and curriculum upgrade share a course lifecycle without deadlock or lost results", async () => {
  const url = process.env.CHECKPOINT_NATIVE_TEST_URL;
  assert.ok(url, "Use an owned fresh isolated PostgreSQL test database");
  assert.match(new URL(url).pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "checkpoint-upgrade-race-native",
    postgresUrl: url,
  });
  assert.equal(db.mode, "postgres");
  const units = lessons.filter((l) => l.courseId === "en-everyday");
  const media = await checkpointMediaFixture(units);
  const upgradeHoldsAttempts = latch(),
    releaseUpgrade = latch(),
    submitReachedLifecycle = latch(),
    submitHoldsEnrollment = latch();
  const pending: Promise<unknown>[] = [];
  let phase = "setup";
  const owner = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const wrapped = (kind: "upgrade" | "submit"): Database => ({
    ...db,
    transaction: (work) =>
      db.transaction(async (tx) => {
        const query: SqlClient["query"] = async <T,>(
          sql: string,
          parameters?: unknown[],
        ) => {
          if (
            phase === "race" &&
            kind === "submit" &&
            sql.includes("pg_advisory_xact_lock") &&
            JSON.stringify(parameters).includes("learning-course")
          )
            submitReachedLifecycle.release();
          const result = await tx.query<T>(sql, parameters);
          if (
            phase === "race" &&
            kind === "upgrade" &&
            sql.includes("FROM learning_attempts") &&
            sql.includes("FOR UPDATE")
          ) {
            upgradeHoldsAttempts.release();
            await releaseUpgrade.promise;
          }
          if (
            phase === "race" &&
            kind === "submit" &&
            sql.includes("FROM enrollments") &&
            sql.includes("FOR UPDATE")
          )
            submitHoldsEnrollment.release();
          return result;
        };
        return work({ query, exec: tx.exec });
      }),
  });
  try {
    const legacy = await createLearningRepository(db);
    const firstRelease = await publishFixtureCurriculum(
      db,
      "en-everyday",
      units,
    );
    const enrollment = await legacy.enroll(owner, {
      courseId: "en-everyday",
      goals: [],
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1,completed_lessons=$2 WHERE id=$1",
      [enrollment.id, JSON.stringify(units.slice(0, 14).map((l) => l.id))],
    );
    const checkpoints = await createCourseCheckpointRepository(db, {
      publicRoot: media.root,
    });
    const ready = await checkpoints.eligibility(owner, "en-everyday");
    const attempt = await checkpoints.issue(owner, "en-everyday", {
      requestId: randomUUID(),
      releaseId: firstRelease,
      previewId: ready.preview!.id,
    });
    const secondRelease = await publishFixtureCurriculum(
      db,
      "en-everyday",
      units,
      "curriculum-v1",
    );
    const snapshot = (
      await db.query<{ content: { form: CheckpointForm } }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [attempt.id],
      )
    ).rows[0]!.content;
    const answers = Object.fromEntries(
      snapshot.form.questions.slice(0, 14).map((q) => [q.id, q.answer]),
    );
    const upgrading = await createLearningRepository(wrapped("upgrade"));
    const submitting = await createCourseCheckpointRepository(
      wrapped("submit"),
      { publicRoot: media.root },
    );
    const command = {
      requestId: randomUUID(),
      fromReleaseId: firstRelease,
      targetReleaseId: secondRelease,
      expectedEnrollmentRevision: 1,
    };
    const blockedPreview = await upgrading.curriculumUpgradePreview(
      owner,
      enrollment.id,
    );
    assert.equal(blockedPreview.canUpgrade, false);
    const pendingCheckpoint = blockedPreview.activeAttempts.find(
      (a) => a.id === attempt.id,
    )!;
    assert.equal(pendingCheckpoint.scope, "course-checkpoint");
    assert.equal(pendingCheckpoint.courseId, "en-everyday");
    assert.ok(
      !("lessonId" in pendingCheckpoint),
      "Upgrade navigation must not expose a fake lesson/null target for checkpoints",
    );
    phase = "race";
    const upgrade = upgrading.upgradeCurriculum(owner, enrollment.id, command);
    pending.push(upgrade);
    void upgrade.catch(() => {});
    await bounded(upgradeHoldsAttempts.promise, "upgrade owns attempt rows");
    const submit = submitting.submit(owner, attempt.id, answers);
    pending.push(submit);
    void submit.catch(() => {});
    await bounded(
      Promise.race([
        submitReachedLifecycle.promise,
        submitHoldsEnrollment.promise,
      ]),
      "submit requests lifecycle or owns enrollment",
    );
    releaseUpgrade.release();
    const results = await bounded(
      Promise.allSettled([upgrade, submit]),
      "actual native competing transactions",
    );
    assert.equal(results[0]!.status, "rejected");
    if (results[0]!.status === "rejected")
      assert.equal(
        results[0]!.reason.code,
        "UPGRADE_ACTIVE_ATTEMPT",
        "An active checkpoint blocks upgrading; a PostgreSQL40P01deadlock is not an acceptable substitute",
      );
    assert.equal(
      results[1]!.status,
      "fulfilled",
      "Submitting the owned checkpoint must succeed without lock inversion" +
        (results[1]!.status === "rejected"
          ? `; actual native failure code=${results[1]!.reason.code} message=${results[1]!.reason.message}`
          : ""),
    );
    if (results[1]!.status === "fulfilled")
      assert.equal(results[1]!.value.score, 70);
    phase = "done";
    const receipt = await upgrading.upgradeCurriculum(
      owner,
      enrollment.id,
      command,
    );
    assert.equal(receipt.toReleaseId, secondRelease);
    const persisted = (await checkpoints.get(owner, attempt.id)).result!;
    assert.equal(persisted.checkpoint!.releaseId, firstRelease);
    assert.equal(persisted.checkpoint!.grant!.targetCourseId, "en-a1");
    for (const table of [
      "learning_results",
      "checkpoint_skill_evidence",
      "activity_events",
    ])
      assert.equal(
        (
          await db.query(`SELECT 1 FROM ${table} WHERE attempt_id=$1`, [
            attempt.id,
          ])
        ).rows.length,
        1,
      );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-a1'",
          [owner.userId],
        )
      ).rows.length,
      1,
    );
    const readiness = await checkpoints.eligibility(owner, "en-everyday");
    const input = {
      requestId: randomUUID(),
      releaseId: secondRelease,
      previewId: readiness.preview!.id,
      retakeOf: readiness.preview!.retakeOf!,
    };
    const issued = await bounded(
      Promise.all([
        checkpoints.issue(owner, "en-everyday", input),
        checkpoints.issue(owner, "en-everyday", {
          ...input,
          requestId: randomUUID(),
        }),
      ]),
      "real parallel issue requests",
    );
    assert.equal(issued[0].id, issued[1].id);
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM learning_attempts WHERE user_id=$1 AND scope='course-checkpoint' AND submitted_at IS NULL AND cancelled_at IS NULL",
          [owner.userId],
        )
      ).rows.length,
      1,
    );
    const followingSnapshot = (
      await db.query<{ content: { form: CheckpointForm } }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [issued[0].id],
      )
    ).rows[0]!.content;
    const followingAnswers = Object.fromEntries(
      followingSnapshot.form.questions
        .slice(0, 14)
        .map((q) => [q.id, q.answer]),
    );
    const saves = await bounded(
      Promise.allSettled([
        checkpoints.saveAnswers(owner, issued[0].id, followingAnswers, 0),
        checkpoints.saveAnswers(owner, issued[0].id, {}, 0),
      ]),
      "real competing saved-answer revisions",
    );
    assert.equal(saves.filter((r) => r.status === "fulfilled").length, 1);
    const rejectedSave = saves.find((r) => r.status === "rejected");
    assert.ok(rejectedSave?.status === "rejected");
    assert.equal(rejectedSave.reason.code, "ANSWER_CONFLICT");
    const grades = await bounded(
      Promise.all([
        checkpoints.submit(owner, issued[0].id, followingAnswers),
        checkpoints.submit(owner, issued[0].id, followingAnswers),
      ]),
      "real parallel identical submissions",
    );
    assert.deepEqual(grades[0], grades[1]);
    assert.equal(grades[0].score, 70);
    for (const table of [
      "learning_results",
      "checkpoint_skill_evidence",
      "activity_events",
    ])
      assert.equal(
        (
          await db.query(`SELECT 1 FROM ${table} WHERE attempt_id=$1`, [
            issued[0].id,
          ])
        ).rows.length,
        1,
      );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-a1'",
          [owner.userId],
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query("SELECT 1 FROM daily_credits WHERE user_id=$1", [
          owner.userId,
        ])
      ).rows.length,
      1,
    );
    await assert.rejects(
      checkpoints.submit(owner, issued[0].id, {}),
      (error: any) => error.code === "ALREADY_SUBMITTED",
    );
  } finally {
    releaseUpgrade.release();
    await Promise.allSettled(pending);
    await db.close();
    await cleanupCheckpointMedia(media.root);
  }
});
