import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request as httpRequest } from "node:http";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";
import {
  AppError,
  checkPassword,
  constantTimeEqual,
  hashPassword,
  signAssertion,
} from "../packages/runtime/security.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { registerRoomCaptions } from "../apps/tutor/room-captions.js";
import { createLibrary } from "../apps/tutor/library.js";
import { lessons, courses } from "../apps/learning/content.js";
import { diagnosticBank } from "../apps/learning/diagnostic.js";
import {
  createVaultStore,
  registerVaultRoutes,
  sanitizeVaultMarkdown,
} from "../apps/learning/vault.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createCommunityRepository } from "../apps/community/repository.js";
import { freezeRoomSafety } from "../apps/community/safety.js";
import { matchmakingCooldown } from "../apps/community/anti-churn.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";

const ORIGIN = "http://localhost:5173";

test("SEC-01 & BE-15: gateway rejects path traversal before routing and checks origin before rate limit", async () => {
  const secret = "wave01-sec01-gateway-secret-32chars";
  const identity = createService("wave01-sec01-identity");
  let downstreamHits = 0;
  identity.post("/v1/auth/logout", async () => {
    downstreamHits++;
    return { data: { loggedOut: true } };
  });
  identity.post("/v1/auth/session", async () => {
    downstreamHits++;
    return { data: {} };
  });
  identity.post("/v1/auth/login", async () => {
    downstreamHits++;
    return {
      data: {
        user: {
          id: "00000000-0000-4000-8000-000000000001",
          email: "u@example.invalid",
          name: "User",
          role: "learner",
        },
        sessionToken: "sec01-session-token",
      },
    };
  });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: ORIGIN,
  });
  try {
    const gatewayAddr = await app.listen({ port: 0, host: "127.0.0.1" });
    const gwUrl = new URL(gatewayAddr);
    for (const unsafePath of [
      "/api/v1/courses/../../v1/auth/logout",
      "/api/v1/courses/%2e%2e/auth/session",
      "/api/v1/courses/%5cme",
      "/api/v1/courses//me",
    ]) {
      const wireRes = await new Promise<{ status: number; body: any; xFrame: string | string[] | undefined }>((resolve, reject) => {
        const req = httpRequest(
          {
            hostname: gwUrl.hostname,
            port: gwUrl.port,
            path: unsafePath,
            method: "GET",
          },
          (res) => {
            const chunks: Buffer[] = [];
            res.on("data", (chunk) => chunks.push(chunk));
            res.on("end", () => {
              resolve({
                status: res.statusCode!,
                body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
                xFrame: res.headers["x-frame-options"],
              });
            });
          },
        );
        req.on("error", reject);
        req.end();
      });
      assert.equal(wireRes.status, 400, unsafePath);
      assert.equal(wireRes.body.error.code, "INVALID_INPUT", unsafePath);
      assert.equal(wireRes.xFrame, "DENY");
    }

    for (const unsafeUrl of ["/api/v1/courses/%5cme", "/api/v1/courses//me"]) {
      const res = await app.inject({ method: "GET", url: unsafeUrl });
      assert.equal(res.statusCode, 400, unsafeUrl);
      assert.equal(res.json().error.code, "INVALID_INPUT", unsafeUrl);
      assert.equal(res.headers["x-frame-options"], "DENY");
    }
    assert.equal(downstreamHits, 0);

    // Invalid-origin storm must return 403 and NOT exhaust auth IP bucket for real origin
    for (let i = 0; i < 25; i++) {
      const badOrigin = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        remoteAddress: "198.51.100.10",
        headers: { origin: "https://attacker.invalid" },
        payload: { email: "u@example.invalid", password: "long-enough-pw" },
      });
      assert.equal(badOrigin.statusCode, 403);
      assert.equal(badOrigin.json().error.code, "INVALID_ORIGIN");
    }
    const valid = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      remoteAddress: "198.51.100.10",
      headers: { origin: ORIGIN },
      payload: { email: "u@example.invalid", password: "long-enough-pw" },
    });
    assert.equal(valid.statusCode, 200);
    assert.equal(downstreamHits, 1);
  } finally {
    await app.close();
    await identity.close();
  }
});

test("SEC-03: trusted-proxy gateway isolates identity login lockouts per forwarded client IP and rejects forged x-client-ip", async () => {
  const db = await openDatabase({ name: "wave01-sec03" });
  const secret = "wave01-sec03-identity-secret-32chars";
  const identity = await createIdentityApp({ db, secret });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: ORIGIN,
    trustProxy: true,
  });
  try {
    // User A fails 21 logins from IP 203.0.113.10 targeting victim@example.invalid
    for (let i = 0; i < 21; i++) {
      await identity.inject({
        method: "POST",
        url: "/v1/auth/login",
        headers: {
          "x-client-ip": "203.0.113.10",
          "x-internal-key": secret,
        },
        payload: { email: "victim@example.invalid", password: "wrong-password-123" },
      });
    }
    const locked = await identity.inject({
      method: "POST",
      url: "/v1/auth/login",
      headers: {
        "x-client-ip": "203.0.113.10",
        "x-internal-key": secret,
      },
      payload: { email: "victim@example.invalid", password: "wrong-password-123" },
    });
    assert.equal(locked.statusCode, 429);

    // Legitimate user B on a different forwarded IP through trusted-proxy gateway is NOT locked out!
    const otherUser = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      remoteAddress: "172.18.0.5",
      headers: { origin: ORIGIN, "x-forwarded-for": "198.51.100.99" },
      payload: { email: "victim@example.invalid", password: "wrong-password-123" },
    });
    assert.equal(otherUser.statusCode, 401);

    // Forged x-client-ip WITHOUT valid x-internal-key is ignored (uses socket ip 127.0.0.1)
    const direct = await identity.inject({
      method: "POST",
      url: "/v1/auth/login",
      remoteAddress: "127.0.0.1",
      headers: { "x-client-ip": "203.0.113.10" },
      payload: { email: "victim@example.invalid", password: "wrong-password-123" },
    });
    assert.equal(direct.statusCode, 401);
  } finally {
    await app.close();
    await identity.close();
    await db.close();
  }
});

test("SEC-04: room captions prevent disable-flood global lockout and isolate per-user tombstones", async () => {
  const secret = "wave01-sec04-captions-secret-32chars";
  const app = createService("wave01-captions");
  authorizeRequests(app, secret, async (p) => p);
  const attacker = randomUUID(),
    victim = randomUUID(),
    room = randomUUID();
  registerRoomCaptions(app, {
    secret,
    access: async (p, id) => ({
      id,
      mode: "practice",
      state: "active",
      partnerId: p.userId === attacker ? victim : attacker,
    }),
  });
  const headerFor = (userId: string) => ({
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  });
  try {
    // Victim disables a stale epoch first
    const victimTombstone = randomUUID();
    const res1 = await app.inject({
      method: "PATCH",
      url: `/v1/tutor/rooms/${room}/captions`,
      headers: headerFor(victim),
      payload: { enabled: false, sourceLanguage: "en", epoch: victimTombstone },
    });
    assert.equal(res1.statusCode, 200);

    // Attacker floods 130 distinct disables; should hit 429 at 121st without locking victim
    let saw429 = false;
    for (let i = 0; i < 130; i++) {
      const flood = await app.inject({
        method: "PATCH",
        url: `/v1/tutor/rooms/${room}/captions`,
        headers: headerFor(attacker),
        payload: { enabled: false, sourceLanguage: "en", epoch: randomUUID() },
      });
      if (flood.statusCode === 429) saw429 = true;
    }
    assert.ok(saw429, "Attacker disable flood must hit per-user disable rate limit");

    // Victim can still enable captions normally (no global 15m lockout)
    const victimEnable = await app.inject({
      method: "PATCH",
      url: `/v1/tutor/rooms/${room}/captions`,
      headers: headerFor(victim),
      payload: { enabled: true, sourceLanguage: "en", epoch: randomUUID() },
    });
    assert.equal(victimEnable.statusCode, 200);

    // Victim's revoked epoch tombstone is still enforced (attacker's 64-cap didn't evict victim)
    const resurrect = await app.inject({
      method: "PATCH",
      url: `/v1/tutor/rooms/${room}/captions`,
      headers: headerFor(victim),
      payload: { enabled: true, sourceLanguage: "en", epoch: victimTombstone },
    });
    assert.equal(resurrect.statusCode, 409);
  } finally {
    await app.close();
  }
});

test("SEC-02: gated placement retakes rotate questions, cooldown on 3rd retake, and hide abandoned gated review", async () => {
  const source = lessons.filter((l) => l.unit && l.audioLocale.startsWith("en"));
  const bankA = diagnosticBank(source, "user-1", "user-1");
  const bankB = diagnosticBank(source, "user-1", "user-1:retake:att-1");
  assert.notDeepEqual(
    bankA.questions.map((q) => [q.id, q.options]),
    bankB.questions.map((q) => [q.id, q.options]),
  );

  const db = await openDatabase({ name: "wave01-sec02-gated" });
  const secret = "wave01-sec02-learning-secret-32chars";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    courseCheckpoints: { enabled: true },
    placement: { fourSkills: false },
  });
  try {
    for (const course of courses.filter((c) => c.language === "en"))
      await publishFixtureCurriculum(
        db,
        course.id,
        lessons.filter((l) => l.courseId === course.id),
      );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-c2", goals: [] },
    });

    // Attempt 1 -> abandon
    const att1 = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-c2" },
      })
    ).json().data;
    const aband1 = await app.inject({
      method: "POST",
      url: `/v1/attempts/${att1.id}/abandon`,
      headers,
      payload: {},
    });
    assert.equal(aband1.statusCode, 200);
    assert.equal(aband1.json().data.review, undefined, "Gated abandoned placement must not leak answer key");
    assert.equal(
      (await app.inject({ url: `/v1/attempts/${att1.id}/answer-review`, headers })).statusCode,
      403,
    );

    // Retake #1 -> rotated questions compared to Attempt 1
    const att2 = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-c2", retakeOf: att1.id },
      })
    ).json().data;
    assert.notEqual(att2.id, att1.id);
    assert.notDeepEqual(att2.questions, att1.questions);
    await app.inject({
      method: "POST",
      url: `/v1/attempts/${att2.id}/abandon`,
      headers,
      payload: {},
    });

    // Retake #2 (3rd total attempt in 1h) -> succeeds
    const att3 = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-c2", retakeOf: att2.id },
      })
    ).json().data;
    await app.inject({
      method: "POST",
      url: `/v1/attempts/${att3.id}/abandon`,
      headers,
      payload: {},
    });

    // Retake #3 (4th attempt within 1h) -> 429 cooldown
    const cooldown = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers,
      payload: { courseId: "en-c2", retakeOf: att3.id },
    });
    assert.equal(cooldown.statusCode, 429);
    assert.equal(cooldown.json().error.code, "PLACEMENT_RETAKE_COOLDOWN");
  } finally {
    await app.close();
    await db.close();
  }
});

test("SEC-05: vault redacts exam-testbank answer keys, local paths, and blocks while mock attempt is active", async (t) => {
  const rawMd = [
    "# Practice Test 1",
    "Source: D:\\Desktop\\private-workstation\\exam.md",
    "1. Choose the right word (ĐÚNG)",
    "**Correct Answer:** B",
    "### Section 5: Answer Key",
    "1. B - secret explanation",
    "## Next Reading Passage",
    "Visible content after answer section.",
  ].join("\n");
  const cleanExam = sanitizeVaultMarkdown(rawMd, "exam-testbank");
  assert.ok(!cleanExam.includes("D:\\Desktop"));
  assert.ok(!cleanExam.includes("(ĐÚNG)"));
  assert.ok(!cleanExam.includes("secret explanation"));
  assert.ok(cleanExam.includes("## Next Reading Passage"));
  assert.ok(cleanExam.includes("[redacted-path]"));

  const root = await mkdtemp(join(tmpdir(), "vault-sec05-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "documents"));
  const sourceHash = "c".repeat(64);
  const itemId = `vault-${"1".padStart(24, "0")}`;
  await writeFile(join(root, "documents", `${sourceHash}.md`), rawMd);
  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({
      schemaVersion: 1,
      revision: "d".repeat(64),
      items: [
        {
          id: itemId,
          title: "Mock Testbank 1",
          kind: "document",
          language: "en",
          level: "B1-B2",
          levels: ["B1-B2"],
          inferredLevel: false,
          category: "exam-testbank",
          skillTags: ["reading"],
          sourceId: "tb-1",
          sourcePath: "tb-1.md",
          sourceHash,
          startLine: 1,
          endLine: 8,
          excerpt: "Practice Test",
          searchText: "mock testbank 1",
        },
      ],
    }),
  );

  const app = createService("vault-sec05");
  const secret = "wave01-sec05-secret-32chars-minimum";
  let locked = true;
  authorizeRequests(app, secret, async (p) => p);
  registerVaultRoutes(app, secret, createVaultStore({ root }), {
    isSourceLockedForUser: async (_uid, hash) => locked && hash === sourceHash,
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  try {
    const blocked = await app.inject({ url: `/v1/vault/${itemId}`, headers });
    assert.equal(blocked.statusCode, 409);
    assert.equal(blocked.json().error.code, "MOCK_ATTEMPT_ACTIVE");

    locked = false;
    const allowed = await app.inject({ url: `/v1/vault/${itemId}`, headers });
    assert.equal(allowed.statusCode, 200);
    assert.ok(!allowed.json().data.markdown.includes("secret explanation"));
    assert.ok(!allowed.json().data.markdown.includes("D:\\Desktop"));
  } finally {
    await app.close();
  }
});

test("SEC-06 & SEC-08: freshDevice blocks cookie-erasure churn bypass while ranked safety freeze escalation penalizes repeat dodgers", async () => {
  const db = await openDatabase({ name: "wave01-sec06-sec08" });
  try {
    const repo = await createCommunityRepository(db);
    const sharedIp = "f".repeat(64);
    const userA = {
      userId: randomUUID(),
      role: "learner" as const,
      sessionId: randomUUID(),
      deviceFingerprint: "a".repeat(64),
      ipFingerprint: sharedIp,
    };
    for (let i = 0; i < 3; i++) {
      await repo.enqueue(userA, { mode: "practice", language: "en" });
      await repo.cancel(userA);
    }

    // Legitimate other device on same IP (freshDevice=false/unset) is NOT blocked
    const validPeer = {
      userId: randomUUID(),
      role: "learner" as const,
      sessionId: randomUUID(),
      deviceFingerprint: "b".repeat(64),
      ipFingerprint: sharedIp,
      freshDevice: false,
    };
    assert.equal(await db.transaction((tx) => matchmakingCooldown(tx, validPeer)), undefined);

    // Cookie-erasing attacker arriving without valid cookie (freshDevice=true) IS blocked
    const cookieWiper = {
      userId: randomUUID(),
      role: "learner" as const,
      sessionId: randomUUID(),
      deviceFingerprint: "c".repeat(64),
      ipFingerprint: sharedIp,
      freshDevice: true,
    };
    const blocked = await db.transaction((tx) => matchmakingCooldown(tx, cookieWiper));
    assert.ok(blocked, "freshDevice on churned IP must inherit cooldown");

    // SEC-08: 3 active ranked freezes in 24h triggers escalating ranked_safety_freeze_review cooldown
    const dodger = randomUUID();
    const opponent = randomUUID();
    for (const userId of [dodger, opponent]) {
      await db.query("INSERT INTO queue_tickets(id,user_id,mode,language,state) VALUES($1,$2,'ranked','en','accepted') ON CONFLICT DO NOTHING", [
        randomUUID(),
        userId,
      ]);
    }
    for (let i = 0; i < 3; i++) {
      const mId = randomUUID();
      await db.query(
        "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,'ranked','en','active','[]',now()+interval '10 minutes')",
        [mId, dodger, opponent],
      );
      await db.transaction((tx) =>
        freezeRoomSafety(
          tx,
          { id: mId, user_a: dodger, user_b: opponent, state: "active", mode: "ranked" },
          dodger,
          "report",
        ),
      );
    }
    const freezePenalty = await db.transaction((tx) =>
      matchmakingCooldown(tx, { userId: dodger, role: "learner", sessionId: randomUUID() }),
    );
    assert.equal(freezePenalty?.reason, "ranked_safety_freeze_review");
  } finally {
    await db.close();
  }
});

test("SEC-07, SEC-H-01 & SEC-H-05: library enforces 100-item limit, scrypt embeds cost params, and constantTimeEqual handles edge inputs", async () => {
  const hash = await hashPassword("correct-horse-battery-staple");
  assert.match(hash, /^scrypt\$32768\$8\$1\$[a-f0-9]+\$[a-f0-9]+$/);
  assert.equal(await checkPassword("correct-horse-battery-staple", hash), true);
  assert.equal(await checkPassword("wrong-password", hash), false);
  assert.equal(constantTimeEqual("abc-secret", "abc-secret"), true);
  assert.equal(constantTimeEqual("short", "much-longer-secret"), false);
  assert.equal(constantTimeEqual(undefined, "secret"), false);

  const db = await openDatabase({ name: "wave01-sec07-library" });
  try {
    const library = await createLibrary(db);
    const p = { userId: randomUUID(), role: "learner" as const, sessionId: randomUUID() };
    const first = await library.save(p, "local-en-foundation");
    const second = await library.save(p, "local-en-foundation");
    assert.equal(second.id, first.id, "Duplicate save must remain idempotent");

    for (let i = 1; i < 100; i++) {
      await db.query(
        "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,$3,$4,$5)",
        [
          randomUUID(),
          p.userId,
          `wiki-en-${i}`,
          JSON.stringify({ id: `wiki-en-${i}`, title: `T${i}` }),
          "body",
        ],
      );
    }
    await assert.rejects(
      library.save(p, "local-zh-foundation"),
      (err: unknown) => err instanceof AppError && err.code === "LIBRARY_LIMIT_REACHED",
    );
  } finally {
    await db.close();
  }
});
