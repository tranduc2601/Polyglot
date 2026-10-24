import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { signAssertion } from "../packages/runtime/security.js";

const configured = {
  CAPTION_SPEECH_PROVIDER: "openai",
  CAPTION_SPEECH_MODEL: "whisper-1",
  CAPTION_SPEECH_API_KEY: "test-only-never-sent",
  CAPTION_SPEECH_MAX_SECONDS_PER_DAY: "30",
  CAPTION_TRANSLATION_PROVIDER: "openai",
  CAPTION_TRANSLATION_MODEL: "configured-translation-model",
  CAPTION_TRANSLATION_API_KEY: "test-only-never-sent",
  CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "20",
};
const input = () => ({
  text: "Hello",
  sourceLanguage: "en" as const,
  targetLanguage: "vi" as const,
  signal: AbortSignal.timeout(10000),
});
const translated = (translation: unknown = "Xin chào", extra = {}) =>
  new Response(
    JSON.stringify({
      status: "completed",
      output: [
        {
          type: "message",
          role: "assistant",
          content: [
            {
              type: "output_text",
              text: JSON.stringify({ translation, ...extra }),
            },
          ],
        },
      ],
    }),
  );
function wav(seconds = 1) {
  const data = Buffer.alloc(44 + seconds * 32000);
  data.write("RIFF");
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(16000, 24);
  data.writeUInt32LE(32000, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(data.length - 44, 40);
  return data.toString("base64");
}
async function database() {
  const postgresUrl = process.env.CAPTION_NATIVE_TEST_URL;
  if (postgresUrl) {
    const url = new URL(postgresUrl);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.port, "5449");
    assert.match(url.pathname, /^\/coreqa_caption_[a-f0-9]{12}$/);
  }
  const db = await openDatabase({ name: "caption-provider-test", postgresUrl });
  if (
    (
      await db.query<{ name: string | null }>(
        "SELECT to_regclass('tutor_caption_usage')::text AS name",
      )
    ).rows[0]!.name
  )
    await db.exec("DELETE FROM tutor_caption_usage");
  return db;
}
async function create(
  db: Database,
  env: Record<string, string | undefined> = {},
) {
  const module = await import("../apps/tutor/caption-providers.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.createCaptionProviders,
    "function",
    "CC needs explicit optional server providers and shared admission limits",
  );
  return module!.createCaptionProviders(db, env);
}

test("caption providers stay off without explicit opt-in and positive budgets, regardless of Tutor credentials", async (t) => {
  const db = await database();
  t.mock.method(globalThis, "fetch", async () => {
    assert.fail("Disabled captions cannot call a provider");
  });
  try {
    t.mock.method(db, "migrate", async () => {
      assert.fail("Disabled captions must not add a migration");
    });
    assert.deepEqual(await create(db), {});
    assert.deepEqual(
      await create(db, {
        TUTOR_PROVIDER: "ollama",
        TUTOR_OLLAMA_URL: "http://127.0.0.1:11435",
        TUTOR_OLLAMA_MODEL: "old-local",
        OPENAI_API_KEY: "unrelated-key",
        OPENAI_MODEL: "unrelated-model",
        SPEECH_LOCAL: "1",
      }),
      {},
    );
    assert.deepEqual(
      await create(db, {
        ...configured,
        CAPTION_SPEECH_MAX_SECONDS_PER_DAY: "0",
        CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "0",
      }),
      {},
    );
  } finally {
    await db.close();
  }
});

test("caption provider configuration fails closed without exposing values", async () => {
  const db = await database();
  try {
    for (const patch of [
      { CAPTION_TRANSLATION_PROVIDER: "typo" },
      { CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "1e3" },
      { CAPTION_SPEECH_MAX_SECONDS_PER_DAY: "-1" },
      { CAPTION_TRANSLATION_API_KEY: "" },
      { CAPTION_SPEECH_MODEL: "" },
      { CAPTION_TRANSLATION_API_KEY: "secret\ninjected" },
    ])
      await assert.rejects(
        create(db, { ...configured, ...patch }),
        (e) =>
          e instanceof Error &&
          /caption/i.test(e.message) &&
          !e.message.includes("test-only-never-sent") &&
          !e.message.includes("secret"),
      );
  } finally {
    await db.close();
  }
});

test("remote translation sends only bounded caption data with structured output and no retained response", async (t) => {
  const db = await database();
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      assert.equal(String(url), "https://api.openai.com/v1/responses");
      assert.equal(init!.redirect, "error");
      assert.ok(init!.signal instanceof AbortSignal);
      const body = JSON.parse(init!.body as string);
      assert.equal(body.model, configured.CAPTION_TRANSLATION_MODEL);
      assert.equal(body.store, false);
      assert.equal(body.max_output_tokens, 512);
      assert.equal(body.text.format.type, "json_schema");
      assert.equal(body.text.format.strict, true);
      assert.equal(body.text.format.schema.additionalProperties, false);
      assert.deepEqual(JSON.parse(body.input), {
        caption: "Hello",
        sourceLanguage: "en",
        targetLanguage: "vi",
      });
      assert.equal(body.tools, undefined);
      assert.equal(body.previous_response_id, undefined);
      return translated();
    },
  );
  try {
    const providers = await create(db, configured);
    assert.equal(await providers.translate!(input()), "Xin chào");
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='translation'",
          )
        ).rows[0]!.units,
      ),
      1,
    );
  } finally {
    await db.close();
  }
});

test("remote ASR sends the validated WAV file and explicit language without retaining audio locally", async (t) => {
  const db = await database();
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      assert.equal(
        String(url),
        "https://api.openai.com/v1/audio/transcriptions",
      );
      assert.equal(init!.redirect, "error");
      const body = init!.body as FormData;
      assert.ok(body instanceof FormData);
      assert.equal(body.get("model"), "whisper-1");
      assert.equal(body.get("language"), "zh");
      assert.equal(body.get("response_format"), "json");
      const file = body.get("file") as File;
      assert.equal(file.name, "caption.wav");
      assert.equal(file.type, "audio/wav");
      assert.deepEqual(
        Buffer.from(await file.arrayBuffer()),
        Buffer.from(wav(1.5), "base64"),
      );
      assert.equal(
        new Headers(init!.headers).get("content-type"),
        null,
        "Fetch must supply the multipart boundary",
      );
      return new Response(JSON.stringify({ text: "你好" }));
    },
  );
  try {
    const providers = await create(db, configured);
    assert.deepEqual(
      await providers.speech!({
        wav: wav(1.5),
        language: "zh",
        signal: AbortSignal.timeout(10000),
      }),
      {
        transcript: "你好",
        engine: "openai-transcription",
        durationSeconds: 1.5,
      },
    );
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='speech'",
          )
        ).rows[0]!.units,
      ),
      2,
    );
  } finally {
    await db.close();
  }
});

test("source-language captions, invalid input and pre-aborted work spend no remote budget", async (t) => {
  const db = await database();
  t.mock.method(globalThis, "fetch", async () => {
    assert.fail("No provider call expected");
  });
  try {
    const providers = await create(db, configured);
    assert.equal(
      await providers.translate!({ ...input(), targetLanguage: "en" }),
      "Hello",
    );
    await assert.rejects(
      providers.translate!({ ...input(), text: "x".repeat(2001) }),
    );
    await assert.rejects(
      providers.speech!({
        wav: "not a wav",
        language: "en",
        signal: AbortSignal.timeout(1000),
      }),
    );
    await assert.rejects(
      providers.speech!({
        wav: wav(),
        language: "fr",
        signal: AbortSignal.timeout(1000),
      }),
    );
    await assert.rejects(
      providers.translate!({ ...input(), signal: AbortSignal.abort() }),
    );
    await assert.rejects(
      providers.speech!({
        wav: wav(),
        language: "en",
        signal: AbortSignal.abort(),
      }),
    );
    assert.equal(
      (await db.query("SELECT * FROM tutor_caption_usage")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

test("caption adapters reject incomplete, refused, malformed and oversized output without automatic retries", async (t) => {
  const db = await database();
  let response: () => Response = () => translated();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return response();
  });
  try {
    const providers = await create(db, configured);
    const bad = [
      () => new Response(JSON.stringify({ status: "incomplete", output: [] })),
      () =>
        new Response(
          JSON.stringify({
            status: "completed",
            output: [
              {
                type: "message",
                role: "assistant",
                content: [{ type: "refusal", refusal: "No" }],
              },
            ],
          }),
        ),
      () => translated("ok", { extra: "bad" }),
      () => translated(""),
      () => translated(8),
      () => translated("x".repeat(4001)),
      () => new Response("not json"),
      () => new Response("x".repeat(24001)),
      () => new Response("error", { status: 500 }),
    ];
    for (const badResponse of bad) {
      response = badResponse;
      await assert.rejects(providers.translate!(input()));
    }
    assert.equal(calls, bad.length);
    response = () => new Response(JSON.stringify({ text: "" }));
    await assert.rejects(
      providers.speech!({
        wav: wav(),
        language: "en",
        signal: AbortSignal.timeout(1000),
      }),
      (e: any) => e.status === 422 && e.code === "SPEECH_UNCERTAIN",
    );
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='translation'",
          )
        ).rows[0]!.units,
      ),
      bad.length,
      "Possibly billed failures do not refund admission",
    );
  } finally {
    await db.close();
  }
});

test("independent caption factories share daily admission across concurrency, restart and lowered caps", async (t) => {
  const db = await database();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return translated();
  });
  try {
    const env = {
      ...configured,
      CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "3",
    };
    const first = await create(db, env),
      secondDb = process.env.CAPTION_NATIVE_TEST_URL
        ? await openDatabase({
            name: "caption-second-pool",
            postgresUrl: process.env.CAPTION_NATIVE_TEST_URL,
          })
        : db;
    t.after(async () => {
      if (secondDb !== db) await secondDb.close();
    });
    const second = await create(secondDb, env);
    const outcomes = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        (i % 2 ? first : second).translate!(input()),
      ),
    );
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 3);
    assert.equal(calls, 3);
    for (const outcome of outcomes)
      if (outcome.status === "rejected")
        assert.equal(outcome.reason.status, 429);
    const restarted = await create(db, env);
    await assert.rejects(
      restarted.translate!(input()),
      (e: any) => e.status === 429,
    );
    const lowered = await create(db, {
      ...env,
      CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "2",
    });
    await assert.rejects(
      lowered.translate!(input()),
      (e: any) => e.status === 429,
    );
    assert.equal(calls, 3);
    const rows = await db.query<{ day: string; units: string }>(
      "SELECT day::text,units FROM tutor_caption_usage WHERE feature='translation'",
    );
    assert.equal(rows.rows.length, 1);
    assert.equal(Number(rows.rows[0]!.units), 3);
  } finally {
    await db.close();
  }
});

test("speech admission rounds each segment up and refuses a segment larger than the remaining shared allowance", async (t) => {
  const db = await database();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify({ text: "Hello" }));
  });
  try {
    const small = await create(db, {
      ...configured,
      CAPTION_SPEECH_MAX_SECONDS_PER_DAY: "1",
    });
    await assert.rejects(
      small.speech!({
        wav: wav(1.5),
        language: "en",
        signal: AbortSignal.timeout(1000),
      }),
      (e: any) => e.status === 429,
    );
    assert.equal(calls, 0);
    const enough = await create(db, {
      ...configured,
      CAPTION_SPEECH_MAX_SECONDS_PER_DAY: "3",
    });
    await enough.speech!({
      wav: wav(1.5),
      language: "en",
      signal: AbortSignal.timeout(1000),
    });
    await assert.rejects(
      enough.speech!({
        wav: wav(1.5),
        language: "en",
        signal: AbortSignal.timeout(1000),
      }),
      (e: any) => e.status === 429,
    );
    await enough.speech!({
      wav: wav(1),
      language: "en",
      signal: AbortSignal.timeout(1000),
    });
    assert.equal(calls, 2);
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='speech'",
          )
        ).rows[0]!.units,
      ),
      3,
    );
  } finally {
    await db.close();
  }
});

test("admission uses server UTC day and prunes only expired aggregates without retaining caption data", async (t) => {
  const db = await database();
  const originalNow = Date.now;
  t.mock.method(globalThis, "fetch", async () => translated());
  try {
    const providers = await create(db, configured);
    const today = (
      await db.query<{ day: string }>(
        "SELECT (clock_timestamp() AT TIME ZONE 'UTC')::date::text AS day",
      )
    ).rows[0]!.day;
    await db.exec(
      "INSERT INTO tutor_caption_usage VALUES('translation',(clock_timestamp() AT TIME ZONE 'UTC')::date-1,123),('speech',(clock_timestamp() AT TIME ZONE 'UTC')::date-31,1)",
    );
    if (process.env.CAPTION_NATIVE_TEST_URL) Date.now = () => 4102444800000;
    await providers.translate!(input());
    Date.now = originalNow;
    const rows = await db.query<{
      day: string;
      units: string;
      feature: string;
    }>("SELECT feature,day::text,units FROM tutor_caption_usage ORDER BY day");
    assert.equal(rows.rows.length, 2);
    assert.equal(Number(rows.rows[0]!.units), 123);
    assert.equal(rows.rows[1]!.day, today);
    assert.equal(Number(rows.rows[1]!.units), 1);
    const columns = (
      await db.query<{ column_name: string }>(
        "SELECT column_name FROM information_schema.columns WHERE table_name='tutor_caption_usage' ORDER BY ordinal_position",
      )
    ).rows.map((r) => r.column_name);
    assert.deepEqual(columns, ["feature", "day", "units"]);
  } finally {
    Date.now = originalNow;
    await db.close();
  }
});

test("aborted in-flight provider output cannot escape even when its transport delivers a late success", async (t) => {
  const db = await database(),
    controller = new AbortController();
  let release!: () => void, started!: () => void;
  const ready = new Promise<void>((resolve) => {
    started = resolve;
  });
  t.mock.method(globalThis, "fetch", async () => {
    started();
    return new Promise<Response>((resolve) => {
      release = () => resolve(translated());
    });
  });
  try {
    const providers = await create(db, configured);
    const result = providers.translate!({
      ...input(),
      signal: controller.signal,
    });
    await ready;
    controller.abort();
    release();
    await assert.rejects(result);
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='translation'",
          )
        ).rows[0]!.units,
      ),
      1,
    );
  } finally {
    await db.close();
  }
});

test("three transport failures suspend further paid calls for thirty seconds without resetting daily admission", async (t) => {
  const db = await database();
  const originalNow = Date.now;
  let clock = originalNow(),
    calls = 0,
    healthy = false;
  t.mock.method(Date, "now", () => clock);
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return healthy
      ? translated()
      : new Response("unavailable", { status: 503 });
  });
  try {
    const providers = await create(db, configured);
    for (let i = 0; i < 4; i++)
      await assert.rejects(providers.translate!(input()));
    assert.equal(
      calls,
      3,
      "An open circuit must not call or charge the provider again",
    );
    healthy = true;
    clock += 30001;
    assert.equal(await providers.translate!(input()), "Xin chào");
    assert.equal(calls, 4);
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='translation'",
          )
        ).rows[0]!.units,
      ),
      4,
    );
  } finally {
    await db.close();
  }
});

test("configured remote providers flow through the consented room API, cache results and preserve exhausted-budget status", async (t) => {
  const db = await database(),
    secret = "caption-remote-room-test-secret",
    room = randomUUID(),
    user = randomUUID(),
    partner = randomUUID();
  const env = {
    ...configured,
    CAPTION_SPEECH_MAX_SECONDS_PER_DAY: "1",
    CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "1",
  };
  const prior = Object.fromEntries(
    Object.keys(env).map((key) => [key, process.env[key]]),
  );
  let app: Awaited<ReturnType<typeof createTutorApp>> | undefined,
    calls = 0;
  try {
    Object.assign(process.env, env);
    try {
      app = await createTutorApp({
        db,
        secret,
        authorize: async (p) => p,
        context: {
          lesson: async () => {
            throw new Error("Not needed");
          },
          examActive: async () => false,
        },
        services: { community: "http://community.test" },
      });
    } finally {
      for (const [key, value] of Object.entries(prior)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
    t.mock.method(globalThis, "fetch", async (url: unknown) => {
      if (String(url).startsWith("http://community.test/"))
        return new Response(
          JSON.stringify({
            data: {
              id: room,
              mode: "practice",
              state: "active",
              partnerId: partner,
            },
          }),
        );
      calls++;
      if (String(url).endsWith("/audio/transcriptions"))
        return new Response(JSON.stringify({ text: "Hello" }));
      assert.equal(String(url), "https://api.openai.com/v1/responses");
      return translated();
    });
    const headers = {
      authorization: `Bearer ${signAssertion({ userId: user, role: "learner", sessionId: randomUUID() }, secret)}`,
    };
    const base = `/v1/tutor/rooms/${room}/captions`;
    const enabled = await app.inject({
      method: "PATCH",
      url: base,
      headers,
      payload: { enabled: true, sourceLanguage: "en" },
    });
    assert.equal(enabled.statusCode, 200);
    assert.deepEqual(enabled.json().data.available, {
      recognition: true,
      translation: true,
    });
    const epoch = enabled.json().data.state.epoch;
    const audio = await app.inject({
      method: "POST",
      url: base + "/audio",
      headers,
      payload: { epoch, sequence: 1, wav: wav() },
    });
    assert.equal(audio.statusCode, 200);
    const captionId = audio.json().data.id;
    for (let i = 0; i < 2; i++)
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: base + "/translate",
            headers,
            payload: { captionId, targetLanguage: "vi" },
          })
        ).statusCode,
        200,
      );
    const exhaustedTranslation = await app.inject({
      method: "POST",
      url: base + "/translate",
      headers,
      payload: { captionId, targetLanguage: "zh" },
    });
    assert.equal(exhaustedTranslation.statusCode, 429);
    assert.equal(exhaustedTranslation.json().error.code, "CAPTIONS_RATE_LIMIT");
    const exhaustedSpeech = await app.inject({
      method: "POST",
      url: base + "/audio",
      headers,
      payload: { epoch, sequence: 2, wav: wav() },
    });
    assert.equal(exhaustedSpeech.statusCode, 429);
    assert.equal(exhaustedSpeech.json().error.code, "CAPTIONS_RATE_LIMIT");
    const current = await app.inject({ url: base, headers });
    assert.equal(current.statusCode, 200);
    assert.equal(current.json().data.captions[0].text, "Hello");
    assert.equal(
      calls,
      2,
      "Only the admitted speech and first target translation may call external transport",
    );
  } finally {
    if (app) await app.close();
    await db.close();
  }
});

test("Tutor assembly advertises no caption processing from unrelated local or cloud Tutor configuration", async (t) => {
  const db = await database(),
    secret = "caption-assembly-test-secret",
    room = randomUUID();
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => {
        throw new Error("Not needed");
      },
      examActive: async () => false,
    },
    services: { community: "http://community.test" },
  });
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({
          data: {
            id: room,
            mode: "practice",
            state: "active",
            partnerId: randomUUID(),
          },
        }),
      ),
  );
  try {
    const response = await app.inject({
      url: `/v1/tutor/rooms/${room}/captions`,
      headers: {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
      },
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json().data.available, {
      recognition: false,
      translation: false,
    });
  } finally {
    await app.close();
    await db.close();
  }
});
