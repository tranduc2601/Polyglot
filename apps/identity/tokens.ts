import { randomBytes, randomUUID } from "node:crypto";
import { advisoryLock, type Database } from "../../packages/runtime/database.js";
import { signAccessJwt, type JwtKeyRing } from "../../packages/runtime/jwt.js";
import { AppError, hashToken, type Principal } from "../../packages/runtime/security.js";

const DEFAULT_REFRESH_TTL_MS = 30 * 86400 * 1000;

export interface IssuedTokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  kid: string;
  familyId: string;
}

export async function createIdentityTokenStore(db: Database) {
  await db.migrate(
    "identity-jwt-refresh-001",
    `
    CREATE TABLE IF NOT EXISTS refresh_token_families (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id),
      session_id UUID NOT NULL REFERENCES sessions(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      revoked_at TIMESTAMPTZ,
      revoke_reason TEXT
    );
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id UUID PRIMARY KEY,
      family_id UUID NOT NULL REFERENCES refresh_token_families(id),
      user_id UUID NOT NULL REFERENCES users(id),
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS refresh_tokens_family_idx ON refresh_tokens(family_id);
    CREATE INDEX IF NOT EXISTS refresh_tokens_user_active_idx ON refresh_tokens(user_id, revoked_at);
    `,
  );

  return {
    async issueTokenPair(
      principal: Principal,
      jwtRing: JwtKeyRing,
      options: { ttlSeconds?: number; refreshTtlMs?: number } = {},
    ): Promise<IssuedTokenPair> {
      const familyId = randomUUID();
      const refreshToken = randomBytes(32).toString("base64url");
      const tokenHash = hashToken(refreshToken);
      const expiresAt = new Date(
        Date.now() + Math.max(60_000, options.refreshTtlMs ?? DEFAULT_REFRESH_TTL_MS),
      ).toISOString();

      await db.transaction(async (tx) => {
        await tx.query(
          "INSERT INTO refresh_token_families(id,user_id,session_id) VALUES ($1,$2,$3)",
          [familyId, principal.userId, principal.sessionId],
        );
        await tx.query(
          "INSERT INTO refresh_tokens(id,family_id,user_id,token_hash,expires_at) VALUES ($1,$2,$3,$4,$5)",
          [randomUUID(), familyId, principal.userId, tokenHash, expiresAt],
        );
      });

      const signed = signAccessJwt(
        {
          sub: principal.userId,
          sid: principal.sessionId,
          role: principal.role,
          ttlSeconds: options.ttlSeconds,
        },
        jwtRing,
      );

      return {
        accessToken: signed.token,
        refreshToken,
        tokenType: "Bearer",
        expiresIn: signed.expiresIn,
        kid: signed.kid,
        familyId,
      };
    },

    async rotateRefreshToken(
      rawRefreshToken: string,
      jwtRing: JwtKeyRing,
      options: { ttlSeconds?: number; refreshTtlMs?: number } = {},
    ): Promise<IssuedTokenPair> {
      const tokenHash = hashToken(rawRefreshToken);

      const lookup = (
        await db.query<{
          id: string;
          family_id: string;
          user_id: string;
          session_id: string;
          role: Principal["role"];
          user_status: string;
          used_at: Date | null;
          revoked_at: Date | null;
          family_revoked_at: Date | null;
          session_revoked_at: Date | null;
          expires_at: Date;
        }>(
          `SELECT rt.id, rt.family_id, rt.user_id, f.session_id, u.role, u.status AS user_status,
                  rt.used_at, rt.revoked_at, f.revoked_at AS family_revoked_at,
                  s.revoked_at AS session_revoked_at, rt.expires_at
           FROM refresh_tokens rt
           JOIN refresh_token_families f ON f.id = rt.family_id
           JOIN sessions s ON s.id = f.session_id
           JOIN users u ON u.id = rt.user_id
           WHERE rt.token_hash = $1`,
          [tokenHash],
        )
      ).rows[0];

      if (!lookup) {
        throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
      }

      if (lookup.used_at !== null) {
        await db.transaction(async (tx) => {
          await advisoryLock(tx, db.mode, `refresh:${lookup.family_id}`);
          await tx.query(
            "UPDATE refresh_token_families SET revoked_at = COALESCE(revoked_at, now()), revoke_reason = COALESCE(revoke_reason, 'refresh_token_reuse') WHERE id = $1",
            [lookup.family_id],
          );
          await tx.query(
            "UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, now()) WHERE family_id = $1",
            [lookup.family_id],
          );
          await tx.query(
            "UPDATE sessions SET revoked_at = COALESCE(revoked_at, now()) WHERE id = $1",
            [lookup.session_id],
          );
          await tx.query(
            "INSERT INTO account_audit(id,actor,target,action) VALUES ($1,$2,$3,$4)",
            [randomUUID(), lookup.user_id, lookup.user_id, "refresh_token_reuse_revoked"],
          );
        });
        throw new AppError(
          401,
          "REFRESH_TOKEN_REUSE_DETECTED",
          "Phát hiện sử dụng lại refresh token; toàn bộ phiên làm việc đã bị thu hồi.",
        );
      }

      if (
        lookup.revoked_at !== null ||
        lookup.family_revoked_at !== null ||
        lookup.session_revoked_at !== null ||
        lookup.user_status !== "active" ||
        new Date(lookup.expires_at).getTime() <= Date.now()
      ) {
        throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn hoặc bị thu hồi.");
      }

      const nextRefreshToken = randomBytes(32).toString("base64url");
      const nextTokenHash = hashToken(nextRefreshToken);
      const nextExpiresAt = new Date(
        Date.now() + Math.max(60_000, options.refreshTtlMs ?? DEFAULT_REFRESH_TTL_MS),
      ).toISOString();

      await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `refresh:${lookup.family_id}`);
        const consumed = await tx.query<{ id: string }>(
          `UPDATE refresh_tokens
           SET used_at = now()
           WHERE id = $1 AND used_at IS NULL AND revoked_at IS NULL
           RETURNING id`,
          [lookup.id],
        );
        if (!consumed.rows.length) {
          await tx.query(
            "UPDATE refresh_token_families SET revoked_at = COALESCE(revoked_at, now()), revoke_reason = COALESCE(revoke_reason, 'refresh_token_race_reuse') WHERE id = $1",
            [lookup.family_id],
          );
          await tx.query(
            "UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, now()) WHERE family_id = $1",
            [lookup.family_id],
          );
          await tx.query(
            "UPDATE sessions SET revoked_at = COALESCE(revoked_at, now()) WHERE id = $1",
            [lookup.session_id],
          );
          throw new AppError(
            401,
            "REFRESH_TOKEN_REUSE_DETECTED",
            "Phát hiện sử dụng lại refresh token; toàn bộ phiên làm việc đã bị thu hồi.",
          );
        }

        await tx.query(
          "INSERT INTO refresh_tokens(id,family_id,user_id,token_hash,expires_at) VALUES ($1,$2,$3,$4,$5)",
          [randomUUID(), lookup.family_id, lookup.user_id, nextTokenHash, nextExpiresAt],
        );
      });

      const signed = signAccessJwt(
        {
          sub: lookup.user_id,
          sid: lookup.session_id,
          role: lookup.role,
          ttlSeconds: options.ttlSeconds,
        },
        jwtRing,
      );

      return {
        accessToken: signed.token,
        refreshToken: nextRefreshToken,
        tokenType: "Bearer",
        expiresIn: signed.expiresIn,
        kid: signed.kid,
        familyId: lookup.family_id,
      };
    },
  };
}
