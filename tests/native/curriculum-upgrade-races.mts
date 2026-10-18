import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  openDatabase,
  type Database,
  type SqlClient,
} from "../../packages/runtime/database.js";
import { createLearningRepository } from "../../apps/learning/repository.js";
import { recordedCurriculum } from "../fixtures/recorded-curriculum.js";
import type { PublishCurriculumRelease } from "../../packages/contracts/curriculum-release.js";

function latch() {
  let release!: () => void;
  const promise = new Promise<void>((done) => {
    release = done;
  });
  return { promise, release };
}
async function bounded(promise: Promise<unknown>, label: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(Error("Native lock phase timed out: " + label)),
          5000,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

test("native PostgreSQL: issue and submit race curriculum upgrades without stale snapshots, lost credit or lock inversion", async () => {
  assert.ok(
    process.env.CORE_CURRICULUM_UPGRADE_TEST_URL,
    "Use an owned fresh native database",
  );
  const db = await openDatabase({
    name: "native-upgrade-races",
    postgresUrl: process.env.CORE_CURRICULUM_UPGRADE_TEST_URL,
  });
  assert.equal(
    db.mode,
    "postgres",
    "This test must exercise PostgreSQL row locks",
  );
  const pending: Promise<unknown>[] = [];
  const track = <T,>(p: Promise<T>) => {
    pending.push(p);
    void p.catch(() => {});
    return p;
  };
  const issueLocked = latch(),
    releaseIssue = latch(),
    upgradeEnrollmentRequested = latch();
  const submitLocked = latch(),
    releaseSubmit = latch(),
    upgradeAttemptRequested = latch();
  const upgradeLocked = latch(),
    releaseUpgrade = latch(),
    issueEnrollmentRequested = latch();
  let phase = "setup",
    submittedId = "";
  const admin = {
    userId: randomUUID(),
    role: "admin" as const,
    sessionId: randomUUID(),
  };
  const issuing = { ...admin, userId: randomUUID(), role: "learner" as const };
  const submitting = { ...issuing, userId: randomUUID() };
  const following = { ...issuing, userId: randomUUID() };
  try {
    const repo = await createLearningRepository(db);
    const { course, units } = recordedCurriculum("qa-upgrade-race");
    await repo.addCourse(admin, course);
    for (const unit of units) await repo.saveLesson(admin, unit.id, 0, unit);
    const base: PublishCurriculumRelease = {
      requestId: randomUUID(),
      expectedHeadRevision: 0,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      lessonVersions: Object.fromEntries(units.map((l) => [l.id, 1])),
      frameworkRef: {
        examFamily: "custom",
        version: "fixture-1",
        sourceUrl:
          "https://www.coe.int/en/web/common-european-framework-reference-languages",
        targetBand: "Mixed test fixtures; no proficiency claim",
      },
      blueprintRef: "fixture-blueprint-1",
    };
    const a = await repo.publishCurriculumRelease(admin, course.id, base);
    const enrolled = [];
    for (const owner of [issuing, submitting, following]) {
      const e = await repo.enroll(owner, { courseId: course.id, goals: [] });
      await db.query("UPDATE enrollments SET placement_level=1 WHERE id=$1", [
        e.id,
      ]);
      enrolled.push(e);
    }
    const first = units[0]!,
      last = units.at(-1)!;
    await repo.saveLesson(admin, first.id, 1, {
      ...first,
      unit: {
        ...first.unit!,
        objectives: [
          ...first.unit!.objectives,
          {
            vi: "Mục tiêu mới của bản kiểm thử.",
            en: "A new fixture objective.",
            zh: "测试版本新增的目标。",
          },
        ],
      },
    });
    await repo.saveLesson(admin, last.id, 1, {
      ...last,
      provenance: {
        kind: "original",
        revision: "fixture-metadata-2",
        reviewedLocales: ["vi", "en", "zh"],
      },
    });
    const b = await repo.publishCurriculumRelease(admin, course.id, {
      ...base,
      requestId: randomUUID(),
      expectedHeadRevision: 1,
      lessonVersions: { ...base.lessonVersions, [first.id]: 2, [last.id]: 2 },
    });
    const command = () => ({
      requestId: randomUUID(),
      fromReleaseId: a.release.id,
      targetReleaseId: b.release.id,
      expectedEnrollmentRevision: 1,
    });

    const hooked: Database = {
      ...db,
      transaction: (work) =>
        db.transaction((tx) =>
          work({
            ...tx,
            query: async <T,>(sql: string, args: unknown[] = []) => {
              const enrollmentLock =
                sql.includes("FROM enrollments WHERE id=$1") &&
                sql.includes("FOR UPDATE");
              const issueLock =
                sql.includes("FOR UPDATE OF e") ||
                (/SELECT\s+id\s+FROM\s+enrollments/.test(sql) &&
                  sql.includes("WHERE user_id=$1 AND course_id=$2") &&
                  sql.includes("FOR UPDATE"));
              if (
                phase === "issue-first" &&
                enrollmentLock &&
                args[1] === issuing.userId
              )
                upgradeEnrollmentRequested.release();
              if (
                phase === "submit-first" &&
                /SELECT\s+id\s+FROM\s+learning_attempts/.test(sql) &&
                sql.includes("FOR UPDATE") &&
                args[0] === submitting.userId
              )
                upgradeAttemptRequested.release();
              if (
                phase === "upgrade-first" &&
                issueLock &&
                args[0] === following.userId
              )
                issueEnrollmentRequested.release();
              const result = await tx.query<T>(sql, args);
              if (
                phase === "upgrade-first" &&
                issueLock &&
                args[0] === following.userId &&
                result.rows.length === 0
              )
                console.log(
                  JSON.stringify({
                    nativeRacePhase: phase,
                    ownershipJoinLostAfterWait: true,
                  }),
                );
              if (
                phase === "issue-first" &&
                issueLock &&
                args[0] === issuing.userId
              ) {
                issueLocked.release();
                await bounded(releaseIssue.promise, "release issuer");
              }
              if (
                phase === "submit-first" &&
                sql.includes("learning_attempts WHERE id=$1") &&
                sql.includes("FOR UPDATE") &&
                args[0] === submittedId
              ) {
                submitLocked.release();
                await bounded(releaseSubmit.promise, "release submitter");
              }
              if (
                phase === "upgrade-first" &&
                enrollmentLock &&
                args[1] === following.userId
              ) {
                upgradeLocked.release();
                await bounded(releaseUpgrade.promise, "release upgrader");
              }
              return result;
            },
          }),
        ),
    };
    const raced = await createLearningRepository(hooked);

    phase = "issue-first";
    const issued = track(
      raced.issue(issuing, { lessonId: first.id, mode: "practice" }),
    );
    await bounded(issueLocked.promise, "issuer owns enrollment");
    const refused = track(
      raced.upgradeCurriculum(issuing, enrolled[0]!.id, command()).then(
        () => null,
        (error) => error,
      ),
    );
    await bounded(
      upgradeEnrollmentRequested.promise,
      "upgrade requests enrollment",
    );
    releaseIssue.release();
    const active = await issued;
    assert.equal((await refused)?.code, "UPGRADE_ACTIVE_ATTEMPT");
    assert.equal((await repo.enrollments(issuing))[0]!.releaseId, a.release.id);
    assert.equal(
      (
        await db.query<{ content: { version: number } }>(
          "SELECT content FROM learning_attempts WHERE id=$1",
          [active.id],
        )
      ).rows[0]!.content.version,
      1,
    );
    await repo.cancelAttempt(issuing, active.id);

    phase = "setup";
    const attempt = await raced.issue(submitting, {
      lessonId: last.id,
      mode: "practice",
    });
    submittedId = attempt.id;
    phase = "submit-first";
    const answers = Object.fromEntries(
      last.questions.map((q) => [q.id, q.answer]),
    );
    const grade = track(raced.submit(submitting, attempt.id, answers));
    await bounded(submitLocked.promise, "submitter owns attempt");
    const upgrading = track(
      raced.upgradeCurriculum(submitting, enrolled[1]!.id, command()),
    );
    await bounded(
      upgradeAttemptRequested.promise,
      "upgrade requests pending attempt locks",
    );
    releaseSubmit.release();
    assert.equal((await grade).score, 100);
    const migrated = await upgrading;
    assert.equal(migrated.previousCompletedLessonCount, 1);
    assert.deepEqual(migrated.carriedCompletedLessonIds, [last.id]);
    assert.equal(
      (await repo.enrollments(submitting))[0]!.releaseId,
      b.release.id,
    );
    assert.equal(
      (await raced.submit(submitting, attempt.id, answers)).score,
      100,
    );
    const credits = (
      await db.query<{ activity: string; results: string; credits: string }>(
        `SELECT
   (SELECT count(*) FROM activity_events WHERE user_id=$1) AS activity,
   (SELECT count(*) FROM learning_results WHERE user_id=$1) AS results,
   (SELECT count(*) FROM daily_credits WHERE user_id=$1) AS credits`,
        [submitting.userId],
      )
    ).rows[0]!;
    assert.deepEqual(
      [credits.activity, credits.results, credits.credits].map(Number),
      [1, 1, 1],
    );

    phase = "upgrade-first";
    const leading = track(
      raced.upgradeCurriculum(following, enrolled[2]!.id, command()),
    );
    await bounded(upgradeLocked.promise, "upgrader owns enrollment");
    const fresh = track(
      raced.issue(following, { lessonId: first.id, mode: "practice" }),
    );
    await bounded(
      issueEnrollmentRequested.promise,
      "issuer requests upgraded enrollment",
    );
    releaseUpgrade.release();
    assert.equal((await leading).toReleaseId, b.release.id);
    const after = await fresh;
    const snapshot = (
      await db.query<{
        content: { version: number; unit: { objectives: unknown[] } };
      }>("SELECT content FROM learning_attempts WHERE id=$1", [after.id])
    ).rows[0]!.content;
    assert.equal(
      snapshot.version,
      2,
      "issuer must re-read its pinned lesson after obtaining the enrollment lock",
    );
    assert.equal(
      snapshot.unit.objectives.length,
      first.unit!.objectives.length + 1,
    );
    await repo.cancelAttempt(following, after.id);
  } catch (error) {
    console.log(JSON.stringify({ nativeRaceFailurePhase: phase }));
    throw error;
  } finally {
    releaseIssue.release();
    releaseSubmit.release();
    releaseUpgrade.release();
    await Promise.allSettled(pending);
    await db.close();
  }
});
