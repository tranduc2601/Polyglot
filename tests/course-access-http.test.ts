import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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
    const foundationPlacement = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers: headers(foundationOwner),
      payload: { courseId: "en-everyday" },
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
  } finally {
    await app?.close();
    await before.close();
    await db.close();
  }
});
