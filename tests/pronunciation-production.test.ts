import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { assessPronunciation } from "../apps/tutor/providers.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { AppError, signAssertion } from "../packages/runtime/security.js";

const configured = {
  PRONUNCIATION_PROVIDER: "azure",
  PRONUNCIATION_MAX_SECONDS_PER_DAY: "10",
  AZURE_SPEECH_KEY: "test-only-never-sent",
  AZURE_SPEECH_REGION: "eastus",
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
  reference: "Good morning.",
  locale: "en-US",
  signal: AbortSignal.timeout(10000),
});
const valid = () => ({
  RecognitionStatus: "Success",
  NBest: [
    {
      PronScore: 95.1,
      Words: [{ Word: "good", AccuracyScore: 95, ErrorType: "None" }],
    },
  ],
});
async function environment<T>(
  values: Record<string, string | undefined>,
  work: () => Promise<T>,
) {
  const keys = Object.keys(values),
    prior = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  for (const k of keys) {
    if (values[k] === undefined) delete process.env[k];
    else process.env[k] = values[k];
  }
  try {
    return await work();
  } finally {
    for (const k of keys) {
      if (prior[k] === undefined) delete process.env[k];
      else process.env[k] = prior[k];
    }
  }
}
async function database() {
  const postgresUrl = process.env.PRONUNCIATION_NATIVE_URL;
  if (postgresUrl) {
    const u = new URL(postgresUrl);
    assert.equal(u.hostname, "127.0.0.1");
    assert.equal(u.port, "5449");
    assert.match(u.pathname, /^\/coreqa_pronunciation_[a-f0-9]{12}$/);
  }
  const db = await openDatabase({
    name: "pronunciation-production",
    postgresUrl,
  });
  if (
    (
      await db.query<{ name: string | null }>(
        "SELECT to_regclass('tutor_pronunciation_usage')::text AS name",
      )
    ).rows[0]!.name
  )
    await db.exec("DELETE FROM tutor_pronunciation_usage");
  return db;
}
async function select(
  db: Database,
  env: Record<string, string | undefined> = {},
) {
  const m = await import("../apps/tutor/pronunciation-provider.js").catch(
    () => null,
  );
  assert.equal(
    typeof m?.createPronunciationProvider,
    "function",
    "Pronunciation needs explicit activation and shared audio admission",
  );
  return m!.createPronunciationProvider(db, env);
}

test("leftover speech credentials do not advertise or activate paid pronunciation", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify(valid()));
  });
  const db = await database();
  const secret = "pronunciation-default-test-secret";
  let app: Awaited<ReturnType<typeof createTutorApp>> | undefined;
  try {
    await environment(
      {
        ...configured,
        PRONUNCIATION_PROVIDER: "off",
        TUTOR_PROVIDER: "none",
        SPEECH_LOCAL: "0",
        CAPTION_SPEECH_PROVIDER: "off",
        CAPTION_TRANSLATION_PROVIDER: "off",
      },
      async () => {
        app = await createTutorApp({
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
        const capability = await app.inject({
          url: "/v1/capabilities",
          headers,
        });
        assert.equal(capability.json().data.speech.available, false);
        const r = await app.inject({
          method: "POST",
          url: "/v1/tutor/pronunciation",
          headers,
          payload: { lessonId: lessons[0]!.id, wav: wav(), consent: true },
        });
        assert.equal(r.statusCode, 503);
        assert.equal(calls, 0);
      },
    );
  } finally {
    await app?.close();
    await db.close();
  }
});

test("pronunciation modes and zero allowance fail closed without a usage migration", async () => {
  const db = await database();
  try {
    for (const env of [
      { ...configured, PRONUNCIATION_PROVIDER: undefined },
      { ...configured, PRONUNCIATION_PROVIDER: "off" },
      { ...configured, PRONUNCIATION_MAX_SECONDS_PER_DAY: "0" },
    ])
      assert.equal(await select(db, env), undefined);
    assert.equal(
      (
        await db.query<{ name: string | null }>(
          "SELECT to_regclass('tutor_pronunciation_usage')::text AS name",
        )
      ).rows[0]!.name,
      null,
    );
    for (const patch of [
      { PRONUNCIATION_PROVIDER: "unknown-private-marker" },
      { PRONUNCIATION_MAX_SECONDS_PER_DAY: "-1" },
      { PRONUNCIATION_MAX_SECONDS_PER_DAY: "1.5" },
      { AZURE_SPEECH_KEY: "bad\nprivate-marker" },
      { AZURE_SPEECH_REGION: "eastus.evil.example" },
    ])
      await assert.rejects(
        select(db, { ...configured, ...patch }),
        (e) =>
          e instanceof Error &&
          /^(Invalid|Incomplete) pronunciation/.test(e.message) &&
          !e.message.includes("private-marker"),
      );
  } finally {
    await db.close();
  }
});

test("documented flat REST scores, canonical thirty-second clips and fixed endpoint work", async (t) => {
  let captured: any;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      captured = { url: String(url), init };
      return new Response(JSON.stringify(valid()));
    },
  );
  await environment(configured, async () => {
    for (const seconds of [0.5, 30]) {
      const r = await assessPronunciation(input(seconds));
      assert.equal(r.score, 95.1);
      assert.equal(r.requiresHumanCalibration, true);
      assert.equal(r.words.length, 1);
      assert.equal(captured.init.body.byteLength, 44 + seconds * 32000);
      assert.equal(captured.init.redirect, "error");
      assert.equal(
        new URL(captured.url).hostname,
        "eastus.stt.speech.microsoft.com",
      );
      assert.equal(
        JSON.parse(
          Buffer.from(
            captured.init.headers["Pronunciation-Assessment"],
            "base64",
          ).toString(),
        ).ReferenceText,
        "Good morning.",
      );
    }
  });
});

test("header-only, corrupt, noncanonical, oversized and unsupported audio never reaches transport", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(
      JSON.stringify({
        RecognitionStatus: "Success",
        NBest: [{ PronunciationAssessment: { PronScore: 99 } }],
      }),
    );
  });
  const missing = Buffer.from(wav(0), "base64");
  missing.write("JUNK", 36);
  const stereo = Buffer.from(wav(), "base64");
  stereo.writeUInt16LE(2, 22);
  const wrongRate = Buffer.from(wav(), "base64");
  wrongRate.writeUInt32LE(8000, 24);
  await environment(configured, async () => {
    for (const encoded of [
      wav(0),
      missing.toString("base64"),
      stereo.toString("base64"),
      wrongRate.toString("base64"),
      wav() + "!",
      wav(30.1),
    ])
      await assert.rejects(assessPronunciation({ ...input(), wav: encoded }));
    await assert.rejects(assessPronunciation({ ...input(), locale: "vi-VN" }));
  });
  assert.equal(calls, 0);
});

test("SDK-shaped, non-finite, out-of-range and malformed REST results cannot become scores", async (t) => {
  let body: any;
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(body)),
  );
  await environment(configured, async () => {
    for (const sample of [
      {
        RecognitionStatus: "Success",
        NBest: [{ PronunciationAssessment: { PronScore: 100 } }],
      },
      { RecognitionStatus: "Success", NBest: { "0": { PronScore: 95 } } },
      { RecognitionStatus: "NoMatch", NBest: [{ PronScore: 95 }] },
      ...[-1, 101, null, "95"].map((PronScore) => ({
        RecognitionStatus: "Success",
        NBest: [{ PronScore }],
      })),
      {
        RecognitionStatus: "Success",
        NBest: [{ PronScore: 95, Words: "private-marker" }],
      },
    ]) {
      body = sample;
      await assert.rejects(assessPronunciation(input()));
    }
  });
});

test("independent factories share ceil-second admission, restart caps and conservative charges", async (t) => {
  let calls = 0,
    fail = false;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    if (fail) throw new Error("private-upstream-marker");
    return new Response(JSON.stringify(valid()));
  });
  const db = await database();
  try {
    const env = { ...configured, PRONUNCIATION_MAX_SECONDS_PER_DAY: "8" };
    const a = (await select(db, env))!,
      b = (await select(db, env))!;
    const work = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) => (i % 2 ? a : b)(input(1.1))),
    );
    assert.equal(work.filter((x) => x.status === "fulfilled").length, 4);
    assert.equal(calls, 4);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_pronunciation_usage",
          )
        ).rows[0]!.seconds,
      ),
      8,
    );
    const restarted = (await select(db, {
      ...env,
      PRONUNCIATION_MAX_SECONDS_PER_DAY: "7",
    }))!;
    await assert.rejects(
      restarted(input()),
      (e) => (e as any).code === "SPEECH_LIMIT",
    );
    assert.equal(calls, 4);
    const higher = (await select(db, {
      ...env,
      PRONUNCIATION_MAX_SECONDS_PER_DAY: "10",
    }))!;
    fail = true;
    await assert.rejects(
      higher(input(1.1)),
      (e) =>
        e instanceof Error && !e.message.includes("private-upstream-marker"),
    );
    assert.equal(calls, 5);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_pronunciation_usage",
          )
        ).rows[0]!.seconds,
      ),
      10,
    );
  } finally {
    await db.close();
  }
});

test("invalid or pre-aborted work is free, UTC retention is aggregate only, quota does not poison the circuit", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify(valid()));
  });
  const db = await database();
  try {
    const p = (await select(db, {
      ...configured,
      PRONUNCIATION_MAX_SECONDS_PER_DAY: "1",
    }))!;
    const abort = new AbortController();
    abort.abort();
    await assert.rejects(p({ ...input(), signal: abort.signal }));
    await assert.rejects(p({ ...input(), wav: wav(0) }));
    await assert.rejects(p({ ...input(), locale: "vi-VN" }));
    assert.equal(
      (await db.query("SELECT * FROM tutor_pronunciation_usage")).rows.length,
      0,
    );
    assert.equal(calls, 0);
    await db.exec("SET TIME ZONE 'Pacific/Honolulu'");
    await db.query(
      "INSERT INTO tutor_pronunciation_usage(day,seconds) VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date-31,1)",
    );
    await p(input());
    assert.equal(calls, 1);
    const row = (
      await db.query<{ matches: boolean; n: number }>(
        "SELECT day=(clock_timestamp() AT TIME ZONE 'UTC')::date AS matches,seconds AS n FROM tutor_pronunciation_usage",
      )
    ).rows;
    assert.equal(row.length, 1);
    assert.equal(row[0]!.matches, true);
    for (let i = 0; i < 3; i++)
      await assert.rejects(
        p(input()),
        (e) => (e as any).code === "SPEECH_LIMIT",
      );
    assert.equal(calls, 1);
    await db.exec("DELETE FROM tutor_pronunciation_usage");
    await p(input());
    assert.equal(calls, 2);
    const columns = (
      await db.query<{ column_name: string }>(
        "SELECT column_name FROM information_schema.columns WHERE table_name='tutor_pronunciation_usage' ORDER BY ordinal_position",
      )
    ).rows.map((r) => r.column_name);
    assert.deepEqual(columns, ["day", "seconds"]);
  } finally {
    await db.close();
  }
});

test("invalid provider scores open the circuit without storing or publishing a score", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(
      JSON.stringify({
        RecognitionStatus: "Success",
        NBest: [{ PronScore: 101 }],
      }),
    );
  });
  const db = await database();
  try {
    const p = (await select(db, configured))!;
    for (let i = 0; i < 4; i++) await assert.rejects(p(input()));
    assert.equal(calls, 3);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_pronunciation_usage",
          )
        ).rows[0]!.seconds,
      ),
      3,
    );
  } finally {
    await db.close();
  }
});

test("the actual route requires consent, respects exams and quotas, and retains no raw recording or grade", async (t) => {
  let calls = 0,
    exam = false;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify(valid()));
  });
  const db = await database(),
    secret = "pronunciation-route-test-secret";
  let app: Awaited<ReturnType<typeof createTutorApp>> | undefined;
  try {
    await environment(
      {
        ...configured,
        PRONUNCIATION_MAX_SECONDS_PER_DAY: "1",
        TUTOR_PROVIDER: "none",
        SPEECH_LOCAL: "0",
        CAPTION_SPEECH_PROVIDER: "off",
        CAPTION_TRANSLATION_PROVIDER: "off",
      },
      async () => {
        app = await createTutorApp({
          db,
          secret,
          authorize: async (p) => p,
          context: {
            lesson: async () => publicLesson(lessons[0]!),
            examActive: async () => exam,
          },
        });
        const headers = {
          authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
          "accept-language": "en",
        };
        const send = (consent?: boolean) =>
          app!.inject({
            method: "POST",
            url: "/v1/tutor/pronunciation",
            headers,
            payload: {
              lessonId: lessons[0]!.id,
              wav: wav(),
              ...(consent === undefined ? {} : { consent }),
            },
          });
        assert.equal(
          (await app.inject({ url: "/v1/capabilities", headers })).json().data
            .speech.available,
          true,
        );
        assert.equal((await send()).statusCode, 400);
        assert.equal((await send(false)).statusCode, 400);
        assert.equal(calls, 0);
        exam = true;
        assert.equal((await send(true)).statusCode, 403);
        exam = false;
        const ok = await send(true);
        assert.equal(ok.statusCode, 200);
        assert.equal(ok.json().data.score, 95.1);
        assert.equal(calls, 1);
        const exhausted = await send(true);
        assert.equal(exhausted.statusCode, 429);
        assert.equal(exhausted.json().error.code, "SPEECH_LIMIT");
        assert.equal(calls, 1);
        assert.equal(
          (await db.query("SELECT * FROM tutor_history")).rows.length,
          0,
        );
        assert.equal(
          (await db.query("SELECT * FROM tutor_speaking")).rows.length,
          0,
        );
      },
    );
  } finally {
    await app?.close();
    await db.close();
  }
});

test("a first clip larger than the entire daily allowance cannot create an over-budget row", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify(valid()));
  });
  const db = await database();
  try {
    const p = (await select(db, {
      ...configured,
      PRONUNCIATION_MAX_SECONDS_PER_DAY: "1",
    }))!;
    await assert.rejects(
      p(input(1.1)),
      (e) => (e as any).code === "SPEECH_LIMIT",
    );
    assert.equal(calls, 0);
    assert.equal(
      (await db.query("SELECT * FROM tutor_pronunciation_usage")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

test("pronunciation shares account admission and rechecks exams after inference", async () => {
  const db = await database(),
    secret = "pronunciation-inflight-test-secret";
  let entered!: () => void,
    finish!: () => void,
    calls = 0,
    exam = false;
  const started = new Promise<void>((r) => (entered = r)),
    pending = new Promise<void>((r) => (finish = r));
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    pronunciationProvider: async () => {
      calls++;
      entered();
      await pending;
      return {
        provider: "azure",
        score: 95,
        words: [],
        requiresHumanCalibration: true,
      };
    },
    context: {
      lesson: async (id) => {
        assert.equal(id, lessons[0]!.id);
        return publicLesson(lessons[0]!);
      },
      examActive: async () => exam,
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const send = () =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/pronunciation",
      headers,
      payload: { lessonId: lessons[0]!.id, wav: wav(), consent: true },
    });
  try {
    const first = send();
    await started;
    assert.equal((await send()).statusCode, 429);
    assert.equal(calls, 1);
    exam = true;
    finish();
    assert.equal((await first).statusCode, 403);
    assert.equal(
      (await db.query("SELECT * FROM tutor_history")).rows.length,
      0,
    );
  } finally {
    finish();
    await app.close();
    await db.close();
  }
});

test("disconnecting an actual pronunciation HTTP client aborts inference", async () => {
  const db = await database(),
    secret = "pronunciation-disconnect-test-secret";
  let entered!: () => void, cancelled!: () => void;
  const started = new Promise<void>((r) => (entered = r)),
    stopped = new Promise<void>((r) => (cancelled = r));
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    pronunciationProvider: async ({ signal }) => {
      entered();
      return new Promise((_, reject) => {
        const stop = () => {
          cancelled();
          reject(new Error("cancelled"));
        };
        if (signal?.aborted) stop();
        else signal?.addEventListener("abort", stop, { once: true });
      });
    },
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  const origin = await app.listen({ host: "127.0.0.1", port: 0 }),
    controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const request = fetch(origin + "/v1/tutor/pronunciation", {
      method: "POST",
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        lessonId: lessons[0]!.id,
        wav: wav(),
        consent: true,
      }),
    }).catch(() => null);
    assert.equal(
      await Promise.race([
        started.then(() => "entered"),
        request.then(() => "ended"),
      ]),
      "entered",
    );
    controller.abort();
    assert.equal(
      await Promise.race([
        stopped.then(() => true),
        new Promise((r) => {
          timer = setTimeout(() => r(false), 1000);
        }),
      ]),
      true,
    );
    await request;
    assert.equal(
      (await db.query("SELECT * FROM tutor_history")).rows.length,
      0,
    );
  } finally {
    clearTimeout(timer);
    controller.abort();
    app.server.closeIdleConnections();
    await app.close();
    await db.close();
  }
});

test("pronunciation retains lesson ownership and counts accepted requests in the server rate bucket", async () => {
  const db = await database(),
    secret = "pronunciation-rate-test-secret",
    userId = randomUUID();
  let calls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    pronunciationProvider: async () => {
      calls++;
      return {
        provider: "azure",
        score: 95,
        words: [],
        requiresHumanCalibration: true,
      };
    },
    context: {
      lesson: async (id, p) => {
        assert.equal(p?.userId, userId);
        if (id !== lessons[0]!.id)
          throw new AppError(404, "LESSON_NOT_FOUND", "Unavailable");
        return publicLesson(lessons[0]!);
      },
      examActive: async () => false,
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const send = (lessonId = lessons[0]!.id) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/pronunciation",
      headers,
      payload: { lessonId, wav: wav(), consent: true },
    });
  try {
    assert.equal((await send("foreign-private-lesson")).statusCode, 404);
    assert.equal(calls, 0);
    for (let i = 0; i < 20; i++) assert.equal((await send()).statusCode, 200);
    assert.equal((await send()).statusCode, 429);
    assert.equal(calls, 20);
    assert.equal(
      (await db.query("SELECT * FROM tutor_history")).rows.length,
      0,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("oversized pronunciation streams are discarded instead of returning a valid-looking score", async (t) => {
  let cancelled = false;
  const bytes = new TextEncoder().encode(
    JSON.stringify({ ...valid(), padding: "x".repeat(160000) }),
  );
  let offset = 0;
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
            cancelled = true;
          },
        }),
      ),
  );
  await environment(configured, async () => {
    await assert.rejects(
      assessPronunciation(input()),
      (e) => (e as any).code === "SPEECH_UNCERTAIN",
    );
  });
  assert.equal(cancelled, true);
  assert.ok(offset < bytes.length);
});
