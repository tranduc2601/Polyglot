import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import { publicLesson, lessons } from "../apps/learning/content.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { ollamaProvider } from "../apps/tutor/providers.js";

const secret = "global-assistant-test-secret";
const account = () => {
  const userId = randomUUID();
  return {
    userId,
    headers: {
      authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
    },
  };
};

test("owned reading assistance sends bounded saved excerpts, binds real citations and never sends another account's document", async () => {
  const db = await openDatabase({ name: "global-document-inference" });
  const a = account(),
    b = account(),
    resourceId = randomUUID();
  let calls = 0,
    captured:
      import("../apps/tutor/document-provider.js").DocumentQuestion | undefined;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => {
        throw new Error("Must not borrow a lesson");
      },
      examActive: async () => false,
    },
    provider: {
      kind: "local",
      answer: async () => {
        throw new Error("Must use document context");
      },
      answerDocument: async (input) => {
        calls++;
        captured = input;
        return { answer: "student nghĩa là người học.", citations: [0] };
      },
    },
  });
  const send = (headers = a.headers) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers,
      payload: {
        scope: { kind: "ownedResource", resourceId, revision: "current" },
        locale: "vi",
        question: 'Từ "student" trong tài liệu nghĩa là gì?',
        requestId: randomUUID(),
      },
    });
  try {
    await db.query(
      "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'reading-study-notes',$3,$4)",
      [
        resourceId,
        a.userId,
        JSON.stringify({
          title: "My reading notes",
          id: "reading-study-notes",
        }),
        "A student is a person who studies. The plural is students.\nA teacher helps a student learn.",
      ],
    );
    const answer = await send();
    assert.equal(answer.statusCode, 200, answer.body);
    assert.equal(answer.json().data.source, "ai_grounded_resource");
    assert.equal(answer.json().data.liveAI, true);
    assert.ok(
      captured && captured.excerpts.length > 0 && captured.excerpts.length <= 4,
    );
    assert.ok(captured.excerpts.every((text) => text.length <= 900));
    assert.equal(answer.json().data.citations[0].title, "My reading notes");
    assert.equal(answer.json().data.citations[0].excerpt, captured.excerpts[0]);
    assert.equal((await send(b.headers)).statusCode, 404);
    assert.equal(calls, 1);
  } finally {
    await app.close();
    await db.close();
  }
});

test("document failures, changed ownership and an exam starting during inference publish no answer or history", async () => {
  const db = await openDatabase({ name: "document-publication-guards" });
  const a = account(),
    resourceId = randomUUID();
  let mode = "unsupported",
    active = false,
    calls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => active,
    },
    provider: {
      kind: "local",
      answer: async () => "unused",
      answerDocument: async () => {
        calls++;
        if (mode === "unsupported") return undefined;
        if (mode === "failure") throw new Error("provider offline");
        if (mode === "invalid")
          return { answer: "Unverified", citations: [99] };
        if (mode === "exam") active = true;
        if (mode === "removed")
          await db.query("DELETE FROM saved_resources WHERE id=$1", [
            resourceId,
          ]);
        return { answer: "A student is a learner.", citations: [0] };
      },
    },
  });
  const send = (question = "What does student mean?") =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: a.headers,
      payload: {
        scope: { kind: "ownedResource", resourceId, revision: "current" },
        question,
        locale: "en",
        requestId: randomUUID(),
      },
    });
  try {
    await db.query(
      "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'guard-notes',$3,$4)",
      [
        resourceId,
        a.userId,
        JSON.stringify({ title: "Study notes", id: "guard-notes" }),
        "A student is a person who studies.",
      ],
    );
    assert.equal((await send("Explain photosynthesis")).statusCode, 422);
    assert.equal(calls, 0, "no source match must not invoke a provider");
    for (const [next, status] of [
      ["unsupported", 422],
      ["invalid", 503],
      ["failure", 503],
      ["exam", 403],
      ["removed", 404],
    ] as const) {
      mode = next;
      active = false;
      const response = await send();
      assert.equal(response.statusCode, status, `${mode}: ${response.body}`);
      assert.equal(
        (
          await db.query("SELECT id FROM assistant_messages WHERE user_id=$1", [
            a.userId,
          ])
        ).rows.length,
        0,
      );
    }
  } finally {
    await app.close();
    await db.close();
  }
});

test("same-thread follow-ups resolve the discussed word without borrowing another scope or account", async () => {
  const db = await openDatabase({ name: "global-followup" });
  const lesson = publicLesson(lessons[0]!);
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => false },
  });
  const a = account(),
    b = account();
  const scope = {
    kind: "lesson",
    lessonId: lesson.id,
    version: lesson.version,
  };
  const send = (question: string, threadId?: string, headers = a.headers) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers,
      payload: {
        question,
        scope,
        threadId,
        locale: "en",
        requestId: randomUUID(),
      },
    });
  try {
    const first = await send("What does student mean?");
    assert.equal(first.statusCode, 200, first.body);
    assert.equal(first.json().data.answer, "student — a person who studies");
    const local = ollamaProvider({
      url: "http://127.0.0.1:1",
      model: "not-loaded",
    })!;
    assert.equal(
      local.shouldCall!({
        lesson,
        question: "What does student mean?",
        locale: "en",
      }),
      false,
    );
    const threadId = first.json().data.threadId;
    const second = await send("And how do I pronounce it?", threadId);
    assert.equal(second.statusCode, 200, second.body);
    assert.match(second.json().data.answer, /student/);
    assert.match(second.json().data.answer, /ˈstuːdənt/);
    assert.notEqual(second.json().data.answer, first.json().data.answer);
    const third = await send("What does it mean?", threadId);
    assert.equal(third.statusCode, 200, third.body);
    assert.equal(third.json().data.answer, first.json().data.answer);
    assert.equal(
      (await send("What does it mean?", undefined, b.headers)).statusCode,
      422,
    );
    const unrelated = await send(
      "What does it mean and which cryptocurrency should I buy?",
      threadId,
    );
    assert.equal(unrelated.statusCode, 422);
  } finally {
    await app.close();
    await db.close();
  }
});

test("daily help quotas use the server clock, preserve replay, and old tombstones do not accumulate forever", async () => {
  const db = await openDatabase({ name: "global-help-retention" });
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  const a = account();
  const input = {
    scope: { kind: "product" },
    question: "How do I change the interface language?",
    locale: "en",
    requestId: randomUUID(),
  };
  const send = (payload = input) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: a.headers,
      payload,
    });
  try {
    const first = await send();
    assert.equal(first.statusCode, 200);
    const response = first.json().data;
    const oldId = randomUUID();
    await db.query(
      "INSERT INTO assistant_messages(id,user_id,thread_id,request_id,input_hash,locale,created_at) VALUES($1,$2,$3,$4,'expired','en',clock_timestamp()-interval '31 days')",
      [oldId, a.userId, response.threadId, randomUUID()],
    );
    assert.equal(
      (await send({ ...input, requestId: randomUUID() })).statusCode,
      200,
    );
    assert.equal(
      (await db.query("SELECT id FROM assistant_messages WHERE id=$1", [oldId]))
        .rows.length,
      0,
    );
    await db.query(
      "UPDATE assistant_daily_requests SET count=500 WHERE user_id=$1",
      [a.userId],
    );
    assert.deepEqual((await send()).json().data, response);
    const limited = await send({ ...input, requestId: randomUUID() });
    assert.equal(limited.statusCode, 429);
    assert.equal(limited.json().error.code, "HELP_RATE_LIMIT");
    assert.equal(
      (
        await db.query(
          "SELECT id FROM assistant_messages WHERE user_id=$1 AND response IS NOT NULL",
          [a.userId],
        )
      ).rows.length,
      2,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("gateway exposes only the anonymous fixed FAQ and keeps chats and history authenticated", async () => {
  const db = await openDatabase({ name: "global-public-gateway" });
  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  const url = await tutor.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    secret,
    services: { tutor: url, identity: "http://127.0.0.1:1" },
    origin: "http://localhost:5173",
  });
  try {
    const faq = await gateway.inject({
      url: "/api/v1/tutor/product-help?topic=language&locale=en",
    });
    assert.equal(faq.statusCode, 200, faq.body);
    assert.equal(faq.json().data.source, "product_guide");
    assert.equal(
      (await gateway.inject({ url: "/api/v1/tutor/history" })).statusCode,
      401,
    );
    assert.equal(
      (
        await gateway.inject({
          method: "POST",
          url: "/api/v1/tutor/chat",
          headers: { origin: "http://localhost:5173" },
          payload: { scope: { kind: "product" } },
        })
      ).statusCode,
      401,
    );
  } finally {
    await gateway.close();
    await tutor.close();
    await db.close();
  }
});

test("public help is a fixed FAQ allowlist and owned scope history can be resolved and cleared without inference", async () => {
  const db = await openDatabase({ name: "global-public-history" });
  let inference = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
    provider: {
      answer: async () => {
        inference++;
        return "Must not run";
      },
    },
  });
  const a = account(),
    b = account();
  try {
    const faq = await app.inject({
      url: "/v1/tutor/product-help?topic=language&locale=vi",
    });
    assert.equal(faq.statusCode, 200, faq.body);
    assert.match(faq.json().data.answer, /ngôn ngữ giao diện/);
    assert.equal(faq.json().data.liveAI, false);
    assert.equal(
      (
        await app.inject({
          url: "/v1/tutor/product-help?topic=private&locale=en",
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          url: "/v1/tutor/product-help?topic=language&locale=en&question=private",
        })
      ).statusCode,
      400,
    );
    const history = (headers = a.headers) =>
      app.inject({
        method: "POST",
        url: "/v1/tutor/threads/resolve",
        headers,
        payload: { scope: { kind: "product" } },
      });
    assert.equal((await history()).json().data.threadId, null);
    const answer = await app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: a.headers,
      payload: {
        scope: { kind: "product" },
        question: "How do I change the interface language?",
        locale: "en",
        requestId: randomUUID(),
      },
    });
    assert.equal(answer.statusCode, 200);
    const threadId = answer.json().data.threadId;
    assert.equal((await history()).json().data.messages.length, 1);
    assert.equal((await history(b.headers)).json().data.threadId, null);
    assert.equal(
      (
        await app.inject({
          method: "DELETE",
          url: `/v1/tutor/threads/${threadId}`,
          headers: b.headers,
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: "DELETE",
          url: `/v1/tutor/threads/${threadId}`,
          headers: a.headers,
        })
      ).statusCode,
      200,
    );
    assert.equal((await history()).json().data.threadId, null);
    assert.equal(inference, 0);
  } finally {
    await app.close();
    await db.close();
  }
});

test("course guidance uses its owned next step and resources require ownership and an exact saved revision", async () => {
  const db = await openDatabase({ name: "global-course-resource" });
  const a = account(),
    b = account();
  let lessonsRead = 0;
  const context = {
    lesson: async () => {
      lessonsRead++;
      return publicLesson(lessons[0]!);
    },
    examActive: async () => false,
    course: async () => ({
      course: {
        id: "en-a1",
        language: "en",
        title: { en: "English A1", vi: "Tiếng Anh A1", zh: "英语A1" },
        description: { en: "Foundations", vi: "Cơ bản", zh: "基础" },
        level: "A1",
        lessonCount: 12,
        script: "Latin",
        lessons: [],
      },
      enrollment: { placementLevel: 2, completedLessons: ["en-a1-01"] },
      plan: {
        status: "ready",
        next: {
          id: "en-a1-02",
          title: { en: "My next lesson", vi: "Bài tiếp theo", zh: "下一课" },
        },
        review: [],
      },
    }),
  };
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context,
  });
  const send = (
    scope: Record<string, unknown>,
    question: string,
    headers = a.headers,
  ) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers,
      payload: { scope, question, requestId: randomUUID(), locale: "en" },
    });
  try {
    const course = await send(
      { kind: "course", courseId: "en-a1", releaseId: "current" },
      "What should I study next?",
    );
    assert.equal(course.statusCode, 200, course.body);
    assert.match(course.json().data.answer, /My next lesson/);
    assert.equal(course.json().data.source, "course_guide");
    assert.equal(lessonsRead, 0);
    assert.equal(
      (
        await send(
          { kind: "course", courseId: "en-a1", releaseId: "stale" },
          "What should I study next?",
        )
      ).statusCode,
      409,
    );
    const resourceId = randomUUID();
    await db.query(
      "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'my-test-notes',$3,$4)",
      [
        resourceId,
        a.userId,
        JSON.stringify({
          id: "my-test-notes",
          title: "My saved notes",
          language: "en",
          source: "Authored notes",
          license: "Internal study",
          url: "",
        }),
        "My saved notes\nThe student reads every morning.",
      ],
    );
    const resource = await send(
      { kind: "ownedResource", resourceId, revision: "current" },
      "How do I download these notes?",
    );
    assert.equal(resource.statusCode, 200, resource.body);
    assert.match(resource.json().data.answer, /My saved notes|download/i);
    assert.equal(resource.json().data.source, "saved_resource");
    assert.equal(
      (
        await send(
          { kind: "ownedResource", resourceId, revision: "current" },
          "How do I download these notes?",
          b.headers,
        )
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await send(
          { kind: "ownedResource", resourceId, revision: "wrong" },
          "How do I download these notes?",
        )
      ).statusCode,
      409,
    );
    assert.equal(lessonsRead, 0);
  } finally {
    await app.close();
    await db.close();
  }
});

test("global chat shares the legacy scheduler and refuses a late answer after another tab starts an exam", async () => {
  const db = await openDatabase({ name: "global-policy-race" });
  let active = false,
    calls = 0;
  let release!: () => void, started!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const running = new Promise<void>((resolve) => {
    started = resolve;
  });
  const lesson = publicLesson(lessons[0]!);
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => active },
    provider: {
      kind: "local",
      answer: async () => {
        calls++;
        started();
        await held;
        return "A grounded explanation.";
      },
    },
  });
  const a = account();
  try {
    const pending = app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: a.headers,
      payload: {
        scope: { kind: "lesson", lessonId: lesson.id, version: lesson.version },
        requestId: randomUUID(),
        locale: "en",
        question: "Explain this phrase in context.",
      },
    });
    const response = Promise.resolve(pending);
    await running;
    const legacy = await app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers: a.headers,
      payload: {
        lessonId: lesson.id,
        locale: "en",
        question: "What is student?",
      },
    });
    assert.equal(legacy.statusCode, 429);
    assert.equal(legacy.json().error.code, "HELP_PENDING");
    active = true;
    release();
    assert.equal((await response).statusCode, 403);
    assert.equal(calls, 1);
    assert.equal(
      (await db.query("SELECT id FROM assistant_messages")).rows.length,
      0,
    );
  } finally {
    release();
    await app.close();
    await db.close();
  }
});

test("product help resolves its own context without borrowing a lesson and identifies curated responses", async () => {
  const db = await openDatabase({ name: "global-product" });
  let lessonCalls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => {
        lessonCalls++;
        return publicLesson(lessons[0]!);
      },
      examActive: async () => false,
    },
  });
  const a = account();
  try {
    const response = await app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: a.headers,
      payload: {
        scope: { kind: "product" },
        requestId: randomUUID(),
        locale: "en",
        question: "How do I change the interface language?",
      },
    });
    assert.equal(response.statusCode, 200, response.body);
    const answer = response.json().data;
    assert.match(answer.answer, /language|interface/i);
    assert.equal(answer.source, "product_guide");
    assert.equal(answer.liveAI, false);
    assert.ok(answer.threadId && answer.messageId && answer.scopeRevision);
    assert.equal(lessonCalls, 0);
    assert.doesNotMatch(response.body, /lessonId|lessonVersion|student|I am/);
  } finally {
    await app.close();
    await db.close();
  }
});

test("global conversations replay once, keep scope and owner boundaries, and hide history during an assessment", async () => {
  const db = await openDatabase({ name: "global-owned-history" });
  let active = false;
  const lesson = publicLesson(lessons[0]!);
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => lesson,
      examActive: async () => active,
    },
  });
  const a = account(),
    b = account();
  try {
    const input = {
      scope: { kind: "lesson", lessonId: lesson.id, version: lesson.version },
      requestId: randomUUID(),
      locale: "vi",
      question: 'tôi không hiểu câu "I am a student" là gì',
    };
    const send = (payload: Record<string, unknown>, headers = a.headers) =>
      app.inject({ method: "POST", url: "/v1/tutor/chat", headers, payload });
    const first = await send(input);
    assert.equal(first.statusCode, 200, first.body);
    const reply = first.json().data;
    assert.match(reply.answer, /I am a student/);
    assert.deepEqual((await send(input)).json().data, reply);
    assert.equal(
      (await send({ ...input, question: "A different question" })).statusCode,
      409,
    );
    const history = await app.inject({
      url: `/v1/tutor/threads/${reply.threadId}`,
      headers: a.headers,
    });
    assert.equal(history.statusCode, 200);
    assert.equal(history.json().data.messages.length, 1);
    assert.equal(
      (
        await app.inject({
          url: `/v1/tutor/threads/${reply.threadId}`,
          headers: b.headers,
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await send(
          { ...input, threadId: reply.threadId, requestId: randomUUID() },
          b.headers,
        )
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await send({
          ...input,
          scope: { kind: "product" },
          threadId: reply.threadId,
          requestId: randomUUID(),
        })
      ).statusCode,
      409,
    );
    active = true;
    assert.equal((await send(input)).statusCode, 403);
    assert.equal(
      (
        await app.inject({
          url: `/v1/tutor/threads/${reply.threadId}`,
          headers: a.headers,
        })
      ).statusCode,
      403,
    );
    active = false;
    assert.equal(
      (
        await send({
          ...input,
          scope: { ...input.scope, version: lesson.version - 1 },
          requestId: randomUUID(),
        })
      ).statusCode,
      409,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
