import test from "node:test";
import assert from "node:assert/strict";
import { ollamaProvider } from "../apps/tutor/providers.js";
import { tutorContext, curriculumAnswer } from "../apps/tutor/evidence.js";
import { lessons, publicLesson } from "../apps/learning/content.js";

test("practice metadata stays separate from learner intent and cannot make unrelated questions answerable", async () => {
  const lesson = publicLesson(lessons.find((l) => l.id === "en-a1-20")!);
  const practiceQuestion = {
    prompt: "When is reception open and what should Ana do before class?",
    options: ["First, go to reception", "First, go to class", "Then, go home", "Visit the desk after class"],
  };
  const question = "When is the reception desk open and how can I get to room four?";
  const original = globalThis.fetch;
  let payload: any;
  let calls = 0;
  globalThis.fetch = (async (_url, options) => {
    calls++;
    payload = JSON.parse(JSON.parse(options!.body as string).messages[1].content);
    return new Response(JSON.stringify({done: true, done_reason: "stop", message: {content: '{"evidence":[0]}'}}));
  }) as typeof fetch;
  try {
    const provider = ollamaProvider({url: "http://127.0.0.1:11435", model: "qwen3:4b-instruct"})!;
    await provider.answer({lesson, question, locale: "en", practiceQuestion});
    assert.equal(payload.question, question);
    assert.deepEqual(payload.practiceQuestion, practiceQuestion);
    assert.ok(payload.evidence.some((text: string) => text.includes("lift beside the stairs") && text.includes("from nine to twelve")));
    await provider.answer({lesson, question: "Explain this question without giving the answer.", locale: "en", practiceQuestion});
    assert.ok(payload.evidence.length);
    const prior = calls;
    await assert.rejects(provider.answer({lesson, question: "What is the weather in Paris today?", locale: "en", practiceQuestion}), /no relevant evidence/);
    assert.equal(calls, prior);
    assert.equal(provider.shouldCall!({lesson, question: "What is the weather in Paris today?", locale: "en", practiceQuestion}), false);
    assert.equal(provider.shouldCall!({lesson, question: "Explain this question without giving the answer.", locale: "en", practiceQuestion}), true);
  } finally {
    globalThis.fetch = original;
  }
});
test("local tutor sends full teaching context without assessment answers and rejects truncation or empty responses", async () => {
  const lesson = publicLesson(lessons.find((l) => l.id === "zh-1-01")!);
  let body: any,
    result: any = {
      done: true,
      done_reason: "stop",
      message: { content: JSON.stringify({ evidence: [0] }) },
    };
  const original = globalThis.fetch;
  globalThis.fetch = (async (_url, options) => {
    body = JSON.parse(options!.body as string);
    return new Response(JSON.stringify(result));
  }) as typeof fetch;
  try {
    const provider = ollamaProvider({
      url: "http://127.0.0.1:11435",
      model: "qwen3:4b-instruct",
    })!;
    assert.ok(
      await provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
    );
    const context = JSON.parse(body.messages[1].content).lesson;
    assert.deepEqual(
      context,
      JSON.parse(JSON.stringify(tutorContext(lesson, "en"))),
    );
    assert.ok(context.unit.teachingPoints.length);
    assert.equal("questions" in context, false);
    assert.equal("answer" in context, false);
    assert.equal(body.stream, false);
    assert.equal(body.options.temperature, 0);
    assert.equal(body.format.properties.evidence.minItems, 0);
    result = {
      done: true,
      done_reason: "stop",
      message: { content: '{"evidence":[]}' },
    };
    assert.equal(
      await provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
      "",
      "Explicit rejection must remain distinct from provider failure",
    );
    result = {
      done: true,
      done_reason: "length",
      message: { content: "unfinished" },
    };
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
      /invalid/,
    );
    result = { done: true, done_reason: "stop", message: { content: "   " } };
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
      /invalid/,
    );
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(
      provider.answer({
        lesson,
        question: "meaning",
        locale: "en",
        signal: controller.signal,
      }),
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("curriculum retrieval preserves both terms in a comparison and refuses vague or unrelated generic matches", () => {
  const lesson = publicLesson(lessons[0]!);
  const answer = curriculumAnswer(
    lesson,
    'What is the difference between "name" and "student"?',
    "en",
  );
  assert.match(answer ?? "", /person is called/i);
  assert.match(answer ?? "", /person who studies/i);
  assert.equal(curriculumAnswer(lesson, "Can you help me?", "en"), undefined);
  assert.equal(
    curriculumAnswer(lesson, "Explain bitcoin in English please.", "en"),
    undefined,
  );
});

test("local AI selects authored evidence and cannot publish its invented teaching text or unknown evidence IDs", async () => {
  const lesson = publicLesson(lessons[0]!);
  const original = globalThis.fetch;
  let selection = { evidence: [0], answer: "Invented rule: I is is correct" };
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        done: true,
        done_reason: "stop",
        message: { content: JSON.stringify(selection) },
      }),
    )) as typeof fetch;
  try {
    const provider = ollamaProvider({
      url: "http://127.0.0.1:11435",
      model: "qwen3:4b-instruct",
    })!;
    const answer = await provider.answer({
      lesson,
      question: "Why is I am correct and I is wrong?",
      locale: "en",
    });
    assert.doesNotMatch(answer, /Invented rule/);
    assert.match(answer, /I am/);
    selection = { evidence: [9999], answer: "" };
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What does student mean?",
        locale: "en",
      }),
      /invalid/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
