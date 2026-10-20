import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { openDatabase } from "../../packages/runtime/database.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import { createLearningRepository } from "../../apps/learning/repository.js";
import { createCommunityRepository } from "../../apps/community/repository.js";
import { publishFixtureCurriculum } from "../fixtures/curriculum-head.js";
import { lessons, type ContentLesson } from "../../apps/learning/content.js";
import { createLearningApp } from "../../apps/learning/app.js";
import { createCommunityApp } from "../../apps/community/app.js";

test("native domain observation adapters use actual owned attempts and accepted answers without changing grades", async (t) => {
  const learningModule =
    await import("../../apps/learning/exam-observations.js").catch(() => null);
  const communityModule =
    await import("../../apps/community/exam-observations.js").catch(() => null);
  assert.equal(
    typeof learningModule?.createLearningObservations,
    "function",
    "Actual Learning observation adapter is required",
  );
  assert.equal(
    typeof communityModule?.createCommunityObservations,
    "function",
    "Actual Community observation adapter is required",
  );
  const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(target.hostname, "127.0.0.1");
  assert.equal(target.port, "5449");
  assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "domain-observation-native",
    postgresUrl: target.href,
  });
  await db.exec("CREATE SCHEMA community_fixture");
  const communityTarget = new URL(target);
  communityTarget.searchParams.set(
    "options",
    "-csearch_path=community_fixture",
  );
  const communityDb = await openDatabase({
    name: "community-observation-native",
    postgresUrl: communityTarget.href,
  });
  const owner: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  const stranger: Principal = { ...owner, userId: randomUUID() };
  const isCode = (code: string) => (error: unknown) =>
    error instanceof AppError && error.code === code;
  try {
    const learning = await createLearningRepository(db);
    const community = await createCommunityRepository(communityDb);
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version IN ('learning-011','community-004')",
        )
      ).rows.length,
      0,
      "Default repositories do not enable observations",
    );
    await t.test(
      "default-off applications do not install new observation migrations",
      async () => {
        const secret = "disabled-observation-fixture-secret";
        const app = await createLearningApp({
          db,
          secret,
          authorize: async (p) => p,
          courseCheckpoints: { enabled: false },
          examObservations: { enabled: false },
        });
        const other = await createCommunityApp({
          db: communityDb,
          secret,
          authorize: async (p) => p,
          examObservations: { enabled: false },
        });
        const headers = {
          authorization: `Bearer ${signAssertion(owner, secret)}`,
        };
        try {
          assert.equal(
            (
              await app.inject({
                url: `/v1/attempts/${randomUUID()}/observations`,
                headers,
              })
            ).statusCode,
            503,
          );
          assert.equal(
            (
              await other.inject({
                url: `/v1/matches/${randomUUID()}/observations`,
                headers,
              })
            ).statusCode,
            503,
          );
          assert.equal(
            (
              await db.query(
                "SELECT 1 FROM schema_migrations WHERE version='learning-011'",
              )
            ).rows.length,
            0,
          );
          assert.equal(
            (
              await communityDb.query(
                "SELECT 1 FROM schema_migrations WHERE version='community-004'",
              )
            ).rows.length,
            0,
          );
        } finally {
          await app.close();
          await other.close();
        }
      },
    );
    const observedLearning =
      await learningModule!.createLearningObservations(db);
    const observedCommunity =
      await communityModule!.createCommunityObservations(communityDb);
    const courseId = "en-a1";
    await publishFixtureCurriculum(
      db,
      courseId,
      lessons.filter((l) => l.courseId === courseId),
    );
    await learning.enroll(owner, { courseId, goals: [] });
    const placement = await learning.issuePlacement(owner, courseId);
    await t.test(
      "placement lease is frozen to actual owner and server-issued source",
      async () => {
        const epoch = randomUUID();
        assert.equal(
          (await observedLearning.claim(owner, placement.id, epoch)).scope,
          "placement",
        );
        await assert.rejects(
          observedLearning.claim(stranger, placement.id, randomUUID()),
          isCode("ATTEMPT_NOT_FOUND"),
        );
        await assert.rejects(
          observedLearning.append(owner, placement.id, {
            sessionEpoch: epoch,
            reportedDroppedThrough: 0,
            events: [
              {
                eventId: randomUUID(),
                sequence: 1,
                kind: "question-enter",
                elapsedMs: 0,
                questionId: "foreign",
              },
            ],
          }),
          isCode("INVALID_OBSERVATION"),
        );
        const content = (
          await db.query<{ content: ContentLesson }>(
            "SELECT content FROM learning_attempts WHERE id=$1",
            [placement.id],
          )
        ).rows[0]!.content;
        const q = content.questions.find((q) => q.type === "choice")!;
        const wrong = q.options!.find((value: string) => value !== q.answer);
        assert.ok(wrong);
        await learning.submit(owner, placement.id, { [q.id]: wrong });
        assert.deepEqual(
          (
            await db.query(
              "SELECT observation_answered_ids FROM learning_attempts WHERE id=$1",
              [placement.id],
            )
          ).rows[0]!.observation_answered_ids,
          [q.id],
          "Incorrect but answered is distinct from blank",
        );
        const summary = await observedLearning.summary(owner, placement.id);
        assert.equal(summary.meanAnswerMs, null);
        assert.ok(summary.flags.includes("incomplete-answered-timing"));
        await assert.rejects(
          observedLearning.claim(owner, placement.id, randomUUID()),
          isCode("OBSERVATION_CLOSED"),
        );
      },
    );
    await t.test(
      "actual lesson-exam grading and saved observation timing stay independent",
      async () => {
        const lesson = lessons.find((l) => l.courseId === courseId)!;
        const attempt = await learning.issue(owner, {
          lessonId: lesson.id,
          mode: "exam",
        });
        const epoch = randomUUID();
        assert.equal(
          (await observedLearning.claim(owner, attempt.id, epoch)).scope,
          "lesson-exam",
        );
        const q = lesson.questions[0]!;
        await delay(40);
        await observedLearning.append(owner, attempt.id, {
          sessionEpoch: epoch,
          reportedDroppedThrough: 0,
          events: [
            {
              eventId: randomUUID(),
              sequence: 1,
              kind: "visible",
              elapsedMs: 0,
            },
            {
              eventId: randomUUID(),
              sequence: 2,
              kind: "question-enter",
              elapsedMs: 1,
              questionId: q.id,
            },
            {
              eventId: randomUUID(),
              sequence: 3,
              kind: "question-leave",
              elapsedMs: 20,
              questionId: q.id,
            },
            {
              eventId: randomUUID(),
              sequence: 4,
              kind: "session-end",
              elapsedMs: 21,
            },
          ],
        });
        const answers = { [q.id]: q.answer };
        const result = await learning.submit(owner, attempt.id, answers);
        const stored = await db.query(
          "SELECT result FROM learning_results WHERE attempt_id=$1",
          [attempt.id],
        );
        const summary = await observedLearning.summary(owner, attempt.id);
        assert.equal(summary.meanAnswerMs, 19);
        assert.equal(summary.assurance, "client-reported");
        assert.deepEqual(
          (
            await db.query(
              "SELECT observation_answered_ids FROM learning_attempts WHERE id=$1",
              [attempt.id],
            )
          ).rows[0]!.observation_answered_ids,
          [q.id],
        );
        assert.deepEqual(
          await learning.submit(owner, attempt.id, answers),
          result,
        );
        assert.deepEqual(
          (
            await db.query(
              "SELECT result FROM learning_results WHERE attempt_id=$1",
              [attempt.id],
            )
          ).rows,
          stored.rows,
        );
        await db.query(
          "UPDATE learning_attempts SET observation_answered_ids=NULL WHERE id=$1",
          [attempt.id],
        );
        const historical = await observedLearning.summary(owner, attempt.id);
        assert.equal(historical.quality, "partial");
        assert.equal(historical.meanAnswerMs, null);
        assert.ok(
          historical.flags.includes("missing-accepted-answers"),
          "Historical answers cannot be reconstructed from correct/incorrect feedback",
        );
        const practice = await learning.issue(owner, {
          lessonId: lesson.id,
          mode: "practice",
        });
        await assert.rejects(
          observedLearning.claim(owner, practice.id, randomUUID()),
          isCode("OBSERVATION_NOT_FORMAL"),
        );
      },
    );
    await t.test(
      "ranked epochs use actual start rather than lobby creation and each participant has private timing",
      async () => {
        for (const p of [owner, stranger])
          await community.enqueue(p, { mode: "ranked", language: "zh" });
        const current = await community.current(owner);
        const matchId = current.match!.id;
        await assert.rejects(
          observedCommunity.claim(owner, matchId, randomUUID()),
          isCode("OBSERVATION_NOT_STARTED"),
        );
        await community.ready(owner, matchId);
        await community.ready(stranger, matchId);
        const a = await observedCommunity.claim(owner, matchId, randomUUID());
        const b = await observedCommunity.claim(
          stranger,
          matchId,
          randomUUID(),
        );
        assert.equal(a.scope, "ranked");
        assert.equal(b.scope, "ranked");
        const match = (
          await communityDb.query<{
            exam_started_at: Date;
            questions: ContentLesson["questions"];
          }>("SELECT * FROM matches WHERE id=$1", [matchId])
        ).rows[0]!;
        assert.ok(match.exam_started_at);
        const q = match.questions[0]!;
        const answers = {
          [q.id]: q.options!.find((value: string) => value !== q.answer)!,
        };
        const result = await community.submit(owner, matchId, answers);
        assert.deepEqual(
          (
            await communityDb.query(
              "SELECT observation_answered_ids FROM match_submissions WHERE match_id=$1 AND user_id=$2",
              [matchId, owner.userId],
            )
          ).rows[0]!.observation_answered_ids,
          [q.id],
        );
        assert.equal(
          (await observedCommunity.summary(owner, matchId)).meanAnswerMs,
          null,
        );
        await assert.rejects(
          observedCommunity.claim(owner, matchId, randomUUID()),
          isCode("OBSERVATION_CLOSED"),
        );
        assert.deepEqual(
          await community.submit(owner, matchId, answers),
          result,
        );
        await assert.rejects(
          observedCommunity.summary(stranger, matchId, owner.userId),
          isCode("FORBIDDEN"),
        );
        assert.equal(
          (
            await observedCommunity.summary(
              { ...stranger, role: "admin" },
              matchId,
              owner.userId,
            )
          ).assurance,
          "client-reported",
        );
      },
    );
    await t.test(
      "actual HTTP observation routes enforce ownership strict payloads and private cache control",
      async () => {
        const secret = "domain-observation-http-fixture-secret";
        const app = await createLearningApp({
          db,
          secret,
          authorize: async (p) => p,
          courseCheckpoints: { enabled: false },
        });
        const communityApp = await createCommunityApp({
          db: communityDb,
          secret,
          authorize: async (p) => p,
        });
        const headers = (p = owner) => ({
          authorization: `Bearer ${signAssertion(p, secret)}`,
        });
        try {
          const fresh = await learning.issue(owner, {
            lessonId: lessons.filter((l) => l.courseId === courseId)[1]!.id,
            mode: "exam",
          });
          const epoch = randomUUID();
          const claim = await app.inject({
            method: "POST",
            url: `/v1/attempts/${fresh.id}/observation-session`,
            headers: headers(),
            payload: { sessionEpoch: epoch },
          });
          assert.equal(claim.statusCode, 200);
          assert.equal(claim.json().data.scope, "lesson-exam");
          assert.equal(
            (
              await app.inject({
                method: "POST",
                url: `/v1/attempts/${fresh.id}/observation-session`,
                headers: headers(),
                payload: { sessionEpoch: randomUUID() },
              })
            ).statusCode,
            409,
          );
          assert.equal(
            (
              await app.inject({
                method: "POST",
                url: `/v1/attempts/${fresh.id}/observations`,
                headers: headers(),
                payload: {
                  sessionEpoch: epoch,
                  reportedDroppedThrough: 0,
                  events: [
                    {
                      eventId: randomUUID(),
                      sequence: 1,
                      kind: "visible",
                      elapsedMs: 0,
                    },
                  ],
                },
              })
            ).statusCode,
            200,
          );
          const first = await app.inject({
            url: `/v1/attempts/${placement.id}/observations`,
            headers: headers(),
          });
          assert.equal(
            first.statusCode,
            200,
            "Existing observation schema remains readable when issuance flag is off",
          );
          assert.equal(first.headers["cache-control"], "private, no-store");
          assert.equal(first.json().data.assurance, "client-reported");
          assert.equal(
            (
              await app.inject({
                url: `/v1/attempts/${placement.id}/observations`,
                headers: headers(stranger),
              })
            ).statusCode,
            404,
          );
          assert.equal(
            (
              await app.inject({
                url: `/v1/attempts/${placement.id}/observations?ownerId=${owner.userId}`,
                headers: headers(stranger),
              })
            ).statusCode,
            403,
          );
          assert.equal(
            (
              await app.inject({
                url: `/v1/attempts/${placement.id}/observations?ownerId=${owner.userId}`,
                headers: headers({ ...stranger, role: "admin" }),
              })
            ).statusCode,
            200,
          );
          assert.equal(
            (
              await app.inject({
                method: "POST",
                url: `/v1/attempts/${placement.id}/observations`,
                headers: headers(),
                payload: {
                  sessionEpoch: randomUUID(),
                  events: [],
                  reportedDroppedThrough: 0,
                  clipboard: "private",
                },
              })
            ).statusCode,
            400,
          );
          const matchId = (
            await communityDb.query("SELECT id FROM matches LIMIT 1")
          ).rows[0]!.id;
          const ranked = await communityApp.inject({
            url: `/v1/matches/${matchId}/observations`,
            headers: headers(),
          });
          assert.equal(ranked.statusCode, 200);
          assert.equal(ranked.headers["cache-control"], "private, no-store");
        } finally {
          await app.close();
          await communityApp.close();
        }
      },
    );
  } finally {
    await communityDb.close();
    await db.close();
  }
});
