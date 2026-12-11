import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import {
  courses,
  lessons,
  writingLessons,
  zeroStartCourses,
  zeroStartLessons,
  annotatedZeroStartLessons,
  allCourses,
  allLessons,
} from "../apps/learning/content.js";
import {
  createLearningRepository,
  installZeroStartCourses,
} from "../apps/learning/repository.js";
import { isZeroStartCourse } from "../apps/learning/course-access.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";

test("canonical exports remain immutable while zero-start & all* exports expand catalog to 19/360", () => {
  assert.equal(courses.length, 17);
  assert.equal(lessons.length, 340);
  assert.equal(writingLessons.length, 169);

  assert.equal(zeroStartCourses.length, 2);
  assert.equal(zeroStartLessons.length, 20);
  assert.equal(annotatedZeroStartLessons.length, 20);
  assert.equal(allCourses.length, 19);
  assert.equal(allLessons.length, 360);

  assert.equal(isZeroStartCourse("en-a0-survival"), true);
  assert.equal(isZeroStartCourse("zh-hsk0-survival"), true);
  assert.equal(isZeroStartCourse("en-a1"), false);
});

test("zero-start courses bypass placement & checkpoint walls while keeping canonical courses gated", async () => {
  const db = await openDatabase({
    name: "zero-start-access-test",
    postgresUrl: process.env.CHECKPOINT_NATIVE_TEST_URL,
  });
  const secret = "zero-start-access-secret-32characters!!";
  const learnerId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: learnerId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    // Baseline repository without zeroStart flag keeps canonical bootstrap contract
    const baselineRepo = await createLearningRepository(db);
    assert.equal((await baselineRepo.catalog()).length, 0);
    assert.equal(
      (await db.query<{ count: string }>("SELECT count(*)::text AS count FROM lessons"))
        .rows[0]!.count,
      "340",
    );

    const server = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      courseCheckpoints: { enabled: true },
      zeroStart: { enabled: true },
    });
    app = server;

    // Publish a non-zero-start course to contrast Zero-Wall vs gated access
    const enC2 = lessons.filter((lesson) => lesson.courseId === "en-c2");
    await publishFixtureCurriculum(db, "en-c2", enC2);

    // Idempotent second call must succeed cleanly
    await installZeroStartCourses(db);

    const catalogRes = await server.inject({ method: "GET", url: "/v1/courses" });
    assert.equal(catalogRes.statusCode, 200);
    const catalogIds = catalogRes.json().data.map((c: { id: string }) => c.id);
    assert.ok(catalogIds.includes("en-a0-survival"));
    assert.ok(catalogIds.includes("zh-hsk0-survival"));

    for (const courseId of ["en-a0-survival", "zh-hsk0-survival"] as const) {
      const courseRes = await server.inject({
        method: "GET",
        url: `/v1/courses/${courseId}`,
        headers,
      });
      assert.equal(courseRes.statusCode, 200);
      assert.equal(courseRes.json().data.access.state, "granted");
      assert.equal(courseRes.json().data.access.entryAssessmentRequired, false);
      assert.equal(courseRes.json().data.lessons.length, 10);

      const firstLessonId =
        courseId === "en-a0-survival" ? "en-a0-01" : "zh-hsk0-01";
      const lessonBeforeEnroll = await server.inject({
        method: "GET",
        url: `/v1/lessons/${firstLessonId}`,
        headers,
      });
      assert.equal(lessonBeforeEnroll.statusCode, 200);

      const enrollRes = await server.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId, goals: [] },
      });
      assert.equal(enrollRes.statusCode, 201);

      const grantRow = (
        await db.query<{ source_kind: string; source_attempt_id: string | null }>(
          "SELECT source_kind, source_attempt_id FROM course_access_grants WHERE user_id=$1 AND target_course_id=$2",
          [learnerId, courseId],
        )
      ).rows[0];
      assert.ok(grantRow, `${courseId} should record legacy course_access_grant on enroll`);
      assert.equal(grantRow.source_kind, "legacy");
      assert.equal(grantRow.source_attempt_id, null);

      const attemptRes = await server.inject({
        method: "POST",
        url: "/v1/attempts",
        headers,
        payload: { lessonId: firstLessonId, mode: "practice" },
      });
      assert.ok(
        attemptRes.statusCode === 200 || attemptRes.statusCode === 201,
        `${courseId} attempt expected 200/201, got ${attemptRes.statusCode}: ${attemptRes.body}`,
      );
    }

    // Standard advanced courses remain gated for the same unplaced learner
    const enrollC2 = await server.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-c2", goals: [] },
    });
    assert.equal(enrollC2.statusCode, 201);
    const blockedC2 = await server.inject({
      method: "GET",
      url: `/v1/lessons/${enC2[0]!.id}`,
      headers,
    });
    assert.equal(blockedC2.statusCode, 403);
    assert.equal(blockedC2.json().error.code, "COURSE_ACCESS_REQUIRED");

    // Study plan should show both enrolled Zero-Start tracks unblocked
    const planRes = await server.inject({
      method: "GET",
      url: "/v1/study-plan",
      headers,
    });
    assert.equal(planRes.statusCode, 200);
    const enrolledIds = planRes
      .json()
      .data.enrollments.map((e: { courseId: string }) => e.courseId);
    assert.ok(enrolledIds.includes("en-a0-survival"));
    assert.ok(enrolledIds.includes("zh-hsk0-survival"));
  } finally {
    await app?.close();
    await db.close();
  }
});
