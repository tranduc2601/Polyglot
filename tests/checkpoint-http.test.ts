import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { createLearningObservations } from "../apps/learning/exam-observations.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { lessons, type ContentLesson } from "../apps/learning/content.js";
import type { CheckpointForm } from "../apps/learning/checkpoint-form.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  checkpointMediaFixture,
  cleanupCheckpointMedia,
} from "./fixtures/checkpoint-media.js";

test("checkpoint HTTP: gated activation, authenticated scoped protocol and recovery through an updated paused node", async () => {
  const postgresUrl = process.env.CHECKPOINT_NATIVE_TEST_URL;
  if (postgresUrl) {
    const target = new URL(postgresUrl);
    assert.equal(target.hostname, "127.0.0.1");
    assert.equal(target.port, "5449");
    assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  }
  const db = await openDatabase({
    name: "checkpoint-http-source",
    postgresUrl,
  });
  const tutorDb = await openDatabase({
    name: "checkpoint-http-tutor-source",
    postgresUrl,
  });
  const units = lessons.filter((l) => l.courseId === "en-everyday");
  const media = await checkpointMediaFixture(units);
  const secret = "checkpoint-http-fixture-secret-32chars";
  const owner = randomUUID();
  const headers = (userId = owner) => ({
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  });
  const start = (enabled: boolean) =>
    createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      courseCheckpoints: { enabled, publicRoot: media.root },
    });
  const paused = await start(false);
  let enabled: Awaited<ReturnType<typeof start>> | undefined;
  let tutor: Awaited<ReturnType<typeof createTutorApp>> | undefined;
  try {
    const releaseId = await publishFixtureCurriculum(db, "en-everyday", units);
    assert.equal(
      (
        await paused.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(),
          payload: { courseId: "en-everyday", goals: [] },
        })
      ).statusCode,
      201,
    );
    const placement = (
      await paused.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(),
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    const placementSnapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [placement.id],
      )
    ).rows[0]!.content;
    assert.equal(
      (
        await paused.inject({
          method: "POST",
          url: `/v1/attempts/${placement.id}/submit`,
          headers: headers(),
          payload: {
            answers: Object.fromEntries(
              placementSnapshot.questions.map((q) => [q.id, q.answer]),
            ),
          },
        })
      ).statusCode,
      200,
    );
    await db.query(
      "UPDATE enrollments SET completed_lessons=$2 WHERE user_id=$1",
      [
        owner,
        JSON.stringify([
          ...units.slice(0, 13).map((l) => l.id),
          units[0]!.id,
          "optional-not-required",
        ]),
      ],
    );
    const before = await paused.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/checkpoint/eligibility",
      headers: headers(),
    });
    assert.equal(before.statusCode, 503);
    assert.equal(before.json().error.code, "CHECKPOINTS_UNAVAILABLE");
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version='learning-010'",
        )
      ).rows.length,
      0,
      "Disabled startup cannot apply010duringP07",
    );
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: "/v1/courses/en-everyday",
          headers: headers(),
        })
      ).json().data.checkpointAvailable,
      false,
    );

    enabled = await start(true);
    const repository = await createLearningRepository(db);
    let providerCalls = 0;
    let lastProviderQuestion = "";
    let lastPracticeQuestion: unknown;
    let duringInference: (() => Promise<void>) | undefined;
    const scopedLesson = units[0]!;
    tutor = await createTutorApp({
      db: tutorDb,
      secret,
      authorize: async (p) => p,
      context: {
        examActive: (p) => repository.activeExam(p),
        practiceContext: (p, attemptId, questionId) =>
          repository.checkpointPracticeContext(p, attemptId, questionId),
        lesson: async (id, principal, version) => {
          assert.ok(
            principal && version,
            "Checkpoint assistance must request an owned exact version",
          );
          return repository.ownedLessonVersion(principal, id, version);
        },
      },
      provider: {
        kind: "local",
        shouldCall: () => true,
        answer: async ({ lesson, question, ...input }) => {
          providerCalls++;
          lastProviderQuestion = question;
          lastPracticeQuestion = (input as {practiceQuestion?: unknown}).practiceQuestion;
          assert.equal(lesson.id, scopedLesson.id);
          assert.equal(lesson.version, scopedLesson.version);
          await duringInference?.();
          return "I agrees with am in the source sentence.";
        },
      },
    });
    const scope = {
      kind: "lesson",
      lessonId: scopedLesson.id,
      version: scopedLesson.version,
    };
    const helpInput = {
      scope,
      requestId: randomUUID(),
      locale: "en",
      question: "Why is am used after I in the sentence?",
    };
    const ask = (input = helpInput, userId = owner) =>
      tutor!.inject({
        method: "POST",
        url: "/v1/tutor/chat",
        headers: headers(userId),
        payload: input,
      });
    const ordinaryHelp = await ask();
    assert.equal(ordinaryHelp.statusCode, 200, ordinaryHelp.body);
    assert.equal(providerCalls, 1);
    assert.equal(
      (await ask({ ...helpInput, requestId: randomUUID() }, randomUUID()))
        .statusCode,
      403,
    );
    assert.equal(
      providerCalls,
      1,
      "Another account cannot borrow the owned source context",
    );
    const getEligibility = () =>
      enabled!.inject({
        method: "GET",
        url: "/v1/courses/en-everyday/checkpoint/eligibility",
        headers: headers(),
      });
    assert.equal((await getEligibility()).json().data.completed, 13);
    const ineligible = await enabled.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: {
        requestId: randomUUID(),
        releaseId,
        previewId: "0".repeat(64),
      },
    });
    assert.equal(ineligible.statusCode, 409);
    assert.equal(ineligible.json().error.code, "CHECKPOINT_INELIGIBLE");
    await db.query(
      "UPDATE enrollments SET completed_lessons=$2 WHERE user_id=$1",
      [owner, JSON.stringify(units.slice(0, 14).map((l) => l.id))],
    );
    const eligibility = await getEligibility();
    assert.equal(eligibility.statusCode, 200);
    assert.equal(eligibility.headers["cache-control"], "private, no-store");
    const ready = eligibility.json().data;
    assert.equal(ready.eligible, true);
    const input = {
      requestId: randomUUID(),
      releaseId,
      previewId: ready.preview.id,
      mode: "exam",
    };
    const receiptUrl = `/v1/courses/en-everyday/checkpoint/receipts/${input.requestId}`;
    const beforeReceipt = await enabled.inject({
      url: receiptUrl,
      headers: headers(),
    });
    assert.equal(
      beforeReceipt.statusCode,
      200,
      "Unknown issuance must be recoverable without a POST that starts a deadline",
    );
    assert.equal(beforeReceipt.json().data, null);
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM checkpoint_issue_receipts WHERE request_id=$1",
          [input.requestId],
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (
        await enabled.inject({
          method: "POST",
          url: "/v1/courses/en-everyday/checkpoint/attempts",
          headers: headers(),
          payload: { ...input, eligible: true, serverTime: "2099-01-01" },
        })
      ).statusCode,
      400,
    );
    const issued = await enabled.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: input,
    });
    assert.equal(issued.statusCode, 201);
    const attempt = issued.json().data;
    const observations = await createLearningObservations(db);
    assert.equal(
      (
        await observations.claim(
          { userId: owner, role: "learner", sessionId: randomUUID() },
          attempt.id,
          randomUUID(),
        )
      ).scope,
      "course-checkpoint",
    );
    const migratedObservation = await paused.inject({
      url: `/v1/attempts/${attempt.id}/observations`,
      headers: headers(),
    });
    assert.equal(
      migratedObservation.statusCode,
      200,
      "A paused node discovers observation schema installed after startup",
    );
    const receipt = await enabled.inject({
      url: receiptUrl,
      headers: headers(),
    });
    assert.equal(receipt.statusCode, 200);
    assert.equal(receipt.headers["cache-control"], "private, no-store");
    assert.deepEqual(receipt.json().data, attempt);
    assert.equal(
      (
        await enabled.inject({
          url: receiptUrl,
          headers: headers(randomUUID()),
        })
      ).json().data,
      null,
    );
    assert.equal(
      (
        await enabled.inject({
          url: receiptUrl.replace("en-everyday", "en-c2"),
          headers: headers(),
        })
      ).json().data,
      null,
    );
    const formalHelp = await ask();
    assert.equal(formalHelp.statusCode, 403, formalHelp.body);
    assert.equal(formalHelp.json().error.code, "EXAM_NO_HINTS");
    assert.equal(
      providerCalls,
      1,
      "Even a stored answer replay is forbidden while a checkpoint exam is active",
    );
    const formalHistory = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/threads/resolve",
      headers: headers(),
      payload: { scope },
    });
    assert.equal(formalHistory.statusCode, 403);
    assert.equal(attempt.scope, "course-checkpoint");
    assert.equal(attempt.questions.length, 20);
    assert.ok(!("lessonId" in attempt));
    assert.ok(
      attempt.questions.every(
        (q: Record<string, unknown>) => !("answer" in q) && !("feedback" in q),
      ),
    );
    const activeUrl =
      "/v1/attempts/active?scope=course-checkpoint&courseId=en-everyday";
    const active = await enabled.inject({
      method: "GET",
      url: activeUrl,
      headers: headers(),
    });
    assert.equal(active.statusCode, 200);
    assert.equal(active.json().data.id, attempt.id);
    assert.equal(active.headers["cache-control"], "private, no-store");
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: "/v1/attempts/active?courseId=en-everyday",
          headers: headers(),
        })
      ).json().data,
      null,
      "Legacy query still means placement",
    );
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: "/v1/attempts/active?scope=course-checkpoint",
          headers: headers(),
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: `/v1/attempts/${attempt.id}`,
          headers: headers(randomUUID()),
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await enabled.inject({
          method: "GET",
          url: "/v1/learning-policy",
          headers: headers(),
        })
      ).json().data.examActive,
      true,
    );

    // This app started before010. Updated paused nodes must discover its read/settlement protocol.
    const resumed = await paused.inject({
      method: "GET",
      url: activeUrl,
      headers: headers(),
    });
    assert.equal(resumed.statusCode, 200);
    assert.equal(resumed.json().data.id, attempt.id);
    const pausedEligibility = await paused.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/checkpoint/eligibility",
      headers: headers(),
    });
    assert.ok(
      pausedEligibility.json().data.blockers.includes("assessment-paused"),
    );
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: "/v1/courses/en-everyday",
          headers: headers(),
        })
      ).json().data.checkpointAvailable,
      true,
      "Paused migrated nodes keep the learner recovery entry visible",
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
    const saved = await paused.inject({
      method: "PUT",
      url: `/v1/attempts/${attempt.id}/answers`,
      headers: headers(),
      payload: { answers, expectedRevision: 0 },
    });
    assert.equal(saved.statusCode, 200);
    const restored = await paused.inject({
      method: "GET",
      url: `/v1/attempts/${attempt.id}`,
      headers: headers(),
    });
    assert.deepEqual(restored.json().data.savedAnswers, answers);
    const submitted = await paused.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/submit`,
      headers: headers(),
      payload: { answers },
    });
    assert.equal(submitted.statusCode, 200);
    const result = submitted.json().data;
    assert.equal(result.score, 70);
    const timing = await observations.summary(
      { userId: owner, role: "learner", sessionId: randomUUID() },
      attempt.id,
    );
    assert.equal(timing.meanAnswerMs, null);
    assert.ok(timing.flags.includes("incomplete-answered-timing"));
    assert.ok(
      !timing.flags.includes("missing-accepted-answers"),
      "Actual checkpoint submitted answers remain authoritative",
    );
    assert.deepEqual(
      (await paused.inject({ url: receiptUrl, headers: headers() })).json().data
        .result,
      result,
    );
    assert.equal(result.checkpoint.grant.targetCourseId, "en-a1");
    const nextUnits = lessons.filter((lesson) => lesson.courseId === "en-a1");
    await publishFixtureCurriculum(db, "en-a1", nextUnits);
    assert.equal((await enabled.inject({
      method: "POST", url: "/v1/enrollments", headers: headers(),
      payload: { courseId: "en-a1", goals: [] },
    })).statusCode, 201);
    const entered = await enabled.inject({
      method: "POST", url: "/v1/attempts", headers: headers(),
      payload: { lessonId: nextUnits[0]!.id, mode: "practice" },
    });
    assert.equal(entered.statusCode, 201, "Earned course entry must permit lessons without another placement");
    await enabled.inject({ method: "POST", url: `/v1/attempts/${entered.json().data.id}/cancel`, headers: headers(), payload: {} });
    const entryCourse = (await enabled.inject({ url: "/v1/courses/en-a1", headers: headers() })).json().data;
    assert.equal(entryCourse.access.entryAssessmentRequired, false);
    assert.equal(entryCourse.access.placementLevel, null, "Earned access must not invent placement evidence");
    assert.equal((await repository.course("en-a1")).access?.entryAssessmentRequired, true);
    const nextPlan = (await enabled.inject({ url: "/v1/study-plan", headers: headers() })).json().data.enrollments.find((e: {courseId: string}) => e.courseId === "en-a1");
    assert.equal(nextPlan.status, "ready");
    assert.equal(nextPlan.next.id, nextUnits[0]!.id);
    assert.equal(nextPlan.placementLevel, null);
    const nextReadiness = (await enabled.inject({ url: "/v1/courses/en-a1/checkpoint/eligibility", headers: headers() })).json().data;
    assert.ok(!nextReadiness.blockers.includes("placement-required"));
    const nextTask = nextUnits[0]!.unit!.tasks.find((task) => task.kind === "writing")!;
    const work = await enabled.inject({
      method: "POST", url: "/v1/work", headers: headers(),
      payload: { requestId: randomUUID(), lessonId: nextUnits[0]!.id, lessonVersion: nextUnits[0]!.version, taskId: nextTask.id, expectedRevision: 0, text: nextTask.model, checks: [], action: "save" },
    });
    assert.equal(work.statusCode, 200, "Earned entry must also permit owned productive work");
    assert.deepEqual(
      (
        await paused.inject({
          method: "POST",
          url: `/v1/attempts/${attempt.id}/submit`,
          headers: headers(),
          payload: { answers },
        })
      ).json().data,
      result,
    );
    const newWhilePaused = await paused.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: { ...input, requestId: randomUUID(), retakeOf: attempt.id },
    });
    assert.equal(newWhilePaused.statusCode, 503);
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: `/v1/attempts/${attempt.id}`,
          headers: headers(),
        })
      ).json().data.result.score,
      70,
    );
    const profile = await paused.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/skill-profile",
      headers: headers(),
    });
    assert.equal(profile.statusCode, 200);
    assert.equal(profile.json().data.formal.attemptId, attempt.id);
    assert.equal(profile.headers["cache-control"], "private, no-store");
    const history = (
      await paused.inject({
        method: "GET",
        url: "/v1/history",
        headers: headers(),
      })
    ).json().data;
    const record = history.find((r: { id: string }) => r.id === attempt.id);
    assert.equal(record.scope, "course-checkpoint");
    assert.ok(record.title.vi);
    assert.equal(
      (
        await paused.inject({
          method: "GET",
          url: "/v1/learning-policy",
          headers: headers(),
        })
      ).json().data.examActive,
      false,
    );
    const raceInput = { ...helpInput, requestId: randomUUID() };
    let raceAttemptId: string | undefined;
    duringInference = async () => {
      const next = (await getEligibility()).json().data;
      const issuedDuringHelp = await enabled!.inject({
        method: "POST",
        url: "/v1/courses/en-everyday/checkpoint/attempts",
        headers: headers(),
        payload: {
          requestId: randomUUID(),
          releaseId,
          previewId: next.preview.id,
          retakeOf: next.preview.retakeOf,
        },
      });
      assert.equal(issuedDuringHelp.statusCode, 201, issuedDuringHelp.body);
      raceAttemptId = issuedDuringHelp.json().data.id;
    };
    const withheld = await ask(raceInput);
    assert.equal(withheld.statusCode, 403, withheld.body);
    assert.equal(withheld.json().error.code, "EXAM_NO_HINTS");
    assert.equal(providerCalls, 2);
    assert.equal(
      (
        await tutorDb.query(
          "SELECT 1 FROM assistant_messages WHERE user_id=$1 AND request_id=$2",
          [owner, raceInput.requestId],
        )
      ).rows.length,
      0,
      "An exam starting during inference must prevent response and history publication",
    );
    assert.ok(raceAttemptId);
    await enabled.inject({
      method: "POST",
      url: `/v1/attempts/${raceAttemptId}/cancel`,
      headers: headers(),
      payload: {},
    });
    duringInference = undefined;
    const practiceReady = (
      await enabled.inject({
        method: "GET",
        url: "/v1/courses/en-everyday/checkpoint/eligibility?mode=practice",
        headers: headers(),
      })
    ).json().data;
    const practiceIssued = await enabled.inject({
      method: "POST",
      url: "/v1/courses/en-everyday/checkpoint/attempts",
      headers: headers(),
      payload: {
        mode: "practice",
        requestId: randomUUID(),
        releaseId,
        previewId: practiceReady.preview.id,
        retakeOf: practiceReady.preview.retakeOf,
      },
    });
    assert.equal(practiceIssued.statusCode, 201, practiceIssued.body);
    const practice = practiceIssued.json().data;
    assert.equal(practice.mode, "practice");
    assert.ok(!("practiceSources" in practice));
    assert.ok(!("practiceSources" in attempt));
    const frozenPractice = (
      await db.query<{ content: { form: CheckpointForm } }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [practice.id],
      )
    ).rows[0]!.content.form;
    const assistedSource = frozenPractice.sources.find(
      (s) => s.lessonId === scopedLesson.id,
    )!;
    assert.equal(assistedSource.lessonVersion, scopedLesson.version);
    const practiceHelp = await ask({ ...helpInput, requestId: randomUUID() });
    assert.equal(practiceHelp.statusCode, 200, practiceHelp.body);
    assert.equal(
      providerCalls,
      3,
      "Assisted practice keeps owned exact-version lesson help available",
    );
    const exactPractice = await enabled.inject({
      method: "GET",
      url: `/v1/attempts/${practice.id}/practice-context/${assistedSource.questionId}`,
      headers: headers(),
    });
    assert.equal(exactPractice.statusCode, 200, exactPractice.body);
    const exact = exactPractice.json().data;
    assert.equal(exact.attemptId, practice.id);
    assert.equal(exact.question.id, assistedSource.questionId);
    assert.equal(exact.lesson.id, scopedLesson.id);
    assert.equal(exact.lesson.version, scopedLesson.version);
    assert.ok(!("answer" in exact.question) && !("feedback" in exact.question));
    const practiceScope = {
      kind: "checkpointPractice",
      attemptId: practice.id,
      questionId: assistedSource.questionId,
    };
    const questionRequestId = randomUUID();
    const questionHelp = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: headers(),
      payload: {
        ...helpInput,
        requestId: questionRequestId,
        scope: practiceScope,
        question: "Explain this question without giving the answer.",
      },
    });
    assert.equal(questionHelp.statusCode, 200, questionHelp.body);
    assert.equal(providerCalls, 4);
    assert.equal(lastProviderQuestion, "Explain this question without giving the answer.");
    assert.deepEqual(lastPracticeQuestion, {
      prompt: exact.question.prompt,
      options: exact.question.options,
    });
    assert.match(
      questionHelp.json().data.scopeRevision,
      /^checkpoint-practice:/,
    );
    assert.equal(exactPractice.headers["cache-control"], "private, no-store");
    const helpHistory = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/threads/resolve",
      headers: headers(),
      payload: { scope: practiceScope },
    });
    assert.equal(helpHistory.statusCode, 200, helpHistory.body);
    assert.equal(helpHistory.json().data.messages.length, 1);
    assert.equal(
      helpHistory.json().data.messages[0].question,
      "Explain this question without giving the answer.",
    );
    const otherQuestion = practice.questions.find(
      (q: { id: string }) => q.id !== assistedSource.questionId,
    )!;
    const otherHistory = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/threads/resolve",
      headers: headers(),
      payload: { scope: { ...practiceScope, questionId: otherQuestion.id } },
    });
    assert.equal(otherHistory.statusCode, 200, otherHistory.body);
    assert.deepEqual(
      otherHistory.json().data.messages,
      [],
      "Practice question threads must stay separate",
    );
    for (const [url, userId, status] of [
      [
        `/v1/attempts/${attempt.id}/practice-context/${attempt.questions[0].id}`,
        owner,
        403,
      ],
      [
        `/v1/attempts/${practice.id}/practice-context/${assistedSource.questionId}`,
        randomUUID(),
        404,
      ],
      [
        `/v1/attempts/${practice.id}/practice-context/cp-${"0".repeat(32)}`,
        owner,
        404,
      ],
    ] as const)
      assert.equal(
        (await enabled.inject({ method: "GET", url, headers: headers(userId) }))
          .statusCode,
        status,
      );
    assert.equal(
      (
        await tutor.inject({
          method: "POST",
          url: "/v1/tutor/chat",
          headers: headers(),
          payload: {
            ...helpInput,
            requestId: randomUUID(),
            scope: { ...practiceScope, lessonId: "client-substitution" },
          },
        })
      ).statusCode,
      400,
    );
    assert.equal(providerCalls, 4);

    await enabled.inject({
      method: "POST",
      url: `/v1/attempts/${practice.id}/cancel`,
      headers: headers(),
      payload: {},
    });
    duringInference = async () => {
      const next = (await getEligibility()).json().data;
      const response = await enabled!.inject({
        method: "POST",
        url: "/v1/courses/en-everyday/checkpoint/attempts",
        headers: headers(),
        payload: {
          requestId: randomUUID(),
          releaseId,
          previewId: next.preview.id,
          retakeOf: next.preview.retakeOf,
        },
      });
      assert.equal(response.statusCode, 201, response.body);
      raceAttemptId = response.json().data.id;
    };
    const questionRaceId = randomUUID();
    const questionRace = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: headers(),
      payload: {
        ...helpInput,
        scope: practiceScope,
        requestId: questionRaceId,
      },
    });
    assert.equal(questionRace.statusCode, 403, questionRace.body);
    assert.equal(providerCalls, 5);
    assert.equal(
      (
        await tutorDb.query(
          "SELECT 1 FROM assistant_messages WHERE user_id=$1 AND request_id=$2",
          [owner, questionRaceId],
        )
      ).rows.length,
      0,
    );
    const practiceReplayDuringExam = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: headers(),
      payload: {
        ...helpInput,
        scope: practiceScope,
        requestId: questionRequestId,
        question: "Explain this question without giving the answer.",
      },
    });
    assert.equal(
      practiceReplayDuringExam.statusCode,
      403,
      practiceReplayDuringExam.body,
    );
    assert.equal(
      (
        await tutor.inject({
          method: "POST",
          url: "/v1/tutor/threads/resolve",
          headers: headers(),
          payload: { scope: practiceScope },
        })
      ).statusCode,
      403,
    );
    assert.equal(
      providerCalls,
      5,
      "No saved practice reply or history may bypass an active formal checkpoint",
    );
  } finally {
    if (tutor) await tutor.close();
    if (enabled) await enabled.close();
    await paused.close();
    await tutorDb.close();
    await db.close();
    await cleanupCheckpointMedia(media.root);
  }
});
