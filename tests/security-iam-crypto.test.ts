import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { createIdentityApp } from "../apps/identity/app.js";
import { openDatabase } from "../packages/runtime/database.js";
import {
  readSecretEnv,
  validateServiceSecrets,
} from "../packages/runtime/secrets.js";
import {
  assertResourceOwnership,
  assertRoomMembership,
  requireInternalServiceAccess,
  requireRoles,
} from "../packages/runtime/iam.js";
import {
  createEncryptionKeyRing,
  decryptBuffer,
  decryptField,
  encryptBuffer,
  encryptField,
  isEncryptedEnvelope,
  reencryptField,
} from "../packages/runtime/crypto-at-rest.js";
import {
  createJwtKeyRing,
  signAccessJwt,
  verifyAccessJwt,
} from "../packages/runtime/jwt.js";
import {
  buildOAuthAuthorizationUrl,
  generatePkcePair,
  loadOAuthProvidersFromEnv,
  verifyPkceChallenge,
  type OAuthProviderConfig,
} from "../packages/runtime/oauth.js";
import {
  assertInternalServiceTransport,
  buildPostgresSslConfig,
} from "../packages/runtime/tls.js";
import { encryptBackupFile } from "../scripts/scheduled-backup.mjs";
import {
  runSecurityConfigAudit,
  scanTrackedSecretsInSource,
} from "../scripts/audit-security-config.mjs";

const STRONG_SECRET_1 = "PolyglotPhase2!Strong#Secret_Key_01_Entropy";
const STRONG_SECRET_2 = "PolyglotPhase2!Rotated#Secret_Key_02_Entropy";
const STRONG_DEK_1 = randomBytes(32).toString("hex");
const STRONG_DEK_2 = randomBytes(32).toString("hex");

test("Phase 2 Secrets Management: prod fail-fast on weak/missing secrets, *_FILE loading, and scanner checks", async () => {
  assert.throws(
    () =>
      validateServiceSecrets({
        service: "identity",
        env: { NODE_ENV: "production" },
      }),
    /must be configured/,
  );

  assert.throws(
    () =>
      validateServiceSecrets({
        service: "identity",
        env: {
          NODE_ENV: "production",
          INTERNAL_SECRET: "changeme",
          JWT_SIGNING_KEY: STRONG_SECRET_1,
          DATA_ENCRYPTION_KEY: STRONG_DEK_1,
        },
      }),
    /weak placeholder|low-entropy/,
  );

  assert.throws(
    () =>
      validateServiceSecrets({
        service: "identity",
        env: {
          NODE_ENV: "production",
          INTERNAL_SECRET: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          JWT_SIGNING_KEY: STRONG_SECRET_1,
          DATA_ENCRYPTION_KEY: STRONG_DEK_1,
        },
      }),
    /weak placeholder|low-entropy/,
  );

  const dir = mkdtempSync(join(tmpdir(), "polyglot-sec-files-"));
  try {
    const internalFile = join(dir, "internal_secret");
    const jwtFile = join(dir, "jwt_key");
    const dekFile = join(dir, "dek_key");
    writeFileSync(internalFile, `${STRONG_SECRET_1}\n`, "utf8");
    writeFileSync(jwtFile, `${STRONG_SECRET_2}\n`, "utf8");
    writeFileSync(dekFile, `${STRONG_DEK_1}\n`, "utf8");

    const loaded = validateServiceSecrets({
      service: "identity",
      env: {
        NODE_ENV: "production",
        INTERNAL_SECRET_FILE: internalFile,
        JWT_SIGNING_KEY_FILE: jwtFile,
        DATA_ENCRYPTION_KEY_FILE: dekFile,
      },
    });
    assert.equal(loaded.internalSecrets[0], STRONG_SECRET_1);
    assert.equal(loaded.jwtSigningKey, STRONG_SECRET_2);
    assert.equal(loaded.dataEncryptionKey, STRONG_DEK_1);

    assert.throws(
      () =>
        readSecretEnv("INTERNAL_SECRET", {
          env: { INTERNAL_SECRET_FILE: join(dir, "missing-secret-file") },
        }),
      /does not exist/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // Dev PGlite convenience fallback without dedicated JWT/DEK vars
  const devLoaded = validateServiceSecrets({
    service: "learning",
    env: { NODE_ENV: "development", INTERNAL_SECRET: STRONG_SECRET_1 },
  });
  assert.equal(devLoaded.jwtSigningKey, STRONG_SECRET_1);

  // Tracked secret scanner checks (assembled dynamically to avoid false positive literals)
  const fakeOpenAi = "const k = '" + "sk-" + "proj-" + "XyZ1234567890AbCdEfGhIjKlMnOpQr" + "';";
  const fakeAws = "const a = '" + "AKIA" + "IOSFODNN7EXAMPLE" + "';";
  const fakePem = "-----BEGIN PRIVATE " + "KEY-----";
  assert.match(scanTrackedSecretsInSource(fakeOpenAi, "src/a.ts").join(","), /openai_key/);
  assert.match(scanTrackedSecretsInSource(fakeAws, "src/b.ts").join(","), /aws_access_key/);
  assert.match(scanTrackedSecretsInSource(fakePem, "src/c.ts").join(","), /private_key_block/);

  const audit = await runSecurityConfigAudit(".");
  assert.equal(audit.ok, true, JSON.stringify(audit.errors));
  assert.ok(audit.checks.some((c) => c.id === "secrets-and-gitignore"));
  assert.ok(audit.checks.some((c) => c.id === "postgres-least-privilege"));
});

test("Phase 2 IAM, RBAC, Anti-IDOR & Internal Access: denies cross-user access and unauthorized callers", async () => {
  const userA = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" as const };
  const userB = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" as const };
  const tutor = { userId: randomUUID(), sessionId: randomUUID(), role: "editor" as const };
  const admin = { userId: randomUUID(), sessionId: randomUUID(), role: "admin" as const };

  assert.doesNotThrow(() => requireRoles(userA, ["student"]));
  assert.throws(() => requireRoles(userA, ["tutor", "moderator"]), /FORBIDDEN|quyền/);
  assert.doesNotThrow(() => requireRoles(tutor, ["tutor", "moderator"]));
  assert.doesNotThrow(() => requireRoles(admin, ["tutor"]));

  // Anti-IDOR / BOLA ownership enforcement
  assert.doesNotThrow(() => assertResourceOwnership(userA, userA.userId, { resource: "SRS progress" }));
  assert.throws(
    () => assertResourceOwnership(userB, userA.userId, { resource: "exam attempt" }),
    /người dùng khác|quyền/,
  );
  assert.throws(() => assertResourceOwnership(admin, userA.userId), /người dùng khác|quyền/);
  assert.doesNotThrow(() => assertResourceOwnership(admin, userA.userId, { allowAdmin: true }));

  // Room membership check
  assert.doesNotThrow(() => assertRoomMembership(userA, [userA.userId, tutor.userId]));
  assert.throws(() => assertRoomMembership(userB, [userA.userId, tutor.userId]), /phòng học/);

  // Constant-time internal key + caller identity scoping
  assert.doesNotThrow(() =>
    requireInternalServiceAccess(
      { "x-internal-key": STRONG_SECRET_2, "x-service-name": "gateway" },
      [STRONG_SECRET_1, STRONG_SECRET_2],
      { allowedCallers: ["gateway"], requireCallerHeader: true },
    ),
  );
  assert.throws(
    () =>
      requireInternalServiceAccess(
        { "x-internal-key": STRONG_SECRET_1, "x-service-name": "rogue-worker" },
        [STRONG_SECRET_1],
        { allowedCallers: ["gateway"], requireCallerHeader: true },
      ),
    /not permitted|FORBIDDEN/,
  );

  // Live Identity microservice enforcement on /v1/auth/session and /v1/internal/audit
  const db = await openDatabase({ name: "phase2-iam-identity" });
  const app = await createIdentityApp({ db, secret: STRONG_SECRET_1 });
  try {
    const missingKey = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      payload: { token: "opaque-token-value-123456" },
    });
    assert.equal(missingKey.statusCode, 403);

    const wrongKey = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": "wrong-secret", "x-service-name": "gateway" },
      payload: { token: "opaque-token-value-123456" },
    });
    assert.equal(wrongKey.statusCode, 403);

    const spoofedCaller = await app.inject({
      method: "POST",
      url: "/v1/internal/audit",
      headers: { "x-internal-key": STRONG_SECRET_1, "x-service-name": "community" },
      payload: {
        actor: userA.userId,
        target: userA.userId,
        action: "exam_devtools_signal:tab_blur",
      },
    });
    assert.equal(spoofedCaller.statusCode, 403);

    const allowedAudit = await app.inject({
      method: "POST",
      url: "/v1/internal/audit",
      headers: { "x-internal-key": STRONG_SECRET_1, "x-service-name": "learning" },
      payload: {
        actor: userA.userId,
        target: userA.userId,
        action: "exam_devtools_signal:tab_blur",
      },
    });
    assert.equal(allowedAudit.statusCode, 200);
    assert.equal(allowedAudit.json().data.recorded, true);
  } finally {
    await app.close();
    await db.close();
  }
});

test("Phase 2 JWT Rotation & Reuse Detection: kid rotation, alg:none/confusion rejection, and family revocation on replay", async () => {
  const ring = createJwtKeyRing({
    activeKid: "k2",
    keys: {
      k1: STRONG_SECRET_1,
      k2: STRONG_SECRET_2,
    },
  });
  const now = Math.floor(Date.now() / 1000);
  const sub = randomUUID();
  const sid = randomUUID();

  const signedK2 = signAccessJwt({ sub, sid, role: "learner", ttlSeconds: 300 }, ring, now);
  assert.equal(signedK2.kid, "k2");
  const verifiedK2 = verifyAccessJwt(signedK2.token, ring, now + 10);
  assert.equal(verifiedK2.sub, sub);
  assert.equal(verifiedK2.role, "learner");

  // Older token signed with previous key k1 still verifies during rotation window
  const oldRing = createJwtKeyRing({ activeKid: "k1", keys: { k1: STRONG_SECRET_1 } });
  const signedK1 = signAccessJwt({ sub, sid, role: "editor", ttlSeconds: 300 }, oldRing, now);
  const verifiedK1 = verifyAccessJwt(signedK1.token, ring, now + 10);
  assert.equal(verifiedK1.sub, sub);
  assert.equal(verifiedK1.role, "editor");

  // Reject alg:none & RS256 confusion attacks
  const [, payloadB64] = signedK2.token.split(".");
  const noneHeader = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT", kid: "k2" })).toString("base64url");
  assert.throws(() => verifyAccessJwt(`${noneHeader}.${payloadB64}.`, ring, now), /INVALID_TOKEN|không hợp lệ/);

  const rsHeader = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "k2" })).toString("base64url");
  assert.throws(() => verifyAccessJwt(`${rsHeader}.${payloadB64}.sig`, ring, now), /INVALID_TOKEN|không hợp lệ/);

  // Reject unknown kid and expired token
  const unknownKidHeader = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT", kid: "k99" })).toString("base64url");
  assert.throws(() => verifyAccessJwt(`${unknownKidHeader}.${payloadB64}.sig`, ring, now), /INVALID_TOKEN|không hợp lệ/);
  assert.throws(() => verifyAccessJwt(signedK2.token, ring, now + 400), /INVALID_TOKEN|không hợp lệ/);

  // Live refresh token rotation & theft reuse detection on PGlite
  const db = await openDatabase({ name: "phase2-jwt-refresh-pglite" });
  const app = await createIdentityApp({ db, secret: STRONG_SECRET_1, jwtKeyRing: ring });
  try {
    const reg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Jwt Learner",
        email: `jwt-${randomUUID()}@example.invalid`,
        password: "LongValidPassword!123",
        uiLocale: "vi",
        dateOfBirth: "2000-05-10",
      },
    });
    assert.equal(reg.statusCode, 201);
    const sessionToken = reg.json().data.sessionToken as string;

    const sessRes = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": STRONG_SECRET_1, "x-service-name": "gateway" },
      payload: { token: sessionToken },
    });
    const principal = sessRes.json().data.principal;
    const { signAssertion } = await import("../packages/runtime/security.js");
    const assertion = signAssertion(principal, STRONG_SECRET_1);

    const issued = await app.inject({
      method: "POST",
      url: "/v1/auth/token/issue",
      headers: { authorization: `Bearer ${assertion}` },
      payload: { ttlSeconds: 300 },
    });
    assert.equal(issued.statusCode, 200);
    const pair1 = issued.json().data;
    assert.equal(pair1.kid, "k2");
    assert.equal(verifyAccessJwt(pair1.accessToken, ring).sub, principal.userId);

    const rotated1 = await app.inject({
      method: "POST",
      url: "/v1/auth/token/refresh",
      payload: { refreshToken: pair1.refreshToken },
    });
    assert.equal(rotated1.statusCode, 200);
    const pair2 = rotated1.json().data;
    assert.notEqual(pair2.refreshToken, pair1.refreshToken);

    // Attacker replays stolen pair1.refreshToken -> revokes entire family + session!
    const replay = await app.inject({
      method: "POST",
      url: "/v1/auth/token/refresh",
      payload: { refreshToken: pair1.refreshToken },
    });
    assert.equal(replay.statusCode, 401);
    assert.equal(replay.json().error.code, "REFRESH_TOKEN_REUSE_DETECTED");

    // Legitimate pair2.refreshToken is now revoked because family was compromised
    const afterRevoke = await app.inject({
      method: "POST",
      url: "/v1/auth/token/refresh",
      payload: { refreshToken: pair2.refreshToken },
    });
    assert.equal(afterRevoke.statusCode, 401);

    // Parent session is also revoked
    const sessAfter = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": STRONG_SECRET_1, "x-service-name": "gateway" },
      payload: { token: sessionToken },
    });
    assert.equal(sessAfter.statusCode, 401);
  } finally {
    await app.close();
    await db.close();
  }
});

test("Phase 2 OAuth 2.0 + PKCE (S256): state/nonce replay protection and AES-256-GCM token storage", async () => {
  const pkce = generatePkcePair();
  assert.equal(pkce.method, "S256");
  assert.equal(verifyPkceChallenge(pkce.codeVerifier, pkce.codeChallenge), true);
  assert.equal(verifyPkceChallenge(`${pkce.codeVerifier}-tampered`, pkce.codeChallenge), false);

  assert.equal(loadOAuthProvidersFromEnv({ OAUTH_ENABLED: "false" }).size, 0);

  const mockProvider: OAuthProviderConfig = {
    id: "google",
    clientId: "mock-client-id",
    clientSecret: "mock-client-secret-value",
    redirectUri: "http://localhost:5173/auth/callback",
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email profile",
  };
  const authUrl = buildOAuthAuthorizationUrl(mockProvider, {
    state: "st123",
    nonce: "nn123",
    codeChallenge: pkce.codeChallenge,
  });
  const parsedAuth = new URL(authUrl);
  assert.equal(parsedAuth.searchParams.get("code_challenge_method"), "S256");
  assert.equal(parsedAuth.searchParams.get("state"), "st123");
  assert.equal(parsedAuth.searchParams.get("nonce"), "nn123");

  const encRing = createEncryptionKeyRing({ activeKeyId: "v1", keys: { v1: STRONG_DEK_1 } });
  const dbDisabled = await openDatabase({ name: "phase2-oauth-disabled" });
  const appDisabled = await createIdentityApp({
    db: dbDisabled,
    secret: STRONG_SECRET_1,
    oauthProviders: new Map(),
  });
  try {
    const listRes = await appDisabled.inject({ method: "GET", url: "/v1/auth/oauth/providers" });
    assert.deepEqual(listRes.json().data.providers, []);
    const startDisabled = await appDisabled.inject({ method: "POST", url: "/v1/auth/oauth/google/start" });
    assert.equal(startDisabled.statusCode, 503);
  } finally {
    await appDisabled.close();
    await dbDisabled.close();
  }

  let verifiedPkceOnExchange = "";
  const dbEnabled = await openDatabase({ name: "phase2-oauth-enabled" });
  const appEnabled = await createIdentityApp({
    db: dbEnabled,
    secret: STRONG_SECRET_1,
    encryptionKeyRing: encRing,
    oauthProviders: new Map([["google", mockProvider]]),
    oauthExchanger: async (_provider, { code, codeVerifier }) => {
      assert.equal(code, "auth-code-001");
      verifiedPkceOnExchange = codeVerifier;
      return {
        accessToken: "oauth-provider-access-secret-999",
        refreshToken: "oauth-provider-refresh-secret-888",
        subject: "google-sub-12345",
        email: "oauth.learner@example.invalid",
        name: "OAuth Learner",
      };
    },
  });

  try {
    const startRes = await appEnabled.inject({ method: "POST", url: "/v1/auth/oauth/google/start" });
    assert.equal(startRes.statusCode, 200);
    const { state, authorizationUrl } = startRes.json().data as {
      state: string;
      authorizationUrl: string;
    };
    const u = new URL(authorizationUrl);
    assert.equal(u.searchParams.get("code_challenge_method"), "S256");

    const cbRes = await appEnabled.inject({
      method: "POST",
      url: "/v1/auth/oauth/google/callback",
      payload: { state, code: "auth-code-001" },
    });
    assert.equal(cbRes.statusCode, 200);
    assert.equal(verifyPkceChallenge(verifiedPkceOnExchange, u.searchParams.get("code_challenge")!), true);

    // Provider OAuth tokens in DB must be AES-256-GCM envelopes, never plaintext
    const stored = (
      await dbEnabled.query<{ access_token_enc: string; refresh_token_enc: string; user_id: string }>(
        "SELECT user_id, access_token_enc, refresh_token_enc FROM oauth_accounts WHERE provider='google' AND provider_subject='google-sub-12345'",
      )
    ).rows[0]!;
    assert.ok(isEncryptedEnvelope(stored.access_token_enc));
    assert.ok(isEncryptedEnvelope(stored.refresh_token_enc));
    assert.equal(stored.access_token_enc.includes("oauth-provider-access-secret-999"), false);
    assert.equal(
      decryptField(
        stored.access_token_enc,
        encRing,
        `oauth_account:${stored.user_id}:google:google-sub-12345`,
      ),
      "oauth-provider-access-secret-999",
    );

    // Replaying consumed OAuth state must fail
    const replayCb = await appEnabled.inject({
      method: "POST",
      url: "/v1/auth/oauth/google/callback",
      payload: { state, code: "auth-code-001" },
    });
    assert.equal(replayCb.statusCode, 400);
    assert.equal(replayCb.json().error.code, "OAUTH_STATE_INVALID");
  } finally {
    await appEnabled.close();
    await dbEnabled.close();
  }
});

test("Phase 2 Encryption at Rest & In Transit: AES-256-GCM tamper/rotation, backup encryption, PG SSL & mTLS transport", () => {
  const ringV1 = createEncryptionKeyRing({ activeKeyId: "v1", keys: { v1: STRONG_DEK_1 } });
  const c1 = encryptField("mfa-totp-secret-value", ringV1, "user:1");
  const c2 = encryptField("mfa-totp-secret-value", ringV1, "user:1");
  assert.notEqual(c1, c2, "Random 12-byte IV must produce distinct ciphertexts");
  assert.equal(decryptField(c1, ringV1, "user:1"), "mfa-totp-secret-value");

  // Tamper / wrong AAD detection
  const parts = c1.split(":");
  const lastIdx = parts.length - 1;
  const origCt = parts[lastIdx]!;
  parts[lastIdx] = (origCt[0] === "A" ? "B" : "A") + origCt.slice(1);
  assert.throws(
    () => decryptField(parts.join(":"), ringV1, "user:1"),
    (err: unknown) => (err as { code?: string })?.code === "DECRYPTION_FAILED",
  );
  assert.throws(
    () => decryptField(c1, ringV1, "user:2"),
    (err: unknown) => (err as { code?: string })?.code === "DECRYPTION_FAILED",
  );

  // Key rotation from v1 -> v2
  const ringV1AndV2 = createEncryptionKeyRing({
    activeKeyId: "v2",
    keys: { v1: STRONG_DEK_1, v2: STRONG_DEK_2 },
  });
  const rotated = reencryptField(c1, ringV1AndV2, "user:1");
  assert.ok(rotated.startsWith("enc:v1:v2:"));
  const ringV2Only = createEncryptionKeyRing({ activeKeyId: "v2", keys: { v2: STRONG_DEK_2 } });
  assert.equal(decryptField(rotated, ringV2Only, "user:1"), "mfa-totp-secret-value");

  // Binary buffer encryption/decryption (backups)
  const rawDump = Buffer.from("PGDMP binary sample payload 123456");
  const encDump = encryptBuffer(rawDump, ringV1AndV2, "backup:identity");
  assert.deepEqual(decryptBuffer(encDump, ringV1AndV2, "backup:identity"), rawDump);
  const tamperedDump = Buffer.from(encDump);
  const tailIdx = tamperedDump.length - 1;
  tamperedDump[tailIdx] = (tamperedDump[tailIdx] ?? 0) ^ 0xff;
  assert.throws(
    () => decryptBuffer(tamperedDump, ringV1AndV2, "backup:identity"),
    (err: unknown) => (err as { code?: string })?.code === "DECRYPTION_FAILED",
  );

  // Backup script --encrypt file encryption + TLS env checks
  const dir = mkdtempSync(join(tmpdir(), "polyglot-tls-bak-"));
  try {
    const dumpPath = join(dir, "sample.dump");
    const encPath = join(dir, "sample.dump.enc");
    const caPath = join(dir, "ca.pem");
    writeFileSync(dumpPath, "POSTGRES-BACKUP-CONTENTS", "utf8");
    writeFileSync(caPath, "MOCK-CA-CERT-CONTENT", "utf8");

    encryptBackupFile(dumpPath, encPath, STRONG_SECRET_1);
    const encBytes = readFileSync(encPath);
    assert.equal(encBytes.subarray(0, 7).toString("ascii"), "PGENC1\0");
    assert.equal(encBytes.toString("utf8").includes("POSTGRES-BACKUP-CONTENTS"), false);

    assert.equal(buildPostgresSslConfig({ DATABASE_SSL: "disable" }), undefined);
    const ssl = buildPostgresSslConfig({
      PGSSLMODE: "verify-full",
      PGSSLROOTCERT: caPath,
    });
    assert.equal(ssl?.rejectUnauthorized, true);
    assert.equal(ssl?.ca, "MOCK-CA-CERT-CONTENT");

    assert.throws(
      () => buildPostgresSslConfig({ PGSSLMODE: "verify-full", PGSSLROOTCERT: join(dir, "missing.pem") }),
      /does not exist/,
    );

    assert.doesNotThrow(() =>
      assertInternalServiceTransport("http://127.0.0.1:4101", {
        env: { NODE_ENV: "production", INTERNAL_TLS_REQUIRED: "true" },
      }),
    );
    assert.throws(
      () =>
        assertInternalServiceTransport("http://identity:4101", {
          env: { NODE_ENV: "production", INTERNAL_TLS_REQUIRED: "true" },
        }),
      /must use https/,
    );
    assert.doesNotThrow(() =>
      assertInternalServiceTransport("https://identity:4101", {
        env: { NODE_ENV: "production", INTERNAL_TLS_REQUIRED: "true" },
      }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
