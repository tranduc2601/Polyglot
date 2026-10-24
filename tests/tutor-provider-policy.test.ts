import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { signAssertion } from "../packages/runtime/security.js";

const configured = {
  TUTOR_PROVIDER: "openai",
  OPENAI_API_KEY: "test-only-never-sent",
  OPENAI_MODEL: "configured-test-model",
  TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "3",
};
const lesson = publicLesson(lessons[0]!);
const question = () => ({
  lesson,
  question:
    "How can I introduce myself politely and ask for another person's name?",
  locale: "en" as const,
  signal: AbortSignal.timeout(10000),
});
const document = () => ({
  title: "Saved notes",
  excerpts: ["A student is a person who studies. A teacher helps students."],
  question: "What does student mean?",
  locale: "en" as const,
  signal: AbortSignal.timeout(10000),
});
function response(text = "A short explanation.") {
  return new Response(
    JSON.stringify({
      status: "completed",
      output: [
        {
          type: "message",
          role: "assistant",
          status: "completed",
          content: [{ type: "output_text", text }],
        },
      ],
    }),
  );
}
async function database() {
  const postgresUrl = process.env.TUTOR_POLICY_NATIVE_URL;
  if (postgresUrl) {
    const url = new URL(postgresUrl);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.port, "5449");
    assert.match(url.pathname, /^\/coreqa_tutor_policy_[a-f0-9]{12}$/);
  }
  const db = await openDatabase({ name: "tutor-provider-policy", postgresUrl });
  if (
    (
      await db.query<{ name: string | null }>(
        "SELECT to_regclass('tutor_ai_daily_usage')::text AS name",
      )
    ).rows[0]!.name
  )
    await db.exec("DELETE FROM tutor_ai_daily_usage");
  return db;
}
async function select(
  db: Database,
  env: Record<string, string | undefined> = {},
) {
  const m = await import("../apps/tutor/tutor-provider.js").catch(() => null);
  assert.equal(
    typeof m?.createTutorProvider,
    "function",
    "Tutor needs explicit selection and shared remote admission",
  );
  return m!.createTutorProvider(db, env);
}
async function environment<T>(
  values: Record<string, string>,
  work: () => Promise<T>,
) {
  const prior = Object.fromEntries(
    Object.keys(values).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, values);
  try {
    return await work();
  } finally {
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
const secret = "tutor-production-policy-test-secret";

test("none mode cannot activate paid Tutor capabilities from leftover remote credentials", async () => {
  const db = await database();
  let app: Awaited<ReturnType<typeof createTutorApp>> | undefined;
  try {
    app = await environment(
      {
        ...configured,
        TUTOR_PROVIDER: "none",
        SPEECH_LOCAL: "0",
        CAPTION_SPEECH_PROVIDER: "off",
        CAPTION_TRANSLATION_PROVIDER: "off",
      },
      () =>
        createTutorApp({
          db,
          secret,
          authorize: async (p) => p,
          context: {
            lesson: async () => lesson,
            examActive: async () => false,
          },
        }),
    );
    const result = await app.inject({
      url: "/v1/capabilities",
      headers: {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
      },
    });
    assert.equal(result.statusCode, 200);
    assert.equal(result.json().data.tutor.liveAI, false);
    assert.equal(result.json().data.tutor.mode, "curriculum");
  } finally {
    if (app) await app.close();
    await db.close();
  }
});

test("Tutor default, none, off and zero remote allowance never construct an active provider or migrate usage", async (t) => {
  const db = await database();
  t.mock.method(db, "migrate", async () => {
    assert.fail("Disabled remote Tutor must not add a migration");
  });
  try {
    assert.equal(await select(db), undefined);
    for (const mode of [undefined, "none", "off"])
      assert.equal(
        await select(db, { ...configured, TUTOR_PROVIDER: mode }),
        undefined,
      );
    assert.equal(
      await select(db, {
        ...configured,
        TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "0",
      }),
      undefined,
    );
  } finally {
    await db.close();
  }
});

test("Tutor rejects malformed mode, enabled credentials and non-integer daily limits without leaking values", async () => {
  const db = await database();
  try {
    for (const patch of [
      { TUTOR_PROVIDER: "typo" },
      { TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "1e3" },
      { TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "-1" },
      { OPENAI_API_KEY: "" },
      { OPENAI_MODEL: "" },
      { OPENAI_API_KEY: "secret\ninjected" },
    ])
      await assert.rejects(
        select(db, { ...configured, ...patch }),
        (e) =>
          e instanceof Error &&
          /^(?:Invalid Tutor|Incomplete Tutor)/.test(e.message) &&
          !e.message.includes("test-only-never-sent") &&
          !e.message.includes("secret"),
      );
  } finally {
    await db.close();
  }
});

test("lesson and owned-document network requests share one persistent daily allowance", async (t) => {
  const db = await database();
  let calls = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, init?: RequestInit) => {
      calls++;
      const body = JSON.parse(init!.body as string);
      return body.text
        ? response(
            JSON.stringify({
              fullySupported: true,
              answer: "A student studies.",
              citations: [0],
            }),
          )
        : response();
    },
  );
  try {
    const env = { ...configured, TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "2" },
      provider = (await select(db, env))!;
    assert.equal(await provider.answer(question()), "A short explanation.");
    assert.equal(
      (await provider.answerDocument!(document()))!.answer,
      "A student studies.",
    );
    const restarted = (await select(db, env))!;
    await assert.rejects(
      restarted.answer(question()),
      (e: any) => e.status === 429 && e.code === "HELP_AI_LIMIT",
    );
    const lower = (await select(db, {
      ...env,
      TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "1",
    }))!;
    await assert.rejects(
      lower.answerDocument!(document()),
      (e: any) => e.status === 429,
    );
    assert.equal(calls, 2);
    assert.equal(
      Number(
        (
          await db.query<{ requests: string }>(
            "SELECT requests FROM tutor_ai_daily_usage",
          )
        ).rows[0]!.requests,
      ),
      2,
    );
  } finally {
    await db.close();
  }
});

test("invalid document context and pre-aborted work cannot reserve an AI call", async (t) => {
  const db = await database();
  t.mock.method(globalThis, "fetch", async () => {
    assert.fail("No remote work expected");
  });
  try {
    const provider = (await select(db, configured))!;
    await assert.rejects(
      provider.answerDocument!({ ...document(), excerpts: [] }),
    );
    await assert.rejects(
      provider.answerDocument!({ ...document(), signal: AbortSignal.abort() }),
    );
    await assert.rejects(
      provider.answer({ ...question(), signal: AbortSignal.abort() }),
    );
    assert.equal(
      (await db.query("SELECT * FROM tutor_ai_daily_usage")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

test("independent Tutor factories atomically share admission and retain conservative charges for failures", async (t) => {
  const db = await database();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response("unavailable", { status: 503 });
  });
  const other = process.env.TUTOR_POLICY_NATIVE_URL
    ? await openDatabase({
        name: "tutor-other-pool",
        postgresUrl: process.env.TUTOR_POLICY_NATIVE_URL,
      })
    : db;
  try {
    const a = (await select(db, configured))!,
      b = (await select(other, configured))!;
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) => (i % 2 ? a : b).answer(question())),
    );
    assert.equal(calls, 3);
    assert.equal(
      results.filter(
        (r) =>
          r.status === "rejected" && (r.reason as any).code === "HELP_AI_LIMIT",
      ).length,
      17,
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
  } finally {
    if (other !== db) await other.close();
    await db.close();
  }
});

test("Tutor admission uses the database UTC day and retains only aggregate counts", async (t) => {
  const db = await database(),
    originalNow = Date.now;
  t.mock.method(globalThis, "fetch", async () => response());
  try {
    const provider = (await select(db, configured))!;
    const day = (
      await db.query<{ day: string }>(
        "SELECT (clock_timestamp() AT TIME ZONE 'UTC')::date::text AS day",
      )
    ).rows[0]!.day;
    await db.exec(
      "INSERT INTO tutor_ai_daily_usage VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date-1,25),((clock_timestamp() AT TIME ZONE 'UTC')::date-31,1)",
    );
    if (process.env.TUTOR_POLICY_NATIVE_URL) Date.now = () => 4102444800000;
    await provider.answer(question());
    Date.now = originalNow;
    const rows = (
      await db.query<{ day: string; requests: string }>(
        "SELECT day::text,requests FROM tutor_ai_daily_usage ORDER BY day",
      )
    ).rows;
    assert.equal(rows.length, 2);
    assert.equal(Number(rows[0]!.requests), 25);
    assert.equal(rows[1]!.day, day);
    assert.equal(Number(rows[1]!.requests), 1);
    assert.deepEqual(
      (
        await db.query<{ column_name: string }>(
          "SELECT column_name FROM information_schema.columns WHERE table_name='tutor_ai_daily_usage' ORDER BY ordinal_position",
        )
      ).rows.map((r) => r.column_name),
      ["day", "requests"],
    );
  } finally {
    Date.now = originalNow;
    await db.close();
  }
});

test("curriculum, accepted replay and exam policy bypass paid work; exhausted lesson/document quota stays actionable", async (t) => {
  const db = await database();
  let calls = 0,
    exam = false;
  const provider = (await select(db, {
    ...configured,
    TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "1",
  }))!;
  const app = await createTutorApp({
    db,
    secret,
    provider,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => exam },
  });
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return response();
  });
  const userId = randomUUID(),
    headers = {
      authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
      "accept-language": "en",
    };
  const payload = {
    lessonId: lesson.id,
    locale: "en",
    requestId: randomUUID(),
    question: question().question,
  };
  const known = () =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: {
        ...payload,
        requestId: randomUUID(),
        question: "Why is I am correct instead of I is?",
      },
    });
  try {
    assert.equal((await known()).json().data.source, "curriculum");
    assert.equal(calls, 0);
    for (let i = 0; i < 2; i++)
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/tutor/help",
            headers,
            payload,
          })
        ).statusCode,
        200,
      );
    assert.equal(calls, 1);
    for (let repeat = 0; repeat < 3; repeat++) {
      const exceeded = await app.inject({
        method: "POST",
        url: "/v1/tutor/help",
        headers,
        payload: {
          ...payload,
          requestId: randomUUID(),
          question: "How can I ask someone to repeat their name politely?",
        },
      });
      assert.equal(exceeded.statusCode, 429);
      assert.equal(exceeded.json().error.code, "HELP_AI_LIMIT");
      assert.doesNotMatch(exceeded.body, /test-only-never-sent/);
    }
    assert.equal((await known()).json().data.source, "curriculum");
    assert.equal(calls, 1);
    const resourceId = randomUUID();
    await db.query(
      "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'policy-notes',$3,$4)",
      [
        resourceId,
        userId,
        JSON.stringify({ title: "Reading notes", id: "policy-notes" }),
        document().excerpts[0],
      ],
    );
    const doc = await app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers,
      payload: {
        scope: { kind: "ownedResource", resourceId, revision: "current" },
        locale: "en",
        question: "What does student mean?",
        requestId: randomUUID(),
      },
    });
    assert.equal(doc.statusCode, 429);
    assert.equal(doc.json().error.code, "HELP_AI_LIMIT");
    assert.equal(calls, 1);
    await db.exec("DELETE FROM tutor_ai_daily_usage");
    const restored = await app.inject({
      method: "POST",
      url: "/v1/tutor/help",
      headers,
      payload: { ...payload, requestId: randomUUID() },
    });
    assert.equal(
      restored.statusCode,
      200,
      "Budget rejection must not poison the provider-failure circuit",
    );
    assert.equal(calls, 2);
    exam = true;
    assert.equal((await known()).statusCode, 403);
    assert.equal(calls, 2);
  } finally {
    await app.close();
    await db.close();
  }
});
