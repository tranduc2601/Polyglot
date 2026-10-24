import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openAIProvider } from "../apps/tutor/providers.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createTutorProvider } from "../apps/tutor/tutor-provider.js";
import { signAssertion } from "../packages/runtime/security.js";

const lesson = publicLesson(lessons[0]!);
const input = () => ({
  lesson,
  question:
    "How can I introduce myself politely and ask the other person's name?",
  locale: "en" as const,
  signal: AbortSignal.timeout(10000),
});
const message = (text: string, patch: Record<string, unknown> = {}) => ({
  type: "message",
  role: "assistant",
  status: "completed",
  content: [{ type: "output_text", text }],
  ...patch,
});
const envelope = (output: unknown[], patch: Record<string, unknown> = {}) => ({
  status: "completed",
  error: null,
  incomplete_details: null,
  output,
  ...patch,
});
const provider = () =>
  openAIProvider({ key: "test-only-never-sent", model: "test-model" })!;
const document = () => ({
  title: "Saved notes",
  excerpts: ["A student is a person who studies."],
  question: "What does student mean?",
  locale: "en" as const,
  signal: AbortSignal.timeout(10000),
});

test("incomplete or refused remote output cannot become an accepted lesson answer", async (t) => {
  let body: any;
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(body)),
  );
  for (const sample of [
    envelope([message("A cut answer")], {
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
    }),
    envelope([message("A cut answer", { status: "incomplete" })]),
    envelope([
      message("Text beside a refusal", {
        content: [
          { type: "refusal", refusal: "No" },
          { type: "output_text", text: "Partial explanation" },
        ],
      }),
    ]),
    envelope([message("Not an assistant", { role: "user" })]),
    envelope([message("Still failed")], {
      error: { message: "private-provider-marker" },
    }),
    { output: [message("Missing terminal state")] },
    envelope([message("Only commentary", { phase: "commentary" })]),
    envelope([
      { type: "function_call", name: "unrequested-tool" },
      message("Answer"),
    ]),
    envelope([message("Unknown phase", { phase: "unknown" })]),
    envelope([message("x".repeat(12001))]),
    envelope([]),
  ]) {
    body = sample;
    await assert.rejects(provider().answer(input()));
  }
});

test("only final answer content is presented when the provider includes commentary and reasoning", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify(
          envelope([
            {
              type: "reasoning",
              summary: [{ text: "private-reasoning-marker" }],
            },
            message("intermediary-marker", { phase: "commentary" }),
            message("A final useful explanation.", { phase: "final_answer" }),
          ]),
        ),
      ),
  );
  assert.equal(await provider().answer(input()), "A final useful explanation.");
});

test("completed unphased multi-message answers retain their text order", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify(
          envelope([message("First part."), message("Second part.")]),
        ),
      ),
  );
  assert.equal(await provider().answer(input()), "First part.\nSecond part.");
});

test("document guidance ignores intermediary notes but preserves final citations and refusal semantics", async (t) => {
  const text = JSON.stringify({
    fullySupported: true,
    answer: "A student studies.",
    citations: [0],
  });
  let body: any = envelope([
    message("intermediary-marker", { phase: "commentary" }),
    message(text, { phase: "final_answer" }),
  ]);
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(body)),
  );
  assert.deepEqual(await provider().answerDocument!(document()), {
    answer: "A student studies.",
    citations: [0],
  });
  body = envelope([message(text, { status: "incomplete" })]);
  await assert.rejects(provider().answerDocument!(document()));
  body = envelope([
    message("", { content: [{ type: "refusal", refusal: "No" }] }),
  ]);
  assert.equal(await provider().answerDocument!(document()), undefined);
  body = envelope([message("private-document-marker invalid JSON")]);
  await assert.rejects(
    provider().answerDocument!(document()),
    (e) => e instanceof Error && !e.message.includes("private-document-marker"),
  );
});

test("oversized provider streams are cancelled before their valid-looking answer is accepted", async (t) => {
  let cancelled = false,
    pulls = 0;
  const bytes = new TextEncoder().encode(
    JSON.stringify(
      envelope([message("A small answer.")], { padding: "x".repeat(180000) }),
    ),
  );
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          pull(controller) {
            const offset = pulls++ * 8192;
            if (offset >= bytes.length) {
              controller.close();
              return;
            }
            controller.enqueue(bytes.slice(offset, offset + 8192));
          },
          cancel() {
            cancelled = true;
          },
        }),
      ),
  );
  await assert.rejects(provider().answer(input()));
  assert.equal(cancelled, true);
  assert.ok(pulls * 8192 < bytes.length);
});

test("invalid UTF8 or malformed JSON never leaks a provider payload in the error", async (t) => {
  const bytes = new TextEncoder().encode(
    JSON.stringify(envelope([message("prefix~suffix")])),
  );
  bytes[bytes.indexOf(0x7e)] = 0xff;
  let body: BodyInit = bytes;
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  await assert.rejects(provider().answer(input()));
  body = "private-provider-marker not JSON";
  await assert.rejects(
    provider().answer(input()),
    (e) => e instanceof Error && !e.message.includes("private-provider-marker"),
  );
});

test("a late transport success after caller cancellation cannot return an answer", async (t) => {
  const cancel = new AbortController();
  let discarded = false;
  t.mock.method(globalThis, "fetch", async () => {
    cancel.abort();
    let timer: ReturnType<typeof setTimeout>;
    return new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(
              JSON.stringify(envelope([message("Late answer")])),
            ),
          );
          timer = setTimeout(() => controller.close(), 100);
        },
        cancel() {
          clearTimeout(timer);
          discarded = true;
        },
      }),
    );
  });
  await assert.rejects(
    provider().answer({ ...input(), signal: cancel.signal }),
  );
  assert.equal(discarded, true);
});

test("transport errors and non-success bodies are sanitized and discarded", async (t) => {
  let mode = "http",
    discarded = false;
  t.mock.method(globalThis, "fetch", async () => {
    if (mode === "network") throw new Error("private-transport-marker");
    if (mode === "empty") return new Response(null, { status: 204 });
    return new Response(
      new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode("private-transport-marker"));
        },
        cancel() {
          discarded = true;
        },
      }),
      { status: 503 },
    );
  });
  for (const kind of ["http", "network", "empty"]) {
    mode = kind;
    await assert.rejects(
      provider().answer(input()),
      (e) =>
        e instanceof Error && !e.message.includes("private-transport-marker"),
    );
  }
  assert.equal(discarded, true);
});

test("caller cancellation releases an unfinished provider body without waiting for EOF", async (t) => {
  const abort = new AbortController();
  let discarded = false;
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          pull() {
            abort.abort();
          },
          cancel() {
            discarded = true;
          },
        }),
      ),
  );
  await assert.rejects(provider().answer({ ...input(), signal: abort.signal }));
  assert.equal(discarded, true);
});

test("split multibyte text survives bounded UTF8 decoding", async (t) => {
  const answer = "学生 means student. Tôi đang học.";
  const bytes = new TextEncoder().encode(
    JSON.stringify(envelope([message(answer)])),
  );
  let index = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          pull(c) {
            if (index === bytes.length) c.close();
            else c.enqueue(bytes.slice(index, ++index));
          },
        }),
      ),
  );
  assert.equal(await provider().answer(input()), answer);
});

test("invalid remote answers are not published or saved, and their unavailable circuit preserves curriculum help", async (t) => {
  const db = await openDatabase({ name: "response-integrity" }),
    secret = "response-integrity-test-secret";
  const selected = (await createTutorProvider(db, {
    TUTOR_PROVIDER: "openai",
    TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "10",
    OPENAI_API_KEY: "test-only-never-sent",
    OPENAI_MODEL: "test-model",
  }))!;
  let calls = 0,
    exam = false;
  const app = await createTutorApp({
    db,
    secret,
    provider: selected,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => exam },
  });
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(
      JSON.stringify(
        envelope([message("partial-private-marker")], { status: "incomplete" }),
      ),
    );
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
    "accept-language": "en",
  };
  const ask = (question = input().question) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: {
        lessonId: lesson.id,
        locale: "en",
        question,
        requestId: randomUUID(),
      },
    });
  try {
    for (let i = 0; i < 4; i++) {
      const r = await ask();
      assert.equal(r.statusCode, 503);
      assert.equal(r.json().error.code, "HELP_AI_UNAVAILABLE");
      assert.doesNotMatch(r.body, /partial-private-marker/);
    }
    assert.equal(calls, 3);
    assert.equal(
      (await db.query("SELECT id FROM tutor_history")).rows.length,
      0,
    );
    assert.equal(
      Number(
        (
          await db.query<{ requests: string }>(
            "SELECT requests FROM tutor_ai_daily_usage",
          )
        ).rows[0]!.requests,
      ),
      3,
    );
    const known = await ask("Why is I am correct instead of I is?");
    assert.equal(known.statusCode, 200);
    assert.equal(known.json().data.source, "curriculum");
    assert.equal(calls, 3);
    assert.doesNotMatch(
      JSON.stringify(
        (await db.query("SELECT response FROM tutor_history")).rows,
      ),
      /partial-private-marker/,
    );
    exam = true;
    assert.equal((await ask()).statusCode, 403);
    assert.equal(calls, 3);
  } finally {
    await app.close();
    await db.close();
  }
});
