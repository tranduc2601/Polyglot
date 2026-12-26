import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  openDatabase,
  getEmbeddedPgliteCacheStats,
  getMigrationTableCheckCount,
  type Database,
  type SqlClient,
} from "../packages/runtime/database.js";
import { migrateLearningCore } from "../apps/learning/repo/migrations.js";
import { courses, lessons } from "../apps/learning/content.js";
import { seededLessonRevisions } from "../apps/learning/curriculum/seed-revisions.js";
import {
  loadVaultLessonsFile,
  getVaultLessonsCacheStats,
  type VaultLesson,
} from "../apps/learning/vault-lessons.js";

function makeSampleVaultLesson(
  id: string,
  courseId: string,
  title: string,
): VaultLesson {
  return {
    id,
    courseId,
    title: { vi: title, en: title, zh: title },
    skill: "reading",
    level: 1,
    minutes: 5,
    position: 1,
    version: 1,
    audioLocale: "en-US",
    text: "Hello from vault cache test.",
    explanation: {
      vi: "Giải thích thử nghiệm.",
      en: "Test explanation.",
      zh: "测试说明。",
    },
    vocabulary: [
      {
        term: "hello",
        meaning: {
          vi: "xin chào",
          en: "greeting",
          zh: "你好",
        },
      },
    ],
    questions: [
      {
        id: `${id}-q1`,
        type: "choice",
        skill: "reading",
        prompt: "Pick hello",
        options: ["hello", "bye", "cat", "dog"],
        answer: "hello",
        feedback: "Correct",
      },
    ],
    vaultSource: {
      sourcePath: "sample.md",
      sourceHash: "a".repeat(64),
      resourceId: "res-1",
      originalUnit: "unit-1",
    },
  };
}

test("in-memory PGlite DBs reuse cached fsBundle/template while remaining strictly isolated", async (t) => {
  const before = getEmbeddedPgliteCacheStats();
  const dbA = await openDatabase({ name: "perf-iso-a" });
  const dbB = await openDatabase({ name: "perf-iso-b" });
  const [dbC, dbD] = await Promise.all([
    openDatabase({ name: "perf-iso-c" }),
    openDatabase({ name: "perf-iso-d" }),
  ]);
  t.after(async () => {
    await Promise.allSettled([
      dbA.close(),
      dbB.close(),
      dbC.close(),
      dbD.close(),
    ]);
  });

  const after = getEmbeddedPgliteCacheStats();
  assert.equal(after.fsBundleLoads, 1);
  assert.equal(after.templateBuilds, 1);
  assert.ok(after.templateReuses >= before.templateReuses + 3);

  await dbA.exec(
    "CREATE TABLE isolation_probe (id TEXT PRIMARY KEY, val TEXT NOT NULL)",
  );
  await dbA.query("INSERT INTO isolation_probe VALUES ($1, $2)", [
    "k1",
    "secret-a",
  ]);

  await assert.rejects(
    dbB.query("SELECT val FROM isolation_probe"),
    /isolation_probe/i,
  );
  await assert.rejects(
    dbC.query("SELECT val FROM isolation_probe"),
    /isolation_probe/i,
  );

  await dbB.exec(
    "CREATE TABLE isolation_probe (id TEXT PRIMARY KEY, val TEXT NOT NULL)",
  );
  await dbB.query("INSERT INTO isolation_probe VALUES ($1, $2)", [
    "k1",
    "secret-b",
  ]);

  assert.equal(
    (await dbA.query<{ val: string }>("SELECT val FROM isolation_probe"))
      .rows[0]?.val,
    "secret-a",
  );
  assert.equal(
    (await dbB.query<{ val: string }>("SELECT val FROM isolation_probe"))
      .rows[0]?.val,
    "secret-b",
  );

  await dbA.close();
  assert.equal(
    (await dbB.query<{ val: string }>("SELECT val FROM isolation_probe"))
      .rows[0]?.val,
    "secret-b",
  );
  assert.equal(
    (await dbD.query<{ ok: number }>("SELECT 1 AS ok")).rows[0]?.ok,
    1,
  );
});

test("migrationsTableReady caches schema_migrations existence per DB instance and preserves rollback safety", async (t) => {
  const db = await openDatabase({ name: "perf-mig-ready" });
  const dbRollback = await openDatabase({ name: "perf-mig-rollback" });
  t.after(async () => {
    await Promise.allSettled([db.close(), dbRollback.close()]);
  });

  assert.equal(getMigrationTableCheckCount(db), 0);
  await db.migrate(
    "perf-m-001",
    "CREATE TABLE perf_m_one(id TEXT PRIMARY KEY)",
  );
  assert.equal(getMigrationTableCheckCount(db), 1);

  await db.migrate(
    "perf-m-002",
    "CREATE TABLE perf_m_two(id TEXT PRIMARY KEY)",
  );
  await db.migrate(
    "perf-m-003",
    "CREATE TABLE perf_m_three(id TEXT PRIMARY KEY)",
  );
  assert.equal(getMigrationTableCheckCount(db), 1);

  await assert.rejects(
    db.migrate("perf-m-001", "CREATE TABLE perf_m_one(id INT PRIMARY KEY)"),
    /checksum/i,
  );

  await assert.rejects(
    dbRollback.migrate("perf-bad-001", "CREATE TABLE broken (INVALID SYNTAX"),
  );
  assert.equal(getMigrationTableCheckCount(dbRollback), 1);

  await dbRollback.migrate(
    "perf-good-001",
    "CREATE TABLE perf_good_one(id TEXT PRIMARY KEY)",
  );
  assert.equal(getMigrationTableCheckCount(dbRollback), 2);
  await dbRollback.migrate(
    "perf-good-002",
    "CREATE TABLE perf_good_two(id TEXT PRIMARY KEY)",
  );
  assert.equal(getMigrationTableCheckCount(dbRollback), 2);
});

test("migrateLearningCore batches courses and lessons via UNNEST with identical rows and idempotent re-runs", async (t) => {
  const db = await openDatabase({ name: "perf-unnest-seed" });
  t.after(() => db.close());

  const courseInserts: string[] = [];
  const lessonInserts: string[] = [];
  const trackedDb: Database = {
    ...db,
    transaction<T>(work: (tx: SqlClient) => Promise<T>): Promise<T> {
      return db.transaction((tx) => {
        const wrappedTx: SqlClient = {
          ...tx,
          query<R = Record<string, unknown>>(sql: string, params?: unknown[]) {
            if (/INSERT\s+INTO\s+courses\b/i.test(sql)) {
              courseInserts.push(sql);
            }
            if (/INSERT\s+INTO\s+lessons\b/i.test(sql)) {
              lessonInserts.push(sql);
            }
            return tx.query<R>(sql, params);
          },
        };
        return work(wrappedTx);
      });
    },
  };

  await migrateLearningCore(trackedDb, { enabled: false });

  assert.equal(courseInserts.length, 1);
  assert.match(courseInserts[0]!, /\bUNNEST\s*\(/i);
  assert.equal(lessonInserts.length, 1);
  assert.match(lessonInserts[0]!, /\bUNNEST\s*\(/i);

  const courseRows = (
    await db.query<{ id: string; language: string; published: boolean }>(
      "SELECT id, language, published FROM courses ORDER BY id",
    )
  ).rows;
  assert.equal(courseRows.length, courses.length);
  const expectedCourseIds = courses.map((c) => c.id).sort();
  assert.deepEqual(
    courseRows.map((r) => r.id),
    expectedCourseIds,
  );
  assert.ok(courseRows.every((r) => r.published === false));

  const lessonRows = (
    await db.query<{ id: string; course_id: string; version: number }>(
      "SELECT id, course_id, version FROM lessons ORDER BY id",
    )
  ).rows;
  assert.equal(lessonRows.length, lessons.length);
  const upgradedVersionById = new Map(
    seededLessonRevisions.map((rev) => [rev.after.id, rev.after.version]),
  );
  const expectedLessonVersions = new Map(
    lessons.map((l) => [l.id, upgradedVersionById.get(l.id) ?? l.version]),
  );
  for (const row of lessonRows) {
    assert.equal(row.version, expectedLessonVersions.get(row.id));
  }

  const revCountBefore = Number(
    (await db.query<{ cnt: string }>("SELECT count(*)::text AS cnt FROM lesson_revisions"))
      .rows[0]?.cnt ?? 0,
  );
  assert.ok(revCountBefore >= lessons.length);

  await migrateLearningCore(db, { enabled: false });

  const courseCountAfter = Number(
    (await db.query<{ cnt: string }>("SELECT count(*)::text AS cnt FROM courses"))
      .rows[0]?.cnt ?? 0,
  );
  const lessonCountAfter = Number(
    (await db.query<{ cnt: string }>("SELECT count(*)::text AS cnt FROM lessons"))
      .rows[0]?.cnt ?? 0,
  );
  const revCountAfter = Number(
    (await db.query<{ cnt: string }>("SELECT count(*)::text AS cnt FROM lesson_revisions"))
      .rows[0]?.cnt ?? 0,
  );
  assert.equal(courseCountAfter, courses.length);
  assert.equal(lessonCountAfter, lessons.length);
  assert.equal(revCountAfter, revCountBefore);
});

test("loadVaultLessonsFile memoizes by mtimeMs+size, invalidates on changes, and resists caller mutation", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "polyglot-vault-cache-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const filePath = join(dir, "lessons.json");

  const payloadV1 = {
    schemaVersion: 1,
    lessons: [
      makeSampleVaultLesson("vault-en-a1-cache-1", "en-a1", "Original Title"),
    ],
  };
  await writeFile(filePath, JSON.stringify(payloadV1), "utf8");

  const stats0 = getVaultLessonsCacheStats();
  const first = await loadVaultLessonsFile(filePath);
  const stats1 = getVaultLessonsCacheStats();
  assert.equal(stats1.misses, stats0.misses + 1);
  assert.equal(stats1.hits, stats0.hits);
  assert.equal(first.length, 2);
  assert.equal(first[0]?.title.en, "Original Title");
  assert.equal(first[1]?.courseId, "en-everyday");

  first[0]!.title.en = "MUTATED TITLE";
  first[0]!.questions[0]!.answer = "MUTATED ANSWER";
  first[0]!.vocabulary[0]!.term = "mutated";
  first.pop();

  const second = await loadVaultLessonsFile(filePath);
  const stats2 = getVaultLessonsCacheStats();
  assert.equal(stats2.hits, stats1.hits + 1);
  assert.equal(stats2.misses, stats1.misses);
  assert.equal(second.length, 2);
  assert.equal(second[0]?.title.en, "Original Title");
  assert.equal(second[0]?.questions[0]?.answer, "hello");
  assert.equal(second[0]?.vocabulary[0]?.term, "hello");

  const st1 = await stat(filePath);
  const shiftedTime = new Date(st1.mtimeMs + 5000);
  await utimes(filePath, shiftedTime, shiftedTime);

  const third = await loadVaultLessonsFile(filePath);
  const stats3 = getVaultLessonsCacheStats();
  assert.equal(stats3.misses, stats2.misses + 1);
  assert.equal(third[0]?.title.en, "Original Title");

  const st2 = await stat(filePath);
  const payloadV2 = {
    schemaVersion: 1,
    lessons: [
      makeSampleVaultLesson(
        "vault-en-a1-cache-1",
        "en-a1",
        "Updated Longer Title After Size Change",
      ),
    ],
  };
  await writeFile(filePath, JSON.stringify(payloadV2), "utf8");
  await utimes(filePath, new Date(st2.atimeMs), new Date(st2.mtimeMs));

  const fourth = await loadVaultLessonsFile(filePath);
  const stats4 = getVaultLessonsCacheStats();
  assert.equal(stats4.misses, stats3.misses + 1);
  assert.equal(fourth[0]?.title.en, "Updated Longer Title After Size Change");

  await rm(filePath);
  await assert.rejects(loadVaultLessonsFile(filePath), { code: "ENOENT" });
});
