import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createEncryptionKeyRing } from "../packages/runtime/crypto-at-rest.js";
import {
  buildOtpAuthUri,
  computeTotpForStep,
  decodeBase32,
  decryptTotpSecret,
  encodeBase32,
  encryptTotpSecret,
  generateTotpSecret,
  totpTimeStep,
  verifyTotpCode,
} from "../packages/runtime/totp.js";
import { assertTurnstileChallenge } from "../packages/runtime/turnstile.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { gatewayGroup } from "../apps/gateway/shield.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { scrubPiiForExternalAi } from "../apps/tutor/ai-security.js";

const SECRET = "harden-01-test-internal-secret-32chars!!";
const ORIGIN = "http://localhost:5173";

test("HARDEN-01 TOTP primitives: Base32, RFC 6238 skew window, replay lock, and AAD encryption", () => {
  const raw = Buffer.from("12345678901234567890", "ascii");
  const encoded = encodeBase32(raw);
  assert.equal(encoded, "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  assert.deepEqual(decodeBase32(encoded), raw);
  assert.equal(computeTotpForStep(encoded, 1), "287082");

  const secret = generateTotpSecret();
  const uri = buildOtpAuthUri({ secret, accountName: "admin@example.invalid" });
  assert.ok(uri.startsWith("otpauth://totp/"));
  assert.ok(uri.includes(`secret=${secret}`));

  const nowMs = 1_700_000_000_000;
  const step = totpTimeStep(nowMs);
  const prevCode = computeTotpForStep(secret, step - 1);
  const currCode = computeTotpForStep(secret, step);
  const nextCode = computeTotpForStep(secret, step + 1);
  const farCode = computeTotpForStep(secret, step + 2);

  assert.deepEqual(verifyTotpCode(secret, prevCode, { nowMs }), { valid: true, matchedStep: step - 1 });
  assert.deepEqual(verifyTotpCode(secret, currCode, { nowMs }), { valid: true, matchedStep: step });
  assert.deepEqual(verifyTotpCode(secret, nextCode, { nowMs }), { valid: true, matchedStep: step + 1 });
  assert.deepEqual(verifyTotpCode(secret, farCode, { nowMs }), { valid: false, matchedStep: null });
  assert.deepEqual(verifyTotpCode(secret, currCode, { nowMs, lastUsedStep: step }), { valid: false, matchedStep: null });
  assert.deepEqual(verifyTotpCode(secret, prevCode, { nowMs, lastUsedStep: step }), { valid: false, matchedStep: null });
  assert.deepEqual(verifyTotpCode(secret, "abcdef", { nowMs }), { valid: false, matchedStep: null });

  const ring = createEncryptionKeyRing({
    activeKeyId: "v1",
    keys: { v1: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" },
  });
  const enc = encryptTotpSecret(secret, ring, "user-1");
  assert.equal(decryptTotpSecret(enc, ring, "user-1"), secret);
  assert.throws(() => decryptTotpSecret(enc, ring, "user-2"));
});

test("HARDEN-01 Admin TOTP MFA: setup, enable, login, wrong code, replay rejection, disable, and ADMIN_REQUIRE_MFA", async () => {
  const db = await openDatabase({ name: "harden-01-mfa" });
  const app = await createIdentityApp({ db, secret: SECRET });
  const prevRequireMfa = process.env.ADMIN_REQUIRE_MFA;
  delete process.env.ADMIN_REQUIRE_MFA;
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Admin One",
        email: "admin-mfa@example.invalid",
        password: "strong-admin-password-123",
        dateOfBirth: "1995-03-10",
      },
    });
    assert.equal(signup.statusCode, 201, signup.body);
    const adminId = signup.json().data.user.id as string;
    const learnerToken = signup.json().data.sessionToken as string;

    const learnerSession = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
      payload: { token: learnerToken },
    });
    const learnerHeaders = {
      authorization: `Bearer ${signAssertion(learnerSession.json().data.principal, SECRET)}`,
    };
    const forbiddenSetup = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/setup",
      headers: learnerHeaders,
      payload: {},
    });
    assert.equal(forbiddenSetup.statusCode, 403);

    await db.query("UPDATE users SET role='admin' WHERE id=$1", [adminId]);
    const adminSession = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
      payload: { token: learnerToken },
    });
    const adminHeaders = {
      authorization: `Bearer ${signAssertion(adminSession.json().data.principal, SECRET)}`,
    };

    const setupRes = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/setup",
      headers: adminHeaders,
      payload: {},
    });
    assert.equal(setupRes.statusCode, 200, setupRes.body);
    const { secret: totpSecret, otpauthUri, enabled } = setupRes.json().data as {
      secret: string;
      otpauthUri: string;
      enabled: boolean;
    };
    assert.equal(enabled, false);
    assert.ok(otpauthUri.startsWith("otpauth://totp/"));

    const badEnable = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/enable",
      headers: adminHeaders,
      payload: { totpCode: "000000" },
    });
    assert.equal(badEnable.statusCode, 401);
    assert.equal(badEnable.json().error.code, "INVALID_MFA_CODE");

    const baseStep = totpTimeStep();
    const enableCode = computeTotpForStep(totpSecret, baseStep);
    const enableRes = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/enable",
      headers: adminHeaders,
      payload: { totpCode: enableCode },
    });
    assert.equal(enableRes.statusCode, 200, enableRes.body);
    assert.equal(enableRes.json().data.enabled, true);

    const missingCodeLogin = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa@example.invalid",
        password: "strong-admin-password-123",
      },
    });
    assert.equal(missingCodeLogin.statusCode, 401);
    assert.equal(missingCodeLogin.json().error.code, "MFA_REQUIRED");

    const wrongCodeLogin = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa@example.invalid",
        password: "strong-admin-password-123",
        totpCode: "999999",
      },
    });
    assert.equal(wrongCodeLogin.statusCode, 401);
    assert.equal(wrongCodeLogin.json().error.code, "INVALID_MFA_CODE");

    const replayEnableCodeLogin = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa@example.invalid",
        password: "strong-admin-password-123",
        totpCode: enableCode,
      },
    });
    assert.equal(replayEnableCodeLogin.statusCode, 401);
    assert.equal(replayEnableCodeLogin.json().error.code, "INVALID_MFA_CODE");

    const nextStepCode = computeTotpForStep(totpSecret, baseStep + 1);
    const validLogin = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa@example.invalid",
        password: "strong-admin-password-123",
        totpCode: nextStepCode,
      },
    });
    assert.equal(validLogin.statusCode, 200, validLogin.body);
    assert.ok(validLogin.json().data.sessionToken);

    const replayLogin = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa@example.invalid",
        password: "strong-admin-password-123",
        totpCode: nextStepCode,
      },
    });
    assert.equal(replayLogin.statusCode, 401);
    assert.equal(replayLogin.json().error.code, "INVALID_MFA_CODE");

    const admin2Signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Admin Two",
        email: "admin-mfa-2@example.invalid",
        password: "strong-admin-password-456",
        dateOfBirth: "1994-06-12",
      },
    });
    const admin2Id = admin2Signup.json().data.user.id as string;
    const admin2Tok = admin2Signup.json().data.sessionToken as string;
    await db.query("UPDATE users SET role='admin' WHERE id=$1", [admin2Id]);
    const admin2Session = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": SECRET, "x-service-name": "gateway" },
      payload: { token: admin2Tok },
    });
    const admin2Headers = {
      authorization: `Bearer ${signAssertion(admin2Session.json().data.principal, SECRET)}`,
    };
    const setup2 = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/setup",
      headers: admin2Headers,
    });
    assert.equal(setup2.statusCode, 200, setup2.body);
    const secret2 = setup2.json().data.secret as string;
    const step2 = totpTimeStep();
    const enable2 = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/enable",
      headers: admin2Headers,
      payload: { totpCode: computeTotpForStep(secret2, step2) },
    });
    assert.equal(enable2.statusCode, 200);

    const badPassDisable = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/disable",
      headers: admin2Headers,
      payload: {
        currentPassword: "wrong-password-123",
        totpCode: computeTotpForStep(secret2, step2 + 1),
      },
    });
    assert.equal(badPassDisable.statusCode, 401);
    assert.equal(badPassDisable.json().error.code, "INVALID_CREDENTIALS");

    const disableRes = await app.inject({
      method: "POST",
      url: "/v1/me/mfa/totp/disable",
      headers: admin2Headers,
      payload: {
        currentPassword: "strong-admin-password-456",
        totpCode: computeTotpForStep(secret2, step2 + 1),
      },
    });
    assert.equal(disableRes.statusCode, 200, disableRes.body);
    assert.equal(disableRes.json().data.enabled, false);

    const loginAfterDisable = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa-2@example.invalid",
        password: "strong-admin-password-456",
      },
    });
    assert.equal(loginAfterDisable.statusCode, 200, loginAfterDisable.body);

    process.env.ADMIN_REQUIRE_MFA = "true";
    const enforcedMissing = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa-2@example.invalid",
        password: "strong-admin-password-456",
      },
    });
    assert.equal(enforcedMissing.statusCode, 401);
    assert.equal(enforcedMissing.json().error.code, "MFA_REQUIRED");

    const enforcedFake = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: {
        email: "admin-mfa-2@example.invalid",
        password: "strong-admin-password-456",
        totpCode: "123456",
      },
    });
    assert.equal(enforcedFake.statusCode, 401);
    assert.equal(enforcedFake.json().error.code, "INVALID_MFA_CODE");
  } finally {
    if (prevRequireMfa === undefined) delete process.env.ADMIN_REQUIRE_MFA;
    else process.env.ADMIN_REQUIRE_MFA = prevRequireMfa;
    await app.close();
    await db.close();
  }
});

test("HARDEN-01 Turnstile: disabled by default, fail-closed when configured, and valid token succeeds", async () => {
  const prevSecret = process.env.TURNSTILE_SECRET_KEY;
  const prevSecretFile = process.env.TURNSTILE_SECRET_KEY_FILE;
  delete process.env.TURNSTILE_SECRET_KEY;
  delete process.env.TURNSTILE_SECRET_KEY_FILE;
  const db = await openDatabase({ name: "harden-01-turnstile" });
  let verifierCalls = 0;
  const app = await createIdentityApp({
    db,
    secret: SECRET,
    turnstileVerifier: async ({ token }) => {
      verifierCalls += 1;
      if (token === "boom") throw new Error("upstream down");
      return token === "valid-cf-token";
    },
  });
  let gateway: ReturnType<typeof createGatewayApp> | undefined;
  try {
    const devReg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Local Dev",
        email: "local-dev@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(devReg.statusCode, 201, devReg.body);
    assert.equal(verifierCalls, 0);

    process.env.TURNSTILE_SECRET_KEY = "test-turnstile-secret-key-value";

    await assert.rejects(
      assertTurnstileChallenge({ token: undefined, verifier: async () => true }),
      { code: "BOT_CHALLENGE_FAILED", status: 403 },
    );

    const missingTok = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Bot Missing",
        email: "bot-missing@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(missingTok.statusCode, 403);
    assert.equal(missingTok.json().error.code, "BOT_CHALLENGE_FAILED");

    const invalidTok = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Bot Invalid",
        email: "bot-invalid@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
        turnstileToken: "wrong-token",
      },
    });
    assert.equal(invalidTok.statusCode, 403);
    assert.equal(invalidTok.json().error.code, "BOT_CHALLENGE_FAILED");

    const upstreamErr = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Bot Error",
        email: "bot-error@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
        turnstileToken: "boom",
      },
    });
    assert.equal(upstreamErr.statusCode, 403);
    assert.equal(upstreamErr.json().error.code, "BOT_CHALLENGE_FAILED");

    const validTok = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Human Valid",
        email: "human-valid@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
        turnstileToken: "valid-cf-token",
      },
    });
    assert.equal(validTok.statusCode, 201, validTok.body);

    const identityUrl = await app.listen({ port: 0, host: "127.0.0.1" });
    gateway = createGatewayApp({
      services: { identity: identityUrl },
      secret: SECRET,
      origin: ORIGIN,
    });
    const gwMissing = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Gw Bot",
        email: "gw-bot@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(gwMissing.statusCode, 403);
    assert.equal(gwMissing.json().error.code, "BOT_CHALLENGE_FAILED");

    const callsBeforeGwValid = verifierCalls;
    const gwValid = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Gw Human",
        email: "gw-human@example.invalid",
        password: "valid-password-123",
        dateOfBirth: "2000-01-01",
        turnstileToken: "valid-cf-token",
      },
    });
    assert.equal(gwValid.statusCode, 201, gwValid.body);
    assert.equal(verifierCalls, callsBeforeGwValid + 1);
  } finally {
    if (prevSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = prevSecret;
    if (prevSecretFile === undefined) delete process.env.TURNSTILE_SECRET_KEY_FILE;
    else process.env.TURNSTILE_SECRET_KEY_FILE = prevSecretFile;
    await gateway?.close();
    await app.close();
    await db.close();
  }
});

test("HARDEN-01 Gateway buckets & POLYGLOT_MAINTENANCE_MODE", async () => {
  assert.equal(gatewayGroup("/api/v1/courses", "GET"), "catalog");
  assert.equal(gatewayGroup("/api/v1/courses/en-a1", "GET"), "catalog");
  assert.equal(gatewayGroup("/api/v1/courses/en-a1/checkpoint/attempts", "POST"), "forms");
  assert.equal(gatewayGroup("/api/v1/pet/feed", "POST"), "gamification");
  assert.equal(gatewayGroup("/api/v1/pet/adopt", "POST"), "gamification");
  assert.equal(gatewayGroup("/api/v1/pet", "GET"), "ordinary");
  assert.equal(gatewayGroup("/api/v1/me/mfa/totp/setup", "POST"), "auth");

  const prevMaint = process.env.POLYGLOT_MAINTENANCE_MODE;
  const db = await openDatabase({ name: "harden-01-maint" });
  const identity = await createIdentityApp({ db, secret: SECRET });
  let gateway: ReturnType<typeof createGatewayApp> | undefined;
  try {
    const adminReg = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Maint Admin",
        email: "maint-admin@example.invalid",
        password: "maint-password-123",
        dateOfBirth: "1990-01-01",
      },
    });
    const adminId = adminReg.json().data.user.id as string;
    const adminTok = adminReg.json().data.sessionToken as string;
    await db.query("UPDATE users SET role='admin' WHERE id=$1", [adminId]);

    const learnerReg = await identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Maint Learner",
        email: "maint-learner@example.invalid",
        password: "maint-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    const learnerTok = learnerReg.json().data.sessionToken as string;

    const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
    gateway = createGatewayApp({
      services: { identity: identityUrl },
      secret: SECRET,
      origin: ORIGIN,
    });

    process.env.POLYGLOT_MAINTENANCE_MODE = "true";

    const healthRes = await gateway.inject({ url: "/health/live" });
    assert.equal(healthRes.statusCode, 200);

    const statusRes = await gateway.inject({ url: "/api/v1/status" });
    assert.equal(statusRes.statusCode, 200);

    const anonBlocked = await gateway.inject({ url: "/api/v1/time" });
    assert.equal(anonBlocked.statusCode, 503);
    assert.equal(anonBlocked.headers["retry-after"], "60");
    assert.equal(anonBlocked.json().error.code, "MAINTENANCE_MODE");

    const learnerBlocked = await gateway.inject({
      url: "/api/v1/time",
      headers: { cookie: `polyglot_session=${learnerTok}` },
    });
    assert.equal(learnerBlocked.statusCode, 503);
    assert.equal(learnerBlocked.headers["retry-after"], "60");
    assert.equal(learnerBlocked.json().error.code, "MAINTENANCE_MODE");

    const adminAllowed = await gateway.inject({
      url: "/api/v1/time",
      headers: { cookie: `polyglot_session=${adminTok}` },
    });
    assert.equal(adminAllowed.statusCode, 200);
  } finally {
    if (prevMaint === undefined) delete process.env.POLYGLOT_MAINTENANCE_MODE;
    else process.env.POLYGLOT_MAINTENANCE_MODE = prevMaint;
    await gateway?.close();
    await identity.close();
    await db.close();
  }
});

test("HARDEN-01 OWASP P1 strict schemas reject unexpected body properties on mutating routes", async () => {
  const learnDb = await openDatabase({ name: "harden-01-learn-schema" });
  const tutorDb = await openDatabase({ name: "harden-01-tutor-schema" });
  const learning = await createLearningApp({
    db: learnDb,
    secret: SECRET,
    authorize: async (p) => p,
  });
  const tutor = await createTutorApp({
    db: tutorDb,
    secret: SECRET,
    authorize: async (p) => p,
  });
  try {
    const adminHeaders = {
      authorization: `Bearer ${signAssertion(
        { userId: "00000000-0000-4000-8000-000000000001", sessionId: "00000000-0000-4000-8000-000000000002", role: "admin" },
        SECRET,
      )}`,
    };
    const learnerHeaders = {
      authorization: `Bearer ${signAssertion(
        { userId: "00000000-0000-4000-8000-000000000003", sessionId: "00000000-0000-4000-8000-000000000004", role: "learner" },
        SECRET,
      )}`,
    };

    const badPublishBody = await learning.inject({
      method: "POST",
      url: "/v1/admin/languages/ja/publish",
      headers: adminHeaders,
      payload: { unexpected: true },
    });
    assert.equal(badPublishBody.statusCode, 400);
    assert.equal(badPublishBody.json().error.code, "INVALID_INPUT");

    const badPublishCode = await learning.inject({
      method: "POST",
      url: "/v1/admin/languages/INVALID_CODE_123/publish",
      headers: adminHeaders,
      payload: {},
    });
    assert.equal(badPublishCode.statusCode, 400);
    assert.equal(badPublishCode.json().error.code, "INVALID_INPUT");

    const emptyPublish = await learning.inject({
      method: "POST",
      url: "/v1/admin/languages/ja/publish",
      headers: adminHeaders,
      payload: {},
    });
    assert.equal(emptyPublish.statusCode, 404);

    const badUndoBody = await learning.inject({
      method: "POST",
      url: "/v1/srs/review/undo",
      headers: learnerHeaders,
      payload: { force: true },
    });
    assert.equal(badUndoBody.statusCode, 400);
    assert.equal(badUndoBody.json().error.code, "INVALID_INPUT");

    const emptyUndo = await learning.inject({
      method: "POST",
      url: "/v1/srs/review/undo",
      headers: learnerHeaders,
    });
    assert.equal(emptyUndo.statusCode, 409);

    const badDeleteHistory = await tutor.inject({
      method: "DELETE",
      url: "/v1/tutor/history",
      headers: learnerHeaders,
      payload: { targetUserId: "other" },
    });
    assert.equal(badDeleteHistory.statusCode, 400);
    assert.equal(badDeleteHistory.json().error.code, "INVALID_INPUT");

    const okDeleteHistory = await tutor.inject({
      method: "DELETE",
      url: "/v1/tutor/history",
      headers: learnerHeaders,
    });
    assert.equal(okDeleteHistory.statusCode, 200);
  } finally {
    await learning.close();
    await tutor.close();
    await learnDb.close();
    await tutorDb.close();
  }
});

test("HARDEN-01 scrubPiiForExternalAi redacts cards, CCCD/SSN, IPv4, and DOB without mangling lesson text", () => {
  const sample =
    "Card 4111-1111-1111-1111 and 4532015112830366, CCCD 079200012345, SSN 123-45-6789, CMND: 123456789, IP 192.168.1.42 and 203.0.113.55, DOB 1998-05-14 and 14/05/1998.";
  const scrubbed = scrubPiiForExternalAi(sample);
  for (const leak of [
    "4111-1111-1111-1111",
    "4532015112830366",
    "079200012345",
    "123-45-6789",
    "123456789",
    "192.168.1.42",
    "203.0.113.55",
    "1998-05-14",
    "14/05/1998",
  ]) {
    assert.ok(!scrubbed.includes(leak), `Expected ${leak} to be redacted`);
  }
  assert.ok(scrubbed.includes("[redacted-card]"));
  assert.ok(scrubbed.includes("[redacted-id]"));
  assert.ok(scrubbed.includes("[redacted-ip]"));
  assert.ok(scrubbed.includes("[redacted-dob]"));

  const multilingualLesson =
    "Explain HSK 4 grammar: 你好吗? Tại sao thanh 3 + 3 đổi âm? In 2024, 3/4 of students scored IELTS 7.5 in lesson 12.";
  assert.equal(scrubPiiForExternalAi(multilingualLesson), multilingualLesson);
});
