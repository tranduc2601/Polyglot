import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";
import {
  checkPassword,
  getScryptConcurrencyLimit,
  getScryptLimiterStats,
  hashPassword,
  signAssertion,
} from "../packages/runtime/security.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";

test("perf-auth: single-hop/single-query auth parity and immediate revocation on logout, disable, and role downgrade", async () => {
  const secret = "perf-q02-test-secret-minimum-32-bytes-ok!!";
  const origin = "http://localhost:5173";
  const idDb = await openDatabase({ name: "perf-q02-id" });
  const learnDb = await openDatabase({ name: "perf-q02-learn" });

  let idDbQueries = 0;
  const origQuery = idDb.query.bind(idDb);
  idDb.query = (async <T>(sql: string, params?: unknown[]) => {
    idDbQueries++;
    return origQuery<T>(sql, params);
  }) as typeof idDb.query;

  const idApp = await createIdentityApp({ db: idDb, secret });
  let sessionHits = 0;
  let assertionHits = 0;
  idApp.addHook("onRequest", async (req) => {
    if (req.url.startsWith("/v1/auth/session")) sessionHits++;
    if (req.url.startsWith("/v1/auth/assertion")) assertionHits++;
  });

  const idUrl = await idApp.listen({ host: "127.0.0.1", port: 0 });
  const learnApp = await createLearningApp({
    db: learnDb,
    secret,
    services: { identity: idUrl },
  });
  const learnUrl = await learnApp.listen({ host: "127.0.0.1", port: 0 });
  const gateway = createGatewayApp({
    services: { identity: idUrl, learning: learnUrl },
    secret,
    origin,
    internalMetricsAuth: false,
  });

  try {
    const registerUser = async (email: string) => {
      const res = await gateway.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        headers: { "content-type": "application/json", origin },
        payload: {
          name: "Perf Test User",
          email,
          password: "StrongPassword#2026!",
          uiLocale: "en",
          dateOfBirth: "1999-05-15",
        },
      });
      assert.equal(res.statusCode, 201);
      const rawCookies = res.headers["set-cookie"];
      const list = Array.isArray(rawCookies)
        ? rawCookies
        : rawCookies
          ? [String(rawCookies)]
          : [];
      const cookie = list.map((c) => c.split(";")[0]).join("; ");
      const sessionCookie = list
        .find((c) => c.startsWith("polyglot_session="))
        ?.split(";")[0]
        ?.slice("polyglot_session=".length);
      assert.ok(sessionCookie);
      return { user: res.json().data.user as { id: string; email: string }, cookie, sessionCookie };
    };

    const user1 = await registerUser("q02-user1@example.com");

    idDbQueries = 0;
    sessionHits = 0;
    assertionHits = 0;
    for (let i = 0; i < 5; i++) {
      const res = await gateway.inject({
        method: "GET",
        url: "/api/v1/courses",
        headers: { cookie: user1.cookie },
      });
      assert.equal(res.statusCode, 200);
    }
    assert.equal(sessionHits, 5);
    assert.equal(assertionHits, 0);
    assert.equal(idDbQueries, 5);

    idDbQueries = 0;
    sessionHits = 0;
    assertionHits = 0;
    for (let i = 0; i < 5; i++) {
      const res = await gateway.inject({
        method: "GET",
        url: "/api/v1/me",
        headers: { cookie: user1.cookie },
      });
      assert.equal(res.statusCode, 200);
      assert.equal(res.json().data.email, "q02-user1@example.com");
    }
    assert.equal(sessionHits, 5);
    assert.equal(assertionHits, 0);
    assert.equal(idDbQueries, 5);

    const inspected = await idApp.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: user1.sessionCookie },
    });
    assert.equal(inspected.statusCode, 200);
    const { principal, sessionProof } = inspected.json().data;
    assert.ok(sessionProof && typeof sessionProof.jti === "string");

    const capturedHeaders = {
      authorization: `Bearer ${signAssertion(principal, secret, undefined, { sessionProof })}`,
    };
    assertionHits = 0;
    const firstDirect = await learnApp.inject({
      method: "GET",
      url: "/v1/enrollments",
      headers: capturedHeaders,
    });
    assert.equal(firstDirect.statusCode, 200);
    assert.equal(assertionHits, 0);

    const logoutRes = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { cookie: user1.cookie, origin },
    });
    assert.equal(logoutRes.statusCode, 200);

    const replayedAfterLogout = await learnApp.inject({
      method: "GET",
      url: "/v1/enrollments",
      headers: capturedHeaders,
    });
    assert.equal(replayedAfterLogout.statusCode, 401);
    assert.equal(assertionHits, 1);

    const gatewayAfterLogout = await gateway.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { cookie: user1.cookie },
    });
    assert.equal(gatewayAfterLogout.statusCode, 401);

    const user2 = await registerUser("q02-user2@example.com");
    assert.equal(
      (
        await gateway.inject({
          method: "GET",
          url: "/api/v1/me",
          headers: { cookie: user2.cookie },
        })
      ).statusCode,
      200,
    );
    await origQuery("UPDATE users SET status='disabled' WHERE id=$1", [user2.user.id]);
    assert.equal(
      (
        await gateway.inject({
          method: "GET",
          url: "/api/v1/me",
          headers: { cookie: user2.cookie },
        })
      ).statusCode,
      401,
    );

    const user3 = await registerUser("q02-user3@example.com");
    await origQuery("UPDATE users SET role='admin' WHERE id=$1", [user3.user.id]);
    assert.equal(
      (
        await gateway.inject({
          method: "GET",
          url: "/api/v1/admin/accounts",
          headers: { cookie: user3.cookie },
        })
      ).statusCode,
      200,
    );
    await origQuery("UPDATE users SET role='learner' WHERE id=$1", [user3.user.id]);
    assert.equal(
      (
        await gateway.inject({
          method: "GET",
          url: "/api/v1/admin/accounts",
          headers: { cookie: user3.cookie },
        })
      ).statusCode,
      403,
    );
  } finally {
    await gateway.close();
    await learnApp.close();
    await idApp.close();
    await learnDb.close();
    await idDb.close();
  }
});

test("perf-scrypt: concurrent scrypt burst obeys FIFO semaphore without starving parallel async FS I/O", async () => {
  const poolSize = Number(process.env.UV_THREADPOOL_SIZE) || 4;
  const expectedLimit = Math.max(2, Math.min(3, poolSize - 1));
  assert.equal(getScryptConcurrencyLimit(), expectedLimit);

  let peakActive = 0;
  let peakQueued = 0;
  const sampler = setInterval(() => {
    const s = getScryptLimiterStats();
    if (s.active > peakActive) peakActive = s.active;
    if (s.queued > peakQueued) peakQueued = s.queued;
  }, 2);

  const pkgPath = resolve("package.json");
  const fsLatencies: number[] = [];
  const wallStart = performance.now();
  let hashes: string[] = [];
  try {
    const scryptTasks = Array.from({ length: 8 }, (_, idx) =>
      hashPassword(`SemaphoreBurst#${idx}-2026!`),
    );
    const immediateStats = getScryptLimiterStats();
    if (immediateStats.active > peakActive) peakActive = immediateStats.active;
    if (immediateStats.queued > peakQueued) peakQueued = immediateStats.queued;

    const fsTasks = Array.from({ length: 12 }, async () => {
      const t0 = performance.now();
      const raw = await readFile(pkgPath, "utf8");
      assert.ok(raw.includes("polyglot-platform"));
      fsLatencies.push(performance.now() - t0);
    });

    const [resolvedHashes] = await Promise.all([
      Promise.all(scryptTasks),
      Promise.all(fsTasks),
    ]);
    hashes = resolvedHashes;
  } finally {
    clearInterval(sampler);
  }
  const totalBurstMs = performance.now() - wallStart;

  assert.ok(peakActive <= expectedLimit, `peakActive ${peakActive} exceeded limit ${expectedLimit}`);
  assert.ok(peakQueued >= 1, `expected queueing under 8-way burst, got peakQueued=${peakQueued}`);
  assert.deepEqual(getScryptLimiterStats(), { active: 0, queued: 0, limit: expectedLimit });

  for (let i = 0; i < hashes.length; i++) {
    assert.ok(hashes[i]!.startsWith("scrypt$32768$8$1$"));
    assert.equal(await checkPassword(`SemaphoreBurst#${i}-2026!`, hashes[i]!), true);
  }

  const sortedFs = [...fsLatencies].sort((a, b) => a - b);
  const fsP95 = sortedFs[Math.min(sortedFs.length - 1, Math.ceil(sortedFs.length * 0.95) - 1)]!;
  assert.ok(
    fsP95 < totalBurstMs * 0.75,
    `parallel FS p95 (${fsP95.toFixed(2)}ms) should stay well below full scrypt burst (${totalBurstMs.toFixed(2)}ms)`,
  );
});
