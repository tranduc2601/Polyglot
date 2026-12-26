import { randomBytes, randomUUID } from "node:crypto";
import type { Database } from "../../packages/runtime/database.js";
import {
  decryptField,
  encryptField,
  type EncryptionKeyRing,
} from "../../packages/runtime/crypto-at-rest.js";
import {
  buildOAuthAuthorizationUrl,
  exchangeOAuthCode,
  generateOAuthStateNonce,
  generatePkcePair,
  type OAuthCodeExchanger,
  type OAuthProviderConfig,
} from "../../packages/runtime/oauth.js";
import { AppError, hashPassword, hashToken } from "../../packages/runtime/security.js";

export async function createIdentityOAuthStore(
  db: Database,
  providers: ReadonlyMap<string, OAuthProviderConfig>,
  encryptionRing: EncryptionKeyRing,
  defaultExchanger: OAuthCodeExchanger = exchangeOAuthCode,
) {
  await db.migrate(
    "identity-oauth-001",
    `
    CREATE TABLE IF NOT EXISTS oauth_states (
      state_hash TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      nonce TEXT NOT NULL,
      code_verifier_enc TEXT NOT NULL,
      redirect_uri TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      consumed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS oauth_accounts (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id),
      provider TEXT NOT NULL,
      provider_subject TEXT NOT NULL,
      access_token_enc TEXT,
      refresh_token_enc TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE(provider, provider_subject)
    );
    CREATE INDEX IF NOT EXISTS oauth_accounts_user_idx ON oauth_accounts(user_id);
    `,
  );

  function requireProvider(providerId: string): OAuthProviderConfig {
    if (!providers.size) {
      throw new AppError(503, "OAUTH_DISABLED", "OAuth hiện chưa được bật trên hệ thống.");
    }
    const cfg = providers.get(providerId.toLowerCase());
    if (!cfg) {
      throw new AppError(404, "OAUTH_PROVIDER_NOT_FOUND", "Nhà cung cấp OAuth chưa được cấu hình.");
    }
    return cfg;
  }

  return {
    listProviders(): string[] {
      return [...providers.keys()];
    },

    async startAuthorization(providerId: string) {
      const provider = requireProvider(providerId);
      const { state, nonce } = generateOAuthStateNonce();
      const pkce = generatePkcePair();
      const stateHash = hashToken(state);
      const encryptedVerifier = encryptField(
        pkce.codeVerifier,
        encryptionRing,
        `oauth_state:${provider.id}:${stateHash}`,
      );
      const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

      await db.query(
        `INSERT INTO oauth_states(state_hash,provider,nonce,code_verifier_enc,redirect_uri,expires_at)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [stateHash, provider.id, nonce, encryptedVerifier, provider.redirectUri, expiresAt],
      );

      return {
        provider: provider.id,
        state,
        authorizationUrl: buildOAuthAuthorizationUrl(provider, {
          state,
          nonce,
          codeChallenge: pkce.codeChallenge,
        }),
      };
    },

    async completeCallback(
      input: { providerId: string; state: string; code: string; linkUserId?: string },
      exchanger: OAuthCodeExchanger = defaultExchanger,
    ) {
      const provider = requireProvider(input.providerId);
      const stateHash = hashToken(input.state);

      const stateRow = await db.transaction(async (tx) => {
        const res = await tx.query<{
          state_hash: string;
          provider: string;
          nonce: string;
          code_verifier_enc: string;
          redirect_uri: string;
        }>(
          `UPDATE oauth_states
           SET consumed_at = now()
           WHERE state_hash = $1
             AND provider = $2
             AND consumed_at IS NULL
             AND expires_at > now()
           RETURNING state_hash, provider, nonce, code_verifier_enc, redirect_uri`,
          [stateHash, provider.id],
        );
        return res.rows[0];
      });

      if (!stateRow) {
        throw new AppError(400, "OAUTH_STATE_INVALID", "OAuth state không hợp lệ hoặc đã được sử dụng.");
      }

      const codeVerifier = decryptField(
        stateRow.code_verifier_enc,
        encryptionRing,
        `oauth_state:${provider.id}:${stateHash}`,
      );
      const tokens = await exchanger(provider, { code: input.code, codeVerifier });

      const account = await db.transaction(async (tx) => {
        let userId = input.linkUserId;
        let newlyCreated = false;
        if (!userId) {
          const existingLink = (
            await tx.query<{ user_id: string }>(
              "SELECT user_id FROM oauth_accounts WHERE provider=$1 AND provider_subject=$2",
              [provider.id, tokens.subject],
            )
          ).rows[0];
          if (existingLink) {
            userId = existingLink.user_id;
          } else {
            const safeEmail =
              tokens.email?.trim().toLowerCase() ||
              `${provider.id}.${hashToken(tokens.subject).slice(0, 16)}@oauth.local`;
            const byEmail = (
              await tx.query<{ id: string }>("SELECT id FROM users WHERE email=$1", [safeEmail])
            ).rows[0];
            if (byEmail) {
              userId = byEmail.id;
            } else {
              userId = randomUUID();
              newlyCreated = true;
              const unusableHash = await hashPassword(randomBytes(32).toString("hex"));
              await tx.query(
                "INSERT INTO users(id,name,email,password_hash) VALUES ($1,$2,$3,$4)",
                [userId, (tokens.name ?? "Learner").slice(0, 80), safeEmail, unusableHash],
              );
            }
          }
        }

        if (!newlyCreated) {
          const userRow = (
            await tx.query<{
              id: string;
              role: string;
              status: string;
              totp_enabled: boolean;
            }>(
              "SELECT id, role, status, totp_enabled FROM users WHERE id=$1 FOR UPDATE",
              [userId],
            )
          ).rows[0];
          if (!userRow || userRow.status !== "active") {
            throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
          }
          const adminRequireMfa =
            process.env.ADMIN_REQUIRE_MFA === "true" ||
            process.env.ADMIN_REQUIRE_MFA === "1";
          if (
            Boolean(userRow.totp_enabled) ||
            (adminRequireMfa && userRow.role === "admin")
          ) {
            throw new AppError(
              401,
              "MFA_REQUIRED",
              "Multi-factor authentication code is required.",
            );
          }
        }

        const aad = `oauth_account:${userId}:${provider.id}:${tokens.subject}`;
        const encAccess = encryptField(tokens.accessToken, encryptionRing, aad);
        const encRefresh = tokens.refreshToken
          ? encryptField(tokens.refreshToken, encryptionRing, aad)
          : null;

        await tx.query(
          `INSERT INTO oauth_accounts(id,user_id,provider,provider_subject,access_token_enc,refresh_token_enc)
           VALUES ($1,$2,$3,$4,$5,$6)
           ON CONFLICT(provider, provider_subject) DO UPDATE SET
             access_token_enc = EXCLUDED.access_token_enc,
             refresh_token_enc = EXCLUDED.refresh_token_enc,
             updated_at = now()`,
          [randomUUID(), userId, provider.id, tokens.subject, encAccess, encRefresh],
        );

        const sessionToken = randomBytes(32).toString("base64url");
        await tx.query(
          "INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES ($1,$2,$3,$4)",
          [randomUUID(), userId, hashToken(sessionToken), new Date(Date.now() + 30 * 86400 * 1000).toISOString()],
        );

        return {
          userId,
          provider: provider.id,
          subject: tokens.subject,
          sessionToken,
          encryptedAtRest: true,
        };
      });

      return account;
    },
  };
}
