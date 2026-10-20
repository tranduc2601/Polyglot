import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { AppError, type Principal } from "../packages/runtime/security.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { lessons } from "../apps/learning/content.js";
import type { CheckpointForm } from "../apps/learning/checkpoint-form.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  checkpointMediaFixture,
  cleanupCheckpointMedia,
} from "./fixtures/checkpoint-media.js";

const principal = (userId = randomUUID()): Principal => ({
  userId,
  sessionId: randomUUID(),
  role: "learner",
});
const errorCode = (code: string) => (error: unknown) =>
  error instanceof AppError && error.code === code;

test("checkpoint repository: SQL ownership, immutable issue receipts and atomic scoring/grants/evidence", async (t) => {
  const { createCourseCheckpointRepository } =
    await import("../apps/learning/checkpoint-repository.js");
  const postgresUrl = process.env.CHECKPOINT_NATIVE_TEST_URL;
  if (postgresUrl) {
    const target = new URL(postgresUrl);
    assert.equal(target.hostname, "127.0.0.1");
    assert.equal(target.port, "5449");
    assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  }
  const db = await openDatabase({
    name: "checkpoint-repository-source",
    postgresUrl,
  });
  const units = lessons.filter((l) => l.courseId === "en-everyday");
  const media = await checkpointMediaFixture(units);
  try {
    const legacy = await createLearningRepository(db);
    const releaseId = await publishFixtureCurriculum(db, "en-everyday", units);
    const learner = principal();
    const makeLearner = async (p = principal(), complete = 14) => {
      await legacy.enroll(p, { courseId: "en-everyday", goals: [] });
      if (
        (
          await db.query(
            "SELECT 1 FROM schema_migrations WHERE version='learning-010'",
          )
        ).rows.length
      ) {
        const placement = await legacy.issuePlacement(p, "en-everyday");
        const frozen = (
          await db.query<{
            content: { questions: { id: string; answer: string }[] };
          }>("SELECT content FROM learning_attempts WHERE id=$1", [
            placement.id,
          ])
        ).rows[0]!.content;
        await legacy.submit(
          p,
          placement.id,
          Object.fromEntries(frozen.questions.map((q) => [q.id, q.answer])),
        );
      }
      await db.query(
        "UPDATE enrollments SET placement_level=1,completed_lessons=$2 WHERE user_id=$1",
        [
          p.userId,
          JSON.stringify([
            ...units.slice(0, complete).map((l) => l.id),
            units[0]!.id,
            "retired-or-optional",
            "another-course-lesson",
          ]),
        ],
      );
      return p;
    };
    await makeLearner(learner, 13);
    const checkpoints = await createCourseCheckpointRepository(db, {
      publicRoot: media.root,
    });
    const courseId = "en-everyday";
    const prepare = async (p = learner, mode: "exam" | "practice" = "exam") => {
      const ready = await checkpoints.eligibility(p, courseId, mode);
      assert.ok(ready.preview);
      return {
        requestId: randomUUID(),
        releaseId: ready.releaseId,
        previewId: ready.preview.id,
        ...(ready.preview.retakeOf ? { retakeOf: ready.preview.retakeOf } : {}),
        mode,
      };
    };
    const source = async (id: string) =>
      (
        await db.query<{ content: { form: CheckpointForm } }>(
          "SELECT content FROM learning_attempts WHERE id=$1",
          [id],
        )
      ).rows[0]!.content.form;
    const answers = async (id: string, correct: number) =>
      Object.fromEntries(
        (await source(id)).questions
          .slice(0, correct)
          .map((q) => [q.id, q.answer]),
      );
    let first!: Awaited<ReturnType<typeof checkpoints.issue>>;
    let firstInput!: Awaited<ReturnType<typeof prepare>>;

    await t.test(
      "thirteen required completions cannot issue; duplicates and foreign credit do not count",
      async () => {
        const ready = await checkpoints.eligibility(learner, courseId);
        assert.equal(ready.completed, 13);
        assert.equal(ready.minimumRequired, 14);
        assert.equal(ready.eligible, false);
        assert.equal(ready.preview, null);
        await assert.rejects(
          checkpoints.issue(learner, courseId, {
            requestId: randomUUID(),
            releaseId,
            previewId: "0".repeat(64),
          }),
          errorCode("CHECKPOINT_INELIGIBLE"),
        );
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM learning_attempts WHERE scope='course-checkpoint'",
            )
          ).rows.length,
          0,
        );
        await makeLearner(learner, 14);
        const qualified = await checkpoints.eligibility(learner, courseId);
        assert.equal(qualified.completed, 14);
        assert.equal(qualified.eligible, true);
        assert.ok(
          qualified.preview && qualified.preview.durationSeconds >= 900,
        );
        assert.equal(qualified.preview.passPolicy.minimumScore, 70);
      },
    );

    await t.test(
      "issue rechecks release and disclosed preview, then returns a scoped resumable receipt without hints",
      async () => {
        const input = await prepare();
        await assert.rejects(
          checkpoints.issue(learner, courseId, {
            ...input,
            releaseId: randomUUID(),
          }),
          errorCode("CURRICULUM_CHANGED"),
        );
        await assert.rejects(
          checkpoints.issue(learner, courseId, {
            ...input,
            previewId: "0".repeat(64),
          }),
          errorCode("CHECKPOINT_PREVIEW_CHANGED"),
        );
        firstInput = input;
        first = await checkpoints.issue(learner, courseId, input);
        assert.equal(first.scope, "course-checkpoint");
        assert.equal(first.questions.length, 20);
        assert.ok(!("lessonId" in first));
        assert.equal(first.checkpoint.releaseId, releaseId);
        assert.ok(
          first.questions.every((q) => !("answer" in q) && !("feedback" in q)),
        );
        assert.ok(
          first
            .passages!.filter((p) => p.kind === "listening")
            .every((p) => !("text" in p)),
        );
        assert.deepEqual(
          await checkpoints.issue(learner, courseId, input),
          first,
        );
        assert.deepEqual(
          await checkpoints.issue(learner, courseId, {
            ...input,
            requestId: randomUUID(),
          }),
          first,
        );
        await assert.rejects(
          checkpoints.issue(learner, courseId, { ...input, mode: "practice" }),
          errorCode("IDEMPOTENCY_CONFLICT"),
        );
        assert.equal(
          (await checkpoints.active(learner, courseId))!.id,
          first.id,
        );
        assert.equal(await checkpoints.active(principal(), courseId), null);
        assert.equal(await legacy.activeExam(learner), true);
      },
    );

    await t.test(
      "owned autosave rejects unoffered answers, preserves lost-ack replay and detects revision conflicts",
      async () => {
        const accepted = await answers(first.id, 14);
        const saved = await checkpoints.saveAnswers(
          learner,
          first.id,
          accepted,
          0,
        );
        assert.equal(saved.revision, 1);
        const replay = await checkpoints.saveAnswers(
          learner,
          first.id,
          accepted,
          0,
        );
        assert.equal(replay.revision, saved.revision);
        assert.deepEqual(replay.answers, saved.answers);
        await assert.rejects(
          checkpoints.saveAnswers(learner, first.id, {}, 0),
          errorCode("ANSWER_CONFLICT"),
        );
        await assert.rejects(
          checkpoints.saveAnswers(learner, first.id, { unknown: "answer" }, 1),
          errorCode("INVALID_CHECKPOINT_ANSWER"),
        );
        await assert.rejects(
          checkpoints.saveAnswers(
            learner,
            first.id,
            { [first.questions[0]!.id]: "not offered" },
            1,
          ),
          errorCode("INVALID_CHECKPOINT_ANSWER"),
        );
        await assert.rejects(
          checkpoints.saveAnswers(principal(), first.id, accepted, 1),
          errorCode("ATTEMPT_NOT_FOUND"),
        );
      },
    );

    await t.test(
      "passing submit persists one result/grant/activity/evidence; replay survives result acknowledgement loss",
      async () => {
        const beforeCompleted = (await legacy.enrollments(learner))[0]!
          .completedLessons;
        const correct = await answers(first.id, 14);
        const result = await checkpoints.submit(learner, first.id, correct);
        assert.equal(result.score, 70);
        assert.equal(result.checkpoint!.meetsThreshold, true);
        assert.equal(result.checkpoint!.grant!.targetCourseId, "en-a1");
        assert.equal(result.assisted, false);
        assert.deepEqual(
          (
            await db.query(
              "SELECT submitted_answers FROM learning_attempts WHERE id=$1",
              [first.id],
            )
          ).rows[0]!.submitted_answers,
          correct,
        );
        assert.deepEqual(
          await checkpoints.submit(learner, first.id, correct),
          result,
        );
        const acknowledged = await checkpoints.issue(
          learner,
          courseId,
          firstInput,
        );
        assert.deepEqual(acknowledged.result, result);
        await assert.rejects(
          checkpoints.submit(learner, first.id, {}),
          errorCode("ALREADY_SUBMITTED"),
        );
        for (const table of [
          "learning_results",
          "activity_events",
          "checkpoint_skill_evidence",
        ]) {
          assert.equal(
            (
              await db.query(`SELECT 1 FROM ${table} WHERE attempt_id=$1`, [
                first.id,
              ])
            ).rows.length,
            1,
          );
        }
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-a1'",
              [learner.userId],
            )
          ).rows.length,
          1,
        );
        assert.equal(await legacy.activeExam(learner), false);
        const enrollment = (await legacy.enrollments(learner))[0]!;
        assert.equal(
          enrollment.completedLessons.includes(null as never),
          false,
        );
        assert.deepEqual(
          enrollment.completedLessons,
          beforeCompleted,
          "Checkpoint must not append a fake completion",
        );
      },
    );

    await t.test(
      "formal retake is a complementary form, failure retains earned access and assisted success preserves formal evidence",
      async () => {
        const retake = await checkpoints.issue(
          learner,
          courseId,
          await prepare(),
        );
        assert.equal(retake.checkpoint.formIndex, 1);
        assert.ok(
          retake.questions.every(
            (q) => !first.questions.some((old) => old.id === q.id),
          ),
        );
        const failed = await checkpoints.submit(
          learner,
          retake.id,
          await answers(retake.id, 13),
        );
        assert.equal(failed.score, 65);
        assert.equal(failed.checkpoint!.meetsThreshold, false);
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-a1'",
              [learner.userId],
            )
          ).rows.length,
          1,
        );
        const formalBefore = (await checkpoints.skillProfile(learner, courseId))
          .formal;
        const practice = await checkpoints.issue(
          learner,
          courseId,
          await prepare(learner, "practice"),
        );
        assert.equal(practice.mode, "practice");
        assert.equal(await legacy.activeExam(learner), false);
        const assisted = await checkpoints.submit(
          learner,
          practice.id,
          await answers(practice.id, 20),
        );
        assert.equal(assisted.assisted, true);
        assert.equal(assisted.checkpoint!.grant, null);
        const profile = await checkpoints.skillProfile(learner, courseId);
        assert.deepEqual(profile.formal, formalBefore);
        assert.equal(profile.assisted!.attemptId, practice.id);
        assert.deepEqual(profile.formal!.skills.speaking, {
          status: "unassessed",
        });
        assert.equal(profile.history.length, 3);
      },
    );

    await t.test(
      "failure after grading rolls result/grant/activity/evidence back with the attempt still open",
      async () => {
        const p = await makeLearner();
        const attempt = await checkpoints.issue(p, courseId, await prepare(p));
        await db.exec(
          "CREATE FUNCTION fixture_reject_checkpoint_activity() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture downstream failure'; END $$; CREATE TRIGGER fixture_reject_checkpoint_activity BEFORE INSERT ON activity_events FOR EACH ROW EXECUTE FUNCTION fixture_reject_checkpoint_activity()",
        );
        try {
          await assert.rejects(
            checkpoints.submit(p, attempt.id, await answers(attempt.id, 20)),
          );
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
              0,
            );
          assert.equal(
            (
              await db.query(
                "SELECT submitted_at FROM learning_attempts WHERE id=$1",
                [attempt.id],
              )
            ).rows[0]!.submitted_at,
            null,
          );
          assert.equal(
            (
              await db.query(
                "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-a1'",
                [p.userId],
              )
            ).rows.length,
            0,
          );
        } finally {
          await db.exec(
            "DROP TRIGGER fixture_reject_checkpoint_activity ON activity_events; DROP FUNCTION fixture_reject_checkpoint_activity()",
          );
        }
        assert.equal(
          (
            await checkpoints.submit(
              p,
              attempt.id,
              await answers(attempt.id, 20),
            )
          ).score,
          100,
        );
      },
    );

    await t.test(
      "deadline uses only earlier saved answers and cancellation cannot create a result or grant",
      async () => {
        const p = await makeLearner();
        const snapshot = (
          await db.query<{
            content: {
              form: CheckpointForm;
              timing: { durationSeconds: number };
            };
          }>("SELECT content FROM learning_attempts WHERE id=$1", [first.id])
        ).rows[0]!.content;
        const expiredId = randomUUID();
        const accepted = Object.fromEntries(
          snapshot.form.questions.slice(0, 14).map((q) => [q.id, q.answer]),
        );
        await db.query(
          "INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at,created_at,scope,checkpoint_release_id,saved_answers,answer_revision,answers_saved_at) VALUES($1,$2,$3,NULL,'en','exam',$4,clock_timestamp()-interval '1 second',clock_timestamp()-($5+1)*interval '1 second','course-checkpoint',$6,$7,1,clock_timestamp()-interval '2 seconds')",
          [
            expiredId,
            p.userId,
            courseId,
            JSON.stringify(snapshot),
            snapshot.timing.durationSeconds,
            releaseId,
            JSON.stringify(accepted),
          ],
        );
        await assert.rejects(
          checkpoints.submit(p, expiredId, await answers(expiredId, 20)),
          errorCode("ATTEMPT_EXPIRED"),
        );
        const settled = await checkpoints.submit(
          p,
          expiredId,
          await answers(expiredId, 20),
          true,
        );
        assert.equal(settled.score, 70);
        assert.equal(settled.outcome, "deadline");
        assert.deepEqual(
          await checkpoints.submit(p, expiredId, {}, true),
          settled,
        );
        const cancel = await checkpoints.issue(p, courseId, await prepare(p));
        assert.deepEqual(await checkpoints.cancel(p, cancel.id), {
          cancelled: true,
        });
        await assert.rejects(
          checkpoints.submit(p, cancel.id, await answers(cancel.id, 20)),
          errorCode("ATTEMPT_CANCELLED"),
        );
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM learning_results WHERE attempt_id=$1",
              [cancel.id],
            )
          ).rows.length,
          0,
        );
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM checkpoint_skill_evidence WHERE attempt_id=$1",
              [cancel.id],
            )
          ).rows.length,
          0,
        );
      },
    );
    await t.test(
      "native row-lock wait cannot accept late answers, while a timely accepted save survives a late commit",
      async (t) => {
        if (db.mode !== "postgres")
          return t.skip(
            "Real PostgreSQL row-lock and independent transaction clocks required",
          );
        const snapshot = (
          await db.query<{
            content: {
              form: CheckpointForm;
              timing: { durationSeconds: number };
            };
          }>("SELECT content FROM learning_attempts WHERE id=$1", [first.id])
        ).rows[0]!.content;
        const createNearDeadline = async () => {
          const p = await makeLearner(),
            id = randomUUID();
          await db.query(
            `WITH stamp AS MATERIALIZED (SELECT clock_timestamp()+interval '400 milliseconds' AS deadline)
            INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at,created_at,scope,checkpoint_release_id)
            SELECT $1,$2,$3,NULL,'en','exam',$4,stamp.deadline,stamp.deadline-$5*interval '1 second','course-checkpoint',$6 FROM stamp`,
            [
              id,
              p.userId,
              courseId,
              JSON.stringify(snapshot),
              snapshot.timing.durationSeconds,
              releaseId,
            ],
          );
          return { p, id };
        };
        const late = await createNearDeadline();
        let locked!: () => void, saving!: () => void;
        const rowLocked = new Promise<void>((resolve) => {
          locked = resolve;
        });
        const saveStarted = new Promise<void>((resolve) => {
          saving = resolve;
        });
        const blocked = db.transaction(async (tx) => {
          await tx.query(
            "SELECT id FROM learning_attempts WHERE id=$1 FOR UPDATE",
            [late.id],
          );
          locked();
          await saveStarted;
          await tx.query("SELECT pg_sleep(0.5)");
        });
        await rowLocked;
        const delayed = await createCourseCheckpointRepository(
          {
            ...db,
            transaction: (work) =>
              db.transaction((tx) =>
                work({
                  exec: tx.exec,
                  query: async <T>(sql: string, parameters?: unknown[]) => {
                    if (
                      sql.includes("FROM learning_attempts") &&
                      sql.includes("FOR UPDATE")
                    )
                      saving();
                    return tx.query<T>(sql, parameters);
                  },
                }),
              ),
          },
          { publicRoot: media.root },
        );
        const rejected = assert.rejects(
          delayed.saveAnswers(late.p, late.id, await answers(late.id, 20), 0),
          errorCode("ATTEMPT_EXPIRED"),
        );
        await Promise.all([blocked, rejected]);
        const untouched = (
          await db.query(
            "SELECT answer_revision,answers_saved_at FROM learning_attempts WHERE id=$1",
            [late.id],
          )
        ).rows[0]!;
        assert.equal(untouched.answer_revision, 0);
        assert.equal(untouched.answers_saved_at, null);
        assert.equal(
          (
            await checkpoints.submit(
              late.p,
              late.id,
              await answers(late.id, 20),
              true,
            )
          ).score,
          0,
        );

        const timely = await createNearDeadline();
        const slowCommit = await createCourseCheckpointRepository(
          {
            ...db,
            transaction: (work) =>
              db.transaction((tx) =>
                work({
                  exec: tx.exec,
                  query: async <T>(sql: string, parameters?: unknown[]) => {
                    const result = await tx.query<T>(sql, parameters);
                    if (
                      sql.includes(
                        "UPDATE learning_attempts a SET saved_answers",
                      )
                    )
                      await tx.query("SELECT pg_sleep(0.5)");
                    return result;
                  },
                }),
              ),
          },
          { publicRoot: media.root },
        );
        await slowCommit.saveAnswers(
          timely.p,
          timely.id,
          await answers(timely.id, 14),
          0,
        );
        const stamp = (
          await db.query<{ timely: boolean; expired: boolean }>(
            "SELECT answers_saved_at<=expires_at AS timely,expires_at<clock_timestamp() AS expired FROM learning_attempts WHERE id=$1",
            [timely.id],
          )
        ).rows[0]!;
        assert.deepEqual(stamp, { timely: true, expired: true });
        assert.equal(
          (await checkpoints.submit(timely.p, timely.id, {}, true)).score,
          70,
        );
      },
    );
    await t.test(
      "native initial placement cannot autosave after the deadline even if the earlier expiry read was valid",
      async (t) => {
        if (db.mode !== "postgres")
          return t.skip(
            "Actual PostgreSQL transaction clock boundary required",
          );
        const p = principal();
        await legacy.enroll(p, { courseId, goals: [] });
        const placement = await legacy.issuePlacement(p, courseId);
        const frozen = (
          await db.query<{
            content: { questions: { id: string; answer: string }[] };
          }>("SELECT content FROM learning_attempts WHERE id=$1", [
            placement.id,
          ])
        ).rows[0]!.content;
        const delayedPlacement = await createLearningRepository({
          ...db,
          transaction: (work) =>
            db.transaction((tx) =>
              work({
                exec: tx.exec,
                query: async <T>(sql: string, parameters?: unknown[]) => {
                  const result = await tx.query<T>(sql, parameters);
                  if (
                    sql.startsWith(
                      "SELECT expires_at>clock_timestamp() AS valid",
                    )
                  )
                    await tx.query("SELECT pg_sleep(0.5)");
                  return result;
                },
              }),
            ),
        });
        await db.query(
          "UPDATE learning_attempts SET expires_at=clock_timestamp()+interval '400 milliseconds' WHERE id=$1",
          [placement.id],
        );
        await assert.rejects(
          delayedPlacement.savePlacementAnswers(
            p,
            placement.id,
            { [frozen.questions[0]!.id]: frozen.questions[0]!.answer },
            0,
          ),
          errorCode("ATTEMPT_EXPIRED"),
        );
        const saved = (
          await db.query(
            "SELECT answer_revision,saved_answers FROM learning_attempts WHERE id=$1",
            [placement.id],
          )
        ).rows[0]!;
        assert.equal(saved.answer_revision, 0);
        assert.deepEqual(saved.saved_answers, {});
      },
    );
    await t.test(
      "late deadline recovery credits the actual saved-work day instead of manufacturing a current streak day",
      async () => {
        const p = await makeLearner();
        const snapshot = (
          await db.query<{
            content: {
              form: CheckpointForm;
              timing: { durationSeconds: number };
            };
          }>("SELECT content FROM learning_attempts WHERE id=$1", [first.id])
        ).rows[0]!.content;
        const id = randomUUID();
        const accepted = await answers(first.id, 14);
        await db.query(
          `WITH stamp AS MATERIALIZED (SELECT clock_timestamp()-interval '3 days' AS accepted_at)
         INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at,created_at,scope,checkpoint_release_id,saved_answers,answer_revision,answers_saved_at)
         SELECT $1,$2,$3,NULL,'en','exam',$4,stamp.accepted_at+interval '1 second',stamp.accepted_at+(1-$5)*interval '1 second','course-checkpoint',$6,$7,1,stamp.accepted_at FROM stamp`,
          [
            id,
            p.userId,
            courseId,
            JSON.stringify(snapshot),
            snapshot.timing.durationSeconds,
            releaseId,
            JSON.stringify(accepted),
          ],
        );
        assert.equal((await checkpoints.submit(p, id, {}, true)).score, 70);
        const dates = (
          await db.query<{ credited: string; accepted: string; today: string }>(
            `SELECT d.day AS credited,to_char(a.answers_saved_at AT TIME ZONE 'Asia/Saigon','YYYY-MM-DD') AS accepted,
         to_char(clock_timestamp() AT TIME ZONE 'Asia/Saigon','YYYY-MM-DD') AS today
         FROM daily_credits d JOIN learning_attempts a ON a.user_id=d.user_id WHERE a.id=$1`,
            [id],
          )
        ).rows;
        assert.equal(dates.length, 1);
        assert.equal(dates[0]!.credited, dates[0]!.accepted);
        assert.notEqual(dates[0]!.credited, dates[0]!.today);
      },
    );
    await t.test(
      "settled checkpoint attempts and result documents cannot be silently rewritten or deleted",
      async () => {
        await assert.rejects(
          db.query(
            "UPDATE learning_results SET result='{}'::jsonb WHERE attempt_id=$1",
            [first.id],
          ),
        );
        await assert.rejects(
          db.query("DELETE FROM learning_results WHERE attempt_id=$1", [
            first.id,
          ]),
        );
        await assert.rejects(
          db.query(
            "UPDATE learning_attempts SET submitted_at=NULL,payload_hash=NULL WHERE id=$1",
            [first.id],
          ),
        );
      },
    );
    await t.test(
      "pausing new issuance keeps durable replay, active autosave, settlement and skill history available",
      async () => {
        const p = await makeLearner();
        const input = await prepare(p);
        const active = await checkpoints.issue(p, courseId, input);
        const paused = await createCourseCheckpointRepository(db, {
          publicRoot: media.root,
          issuanceEnabled: false,
        });
        const before = await paused.eligibility(p, courseId);
        assert.ok(before.blockers.includes("assessment-paused"));
        assert.equal(before.activeAttemptId, active.id);
        assert.deepEqual(await paused.issue(p, courseId, input), active);
        await paused.saveAnswers(p, active.id, await answers(active.id, 14), 0);
        assert.equal(
          (await paused.submit(p, active.id, await answers(active.id, 14)))
            .score,
          70,
        );
        const after = await paused.eligibility(p, courseId);
        assert.equal(after.preview, null);
        assert.ok(after.blockers.includes("assessment-paused"));
        await assert.rejects(
          paused.issue(p, courseId, {
            ...input,
            requestId: randomUUID(),
            retakeOf: active.id,
          }),
          errorCode("CHECKPOINTS_UNAVAILABLE"),
        );
        assert.equal(
          (await paused.skillProfile(p, courseId)).formal!.attemptId,
          active.id,
        );
      },
    );
  } finally {
    await db.close();
    await cleanupCheckpointMedia(media.root);
  }
});
