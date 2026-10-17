import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createTutorApp } from "../apps/tutor/app.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { ollamaProvider } from "../apps/tutor/providers.js";

test("lesson terms alone cannot make unrelated questions answerable, including provider failure", async () => {
  for (const availability of ["unavailable", "failing", "rejecting"] as const) {
    const db = await openDatabase({
      name: `tutor-answerability-${availability}`,
    });
    const secret = "answerability-test-secret";
    const app = await createTutorApp({
      db,
      secret,
      authorize: async (p) => p,
      context: {
        lesson: async () => publicLesson(lessons[0]!),
        examActive: async () => false,
      },
      provider:
        availability === "unavailable"
          ? undefined
          : {
              kind: "local",
              grounded: true,
              answer: async () => {
                if (availability === "failing")
                  throw new Error("Provider offline");
                return "";
              },
            },
    });
    const headers = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
    };
    try {
      for (const question of [
        "What scholarships can a student apply for?",
        "Compare the salary of a student and a teacher.",
        "I am a student; which stocks should I buy?",
        "What visa does a student need?",
      ]) {
        const response = await app.inject({
          method: "POST",
          url: "/v1/tutor/help",
          headers,
          payload: { lessonId: lessons[0]!.id, question, locale: "en" },
        });
        assert.equal(response.statusCode, 422, `${availability}: ${question}`);
      }
      assert.equal(
        (await db.query("SELECT id FROM tutor_history")).rows.length,
        0,
      );
    } finally {
      await app.close();
      await db.close();
    }
  }
});

test("an unambiguous authored answer needs no model call and is not marked as failed AI fallback", async () => {
  const db = await openDatabase({ name: "tutor-direct" }),
    secret = "tutor-direct-test-secret";
  let calls = 0;
  const provider = {
    ...ollamaProvider({
      url: "http://127.0.0.1:11435",
      model: "qwen3:4b-instruct",
    })!,
    answer: async () => {
      calls++;
      return "unexpected";
    },
  };
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    provider,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  try {
    const reply = await app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers: {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
      },
      payload: {
        lessonId: "en-introductions",
        question: "Why is I am correct instead of I is?",
        locale: "en",
      },
    });
    assert.equal(reply.statusCode, 200);
    assert.equal(reply.json().data.liveAI, false);
    assert.equal(reply.json().data.fallback, false);
    assert.equal(calls, 0);
    assert.match(reply.json().data.answer, /he\/she\/it is/);
  } finally {
    await app.close();
    await db.close();
  }
});

test("curriculum assistance selects the requested term and refuses unrelated questions without storing a misleading answer", async () => {
  const db = await openDatabase({ name: "tutor-relevance" });
  const secret = "tutor-relevance-test-secret";
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const ask = (question: string) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: { lessonId: "en-introductions", question, locale: "en" },
    });
  try {
    const student = await ask('What does "student" mean?');
    const name = await ask('What does "name" mean?');
    assert.equal(student.statusCode, 200);
    assert.equal(name.statusCode, 200);
    assert.match(student.json().data.answer, /person who studies/i);
    assert.match(name.json().data.answer, /person is called/i);
    assert.notEqual(student.json().data.answer, name.json().data.answer);
    assert.equal(student.json().data.liveAI, false);
    const irrelevant = await ask(
      "What is today's bitcoin price and should I buy it?",
    );
    assert.equal(irrelevant.statusCode, 422);
    assert.equal(irrelevant.json().error.code, "HELP_CONTEXT_MISS");
    const history = (
      await app.inject({ url: "/v1/tutor/history", headers })
    ).json().data;
    assert.equal(history.length, 2);
  } finally {
    await app.close();
    await db.close();
  }
});

test("assistance retry is idempotent and history is hidden during an assessment", async () => {
  const db = await openDatabase({ name: "tutor-retry" });
  const secret = "tutor-retry-test-secret";
  let exam = false,
    calls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => exam,
    },
    provider: {
      answer: async () => {
        calls++;
        return "student — a person who studies";
      },
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const payload = {
    lessonId: "en-introductions",
    question: "What does student mean?",
    locale: "en",
    requestId: randomUUID(),
  };
  try {
    const ask = () =>
      app.inject({ method: "POST", url: "/v1/tutor/help", headers, payload });
    const first = await ask(),
      replay = await ask();
    assert.equal(first.statusCode, 200);
    assert.deepEqual(replay.json().data, first.json().data);
    assert.equal(calls, 1);
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      1,
    );
    const mismatch = await app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: { ...payload, question: "What does name mean?" },
    });
    assert.equal(mismatch.statusCode, 409);
    exam = true;
    assert.equal((await ask()).statusCode, 403);
    assert.equal(
      (await app.inject({ url: "/v1/tutor/history", headers })).statusCode,
      403,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("one account cannot flood context checks while its first request is pending", async () => {
  const db = await openDatabase({ name: "tutor-admission" });
  const secret = "tutor-admission-test-secret";
  let release!: () => void,
    entered!: () => void,
    checks = 0;
  const gate = new Promise<void>((r) => (release = r)),
    start = new Promise<void>((r) => (entered = r));
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => {
        checks++;
        entered();
        await gate;
        return false;
      },
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const ask = () =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: {
        lessonId: "en-introductions",
        question: "What does student mean?",
        locale: "en",
      },
    });
  try {
    const first = ask();
    await start;
    const floods = Array.from({ length: 4 }, ask);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(checks, 1);
    release();
    assert.equal((await first).statusCode, 200);
    assert.ok((await Promise.all(floods)).every((r) => r.statusCode === 429));
  } finally {
    release();
    await app.close();
    await db.close();
  }
});

test("a provider response arriving after an assessment starts cannot reveal assistance or create history", async () => {
  const db = await openDatabase({ name: "tutor-policy-transition" }),
    secret = "tutor-transition-test-secret";
  let exam = false,
    release!: () => void;
  const entered = new Promise<void>((resolve) => {
    release = resolve;
  });
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => exam,
    },
    provider: {
      answer: async () => {
        release();
        await pending;
        return '"student" means a person who studies.';
      },
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    const request = app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: {
        lessonId: "en-introductions",
        question: "What does student mean?",
        locale: "en",
      },
    });
    await entered;
    exam = true;
    finish();
    const result = await request;
    assert.equal(result.statusCode, 403);
    assert.equal(result.json().error.code, "EXAM_NO_HINTS");
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      0,
    );
  } finally {
    finish();
    await app.close();
    await db.close();
  }
});
