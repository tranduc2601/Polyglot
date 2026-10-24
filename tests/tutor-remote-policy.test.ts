import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createTutorApp } from "../apps/tutor/app.js";
import { openAIProvider } from "../apps/tutor/providers.js";
import { curriculumAnswer } from "../apps/tutor/evidence.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";

function remoteProvider() {
  const prior = [process.env.OPENAI_API_KEY, process.env.OPENAI_MODEL];
  process.env.OPENAI_API_KEY = "test-only-never-sent";
  process.env.OPENAI_MODEL = "test-model";
  try {
    return openAIProvider()!;
  } finally {
    for (const [index, key] of ["OPENAI_API_KEY", "OPENAI_MODEL"].entries()) {
      if (prior[index] === undefined) delete process.env[key];
      else process.env[key] = prior[index];
    }
  }
}

test("remote tutor serves complete authored answers without a paid-provider request or false fallback", async (t) => {
  const db = await openDatabase({ name: "remote-curriculum-first" });
  const secret = "remote-curriculum-first-test-secret";
  const lesson = publicLesson(lessons[0]!);
  const app = await createTutorApp({
    db,
    secret,
    provider: remoteProvider(),
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => false },
  });
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(
      JSON.stringify({
        status: "completed",
        output: [
          {
            type: "message",
            role: "assistant",
            status: "completed",
            content: [
              { type: "output_text", text: "An unnecessary remote answer" },
            ],
          },
        ],
      }),
    );
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const payload = {
    lessonId: lesson.id,
    requestId: randomUUID(),
    question: "Why is I am correct instead of I is?",
    locale: "en",
  };
  try {
    for (let replay = 0; replay < 2; replay++) {
      const response = await app.inject({
        method: "POST",
        url: "/v1/tutor/help",
        headers,
        payload,
      });
      assert.equal(response.statusCode, 200);
      assert.equal(
        calls,
        0,
        "A complete authored answer must not incur provider work",
      );
      assert.equal(response.json().data.source, "curriculum");
      assert.equal(response.json().data.liveAI, false);
      assert.equal(response.json().data.fallback, false);
      assert.match(response.json().data.answer, /he\/she\/it is/);
    }
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      1,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("remote tutor remains available for natural and compound requests not completely answered by curriculum", async (t) => {
  const db = await openDatabase({ name: "remote-help-when-needed" });
  const secret = "remote-help-when-needed-test-secret";
  const lesson = publicLesson(lessons[0]!);
  const app = await createTutorApp({
    db,
    secret,
    provider: remoteProvider(),
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => false },
  });
  const calls: any[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      assert.equal(String(url), "https://api.openai.com/v1/responses");
      const body = JSON.parse(init!.body as string);
      calls.push(body);
      assert.equal(body.store, false);
      assert.equal(body.max_output_tokens, 500);
      return new Response(
        JSON.stringify({
          status: "completed",
          output: [
            {
              type: "message",
              role: "assistant",
              status: "completed",
              content: [
                {
                  type: "output_text",
                  text: "A bounded explanation for the learner's actual question.",
                },
              ],
            },
          ],
        }),
      );
    },
  );
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  try {
    for (const question of [
      "How can I introduce myself politely and ask the other person's name?",
      "Why is I am correct instead of I is? Also explain when I should use was.",
    ]) {
      assert.equal(curriculumAnswer(lesson, question, "en"), undefined);
      const response = await app.inject({
        method: "POST",
        url: "/v1/tutor/help",
        headers,
        payload: { lessonId: lesson.id, question, locale: "en" },
      });
      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.source, "remote_ai");
      assert.equal(response.json().data.liveAI, true);
      assert.equal(JSON.parse(calls.at(-1).input).question, question);
    }
    assert.equal(calls.length, 2);
  } finally {
    await app.close();
    await db.close();
  }
});
