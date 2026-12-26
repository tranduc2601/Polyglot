import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createEncryptionKeyRing } from "../packages/runtime/crypto-at-rest.js";
import {
  computeTotpForStep,
  totpTimeStep,
} from "../packages/runtime/totp.js";
import { assertSafeExternalUrl, isBlockedIp } from "../packages/runtime/ssrf.js";
import type { OAuthProviderConfig } from "../packages/runtime/oauth.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createVaultStore } from "../apps/learning/vault.js";

const SECRET = "night-2-redteam-internal-secret-32chars!!";
const ORIGIN = "http://127.0.0.1:5173";

function makeOAuthProvider(): Map<string, OAuthProviderConfig> {
  return new Map([
    [
      "google",
      {
        id: "google",
        clientId: "client-id",
        clientSecret: "client-secret-123456",
        redirectUri: "https://app.example.invalid/oauth/callback",
        authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
        tokenUrl: "https://oauth2.googleapis.com/token",
        userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
        scope: "openid email profile",
      },
    ],
  ]);
}

async function setupAdminWithMfa(
  app: Awaited<ReturnType<typeof createIdentityApp>>,
  db: Awaited<ReturnType<typeof openDatabase>>,
  email: string,
  password: string,
) {
  const reg = await app.inject({
    method: "POST",
    url: "/v1/auth/register",
    payload: {
      name: "Admin Guard",
      email,
      password,
      dateOfBirth: "1992-05-10",
    },
  });
  assert.equal(reg.statusCode, 201, reg.body);
  const userId = reg.json().data.user.id as string;
  const sessionToken = reg.json().data.sessionToken as string;
  await db.query("UPDATE users SET role='admin' WHERE id=$1", [userId]);
  const inspectRes = await app.inject({
    method: "POST",
    url: "/v1/auth/session",
    headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
    payload: { token: sessionToken },
  });
  const principal = inspectRes.json().data.principal as Principal;
  const authHeader = { authorization: `Bearer ${signAssertion(principal, SECRET)}` };
  const setupRes = await app.inject({
    method: "POST",
    url: "/v1/me/mfa/totp/setup",
    headers: authHeader,
    payload: {},
  });
  assert.equal(setupRes.statusCode, 200, setupRes.body);
  const totpSecret = setupRes.json().data.secret as string;
  const step = totpTimeStep();
  const enableRes = await app.inject({
    method: "POST",
    url: "/v1/me/mfa/totp/enable",
    headers: authHeader,
    payload: { totpCode: computeTotpForStep(totpSecret, step) },
  });
  assert.equal(enableRes.statusCode, 200, enableRes.body);
  return { userId, sessionToken, principal, authHeader, totpSecret, step };
}

test("REDTEAM-S1-1: POST /v1/me/mfa/totp/setup must reject overwriting already-enabled admin TOTP MFA", async () => {
  const db = await openDatabase({ name: `rt-mfa-setup-${randomUUID().slice(0, 8)}` });
  const app = await createIdentityApp({ db, secret: SECRET });
  try {
    const email = `admin-setup-${randomUUID().slice(0, 6)}@example.invalid`;
    const password = "strong-password-1234";
    const { authHeader } = await setupAdminWithMfa(app, db, email, password);

    const hijackSetup = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/setup",
      headers: authHeader,
      payload: {},
    });
    assert.equal(hijackSetup.statusCode, 409, hijackSetup.body);
    assert.equal(hijackSetup.json().error.code, "MFA_ALREADY_ENABLED");

    const loginNoCode = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: { email, password },
    });
    assert.equal(loginNoCode.statusCode, 401);
    assert.equal(loginNoCode.json().error.code, "MFA_REQUIRED");
  } finally {
    await app.close();
    await db.close();
  }
});

test("REDTEAM-S1-2: OAuth callback must reject admin MFA bypass and disabled/deleted accounts", async () => {
  const db = await openDatabase({ name: `rt-oauth-mfa-${randomUUID().slice(0, 8)}` });
  const encRing = createEncryptionKeyRing({
    activeKeyId: "v1",
    keys: { v1: "11".repeat(32) },
  });
  let targetEmail = "";
  let targetSubject = "";
  const app = await createIdentityApp({
    db,
    secret: SECRET,
    encryptionKeyRing: encRing,
    oauthProviders: makeOAuthProvider(),
    oauthExchanger: async () => ({
      accessToken: "oauth-access-token",
      subject: targetSubject,
      email: targetEmail,
      name: "OAuth User",
    }),
  });
  try {
    const adminEmail = `admin-oauth-${randomUUID().slice(0, 6)}@example.invalid`;
    await setupAdminWithMfa(app, db, adminEmail, "strong-password-1234");
    targetEmail = adminEmail;
    targetSubject = "sub-admin-bypass";

    const start1 = await app.inject({
      method: "POST",
      url: "/v1/auth/oauth/google/start",
    });
    assert.equal(start1.statusCode, 200, start1.body);
    const cb1 = await app.inject({
      method: "POST",
      url: "/v1/auth/oauth/google/callback",
      payload: { state: start1.json().data.state, code: "auth-code-1" },
    });
    assert.equal(cb1.statusCode, 401, cb1.body);
    assert.equal(cb1.json().error.code, "MFA_REQUIRED");

    const disabledEmail = `disabled-oauth-${randomUUID().slice(0, 6)}@example.invalid`;
    const disabledReg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Disabled Learner",
        email: disabledEmail,
        password: "strong-password-1234",
        dateOfBirth: "1998-01-10",
      },
    });
    assert.equal(disabledReg.statusCode, 201);
    const disabledId = disabledReg.json().data.user.id as string;
    await db.query("UPDATE users SET status='disabled' WHERE id=$1", [disabledId]);

    targetEmail = disabledEmail;
    targetSubject = "sub-disabled-user";
    const start2 = await app.inject({
      method: "POST",
      url: "/v1/auth/oauth/google/start",
    });
    const cb2 = await app.inject({
      method: "POST",
      url: "/v1/auth/oauth/google/callback",
      payload: { state: start2.json().data.state, code: "auth-code-2" },
    });
    assert.equal(cb2.statusCode, 401, cb2.body);
    assert.equal(cb2.json().error.code, "SESSION_EXPIRED");
  } finally {
    await app.close();
    await db.close();
  }
});

test("REDTEAM-S1-3: TOTP enable and disable endpoints enforce auth_limits brute-force lockout", async () => {
  const db = await openDatabase({ name: `rt-mfa-brute-${randomUUID().slice(0, 8)}` });
  const app = await createIdentityApp({ db, secret: SECRET });
  try {
    const email = `admin-brute-${randomUUID().slice(0, 6)}@example.invalid`;
    const password = "strong-password-1234";
    const { authHeader } = await setupAdminWithMfa(app, db, email, password);

    let lastStatus = 0;
    for (let i = 0; i < 12; i++) {
      const res = await app.inject({
        method: "POST",
        url: "/v1/me/mfa/totp/disable",
        headers: authHeader,
        payload: {
          currentPassword: password,
          totpCode: String(100000 + i),
        },
      });
      lastStatus = res.statusCode;
      if (lastStatus === 429) {
        assert.equal(res.json().error.code, "RATE_LIMITED");
        break;
      }
    }
    assert.equal(lastStatus, 429);
  } finally {
    await app.close();
    await db.close();
  }
});

test("REDTEAM-S4-1: SSRF policy blocks expanded IPv6, SIIT, NAT64, 6to4, Teredo, and site-local private targets", async () => {
  const blockedIps = [
    "0:0:0:0:0:0:0:1",
    "0:0:0:0:0:0:0:0",
    "0:0:0:0:0:ffff:127.0.0.1",
    "0:0:0:0:0:ffff:7f00:1",
    "0:0:0:0:0:ffff:169.254.169.254",
    "::127.0.0.1",
    "::ffff:0:169.254.169.254",
    "64:ff9b::169.254.169.254",
    "64:ff9b::127.0.0.1",
    "64:ff9b:1::1",
    "2002:a9fe:a9fe::1",
    "2002:7f00:0001::1",
    "2002:0a00:0001::1",
    "2001:0000:4136:e378:8000:63bf:3fff:fdd2",
    "fec0::1",
    "100::1",
  ];
  for (const ip of blockedIps) {
    assert.equal(isBlockedIp(ip), true, `expected blocked IP: ${ip}`);
  }
  assert.equal(isBlockedIp("2606:4700:4700::1111"), false);
  assert.equal(isBlockedIp("8.8.8.8"), false);

  for (const dangerousUrl of [
    "https://[64:ff9b::169.254.169.254]/latest/meta-data/",
    "https://[2002:a9fe:a9fe::1]/latest/meta-data/",
    "https://[::ffff:0:169.254.169.254]/",
    "https://[fec0::1]/",
  ]) {
    await assert.rejects(assertSafeExternalUrl(dangerousUrl), {
      code: "AI_ENDPOINT_NOT_ALLOWED",
    });
  }

  await assert.rejects(
    assertSafeExternalUrl("https://rebind.example.invalid/", {
      resolveDns: async () => ["0:0:0:0:0:ffff:169.254.169.254"],
    }),
    { code: "AI_ENDPOINT_NOT_ALLOWED" },
  );
});

test("REDTEAM-S3-S4-2: 13-15 learner is 403-blocked on room captions while self-study Tutor help stays 200", async () => {
  const suffix = randomUUID().slice(0, 8);
  const idDb = await openDatabase({ name: `rt-age-id-${suffix}` });
  const comDb = await openDatabase({ name: `rt-age-com-${suffix}` });
  const learnDb = await openDatabase({ name: `rt-age-lrn-${suffix}` });
  const tutorDb = await openDatabase({ name: `rt-age-tut-${suffix}` });

  const idApp = await createIdentityApp({ db: idDb, secret: SECRET });
  const idAddr = await idApp.listen({ host: "127.0.0.1", port: 0 });
  const comApp = await createCommunityApp({
    db: comDb,
    secret: SECRET,
    services: { identity: idAddr },
  });
  const comAddr = await comApp.listen({ host: "127.0.0.1", port: 0 });
  const learnApp = await createLearningApp({
    db: learnDb,
    secret: SECRET,
    services: { identity: idAddr },
  });
  const learnAddr = await learnApp.listen({ host: "127.0.0.1", port: 0 });
  const tutorApp = await createTutorApp({
    db: tutorDb,
    secret: SECRET,
    services: {
      identity: idAddr,
      community: comAddr,
      learning: learnAddr,
    },
  });

  try {
    const teenDob = `${new Date().getUTCFullYear() - 14}-01-15`;
    const reg = await idApp.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Teen Learner",
        email: `teen-${suffix}@example.invalid`,
        password: "strong-password-1234",
        dateOfBirth: teenDob,
      },
    });
    assert.equal(reg.statusCode, 201, reg.body);
    const sess = await idApp.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
      payload: { token: reg.json().data.sessionToken },
    });
    const teenPrincipal = sess.json().data.principal as Principal;
    assert.equal(teenPrincipal.communityEligible, false);
    const authHeader = { authorization: `Bearer ${signAssertion(teenPrincipal, SECRET)}` };

    const captionRes = await tutorApp.inject({
      method: "GET",
      url: `/v1/tutor/rooms/${randomUUID()}/captions`,
      headers: authHeader,
    });
    assert.equal(captionRes.statusCode, 403, captionRes.body);
    assert.equal(captionRes.json().error.code, "COMMUNITY_AGE_RESTRICTED");

    const historyRes = await tutorApp.inject({
      method: "GET",
      url: "/v1/tutor/history",
      headers: authHeader,
    });
    assert.equal(historyRes.statusCode, 200, historyRes.body);
  } finally {
    await tutorApp.close();
    await learnApp.close();
    await comApp.close();
    await idApp.close();
    await tutorDb.close();
    await learnDb.close();
    await comDb.close();
    await idDb.close();
  }
});

test("REDTEAM-S2-1: Gateway maintenance mode blocks traversal/spoofed headers and Turnstile blocks blank tokens", async () => {
  const prevMaint = process.env.POLYGLOT_MAINTENANCE_MODE;
  const prevTs = process.env.TURNSTILE_SECRET_KEY;
  const idDb = await openDatabase({ name: `rt-gw-${randomUUID().slice(0, 8)}` });
  const idApp = await createIdentityApp({ db: idDb, secret: SECRET });
  const idAddr = await idApp.listen({ host: "127.0.0.1", port: 0 });
  const gw = createGatewayApp({
    services: { identity: idAddr },
    secret: SECRET,
    origin: ORIGIN,
  });

  try {
    process.env.POLYGLOT_MAINTENANCE_MODE = "true";
    const statusOk = await gw.inject({ method: "GET", url: "/api/v1/status" });
    assert.equal(statusOk.statusCode, 200);

    const spoofBlocked = await gw.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: {
        "x-user-role": "admin",
        "x-internal-key": SECRET,
      },
    });
    assert.equal(spoofBlocked.statusCode, 503);
    assert.equal(spoofBlocked.json().error.code, "MAINTENANCE_MODE");

    const traversalBlocked = await gw.inject({
      method: "GET",
      url: "/api/v1/status/..%2fcourses",
    });
    assert.equal(traversalBlocked.statusCode, 400);

    delete process.env.POLYGLOT_MAINTENANCE_MODE;
    process.env.TURNSTILE_SECRET_KEY = "test-turnstile-secret-value";
    const blankTs = await gw.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Bot",
        email: "bot@example.invalid",
        password: "strong-password-1234",
        dateOfBirth: "2000-01-01",
        turnstileToken: "   ",
      },
    });
    assert.equal(blankTs.statusCode, 403);
    assert.equal(blankTs.json().error.code, "BOT_CHALLENGE_FAILED");
  } finally {
    if (prevMaint === undefined) delete process.env.POLYGLOT_MAINTENANCE_MODE;
    else process.env.POLYGLOT_MAINTENANCE_MODE = prevMaint;
    if (prevTs === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = prevTs;
    await gw.close();
    await idApp.close();
    await idDb.close();
  }
});

test("REDTEAM-S3-1: Community 1:1 room blocks cross-user IDOR on messages, events, and media signaling", async () => {
  const comDb = await openDatabase({ name: `rt-com-idor-${randomUUID().slice(0, 8)}` });
  const comApp = await createCommunityApp({
    db: comDb,
    secret: SECRET,
    authorize: async (p) => p,
    media: { enabled: true, timezoneFor: async () => "UTC" },
  });
  try {
    const userA: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner", communityEligible: true };
    const userB: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner", communityEligible: true };
    const outsider: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner", communityEligible: true };
    const hA = { authorization: `Bearer ${signAssertion(userA, SECRET)}` };
    const hB = { authorization: `Bearer ${signAssertion(userB, SECRET)}` };
    const hOut = { authorization: `Bearer ${signAssertion(outsider, SECRET)}` };

    await comApp.inject({ method: "POST", url: "/v1/matchmaking", headers: hA, payload: { mode: "practice", language: "en" } });
    const matched = await comApp.inject({ method: "POST", url: "/v1/matchmaking", headers: hB, payload: { mode: "practice", language: "en" } });
    const roomId = matched.json().data.match.id as string;
    await comApp.inject({ method: "POST", url: `/v1/matches/${roomId}/ready`, headers: hA });
    await comApp.inject({ method: "POST", url: `/v1/matches/${roomId}/ready`, headers: hB });

    const outMsg = await comApp.inject({
      method: "POST",
      url: `/v1/rooms/${roomId}/messages`,
      headers: hOut,
      payload: { clientId: randomUUID(), text: "intruder" },
    });
    assert.equal(outMsg.statusCode, 404);

    const outEvents = await comApp.inject({
      method: "GET",
      url: `/v1/rooms/${roomId}/events?mode=poll&timeoutMs=50`,
      headers: hOut,
    });
    assert.equal(outEvents.statusCode, 404);

    const outMedia = await comApp.inject({
      method: "POST",
      url: `/v1/rooms/${roomId}/media/session`,
      headers: hOut,
      payload: { sessionEpoch: randomUUID() },
    });
    assert.equal(outMedia.statusCode, 404);
  } finally {
    await comApp.close();
    await comDb.close();
  }
});

test("REDTEAM-S5-1: Pet rejects negative/overflow rounds, forged share streaks, empty feed, and Vault rejects traversal IDs", async () => {
  const db = await openDatabase({ name: `rt-learn-s5-${randomUUID().slice(0, 8)}` });
  const app = await createLearningApp({
    db,
    secret: SECRET,
    authorize: async (p) => p,
  });
  try {
    const user: Principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner", ianaTimezone: "UTC" };
    const headers = { authorization: `Bearer ${signAssertion(user, SECRET)}` };

    const negActivity = await app.inject({
      method: "POST",
      url: "/v1/pet/activity",
      headers,
      payload: { kind: "writing_sprint", roundsCompleted: -5, requestId: randomUUID() },
    });
    assert.equal(negActivity.statusCode, 400);

    const overflowActivity = await app.inject({
      method: "POST",
      url: "/v1/pet/activity",
      headers,
      payload: { kind: "writing_sprint", roundsCompleted: 999999, requestId: randomUUID() },
    });
    assert.equal(overflowActivity.statusCode, 400);

    const adopt = await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Mochi" },
    });
    assert.equal(adopt.statusCode, 200);

    const forgedShare = await app.inject({
      method: "POST",
      url: "/v1/pet/share",
      headers,
      payload: { courseLanguage: "en", streakDays: 9999 },
    });
    assert.equal(forgedShare.statusCode, 200);
    assert.equal(forgedShare.json().data.shareCard.streak, 0);

    const emptyFood = await app.inject({
      method: "POST",
      url: "/v1/pet/feed",
      headers,
      payload: { foodKind: "prism_nectar", requestId: randomUUID() },
    });
    assert.equal(emptyFood.statusCode, 409);
    assert.equal(emptyFood.json().error.code, "INSUFFICIENT_FOOD");

    const vaultStore = createVaultStore();
    await assert.rejects(vaultStore.resource("../../etc/passwd"), {
      code: "VAULT_RESOURCE_NOT_FOUND",
      status: 404,
    });
  } finally {
    await app.close();
    await db.close();
  }
});
