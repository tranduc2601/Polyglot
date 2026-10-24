import test from "node:test";
import assert from "node:assert/strict";
import { ollamaProvider, openAIProvider } from "../apps/tutor/providers.js";

const input = {
  title: "Saved study notes",
  excerpts: [
    "A student is a person who studies. The plural is students.",
    "A teacher helps students learn.",
  ],
  question: "What does student mean? Explain in Vietnamese.",
  locale: "vi" as const,
};
type DocumentMethod = (
  question: typeof input,
) => Promise<{ answer: string; citations: number[] } | undefined>;
test("local document tutoring uses actual source excerpts, keeps citations bounded and refuses empty or truncated unsupported answers", async () => {
  const provider = ollamaProvider({
    url: "http://127.0.0.1:1",
    model: "unit-model",
  }) as ReturnType<typeof ollamaProvider> & { answerDocument?: DocumentMethod };
  assert.equal(typeof provider?.answerDocument, "function");
  let body: Record<string, any>;
  let result: Record<string, any> = {
    done: true,
    done_reason: "stop",
    message: {
      content: JSON.stringify({
        fullySupported: true,
        answer: "student nghĩa là người học.",
        citations: [0],
      }),
    },
  };
  const original = globalThis.fetch;
  globalThis.fetch = (async (_url, options) => {
    body = JSON.parse(options!.body as string);
    return new Response(JSON.stringify(result));
  }) as typeof fetch;
  try {
    const answer = await provider!.answerDocument!(input);
    assert.equal(answer?.answer, "student nghĩa là người học.");
    assert.deepEqual(answer?.citations, [0]);
    const sent = JSON.parse(body!.messages[1].content);
    assert.deepEqual(sent.excerpts, input.excerpts);
    assert.equal(sent.title, input.title);
    assert.equal(sent.lesson, undefined);
    assert.equal(body!.stream, false);
    assert.equal(body!.options.num_predict, 256);
    assert.ok(body!.format.required.includes("fullySupported"));
    assert.equal(body!.format.properties.citations.maxItems, 2);
    result.message.content = JSON.stringify({
      fullySupported: true,
      answer: "Invented",
      citations: [99],
    });
    await assert.rejects(provider!.answerDocument!(input), /invalid/);
    result.message.content = JSON.stringify({
      fullySupported: true,
      answer: "Unsupported",
      citations: [],
    });
    await assert.rejects(provider!.answerDocument!(input), /invalid/);
    result.message.content = JSON.stringify({
      fullySupported: false,
      answer: "",
      citations: [],
    });
    assert.equal(await provider!.answerDocument!(input), undefined);
    result.message.content = JSON.stringify({
      fullySupported: false,
      answer: "A partial explanation with an unsupported remainder.",
      citations: [0],
    });
    assert.equal(await provider!.answerDocument!(input), undefined);
    result.done_reason = "length";
    await assert.rejects(provider!.answerDocument!(input), /invalid/);
  } finally {
    globalThis.fetch = original;
  }
});

test("remote document tutoring uses Responses text.format and rejects incomplete responses without making a paid request", async () => {
  const oldKey = process.env.OPENAI_API_KEY,
    oldModel = process.env.OPENAI_MODEL,
    original = globalThis.fetch;
  process.env.OPENAI_API_KEY = "unit-test-key";
  process.env.OPENAI_MODEL = "unit-model";
  let status = "completed",
    captured: Record<string, any>;
  globalThis.fetch = (async (_url, options) => {
    captured = JSON.parse(options!.body as string);
    return new Response(
      JSON.stringify({
        status,
        output: [
          {
            type: "message",
            role: "assistant",
            status: "completed",
            content: [
              {
                type: "output_text",
                text: JSON.stringify({
                  fullySupported: true,
                  answer: "student nghĩa là người học.",
                  citations: [0],
                }),
              },
            ],
          },
        ],
      }),
    );
  }) as typeof fetch;
  try {
    const provider = openAIProvider() as ReturnType<typeof openAIProvider> & {
      answerDocument?: DocumentMethod;
    };
    assert.equal(typeof provider?.answerDocument, "function");
    assert.ok(await provider!.answerDocument!(input));
    assert.equal(captured!.store, false);
    assert.equal(captured!.text.format.type, "json_schema");
    assert.equal(captured!.text.format.strict, true);
    assert.equal(captured!.text.format.schema.additionalProperties, false);
    status = "incomplete";
    await assert.rejects(provider!.answerDocument!(input), /invalid/);
  } finally {
    globalThis.fetch = original;
    if (oldKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = oldModel;
  }
});
