import assert from "node:assert/strict";
import { readFileSync, writeFileSync, openSync, closeSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { resolve } from "node:path";
import pg from "pg";
import { openDatabase } from "../../packages/runtime/database.js";
import { createCaptionProviders } from "../../apps/tutor/caption-providers.js";

const folder = ".data/production-cc-20261024";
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
  "coreqa_caption_" + randomUUID().replaceAll("-", "").slice(0, 12);
const proof: any = {
  startedAt: new Date().toISOString(),
  database,
  scope: "New disposable native database only; external providers mocked",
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
  assert.ok(!before.some((row) => row.datname === database));
  const target = new URL(config.TUTOR_DATABASE_URL);
  const role = decodeURIComponent(target.username);
  assert.match(role, /^coreqa_tutor_[a-f0-9]+$/);
  await admin.query(
    `CREATE DATABASE ${admin.escapeIdentifier(database)} OWNER ${admin.escapeIdentifier(role)} TEMPLATE template0`,
  );
  created = true;
  target.pathname = "/" + database;
  const native = openSync(resolve(folder, "native.log"), "wx");
  const child = spawn(
    process.execPath,
    [
      "--import",
      "tsx",
      "--test",
      "--test-concurrency=1",
      "tests/caption-providers.test.ts",
    ],
    {
      windowsHide: true,
      stdio: ["ignore", native, native],
      env: {
        ...process.env,
        CAPTION_NATIVE_TEST_URL: target.href,
        CAPTION_SPEECH_PROVIDER: "off",
        CAPTION_TRANSLATION_PROVIDER: "off",
        SPEECH_LOCAL: "0",
        TUTOR_PROVIDER: "none",
        OPENAI_API_KEY: "",
        OPENAI_MODEL: "",
      },
    },
  );
  closeSync(native);
  proof.nativeExit = await new Promise<number | null>((done, reject) => {
    child.once("exit", done);
    child.once("error", reject);
  });
  assert.equal(
    proof.nativeExit,
    0,
    "Native caption regression failed; inspect ignored native.log",
  );
  const db = await openDatabase({
    name: "caption-lock-boundary",
    postgresUrl: target.href,
  });
  const locker = new pg.Client({
    connectionString: target.href,
    connectionTimeoutMillis: 5000,
  });
  const originalFetch = globalThis.fetch;
  const cancel = new AbortController();
  let calls = 0;
  try {
    const providers = await createCaptionProviders(db, {
      CAPTION_TRANSLATION_PROVIDER: "openai",
      CAPTION_TRANSLATION_MODEL: "test-model",
      CAPTION_TRANSLATION_API_KEY: "test-only-never-sent",
      CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY: "5",
    });
    await db.exec(
      "DELETE FROM tutor_caption_usage; INSERT INTO tutor_caption_usage VALUES('translation',(clock_timestamp() AT TIME ZONE 'UTC')::date,1)",
    );
    await locker.connect();
    await locker.query("BEGIN");
    await locker.query(
      "SELECT * FROM tutor_caption_usage WHERE feature='translation' FOR UPDATE",
    );
    globalThis.fetch = async () => {
      calls++;
      return new Response("unexpected transport");
    };
    const pending = providers.translate!({
      text: "Hello",
      sourceLanguage: "en",
      targetLanguage: "vi",
      signal: cancel.signal,
    }).catch((error) => error);
    let blocked = false;
    for (let tries = 0; tries < 50; tries++) {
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
      await new Promise((done) => setTimeout(done, 20));
    }
    assert.ok(
      blocked,
      "Observe the actual blocked budget upsert before aborting it",
    );
    cancel.abort();
    await locker.query("COMMIT");
    assert.ok((await pending) instanceof Error);
    assert.equal(
      calls,
      0,
      "A reservation released after cancellation cannot start an external request",
    );
    assert.equal(
      Number(
        (
          await db.query<{ units: string }>(
            "SELECT units FROM tutor_caption_usage WHERE feature='translation'",
          )
        ).rows[0]!.units,
      ),
      2,
    );
    proof.nativeLockWaitCancellation = {
      observedLock: true,
      externalCalls: 0,
      reservedUnitsRetained: 2,
    };
  } finally {
    cancel.abort();
    await locker.end();
    await db.close();
    globalThis.fetch = originalFetch;
  }
  const after = (
    await admin.query("SELECT datname,oid FROM pg_database ORDER BY datname")
  ).rows;
  assert.ok(
    before.every((row) =>
      after.some(
        (current) => current.datname === row.datname && current.oid === row.oid,
      ),
    ),
  );
  proof.originalDatabaseOidsRetained = true;
  proof.independentPools = true;
  proof.serverClockForgedClientClockTest = true;
  proof.status = "passed";
} finally {
  if (created) {
    assert.match(database, /^coreqa_caption_[a-f0-9]{12}$/);
    await admin.query(
      `DROP DATABASE ${admin.escapeIdentifier(database)} WITH (FORCE)`,
    );
    proof.disposableDatabaseDropped = true;
  }
  await admin.end();
  proof.finishedAt = new Date().toISOString();
  writeFileSync(resolve(folder, "native.json"), JSON.stringify(proof, null, 2));
  console.log(JSON.stringify(proof));
}
