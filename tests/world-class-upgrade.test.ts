import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { gatewayGroup } from "../apps/gateway/shield.js";
import { sanitizeVaultMarkdown } from "../apps/learning/vault.js";
import {
  assertLocalOllamaUrl,
  sanitizeTutorPayloadForExternalAi,
} from "../apps/tutor/ai-security.js";
import { ollamaProvider } from "../apps/tutor/providers.js";
import { FairScheduler } from "../apps/tutor/scheduler.js";
import { api, clearApiReadCache } from "../apps/web/src/api.js";
import { AppErrorBoundary } from "../apps/web/src/error-boundary.js";
import {
  EN_INTRODUCTIONS_QUESTIONS,
  FOUNDATION_STUDY_NOTES,
  normalizeAnswer,
} from "../packages/contracts/starter-snippets.js";
import { hasMigration, openDatabase } from "../packages/runtime/database.js";
import { runSecurityConfigAudit } from "../scripts/audit-security-config.mjs";
import { runCiGuardrails } from "../scripts/ci-guardrails.mjs";

test("Wave 1: Vault exam sanitization strips model exemplars & local paths", () => {
  const raw = [
    "# Reading Test 1",
    "Read carefully at D:\\Desktop\\secret\\exam.md.",
    "## Section 5: Model Answer",
    "Correct answer is B because...",
    "## Band 9 Exemplar Response",
    "In modern society...",
  ].join("\n");
  const clean = sanitizeVaultMarkdown(raw, "exam-testbank");
  assert.match(clean, /Reading Test 1/);
  assert.match(clean, /\[redacted-path\]/);
  assert.doesNotMatch(clean, /Desktop\\secret/i);
  assert.doesNotMatch(clean, /Correct answer is B/i);
  assert.doesNotMatch(clean, /In modern society/i);
});

test("Wave 1: AI security scrubs PII & secrets and blocks non-loopback Ollama SSRF", () => {
  const sanitized = sanitizeTutorPayloadForExternalAi({
    email: "user@example.com",
    password: "secret-password",
    question: "Reach me at learner@polyglot.edu or +84 912 345 678 sk-abcdef1234567890abcdef",
  }) as Record<string, unknown>;
  assert.equal("email" in sanitized, false);
  assert.equal("password" in sanitized, false);
  const q = String(sanitized.question);
  assert.match(q, /\[redacted-email\]/);
  assert.match(q, /\[redacted-phone\]/);
  assert.match(q, /\[redacted-secret\]/);

  assert.throws(
    () => assertLocalOllamaUrl("https://evil.example.com:11434"),
    /AI_ENDPOINT_NOT_ALLOWED|loopback/i,
  );
  assert.throws(
    () => ollamaProvider({ url: "http://169.254.169.254", model: "qwen2.5" }),
    /AI_ENDPOINT_NOT_ALLOWED|loopback/i,
  );
  assert.equal(assertLocalOllamaUrl("http://127.0.0.1:11434").hostname, "127.0.0.1");
});

test("Wave 1: gatewayGroup isolates lessons/search under heavy throttling bucket", () => {
  assert.equal(gatewayGroup("/api/v1/lessons/search?q=grammar"), "heavy");
  assert.equal(gatewayGroup("/api/v1/auth/login"), "auth");
  assert.equal(gatewayGroup("/api/v1/tutor/chat"), "ai");
});

test("Wave 2: hasMigration caches verified schema_migrations hits cleanly", async () => {
  const db = await openDatabase({ name: "wave2-has-migration-test" });
  try {
    await db.migrate("wave2-mig-v1", "CREATE TABLE IF NOT EXISTS w2_probe (id INT PRIMARY KEY);");
    assert.equal(await hasMigration(db, "missing-mig-v1"), false);
    assert.equal(await hasMigration(db, "wave2-mig-v1"), true);

    let queries = 0;
    const origQuery = db.query.bind(db);
    (db as unknown as { query: typeof db.query }).query = (async (sql: string, params?: unknown[]) => {
      queries += 1;
      return origQuery(sql, params);
    }) as typeof db.query;

    assert.equal(await hasMigration(db, "wave2-mig-v1"), true);
    assert.equal(queries, 0, "Cached migration presence should avoid repeat schema_migrations probes");
  } finally {
    await db.close();
  }
});

test("Wave 3: FairScheduler holds active capacity until settled & releases cleanly without double-release", async () => {
  const scheduler = new FairScheduler(1, 4);
  const ac = new AbortController();
  let releaseHold!: () => void;
  const held = new Promise<void>((r) => {
    releaseHold = r;
  });

  let startedHold!: () => void;
  const holdStarted = new Promise<void>((r) => {
    startedHold = r;
  });
  const p1 = scheduler.run(
    "user-1",
    async () => {
      startedHold();
      await held;
      return "first";
    },
    { signal: ac.signal },
  );

  await holdStarted;
  ac.abort();
  await assert.rejects(p1, { code: "HELP_DEADLINE" });

  assert.equal(scheduler.stats().active, 1);
  releaseHold();
  await new Promise((r) => setImmediate(r));

  // Once settled, slot & account ownership are cleanly released without double-decrement
  assert.equal(scheduler.stats().active, 0);
  assert.equal(await scheduler.run("user-1", async () => "second"), "second");
  await new Promise((r) => setImmediate(r));
  assert.equal(scheduler.stats().active, 0);
});

test("Wave 3: starter-snippets decouples community/tutor from learning/content.ts", () => {
  assert.ok(EN_INTRODUCTIONS_QUESTIONS.length >= 3);
  assert.ok(FOUNDATION_STUDY_NOTES.en.length > 50);
  assert.equal(normalizeAnswer("  Hello World! "), "hello world");

  for (const rel of [
    "apps/community/repository.ts",
    "apps/community/questions.ts",
    "apps/tutor/library.ts",
  ]) {
    const src = readFileSync(resolve(rel), "utf8");
    assert.equal(
      /^(?!\s*import\s+type\b).*?\bfrom\s+["'][^"']*learning\/content(?:\.js|\.ts)?["']/m.test(src),
      false,
      `${rel} must not value-import learning/content`,
    );
  }
});

test("Wave 4: AppErrorBoundary exported cleanly & api() caches read-only catalogs and invalidates on write", async () => {
  assert.equal(typeof AppErrorBoundary, "function");

  const docDesc = Object.getOwnPropertyDescriptor(globalThis, "document");
  const fetchBefore = globalThis.fetch;
  let lang = "en";
  let fetchCount = 0;

  clearApiReadCache();
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      documentElement: {
        get lang() {
          return lang;
        },
      },
    },
  });
  globalThis.fetch = async () => {
    fetchCount += 1;
    return new Response(JSON.stringify({ data: { n: fetchCount } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const r1 = await api<{ n: number }>("/courses");
    const r2 = await api<{ n: number }>("/courses");
    assert.equal(r1.n, 1);
    assert.equal(r2.n, 1, "Sequential GET /courses within TTL uses cache");
    assert.equal(fetchCount, 1);

    // Language switch uses a separate cache key
    lang = "vi";
    const r3 = await api<{ n: number }>("/courses");
    assert.equal(r3.n, 2);
    assert.equal(fetchCount, 2);

    // Mutation invalidates cache
    await api("/enrollments", "POST", { courseId: "en-a1" });
    const r4 = await api<{ n: number }>("/courses");
    assert.equal(r4.n, 4);
  } finally {
    clearApiReadCache();
    globalThis.fetch = fetchBefore;
    if (docDesc) Object.defineProperty(globalThis, "document", docDesc);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("Wave 5: CI guardrails and security config audit pass on clean workspace", async () => {
  const guardrails = await runCiGuardrails(".");
  assert.equal(guardrails.ok, true, `Guardrails failed: ${guardrails.errors.join("; ")}`);
  const secAudit = await runSecurityConfigAudit(".");
  assert.equal(secAudit.ok, true, `Security audit failed: ${secAudit.errors.join("; ")}`);
});
