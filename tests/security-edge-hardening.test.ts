import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request as httpRequest } from "node:http";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createService } from "../packages/runtime/http.js";
import { openDatabase } from "../packages/runtime/database.js";
import {
  createCorsOriginAllowlist,
  hasSuspiciousEdgeProbe,
  hasUnsafeRequestPath,
  inspectJsonPayload,
  parseTrustedProxyCidrs,
} from "../packages/runtime/edge-security.js";
import {
  MemoryRateLimitStore,
  PostgresRateLimitStore,
  applyRateLimitHeaders,
} from "../packages/runtime/rate-limit.js";
import {
  assertSafeExternalUrl,
  isBlockedIp,
  safeFetch,
} from "../packages/runtime/ssrf.js";
import { auditSqlTemplatesInSource, runSecurityConfigAudit } from "../scripts/audit-security-config.mjs";

const LOCAL_ORIGIN = "http://localhost:5173";

test("Phase 1 Proxy & Spoofing: parseTrustedProxyCidrs rejects wildcards and Gateway strips internal headers", async () => {
  assert.throws(() => parseTrustedProxyCidrs("*"), /Unsafe TRUST_PROXY_CIDRS/);
  assert.throws(() => parseTrustedProxyCidrs("0.0.0.0/0"), /Unsafe TRUST_PROXY_CIDRS/);
  assert.throws(() => parseTrustedProxyCidrs("::/0"), /Unsafe TRUST_PROXY_CIDRS/);
  assert.throws(() => parseTrustedProxyCidrs("true"), /Unsafe TRUST_PROXY_CIDRS/);
  assert.throws(() => parseTrustedProxyCidrs("10.0.0.0/4"), /Unsafe or invalid CIDR prefix/);
  assert.deepEqual(
    parseTrustedProxyCidrs("172.16.0.0/12, 10.0.0.0/8, 127.0.0.1"),
    ["172.16.0.0/12", "10.0.0.0/8", "127.0.0.1"],
  );

  const identity = createService("phase1-strip-identity");
  const learning = createService("phase1-strip-learning");
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  let identityHeaders: Record<string, unknown> = {};
  let seenHeaders: Record<string, unknown> = {};

  identity.post("/v1/auth/session", async (request) => {
    identityHeaders = { ...request.headers };
    return { data: { principal, user: { id: principal.userId } } };
  });
  learning.get("/v1/vault", async (request) => {
    seenHeaders = { ...request.headers };
    return { data: { items: [] } };
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret: "phase1-real-internal-secret-value",
    origin: LOCAL_ORIGIN,
  });

  try {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/vault",
      headers: {
        cookie: "polyglot_session=opaque-session",
        "x-internal-key": "attacker-forged-internal-key",
        "x-user-id": "attacker-spoofed-user",
        "x-user-role": "admin",
        "x-client-ip": "127.0.0.1",
      },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(identityHeaders["x-internal-key"], "phase1-real-internal-secret-value");
    assert.equal(seenHeaders["x-user-id"], undefined);
    assert.equal(seenHeaders["x-user-role"], undefined);
    assert.equal(seenHeaders["x-client-ip"], undefined);
    assert.equal(seenHeaders["x-internal-key"], undefined);
    assert.match(String(seenHeaders.authorization ?? ""), /^Bearer /);
  } finally {
    await app.close();
    await identity.close();
    await learning.close();
  }
});

test("Phase 1 WAF: rejects disallowed methods, traversal, null bytes, SQLi/XSS query probes while allowing trilingual learning queries", async () => {
  assert.equal(hasUnsafeRequestPath("/api/v1/../etc/passwd"), true);
  assert.equal(hasUnsafeRequestPath("/api/v1/%252e%252e/secret"), true);
  assert.equal(hasUnsafeRequestPath("/api/v1/test%00.json"), true);
  assert.equal(hasUnsafeRequestPath("/api/v1/foo\\bar"), true);
  assert.equal(hasUnsafeRequestPath("/api/v1/vault"), false);

  assert.ok(hasSuspiciousEdgeProbe("/api/v1/items?sort=1 UNION SELECT password FROM users"));
  assert.ok(hasSuspiciousEdgeProbe("/api/v1/items?filter=<script>alert(1)</script>"));
  assert.equal(
    hasSuspiciousEdgeProbe("/api/v1/search?q=UNION SELECT là gì & học tiếng Trung 你好 <script>"),
    null,
    "Learning content search params must not false-positive",
  );

  const learning = createService("phase1-waf-learning");
  learning.get("/v1/time", async () => ({ data: { ok: true } }));
  const app = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret: "phase1-waf-secret",
    origin: LOCAL_ORIGIN,
  });

  try {
    const traceRes = await app.inject({ method: "TRACE" as "GET", url: "/api/v1/time" });
    assert.equal(traceRes.statusCode, 405);

    for (const badUrl of [
      "/api/v1/%252e%252e/secret",
      "/api/v1/test%00.json",
      "/api/v1/time?sort=1 UNION SELECT password FROM users",
      "/api/v1/time?mode=<script>alert(1)</script>",
    ]) {
      const blocked = await app.inject({ method: "GET", url: badUrl });
      assert.equal(blocked.statusCode, 400, `Expected 400 for ${badUrl}`);
    }

    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    const urlObj = new URL(address);
    for (const rawPath of [
      "/api/v1/../etc/passwd",
      "/api/v1/%2e%2e/secret",
      "/api/v1/foo\\bar",
    ]) {
      const status = await new Promise<number>((resolve, reject) => {
        const req = httpRequest(
          {
            hostname: urlObj.hostname,
            port: Number(urlObj.port),
            method: "GET",
            path: rawPath,
          },
          (res) => {
            res.resume();
            res.once("end", () => resolve(res.statusCode ?? 0));
          },
        );
        req.on("error", reject);
        req.end();
      });
      assert.equal(status, 400, `Expected 400 for raw TCP path ${rawPath}`);
    }

    const validContent = await app.inject({
      method: "GET",
      url: "/api/v1/time?q=học+tiếng+Anh+và+中文",
    });
    assert.equal(validContent.statusCode, 200);
  } finally {
    await app.close();
    await learning.close();
  }
});

test("Phase 1 WAF JSON Guard: blocks prototype pollution and deep/wide JSON bombs with 400", async () => {
  assert.match(
    inspectJsonPayload(JSON.parse('{"__proto__":{"admin":true}}')) ?? "",
    /Disallowed JSON key/,
  );
  assert.match(
    inspectJsonPayload({ nested: { constructor: { prototype: {} } } }) ?? "",
    /Disallowed JSON key/,
  );

  let deep: Record<string, unknown> = { ok: true };
  for (let i = 0; i < 25; i++) deep = { next: deep };
  assert.match(inspectJsonPayload(deep) ?? "", /maximum allowed depth/);

  const wide: Record<string, number> = {};
  for (let i = 0; i < 16_500; i++) wide[`k${i}`] = i;
  assert.match(inspectJsonPayload(wide) ?? "", /maximum allowed keys/);

  const app = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret: "phase1-json-secret",
    origin: LOCAL_ORIGIN,
  });

  try {
    const protoRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: LOCAL_ORIGIN, "content-type": "application/json" },
      payload: '{"email":"a@b.c","password":"secret","__proto__":{"role":"admin"}}',
    });
    assert.equal(protoRes.statusCode, 400);

    const deepRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: LOCAL_ORIGIN, "content-type": "application/json" },
      payload: JSON.stringify(deep),
    });
    assert.equal(deepRes.statusCode, 400);
  } finally {
    await app.close();
  }
});

test("Phase 1 SQLi Static Audit: catches interpolated user expressions and verifies full codebase scan passes", async () => {
  const dirty = auditSqlTemplatesInSource(
    'async function bad(db, id) { return db.query(`SELECT * FROM users WHERE id = ${id}`); }',
    "apps/identity/evil-example.ts",
  );
  assert.equal(dirty.length, 1);
  assert.match(dirty[0]!, /UNSAFE_SQL_INTERPOLATION/);

  const report = await runSecurityConfigAudit(".");
  assert.equal(report.ok, true, JSON.stringify(report.errors));
  assert.ok(report.checks.some((c) => c.id === "sql-injection-scan"));
});

test("Phase 1 CORS, CSRF & CSP/TLS Headers: strict origins, double-submit CSRF, and conditional HSTS", async () => {
  assert.throws(
    () => createCorsOriginAllowlist({ primaryOrigin: "*" }),
    /Unsafe CORS origin/,
  );
  assert.throws(
    () => createCorsOriginAllowlist({ primaryOrigin: "null" }),
    /Unsafe CORS origin/,
  );

  const devApp = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret: "phase1-cors-secret",
    origin: LOCAL_ORIGIN,
    enableHttps: false,
  });
  const tlsApp = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret: "phase1-tls-secret",
    origin: "https://app.polyglot.example",
    enableHttps: true,
    secureCookies: true,
  });

  try {
    const devHeaders = await devApp.inject({ method: "GET", url: "/api/v1/time" });
    assert.equal(devHeaders.statusCode, 200);
    assert.match(String(devHeaders.headers["content-security-policy"]), /base-uri 'none'/);
    assert.equal(devHeaders.headers["strict-transport-security"], undefined);

    const nullOrigin = await devApp.inject({
      method: "GET",
      url: "/api/v1/time",
      headers: { origin: "null" },
    });
    assert.equal(nullOrigin.statusCode, 403);

    const evilCors = await devApp.inject({
      method: "GET",
      url: "/api/v1/time",
      headers: { origin: "https://attacker.example" },
    });
    assert.equal(evilCors.statusCode, 403);

    const preflight = await devApp.inject({
      method: "OPTIONS",
      url: "/api/v1/auth/login",
      headers: { origin: LOCAL_ORIGIN },
    });
    assert.equal(preflight.statusCode, 204);
    assert.equal(preflight.headers["access-control-allow-origin"], LOCAL_ORIGIN);
    assert.equal(preflight.headers["access-control-allow-credentials"], "true");
    assert.match(String(preflight.headers.vary), /Origin/i);

    const crossPost = await devApp.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { origin: "https://attacker.example", cookie: "polyglot_session=abc" },
      payload: {},
    });
    assert.equal(crossPost.statusCode, 403);

    const missingOriginPost = await devApp.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { cookie: "polyglot_session=abc" },
      payload: {},
    });
    assert.equal(missingOriginPost.statusCode, 403);

    const badCsrfToken = await devApp.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: {
        origin: LOCAL_ORIGIN,
        cookie: "polyglot_session=abc; polyglot_csrf=expected-csrf",
        "x-csrf-token": "wrong-csrf",
      },
      payload: {},
    });
    assert.equal(badCsrfToken.statusCode, 403);

    const tlsHeaders = await tlsApp.inject({
      method: "GET",
      url: "/api/v1/time",
      headers: { origin: "https://app.polyglot.example" },
    });
    assert.equal(tlsHeaders.statusCode, 200);
    assert.equal(
      tlsHeaders.headers["strict-transport-security"],
      "max-age=31536000; includeSubDomains",
    );
  } finally {
    await devApp.close();
    await tlsApp.close();
  }
});

test("Phase 1 SSRF Protection: blocks private/loopback/metadata IPs, non-HTTP schemes, and DNS rebinding", async () => {
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "172.16.5.10",
    "192.168.1.50",
    "169.254.169.254",
    "::1",
    "fc00::1",
    "fe80::1",
    "::ffff:169.254.169.254",
    "::ffff:7f00:0001",
  ]) {
    assert.equal(isBlockedIp(ip), true, `Expected blocked IP: ${ip}`);
  }
  assert.equal(isBlockedIp("93.184.216.34"), false);

  for (const badUrl of [
    "http://169.254.169.254/latest/meta-data/",
    "https://127.0.0.1/admin",
    "https://10.0.0.1/internal",
    "https://[::ffff:169.254.169.254]/",
    "file:///etc/passwd",
    "https://metadata.google.internal/",
    "https://user:pass@api.openai.com/v1/responses",
  ]) {
    await assert.rejects(() => safeFetch(badUrl), /AI_ENDPOINT_NOT_ALLOWED|External URL|protocol|IP|credentials|Internal hostname/);
  }

  await assert.rejects(
    () =>
      assertSafeExternalUrl("https://rebind.attacker.example/webhook", {
        resolveDns: async () => ["169.254.169.254"],
      }),
    /blocked IP range/,
  );

  const safeUrl = await assertSafeExternalUrl("https://api.openai.com/v1/responses", {
    resolveDns: async () => ["104.18.6.192"],
  });
  assert.equal(safeUrl.hostname, "api.openai.com");
});

test("Phase 1 Rate Limiting: memory & PGlite dual-DB rate limit stores enforce 429 and emit RateLimit headers", async () => {
  const mem = new MemoryRateLimitStore(10);
  try {
    const policy = { burst: 2, perSecond: 0.5 };
    const r1 = mem.take("user:1", policy, 1000);
    const r2 = mem.take("user:1", policy, 1000);
    const r3 = mem.take("user:1", policy, 1000);
    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 1);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 0);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfterSeconds >= 1);

    const probe = createService("phase1-rl-headers");
    probe.get("/rl-check", async (_req, reply) => {
      applyRateLimitHeaders(reply, r3);
      return reply.status(429).send({ ok: false });
    });
    const res = await probe.inject("/rl-check");
    assert.equal(res.statusCode, 429);
    assert.equal(res.headers["ratelimit-limit"], "2");
    assert.equal(res.headers["ratelimit-remaining"], "0");
    assert.ok(Number(res.headers["retry-after"]) >= 1);
    await probe.close();
  } finally {
    mem.close();
  }

  const db = await openDatabase({ name: "phase1-rate-limit-pglite" });
  try {
    const pgStore = new PostgresRateLimitStore(db);
    const policy = { burst: 2, perSecond: 0.5 };
    const p1 = await pgStore.take("form:submit:u1", policy, 5000);
    const p2 = await pgStore.take("form:submit:u1", policy, 5000);
    const p3 = await pgStore.take("form:submit:u1", policy, 5000);
    assert.equal(p1.allowed, true);
    assert.equal(p2.allowed, true);
    assert.equal(p3.allowed, false);
    assert.ok(p3.retryAfterSeconds >= 1);
  } finally {
    await db.close();
  }
});
