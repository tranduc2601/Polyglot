import assert from "node:assert/strict";
import {
  readFileSync,
  writeFileSync,
  openSync,
  closeSync,
  mkdirSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import pg from "pg";
import { openDatabase } from "../../packages/runtime/database.js";
import { createPronunciationProvider } from "../../apps/tutor/pronunciation-provider.js";

const root = ".data/pronunciation-production-20261024";
const folder = root + "/native-" + randomUUID().slice(0, 8);
mkdirSync(folder, { recursive: true });
const config = JSON.parse(readFileSync(".data/core-qa-env.json", "utf8"));
const match = readFileSync(".data/core-qa-runtime.mts", "utf8").match(
  /const adminUrl=new URL\("([^"]+)"\)/,
);
assert.ok(match);
const url = new URL(match[1]!);
url.password = readFileSync(".data/pg-core-password.txt", "utf8").trim();
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.port, "5449");
assert.equal(url.pathname, "/postgres");
const admin = new pg.Client({
  connectionString: url.href,
  connectionTimeoutMillis: 5000,
});
await admin.connect();
const database =
  "coreqa_pronunciation_" + randomUUID().replaceAll("-", "").slice(0, 12);
const proof: any = {
  startedAt: new Date().toISOString(),
  database,
  scope: "New disposable pronunciation DB only; mocked provider transport",
};
let created = false;
try {
  assert.equal(
    (
      await admin.query(
        "SELECT (pg_control_system()).system_identifier::text AS id",
      )
    ).rows[0].id,
    "7693119617659604532",
  );
  const before = (
    await admin.query("SELECT datname,oid FROM pg_database ORDER BY datname")
  ).rows;
  assert.ok(!before.some((r) => r.datname === database));
  const target = new URL(config.TUTOR_DATABASE_URL),
    role = decodeURIComponent(target.username);
  assert.match(role, /^coreqa_tutor_[a-f0-9]+$/);
  await admin.query(
    `CREATE DATABASE ${admin.escapeIdentifier(database)} OWNER ${admin.escapeIdentifier(role)} TEMPLATE template0`,
  );
  created = true;
  target.pathname = "/" + database;
  const log = openSync(folder + "/native.log", "wx");
  const child = spawn(
    process.execPath,
    [
      "--import",
      "tsx",
      "--test",
      "--test-concurrency=1",
      "tests/pronunciation-production.test.ts",
    ],
    {
      windowsHide: true,
      stdio: ["ignore", log, log],
      env: {
        ...process.env,
        PRONUNCIATION_NATIVE_URL: target.href,
        PRONUNCIATION_PROVIDER: "off",
        TUTOR_PROVIDER: "none",
        OPENAI_API_KEY: "",
        OPENAI_MODEL: "",
        AZURE_SPEECH_KEY: "",
        AZURE_SPEECH_REGION: "",
        CAPTION_SPEECH_PROVIDER: "off",
        CAPTION_TRANSLATION_PROVIDER: "off",
        SPEECH_LOCAL: "0",
      },
    },
  );
  closeSync(log);
  proof.nativeExit = await new Promise<number | null>((done, reject) => {
    child.once("exit", done);
    child.once("error", reject);
  });
  assert.equal(proof.nativeExit, 0, "Inspect ignored native.log");
  const db = await openDatabase({
      name: "pronunciation-lock",
      postgresUrl: target.href,
    }),
    locker = new pg.Client({
      connectionString: target.href,
      connectionTimeoutMillis: 5000,
    });
  await locker.connect();
  const original = globalThis.fetch,
    controller = new AbortController();
  let pending: Promise<unknown> | undefined,
    calls = 0;
  let secondary: Awaited<ReturnType<typeof openDatabase>> | undefined;
  try {
    const provider = (await createPronunciationProvider(db, {
      PRONUNCIATION_PROVIDER: "azure",
      PRONUNCIATION_MAX_SECONDS_PER_DAY: "10",
      AZURE_SPEECH_KEY: "test-only-never-sent",
      AZURE_SPEECH_REGION: "eastus",
    }))!;
    globalThis.fetch = (async () => {
      calls++;
      throw new Error("unexpected mocked transport");
    }) as typeof fetch;
    await db.exec("DELETE FROM tutor_pronunciation_usage");
    await db.query(
      "INSERT INTO tutor_pronunciation_usage(day,seconds) VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date,1)",
    );
    await locker.query("BEGIN");
    await locker.query("SELECT * FROM tutor_pronunciation_usage FOR UPDATE");
    const b = Buffer.alloc(32044);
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
    pending = provider({
      wav: b.toString("base64"),
      locale: "en-US",
      reference: "Good morning.",
      signal: controller.signal,
    }).catch((e) => e);
    let blocked = false;
    for (let i = 0; i < 50; i++) {
      blocked =
        Number(
          (
            await admin.query(
              "SELECT count(*) AS n FROM pg_stat_activity WHERE datname=$1 AND wait_event_type='Lock'",
              [database],
            )
          ).rows[0].n,
        ) > 0;
      if (blocked) break;
      await new Promise((r) => setTimeout(r, 20));
    }
    assert.ok(blocked, "Observe actual admission lock before abort");
    controller.abort();
    await locker.query("COMMIT");
    assert.ok((await pending) instanceof Error);
    assert.equal(calls, 0);
    assert.equal(
      Number(
        (
          await db.query<{ seconds: string }>(
            "SELECT seconds FROM tutor_pronunciation_usage",
          )
        ).rows[0]!.seconds,
      ),
      2,
    );
    proof.lockWaitCancellation = {
      observedLock: true,
      externalCalls: 0,
      reservedSecondsRetained: 2,
    };
    secondary = await openDatabase({
      name: "pronunciation-second-pool",
      postgresUrl: target.href,
    });
    const pidA = (
      await db.query<{ pid: number }>("SELECT pg_backend_pid() AS pid")
    ).rows[0]!.pid;
    const pidB = (
      await secondary.query<{ pid: number }>("SELECT pg_backend_pid() AS pid")
    ).rows[0]!.pid;
    assert.notEqual(pidA, pidB);
    await db.exec("DELETE FROM tutor_pronunciation_usage");
    const environment = {
      PRONUNCIATION_PROVIDER: "azure",
      PRONUNCIATION_MAX_SECONDS_PER_DAY: "3",
      AZURE_SPEECH_KEY: "test-only-never-sent",
      AZURE_SPEECH_REGION: "eastus",
    };
    const first = (await createPronunciationProvider(db, environment))!;
    const second = (await createPronunciationProvider(secondary, environment))!;
    globalThis.fetch = (async () => {
      calls++;
      return new Response(
        JSON.stringify({
          RecognitionStatus: "Success",
          NBest: [{ PronScore: 95, Words: [] }],
        }),
      );
    }) as typeof fetch;
    const outcomes = await Promise.allSettled(
      Array.from({ length: 8 }, (_, index) =>
        (index % 2 ? first : second)({
          wav: b.toString("base64"),
          locale: "en-US",
          reference: "Good morning.",
          signal: AbortSignal.timeout(10000),
        }),
      ),
    );
    assert.equal(
      outcomes.filter((result) => result.status === "fulfilled").length,
      3,
    );
    assert.ok(
      outcomes
        .filter((result) => result.status === "rejected")
        .every((result) => result.reason.code === "SPEECH_LIMIT"),
    );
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
    proof.independentPools = {
      distinctBackendPids: true,
      competingRequests: 8,
      admittedRequests: 3,
      admittedSeconds: 3,
      mockedProviderCalls: 3,
      realExternalProviderCalls: 0,
    };
  } finally {
    controller.abort();
    await locker.end();
    await pending;
    await secondary?.close();
    await db.close();
    globalThis.fetch = original;
  }
  const after = (
    await admin.query("SELECT datname,oid FROM pg_database ORDER BY datname")
  ).rows;
  assert.ok(
    before.every((r) =>
      after.some((a) => a.datname === r.datname && a.oid === r.oid),
    ),
  );
  proof.originalDatabaseOidsRetained = true;
  proof.status = "passed";
} finally {
  if (created) {
    assert.match(database, /^coreqa_pronunciation_[a-f0-9]{12}$/);
    await admin.query(
      `DROP DATABASE ${admin.escapeIdentifier(database)} WITH (FORCE)`,
    );
    proof.disposableDatabaseDropped = true;
  }
  await admin.end();
  proof.finishedAt = new Date().toISOString();
  proof.artifactDirectory = folder;
  writeFileSync(folder + "/native.json", JSON.stringify(proof, null, 2));
  writeFileSync(root + "/native-latest.json", JSON.stringify(proof, null, 2));
  console.log(JSON.stringify(proof));
}
