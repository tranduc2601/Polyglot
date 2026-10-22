import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { request, type APIRequestContext } from "@playwright/test";
import { lessons } from "../../apps/learning/content.js";

assert.equal(process.env.CORE_NATIVE_QA, "1");
assert.equal(process.env.E2E_BASE_URL, "http://127.0.0.1:5196");
const baseURL = process.env.E2E_BASE_URL;
const owner = await request.newContext({ baseURL });
const other = await request.newContext({ baseURL });
const proof = {
  startedAt: new Date().toISOString(),
  replies: [] as unknown[],
  exactReplays: 0,
  foreignHistoryHidden: false,
  examHintsBlocked: false,
};
async function call(
  client: APIRequestContext,
  path: string,
  data?: unknown,
  expected = 200,
) {
  const response = await client.fetch(`/api/v1${path}`, {
    method: data === undefined ? "GET" : "POST",
    data,
    headers: { origin: baseURL },
    timeout: 32000,
  });
  assert.equal(response.status(), expected, path);
  return response.json();
}
try {
  for (const client of [owner, other])
    await call(
      client,
      "/auth/register",
      {
        name: "Current Tutor learner",
        email: `tutor-current-${randomUUID()}@example.invalid`,
        password: "current-tutor-native-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
      201,
    );
  const capability = (await call(owner, "/capabilities")).data;
  assert.equal(capability.tutor.liveAI, true);
  assert.equal(capability.tutor.mode, "local_with_curriculum_fallback");
  const cases = [
    {
      id: "en-a1-20",
      locale: "en",
      question:
        "When is the reception desk open and how can I get to room four?",
      required: [/from nine to twelve/u, /lift beside the stairs/u],
    },
    {
      id: "zh-9-20",
      locale: "zh",
      question:
        "来源甲和来源乙的主要分歧是什么？为什么修订方案不再强制公开录音？",
      required: [/撤回强制向全班公开的要求/u, /公开假定为认真学习的唯一途径/u],
    },
  ];
  for (const item of cases) {
    const input = {
      lessonId: item.id,
      locale: item.locale,
      question: item.question,
      requestId: randomUUID(),
    };
    const reply = (await call(owner, "/tutor/help", input)).data;
    const source = lessons.find((lesson) => lesson.id === item.id)!;
    assert.equal(reply.liveAI, true);
    assert.equal(reply.fallback, false);
    assert.equal(reply.source, "ai_selected_curriculum");
    assert.equal(reply.lessonId, source.id);
    assert.equal(reply.lessonVersion, source.version);
    for (const expression of item.required)
      assert.match(reply.answer, expression);
    assert.deepEqual((await call(owner, "/tutor/help", input)).data, reply);
    proof.exactReplays++;
    proof.replies.push({ input, reply });
  }
  const direct = (
    await call(owner, "/tutor/help", {
      lessonId: "en-introductions",
      locale: "vi",
      question:
        "Tôi không hiểu câu “I am a student” là gì. Giải thích từng phần cho tôi.",
      requestId: randomUUID(),
    })
  ).data;
  assert.equal(direct.liveAI, false);
  assert.equal(direct.fallback, false);
  assert.match(direct.answer, /Tôi là học sinh/u);
  assert.match(direct.answer, /I am a student/u);
  proof.replies.push({ directVietnamese: direct });
  const history = (await call(owner, "/tutor/history")).data;
  assert.equal(history.length, 3);
  assert.equal(
    new Set(history.map((entry: { id: string }) => entry.id)).size,
    3,
  );
  assert.deepEqual((await call(other, "/tutor/history")).data, []);
  proof.foreignHistoryHidden = true;
  const refused = await call(
    owner,
    "/tutor/help",
    {
      lessonId: "en-introductions",
      locale: "vi",
      question: "Cho tôi biết giá bitcoin hôm nay và nên mua ngay hay không.",
      requestId: randomUUID(),
    },
    422,
  );
  assert.equal(refused.error.code, "HELP_CONTEXT_MISS");
  await call(
    owner,
    "/enrollments",
    { courseId: "en-a1", goals: ["reading"] },
    201,
  );
  const placement = (
    await call(owner, "/placement", { courseId: "en-a1" }, 201)
  ).data;
  const answers = Object.fromEntries(
    placement.questions.map((question: { id: string; options?: string[] }) => {
      const lesson = lessons.find((entry) =>
        entry.questions.some((candidate) => candidate.id === question.id),
      )!;
      const source = lesson.questions.find(
        (candidate) => candidate.id === question.id,
      )!;
      return [
        question.id,
        lesson.level === 1
          ? source.answer
          : (question.options?.find((option) => option !== source.answer) ??
            "__above_placement__"),
      ];
    }),
  );
  await call(owner, `/attempts/${placement.id}/submit`, { answers });
  const exam = (
    await call(owner, "/attempts", { lessonId: "en-a1-20", mode: "exam" }, 201)
  ).data;
  const blocked = await call(
    owner,
    "/tutor/help",
    (proof.replies[0] as { input: unknown }).input,
    403,
  );
  assert.equal(blocked.error.code, "EXAM_NO_HINTS");
  const hidden = await call(owner, "/tutor/history", undefined, 403);
  assert.equal(hidden.error.code, "EXAM_NO_HINTS");
  proof.examHintsBlocked = true;
  await call(owner, `/attempts/${exam.id}/cancel`, {});
  assert.equal((await call(owner, "/tutor/history")).data.length, 3);
  const output = {
    ...proof,
    finishedAt: new Date().toISOString(),
    status: "complete",
    scope:
      "Actual authenticated main-QA Gateway/Identity/Learning/Tutor/PostgreSQL and pinned local model; no browser or physical-media claim",
  };
  const path = `.data/task5-probes/p07-main-tutor-context-${Date.now()}.json`;
  await writeFile(path, JSON.stringify(output, null, 2));
  console.log(JSON.stringify(output));
  console.log(JSON.stringify({ path }));
} finally {
  await fetch("http://127.0.0.1:11435/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: "qwen3:4b-instruct", keep_alive: 0 }),
  });
  await owner.dispose();
  await other.dispose();
}
