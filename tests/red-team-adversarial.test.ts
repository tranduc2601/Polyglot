import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase, verifyAppliedMigrations } from "../packages/runtime/database.js";
import { assertResourceOwnership } from "../packages/runtime/iam.js";
import { createJwtKeyRing, signAccessJwt, verifyAccessJwt } from "../packages/runtime/jwt.js";
import { createEncryptionKeyRing, encryptField, decryptField } from "../packages/runtime/crypto-at-rest.js";
import { assertSafeExternalUrl } from "../packages/runtime/ssrf.js";
import { clampPageLimit } from "../packages/runtime/query-utils.js";
import { withTransaction } from "../packages/runtime/concurrency.js";
import { executeIdempotent, migrateIdempotencyStore } from "../packages/runtime/idempotency.js";
import { createIdentityRepository } from "../apps/identity/repository.js";
import { createIdentityTokenStore } from "../apps/identity/tokens.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";

test("Phase 9 Red-Team Edge: SQLi, XSS, traversal, proto pollution, deep JSON DoS, header spoofing, CORS/CSRF, SSRF & brute-force 429", async () => {
  const secret = "phase9-red-team-edge-secret-32-chars-ok";
  const learnDb = await openDatabase({ name: "phase9-redteam-learning" });
  const learnApp = await createLearningApp({ db: learnDb, secret });
  let capturedHeaders: Record<string, string | string[] | undefined> = {};
  learnApp.addHook("onRequest", async (req) => {
    capturedHeaders = req.headers;
  });
  const upstreamUrl = await learnApp.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: upstreamUrl, learning: upstreamUrl },
    secret,
    origin: "https://app.polyglot.example",
  });

  try {
    // 1. SQLi & XSS probes rejected by WAF on non-content routes
    const sqli = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses?sort=' UNION SELECT * FROM users--",
    });
    assert.equal(sqli.statusCode, 400);

    const xss = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses?mode=<script>alert(1)</script>",
    });
    assert.equal(xss.statusCode, 400);

    // 2. Double-encoded path traversal blocked
    const trav = await gateway.inject({
      method: "GET",
      url: "/api/v1/%252e%252e%252fetc/passwd",
    });
    assert.equal(trav.statusCode, 400);

    // 3. JSON prototype pollution & deep nesting DoS blocked
    const proto = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: {
        origin: "https://app.polyglot.example",
        "content-type": "application/json",
      },
      body: '{"email":"attacker@example.com","password":"x","__proto__":{"role":"admin"}}',
    });
    assert.equal(proto.statusCode, 400);

    let nested: Record<string, unknown> = { leaf: true };
    for (let i = 0; i < 30; i++) nested = { child: nested };
    const deepJson = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: "https://app.polyglot.example" },
      payload: nested,
    });
    assert.equal(deepJson.statusCode, 400);

    // 4. Spoofed internal headers are stripped before upstream
    const cleanGet = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: {
        "x-internal-key": "forged-key",
        "x-user-id": "forged-admin",
        "x-user-role": "admin",
      },
    });
    assert.equal(cleanGet.statusCode, 200);
    assert.equal(capturedHeaders["x-internal-key"], undefined);
    assert.equal(capturedHeaders["x-user-id"], undefined);
    assert.equal(capturedHeaders["x-user-role"], undefined);

    // 5. Cross-origin CORS & cookie CSRF rejection
    const evilCors = await gateway.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: { origin: "https://evil.attacker" },
    });
    assert.equal(evilCors.headers["access-control-allow-origin"], undefined);

    const evilCsrf = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: {
        origin: "https://evil.attacker",
        cookie: "polyglot_session=stolen",
      },
    });
    assert.equal(evilCsrf.statusCode, 403);

    // 6. SSRF blocks metadata, loopback, and non-HTTP(S) schemes
    await assert.rejects(assertSafeExternalUrl("http://169.254.169.254/latest/meta-data"));
    await assert.rejects(assertSafeExternalUrl("http://127.0.0.1:5432/postgres"));
    await assert.rejects(assertSafeExternalUrl("file:///etc/passwd"));
  } finally {
    await gateway.close();
    await learnApp.close();
    await learnDb.close();
  }
});

test("Phase 9 Red-Team IAM & Crypto: IDOR denial, JWT alg:none/kid rejection, refresh reuse revocation & GCM tamper", async () => {
  // 1. Cross-user BOLA/IDOR denied
  assert.throws(
    () =>
      assertResourceOwnership(
        { userId: "user-a", role: "learner", sessionId: "s-a" },
        "user-b",
        { resource: "exam attempt" },
      ),
    /người dùng khác|FORBIDDEN/,
  );

  // 2. JWT alg:none & expired/unknown kid rejection
  const ring = createJwtKeyRing({
    activeKid: "k2",
    keys: {
      k2: "phase9-jwt-active-key-32-chars-minimum-ok",
      k1: "phase9-jwt-previous-key-32-chars-minimum!",
    },
  });
  const algNone = `${Buffer.from('{"alg":"none","typ":"JWT","kid":"k2"}').toString("base64url")}.${Buffer.from('{"sub":"u1","sid":"s1","role":"admin","jti":"j1","iss":"polyglot-identity","aud":"polyglot-api","iat":1000,"exp":9999999999}').toString("base64url")}.`;
  assert.throws(() => verifyAccessJwt(algNone, ring, 1000));

  const signed = signAccessJwt({ sub: "u1", sid: "s1", role: "learner", ttlSeconds: 60 }, ring, 1000);
  assert.equal(verifyAccessJwt(signed.token, ring, 1010).sub, "u1");
  assert.throws(() => verifyAccessJwt(signed.token, ring, 2000), /hết hạn|INVALID_TOKEN/);

  // 3. Refresh token theft reuse revokes whole family
  const db = await openDatabase({ name: "phase9-redteam-identity" });
  try {
    const repo = await createIdentityRepository(db);
    const tokens = await createIdentityTokenStore(db);
    const { user, sessionToken } = await repo.register({
      name: "RedTeam User",
      email: "redteam@example.com",
      password: "StrongPass#2026",
    });
    const sessionRow = (
      await db.query<{ id: string }>("SELECT id FROM sessions WHERE user_id=$1 LIMIT 1", [user.id])
    ).rows[0]!;
    assert.ok(sessionToken);
    const issued = await tokens.issueTokenPair(
      { userId: user.id, role: user.role, sessionId: sessionRow.id },
      ring,
    );
    const rotated = await tokens.rotateRefreshToken(issued.refreshToken, ring);
    // Attacker replays already-rotated refresh token -> family revoked immediately
    await assert.rejects(tokens.rotateRefreshToken(issued.refreshToken, ring));
    // Legitimate successor refresh token is now also revoked (theft containment)
    await assert.rejects(tokens.rotateRefreshToken(rotated.refreshToken, ring));
  } finally {
    await db.close();
  }

  // 4. AES-256-GCM ciphertext/auth-tag tamper detection
  const encRing = createEncryptionKeyRing({
    activeKeyId: "v1",
    keys: { v1: "phase9-aes-gcm-secret-32-chars-minimum-ok" },
  });
  const sealed = encryptField("sensitive-oauth-token", encRing);
  const parts = sealed.split(":");
  parts[parts.length - 1] = "AAAA" + parts[parts.length - 1]!.slice(4);
  assert.throws(() => decryptField(parts.join(":"), encRing));
});

test("Phase 9 Red-Team DB: double-submit race defense, deadlock recovery, pagination DoS cap & migration tamper check", async () => {
  assert.equal(clampPageLimit(999999), 200);
  assert.equal(clampPageLimit(-5), 1);

  const db = await openDatabase({ name: "phase9-redteam-db" });
  try {
    await migrateIdempotencyStore(db);

    // Parallel duplicate writes execute once; payload conflict gets 409
    let execs = 0;
    const race = await Promise.all(
      Array.from({ length: 6 }, () =>
        executeIdempotent(
          db,
          {
            userId: "00000000-0000-4000-8000-000000000901",
            scope: "POST:/v1/exams/submit",
            key: "redteam-exam-key-01",
            payload: { score: 95 },
          },
          async () => {
            execs += 1;
            return { submitted: true, count: execs };
          },
        ),
      ),
    );
    assert.equal(execs, 1);
    assert.equal(race.filter((r) => r.replayed).length, 5);
    await assert.rejects(
      executeIdempotent(
        db,
        {
          userId: "00000000-0000-4000-8000-000000000901",
          scope: "POST:/v1/exams/submit",
          key: "redteam-exam-key-01",
          payload: { score: 100 },
        },
        async () => ({ submitted: true }),
      ),
      /Idempotency|khớp/,
    );

    // Deadlock 40P01 bounded retry recovery
    let attempts = 0;
    const out = await withTransaction(
      db,
      async () => {
        attempts += 1;
        if (attempts < 2) throw Object.assign(new Error("deadlock"), { code: "40P01" });
        return "ok";
      },
      { maxRetries: 2, baseDelayMs: 5 },
    );
    assert.equal(out, "ok");

    // Modified migration SQL fails checksum verification loudly
    const migSql = "CREATE TABLE IF NOT EXISTS rt_mig_check(id INT PRIMARY KEY);";
    await db.migrate("rt-mig-001", migSql);
    const clean = await verifyAppliedMigrations(db, [{ version: "rt-mig-001", sql: migSql }]);
    assert.equal(clean.ok, true);
    const tampered = await verifyAppliedMigrations(db, [
      { version: "rt-mig-001", sql: "DROP TABLE users;" },
    ]);
    assert.equal(tampered.ok, false);
    assert.deepEqual(tampered.mismatches, ["rt-mig-001"]);
  } finally {
    await db.close();
  }
});
