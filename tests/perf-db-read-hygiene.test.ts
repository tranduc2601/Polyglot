import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";

const WRITE_SQL_RE = /^\s*(?:INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE)\b/i;

function instrumentDb(db: Database) {
  let writes = 0;
  let transactions = 0;
  let readRoutedQueries = 0;
  const origQuery = db.query.bind(db);
  const origQueryRead = db.queryRead.bind(db);
  const origTx = db.transaction.bind(db);

  db.query = (async <T>(sql: string, params?: unknown[]) => {
    if (WRITE_SQL_RE.test(sql)) writes++;
    return origQuery<T>(sql, params);
  }) as typeof db.query;

  db.queryRead = (async <T>(sql: string, params?: unknown[]) => {
    readRoutedQueries++;
    if (WRITE_SQL_RE.test(sql)) writes++;
    return origQueryRead<T>(sql, params);
  }) as typeof db.queryRead;

  db.transaction = (async <T>(work: Parameters<Database["transaction"]>[0]) => {
    transactions++;
    return origTx(async (tx) => {
      const origTxQuery = tx.query.bind(tx);
      const wrappedTx = {
        ...tx,
        query: (async <R>(sql: string, params?: unknown[]) => {
          if (WRITE_SQL_RE.test(sql)) writes++;
          return origTxQuery<R>(sql, params);
        }) as typeof tx.query,
      };
      return work(wrappedTx);
    });
  }) as typeof db.transaction;

  return {
    reset() {
      writes = 0;
      transactions = 0;
      readRoutedQueries = 0;
    },
    counts() {
      return { writes, transactions, readRoutedQueries };
    },
    origQuery,
  };
}

async function createMockTestbankFixture() {
  const root = await mkdtemp(join(tmpdir(), "perf-q04-testbank-"));
  await mkdir(join(root, "forms"), { recursive: true });
  const formId = `testbank-${"a".repeat(24)}`;
  const revision = "b".repeat(64);
  const sourceHash = "c".repeat(64);
  const form = {
    id: formId,
    revision,
    title: "Q04 Read Hygiene Mock",
    language: "en",
    level: "B1",
    status: "complete",
    durationSeconds: 1800,
    timingBasis: "standard",
    sourcePath: "q04-mock.md",
    sourceHash,
    sourceStartLine: 1,
    sourceEndLine: 20,
    provenance: "synthetic-test-fixture",
    questions: [
      {
        id: "q1",
        sourceNumber: 1,
        prompt: "Select the valid choice",
        options: [
          { id: "A", text: "Alpha" },
          { id: "B", text: "Beta" },
        ],
        correctOption: "A",
        rationale: "Alpha is correct.",
        skill: "reading",
      },
    ],
    passages: [],
    subjectiveTasks: [],
    solutionMarkdown: "",
    issues: [],
  };
  const formBytes = Buffer.from(JSON.stringify(form), "utf8");
  const contentSha256 = createHash("sha256").update(formBytes).digest("hex");
  await writeFile(join(root, "forms", `${formId}.${revision}.json`), formBytes);
  await writeFile(
    join(root, "index.json"),
    JSON.stringify({
      schemaVersion: 1,
      revision,
      sources: [{ sourcePath: "q04-mock.md" }],
      forms: [
        {
          id: formId,
          revision,
          title: form.title,
          language: form.language,
          level: form.level,
          status: form.status,
          durationSeconds: form.durationSeconds,
          timingBasis: form.timingBasis,
          sourcePath: form.sourcePath,
          sourceHash,
          sourceStartLine: 1,
          sourceEndLine: 20,
          questionCount: 1,
          subjectiveTaskCount: 0,
          passageKinds: [],
          provenance: form.provenance,
          contentSha256,
          issues: [],
        },
      ],
    }),
    "utf8",
  );
  return { root, formId, revision };
}

test("perf-db: steady-state placement preparation and mock-attempt GETs issue 0 SQL writes and use queryRead, while expired attempts still auto-grade", async () => {
  const secret = "perf-q04-db-read-hygiene-secret-32-chars!";
  const fixture = await createMockTestbankFixture();
  const db = await openDatabase({ name: "perf-q04-read-hygiene" });
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    testbank: { root: fixture.root, errataPath: null },
  });
  const tracker = instrumentDb(db);
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  };

  try {
    tracker.reset();
    const coursesRes = await app.inject({ method: "GET", url: "/v1/courses" });
    assert.equal(coursesRes.statusCode, 200);
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 1);

    const enroll = await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: [] },
    });
    assert.equal(enroll.statusCode, 201);

    tracker.reset();
    const prepPreview = await app.inject({
      method: "GET",
      url: "/v1/courses/en-a1/placement/preparation",
      headers,
    });
    assert.equal(prepPreview.statusCode, 200);
    assert.equal(prepPreview.json().data.attempt, null);
    assert.ok(prepPreview.json().data.preview);
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 1);

    const startedPlacement = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers,
      payload: { courseId: "en-a1" },
    });
    assert.equal(startedPlacement.statusCode, 201);
    const placementId = startedPlacement.json().data.id as string;

    tracker.reset();
    const prepActive = await app.inject({
      method: "GET",
      url: "/v1/courses/en-a1/placement/preparation",
      headers,
    });
    assert.equal(prepActive.statusCode, 200);
    assert.equal(prepActive.json().data.attempt.id, placementId);
    assert.equal(prepActive.json().data.attempt.result, undefined);
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 1);

    await tracker.origQuery(
      "UPDATE learning_attempts SET expires_at=clock_timestamp()-interval '2 seconds' WHERE id=$1",
      [placementId],
    );
    const prepExpired = await app.inject({
      method: "GET",
      url: "/v1/courses/en-a1/placement/preparation",
      headers,
    });
    assert.equal(prepExpired.statusCode, 200);
    assert.equal(prepExpired.json().data.attempt.state, "submitted");
    assert.equal(prepExpired.json().data.attempt.result.outcome, "deadline");

    tracker.reset();
    const prepSubmitted = await app.inject({
      method: "GET",
      url: "/v1/courses/en-a1/placement/preparation",
      headers,
    });
    assert.equal(prepSubmitted.statusCode, 200);
    assert.equal(prepSubmitted.json().data.attempt.state, "submitted");
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);

    const issuedMock = await app.inject({
      method: "POST",
      url: `/v1/mock-exams/${fixture.formId}/attempts`,
      headers,
      payload: { requestId: randomUUID(), revision: fixture.revision },
    });
    assert.equal(issuedMock.statusCode, 201);
    const mockId = issuedMock.json().data.id as string;

    const savedDraft = await app.inject({
      method: "PUT",
      url: `/v1/mock-attempts/${mockId}/answers`,
      headers,
      payload: { answers: { q1: "A" }, expectedRevision: 0 },
    });
    assert.equal(savedDraft.statusCode, 200);

    tracker.reset();
    const activeMock = await app.inject({
      method: "GET",
      url: `/v1/mock-attempts/${mockId}`,
      headers,
    });
    assert.equal(activeMock.statusCode, 200);
    assert.equal(activeMock.json().data.result, null);
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);
    assert.equal(tracker.counts().readRoutedQueries, 1);

    tracker.reset();
    const mockList = await app.inject({
      method: "GET",
      url: "/v1/mock-attempts",
      headers,
    });
    assert.equal(mockList.statusCode, 200);
    assert.equal(mockList.json().data.items.length, 1);
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);
    assert.ok(tracker.counts().readRoutedQueries >= 2);

    await tracker.origQuery(
      "UPDATE learning_mock_attempts SET expires_at=clock_timestamp()-interval '2 seconds' WHERE id=$1",
      [mockId],
    );
    const expiredMock = await app.inject({
      method: "GET",
      url: `/v1/mock-attempts/${mockId}`,
      headers,
    });
    assert.equal(expiredMock.statusCode, 200);
    assert.equal(expiredMock.json().data.result.correct, 1);
    assert.equal(expiredMock.json().data.result.total, 1);

    tracker.reset();
    const submittedMock = await app.inject({
      method: "GET",
      url: `/v1/mock-attempts/${mockId}`,
      headers,
    });
    assert.equal(submittedMock.statusCode, 200);
    assert.equal(submittedMock.json().data.result.correct, 1);
    assert.equal(tracker.counts().writes, 0);
    assert.equal(tracker.counts().transactions, 0);
    assert.equal(tracker.counts().readRoutedQueries, 1);
  } finally {
    await app.close();
    await db.close();
    await rm(fixture.root, { recursive: true, force: true });
  }
});

async function walkSourceFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      out.push(...(await walkSourceFiles(full)));
    } else if (/\.(?:ts|mts|js|mjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test("perf-db: zero raw pg_advisory_xact_lock calls exist outside advisoryLock() in packages/runtime/database.ts", async () => {
  const roots = [resolve("apps"), resolve("packages")];
  const canonicalDb = resolve("packages/runtime/database.ts");
  const violations: string[] = [];

  for (const root of roots) {
    const files = await walkSourceFiles(root);
    for (const file of files) {
      const content = await readFile(file, "utf8");
      const lines = content.split(/\r?\n/);
      let insideAdvisoryLock = false;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!;
        if (file === canonicalDb) {
          if (line.includes("export async function advisoryLock(")) {
            insideAdvisoryLock = true;
          } else if (insideAdvisoryLock && line === "}") {
            insideAdvisoryLock = false;
          }
        }
        if (
          /pg_advisory_xact_lock\s*\(/.test(line) &&
          !insideAdvisoryLock
        ) {
          violations.push(`${file}:${i + 1}: ${line.trim()}`);
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});
