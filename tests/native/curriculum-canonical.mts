import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { request, type APIRequestContext } from "@playwright/test";
import { courses, lessons } from "../../apps/learning/content.js";

assert.equal(process.env.CORE_NATIVE_QA, "1");
assert.equal(process.env.E2E_BASE_URL, "http://127.0.0.1:5196");
const origin = process.env.E2E_BASE_URL;
const proof: {
  status: string;
  startedAt: string;
  finishedAt?: string;
  courses: {
    courseId: string;
    userId: string;
    releaseId: string;
    readable: number;
    completed: number;
    results: number;
    replayUnchanged: boolean;
  }[];
} = { status: "running", startedAt: new Date().toISOString(), courses: [] };
const proofPath = `.data/task5-probes/p07-canonical-twenty-unit-${Date.now()}.json`;

async function call(
  client: APIRequestContext,
  path: string,
  method = "GET",
  data?: unknown,
  status = 200,
) {
  const response = await client.fetch(`/api/v1${path}`, {
    method,
    data,
    headers: { origin },
    timeout: 15000,
  });
  assert.equal(response.status(), status, `${method} ${path}`);
  return (await response.json()).data;
}

for (const course of courses) {
  const client = await request.newContext({ baseURL: origin });
  try {
    const registered = await call(
      client,
      "/auth/register",
      "POST",
      {
        name: "Canonical course learner",
        email: `canonical-course-${randomUUID()}@example.invalid`,
        password: "canonical-course-test-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
      201,
    );
    const units = lessons.filter((lesson) => lesson.courseId === course.id);
    assert.equal(units.length, 20);
    const enrolled = await call(
      client,
      "/enrollments",
      "POST",
      { courseId: course.id, goals: ["reading"] },
      201,
    );
    assert.deepEqual(
      enrolled.requiredLessonIds,
      units.map((lesson) => lesson.id),
    );
    const releaseId = enrolled.releaseId;
    assert.equal(typeof releaseId, "string");
    const placement = await call(
      client,
      "/placement",
      "POST",
      { courseId: course.id },
      201,
    );
    const placementAnswers = Object.fromEntries(
      placement.questions.map(
        (question: { id: string; options?: string[] }) => {
          const sourceLesson = lessons.find((lesson) =>
            lesson.questions.some((candidate) => candidate.id === question.id),
          );
          const source = sourceLesson?.questions.find(
            (candidate) => candidate.id === question.id,
          );
          assert.ok(
            source,
            "Canonical placement question must bind an authored answer",
          );
          const answer =
            sourceLesson!.level <= units[0]!.level
              ? source.answer
              : (question.options?.find((option) => option !== source.answer) ??
                "__above_placement__");
          return [question.id, answer];
        },
      ),
    );
    await call(client, `/attempts/${placement.id}/submit`, "POST", {
      answers: placementAnswers,
    });
    const grades = [];
    const expectedLessons = new Map<string, (typeof units)[number]>();
    for (const lesson of units) {
      const visible = await call(client, `/lessons/${lesson.id}`);
      assert.equal(visible.version, lesson.version);
      assert.equal(visible.text, lesson.text);
      const attempt = await call(
        client,
        "/attempts",
        "POST",
        { lessonId: lesson.id, mode: "exam" },
        201,
      );
      assert.equal(attempt.lessonId, lesson.id);
      assert.equal(attempt.unit, undefined);
      assert.ok(attempt.questions.length > 0);
      for (const question of attempt.questions) {
        assert.equal(question.answer, undefined);
        assert.equal(question.feedback, undefined);
      }
      const answers = Object.fromEntries(
        attempt.questions.map((question: { id: string }) => {
          const source = lesson.questions.find(
            (candidate) => candidate.id === question.id,
          );
          assert.ok(
            source,
            "Canonical lesson question must bind its pinned source",
          );
          return [question.id, source.answer];
        }),
      );
      const grade = await call(
        client,
        `/attempts/${attempt.id}/submit`,
        "POST",
        { answers },
      );
      assert.equal(grade.score, 100);
      assert.equal(grade.attemptId, attempt.id);
      const replay = await call(
        client,
        `/attempts/${attempt.id}/submit`,
        "POST",
        { answers },
      );
      assert.deepEqual(replay, grade);
      expectedLessons.set(attempt.id, lesson);
      grades.push(grade);
    }
    const enrollments = await call(client, "/enrollments");
    assert.equal(enrollments.length, 1);
    const current = enrollments[0];
    assert.equal(
      current.placementLevel,
      course.level === "Foundation" ? 2 : units[0]!.level,
    );
    assert.equal(current.releaseId, releaseId);
    assert.deepEqual(current.requiredLessonIds, enrolled.requiredLessonIds);
    assert.deepEqual(
      [...current.completedLessons].sort(),
      units.map((lesson) => lesson.id).sort(),
    );
    for (const skill of ["listening", "speaking", "handwriting"])
      assert.equal(current.skillProfile[skill].status, "unassessed");
    const history = await call(client, "/history");
    const gradedIds = new Set(grades.map((grade) => grade.attemptId));
    assert.equal(
      history.filter((entry: { id: string }) => gradedIds.has(entry.id)).length,
      20,
    );
    for (const entry of history.filter((item: { id: string }) =>
      gradedIds.has(item.id),
    )) {
      const lesson = expectedLessons.get(entry.id);
      assert.ok(lesson, "Graded history must belong to this pinned course");
      assert.equal(entry.courseId, course.id);
      assert.deepEqual(entry.title, lesson.title);
      assert.equal(entry.lessonVersion, lesson.version);
    }
    assert.equal(
      new Set(history.map((entry: { id: string }) => entry.id)).size,
      history.length,
    );
    const plan = await call(client, "/study-plan");
    const progress = plan.enrollments.find(
      (entry: { courseId: string }) => entry.courseId === course.id,
    );
    assert.ok(
      progress,
      "The completed pinned course remains in the study plan",
    );
    assert.equal(progress.next, null);
    assert.ok(["complete", "course-suggested"].includes(progress.status));
    proof.courses.push({
      courseId: course.id,
      userId: registered.user.id,
      releaseId,
      readable: 20,
      completed: 20,
      results: 20,
      replayUnchanged: true,
    });
    await writeFile(proofPath, JSON.stringify(proof, null, 2));
    console.log(JSON.stringify(proof.courses.at(-1)));
  } finally {
    await client.dispose();
  }
}
assert.equal(proof.courses.length, 17);
proof.status = "complete";
proof.finishedAt = new Date().toISOString();
await writeFile(proofPath, JSON.stringify(proof, null, 2));
console.log(
  JSON.stringify({
    proofPath,
    courses: 17,
    pinnedLessonsRead: 340,
    completedLessons: 340,
    immutableGradeReplays: 340,
  }),
);
