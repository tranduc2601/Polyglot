import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { recordedCurriculum } from "./fixtures/recorded-curriculum.js";
import { courses, publicLesson, lessons } from "../apps/learning/content.js";

const secret = "assistant-curriculum-test";
const testDatabase = (kind: "alias" | "learning" | "tutor") => {
  const postgresUrl =
    process.env[`CORE_ASSISTANT_${kind.toUpperCase()}_TEST_URL`];
  if (postgresUrl) {
    const url = new URL(postgresUrl);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.port, "5449");
    assert.match(
      url.pathname,
      new RegExp(`^/coreqa_p07_assistant_[a-f0-9]{12}_${kind}$`),
    );
  }
  return openDatabase({
    name: "assistant-curriculum-" + kind,
    ...(postgresUrl ? { postgresUrl } : {}),
  });
};

const principal = (role: "learner" | "admin" = "learner") => ({
  userId: randomUUID(),
  sessionId: randomUUID(),
  role,
});
const headers = (p: ReturnType<typeof principal>) => ({
  authorization: `Bearer ${signAssertion(p, secret)}`,
});

test("legacy course conversations keep their messages and replay IDs while new conversations use release UUIDs", async () => {
  const db = await testDatabase("alias");
  const a = principal(),
    b = principal();
  let releaseId: string | undefined;
  const base = { ...courses.find((c) => c.id === "en-a1")!, lessons: [] };
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
      course: async () => ({
        course: { ...base, ...(releaseId ? { releaseId } : {}) },
        enrollment: null,
        plan: null,
      }),
    },
  });
  const scope = { kind: "course", courseId: base.id, releaseId: "current" };
  const input = {
    scope,
    requestId: randomUUID(),
    locale: "en",
    question: "What should I study next?",
  };
  const send = (p = a) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: headers(p),
      payload: input,
    });
  const resolve = (p = a, selected = scope) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/threads/resolve",
      headers: headers(p),
      payload: { scope: selected },
    });
  try {
    const old = await send();
    assert.equal(old.statusCode, 200, old.body);
    const prior = old.json().data;
    const oldScope = (await resolve()).json().data.scope;
    assert.match(oldScope.releaseId, /^course:[a-f0-9]{64}$/);
    releaseId = randomUUID();
    const recovered = await resolve();
    assert.equal(recovered.statusCode, 200, recovered.body);
    assert.equal(recovered.json().data.threadId, prior.threadId);
    assert.equal(recovered.json().data.messages.length, 1);
    assert.deepEqual((await send()).json().data, prior);
    const newOwner = await resolve(b);
    assert.equal(newOwner.json().data.scope.releaseId, releaseId);
    assert.equal(newOwner.json().data.threadId, null);
    const fresh = await send(b);
    assert.equal(fresh.statusCode, 200, fresh.body);
    assert.equal(fresh.json().data.scopeRevision, releaseId);
    releaseId = randomUUID();
    // Even an identical-content later release must not inherit a previously bound alias.
    assert.equal((await resolve()).json().data.threadId, null);
    assert.equal((await resolve()).json().data.scope.releaseId, releaseId);
    assert.equal((await resolve(a, oldScope)).statusCode, 409);
    const history = await app.inject({
      url: `/v1/tutor/threads/${prior.threadId}`,
      headers: headers(a),
    });
    assert.equal(history.json().data.messages.length, 1);
  } finally {
    await app.close();
    await db.close();
  }
});

test("assistant binds real owned release UUIDs and permits historical lesson context only through owned published history", async () => {
  const learningDb = await testDatabase("learning");
  const tutorDb = await testDatabase("tutor");
  const learning = await createLearningApp({
    db: learningDb,
    secret,
    authorize: async (p) => p,
  });
  // Only the independent matchmaking-policy boundary is substituted here.
  const community = Fastify();
  community.get("/v1/matchmaking/policy", async () => ({
    data: { examActive: false },
  }));
  const learningUrl = await learning.listen({ host: "127.0.0.1", port: 0 });
  const communityUrl = await community.listen({ host: "127.0.0.1", port: 0 });
  const tutor = await createTutorApp({
    db: tutorDb,
    secret,
    authorize: async (p) => p,
    services: { learning: learningUrl, community: communityUrl },
    speechProvider: async () => ({
      transcript: units[0]!.unit!.tasks.find((t) => t.kind === "speaking")!
        .model,
      engine: "test-asr",
      durationSeconds: 2,
    }),
  });
  const admin = principal("admin"),
    a = principal(),
    b = principal();
  const { course, units } = recordedCurriculum("qa-assistant-curriculum");
  const save = (lesson: (typeof units)[number], expectedVersion: number) =>
    learning.inject({
      method: "PUT",
      url: `/v1/admin/lessons/${lesson.id}`,
      headers: headers(admin),
      payload: { lesson, expectedVersion },
    });
  const command = {
    requestId: randomUUID(),
    expectedHeadRevision: 0,
    requiredLessonIds: units.map((l) => l.id),
    optionalLessonIds: [],
    lessonVersions: Object.fromEntries(units.map((l) => [l.id, 1])),
    frameworkRef: {
      examFamily: "custom",
      version: "2026-1",
      sourceUrl:
        "https://www.coe.int/en/web/common-european-framework-reference-languages",
      targetBand: "Practice",
    },
    blueprintRef: "assistant-context-1",
  };
  const publish = () =>
    learning.inject({
      method: "POST",
      url: `/v1/admin/courses/${course.id}/releases`,
      headers: headers(admin),
      payload: command,
    });
  const resolve = (p: typeof a, scope: unknown) =>
    tutor.inject({
      method: "POST",
      url: "/v1/tutor/threads/resolve",
      headers: headers(p),
      payload: { scope },
    });
  const lessonScope = (version: number) => ({
    kind: "lesson",
    lessonId: units[0]!.id,
    version,
  });
  try {
    assert.equal(
      (
        await learning.inject({
          method: "POST",
          url: "/v1/admin/courses",
          headers: headers(admin),
          payload: course,
        })
      ).statusCode,
      201,
    );
    for (const unit of units)
      assert.equal((await save(unit, 0)).statusCode, 200);
    const first = await publish();
    assert.equal(first.statusCode, 201, first.body);
    const firstRelease = first.json().data.release;
    const joined = await learning.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: headers(a),
      payload: { courseId: course.id, goals: [] },
    });
    assert.equal(joined.statusCode, 201);
    const enrollment = joined.json().data;
    const edited = {
      ...units[0]!,
      explanation: {
        vi: "Giải thích đã cập nhật.",
        en: "An updated explanation.",
        zh: "更新后的解释。",
      },
    };
    assert.equal((await save(edited, 1)).statusCode, 200);
    command.expectedHeadRevision = 1;
    command.requestId = randomUUID();
    command.lessonVersions[edited.id] = 2;
    const second = await publish();
    assert.equal(second.statusCode, 201, second.body);
    const secondRelease = second.json().data.release;
    assert.equal(
      (
        await learning.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers(b),
          payload: { courseId: course.id, goals: [] },
        })
      ).statusCode,
      201,
    );
    const courseScope = {
      kind: "course",
      courseId: course.id,
      releaseId: "current",
    };
    const oldContext = await resolve(a, courseScope);
    assert.equal(oldContext.statusCode, 200, oldContext.body);
    assert.equal(oldContext.json().data.scope.releaseId, firstRelease.id);
    assert.equal(
      (await resolve(b, courseScope)).json().data.scope.releaseId,
      secondRelease.id,
    );
    assert.equal(
      (await resolve(a, { ...courseScope, releaseId: secondRelease.id }))
        .statusCode,
      409,
    );
    assert.equal((await resolve(a, lessonScope(1))).statusCode, 200);
    const speak = (owner: typeof a, version: number) =>
      tutor.inject({
        method: "POST",
        url: "/v1/tutor/speaking",
        headers: headers(owner),
        payload: {
          requestId: randomUUID(),
          clipId: randomUUID(),
          lessonId: units[0]!.id,
          lessonVersion: version,
          taskId: units[0]!.unit!.tasks.find((t) => t.kind === "speaking")!.id,
          consent: true,
          wav: "test-asr-input",
          mode: "free",
          sampleIndex: 0,
        },
      });
    const spoken = await speak(a, 1);
    assert.equal(spoken.statusCode, 200, spoken.body);
    assert.equal(spoken.json().data.lessonVersion, 1);
    assert.equal((await speak(b, 1)).statusCode, 404);

    assert.equal((await resolve(a, lessonScope(2))).statusCode, 404);
    const chat = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: headers(a),
      payload: {
        scope: courseScope,
        requestId: randomUUID(),
        locale: "en",
        question: "What should I study next?",
      },
    });
    assert.equal(chat.statusCode, 200, chat.body);
    assert.equal(chat.json().data.scopeRevision, firstRelease.id);
    const upgraded = await learning.inject({
      method: "POST",
      url: `/v1/enrollments/${enrollment.id}/curriculum-upgrade`,
      headers: headers(a),
      payload: {
        requestId: randomUUID(),
        fromReleaseId: firstRelease.id,
        targetReleaseId: secondRelease.id,
        expectedEnrollmentRevision: 1,
      },
    });
    assert.equal(upgraded.statusCode, 200, upgraded.body);
    assert.equal(
      (await resolve(a, courseScope)).json().data.scope.releaseId,
      secondRelease.id,
    );
    assert.equal((await resolve(a, lessonScope(1))).statusCode, 200);
    assert.equal((await resolve(b, lessonScope(1))).statusCode, 404);
    const oldLesson = await learning.inject({
      url: `/v1/lessons/${edited.id}/versions/1`,
      headers: headers(a),
    });
    assert.equal(oldLesson.statusCode, 200);
    assert.equal(oldLesson.json().data.version, 1);
    assert.ok(
      oldLesson.json().data.questions.every((q: any) => q.answer === undefined),
    );
    assert.match(oldLesson.headers["cache-control"]!, /private.*no-store/);
    assert.equal(
      (await learning.inject({ url: `/v1/lessons/${edited.id}/versions/1` }))
        .statusCode,
      401,
    );
    assert.equal(
      (
        await save(
          {
            ...edited,
            explanation: { vi: "Nháp.", en: "Draft.", zh: "草稿。" },
          },
          2,
        )
      ).statusCode,
      200,
    );
    for (const owner of [a, b])
      assert.equal((await resolve(owner, lessonScope(3))).statusCode, 404);
    const history = await tutor.inject({
      url: `/v1/tutor/threads/${chat.json().data.threadId}`,
      headers: headers(a),
    });
    assert.equal(history.statusCode, 200);
    assert.equal(history.json().data.messages.length, 1);
    assert.equal(
      (
        await tutor.inject({
          url: `/v1/tutor/threads/${chat.json().data.threadId}`,
          headers: headers(b),
        })
      ).statusCode,
      404,
    );
  } finally {
    await tutor.close();
    await community.close();
    await learning.close();
    await tutorDb.close();
    await learningDb.close();
  }
});
