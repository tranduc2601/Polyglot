import test from "node:test";
import assert from "node:assert/strict";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { curriculumAnswer } from "../apps/tutor/evidence.js";
import { createHybridTutorProvider } from "../apps/tutor/hybrid-tutor-provider.js";

const sampleLesson = publicLesson(lessons[0]!);

test("hybrid tutor answers curriculum hits at Tier 0 with 0 network fetches", async () => {
  let fetches = 0;
  const fakeFetch: typeof fetch = async () => {
    fetches++;
    return new Response(JSON.stringify({}), { status: 500 });
  };
  const provider = createHybridTutorProvider({
    ollamaUrl: "http://127.0.0.1:11435",
    ollamaModel: "qwen3:4b-instruct",
    groqApiKey: "gsk_test_key_1234567890",
    groqModel: "openai/gpt-oss-20b",
    geminiApiKey: "AIzaDummyGeminiKey1234567890",
    geminiModel: "gemini-3.1-flash-lite",
    fetchFn: fakeFetch,
  });

  // Find a question guaranteed to trigger curriculumAnswer on lessons[0]
  const vocabTerm = sampleLesson.vocabulary[0]?.term ?? "hello";
  const directQuestion = `What does "${vocabTerm}" mean?`;
  const staticHit = curriculumAnswer(sampleLesson, directQuestion, "en");
  assert.ok(staticHit, "Expected curriculumAnswer to match first vocabulary term");

  const ans = await provider.answer({
    lesson: sampleLesson,
    question: directQuestion,
    locale: "en",
  });
  assert.equal(fetches, 0);
  assert.equal(ans, staticHit);
});

test("hybrid tutor falls back Ollama -> Groq (<=3000 chars, max_tokens 350) -> Gemini (PII scrubbed) -> safe static", async () => {
  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  let mode: "groq-429-gemini-ok" | "all-fail" = "groq-429-gemini-ok";

  const fakeFetch: typeof fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const rawBody = typeof init?.body === "string" ? init.body : "{}";
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    calls.push({ url, body: parsed });

    if (url.startsWith("http://127.0.0.1:11435")) {
      throw new Error("Ollama offline");
    }
    if (url.startsWith("https://api.groq.com")) {
      if (mode === "groq-429-gemini-ok") {
        return new Response(JSON.stringify({ error: "rate_limited" }), { status: 429 });
      }
      return new Response(JSON.stringify({ error: "down" }), { status: 503 });
    }
    if (url.startsWith("https://generativelanguage.googleapis.com")) {
      if (mode === "groq-429-gemini-ok") {
        return new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: "Gemini scrubbed explanation." }] } }],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ error: "timeout" }), { status: 503 });
    }
    return new Response("unexpected", { status: 404 });
  };

  const provider = createHybridTutorProvider({
    ollamaUrl: "http://127.0.0.1:11435",
    ollamaModel: "qwen3:4b-instruct",
    groqApiKey: "gsk_test_key_1234567890",
    groqModel: "openai/gpt-oss-20b",
    geminiApiKey: "AIzaDummyGeminiKey1234567890",
    geminiModel: "gemini-3.1-flash-lite",
    fetchFn: fakeFetch,
  });

  const piiQuestion =
    "Can you help user foo@bar.vn (+84901234567) reading D:\\Desktop\\t-i-2\\secret.txt understand the grammar nuance in this dialogue?";

  const geminiAns = await provider.answer({
    lesson: sampleLesson,
    question: piiQuestion,
    locale: "en",
  });
  assert.equal(geminiAns, "Gemini scrubbed explanation.");

  const groqCall = calls.find((c) => c.url.startsWith("https://api.groq.com"));
  assert.ok(groqCall, "Expected Groq call after Ollama failure");
  assert.equal(groqCall.body.max_tokens, 350);
  const groqMessages = JSON.stringify(groqCall.body.messages ?? "");
  assert.ok(groqMessages.length <= 3600);
  const groqUserMsg =
    (groqCall.body.messages as Array<{ role: string; content: string }>).find((m) => m.role === "user")
      ?.content ?? "";
  assert.ok(groqUserMsg.length <= 3000, `Expected <=3000 chars for Groq TPM cap, got ${groqUserMsg.length}`);

  const geminiCall = calls.find((c) => c.url.startsWith("https://generativelanguage.googleapis.com"));
  assert.ok(geminiCall, "Expected Gemini call after Groq 429");
  const serializedGemini = JSON.stringify(geminiCall.body);
  assert.ok(!serializedGemini.includes("foo@bar.vn"));
  assert.ok(!serializedGemini.includes("901234567"));
  assert.ok(!serializedGemini.includes("secret.txt"));
  assert.ok(serializedGemini.includes("[redacted-email]"));

  // Now fail all tiers -> graceful static guidance without throwing
  mode = "all-fail";
  const staticFallback = await provider.answer({
    lesson: sampleLesson,
    question: "Why is grammar structured this way across the dialogue?",
    locale: "en",
  });
  assert.ok(typeof staticFallback === "string" && staticFallback.length > 10);
});
