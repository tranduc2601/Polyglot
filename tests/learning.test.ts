import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { lessons } from "../apps/learning/content.js";

async function finishPlacement(
  app: Awaited<
    ReturnType<(typeof import("../apps/learning/app.js"))["createLearningApp"]>
  >,
  headers: Record<string, string>,
) {
  const issued = (
    await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers,
      payload: { courseId: "en-everyday" },
    })
  ).json().data;
  const result = await app.inject({
    method: "POST",
    url: `/v1/attempts/${issued.id}/submit`,
    headers,
    payload: {
      answers: {
        "en-introductions-q1": "am",
        "en-introductions-q2": "student",
        "en-introductions-q3": "I am a student",
        "en-greetings-q1": "name",
        "en-greetings-q2": "meet",
        "en-greetings-q3": "My name is Lan",
      },
    },
  });
  assert.equal(result.statusCode, 200);
}

test("learning: concurrent attempt replay grants one completion and client clock cannot grant future credit", async () => {
  const { createLegacyLearningApp: createLearningApp } =
    await import("./fixtures/legacy-curriculum.js");
  const db = await openDatabase({ name: "learning-submit" });
  const app = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret: "learning-test-secret",
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: ["conversation"] },
    });
    await finishPlacement(app, headers);
    const issue = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: "en-introductions", mode: "practice" },
    });
    assert.equal(issue.statusCode, 201);
    const attempt = issue.json().data;
    const payload = {
      answers: {
        "en-introductions-q1": "am",
        "en-introductions-q2": "student",
        "en-introductions-q3": "I am a student",
      },
    };
    const results = await Promise.all(
      [1, 2, 3].map(() =>
        app.inject({
          method: "POST",
          url: `/v1/attempts/${attempt.id}/submit`,
          headers,
          payload,
        }),
      ),
    );
    for (const result of results) {
      assert.equal(result.statusCode, 200);
      assert.equal(result.json().data.score, 100);
    }
    assert.equal(
      (
        await db.query(
          "SELECT r.* FROM learning_results r JOIN learning_attempts a ON a.id=r.attempt_id WHERE a.mode='practice'",
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (await db.query("SELECT * FROM activity_events")).rows.length,
      1,
    );
    const enrollments = (
      await app.inject({ url: "/v1/enrollments", headers })
    ).json().data;
    assert.deepEqual(enrollments[0].completedLessons, ["en-introductions"]);
    const forgedClock = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/submit`,
      headers,
      payload: { ...payload, completedAt: "2099-01-01T00:00:00Z" },
    });
    assert.equal(forgedClock.statusCode, 400);
    const credits = (
      await db.query<{ day: string }>("SELECT day FROM daily_credits")
    ).rows;
    assert.equal(credits.length, 1);
    assert.notEqual(String(credits[0]!.day).slice(0, 4), "2099");
  } finally {
    await app.close();
    await db.close();
  }
});

test("learning: cancel releases exam policy and an editor revision cannot alter an issued attempt", async () => {
  const { createLegacyLearningApp: createLearningApp } =
    await import("./fixtures/legacy-curriculum.js");
  const db = await openDatabase({ name: "learning-revisions" });
  const app = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret: "learning-test-secret",
  });
  const own = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  const admin = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "admin", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: own,
      payload: { courseId: "en-everyday", goals: [] },
    });
    await finishPlacement(app, own);
    const exam = (
      await app.inject({
        method: "POST",
        url: "/v1/attempts",
        headers: own,
        payload: { lessonId: "en-introductions", mode: "exam" },
      })
    ).json().data;
    assert.equal(
      (await app.inject({ url: "/v1/learning-policy", headers: own })).json()
        .data.examActive,
      true,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: `/v1/attempts/${exam.id}/cancel`,
          headers: own,
          payload: {},
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (await app.inject({ url: "/v1/learning-policy", headers: own })).json()
        .data.examActive,
      false,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: `/v1/attempts/${exam.id}/submit`,
          headers: own,
          payload: { answers: {} },
        })
      ).statusCode,
      409,
    );
    const issued = (
      await app.inject({
        method: "POST",
        url: "/v1/attempts",
        headers: own,
        payload: { lessonId: "en-introductions", mode: "practice" },
      })
    ).json().data;
    const edited = structuredClone(lessons[0]!);
    edited.questions[0]!.answer = "is";
    const save = await app.inject({
      method: "PUT",
      url: "/v1/admin/lessons/en-introductions",
      headers: admin,
      payload: { expectedVersion: edited.version, lesson: edited },
    });
    assert.equal(save.statusCode, 200);
    assert.equal(save.json().data.version, edited.version + 1);
    const conflict = await app.inject({
      method: "PUT",
      url: "/v1/admin/lessons/en-introductions",
      headers: admin,
      payload: { expectedVersion: edited.version, lesson: edited },
    });
    assert.equal(conflict.statusCode, 409);
    const result = await app.inject({
      method: "POST",
      url: `/v1/attempts/${issued.id}/submit`,
      headers: own,
      payload: {
        answers: {
          "en-introductions-q1": "am",
          "en-introductions-q2": "student",
          "en-introductions-q3": "I am a student",
        },
      },
    });
    assert.equal(result.json().data.score, 100);
    const history = (
      await app.inject({ url: "/v1/history", headers: own })
    ).json().data;
    assert.equal(history[0].lessonVersion, lessons[0]!.version);
  } finally {
    await app.close();
    await db.close();
  }
});

test("learning: readiness checkboxes cannot release a new course without a validated twenty-lesson curriculum", async () => {
  const { createLearningApp } = await import("../apps/learning/app.js");
  const db = await openDatabase({ name: "learning-release" });
  const app = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret: "learning-test-secret",
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "admin", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/admin/languages",
      headers,
      payload: { code: "ja", name: "日本語" },
    });
    const course = {
      id: "ja-first",
      language: "ja",
      title: { vi: "Đầu tiên", en: "First", zh: "第一课" },
      description: { vi: "Giới thiệu", en: "Introduction", zh: "介绍" },
      level: "Foundation",
      lessonCount: 1,
      script: "Kana",
    };
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/admin/courses",
          headers,
          payload: course,
        })
      ).statusCode,
      201,
    );
    const lesson = {
      ...structuredClone(lessons[0]!),
      id: "ja-hello",
      courseId: "ja-first",
      text: "こんにちは",
      audioLocale: "ja-JP",
      unit: undefined,
    };
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url: "/v1/admin/lessons/ja-hello",
          headers,
          payload: { expectedVersion: 0, lesson },
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (await app.inject({ url: "/v1/lessons/ja-hello" })).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/admin/languages/ja/publish",
          headers,
          payload: {},
        })
      ).statusCode,
      409,
    );
    const readiness = {
      curriculum: true,
      translations: true,
      audio: true,
      assessment: true,
      evidence:
        "Local test approval record; not a real Japanese curriculum certification.",
    };
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url: "/v1/admin/languages/ja/readiness",
          headers,
          payload: readiness,
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/admin/languages/ja/publish",
          headers,
          payload: {},
        })
      ).statusCode,
      409,
    );
    assert.equal(
      (await app.inject({ url: "/v1/courses/ja-first" })).statusCode,
      404,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("learning: exam has no answer keys or guidance and another learner cannot submit it", async () => {
  const { createLegacyLearningApp: createLearningApp } =
    await import("./fixtures/legacy-curriculum.js");
  const db = await openDatabase({ name: "learning-exam" });
  const app = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret: "learning-test-secret",
  });
  const own = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  const other = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers: own,
      payload: { courseId: "en-everyday", goals: [] },
    });
    await finishPlacement(app, own);
    const issued = (
      await app.inject({
        method: "POST",
        url: "/v1/attempts",
        headers: own,
        payload: { lessonId: "en-introductions", mode: "exam" },
      })
    ).json().data;
    assert.ok(issued.id);
    assert.equal(issued.explanation, undefined);
    assert.equal(issued.vocabulary, undefined);
    for (const question of issued.questions) {
      assert.equal(question.answer, undefined);
      assert.equal(question.hint, undefined);
    }
    const rejected = await app.inject({
      method: "POST",
      url: `/v1/attempts/${issued.id}/submit`,
      headers: other,
      payload: { answers: {} },
    });
    assert.equal(rejected.statusCode, 404);
  } finally {
    await app.close();
    await db.close();
  }
});

test("learning: placement is required before a lesson and preserves unassessed speaking instead of inventing a level", async () => {
  const { createLegacyLearningApp: createLearningApp } =
    await import("./fixtures/legacy-curriculum.js");
  const db = await openDatabase({ name: "learning-placement" });
  const app = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret: "learning-test-secret",
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const bypass = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: "en-introductions", mode: "practice" },
    });
    assert.equal(bypass.statusCode, 409);
    assert.equal(bypass.json().error.code, "PLACEMENT_REQUIRED");
    await finishPlacement(app, headers);
    const enrollment = (
      await app.inject({ url: "/v1/enrollments", headers })
    ).json().data[0];
    assert.equal(enrollment.placementLevel, 2);
    assert.equal(enrollment.skillProfile.reading.score, 100);
    assert.equal(enrollment.skillProfile.speaking.status, "unassessed");
  } finally {
    await app.close();
    await db.close();
  }
});

test("learning: course enrollment stays independent and content publishing requires trusted role and readiness", async () => {
  const { createLegacyLearningApp: createLearningApp } =
    await import("./fixtures/legacy-curriculum.js");
  const db = await openDatabase({ name: "learning-courses" });
  const app = await createLearningApp({
    authorize: async (p) => p,
    db,
    secret: "learning-test-secret",
  });
  const own = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  const admin = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "admin", sessionId: randomUUID() }, "learning-test-secret")}`,
  };
  try {
    for (const courseId of ["en-everyday", "zh-foundations"])
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers: own,
        payload: { courseId, goals: [] },
      });
    const rows = (
      await app.inject({ url: "/v1/enrollments", headers: own })
    ).json().data;
    assert.equal(rows.length, 2);
    assert.deepEqual(
      rows.map((row: { completedLessons: string[] }) => row.completedLessons),
      [[], []],
    );
    const forbidden = await app.inject({
      url: "/v1/admin/languages",
      headers: own,
    });
    assert.equal(forbidden.statusCode, 403);
    const create = await app.inject({
      method: "POST",
      url: "/v1/admin/languages",
      headers: admin,
      payload: { code: "ja", name: "Japanese" },
    });
    assert.equal(create.statusCode, 201);
    const publish = await app.inject({
      method: "POST",
      url: "/v1/admin/languages/ja/publish",
      headers: admin,
      payload: {},
    });
    assert.equal(publish.statusCode, 409);
    assert.equal(publish.json().error.code, "LANGUAGE_INCOMPLETE");
  } finally {
    await app.close();
    await db.close();
  }
});
