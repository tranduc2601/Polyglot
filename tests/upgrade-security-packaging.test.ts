import test from "node:test";
import assert from "node:assert/strict";
import { createService } from "../packages/runtime/http.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { mediaIceOptionsFromEnv } from "../apps/community/media-ice.js";

test("SEC-H-01: /metrics enforces constant-time x-internal-key across services when configured", async () => {
  const secret = "internal-metrics-secret-32-chars-minimum-ok";
  const bareSvc = createService("unit-metrics", undefined, 262144, { internalSecret: secret });
  const idDb = await openDatabase({ name: "sec-metrics-identity" });
  const learnDb = await openDatabase({ name: "sec-metrics-learning" });
  const commDb = await openDatabase({ name: "sec-metrics-community" });
  const tutorDb = await openDatabase({ name: "sec-metrics-tutor" });

  const idApp = await createIdentityApp({ db: idDb, secret });
  const learnApp = await createLearningApp({ db: learnDb, secret });
  const commApp = await createCommunityApp({ db: commDb, secret });
  const tutorApp = await createTutorApp({ db: tutorDb, secret });
  const gwApp = createGatewayApp({
    services: { identity: "http://127.0.0.1:4101" },
    secret,
    origin: "http://localhost:5173",
    internalMetricsAuth: true,
  });

  try {
    for (const app of [bareSvc, idApp, learnApp, commApp, tutorApp, gwApp]) {
      const noKey = await app.inject({ method: "GET", url: "/metrics" });
      assert.equal(noKey.statusCode, 403);
      assert.equal(noKey.json().error.code, "FORBIDDEN");

      const wrongKey = await app.inject({
        method: "GET",
        url: "/metrics",
        headers: { "x-internal-key": "wrong-secret" },
      });
      assert.equal(wrongKey.statusCode, 403);

      const ok = await app.inject({
        method: "GET",
        url: "/metrics",
        headers: { "x-internal-key": secret },
      });
      assert.equal(ok.statusCode, 200);
      assert.ok(ok.json().data.service);
    }
  } finally {
    await gwApp.close();
    await tutorApp.close();
    await commApp.close();
    await learnApp.close();
    await idApp.close();
    await bareSvc.close();
    await tutorDb.close();
    await commDb.close();
    await learnDb.close();
    await idDb.close();
  }
});

test("SEC-H-01: /v1/auth/logout enforces x-internal-key and gateway forwards it", async () => {
  const secret = "internal-logout-secret-32-chars-minimum-ok";
  const db = await openDatabase({ name: "sec-logout-identity" });
  const identity = await createIdentityApp({
    db,
    secret,
    requireInternalLogout: true,
  });

  const seenLogoutHeaders: Array<string | string[] | undefined> = [];
  const fakeIdentity = createService("fake-identity-logout");
  fakeIdentity.post("/v1/auth/session", async () => ({
    data: {
      principal: { userId: "11111111-1111-4111-8111-111111111111", role: "learner", sessionId: "22222222-2222-4222-8222-222222222222" },
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Test",
        email: "logout-gw@example.invalid",
        role: "learner",
        uiLocale: "vi",
        timezone: "Asia/Saigon",
        ageAssurance: "unverified",
        dateOfBirth: "2000-01-01",
      },
    },
  }));
  fakeIdentity.post("/v1/auth/logout", async (req) => {
    seenLogoutHeaders.push(req.headers["x-internal-key"]);
    return { data: { loggedOut: true } };
  });
  const fakeUrl = await fakeIdentity.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: fakeUrl },
    secret,
    origin: "http://localhost:5173",
  });

  try {
    const signup = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Logout Guard",
        email: "logout-guard@example.invalid",
        password: "strong-test-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(signup.statusCode, 201);
    const token = signup.json().data.sessionToken as string;

    const missing = await identity.inject({
      method: "POST",
      url: "/v1/auth/logout",
      payload: { token },
    });
    assert.equal(missing.statusCode, 403);

    const wrong = await identity.inject({
      method: "POST",
      url: "/v1/auth/logout",
      headers: { "x-internal-key": "bad-key" },
      payload: { token },
    });
    assert.equal(wrong.statusCode, 403);

    const allowed = await identity.inject({
      method: "POST",
      url: "/v1/auth/logout",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token },
    });
    assert.equal(allowed.statusCode, 200);
    assert.equal(allowed.json().data.loggedOut, true);

    const compatApp = await createIdentityApp({ db, secret });
    try {
      const wrongDefaultMode = await compatApp.inject({
        method: "POST",
        url: "/v1/auth/logout",
        headers: { "x-internal-key": "wrong-key" },
        payload: { token },
      });
      assert.equal(wrongDefaultMode.statusCode, 403);
    } finally {
      await compatApp.close();
    }

    const gwRes = await gw.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: {
        origin: "http://localhost:5173",
        cookie: "polyglot_session=dummy-token-123",
      },
      payload: {},
    });
    assert.equal(gwRes.statusCode, 200);
    assert.deepEqual(seenLogoutHeaders, [secret]);
  } finally {
    await gw.close();
    await fakeIdentity.close();
    await identity.close();
    await db.close();
  }
});

test("SEC-H-05: verified age_assurance locks dateOfBirth edits while auditing unverified changes", async () => {
  const secret = "identity-dob-lock-secret-32-chars-minimum";
  const db = await openDatabase({ name: "sec-dob-lock" });
  const app = await createIdentityApp({ db, secret });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Age Lock User",
        email: "agelock@example.invalid",
        password: "strong-test-password-123",
        dateOfBirth: "2000-05-10",
      },
    });
    assert.equal(signup.statusCode, 201);
    const userId = signup.json().data.user.id as string;
    const inspected = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: signup.json().data.sessionToken },
    });
    const headers = {
      authorization: `Bearer ${signAssertion(inspected.json().data.principal, secret)}`,
    };

    const unverifiedEdit = await app.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers,
      payload: { dateOfBirth: "2001-06-15" },
    });
    assert.equal(unverifiedEdit.statusCode, 200);
    assert.equal(unverifiedEdit.json().data.dateOfBirth, "2001-06-15");

    const auditRows = (
      await db.query<{ action: string }>(
        "SELECT action FROM account_audit WHERE target=$1",
        [userId],
      )
    ).rows;
    assert.ok(auditRows.some((r) => r.action === "dob.updated"));

    await db.query("UPDATE users SET age_assurance='verified' WHERE id=$1", [userId]);

    const lockedChange = await app.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers,
      payload: { dateOfBirth: "1995-01-01" },
    });
    assert.equal(lockedChange.statusCode, 409);
    assert.equal(lockedChange.json().error.code, "BIRTH_DATE_LOCKED");

    const sameDobLocaleChange = await app.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers,
      payload: { dateOfBirth: "2001-06-15", uiLocale: "en" },
    });
    assert.equal(sameDobLocaleChange.statusCode, 200);
    assert.equal(sameDobLocaleChange.json().data.uiLocale, "en");
  } finally {
    await app.close();
    await db.close();
  }
});

test("SEC-NV-03: mediaIceOptionsFromEnv defaults to relay when TURN is configured without explicit policy", () => {
  const turnSecret = "fixture-turn-secret-32-chars-minimum-ok";
  const bare = mediaIceOptionsFromEnv({});
  assert.equal(bare.transportPolicy, "all");

  const withTurn = mediaIceOptionsFromEnv({
    COMMUNITY_MEDIA_ICE_URLS: '["turns:turn.example.invalid:443?transport=tcp"]',
    COMMUNITY_MEDIA_TURN_SECRET: turnSecret,
  });
  assert.equal(withTurn.transportPolicy, "relay");

  const explicitAll = mediaIceOptionsFromEnv({
    COMMUNITY_MEDIA_ICE_URLS: '["turns:turn.example.invalid:443?transport=tcp"]',
    COMMUNITY_MEDIA_TURN_SECRET: turnSecret,
    COMMUNITY_MEDIA_ICE_POLICY: "all",
  });
  assert.equal(explicitAll.transportPolicy, "all");
});

test("Audio codec negotiation selects Opus -> AAC -> WAV cleanly based on browser capabilities", async () => {
  const { selectOptimalAudioSources } = await import("../packages/contracts/audio-codec.js");
  const sample = {
    src: "/audio/zh/abc123.wav",
    contentHash: "abc123",
    language: "zh" as const,
  };
  const bothSupported = selectOptimalAudioSources(
    sample,
    { opus: "/audio-compressed/zh/abc123.opus", aac: "/audio-compressed/zh/abc123.m4a" },
    () => true,
  );
  assert.equal(bothSupported[0]?.codec, "opus");
  assert.equal(bothSupported[1]?.codec, "aac");
  assert.equal(bothSupported[2]?.codec, "wav");

  const safariLike = selectOptimalAudioSources(
    sample,
    { opus: "/audio-compressed/zh/abc123.opus", aac: "/audio-compressed/zh/abc123.m4a" },
    (mime) => mime.includes("mp4") || mime.includes("wav"),
  );
  assert.equal(safariLike[0]?.codec, "aac");
  assert.equal(safariLike[1]?.codec, "wav");
});

test("Security & Docker packaging audit passes across nginx, Dockerfiles, compose, sw.js, and frontend", async () => {
  const { runSecurityConfigAudit } = await import("../scripts/audit-security-config.mjs");
  const report = await runSecurityConfigAudit(".");
  assert.equal(report.ok, true, `Security audit errors: ${JSON.stringify(report.errors)}`);
  assert.equal(report.errors.length, 0);
});
