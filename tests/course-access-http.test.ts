import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { LightMyRequestResponse } from "fastify";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import {
  courses,
  lessons,
  type ContentLesson,
} from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";

test("course access: preserve existing access, allow verified advanced entry and reject direct lesson/work/Tutor bypass", async () => {
  const db = await openDatabase({
    name: "course-access-http",
    postgresUrl: process.env.CHECKPOINT_NATIVE_TEST_URL,
  });
  const secret = "course-access-fixture-secret-32characters";
  const legacyUnplaced = randomUUID();
  const old = randomUUID(),
    owner = randomUUID();
  const headers = (userId = owner) => ({
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  });
  const before = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    courseCheckpoints: { enabled: false },
  });
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    for (const course of courses.filter((c) => c.language === "en"))
      await publishFixtureCurriculum(
        db,
        course.id,
        lessons.filter((l) => l.courseId === course.id),
      );
    assert.equal(
      (
        await before.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(old),
          payload: { courseId: "en-c2", goals: [] },
        })
      ).statusCode,
      201,
    );
    assert.equal(
      (
        await before.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(legacyUnplaced),
          payload: { courseId: "en-c2", goals: [] },
        })
      ).statusCode,
      201,
    );
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1",
      [old],
    );
    app = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      courseCheckpoints: { enabled: true },
    });
    const lesson = lessons.find((l) => l.courseId === "en-c2")!;
    const stillUnplaced = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers: headers(legacyUnplaced),
      payload: { lessonId: lesson.id, mode: "practice" },
    });
    assert.equal(
      stillUnplaced.statusCode,
      409,
      "Legacy access without assessment must retain its original placement prerequisite",
    );
    assert.equal(stillUnplaced.json().error.code, "PLACEMENT_REQUIRED");
    assert.equal(
      (
        await app.inject({
          url: "/v1/courses/en-c2",
          headers: headers(legacyUnplaced),
        })
      ).json().data.access.entryAssessmentRequired,
      true,
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: `/v1/lessons/${lesson.id}`,
          headers: headers(old),
        })
      ).statusCode,
      200,
      "Legacy earned/previous access must not be revoked",
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(),
          payload: { courseId: "en-c2", goals: [] },
        })
      ).statusCode,
      201,
      "Course selection permits placement without granting lesson access",
    );
    const denied = await app.inject({
      method: "GET",
      url: `/v1/lessons/${lesson.id}`,
      headers: headers(),
    });
    assert.equal(denied.statusCode, 403);
    assert.equal(denied.json().error.code, "COURSE_ACCESS_REQUIRED");
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: `/v1/lessons/${lesson.id}/versions/${lesson.version}`,
          headers: headers(),
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/attempts",
          headers: headers(),
          payload: { lessonId: lesson.id, mode: "practice" },
        })
      ).statusCode,
      403,
    );
    const task = lesson.unit!.tasks.find((t) => t.kind === "writing")!;
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers: headers(),
          payload: {
            requestId: randomUUID(),
            lessonId: lesson.id,
            lessonVersion: lesson.version,
            taskId: task.id,
            expectedRevision: 0,
            text: task.model,
            checks: [],
            action: "save",
          },
        })
      ).statusCode,
      403,
    );
    const scoped = await createLearningRepository(db);
    const principal = {
      userId: owner,
      role: "learner" as const,
      sessionId: randomUUID(),
    };
    await assert.rejects(
      scoped.lessonContext(lesson.id, principal),
      (e: any) => e.code === "COURSE_ACCESS_REQUIRED",
    );
    const placement = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(),
        payload: { courseId: "en-c2" },
      })
    ).json().data;
    const snapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [placement.id],
      )
    ).rows[0]!.content;
    assert.equal(snapshot.placementAccess!.policy.courseId, "en-c2");
    assert.equal(snapshot.placementAccess!.policy.minimumLevel, 6);
    const offered = snapshot.questions.find((q) => q.type === "choice")!;
    const unoffered = { [offered.id]: offered.answer + "!!!" };
    assert.ok(!offered.options!.includes(unoffered[offered.id]!));
    const invalidChoice = await app.inject({
      method: "POST",
      url: `/v1/attempts/${placement.id}/submit`,
      headers: headers(),
      payload: { answers: unoffered },
    });
    assert.equal(
      invalidChoice.statusCode,
      400,
      "An unoffered punctuation alias cannot be accepted as a correct placement option",
    );
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url: `/v1/attempts/${placement.id}/answers`,
          headers: headers(),
          payload: { answers: unoffered, expectedRevision: 0 },
        })
      ).statusCode,
      400,
    );
    const failed = await app.inject({
      method: "POST",
      url: `/v1/attempts/${placement.id}/submit`,
      headers: headers(),
      payload: { answers: {} },
    });
    assert.equal(failed.statusCode, 200);
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: `/v1/lessons/${lesson.id}`,
          headers: headers(),
        })
      ).statusCode,
      403,
    );
    const course = (
      await app.inject({
        method: "GET",
        url: "/v1/courses/en-c2",
        headers: headers(),
      })
    ).json().data;
    assert.equal(course.access.state, "level-required");
    assert.equal(course.access.minimumLevel, 6);
    const suggested = (await scoped.studyPlan(principal)).enrollments.find(
      (e) => e.courseId === "en-c2",
    )!;
    assert.equal(suggested.status, "course-access-required");
    assert.equal(suggested.next, null);
    assert.deepEqual(suggested.review, []);
    assert.deepEqual(suggested.practice, []);
    const retake = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(),
        payload: { courseId: "en-c2", retakeOf: placement.id },
      })
    ).json().data;
    const retakeSnapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [retake.id],
      )
    ).rows[0]!.content;
    const correct = Object.fromEntries(
      retakeSnapshot.questions.map((q) => [q.id, q.answer]),
    );
    const passed = await app.inject({
      method: "POST",
      url: `/v1/attempts/${retake.id}/submit`,
      headers: headers(),
      payload: { answers: correct },
    });
    assert.equal(passed.statusCode, 200);
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: `/v1/lessons/${lesson.id}`,
          headers: headers(),
        })
      ).statusCode,
      200,
    );
    const grant = (
      await db.query(
        "SELECT source_kind,source_attempt_id FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-c2'",
        [owner],
      )
    ).rows;
    assert.deepEqual(grant, [
      { source_kind: "placement", source_attempt_id: retake.id },
    ]);
    await app.inject({
      method: "POST",
      url: `/v1/attempts/${retake.id}/submit`,
      headers: headers(),
      payload: { answers: correct },
    });
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-c2'",
          [owner],
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/v1/courses/en-c2",
          headers: headers(),
        })
      ).json().data.access.state,
      "granted",
    );
    const foundationOwner = randomUUID();
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(foundationOwner),
      payload: { courseId: "en-everyday", goals: [] },
    });
    const preflight = await app.inject({
      method: "GET",
      url: "/v1/courses/en-everyday/placement/preparation",
      headers: headers(foundationOwner),
    });
    assert.equal(preflight.statusCode, 200, preflight.body);
    assert.equal(preflight.headers["cache-control"], "private, no-store");
    const preview = preflight.json().data.preview;
    assert.equal(preflight.json().data.attempt, null);
    assert.equal(preview.questionCount, 20);
    assert.equal(preview.placement.version, "four-skills-v2");
    assert.equal(preview.placement.sections[0].questionIds.length, 2);
    assert.equal(
      preview.placement.sections
        .slice(1, 3)
        .flatMap((section: { questionIds: string[] }) => section.questionIds)
        .length,
      18,
      "the existing diagnostic coverage is preserved alongside listening",
    );
    assert.ok(preview.durationSeconds >= 2700);
    assert.match(preview.id, /^[a-f0-9]{64}$/);
    assert.deepEqual(Object.keys(preview).sort(), [
      "courseId",
      "durationSeconds",
      "id",
      "placement",
      "questionCount",
      "retakeOf",
      "timingPolicyRevision",
    ]);
    assert.equal(
      (
        await db.query("SELECT 1 FROM learning_attempts WHERE user_id=$1", [
          foundationOwner,
        ])
      ).rows.length,
      0,
      "Reading placement details must not start a deadline or create an attempt",
    );
    const stalePreview = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers: headers(foundationOwner),
      payload: { courseId: "en-everyday", previewId: "0".repeat(64) },
    });
    assert.equal(stalePreview.statusCode, 409, stalePreview.body);
    assert.equal(stalePreview.json().error.code, "PLACEMENT_PREVIEW_CHANGED");
    const foundationPlacement = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers: headers(foundationOwner),
      payload: { courseId: "en-everyday", previewId: preview.id },
    });
    assert.equal(foundationPlacement.statusCode, 201, foundationPlacement.body);
    const foundationSnapshot = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [foundationPlacement.json().data.id],
      )
    ).rows[0]!.content;
    assert.deepEqual(
      foundationSnapshot.placementAccess?.coveredDiagnosticLevels,
      [1, 2, 3, 4, 5, 6],
      "Choosing Foundation must still detect advanced language ability",
    );
    const placementDeadline = (
      await db.query<{ seconds: string }>(
        "SELECT extract(epoch FROM expires_at-created_at) AS seconds FROM learning_attempts WHERE id=$1",
        [foundationPlacement.json().data.id],
      )
    ).rows[0]!;
    assert.ok(
      Number(placementDeadline.seconds) >= 2700,
      "The full English diagnostic must not retain the six-question fixed30minute budget",
    );
    assert.equal(
      foundationSnapshot.assessmentTiming?.version,
      "placement-timing-v2",
    );
    assert.equal(
      Number(placementDeadline.seconds),
      foundationSnapshot.assessmentTiming!.durationSeconds,
    );
    const resumedPreparation = (
      await app.inject({
        method: "GET",
        url: "/v1/courses/en-everyday/placement/preparation",
        headers: headers(foundationOwner),
      })
    ).json().data;
    assert.equal(resumedPreparation.preview, null);
    assert.equal(
      resumedPreparation.attempt.id,
      foundationPlacement.json().data.id,
    );
    assert.equal(
      resumedPreparation.attempt.expiresAt,
      foundationPlacement.json().data.expiresAt,
    );
    assert.deepEqual(foundationPlacement.json().data.timing, {
      version: "placement-timing-v2",
      durationSeconds: foundationSnapshot.assessmentTiming!.durationSeconds,
    });
    const foundationResult = await app.inject({
      method: "POST",
      url: `/v1/attempts/${foundationPlacement.json().data.id}/submit`,
      headers: headers(foundationOwner),
      payload: {
        answers: Object.fromEntries(
          foundationSnapshot.questions.map((q) => [q.id, q.answer]),
        ),
      },
    });
    assert.equal(foundationResult.statusCode, 200, foundationResult.body);
    const previousPreparation = (
      await app.inject({
        method: "GET",
        url: "/v1/courses/en-everyday/placement/preparation",
        headers: headers(foundationOwner),
      })
    ).json().data;
    assert.equal(
      previousPreparation.attempt.result.attemptId,
      foundationPlacement.json().data.id,
    );
    const retakePreparation = (
      await app.inject({
        method: "GET",
        url: `/v1/courses/en-everyday/placement/preparation?retakeOf=${foundationPlacement.json().data.id}`,
        headers: headers(foundationOwner),
      })
    ).json().data;
    assert.equal(retakePreparation.attempt, null);
    assert.equal(
      retakePreparation.preview.retakeOf,
      foundationPlacement.json().data.id,
    );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM learning_attempts WHERE user_id=$1 AND mode='placement'",
          [foundationOwner],
        )
      ).rows.length,
      1,
      "Retake preview cannot start another timed attempt",
    );
    const foundationEnrollment = (
      await scoped.enrollments({ ...principal, userId: foundationOwner })
    )[0]!;
    assert.equal(foundationEnrollment.placementLevel, 6);
    const foundationCourse = (
      await app.inject({
        method: "GET",
        url: "/v1/courses/en-everyday",
        headers: headers(foundationOwner),
      })
    ).json().data;
    assert.equal(foundationCourse.access.state, "granted");
    assert.equal(
      foundationCourse.access.recommendedCourseId,
      "en-c2",
      "A learner who chose Foundation must be directed to their demonstrated level",
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(foundationOwner),
      payload: { courseId: "en-c2", goals: ["reading"] },
    });
    const transferOffer = (
      await app.inject({
        method: "GET",
        url: "/v1/courses/en-c2",
        headers: headers(foundationOwner),
      })
    ).json().data.access;
    assert.equal(transferOffer.state, "placement-required");
    assert.equal(
      transferOffer.reusablePlacement?.attemptId,
      foundationPlacement.json().data.id,
      "Offer the latest owned same-language diagnostic instead of forcing another complete placement",
    );
    const transfer = () =>
      app!.inject({
        method: "POST",
        url: "/v1/courses/en-c2/placement-access",
        headers: headers(foundationOwner),
        payload: { attemptId: foundationPlacement.json().data.id },
      });
    const [reused, parallelReuse] = await Promise.all([transfer(), transfer()]);
    assert.equal(reused.statusCode, 200, reused.body);
    assert.equal(parallelReuse.statusCode, 200, parallelReuse.body);
    assert.equal(reused.json().data.state, "granted");
    assert.equal((await transfer()).json().data.state, "granted");
    const transferred = (
      await scoped.enrollments({ ...principal, userId: foundationOwner })
    ).find((e) => e.courseId === "en-c2")!;
    assert.equal(transferred.placementLevel, 6);
    assert.deepEqual(transferred.completedLessons, []);
    assert.deepEqual(transferred.goals, ["reading"]);
    assert.deepEqual(transferred.skillProfile.speaking, {
      status: "unassessed",
    });
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM learning_attempts WHERE user_id=$1 AND course_id='en-c2'",
          [foundationOwner],
        )
      ).rows.length,
      0,
      "Reusing placement must not invent a new assessment attempt",
    );
    assert.equal(
      (
        await db.query("SELECT 1 FROM daily_credits WHERE user_id=$1", [
          foundationOwner,
        ])
      ).rows.length,
      0,
      "Access transfer cannot create a streak day",
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: `/v1/lessons/${lesson.id}`,
          headers: headers(foundationOwner),
        })
      ).statusCode,
      200,
    );
    const transferredGrants = (
      await db.query(
        "SELECT source_course_id,source_attempt_id,policy_revision FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-c2'",
        [foundationOwner],
      )
    ).rows;
    assert.deepEqual(transferredGrants, [
      {
        source_course_id: "en-everyday",
        source_attempt_id: foundationPlacement.json().data.id,
        policy_revision: "course-entry-transfer-v1",
      },
    ]);
    const stranger = randomUUID();
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(stranger),
      payload: { courseId: "en-c2", goals: [] },
    });
    const foreignEvidence = await app.inject({
      method: "POST",
      url: "/v1/courses/en-c2/placement-access",
      headers: headers(stranger),
      payload: { attemptId: foundationPlacement.json().data.id },
    });
    assert.equal(foreignEvidence.statusCode, 409);
    assert.equal(
      (
        await db.query("SELECT 1 FROM course_access_grants WHERE user_id=$1", [
          stranger,
        ])
      ).rows.length,
      0,
    );

    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(foundationOwner),
      payload: { courseId: "en-c1", goals: [] },
    });
    const activeTarget = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(foundationOwner),
        payload: { courseId: "en-c1" },
      })
    ).json().data;
    const useOldResult = () =>
      app!.inject({
        method: "POST",
        url: "/v1/courses/en-c1/placement-access",
        headers: headers(foundationOwner),
        payload: { attemptId: foundationPlacement.json().data.id },
      });
    assert.equal(
      (await useOldResult()).statusCode,
      409,
      "Cannot replace a target course placement while it is unsettled",
    );
    await app.inject({
      method: "POST",
      url: `/v1/attempts/${activeTarget.id}/cancel`,
      headers: headers(foundationOwner),
      payload: {},
    });
    const laterPlacement = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers: headers(foundationOwner),
        payload: {
          courseId: "en-everyday",
          retakeOf: foundationPlacement.json().data.id,
        },
      })
    ).json().data;
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: `/v1/attempts/${laterPlacement.id}/submit`,
          headers: headers(foundationOwner),
          payload: { answers: {} },
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (await useOldResult()).statusCode,
      409,
      "Older high result is not reusable after a later low diagnostic",
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/v1/courses/en-c2",
          headers: headers(foundationOwner),
        })
      ).json().data.access.state,
      "granted",
      "Later failure never revokes existing earned access",
    );
    await publishFixtureCurriculum(
      db,
      "zh-foundations",
      lessons.filter((l) => l.courseId === "zh-foundations"),
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(foundationOwner),
      payload: { courseId: "zh-foundations", goals: [] },
    });
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/courses/zh-foundations/placement-access",
          headers: headers(foundationOwner),
          payload: { attemptId: foundationPlacement.json().data.id },
        })
      ).statusCode,
      409,
      "English assessment cannot grant Chinese access",
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(),
      payload: { courseId: "en-c1", goals: [] },
    });
    await db.query("UPDATE courses SET published=false WHERE id='en-c1'");
    const unpublished = await app.inject({
      method: "POST",
      url: "/v1/courses/en-c1/placement-access",
      headers: headers(),
      payload: { attemptId: retake.id },
    });
    assert.equal(
      unpublished.statusCode,
      404,
      "An owned valid diagnostic cannot open an unpublished course",
    );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-c1'",
          [owner],
        )
      ).rows.length,
      0,
    );
    await db.query("UPDATE courses SET published=true WHERE id='en-c1'");
    await db.exec(
      "CREATE FUNCTION fixture_reject_access_transfer() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.policy_revision='course-entry-transfer-v1' THEN RAISE EXCEPTION 'fixture access transfer failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER fixture_reject_access_transfer BEFORE INSERT ON course_access_grants FOR EACH ROW EXECUTE FUNCTION fixture_reject_access_transfer()",
    );
    try {
      const failedTransfer = await app.inject({
        method: "POST",
        url: "/v1/courses/en-c1/placement-access",
        headers: headers(),
        payload: { attemptId: retake.id },
      });
      assert.equal(failedTransfer.statusCode, 500);
      assert.equal(
        (
          await db.query(
            "SELECT placement_level FROM enrollments WHERE user_id=$1 AND course_id='en-c1'",
            [owner],
          )
        ).rows[0]!.placement_level,
        null,
        "Downstream grant failure must roll back the reused placement profile",
      );
      assert.equal(
        (
          await db.query(
            "SELECT 1 FROM course_access_grants WHERE user_id=$1 AND target_course_id='en-c1'",
            [owner],
          )
        ).rows.length,
        0,
      );
    } finally {
      await db.exec(
        "DROP TRIGGER fixture_reject_access_transfer ON course_access_grants; DROP FUNCTION fixture_reject_access_transfer()",
      );
    }
    const retryTransfer = await app.inject({
      method: "POST",
      url: "/v1/courses/en-c1/placement-access",
      headers: headers(),
      payload: { attemptId: retake.id },
    });
    assert.equal(retryTransfer.statusCode, 200, retryTransfer.body);
    assert.equal(retryTransfer.json().data.state, "granted");
    for (const course of courses.filter(
      (c) => c.language === "zh" && c.level !== "Foundation",
    ))
      await publishFixtureCurriculum(
        db,
        course.id,
        lessons.filter((l) => l.courseId === course.id),
      );
    const chineseOwner = randomUUID();
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(chineseOwner),
      payload: { courseId: "zh-foundations", goals: [] },
    });
    const chinesePlacement = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers: headers(chineseOwner),
      payload: { courseId: "zh-foundations" },
    });
    assert.equal(chinesePlacement.statusCode, 201, chinesePlacement.body);
    const chinese = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [chinesePlacement.json().data.id],
      )
    ).rows[0]!.content;
    assert.deepEqual(
      chinese.placementAccess!.coveredDiagnosticLevels,
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
    );
    assert.ok(
      chinese.assessmentTiming!.durationSeconds >= 3600,
      "The Chinese full-language diagnostic needs its own actual reading/IME budget",
    );
    const chineseResult = await app.inject({
      method: "POST",
      url: `/v1/attempts/${chinesePlacement.json().data.id}/submit`,
      headers: headers(chineseOwner),
      payload: {
        answers: Object.fromEntries(
          chinese.questions.map((q) => [q.id, q.answer]),
        ),
      },
    });
    assert.equal(chineseResult.statusCode, 200, chineseResult.body);
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/v1/courses/zh-foundations",
          headers: headers(chineseOwner),
        })
      ).json().data.access.recommendedCourseId,
      "zh-9",
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(chineseOwner),
      payload: { courseId: "zh-9", goals: [] },
    });
    const chineseReuse = await app.inject({
      method: "POST",
      url: "/v1/courses/zh-9/placement-access",
      headers: headers(chineseOwner),
      payload: { attemptId: chinesePlacement.json().data.id },
    });
    assert.equal(chineseReuse.statusCode, 200, chineseReuse.body);
    assert.equal(chineseReuse.json().data.state, "granted");
    assert.equal(
      (await scoped.enrollments({ ...principal, userId: chineseOwner })).find(
        (e) => e.courseId === "zh-9",
      )!.placementLevel,
      9,
    );
    for (const mode of ["practice", "exam"] as const) {
      const issued: LightMyRequestResponse = await app.inject({
        method: "POST",
        url: "/v1/attempts",
        headers: headers(),
        payload: { lessonId: lesson.id, mode },
      });
      assert.equal(issued.statusCode, 201, issued.body);
      const attemptId = issued.json().data.id;
      const toy = (
        await db.query<{ content: ContentLesson }>(
          "SELECT content FROM learning_attempts WHERE id=$1",
          [attemptId],
        )
      ).rows[0]!.content;
      const choice = toy.questions.find((q) => q.type === "choice")!;
      // Test-only issued snapshot isolates two offered answers whose punctuation changes meaning.
      toy.questions = [
        { ...choice, options: ["Yes.", "Yes?", "No.", "No?"], answer: "Yes." },
      ];
      await db.query("UPDATE learning_attempts SET content=$2 WHERE id=$1", [
        attemptId,
        JSON.stringify(toy),
      ]);
      const result: LightMyRequestResponse = await app.inject({
        method: "POST",
        url: `/v1/attempts/${attemptId}/submit`,
        headers: headers(),
        payload: { answers: { [choice.id]: "Yes?" } },
      });
      assert.equal(result.statusCode, 200, result.body);
      assert.equal(
        result.json().data.correct,
        0,
        "Two offered punctuation variants must remain distinct in both practice and exam grading",
      );
    }
  } finally {
    await app?.close();
    await before.close();
    await db.close();
  }
});
