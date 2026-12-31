import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, getRequestContext, markRouteDeprecated } from "../packages/runtime/http.js";
import { CircuitBreaker, resilientFetch } from "../packages/runtime/resilience.js";
import {
  BoundedLruCache,
  createBackpressureGuard,
  runWithRequestContext,
} from "../packages/runtime/runtime-safety.js";
import {
  createEventBus,
  createLeaderCronRunner,
  enqueueJob,
  processJobBatch,
  replayDeadLetterJob,
} from "../packages/runtime/queue-pubsub-cron.js";
import {
  createRealtimeHub,
  sendSignedWebhook,
  signWebhookPayload,
  verifyWebhookSignature,
} from "../packages/runtime/realtime-webhooks.js";
import { runMemoryGcAudit } from "../scripts/audit-memory-gc.mjs";

test("Phase 5 Circuit Breaker & Resilient Fetch: transitions Closed->Open->HalfOpen->Closed and enforces safe retries", async () => {
  let clock = 1000;
  const breaker = new CircuitBreaker({
    failureThreshold: 3,
    cooldownMs: 5000,
    now: () => clock,
  });

  assert.equal(breaker.getState(), "closed");
  breaker.recordFailure();
  breaker.recordFailure();
  assert.equal(breaker.getState(), "closed");
  breaker.recordFailure();
  assert.equal(breaker.getState(), "open");
  assert.equal(breaker.canAttempt(), false);

  await assert.rejects(
    () => resilientFetch("https://api.example.invalid/data", {}, { breaker }),
    (err: unknown) => (err as { code?: string })?.code === "CIRCUIT_OPEN",
  );

  // Advance monotonic clock past cooldown -> Half-Open allows single probe
  clock += 5001;
  assert.equal(breaker.getState(), "half_open");
  assert.equal(breaker.canAttempt(), true);
  assert.equal(breaker.canAttempt(), false);
  breaker.recordSuccess();
  assert.equal(breaker.getState(), "closed");

  // Resilient fetch retries safe GET on transient 503 and returns 200, never retries unkeyed POST
  let getCalls = 0;
  const okAfterRetry = await resilientFetch(
    "https://api.example.invalid/ping",
    { method: "GET" },
    {
      maxRetries: 2,
      baseDelayMs: 5,
      maxDelayMs: 10,
      fetcher: async () => {
        getCalls += 1;
        return new Response(getCalls < 2 ? "busy" : "ok", { status: getCalls < 2 ? 503 : 200 });
      },
    },
  );
  assert.equal(okAfterRetry.status, 200);
  assert.equal(getCalls, 2);

  let postCalls = 0;
  const postRes = await resilientFetch(
    "https://api.example.invalid/write",
    { method: "POST" },
    {
      maxRetries: 3,
      fetcher: async () => {
        postCalls += 1;
        return new Response("err", { status: 503 });
      },
    },
  );
  assert.equal(postRes.status, 503);
  assert.equal(postCalls, 1, "Unkeyed POST must never retry");
});

test("Phase 5 Backpressure, Bounded LRU Cache, AsyncLocalStorage Isolation & Memory Audit", async () => {
  // Backpressure load shedding on Fastify + /health/live exemption
  let fakeHeap = 10 * 1024 * 1024;
  const guard = createBackpressureGuard({
    maxInFlight: 2,
    maxHeapBytes: 50 * 1024 * 1024,
    enableLoopMonitor: false,
    heapUsageFn: () => fakeHeap,
  });
  const e1 = guard.tryEnter();
  const e2 = guard.tryEnter();
  const e3 = guard.tryEnter();
  assert.equal(e1.admitted, true);
  assert.equal(e2.admitted, true);
  assert.equal(e3.admitted, false);
  if (!e3.admitted) assert.equal(e3.reason, "max_in_flight");
  if (e1.admitted) e1.release();
  if (e2.admitted) e2.release();

  fakeHeap = 100 * 1024 * 1024;
  const eHeap = guard.tryEnter();
  assert.equal(eHeap.admitted, false);
  if (!eHeap.admitted) assert.equal(eHeap.reason, "heap_pressure");
  guard.close();

  const lagGuard = createBackpressureGuard({
    maxInFlight: 10,
    maxEventLoopLagMs: 50,
    eventLoopLagFn: () => 250,
  });
  const eLag = lagGuard.tryEnter();
  assert.equal(eLag.admitted, false);
  if (!eLag.admitted) assert.equal(eLag.reason, "event_loop_lag");
  assert.equal(lagGuard.metrics().eventLoopLagMs, 250);
  lagGuard.close();

  const app = createService("phase5-bp-svc", undefined, 65536, {
    backpressure: { maxInFlight: 50, maxHeapBytes: 1024 * 1024, heapUsageFn: () => 5 * 1024 * 1024, enableLoopMonitor: false },
  });
  app.get("/v1/work", async () => ({ ok: true }));
  const versionApp = createService("phase5-ver-svc");
  versionApp.get("/v1/legacy-work", async (_req, reply) => {
    markRouteDeprecated(reply, { sunsetIso: "2027-06-01T00:00:00Z", successorPath: "/v1/work" });
    return { ok: true };
  });
  try {
    const live = await app.inject("/health/live");
    assert.equal(live.statusCode, 200);
    const shed = await app.inject("/v1/work");
    assert.equal(shed.statusCode, 503);
    assert.ok(Number(shed.headers["retry-after"]) >= 1);
    assert.equal(shed.headers["x-api-version"], "1");
    const legacy = await versionApp.inject("/v1/legacy-work");
    assert.equal(legacy.statusCode, 200);
    assert.equal(legacy.headers.deprecation, "true");
    assert.ok(String(legacy.headers.sunset).includes("2027"));
    assert.equal(legacy.headers.link, '</v1/work>; rel="successor-version"');
  } finally {
    await app.close();
    await versionApp.close();
  }

  // Bounded LRU + TTL cache eviction
  let cacheClock = 1000;
  const cache = new BoundedLruCache<string, number>({
    maxEntries: 2,
    ttlMs: 100,
    now: () => cacheClock,
  });
  cache.set("a", 1);
  cache.set("b", 2);
  assert.equal(cache.get("a"), 1); // touches "a" so "b" is LRU
  cache.set("c", 3); // evicts "b"
  assert.equal(cache.get("b"), undefined);
  assert.equal(cache.get("c"), 3);
  cacheClock += 150;
  assert.equal(cache.get("a"), undefined, "Expired entry evicted by monotonic TTL");

  let req1Entered!: () => void;
  const req1Started = new Promise<void>((r) => {
    req1Entered = r;
  });
  let req2Finished!: () => void;
  const req2Done = new Promise<void>((r) => {
    req2Finished = r;
  });
  const observed = await Promise.all([
    runWithRequestContext({ requestId: "req-1", traceId: "tr-1", service: "id", startedAt: 0 }, async () => {
      req1Entered();
      await req2Done;
      return getRequestContext()?.requestId;
    }),
    runWithRequestContext({ requestId: "req-2", traceId: "tr-2", service: "lr", startedAt: 0 }, async () => {
      await req1Started;
      const id = getRequestContext()?.requestId;
      req2Finished();
      return id;
    }),
  ]);
  assert.deepEqual(observed, ["req-1", "req-2"]);

  const memAudit = await runMemoryGcAudit(".");
  assert.equal(memAudit.ok, true, JSON.stringify(memAudit.errors));
  assert.ok(memAudit.checkedWebDisposeFiles >= 2);
});

test("Phase 5 Queues, DLQ Replay, Pub/Sub & Leader-Guarded Cron", async () => {
  const db = await openDatabase({ name: "phase5-queue-cron" });
  const bus = createEventBus();
  try {
    // Pub/Sub EventBus
    const events: unknown[] = [];
    const unsub = bus.subscribe("learning_events", (p) => events.push(p));
    await bus.publish("learning_events", { lessonId: "en-1" });
    unsub();
    await bus.publish("learning_events", { lessonId: "en-2" });
    assert.deepEqual(events, [{ lessonId: "en-1" }]);

    // Durable job queue + poison DLQ isolation + replay
    const jobId = await enqueueJob(db, {
      queueName: "email_digest",
      payload: { userId: "u-1" },
      maxAttempts: 2,
    });
    const b1 = await processJobBatch(db, "email_digest", async () => {
      throw new Error("smtp timeout");
    });
    assert.equal(b1.failed, 1);

    // Move run_at into the past to exercise final attempt -> dead_letter
    await db.query("UPDATE runtime_jobs SET run_at = now() - interval '1 second' WHERE id=$1", [jobId]);
    const b2 = await processJobBatch(db, "email_digest", async () => {
      throw new Error("smtp permanent bounce");
    });
    assert.equal(b2.deadLettered, 1);

    const replayed = await replayDeadLetterJob(db, jobId);
    assert.equal(replayed, true);
    let processedCount = 0;
    const b3 = await processJobBatch(db, "email_digest", async () => {
      processedCount += 1;
    });
    assert.equal(b3.completed, 1);
    assert.equal(processedCount, 1);

    // Leader-guarded Cron executes ONLY on elected leader
    let cronRunsA = 0;
    let cronRunsB = 0;
    const cronA = createLeaderCronRunner(db, {
      leaseName: "maintenance-cron",
      holderId: "pod-A",
      ttlMs: 10_000,
      jobs: [{ name: "prune", run: async () => { cronRunsA += 1; } }],
    });
    const cronB = createLeaderCronRunner(db, {
      leaseName: "maintenance-cron",
      holderId: "pod-B",
      ttlMs: 10_000,
      jobs: [{ name: "prune", run: async () => { cronRunsB += 1; } }],
    });

    const rA = await cronA.runOnce(10_000);
    const rB = await cronB.runOnce(11_000);
    assert.equal(rA.ran, true);
    assert.equal(rB.ran, false);
    assert.equal(cronRunsA, 1);
    assert.equal(cronRunsB, 0);

    await cronA.stop();
    const rB2 = await cronB.runOnce(12_000);
    assert.equal(rB2.ran, true);
    assert.equal(cronRunsB, 1);
    await cronB.stop();
  } finally {
    await bus.close();
    await db.close();
  }
});

test("Phase 5 Realtime Hub (WebSocket/SSE/Long-Polling) & Signed Webhooks Clock-Skew Defense", async () => {
  let hubClock = 1000;
  const hub = createRealtimeHub({
    maxQueuePerClient: 4,
    maxMessagesPerWindow: 2,
    windowMs: 5000,
    heartbeatTimeoutMs: 10_000,
    now: () => hubClock,
  });
  try {
    hub.connectClient({ id: "c1", userId: "u1", channel: "room:r1" });
    hub.receiveMessage("c1");
    hub.receiveMessage("c1");
    assert.throws(() => hub.receiveMessage("c1"), /WS_RATE_LIMITED|rate limit/);

    // Exceeding bounded send queue drops slow client cleanly
    for (let i = 0; i < 6; i++) hub.broadcast("room:r1", "chat", { text: `m${i}` });
    assert.equal(hub.getClient("c1"), undefined);

    // Stale heartbeat sweep removes timed-out socket
    hub.connectClient({ id: "c2", userId: "u2", channel: "room:r1" });
    hubClock += 12_000;
    assert.deepEqual(hub.sweepStale(), ["c2"]);
    assert.equal(hub.clientCount(), 0);

    const waitPromise = hub.waitForChannelEvents("room:r2", { afterSeq: 0, timeoutMs: 2000 });
    setImmediate(() => hub.broadcast("room:r2", "chat", { msg: "hello" }));
    const polled = await waitPromise;
    assert.equal(polled.length, 1);
  } finally {
    hub.close();
  }

  // Webhook HMAC signature & bounded clock skew
  const secret = "webhook-signing-secret-32chars-minimum";
  const body = JSON.stringify({ event: "exam.completed", score: 95 });
  const nowSec = 1_700_000_000;
  const header = signWebhookPayload(body, secret, nowSec);
  assert.equal(verifyWebhookSignature(body, header, secret, { nowSec: nowSec + 120 }), true);
  assert.equal(verifyWebhookSignature(`${body} `, header, secret, { nowSec }), false);
  assert.equal(verifyWebhookSignature(body, header, secret, { nowSec: nowSec + 400 }), false);
  assert.equal(verifyWebhookSignature(body, header, secret, { nowSec: nowSec - 400 }), false);

  // Failed webhook persists to webhook_dlq in DB
  const db = await openDatabase({ name: "phase5-webhook-dlq" });
  try {
    const failed = await sendSignedWebhook({
      url: "https://hooks.example.com/polyglot",
      payload: { ok: true },
      secret,
      db,
      allowedHosts: new Set(["hooks.example.com"]),
      maxRetries: 0,
      fetcher: async () => new Response("bad gateway", { status: 502 }),
    });
    assert.equal(failed.delivered, false);
    assert.ok(failed.dlqJobId);
    const rows = await db.query<{ queue_name: string }>("SELECT queue_name FROM runtime_jobs WHERE id=$1", [
      failed.dlqJobId,
    ]);
    assert.equal(rows.rows[0]?.queue_name, "webhook_dlq");
  } finally {
    await db.close();
  }
});
