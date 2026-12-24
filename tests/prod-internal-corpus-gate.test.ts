import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import {
  createVaultStore,
  isInternalCorpusEnabled,
} from "../apps/learning/vault.js";
import { buildTestbankIndex } from "../scripts/build-testbank-index.mjs";

async function createCorpusFixtures(t: TestContext) {
  const scratch = await mkdtemp(join(tmpdir(), "prod-corpus-gate-"));
  const vaultRoot = join(scratch, "vault");
  const testbankSource = join(scratch, "testbank-src");
  const testbankRoot = join(scratch, "testbank-out");
  await mkdir(join(vaultRoot, "documents"), { recursive: true });
  await mkdir(testbankSource, { recursive: true });

  const sourceHash = "a".repeat(64);
  const vaultItemId = `vault-${"1".padStart(24, "0")}`;
  await writeFile(
    join(vaultRoot, "documents", `${sourceHash}.md`),
    "# Internal Corpus Fixture\nFixture body text.",
  );
  await writeFile(
    join(vaultRoot, "catalog.json"),
    JSON.stringify({
      schemaVersion: 1,
      revision: "b".repeat(64),
      items: [
        {
          id: vaultItemId,
          title: "Internal Corpus Sample",
          kind: "section",
          language: "en",
          level: "A1-A2",
          levels: ["A1-A2"],
          inferredLevel: false,
          category: "core-communication",
          skillTags: ["reading"],
          sourceId: "doc-gate-fixture",
          sourcePath: "gate-fixture.md",
          sourceHash,
          startLine: 1,
          endLine: 2,
          excerpt: "Fixture body text.",
          searchText: "internal corpus sample fixture",
        },
      ],
    }),
  );

  await writeFile(
    join(testbankSource, "testbank-gate-fixture.md"),
    "## Exam 01: Gate Verification\n**Time Allocated:** 5 Minutes\n### Section 1: Reading\nAlpha comes before beta.\n1. Which word comes first?\nA. alpha\nB. beta\nC. gamma\nD. delta\n### Section 5: Answer Key\n1. **A** (PRIVATE RATIONALE: alpha is first.)\n",
  );
  await buildTestbankIndex({
    sourceRoot: testbankSource,
    outputRoot: testbankRoot,
  });
  const index = JSON.parse(
    await readFile(join(testbankRoot, "index.json"), "utf8"),
  ) as { forms: { id: string; revision: string }[] };
  const form = index.forms[0]!;

  t.after(async () => {
    await rm(scratch, { recursive: true, force: true });
  });

  return { vaultRoot, vaultItemId, testbankRoot, form };
}

test("isInternalCorpusEnabled defaults to true and disables on 0 or false", () => {
  assert.equal(isInternalCorpusEnabled(undefined), true);
  assert.equal(isInternalCorpusEnabled(""), true);
  assert.equal(isInternalCorpusEnabled("1"), true);
  assert.equal(isInternalCorpusEnabled("true"), true);
  assert.equal(isInternalCorpusEnabled("TRUE"), true);
  assert.equal(isInternalCorpusEnabled("0"), false);
  assert.equal(isInternalCorpusEnabled("false"), false);
  assert.equal(isInternalCorpusEnabled("FALSE"), false);
  assert.equal(isInternalCorpusEnabled(" false "), false);
});

test("default unset POLYGLOT_INTERNAL_CORPUS_ENABLED keeps vault and mock-exams active", async (t) => {
  const prevFlag = process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED;
  const prevVaultDir = process.env.POLYGLOT_VAULT_DIR;
  const fixture = await createCorpusFixtures(t);
  delete process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED;
  process.env.POLYGLOT_VAULT_DIR = fixture.vaultRoot;
  t.after(() => {
    if (prevFlag === undefined) delete process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED;
    else process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED = prevFlag;
    if (prevVaultDir === undefined) delete process.env.POLYGLOT_VAULT_DIR;
    else process.env.POLYGLOT_VAULT_DIR = prevVaultDir;
  });

  const secret = randomBytes(32).toString("hex");
  const db = await openDatabase({ name: "corpus-gate-on-" + randomUUID() });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
    testbank: { root: fixture.testbankRoot },
  });
  t.after(async () => {
    await app.close();
    await db.close();
  });

  const headers = {
    authorization: `Bearer ${signAssertion(
      { userId: randomUUID(), role: "learner", sessionId: randomUUID() },
      secret,
    )}`,
  };

  const vaultRes = await app.inject({ method: "GET", url: "/v1/vault", headers });
  assert.equal(vaultRes.statusCode, 200);
  const vaultJson = vaultRes.json();
  assert.equal(vaultJson.data.items.length, 1);

  const vaultDetailRes = await app.inject({
    method: "GET",
    url: `/v1/vault/${fixture.vaultItemId}`,
    headers,
  });
  assert.equal(vaultDetailRes.statusCode, 200);

  const mockRes = await app.inject({
    method: "GET",
    url: "/v1/mock-exams",
    headers,
  });
  assert.equal(mockRes.statusCode, 200);
  const mockJson = mockRes.json();
  assert.ok(mockJson.data.items.length >= 1);

  const coursesRes = await app.inject({
    method: "GET",
    url: "/v1/courses",
    headers,
  });
  assert.equal(coursesRes.statusCode, 200);
});

test("POLYGLOT_INTERNAL_CORPUS_ENABLED=false returns 503 for vault and mock-exams while courses stays 200", async (t) => {
  const prevFlag = process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED;
  const prevVaultDir = process.env.POLYGLOT_VAULT_DIR;
  const fixture = await createCorpusFixtures(t);
  process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED = "false";
  process.env.POLYGLOT_VAULT_DIR = fixture.vaultRoot;
  t.after(() => {
    if (prevFlag === undefined) delete process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED;
    else process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED = prevFlag;
    if (prevVaultDir === undefined) delete process.env.POLYGLOT_VAULT_DIR;
    else process.env.POLYGLOT_VAULT_DIR = prevVaultDir;
  });

  const secret = randomBytes(32).toString("hex");
  const db = await openDatabase({ name: "corpus-gate-off-" + randomUUID() });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
    testbank: { root: fixture.testbankRoot },
  });
  t.after(async () => {
    await app.close();
    await db.close();
  });

  const headers = {
    authorization: `Bearer ${signAssertion(
      { userId: randomUUID(), role: "learner", sessionId: randomUUID() },
      secret,
    )}`,
  };

  const vaultRes = await app.inject({ method: "GET", url: "/v1/vault", headers });
  assert.equal(vaultRes.statusCode, 503);
  assert.equal(vaultRes.json().error.code, "VAULT_UNAVAILABLE");

  const vaultDetailRes = await app.inject({
    method: "GET",
    url: `/v1/vault/${fixture.vaultItemId}`,
    headers,
  });
  assert.equal(vaultDetailRes.statusCode, 503);
  assert.equal(vaultDetailRes.json().error.code, "VAULT_UNAVAILABLE");

  const vaultRecRes = await app.inject({
    method: "GET",
    url: "/v1/vault/recommendations",
    headers,
  });
  assert.equal(vaultRecRes.statusCode, 503);
  assert.equal(vaultRecRes.json().error.code, "VAULT_UNAVAILABLE");

  const mockListRes = await app.inject({
    method: "GET",
    url: "/v1/mock-exams",
    headers,
  });
  assert.equal(mockListRes.statusCode, 503);
  assert.equal(mockListRes.json().error.code, "MOCK_EXAM_UNAVAILABLE");

  const mockDetailRes = await app.inject({
    method: "GET",
    url: `/v1/mock-exams/${fixture.form.id}`,
    headers,
  });
  assert.equal(mockDetailRes.statusCode, 503);
  assert.equal(mockDetailRes.json().error.code, "MOCK_EXAM_UNAVAILABLE");

  const mockIssueRes = await app.inject({
    method: "POST",
    url: `/v1/mock-exams/${fixture.form.id}/attempts`,
    headers,
    payload: {
      requestId: randomUUID(),
      revision: fixture.form.revision,
    },
  });
  assert.equal(mockIssueRes.statusCode, 503);
  assert.equal(mockIssueRes.json().error.code, "MOCK_EXAM_UNAVAILABLE");

  const mockHistoryRes = await app.inject({
    method: "GET",
    url: "/v1/mock-attempts",
    headers,
  });
  assert.equal(mockHistoryRes.statusCode, 200);

  const coursesRes = await app.inject({
    method: "GET",
    url: "/v1/courses",
    headers,
  });
  assert.equal(coursesRes.statusCode, 200);
  assert.ok(Array.isArray(coursesRes.json().data));

  const petRes = await app.inject({
    method: "GET",
    url: "/v1/pet",
    headers,
  });
  assert.equal(petRes.statusCode, 200);

  const disabledStore = createVaultStore({
    root: join(fixture.vaultRoot, "nonexistent-dir"),
    enabled: false,
  });
  await assert.rejects(disabledStore.search(), {
    status: 503,
    code: "VAULT_UNAVAILABLE",
  });
  await assert.rejects(disabledStore.resource(fixture.vaultItemId), {
    status: 503,
    code: "VAULT_UNAVAILABLE",
  });
});
