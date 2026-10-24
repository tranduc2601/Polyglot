import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { lessons } from "../apps/learning/content.js";
import { signAssertion } from "../packages/runtime/security.js";

const enabled = {
  SPEAKING_PROVIDER: "openai",
  SPEAKING_MODEL: "whisper-1",
  SPEAKING_API_KEY: "test-only-never-sent",
  SPEAKING_MAX_SECONDS_PER_DAY: "5",
};
function wav(seconds = 1) {
  const b = Buffer.alloc(44 + Math.round(seconds * 32000));
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  return b.toString("base64");
}
const input = (seconds = 1) => ({
  wav: wav(seconds),
  language: "en",
  signal: AbortSignal.timeout(20000),
});
async function database() {
  const postgresUrl = process.env.SPEAKING_POLICY_NATIVE_URL;
  if (postgresUrl) {
    const u = new URL(postgresUrl);
    assert.equal(u.hostname, "127.0.0.1");
    assert.equal(u.port, "5449");
    assert.match(u.pathname, /^\/coreqa_speaking_policy_[a-f0-9]{12}$/);
  }
  const db = await openDatabase({ name: "saved-speaking-policy", postgresUrl });
  if (
    (
      await db.query<{ name: string | null }>(
        "SELECT to_regclass('tutor_speaking_usage')::text AS name",
      )
    ).rows[0]!.name
  )
    await db.exec("DELETE FROM tutor_speaking_usage");
  return db;
}
async function select(
  db: Database,
  env: Record<string, string | undefined> = {},
) {
  const m = await import("../apps/tutor/speaking-provider.js").catch(
    () => null,
  );
  assert.equal(
    typeof m?.createSpeakingProvider,
    "function",
    "Saved speaking needs explicit server provider selection and admission",
  );
  return m!.createSpeakingProvider(db, env);
}
async function environment<T>(
  env: Record<string, string>,
  work: () => Promise<T>,
) {
  const prior = Object.fromEntries(
    Object.keys(env).map((k) => [k, process.env[k]]),
  );
  Object.assign(process.env, env);
  try {
    return await work();
  } finally {
    for (const k of Object.keys(env)) {
      if (prior[k] === undefined) delete process.env[k];
      else process.env[k] = prior[k];
    }
  }
}

test("saved speaking defaults off and ignores local flags, cached-model settings and unrelated cloud credentials", async () => {
  const db = await database();
  try {
    for (const env of [
      { ...enabled, SPEAKING_PROVIDER: undefined, SPEECH_LOCAL: "1" },
      { ...enabled, SPEAKING_PROVIDER: "off", SPEECH_LOCAL: "1" },
      { ...enabled, SPEAKING_MAX_SECONDS_PER_DAY: "0" },
      {
        TUTOR_PROVIDER: "openai",
        OPENAI_API_KEY: "unrelated-private-marker",
        CAPTION_SPEECH_PROVIDER: "openai",
        AZURE_SPEECH_KEY: "unrelated-private-marker",
      },
    ])
      assert.equal(await select(db, env), undefined);
    assert.equal(
      (
        await db.query<{ name: string | null }>(
          "SELECT to_regclass('tutor_speaking_usage')::text AS name",
        )
      ).rows[0]!.name,
      null,
    );
  } finally {
    await db.close();
  }
});

test("enabled saved-speaking configuration fails closed without echoing values", async () => {
  const db = await database();
  try {
    for (const patch of [
      { SPEAKING_PROVIDER: "unknown-private-marker" },
      { SPEAKING_MAX_SECONDS_PER_DAY: "1.5" },
      { SPEAKING_MAX_SECONDS_PER_DAY: "-1" },
      { SPEAKING_API_KEY: "invalid\nprivate-marker" },
      { SPEAKING_MODEL: "unverified-model-private-marker" },
    ])
      await assert.rejects(
        select(db, { ...enabled, ...patch }),
        (e) =>
          e instanceof Error &&
          /^(Invalid|Incomplete|Unsupported) speaking/.test(e.message) &&
          !e.message.includes("private-marker"),
      );
  } finally {
    await db.close();
  }
});

test("saved recognition uses explicit language and full30s multipart without lesson answers or invented scores", async (t) => {
  let calls = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      calls++;
      assert.equal(
        String(url),
        "https://api.openai.com/v1/audio/transcriptions",
      );
      assert.equal(init!.redirect, "error");
      const form = init!.body as FormData;
      assert.equal(form.get("model"), "whisper-1");
      assert.equal(form.get("language"), "zh");
      assert.equal(form.get("response_format"), "json");
      assert.equal(form.get("prompt"), null);
      assert.equal((form.get("file") as File).size, 960044);
      return new Response(
        JSON.stringify({
          text: "我是一名学生。",
          score: 100,
          private: "discard",
        }),
      );
    },
  );
  const db = await database();
  try {
    const p = (await select(db, {
      ...enabled,
      SPEAKING_MAX_SECONDS_PER_DAY: "30",
    }))!;
    assert.equal(p.processor, "openai");
    assert.deepEqual(await p({ ...input(30), language: "zh" }), {
      transcript: "我是一名学生。",
      engine: "openai-transcription",
      durationSeconds: 30,
    });
    assert.equal(calls, 1);
  } finally {
    await db.close();
  }
});

test("shared ceil-second limits survive factory restart and failures, including first-clip overflow", async (t) => {
  let calls = 0,
    fail = false;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    if (fail) throw new Error("private-upstream-marker");
    return new Response(JSON.stringify({ text: "I am a student." }));
  });
  const db = await database();
  try {
    const tooSmall = (await select(db, {
      ...enabled,
      SPEAKING_MAX_SECONDS_PER_DAY: "1",
    }))!;
    await assert.rejects(
      tooSmall(input(1.1)),
      (e) => (e as any).code === "SPEECH_LIMIT",
    );
    assert.equal(calls, 0);
    const a = (await select(db, enabled))!,
      b = (await select(db, enabled))!;
    const results = await Promise.allSettled(
      Array.from({ length: 4 }, (_, i) => (i % 2 ? a : b)(input(1.1))),
    );
    assert.equal(results.filter((x) => x.status === "fulfilled").length, 2);
    assert.equal(calls, 2);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_speaking_usage",
          )
        ).rows[0]!.seconds,
      ),
      4,
    );
    const lower = (await select(db, {
      ...enabled,
      SPEAKING_MAX_SECONDS_PER_DAY: "3",
    }))!;
    await assert.rejects(
      lower(input()),
      (e) => (e as any).code === "SPEECH_LIMIT",
    );
    fail = true;
    await assert.rejects(
      a(input()),
      (e) =>
        e instanceof Error && !e.message.includes("private-upstream-marker"),
    );
    assert.equal(calls, 3);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_speaking_usage",
          )
        ).rows[0]!.seconds,
      ),
      5,
    );
  } finally {
    await db.close();
  }
});

test("invalid and pre-aborted saved audio is free and usage stores only UTC day/seconds", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify({ text: "Hello" }));
  });
  const db = await database();
  try {
    const p = (await select(db, enabled))!;
    for (const request of [
      { ...input(), wav: wav(0) },
      { ...input(), wav: wav(30.1) },
      { ...input(), language: "unknown" },
      { ...input(), signal: AbortSignal.abort() },
    ])
      await assert.rejects(p(request));
    assert.equal(calls, 0);
    assert.equal(
      (await db.query("SELECT * FROM tutor_speaking_usage")).rows.length,
      0,
    );
    await db.exec("SET TIME ZONE 'Pacific/Honolulu'");
    await db.query(
      "INSERT INTO tutor_speaking_usage(day,seconds) VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date-31,1)",
    );
    await p(input());
    const row = (
      await db.query<{ matches: boolean }>(
        "SELECT day=(clock_timestamp() AT TIME ZONE 'UTC')::date AS matches FROM tutor_speaking_usage",
      )
    ).rows;
    assert.equal(row.length, 1);
    assert.equal(row[0]!.matches, true);
    const columns = (
      await db.query<{ column_name: string }>(
        "SELECT column_name FROM information_schema.columns WHERE table_name='tutor_speaking_usage' ORDER BY ordinal_position",
      )
    ).rows.map((r) => r.column_name);
    assert.deepEqual(columns, ["day", "seconds"]);
  } finally {
    await db.close();
  }
});

test("invalid transcription never becomes feedback and repeated provider faults open the circuit", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify({ text: 95, score: 100 }));
  });
  const db = await database();
  try {
    const p = (await select(db, enabled))!;
    for (let i = 0; i < 4; i++) await assert.rejects(p(input()));
    assert.equal(calls, 3);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_speaking_usage",
          )
        ).rows[0]!.seconds,
      ),
      3,
    );
  } finally {
    await db.close();
  }
});

test("saved speaking quota failures do not poison its provider circuit", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify({ text: "Hello" }));
  });
  const db = await database();
  try {
    const p = (await select(db, {
      ...enabled,
      SPEAKING_MAX_SECONDS_PER_DAY: "1",
    }))!;
    await p(input());
    for (let i = 0; i < 3; i++)
      await assert.rejects(
        p(input()),
        (e) => (e as any).code === "SPEECH_LIMIT",
      );
    assert.equal(calls, 1);
    await db.exec("DELETE FROM tutor_speaking_usage");
    await p(input());
    assert.equal(calls, 2);
  } finally {
    await db.close();
  }
});

test("actual saved recorder requires matching external consent, replays free and preserves pinned feedback/history/exams", async (t) => {
  let calls = 0,
    exam = false;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify({ text: "I is a student." }));
  });
  const db = await database(),
    secret = "saved-speaking-route-test-secret",
    lesson = lessons.find((l) => l.id === "en-a1-01")!,
    task = lesson.unit!.tasks.find((t) => t.kind === "speaking")!;
  let app: Awaited<ReturnType<typeof createTutorApp>> | undefined;
  try {
    await environment(
      {
        ...enabled,
        SPEAKING_MAX_SECONDS_PER_DAY: "1",
        TUTOR_PROVIDER: "none",
        PRONUNCIATION_PROVIDER: "off",
        CAPTION_SPEECH_PROVIDER: "off",
        CAPTION_TRANSLATION_PROVIDER: "off",
        SPEECH_LOCAL: "0",
      },
      async () => {
        app = await createTutorApp({
          db,
          secret,
          authorize: async (p) => p,
          context: { lesson: async () => lesson, examActive: async () => exam },
        });
        const headers = {
          authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
        };
        const payload = {
          requestId: randomUUID(),
          clipId: randomUUID(),
          lessonId: lesson.id,
          lessonVersion: lesson.version,
          taskId: task.id,
          wav: wav(),
          consent: true,
          mode: "free",
          sampleIndex: 0,
        };
        const send = (patch: Record<string, unknown> = {}) =>
          app!.inject({
            method: "POST",
            url: "/v1/tutor/speaking",
            headers,
            payload: { ...payload, ...patch },
          });
        const caps = (
          await app!.inject({ url: "/v1/capabilities", headers })
        ).json().data;
        assert.equal(caps.speech.recognitionAvailable, true);
        assert.equal(caps.speech.recognitionProvider, "openai");
        assert.equal((await send()).statusCode, 409);
        assert.equal((await send({ processor: "local" })).statusCode, 409);
        assert.equal(
          (await send({ processor: "openai", consent: false })).statusCode,
          400,
        );
        assert.equal(calls, 0);
        exam = true;
        assert.equal((await send({ processor: "openai" })).statusCode, 403);
        exam = false;
        const ok = await send({ processor: "openai" });
        assert.equal(ok.statusCode, 200, ok.body);
        assert.equal(ok.json().data.transcript, "I is a student.");
        assert.equal(ok.json().data.score, undefined);
        assert.equal(ok.json().data.feedback.issues[0].replacement, "I am");
        assert.deepEqual(
          (await send({ processor: "openai" })).json().data,
          ok.json().data,
        );
        assert.equal(calls, 1);
        const cap = await send({
          processor: "openai",
          requestId: randomUUID(),
        });
        assert.equal(cap.statusCode, 429);
        assert.equal(cap.json().error.code, "SPEECH_LIMIT");
        assert.equal(calls, 1);
        const rows = (
          await db.query<{ response: Record<string, unknown> }>(
            "SELECT response FROM tutor_speaking",
          )
        ).rows;
        assert.equal(rows.length, 1);
        assert.equal(rows[0]!.response.wav, undefined);
        assert.equal(
          (await db.query("SELECT * FROM tutor_history")).rows.length,
          0,
        );
      },
    );
  } finally {
    await app?.close();
    await db.close();
  }
});

test("empty speech stays uncertain without poisoning the circuit and malformed bodies never become transcripts", async (t) => {
  let body: BodyInit = JSON.stringify({ text: "" });
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  const db = await database();
  try {
    const p = (await select(db, {
      ...enabled,
      SPEAKING_MAX_SECONDS_PER_DAY: "20",
    }))!;
    for (let i = 0; i < 3; i++)
      await assert.rejects(p(input()), (e) => (e as any).status === 422);
    body = JSON.stringify({ text: "Hello" });
    assert.equal((await p(input())).transcript, "Hello");
    const bytes = new TextEncoder().encode(
      JSON.stringify({ text: "prefix~suffix" }),
    );
    bytes[bytes.indexOf(0x7e)] = 0xff;
    body = bytes;
    await assert.rejects(p(input()));
    body = "private-response-marker not JSON";
    await assert.rejects(
      p(input()),
      (e) =>
        e instanceof Error && !e.message.includes("private-response-marker"),
    );
  } finally {
    await db.close();
  }
});

test("late saved-speaking transport output after cancellation is discarded with conservative admission", async (t) => {
  const controller = new AbortController();
  let discarded = false;
  t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    let timer: ReturnType<typeof setTimeout>;
    return new Response(
      new ReadableStream({
        start(c) {
          c.enqueue(
            new TextEncoder().encode(
              JSON.stringify({ text: "Late transcript" }),
            ),
          );
          timer = setTimeout(() => c.close(), 100);
        },
        cancel() {
          clearTimeout(timer);
          discarded = true;
        },
      }),
    );
  });
  const db = await database();
  try {
    const p = (await select(db, enabled))!;
    await assert.rejects(p({ ...input(), signal: controller.signal }));
    assert.equal(discarded, true);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_speaking_usage",
          )
        ).rows[0]!.seconds,
      ),
      1,
    );
  } finally {
    await db.close();
  }
});

test("oversized saved transcription streams are cancelled before publishing text", async (t) => {
  let discarded = false,
    offset = 0;
  const bytes = new TextEncoder().encode(
    JSON.stringify({ text: "Hello", padding: "x".repeat(150000) }),
  );
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          pull(c) {
            if (offset >= bytes.length) {
              c.close();
              return;
            }
            c.enqueue(bytes.slice(offset, offset + 8192));
            offset += 8192;
          },
          cancel() {
            discarded = true;
          },
        }),
      ),
  );
  const db = await database();
  try {
    const p = (await select(db, enabled))!;
    await assert.rejects(p(input()));
    assert.equal(discarded, true);
    assert.ok(offset < bytes.length);
  } finally {
    await db.close();
  }
});

test("explicit local recognition stays unavailable when its configured worker is absent", async () => {
  const db = await database();
  try {
    assert.equal(
      await select(db, {
        SPEAKING_PROVIDER: "local",
        SPEECH_PYTHON:
          ".data/saved-speaking-production-20261024/missing-" +
          randomUUID() +
          ".exe",
      }),
      undefined,
    );
  } finally {
    await db.close();
  }
});
