import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, relative } from "node:path";
import { createService } from "../packages/runtime/http.js";

test("runtime HTTP: malformed and oversized input preserve client error status", async () => {
  const app = createService("validation");
  app.post("/echo", async () => ({ data: { ok: true } }));
  try {
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/echo",
          headers: { "content-type": "application/json" },
          payload: "{bad",
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/echo",
          headers: { "content-type": "application/json" },
          payload: JSON.stringify({ text: "a".repeat(270000) }),
        })
      ).statusCode,
      413,
    );
  } finally {
    await app.close();
  }
});

test("runtime: a failed transaction leaves no partially recorded achievement", async () => {
  const { openDatabase } = await import("../packages/runtime/database.js");
  const db = await openDatabase({ name: "rollback" });
  try {
    await db.query("CREATE TABLE achievements(id TEXT PRIMARY KEY)");
    await assert.rejects(
      db.transaction(async (tx) => {
        await tx.query("INSERT INTO achievements VALUES ($1)", ["activity-1"]);
        throw new Error("worker crashed");
      }),
      /worker crashed/,
    );
    assert.equal((await db.query("SELECT * FROM achievements")).rows.length, 0);
  } finally {
    await db.close();
  }
});

test("runtime: migrations persist through restart and refuse modified historical SQL", async () => {
  const { openDatabase } = await import("../packages/runtime/database.js");
  const directory = await mkdtemp(join(tmpdir(), "polyglot-runtime-"));
  let db = await openDatabase({ name: "persist", dataDir: directory });
  try {
    await db.migrate(
      "001",
      "CREATE TABLE notes(id TEXT PRIMARY KEY, body TEXT NOT NULL)",
    );
    await db.query("INSERT INTO notes VALUES ($1,$2)", ["n1", "learned today"]);
    await db.close();
    db = await openDatabase({ name: "persist", dataDir: directory });
    await db.migrate(
      "001",
      "CREATE TABLE notes(id TEXT PRIMARY KEY, body TEXT NOT NULL)",
    );
    assert.equal(
      (await db.query<{ body: string }>("SELECT body FROM notes")).rows[0]
        ?.body,
      "learned today",
    );
    await assert.rejects(
      db.migrate("001", "CREATE TABLE notes(id TEXT PRIMARY KEY)"),
      /checksum/i,
    );
  } finally {
    await db.close();
    const target = resolve(directory);
    const rel = relative(resolve(tmpdir()), target);
    assert.ok(
      rel && !rel.startsWith("..") && target.includes("polyglot-runtime-"),
    );
    await rm(target, { recursive: true, force: true });
  }
});

test("runtime: forged or expired identity assertions cannot become a principal", async () => {
  const { signAssertion, verifyAssertion } =
    await import("../packages/runtime/security.js");
  const principal = {
    userId: "user-1",
    role: "learner" as const,
    sessionId: "session-1",
  };
  const token = signAssertion(principal, "secret-for-tests-only", 1000);
  assert.deepEqual(
    verifyAssertion(token, "secret-for-tests-only", 1030),
    principal,
  );
  assert.equal(
    verifyAssertion(`${token}x`, "secret-for-tests-only", 1030),
    null,
  );
  assert.equal(verifyAssertion(token, "another-secret", 1030), null);
  assert.equal(verifyAssertion(token, "secret-for-tests-only", 1060), null);
  assert.equal(verifyAssertion(token, "secret-for-tests-only", 990), null);
});

test("runtime: migration preserves semicolons inside SQL text instead of splitting content", async () => {
  const { openDatabase } = await import("../packages/runtime/database.js");
  const db = await openDatabase({ name: "sql-literals" });
  try {
    await db.migrate(
      "001",
      "CREATE TABLE messages(body TEXT NOT NULL); INSERT INTO messages VALUES ('Hello; xin chào');",
    );
    assert.equal(
      (await db.query<{ body: string }>("SELECT body FROM messages")).rows[0]
        ?.body,
      "Hello; xin chào",
    );
  } finally {
    await db.close();
  }
});
