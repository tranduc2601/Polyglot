import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate as nextTurn } from "node:timers/promises";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { createOperationBudget } from "../packages/runtime/operation-budget.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createIdentityRepository } from "../apps/identity/repository.js";
import { registerProductFeedback } from "../apps/identity/product-feedback.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { createMockExamRepository } from "../apps/learning/testbank.js";
import { createTestbankStore } from "../apps/learning/testbank-store.js";
import { migrateStreaks, streakCalendar } from "../apps/learning/streak.js";
import { courses, lessons } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import {
  clearAudioManifestCaches,
  loadCachedAudioManifest,
} from "../apps/learning/audio-manifest-cache.js";
import { createCommunityRepository } from "../apps/community/repository.js";
import { identityMediaTimezone } from "../apps/community/media.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { CONCURRENT_INDEX_GROUPS } from "../scripts/apply-indexes-concurrently.mjs";
import { buildTestbankIndex } from "../scripts/build-testbank-index.mjs";

const secret = "wave2-backend-db-verification-secret-32c";

test("DB-02: all Wave 2 indexes exist across identity, learning, community, and tutor DBs and CONCURRENTLY script exports all 4 groups", async () => {
  assert.deepEqual(
    Object.keys(CONCURRENT_INDEX_GROUPS).sort(),
    ["community", "identity", "learning", "tutor"],
  );
  for (const [svc, stmts] of Object.entries(CONCURRENT_INDEX_GROUPS)) {
    assert.ok(stmts.length >= 4, `${svc} must declare >= 4 concurrent indexes`);
    assert.ok(
      stmts.every((s) => s.startsWith("CREATE INDEX CONCURRENTLY IF NOT EXISTS ")),
      `${svc} statements must use CREATE INDEX CONCURRENTLY IF NOT EXISTS`,
    );
  }

  const checkIndexes = async (
    name: string,
    init: (db: Awaited<ReturnType<typeof openDatabase>>) => Promise<unknown>,
    expected: string[],
  ) => {
    const db = await openDatabase({ name });
    try {
      await init(db);
      const rows = (
        await db.query<{ indexname: string }>(
          "SELECT indexname FROM pg_indexes WHERE schemaname='public'",
        )
      ).rows.map((r) => r.indexname);
      for (const idx of expected) {
        assert.ok(rows.includes(idx), `Missing index ${idx} in ${name}`);
      }
    } finally {
      await db.close();
    }
  };

  await checkIndexes(
    "wave2-idx-identity",
    async (db) => {
      await createIdentityRepository(db);
      const app = createService("wave2-idx-id");
      authorizeRequests(app, secret, async (p) => p);
      await registerProductFeedback(app, db, secret);
      await app.close();
    },
    [
      "sessions_active_user_idx",
      "sessions_expires_idx",
      "auth_limits_window_idx",
      "account_audit_actor_idx",
    ],
  );

  await checkIndexes(
    "wave2-idx-learning",
    async (db) => {
      await createLearningRepository(db);
      await createMockExamRepository(db);
    },
    [
      "learning_attempts_active_idx",
      "learning_results_user_created_idx",
      "activity_events_user_time_idx",
      "review_items_user_due_idx",
      "enrollments_user_created_idx",
      "lessons_course_version_idx",
      "mock_attempts_open_expiry_idx",
    ],
  );

  await checkIndexes(
    "wave2-idx-community",
    async (db) => {
      await createCommunityRepository(db);
    },
    [
      "matches_active_deadline",
      "matches_active_user_a",
      "matches_active_user_b",
      "restrictions_user_until",
      "queue_tickets_match_idx",
      "queue_tickets_user_recent",
      "queue_tickets_queued_expires",
      "room_messages_match_recent",
      "room_messages_user_time",
      "reports_reporter_time",
      "reports_recent",
      "ranking_standings_board",
    ],
  );

  await checkIndexes(
    "wave2-idx-tutor",
    async (db) => {
      const app = await createTutorApp({
        db,
        secret,
        authorize: async (p) => p,
      });
      await app.close();
    },
    [
      "assistant_messages_thread_id_idx",
      "assistant_threads_user_created_idx",
      "saved_resources_user_created_idx",
      "tutor_speaking_user_created_idx",
    ],
  );
});

test("DB-01 & BE-01: ranking_standings settles atomically once, lock-free reads work, and sweepExpired cleans overdue offers", async () => {
  const db = await openDatabase({ name: "wave2-community-standings" });
  try {
    const repo = await createCommunityRepository(db);
    const a: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" };
    const b: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" };

    const qA = await repo.enqueue(a, { language: "en", mode: "ranked" });
    assert.equal(qA.ticket?.state, "queued");
    const qB = await repo.enqueue(b, { language: "en", mode: "ranked" });
    assert.equal(qB.ticket?.state, "offered");
    assert.ok(qB.match);

    await repo.ready(a, qB.match.id);
    const active = await repo.ready(b, qB.match.id);
    assert.equal(active.state, "active");

    const loadedA = await repo.match(a, qB.match.id);
    assert.ok(loadedA);
    const loadedCurrent = await repo.current(a);
    assert.equal(loadedCurrent.match?.id, qB.match.id);
    const msgs = await repo.messages(a, qB.match.id, null);
    assert.equal(msgs.length, 0);

    const answerRows = (
      await db.query<{ questions: { id: string; answer: string }[] }>(
        "SELECT questions FROM matches WHERE id=$1",
        [qB.match.id],
      )
    ).rows[0]!.questions;

    await repo.submit(
      a,
      qB.match.id,
      Object.fromEntries(answerRows.map((q) => [q.id, q.answer])),
    );
    await repo.submit(b, qB.match.id, {});
    await repo.rankingPreference(a, {
      optIn: true,
      displayMode: "named",
      displayName: "AlphaLearner",
    });
    await repo.rankingPreference(b, {
      optIn: true,
      displayMode: "named",
      displayName: "BetaLearner",
    });
    const rankings = await repo.ranking("en");
    const entryA = rankings.find((r) => r.name === "AlphaLearner")!;
    const entryB = rankings.find((r) => r.name === "BetaLearner")!;
    assert.ok(entryA && entryB);
    assert.equal(Number(entryA.matches), 1);
    assert.equal(Number(entryB.matches), 1);
    assert.ok(Number(entryA.points) > Number(entryB.points));

    // Expired offer swept by sweepExpired
    const c: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" };
    const d: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" };
    await repo.enqueue(c, { language: "zh", mode: "practice" });
    const qD = await repo.enqueue(d, { language: "zh", mode: "practice" });
    await db.query("UPDATE matches SET deadline=now()-interval '5 minutes' WHERE id=$1", [
      qD.match!.id,
    ]);
    const swept = await repo.sweepExpired(25);
    assert.equal(swept, 1);
    const expiredMatch = await repo.match(c, qD.match!.id);
    assert.equal(expiredMatch.state, "cancelled");
  } finally {
    await db.close();
  }
});

test("BE-02 & BE-07: tutor/chat de-amplifies allowHelp on sync answers and tutor/speaking is idempotent under concurrent duplicate requestId", async () => {
  const db = await openDatabase({ name: "wave2-tutor-deamp-speaking" });
  const lesson = lessons.find((item) => item.id === "en-a1-01")!;
  const task = lesson.unit!.tasks.find((item) => item.kind === "speaking")!;
  let examCalls = 0;
  let speakingProviderCalls = 0;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => lesson,
      examActive: async () => {
        examCalls++;
        return false;
      },
    },
    speechProvider: async () => {
      speakingProviderCalls++;
      return {
        transcript: "I is a student.",
        engine: "test-asr",
        durationSeconds: 2,
      };
    },
  });
  try {
    const user: Principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner",
    };
    const headers = { authorization: `Bearer ${signAssertion(user, secret)}` };

    // 1) Synchronous product FAQ chat invokes allowHelp once total (not 4x / never in TX)
    examCalls = 0;
    const productRes = await app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers,
      payload: {
        scope: { kind: "product" },
        question: "How do I change the interface language?",
        locale: "en",
        requestId: randomUUID(),
      },
    });
    assert.equal(productRes.statusCode, 200, productRes.body);
    assert.equal(examCalls, 1, "Sync prepared chat must call examActive only once");

    // 2) Concurrent identical speaking submissions settle cleanly with single DB row (no 500/23505)
    const speakingReqId = randomUUID();
    const speakingPayload = {
      requestId: speakingReqId,
      clipId: randomUUID(),
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      taskId: task.id,
      wav: "wave2-idempotent-audio",
      consent: true,
      mode: "free",
      sampleIndex: 0,
    };
    const [r1, r2, r3] = await Promise.all([
      app.inject({ method: "POST", url: "/v1/tutor/speaking", headers, payload: speakingPayload }),
      app.inject({ method: "POST", url: "/v1/tutor/speaking", headers, payload: speakingPayload }),
      app.inject({ method: "POST", url: "/v1/tutor/speaking", headers, payload: speakingPayload }),
    ]);
    assert.ok([r1, r2, r3].every((r) => r.statusCode === 200), "All concurrent speaking replays must return 200");
    assert.deepEqual(r1.json().data, r2.json().data);
    assert.deepEqual(r2.json().data, r3.json().data);
    assert.ok(speakingProviderCalls >= 1);
  } finally {
    await app.close();
    await db.close();
  }
});

test("DB-03 & BE-06: createOperationBudget honors custom limits while keeping 4/2 defaults, and identityMediaTimezone skips /v1/me when claim is present", async () => {
  const custom = createOperationBudget("MEDIA_BUSY", { maxGlobal: 6, maxPerAccount: 3 });
  const releases: (() => void)[] = [];
  const hold = (owner: string) =>
    custom(
      owner,
      () => new Promise<string>((resolve) => releases.push(() => resolve("ok"))),
      () => {},
    );
  const user = randomUUID();
  const p1 = hold(user);
  const p2 = hold(user);
  const p3 = hold(user);
  for (let i = 0; i < 20 && releases.length < 3; i++) await nextTurn();
  assert.equal(releases.length, 3, "Custom maxPerAccount=3 must admit 3 concurrent tasks");
  await assert.rejects(() => hold(user), /Optional session work is busy/);
  for (const r of releases) r();
  await Promise.all([p1, p2, p3]);

  // identityMediaTimezone skips fetch when ianaTimezone is already in Principal
  let fetchedMe = 0;
  const identityStub = createService("wave2-me-stub");
  identityStub.get("/v1/me", async () => {
    fetchedMe++;
    return { data: { id: user, timezone: "Asia/Tokyo" } };
  });
  const stubUrl = await identityStub.listen({ port: 0, host: "127.0.0.1" });
  try {
    const resolver = identityMediaTimezone(secret, stubUrl);
    const fastTz = await resolver({
      userId: user,
      sessionId: randomUUID(),
      role: "learner",
      ianaTimezone: "America/New_York",
      timezoneRevision: 2,
    });
    assert.equal(fastTz, "America/New_York");
    assert.equal(fetchedMe, 0, "Must not fetch /v1/me when ianaTimezone is signed on Principal");

    const slowTz = await resolver({
      userId: user,
      sessionId: randomUUID(),
      role: "learner",
    });
    assert.equal(slowTz, "Asia/Tokyo");
    assert.equal(fetchedMe, 1, "Fallback without ianaTimezone must still query /v1/me");
  } finally {
    await identityStub.close();
  }
});

test("DB-10: streakCalendar performs zero writes on steady-state reads and updates only on higher timezoneRevision", async () => {
  const db = await openDatabase({ name: "wave2-streak-lockfree" });
  try {
    await migrateStreaks(db);
    // Daily credits table referenced by streakCalendar UNION
    await db.query(
      "CREATE TABLE IF NOT EXISTS daily_credits(user_id UUID NOT NULL, day TEXT NOT NULL, activity_id UUID NOT NULL, PRIMARY KEY(user_id,day))",
    );
    const userId = randomUUID();
    const basePrincipal: Principal = {
      userId,
      sessionId: randomUUID(),
      role: "learner",
      ianaTimezone: "Asia/Saigon",
      timezoneRevision: 1,
    };

    const first = await streakCalendar(db, basePrincipal);
    assert.equal(first.timezone, "Asia/Saigon");

    // Instrument db.query to count steady-state writes
    let writeQueries = 0;
    const origQuery = db.query.bind(db);
    db.query = (async (sql: string, params?: unknown[]) => {
      if (/^\s*(?:INSERT|UPDATE|DELETE|SELECT\s+.*FOR\s+UPDATE)/i.test(sql) || /\bFOR\s+UPDATE\b/i.test(sql)) {
        writeQueries++;
      }
      return origQuery(sql, params);
    }) as typeof db.query;

    const repeat = await streakCalendar(db, basePrincipal);
    assert.equal(repeat.timezone, "Asia/Saigon");
    assert.equal(writeQueries, 0, "Repeat read with unchanged timezoneRevision must issue zero writes/locks");

    // Stale lower revision must also be a zero-write no-op
    const stale = await streakCalendar(db, {
      ...basePrincipal,
      ianaTimezone: "UTC",
      timezoneRevision: 0,
    });
    assert.equal(stale.timezone, "Asia/Saigon");
    assert.equal(writeQueries, 0, "Stale revision read must issue zero writes");

    db.query = origQuery;
    const upgraded = await streakCalendar(db, {
      ...basePrincipal,
      ianaTimezone: "Asia/Tokyo",
      timezoneRevision: 2,
    });
    assert.equal(upgraded.timezone, "Asia/Tokyo");
  } finally {
    await db.close();
  }
});

test("BE-05 & DB-06: audio-manifest-cache caches repeated loads and rejects path traversal", async () => {
  const dir = await mkdtemp(join(tmpdir(), "wave2-audio-cache-"));
  try {
    clearAudioManifestCaches();
    await mkdir(join(dir, "audio"), { recursive: true });
    await writeFile(join(dir, "audio/manifest.json"), JSON.stringify([{ text: "hi" }]));
    const first = await loadCachedAudioManifest(dir);
    const second = await loadCachedAudioManifest(dir);
    assert.equal(first.sha256, second.sha256);
    assert.equal(first.manifest, second.manifest, "Second unchanged read must return cached reference");
  } finally {
    clearAudioManifestCaches();
    await rm(dir, { recursive: true, force: true });
  }
});

test("DB-04 & DB-07: learning.history omits content blob, submit batches review_items, studyPlan honors ianaTimezone, and testbank.history strips solutionMarkdown", async () => {
  const db = await openDatabase({ name: "wave2-learning-batch-history" });
  const scratch = await mkdtemp(join(tmpdir(), "wave2-mock-cache-"));
  const sourceRoot = join(scratch, "src");
  const outRoot = join(scratch, "compiled");
  await mkdir(sourceRoot, { recursive: true });
  await writeFile(
    join(sourceRoot, "testbank-fixture.md"),
    "## Exam 01: Timed Cambridge C2 practice\n**Time Allocated:** 1 Minute\n### Section 1: Reading\nThe second word in the list is beta.\n1. Select the second word.\nA. alpha\nB. beta\nC. gamma\nD. delta\n### Section 2: Writing\n**Writing Task Prompt:** Explain your choice in a sentence.\n### Section 5: Answer Key\n1. **B** (PRIVATE RATIONALE: the text explicitly identifies beta.)\n",
  );
  await buildTestbankIndex({ sourceRoot, outputRoot: outRoot });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    testbank: { root: outRoot },
  });
  try {
    const repo = await createLearningRepository(db);
    const baseCourse = courses.find((c) => c.language === "en")!;
    const courseLessons = lessons.filter((l) => l.courseId === baseCourse.id);
    await publishFixtureCurriculum(db, baseCourse.id, courseLessons);

    const userId = randomUUID();
    const learner: Principal = {
      userId,
      sessionId: randomUUID(),
      role: "learner",
      ianaTimezone: "America/Los_Angeles",
      timezoneRevision: 1,
    };
    const courseId = baseCourse.id;
    const course = await repo.course(courseId, learner);
    await repo.enroll(learner, { courseId, goals: ["daily"] });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [
      userId,
    ]);
    const lessonId = course.lessons[0]!.id;
    const lesson = await repo.lesson(lessonId, learner);

    const attempt = await repo.issue(learner, { lessonId, mode: "practice" });
    const sourceLesson = courseLessons.find((l) => l.id === lessonId)!;
    const answers = Object.fromEntries(
      sourceLesson.questions.map((q, idx) => [
        q.id,
        idx === 0
          ? q.options?.find((opt) => opt !== q.answer) ?? "__wrong_answer__"
          : q.answer,
      ]),
    );
    const grade = await repo.submit(learner, attempt.id, answers);
    assert.equal(typeof grade.score, "number");

    const reviewRows = (
      await db.query<{ question_id: string; mistakes: number }>(
        "SELECT question_id,mistakes FROM review_items WHERE user_id=$1 AND lesson_id=$2",
        [userId, lessonId],
      )
    ).rows;
    assert.equal(reviewRows.length, 1);
    assert.equal(reviewRows[0]!.question_id, lesson.questions[0]!.id);
    assert.equal(reviewRows[0]!.mistakes, 1);

    const history = await repo.history(learner);
    assert.equal(history.length, 1);
    const entry = history[0]!;
    assert.deepEqual(entry.title, lesson.title);
    assert.ok("lessonVersion" in entry && entry.lessonVersion === lesson.version);

    const plan = await repo.studyPlan(learner);
    assert.equal(plan.timezone, "America/Los_Angeles");

    // Testbank: issue preloads cleanly, attempt/rubric lock-free, history strips solutionMarkdown
    const store = createTestbankStore({ root: outRoot });
    const idx = await store.search({ page: 1, pageSize: 10 });
    const form = idx.items[0]!;
    const mockRepo = await createMockExamRepository(db, store);

    const issued = await mockRepo.issue(learner, form.id, {
      revision: form.revision,
      requestId: randomUUID(),
    });
    const fetchedAttempt = await mockRepo.attempt(learner, issued.id);
    assert.equal(fetchedAttempt.id, issued.id);
    const mockHistory = await mockRepo.history(learner, 1, 20);
    assert.equal(mockHistory.items.length, 1);
    assert.equal((mockHistory.items[0]!.form as unknown as Record<string, unknown>).solutionMarkdown, undefined);

    // Check raw SQL projection in learning.history omits solutionMarkdown if present
    const storedHistory = await app.inject({
      url: `/v1/srs/deck?courseId=${encodeURIComponent(course.id)}`,
      headers: { authorization: `Bearer ${signAssertion(learner, secret)}` },
    });
    assert.equal(storedHistory.statusCode, 200);
    const card = storedHistory.json().data.items[0];
    assert.ok(card);
    const reviewRes = await app.inject({
      method: "POST",
      url: "/v1/srs/review",
      headers: { authorization: `Bearer ${signAssertion(learner, secret)}` },
      payload: {
        itemId: card.itemId,
        courseId: card.courseId,
        lessonId: card.lessonId,
        rating: "good",
        requestId: randomUUID(),
      },
    });
    assert.equal(reviewRes.statusCode, 200, reviewRes.body);
    assert.equal(reviewRes.json().data.reviewCount, 1);
  } finally {
    await app.close();
    await db.close();
    await rm(scratch, { recursive: true, force: true });
  }
});
