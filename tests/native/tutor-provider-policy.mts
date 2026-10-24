import assert from "node:assert/strict";
import { readFileSync, writeFileSync, openSync, closeSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import pg from "pg";
import { openDatabase } from "../../packages/runtime/database.js";
import { createTutorProvider } from "../../apps/tutor/tutor-provider.js";
import { lessons, publicLesson } from "../../apps/learning/content.js";

const folder = ".data/tutor-production-policy-20261024";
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
  "coreqa_tutor_policy_" + randomUUID().replaceAll("-", "").slice(0, 12);
const proof: any = {
  startedAt: new Date().toISOString(),
  database,
  scope: "New disposable Tutor policy DB; no real external requests",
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
      "tests/tutor-provider-policy.test.ts",
    ],
    {
      windowsHide: true,
      stdio: ["ignore", log, log],
      env: {
        ...process.env,
        TUTOR_POLICY_NATIVE_URL: target.href,
        TUTOR_PROVIDER: "none",
        OPENAI_API_KEY: "",
        OPENAI_MODEL: "",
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
      name: "tutor-admission-lock",
      postgresUrl: target.href,
    }),
    locker = new pg.Client({
      connectionString: target.href,
      connectionTimeoutMillis: 5000,
    });
  const originalFetch = globalThis.fetch;
  const cancellations = new Set<AbortController>();
  let calls = 0;
  try {
    const provider = (await createTutorProvider(db, {
      TUTOR_PROVIDER: "openai",
      TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "5",
      OPENAI_API_KEY: "test-only-never-sent",
      OPENAI_MODEL: "test-model",
    }))!;
    await locker.connect();
    globalThis.fetch = async () => {
      calls++;
      return new Response("unexpected transport");
    };
    proof.lockWaitCancellation = [];
    for (const kind of ["lesson", "document"]) {
      await db.exec(
        "DELETE FROM tutor_ai_daily_usage; INSERT INTO tutor_ai_daily_usage VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date,1)",
      );
      await locker.query("BEGIN");
      await locker.query("SELECT * FROM tutor_ai_daily_usage FOR UPDATE");
      const controller = new AbortController();
      cancellations.add(controller);
      const pending = (
        kind === "lesson"
          ? provider.answer({
              lesson: publicLesson(lessons[0]!),
              question: "Explain how to introduce myself",
              locale: "en",
              signal: controller.signal,
            })
          : provider.answerDocument!({
              title: "Saved notes",
              excerpts: ["A student is a person who studies."],
              question: "What does student mean?",
              locale: "en",
              signal: controller.signal,
            })
      ).catch((error) => error);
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
      assert.ok(blocked, "Observe the blocked upsert before cancellation");
      controller.abort();
      await locker.query("COMMIT");
      assert.ok((await pending) instanceof Error);
      assert.equal(calls, 0);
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
      proof.lockWaitCancellation.push({
        kind,
        observedLock: true,
        externalCalls: 0,
        reservedRequestsRetained: 2,
      });
    }
  } finally {
    for (const controller of cancellations) controller.abort();
    await locker.end();
    await db.close();
    globalThis.fetch = originalFetch;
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
  proof.independentPools = true;
  proof.status = "passed";
} finally {
  if (created) {
    assert.match(database, /^coreqa_tutor_policy_[a-f0-9]{12}$/);
    await admin.query(
      `DROP DATABASE ${admin.escapeIdentifier(database)} WITH (FORCE)`,
    );
    proof.disposableDatabaseDropped = true;
  }
  await admin.end();
  proof.finishedAt = new Date().toISOString();
  writeFileSync(folder + "/native.json", JSON.stringify(proof, null, 2));
  console.log(JSON.stringify(proof));
}
