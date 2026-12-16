import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import {
  buildLoggerConfig,
  createTraceContextFromHeaders,
  parseTraceparent,
  redactDiagnosticSnapshot,
  registerOtlpSpanExporter,
  type RecordedSpan,
} from "../packages/runtime/observability.js";
import { CircuitBreaker, resilientFetch } from "../packages/runtime/resilience.js";
import { withTransaction } from "../packages/runtime/concurrency.js";
import { executeIdempotent, migrateIdempotencyStore } from "../packages/runtime/idempotency.js";
import { signWebhookPayload, verifyWebhookSignature } from "../packages/runtime/realtime-webhooks.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { checkSloHealth } from "../scripts/check-slo-health.mjs";
import { collectIncidentBundle } from "../scripts/collect-incident-bundle.mjs";

test("Phase 7 Logging & W3C Distributed Tracing: redaction, Gateway->Learning traceparent propagation, and OTLP spans", async () => {
  const loggerCfg = buildLoggerConfig("chaos-probe");
  assert.equal(loggerCfg.base.service, "chaos-probe");
  assert.ok(loggerCfg.redact.paths.includes("req.headers.authorization"));
  assert.ok(loggerCfg.redact.paths.includes("*.password"));
  assert.ok(loggerCfg.redact.paths.includes("*.refreshToken"));
  assert.ok(loggerCfg.redact.paths.includes("*.dateOfBirth"));

  const incomingTraceId = "4bf92f3577b34da6a3ce929d0e0e4736";
  const incomingSpanId = "00f067aa0ba902b7";
  const parsed = parseTraceparent(`00-${incomingTraceId}-${incomingSpanId}-01`);
  assert.equal(parsed?.traceId, incomingTraceId);
  assert.equal(parseTraceparent("00-00000000000000000000000000000000-00f067aa0ba902b7-01"), null);

  const spans: RecordedSpan[] = [];
  registerOtlpSpanExporter((batch) => {
    spans.push(...batch);
  });

  const secret = "phase7-trace-secret-32-chars-minimum-ok";
  const learnDb = await openDatabase({ name: "phase7-trace-learning" });
  const learnApp = await createLearningApp({ db: learnDb, secret });
  let seenTraceparentOnUpstream: string | undefined;
  learnApp.addHook("onRequest", async (req) => {
    seenTraceparentOnUpstream = typeof req.headers.traceparent === "string" ? req.headers.traceparent : undefined;
  });
  const upstreamUrl = await learnApp.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: upstreamUrl, learning: upstreamUrl },
    secret,
    origin: "http://localhost:5173",
  });

  try {
    const res = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: {
        traceparent: `00-${incomingTraceId}-${incomingSpanId}-01`,
        tracestate: "polyglot=1",
      },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["x-trace-id"], incomingTraceId);
    const outTp = parseTraceparent(String(res.headers.traceparent));
    assert.ok(outTp, "Gateway must emit W3C traceparent header");
    assert.equal(outTp.traceId, incomingTraceId);

    const upstreamTp = parseTraceparent(seenTraceparentOnUpstream);
    assert.ok(upstreamTp, "Upstream service must receive propagated traceparent");
    assert.equal(upstreamTp.traceId, incomingTraceId);
    assert.notEqual(upstreamTp.spanId, incomingSpanId, "Each hop must mint a distinct child spanId");

    assert.ok(
      spans.some((s) => s.kind === "db" && s.traceId === incomingTraceId),
      "Optional OTLP span exporter should record DB query spans linked to traceId",
    );
  } finally {
    registerOtlpSpanExporter(null);
    await gateway.close();
    await learnApp.close();
    await learnDb.close();
  }
});

test("Phase 7 Prometheus Metrics & Liveness/Readiness Probes: RED, DB checks, caches, breakers & 503 degraded", async () => {
  const secret = "phase7-metrics-secret-32-chars-min-ok!!";
  let dependencyHealthy = true;
  const breaker = new CircuitBreaker({ failureThreshold: 2, cooldownMs: 5000 });
  breaker.recordFailure();
  breaker.recordFailure(); // open (state = 2)

  const db = await openDatabase({ name: "phase7-probes-db" });
  await db.migrate("p7-init-001", "CREATE TABLE p7_probe_items(id INT PRIMARY KEY);");
  const svc = createService("phase7-obs-svc", db, 65536, {
    internalSecret: secret,
    readinessCheck: async () => {
      if (!dependencyHealthy) throw new Error("injected chaos dependency failure");
    },
    metricsProviders: {
      caches: () => [
        {
          name: "catalog",
          hits: 14,
          misses: 2,
          coalesced: 1,
          invalidations: 0,
          size: 5,
        },
      ],
      circuitBreakers: () => [{ target: "tutor-remote", state: breaker.getState() }],
      queueDepth: () => [{ queue: "default", status: "dead_letter", count: 3 }],
    },
  });
  svc.get("/v1/ping", async () => ({ ok: true }));

  try {
    const live = await svc.inject({ method: "GET", url: "/health/live" });
    assert.equal(live.statusCode, 200);
    assert.equal(live.json().data.status, "alive");

    const readyOk = await svc.inject({ method: "GET", url: "/health/ready" });
    assert.equal(readyOk.statusCode, 200);
    assert.equal(readyOk.json().data.checks.db, "ok");
    assert.ok(readyOk.json().data.checks.migrations >= 1);

    dependencyHealthy = false;
    const readyBad = await svc.inject({ method: "GET", url: "/health/ready" });
    assert.equal(readyBad.statusCode, 503);
    assert.equal(readyBad.json().error.code, "NOT_READY");

    // Live remains 200 even when downstream readiness is degraded
    const liveDuringOutage = await svc.inject({ method: "GET", url: "/health/live" });
    assert.equal(liveDuringOutage.statusCode, 200);

    await svc.inject({ method: "GET", url: "/v1/ping" });
    const denied = await svc.inject({ method: "GET", url: "/metrics?format=prometheus" });
    assert.equal(denied.statusCode, 403);

    const prom = await svc.inject({
      method: "GET",
      url: "/metrics?format=prometheus",
      headers: { "x-internal-key": secret },
    });
    assert.equal(prom.statusCode, 200);
    const text = prom.body;
    assert.match(text, /polyglot_http_requests_total/);
    assert.match(text, /polyglot_http_request_duration_ms_bucket/);
    assert.match(text, /polyglot_process_heap_used_bytes/);
    assert.match(text, /polyglot_event_loop_lag_ms/);
    assert.match(text, /polyglot_cache_hits_total\{service="phase7-obs-svc",cache="catalog"\} 14/);
    assert.match(text, /polyglot_circuit_breaker_state\{service="phase7-obs-svc",target="tutor-remote"\} 2/);
    assert.match(text, /polyglot_queue_depth\{service="phase7-obs-svc",queue="default",status="dead_letter"\} 3/);
  } finally {
    await svc.close();
    await db.close();
  }
});

test("Phase 7 Chaos Fault Injection: slow upstream timeouts, 503 bursts, DB deadlocks, clock skew & duplicate writes", async () => {
  // 1. Slow/hanging upstream aborted deterministically by timeoutMs -> CircuitBreaker trips after threshold
  const breaker = new CircuitBreaker({ failureThreshold: 2, cooldownMs: 40 });
  await assert.rejects(
    resilientFetch(
      "https://chaos.example.invalid/hang",
      { method: "GET" },
      {
        timeoutMs: 50,
        maxRetries: 0,
        breaker,
        fetcher: (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "TimeoutError"));
            });
          }),
      },
    ),
  );
  // 2nd failure via 503 burst opens circuit
  const burstRes = await resilientFetch(
    "https://chaos.example.invalid/burst",
    { method: "GET" },
    {
      maxRetries: 0,
      breaker,
      fetcher: async () => new Response("unavailable", { status: 503 }),
    },
  );
  assert.equal(burstRes.status, 503);
  assert.equal(breaker.getState(), "open");

  await assert.rejects(
    resilientFetch("https://chaos.example.invalid/blocked", { method: "GET" }, { breaker }),
    /CIRCUIT_OPEN|Kết nối dịch vụ/,
  );

  // 2. Transient DB deadlock (40P01) recovery under chaos retries
  const db = await openDatabase({ name: "phase7-chaos-db" });
  try {
    await migrateIdempotencyStore(db);
    let deadlockInjected = 0;
    const recovered = await withTransaction(
      db,
      async () => {
        deadlockInjected += 1;
        if (deadlockInjected < 3) {
          throw Object.assign(new Error("chaos deadlock detected"), { code: "40P01" });
        }
        return "committed";
      },
      { maxRetries: 3, baseDelayMs: 5 },
    );
    assert.equal(recovered, "committed");
    assert.equal(deadlockInjected, 3);

    // 3. Duplicate parallel writes under same Idempotency-Key execute mutation exactly once
    let sideEffects = 0;
    const dupResults = await Promise.all(
      Array.from({ length: 5 }, () =>
        executeIdempotent(
          db,
          {
            userId: "00000000-0000-4000-8000-000000000701",
            scope: "POST:/v1/chaos/submit",
            key: "chaos-idem-key-0001",
            payload: { attempt: 1 },
          },
          async () => {
            sideEffects += 1;
            return { saved: true, sideEffects };
          },
        ),
      ),
    );
    assert.equal(sideEffects, 1);
    assert.ok(dupResults.some((r) => !r.replayed));
    assert.equal(dupResults.filter((r) => r.replayed).length, 4);
  } finally {
    await db.close();
  }

  // 4. Clock-skew webhook rejection under time fault
  const webhookSecret = "chaos-webhook-secret-minimum-32-chars";
  const body = JSON.stringify({ event: "exam.graded" });
  const header = signWebhookPayload(body, webhookSecret, 100_000);
  assert.equal(verifyWebhookSignature(body, header, webhookSecret, { nowSec: 100_120 }), true);
  assert.equal(
    verifyWebhookSignature(body, header, webhookSecret, { nowSec: 100_900 }),
    false,
    "Clock skew beyond +/-300s must be rejected",
  );
});

test("Phase 7 Observability Configs, SLO Probe & Redacted Incident Bundle", async () => {
  const [promText, alertsText, dashboardText, runbookText, postmortemText] = await Promise.all([
    readFile("infra/observability/prometheus.yml", "utf8"),
    readFile("infra/observability/alerts.yml", "utf8"),
    readFile("infra/observability/grafana-dashboard.json", "utf8"),
    readFile("docs/runbooks/oncall-triage.md", "utf8"),
    readFile("docs/runbooks/postmortem-template.md", "utf8"),
  ]);
  for (const svc of ["gateway:4100", "identity:4101", "learning:4102", "community:4103", "tutor:4104"]) {
    assert.ok(promText.includes(svc), `prometheus.yml must scrape ${svc}`);
  }
  assert.ok(alertsText.includes("PolyglotErrorBudgetFastBurn"));
  assert.ok(alertsText.includes("PolyglotErrorBudgetSlowBurn"));
  assert.ok(alertsText.includes("PolyglotDbPoolExhaustion"));
  const dashboard = JSON.parse(dashboardText) as { panels: unknown[] };
  assert.ok(Array.isArray(dashboard.panels) && dashboard.panels.length >= 6);
  assert.ok(runbookText.includes("SEV1") && postmortemText.includes("Root Cause"));

  const slo = await checkSloHealth({ maxErrorRatio: 0.01, maxP99Ms: 1000 });
  assert.equal(slo.ok, true);
  assert.equal(slo.liveOk, true);
  assert.equal(slo.readyOk, true);
  assert.equal(slo.metricsOk, true);

  const bundle = await collectIncidentBundle({
    env: {
      NODE_ENV: "production",
      CACHE_BACKEND: "memory",
      JWT_SIGNING_KEY: "super-secret-value-must-not-leak",
    },
    extra: {
      token: "Bearer abc.def.ghi",
      nestedPassword: "p@ssword!",
      dsn: "postgresql://polyglot:TopSecretPass@postgres:5432/identity",
    },
  });
  const serialized = JSON.stringify(bundle);
  assert.ok(!serialized.includes("super-secret-value-must-not-leak"));
  assert.ok(!serialized.includes("abc.def.ghi"));
  assert.ok(!serialized.includes("p@ssword!"));
  assert.ok(!serialized.includes("TopSecretPass"));
  const directRedact = redactDiagnosticSnapshot({ apiKey: "live-secret", safe: "ok" });
  assert.equal(directRedact.apiKey, "[REDACTED]");
  assert.equal(directRedact.safe, "ok");

  // Validate parse fallback via createTraceContextFromHeaders
  const ctx = createTraceContextFromHeaders({ "x-trace-id": "abcdefabcdefabcdefabcdefabcdefab" });
  assert.equal(ctx.traceId, "abcdefabcdefabcdefabcdefabcdefab");
});
