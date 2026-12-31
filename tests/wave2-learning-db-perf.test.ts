import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { createLearningApp } from "../apps/learning/app.js";
import { createVaultStore, registerVaultRoutes } from "../apps/learning/vault.js";
import { buildTestbankIndex } from "../scripts/build-testbank-index.mjs";
import { openDatabase } from "../packages/runtime/database.js";
import { authorizeRequests, createService } from "../packages/runtime/http.js";
import { AppError, signAssertion, type Principal } from "../packages/runtime/security.js";

const secret = "wave2-learning-db-perf-secret";

function authHeader(userId: string) {
  const principal: Principal = {
    userId,
    sessionId: randomUUID(),
    role: "learner",
  };
  return { authorization: `Bearer ${signAssertion(principal, secret)}` };
}

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function createVaultFixture() {
  const root = await mkdtemp(join(tmpdir(), "wave2-vault-bulkhead-"));
  await mkdir(join(root, "documents"), { recursive: true });
  const sourceHash = "c".repeat(64);
  const id = `vault-${"1".padStart(24, "0")}`;
  await writeFile(
    join(root, "documents", `${sourceHash}.md`),
    "# Vault Sample\nConcurrency test content.",
  );
  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({
      schemaVersion: 1,
      revision: "d".repeat(64),
      items: [
        {
          id,
          title: "Vault Sample",
          kind: "section",
          language: "en",
          level: "B1-B2",
          levels: ["B1-B2"],
          inferredLevel: false,
          category: "core-communication",
          skillTags: ["reading"],
          sourceId: "doc-1",
          sourcePath: "sample.md",
          sourceHash,
          startLine: 1,
          endLine: 2,
          excerpt: "Concurrency test content.",
          searchText: "vault sample concurrency",
        },
      ],
    }),
  );
  return { root, id, cleanup: () => rm(root, { recursive: true, force: true }) };
}

test("Vault concurrency bulkhead rejects overflow with 503 SERVICE_OVERLOADED + Retry-After and releases slots cleanly", async (t) => {
  const fixture = await createVaultFixture();
  t.after(fixture.cleanup);
  const baseStore = createVaultStore({ root: fixture.root });

  const gates: Array<ReturnType<typeof deferred<void>>> = [];
  const gateWaiters: Array<{ target: number; resolve: () => void }> = [];
  const pushGate = (gate: ReturnType<typeof deferred<void>>) => {
    gates.push(gate);
    for (let i = gateWaiters.length - 1; i >= 0; i -= 1) {
      if (gates.length >= gateWaiters[i]!.target) {
        gateWaiters.splice(i, 1)[0]!.resolve();
      }
    }
  };
  const waitForGates = (target: number) =>
    gates.length >= target
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          gateWaiters.push({ target, resolve });
        });
  let failNextSearch = false;

  const store: typeof baseStore = {
    async search(query) {
      const gate = deferred<void>();
      pushGate(gate);
      await gate.promise;
      if (failNextSearch) {
        failNextSearch = false;
        throw new AppError(503, "VAULT_UNAVAILABLE", "Injected failure");
      }
      return baseStore.search(query);
    },
    async resource(id) {
      const gate = deferred<void>();
      pushGate(gate);
      await gate.promise;
      return baseStore.resource(id);
    },
  };

  const app = createService("vault-bulkhead-test");
  authorizeRequests(app, secret, async (p) => p);
  registerVaultRoutes(app, secret, store, {
    concurrency: { maxGlobal: 3, maxPerAccount: 2 },
  });
  t.after(async () => {
    for (const g of gates) g.resolve();
    await app.close();
  });

  const userA = authHeader(randomUUID());
  const userB = authHeader(randomUUID());
  const userC = authHeader(randomUUID());

  const reqA1 = app.inject({ url: "/v1/vault?q=sample", headers: userA });
  const reqA2 = app.inject({ url: `/v1/vault/${fixture.id}`, headers: userA });
  await waitForGates(2);
  assert.equal(gates.length, 2);

  const reqA3 = await app.inject({ url: "/v1/vault?q=sample", headers: userA });
  assert.equal(reqA3.statusCode, 503);
  assert.equal(reqA3.headers["retry-after"], "1");
  assert.equal(reqA3.json().error.code, "SERVICE_OVERLOADED");

  const reqB1 = app.inject({ url: `/v1/vault/${fixture.id}`, headers: userB });
  await waitForGates(3);
  assert.equal(gates.length, 3);

  const reqC1 = await app.inject({ url: "/v1/vault?q=sample", headers: userC });
  assert.equal(reqC1.statusCode, 503);
  assert.equal(reqC1.headers["retry-after"], "1");
  assert.equal(reqC1.json().error.code, "SERVICE_OVERLOADED");

  failNextSearch = true;
  gates[0]!.resolve();
  gates[1]!.resolve();
  gates[2]!.resolve();
  const [resA1, resA2, resB1] = await Promise.all([reqA1, reqA2, reqB1]);
  assert.equal(resA1.statusCode, 503);
  assert.equal(resA1.json().error.code, "VAULT_UNAVAILABLE");
  assert.equal(resA2.statusCode, 200);
  assert.equal(resB1.statusCode, 200);

  const recovery = app.inject({ url: "/v1/vault?q=sample", headers: userA });
  await waitForGates(4);
  gates[3]!.resolve();
  const recoveryRes = await recovery;
  assert.equal(recoveryRes.statusCode, 200);
  assert.equal(recoveryRes.json().data.items.length, 1);
});

test("GET /v1/analytics/study bounds learning_skill_signals by rangeDays and preserves DTO shape", async (t) => {
  const db = await openDatabase({ name: "wave2-analytics-study-window" });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  t.after(async () => {
    await app.close();
    await db.close();
  });

  const userId = randomUUID();
  const headers = authHeader(userId);

  await db.query(
    `INSERT INTO learning_skill_signals(id, user_id, language, channel, concept_id, accuracy, latency_ms, created_at)
     VALUES
       ($1, $2, 'en', 'quiz', 'c-recent', 0.9, 1200, clock_timestamp() - interval '5 days'),
       ($3, $2, 'en', 'dictation', 'c-mid', 0.4, 2100, clock_timestamp() - interval '45 days'),
       ($4, $2, 'en', 'srs', 'c-old', 0.6, 1800, clock_timestamp() - interval '120 days')`,
    [randomUUID(), userId, randomUUID(), randomUUID()],
  );

  const res30 = await app.inject({ url: "/v1/analytics/study?range=30d", headers });
  assert.equal(res30.statusCode, 200);
  const body30 = res30.json().data;
  assert.equal(body30.range, "30d");
  assert.equal(typeof body30.streak, "number");
  assert.equal(typeof body30.freezeAvailable, "number");
  assert.ok(Array.isArray(body30.heatmap));
  assert.equal(body30.heatmap.length, 30);
  assert.equal(typeof body30.serverTime, "string");
  assert.deepEqual(body30.skills, { quiz: { accuracy: 90, count: 1 } });

  const res90 = await app.inject({ url: "/v1/analytics/study?range=90d", headers });
  assert.equal(res90.statusCode, 200);
  const body90 = res90.json().data;
  assert.equal(body90.range, "90d");
  assert.deepEqual(body90.skills, {
    quiz: { accuracy: 90, count: 1 },
    dictation: { accuracy: 40, count: 1 },
  });

  const res365 = await app.inject({ url: "/v1/analytics/study?range=365d", headers });
  assert.equal(res365.statusCode, 200);
  const body365 = res365.json().data;
  assert.equal(body365.range, "365d");
  assert.deepEqual(body365.skills, {
    quiz: { accuracy: 90, count: 1 },
    dictation: { accuracy: 40, count: 1 },
    srs: { accuracy: 60, count: 1 },
  });
});

test("GET /v1/mock-attempts returns summary contract without heavy blobs and rejects abusive deep pages", async (t) => {
  const db = await openDatabase({ name: "wave2-mock-attempts-perf" });
  const scratch = await mkdtemp(join(tmpdir(), "wave2-mock-attempts-"));
  const sourceRoot = join(scratch, "src");
  const outRoot = join(scratch, "compiled");
  await mkdir(sourceRoot, { recursive: true });
  await writeFile(
    join(sourceRoot, "testbank-fixture.md"),
    "## Exam 01: Timed Cambridge C2 practice\n**Time Allocated:** 5 Minutes\n### Section 1: Reading\nThe second word in the list is beta.\n1. Select the second word.\nA. alpha\nB. beta\nC. gamma\nD. delta\n### Section 2: Writing\n**Writing Task Prompt:** Explain your choice in a sentence.\n### Section 5: Answer Key\n1. **B** (PRIVATE RATIONALE: the text explicitly identifies beta.)\n",
  );
  await buildTestbankIndex({ sourceRoot, outputRoot: outRoot });

  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    testbank: { root: outRoot },
  });
  t.after(async () => {
    await app.close();
    await db.close();
    await rm(scratch, { recursive: true, force: true });
  });

  const headers = authHeader(randomUUID());
  const listRes = await app.inject({ url: "/v1/mock-exams?page=1&pageSize=5", headers });
  assert.equal(listRes.statusCode, 200);
  const form = listRes.json().data.items[0];
  assert.ok(form);

  const issueRes = await app.inject({
    method: "POST",
    url: `/v1/mock-exams/${form.id}/attempts`,
    headers,
    payload: { requestId: randomUUID(), revision: form.revision },
  });
  assert.equal(issueRes.statusCode, 201);

  const historyRes = await app.inject({ url: "/v1/mock-attempts?page=1&pageSize=10", headers });
  assert.equal(historyRes.statusCode, 200);
  const history = historyRes.json().data;
  assert.equal(history.total, 1);
  assert.equal(history.items.length, 1);
  const summary = history.items[0].form;
  assert.equal(summary.id, form.id);
  assert.equal(summary.revision, form.revision);
  assert.equal(summary.title, form.title);
  assert.equal(summary.questionCount, 1);
  assert.equal(summary.subjectiveTaskCount, 1);
  assert.deepEqual(summary.passageKinds, ["reading"]);
  assert.equal("solutionMarkdown" in summary, false);
  assert.equal("questions" in summary, false);
  assert.equal("passages" in summary, false);
  assert.equal("subjectiveTasks" in summary, false);

  for (const badPage of [201, 100000]) {
    const res = await app.inject({
      url: `/v1/mock-attempts?page=${badPage}&pageSize=10`,
      headers,
    });
    assert.equal(res.statusCode, 400);
  }
});

test("learning services route advisory locks through packages/runtime/database.ts advisoryLock", async () => {
  const files = [
    "apps/learning/testbank.ts",
    "apps/learning/curriculum-publication.ts",
    "apps/learning/curriculum-upgrades.ts",
    "apps/learning/enrollment-state.ts",
  ];
  for (const rel of files) {
    const source = await readFile(join(process.cwd(), rel), "utf8");
    assert.equal(
      /pg_advisory_xact_lock/.test(source),
      false,
      `${rel} must not call pg_advisory_xact_lock directly`,
    );
    assert.equal(
      /\badvisoryLock\s*\(/.test(source),
      true,
      `${rel} must use advisoryLock()`,
    );
  }
});
