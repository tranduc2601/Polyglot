import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { readClientOf, runRead, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { withTransaction } from "../../packages/runtime/concurrency.js";
import {
  AppError,
  checkPassword,
  hashPassword,
  hashToken,
  type Principal,
} from "../../packages/runtime/security.js";
import type { User, ThemeMode, PresentationMode } from "../../packages/contracts/index.js";
import { isEligibleForCommunity, isValidBirthDate } from "../../packages/contracts/age.js";

import { ianaTimezone } from "../../packages/runtime/iana-timezone.js";
import type { EncryptionKeyRing } from "../../packages/runtime/crypto-at-rest.js";
import {
  buildOtpAuthUri,
  decryptTotpSecret,
  encryptTotpSecret,
  generateTotpSecret,
  verifyTotpCode,
} from "../../packages/runtime/totp.js";

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash?: string;
  role: User["role"];
  ui_locale: string;
  timezone: string;
  timezone_changed_at: Date | null;
  timezone_revision: number;
  age_assurance: User["ageAssurance"];
  date_of_birth: string | null;
  status: string;
  theme_mode: ThemeMode;
  presentation_mode: PresentationMode;
  totp_secret_enc?: string | null;
  totp_enabled?: boolean;
  totp_last_step?: string | number | null;
}
const PUBLIC_USER_COLS =
  "u.id,u.name,u.email,u.role,u.ui_locale,u.timezone,u.timezone_changed_at,u.timezone_revision,u.age_assurance,u.date_of_birth,u.status,u.theme_mode,u.presentation_mode";
const userView = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  uiLocale: row.ui_locale,
  timezone: row.timezone,
  ianaTimezone: row.timezone,
  timezoneRevision: row.timezone_revision,
  timezoneChangeAllowedAt: row.timezone_changed_at ? new Date(+new Date(row.timezone_changed_at) + 30 * 86400000).toISOString() : null,
  ageAssurance: row.age_assurance,
  dateOfBirth: row.date_of_birth,
  themeMode: row.theme_mode,
  presentationMode: row.presentation_mode,
});
export async function createIdentityRepository(
  db: Database,
  options: {
    registerMaxPerWindow?: number;
    authLimitSecret?: string;
    requireAdminMfa?: boolean;
  } = {},
) {
  const rawRegisterMax = options.registerMaxPerWindow ?? Number(process.env.IDENTITY_REGISTER_MAX_PER_WINDOW || 15);
  const maxRegisterPerWindow = Number.isFinite(rawRegisterMax) && rawRegisterMax > 0 ? Math.trunc(rawRegisterMax) : 15;
  const authLimitSecret =
    options.authLimitSecret ||
    process.env.INTERNAL_SECRET ||
    "polyglot-auth-limit-default";
  const authLimitKey = (label: string) =>
    createHmac("sha256", authLimitSecret).update(label).digest("hex");
  await db.migrate(
    "identity-001",
    `
    CREATE TABLE users (
      id UUID PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'learner' CHECK(role IN ('learner','editor','admin')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
      ui_locale TEXT NOT NULL DEFAULT 'vi', timezone TEXT NOT NULL DEFAULT 'Asia/Saigon',
      age_assurance TEXT NOT NULL DEFAULT 'unverified' CHECK(age_assurance IN ('unverified','verified')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE sessions (
      id UUID PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id), token_hash TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL, revoked_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX sessions_user_idx ON sessions(user_id);
    CREATE TABLE auth_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, window_start TIMESTAMPTZ NOT NULL DEFAULT now());
  `,
  );
  await db.migrate(
    "identity-002",
    "CREATE TABLE account_audit(id UUID PRIMARY KEY,actor UUID NOT NULL,target UUID NOT NULL,action TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());",
  );
  await db.migrate(
    "identity-003",
    "ALTER TABLE users ADD COLUMN date_of_birth TEXT CHECK(date_of_birth IS NULL OR (date_of_birth ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' AND date_of_birth::date <= CURRENT_DATE));",
  );
  await db.migrate(
    "identity-004",
    "ALTER TABLE users ADD COLUMN theme_mode TEXT NOT NULL DEFAULT 'system' CHECK(theme_mode IN ('light','dark','system'));",
  );
  await db.migrate(
    "identity-006",
    "ALTER TABLE users ADD COLUMN presentation_mode TEXT NOT NULL DEFAULT 'basic' CHECK(presentation_mode IN ('basic','cinematic'));",
  );
  await db.migrate("identity-timezone-v5a-001", "ALTER TABLE users ADD COLUMN timezone_changed_at TIMESTAMPTZ,ADD COLUMN timezone_revision INTEGER NOT NULL DEFAULT 0 CHECK(timezone_revision>=0)");
  await db.migrate(
    "identity-indexes-v5c-001",
    `
    CREATE INDEX IF NOT EXISTS sessions_active_user_idx ON sessions(user_id, expires_at DESC) WHERE revoked_at IS NULL;
    CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions(expires_at) WHERE revoked_at IS NULL;
    CREATE INDEX IF NOT EXISTS auth_limits_window_idx ON auth_limits(window_start);
    CREATE INDEX IF NOT EXISTS account_audit_actor_idx ON account_audit(actor, created_at DESC);
    `,
  );
  await db.migrate(
    "identity-indexes-v6-001",
    "CREATE INDEX IF NOT EXISTS users_created_at_idx ON users(created_at DESC);",
  );
  await db.migrate(
    "identity-erasure-v1",
    `
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check;
    ALTER TABLE users ADD CONSTRAINT users_status_check CHECK(status IN ('active','disabled','deleting','deleted'));
    `,
  );
  await db.migrate(
    "identity-mfa-v1",
    `
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT,
      ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS totp_last_step BIGINT;
    `,
  );
  async function createSession(user: User, client: SqlClient = db) {
    const sessionToken = randomBytes(32).toString("base64url");
    await client.query(
      "INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES ($1,$2,$3,now()+interval '30 days')",
      [randomUUID(), user.id, hashToken(sessionToken)],
    );
    return { user, sessionToken };
  }
  const principalFromRow = (row: UserRow, sessionId: string): Principal => ({
    userId: row.id,
    role: row.role,
    sessionId,
    ianaTimezone: row.timezone,
    timezoneRevision: row.timezone_revision,
    communityEligible: row.role === "admin" || isEligibleForCommunity(row.date_of_birth),
  });
  async function inspect(token: string) {
    const result = await db.query<UserRow & { session_id: string }>(
      `SELECT ${PUBLIC_USER_COLS},s.id AS session_id FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now() AND u.status='active'`,
      [hashToken(token)],
    );
    const row = result.rows[0];
    if (!row)
      throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
    return {
      user: userView(row),
      principal: principalFromRow(row, row.session_id),
    };
  }
  async function verifySessionPrincipal(principal: Principal, client: SqlClient = db) {
    const row = (
      await client.query<UserRow & { session_id: string }>(
        `SELECT ${PUBLIC_USER_COLS},s.id AS session_id FROM users u JOIN sessions s ON s.user_id=u.id
        WHERE u.id=$1 AND s.id=$2 AND s.revoked_at IS NULL AND s.expires_at>now() AND u.status='active'`,
        [principal.userId, principal.sessionId],
      )
    ).rows[0];
    if (!row)
      throw new AppError(
        401,
        "SESSION_EXPIRED",
        "Phiên đăng nhập đã hết hạn.",
      );
    return {
      user: userView(row),
      principal: {
        ...principal,
        ...principalFromRow(row, row.session_id),
      } satisfies Principal,
    };
  }
  async function enforceMfaAttemptLimit(userId: string) {
    const mfaLimitKey = authLimitKey(`mfa:${userId}`);
    const attempt = (
      await db.query<{ attempts: number; seconds: number }>(
        `INSERT INTO auth_limits(key,attempts) VALUES ($1,1)
         ON CONFLICT(key) DO UPDATE SET
           attempts=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE auth_limits.attempts+1 END,
           window_start=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN now() ELSE auth_limits.window_start END
         RETURNING attempts, GREATEST(1, ceil(extract(epoch FROM (window_start + interval '15 minutes') - clock_timestamp())))::int AS seconds`,
        [mfaLimitKey],
      )
    ).rows[0]!;
    if (attempt.attempts > 10) {
      throw new AppError(
        429,
        "RATE_LIMITED",
        "Quá nhiều lần thử xác thực 2FA. Hãy đợi rồi thử lại.",
        { retryAfterSeconds: attempt.seconds },
      );
    }
    return mfaLimitKey;
  }
  return {
    async register(
      input: {
        name: string;
        email: string;
        password: string;
        uiLocale?: string;
        dateOfBirth?: string;
      },
      address?: string,
    ) {
      const email = input.email.trim().toLowerCase();
      if (
        input.dateOfBirth !== undefined &&
        !isValidBirthDate(input.dateOfBirth)
      )
        throw new AppError(400, "INVALID_BIRTH_DATE", "Ngày sinh chưa hợp lệ.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !input.name.trim())
        throw new AppError(400, "INVALID_INPUT", "Tên hoặc email chưa hợp lệ.");
      if (address) {
        const registerIpKey = authLimitKey(`register-ip:${address}`);
        const ipAttempt = (
          await db.query<{ attempts: number; seconds: number }>(
            `INSERT INTO auth_limits(key,attempts) VALUES ($1,1)
             ON CONFLICT(key) DO UPDATE SET
               attempts=CASE WHEN auth_limits.window_start<now()-interval '10 minutes' THEN 1 ELSE auth_limits.attempts+1 END,
               window_start=CASE WHEN auth_limits.window_start<now()-interval '10 minutes' THEN now() ELSE auth_limits.window_start END
             RETURNING attempts, GREATEST(1, ceil(extract(epoch FROM (window_start + interval '10 minutes') - clock_timestamp())))::int AS seconds`,
            [registerIpKey],
          )
        ).rows[0]!;
        if (ipAttempt.attempts > maxRegisterPerWindow) {
          throw new AppError(
            429,
            "REGISTER_COOLDOWN",
            "Quá nhiều yêu cầu đăng ký từ địa chỉ này. Hãy đợi một chút rồi thử lại.",
            { retryAfterSeconds: ipAttempt.seconds },
          );
        }
      }
      const passwordHash = await hashPassword(input.password);
      try {
        return await db.transaction(async (tx) => {
          const row = (
            await tx.query<UserRow>(
              "INSERT INTO users(id,name,email,password_hash,ui_locale,date_of_birth) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *",
              [
                randomUUID(),
                input.name.trim(),
                email,
                passwordHash,
                input.uiLocale ?? "vi",
                input.dateOfBirth ?? null,
              ],
            )
          ).rows[0]!;
          return createSession(userView(row), tx);
        });
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === "23505"
        )
          throw new AppError(409, "EMAIL_EXISTS", "Email này đã được đăng ký.");
        throw error;
      }
    },
    async login(
      input: { email: string; password: string; totpCode?: string },
      address: string,
      encryptionKeyRing?: EncryptionKeyRing,
    ) {
      const email = input.email.trim().toLowerCase();
      const ipEmailKey = authLimitKey(`${address}:${email}`);
      const emailOnlyKey = authLimitKey(`email:${email}`);
      const [ipAttempts, accountAttempts] = await Promise.all([
        db.query<{ attempts: number; seconds: number }>(
          `INSERT INTO auth_limits(key,attempts) VALUES ($1,1)
        ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN auth_limits.window_start<now()-interval '10 minutes' THEN 1 ELSE auth_limits.attempts+1 END,
        window_start=CASE WHEN auth_limits.window_start<now()-interval '10 minutes' THEN now() ELSE auth_limits.window_start END
        RETURNING attempts, GREATEST(1, ceil(extract(epoch FROM (window_start + interval '10 minutes') - clock_timestamp())))::int AS seconds`,
          [ipEmailKey],
        ).then((r) => r.rows[0]!),
        db.query<{ attempts: number; seconds: number }>(
          `INSERT INTO auth_limits(key,attempts) VALUES ($1,1)
        ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE auth_limits.attempts+1 END,
        window_start=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN now() ELSE auth_limits.window_start END
        RETURNING attempts, GREATEST(1, ceil(extract(epoch FROM (window_start + interval '15 minutes') - clock_timestamp())))::int AS seconds`,
          [emailOnlyKey],
        ).then((r) => r.rows[0]!),
      ]);
      if (ipAttempts.attempts > 10 || accountAttempts.attempts > 20) {
        const retryAfterSeconds = Math.max(
          ipAttempts.attempts > 10 ? ipAttempts.seconds : 0,
          accountAttempts.attempts > 20 ? accountAttempts.seconds : 0,
        );
        throw new AppError(
          429,
          "LOGIN_COOLDOWN",
          "Hãy đợi một chút rồi đăng nhập lại.",
          { retryAfterSeconds },
        );
      }
      const row = (
        await db.query<UserRow>(
          "SELECT id, name, email, password_hash, role, ui_locale, timezone, timezone_changed_at, timezone_revision, age_assurance, date_of_birth, status, theme_mode, presentation_mode, totp_secret_enc, totp_enabled, totp_last_step FROM users WHERE email=$1",
          [email],
        )
      ).rows[0];
      const fallbackHash =
        "scrypt$32768$8$1$5a14d88938521f41e3c0047d2cf38678$" + "00".repeat(64);
      const valid = await checkPassword(
        input.password,
        row?.password_hash ?? fallbackHash,
      );
      if (!row || !valid || row.status !== "active")
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "Email hoặc mật khẩu chưa đúng.",
        );
      const adminRequireMfa =
        options.requireAdminMfa ??
        (process.env.ADMIN_REQUIRE_MFA === "true" ||
          process.env.ADMIN_REQUIRE_MFA === "1");
      const mfaRequired =
        Boolean(row.totp_enabled) || (adminRequireMfa && row.role === "admin");
      if (mfaRequired) {
        const suppliedCode =
          typeof input.totpCode === "string" ? input.totpCode.trim() : "";
        if (!suppliedCode) {
          throw new AppError(401, "MFA_REQUIRED", "Multi-factor authentication code is required.");
        }
        if (!row.totp_secret_enc || !encryptionKeyRing) {
          throw new AppError(401, "INVALID_MFA_CODE", "Invalid authentication code.");
        }
        await db.transaction(async (tx) => {
          const locked = (
            await tx.query<{
              id: string;
              totp_secret_enc: string | null;
              totp_last_step: string | number | null;
            }>(
              "SELECT id, totp_secret_enc, totp_last_step FROM users WHERE id=$1 AND status='active' FOR UPDATE",
              [row.id],
            )
          ).rows[0];
          if (!locked || !locked.totp_secret_enc) {
            throw new AppError(401, "INVALID_MFA_CODE", "Invalid authentication code.");
          }
          const secretBase32 = decryptTotpSecret(
            locked.totp_secret_enc,
            encryptionKeyRing,
            locked.id,
          );
          const lastUsedStep =
            locked.totp_last_step === null || locked.totp_last_step === undefined
              ? null
              : Number(locked.totp_last_step);
          const checked = verifyTotpCode(secretBase32, suppliedCode, {
            lastUsedStep,
          });
          if (!checked.valid || checked.matchedStep === null) {
            throw new AppError(401, "INVALID_MFA_CODE", "Invalid or replayed authentication code.");
          }
          await tx.query("UPDATE users SET totp_last_step=$2 WHERE id=$1", [
            locked.id,
            checked.matchedStep,
          ]);
        });
      }
      await db.query("DELETE FROM auth_limits WHERE key IN ($1,$2) OR window_start < now() - interval '1 hour'", [ipEmailKey, emailOnlyKey]);
      return createSession(userView(row));
    },
    async setupTotp(principal: Principal, encryptionKeyRing: EncryptionKeyRing) {
      const secretBase32 = generateTotpSecret();
      return db.transaction(async (tx) => {
        const user = (
          await tx.query<{ id: string; email: string; totp_enabled: boolean }>(
            "SELECT id, email, totp_enabled FROM users WHERE id=$1 AND status='active' FOR UPDATE",
            [principal.userId],
          )
        ).rows[0];
        if (!user) {
          throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
        }
        if (user.totp_enabled) {
          throw new AppError(
            409,
            "MFA_ALREADY_ENABLED",
            "Disable current TOTP MFA before setting up a new secret.",
          );
        }
        const encrypted = encryptTotpSecret(
          secretBase32,
          encryptionKeyRing,
          user.id,
        );
        await tx.query(
          "UPDATE users SET totp_secret_enc=$2, totp_enabled=false, totp_last_step=NULL WHERE id=$1",
          [user.id, encrypted],
        );
        await tx.query(
          "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, user.id, "mfa.totp_setup"],
        );
        return {
          secret: secretBase32,
          otpauthUri: buildOtpAuthUri({
            secret: secretBase32,
            accountName: user.email,
          }),
          enabled: false,
        };
      });
    },
    async enableTotp(
      principal: Principal,
      totpCode: string,
      encryptionKeyRing: EncryptionKeyRing,
    ) {
      const mfaLimitKey = await enforceMfaAttemptLimit(principal.userId);
      return db.transaction(async (tx) => {
        const user = (
          await tx.query<{
            id: string;
            totp_secret_enc: string | null;
            totp_last_step: string | number | null;
          }>(
            "SELECT id, totp_secret_enc, totp_last_step FROM users WHERE id=$1 AND status='active' FOR UPDATE",
            [principal.userId],
          )
        ).rows[0];
        if (!user) {
          throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
        }
        if (!user.totp_secret_enc) {
          throw new AppError(400, "INVALID_INPUT", "TOTP setup must be initiated first.");
        }
        const secretBase32 = decryptTotpSecret(
          user.totp_secret_enc,
          encryptionKeyRing,
          user.id,
        );
        const lastUsedStep =
          user.totp_last_step === null || user.totp_last_step === undefined
            ? null
            : Number(user.totp_last_step);
        const checked = verifyTotpCode(secretBase32, totpCode, {
          lastUsedStep,
        });
        if (!checked.valid || checked.matchedStep === null) {
          throw new AppError(401, "INVALID_MFA_CODE", "Invalid authentication code.");
        }
        await tx.query(
          "UPDATE users SET totp_enabled=true, totp_last_step=$2 WHERE id=$1",
          [user.id, checked.matchedStep],
        );
        await tx.query("DELETE FROM auth_limits WHERE key=$1", [mfaLimitKey]);
        await tx.query(
          "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, user.id, "mfa.totp_enabled"],
        );
        return { enabled: true };
      });
    },
    async disableTotp(
      principal: Principal,
      input: { currentPassword: string; totpCode: string },
      encryptionKeyRing: EncryptionKeyRing,
    ) {
      const mfaLimitKey = await enforceMfaAttemptLimit(principal.userId);
      return db.transaction(async (tx) => {
        const user = (
          await tx.query<{
            id: string;
            password_hash: string;
            totp_secret_enc: string | null;
            totp_enabled: boolean;
            totp_last_step: string | number | null;
          }>(
            "SELECT id, password_hash, totp_secret_enc, totp_enabled, totp_last_step FROM users WHERE id=$1 AND status='active' FOR UPDATE",
            [principal.userId],
          )
        ).rows[0];
        if (!user) {
          throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
        }
        const passwordOk = await checkPassword(
          input.currentPassword,
          user.password_hash,
        );
        if (!passwordOk) {
          throw new AppError(401, "INVALID_CREDENTIALS", "Mật khẩu hiện tại chưa đúng.");
        }
        if (!user.totp_enabled || !user.totp_secret_enc) {
          throw new AppError(401, "INVALID_MFA_CODE", "Invalid authentication code.");
        }
        const secretBase32 = decryptTotpSecret(
          user.totp_secret_enc,
          encryptionKeyRing,
          user.id,
        );
        const lastUsedStep =
          user.totp_last_step === null || user.totp_last_step === undefined
            ? null
            : Number(user.totp_last_step);
        const checked = verifyTotpCode(secretBase32, input.totpCode, {
          lastUsedStep,
        });
        if (!checked.valid || checked.matchedStep === null) {
          throw new AppError(401, "INVALID_MFA_CODE", "Invalid or replayed authentication code.");
        }
        await tx.query(
          "UPDATE users SET totp_secret_enc=NULL, totp_enabled=false, totp_last_step=NULL WHERE id=$1",
          [user.id],
        );
        await tx.query("DELETE FROM auth_limits WHERE key=$1", [mfaLimitKey]);
        await tx.query(
          "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, user.id, "mfa.totp_disabled"],
        );
        return { enabled: false };
      });
    },
    inspect,
    async accounts() {
      return (
        await runRead<UserRow>(
          db,
          `SELECT ${PUBLIC_USER_COLS} FROM users u ORDER BY u.created_at DESC LIMIT 100`,
        )
      ).rows.map((row) => ({ ...userView(row), status: row.status }));
    },
    async accountStatus(
      principal: Principal,
      id: string,
      status: "active" | "disabled",
    ) {
      if (id === principal.userId)
        throw new AppError(
          409,
          "SELF_MODIFICATION",
          "Không thể tự khóa tài khoản quản trị đang dùng.",
        );
      return db.transaction(async (tx) => {
        const row = (
          await tx.query<UserRow>(
            "UPDATE users SET status=$2 WHERE id=$1 RETURNING *",
            [id, status],
          )
        ).rows[0];
        if (!row)
          throw new AppError(
            404,
            "ACCOUNT_NOT_FOUND",
            "Không tìm thấy tài khoản.",
          );
        if (status === "disabled")
          await tx.query(
            "UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
            [id],
          );
        await tx.query(
          "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, id, `status.${status}`],
        );
        return { ...userView(row), status };
      });
    },
    async logout(token: string) {
      await db.query(
        "UPDATE sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL",
        [hashToken(token)],
      );
    },
    async current(principal: Principal) {
      return (await verifySessionPrincipal(principal, readClientOf(db))).user;
    },
    verifySessionPrincipal,
    async preferences(
      principal: Principal,
      input: {
        uiLocale?: string;
        timezone?: string;
        ianaTimezone?: string;
        dateOfBirth?: string;
        themeMode?: ThemeMode;
        presentationMode?: PresentationMode;
      },
    ) {
      if (
        input.dateOfBirth !== undefined &&
        !isValidBirthDate(input.dateOfBirth)
      )
        throw new AppError(400, "INVALID_BIRTH_DATE", "Ngày sinh chưa hợp lệ.");
      const requestedZone = input.ianaTimezone ?? input.timezone;
      const zone = requestedZone === undefined ? undefined : ianaTimezone(requestedZone);
      if (input.ianaTimezone !== undefined && input.timezone !== undefined && ianaTimezone(input.ianaTimezone) !== ianaTimezone(input.timezone))
        throw new AppError(400, "INVALID_TIMEZONE", "Conflicting timezone fields.");
      return withTransaction(
        db,
        async (tx) => {
        const current = (
          await tx.query<UserRow>(
            `SELECT ${PUBLIC_USER_COLS.replaceAll("u.", "")} FROM users WHERE id=$1 AND status='active' FOR UPDATE`,
            [principal.userId],
          )
        ).rows[0];
        if (!current)
          throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
        const birthChanging = input.dateOfBirth !== undefined && input.dateOfBirth !== current.date_of_birth;
        if (birthChanging && current.date_of_birth) {
          throw new AppError(403, "BIRTH_DATE_LOCKED", "Ngày sinh đã được ghi nhận và khóa thay đổi.");
        }
        const changing = zone !== undefined && zone !== ianaTimezone(current.timezone);
        if (changing) {
          const window = (await tx.query<{ until_at: Date; seconds: number }>(`SELECT timezone_changed_at+interval '720 hours' AS until_at,
            GREATEST(1,ceil(extract(epoch FROM timezone_changed_at+interval '720 hours'-clock_timestamp())))::int AS seconds
            FROM users WHERE id=$1 AND timezone_changed_at+interval '720 hours'>clock_timestamp()`, [principal.userId])).rows[0];
          if (window) throw new AppError(429, "TIMEZONE_CHANGE_COOLDOWN", "Timezone changes are limited to once every30days.", {
            cooldownUntil: window.until_at.toISOString(), reason: "timezone_change_window", retryAfterSeconds: window.seconds,
          });
        }
        const row = (await tx.query<UserRow>(`UPDATE users SET ui_locale=COALESCE($2,ui_locale),
          timezone_changed_at=CASE WHEN $7::boolean THEN clock_timestamp() ELSE timezone_changed_at END,
          timezone_revision=timezone_revision+CASE WHEN $7::boolean THEN 1 ELSE 0 END,
          timezone=COALESCE($3,timezone),date_of_birth=COALESCE($4,date_of_birth),theme_mode=COALESCE($5,theme_mode),presentation_mode=COALESCE($6,presentation_mode)
          WHERE id=$1 RETURNING *`, [principal.userId, input.uiLocale ?? null, zone ?? null, input.dateOfBirth ?? null, input.themeMode ?? null, input.presentationMode ?? null, changing])).rows[0]!;
        if (birthChanging) {
          await tx.query(
            "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
            [randomUUID(), principal.userId, principal.userId, "dob.updated"],
          );
        }
          return userView(row);
        },
        { lockKeys: [`user-pref:${principal.userId}`] },
      );
    },
    async recordInternalAudit(actor: string, target: string, action: string) {
      await db.query(
        "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
        [randomUUID(), actor, target, action],
      );
    },
    async sessions(principal: Principal) {
      return (
        await runRead<{ id: string; created_at: Date; expires_at: Date }>(
          db,
          `SELECT id, created_at, expires_at
           FROM sessions
           WHERE user_id=$1 AND revoked_at IS NULL AND expires_at > now()
           ORDER BY created_at DESC
           LIMIT 50`,
          [principal.userId],
        )
      ).rows.map((s) => ({
        id: s.id,
        current: s.id === principal.sessionId,
        createdAt: new Date(s.created_at).toISOString(),
        expiresAt: new Date(s.expires_at).toISOString(),
      }));
    },
    async revokeSession(principal: Principal, sessionId: string) {
      if (sessionId === principal.sessionId) {
        throw new AppError(409, "SELF_MODIFICATION", "Use logout to end the current session.");
      }
      const res = await db.query(
        "UPDATE sessions SET revoked_at=now() WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL RETURNING id",
        [sessionId, principal.userId],
      );
      if (!res.rows.length) {
        throw new AppError(404, "SESSION_NOT_FOUND", "Session not found.");
      }
      return { revoked: true, id: sessionId };
    },
    async changePassword(
      principal: Principal,
      input: { currentPassword: string; newPassword: string },
    ) {
      const nextHash = await hashPassword(input.newPassword);
      const pwdLimitKey = authLimitKey(`pwd:${principal.userId}`);
      const attempt = (
        await db.query<{ attempts: number; seconds: number }>(
          `INSERT INTO auth_limits(key,attempts) VALUES ($1,1)
           ON CONFLICT(key) DO UPDATE SET
             attempts=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE auth_limits.attempts+1 END,
             window_start=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN now() ELSE auth_limits.window_start END
           RETURNING attempts, GREATEST(1, ceil(extract(epoch FROM (window_start + interval '15 minutes') - clock_timestamp())))::int AS seconds`,
          [pwdLimitKey],
        )
      ).rows[0]!;
      if (attempt.attempts > 10) {
        throw new AppError(
          429,
          "RATE_LIMITED",
          "Quá nhiều lần thử đổi mật khẩu. Hãy đợi rồi thử lại.",
          { retryAfterSeconds: attempt.seconds },
        );
      }
      return db.transaction(async (tx) => {
        const user = (
          await tx.query<{ id: string; password_hash: string }>(
            "SELECT id, password_hash FROM users WHERE id=$1 AND status='active' FOR UPDATE",
            [principal.userId],
          )
        ).rows[0];
        if (!user) throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
        const valid = await checkPassword(input.currentPassword, user.password_hash);
        if (!valid) throw new AppError(401, "INVALID_CREDENTIALS", "Mật khẩu hiện tại chưa đúng.");
        await tx.query("UPDATE users SET password_hash=$2 WHERE id=$1", [principal.userId, nextHash]);
        await tx.query("DELETE FROM auth_limits WHERE key=$1", [pwdLimitKey]);
        await tx.query(
          "UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND id<>$2 AND revoked_at IS NULL",
          [principal.userId, principal.sessionId],
        );
        await tx.query(
          "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
          [randomUUID(), principal.userId, principal.userId, "password.changed"],
        );
        return { changed: true };
      });
    },
    async beginErasure(userId: string, currentPassword: string) {
      const eraseLimitKey = authLimitKey(`erase:${userId}`);
      const attempt = (
        await db.query<{ attempts: number; seconds: number }>(
          `INSERT INTO auth_limits(key,attempts) VALUES ($1,1)
           ON CONFLICT(key) DO UPDATE SET
             attempts=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE auth_limits.attempts+1 END,
             window_start=CASE WHEN auth_limits.window_start<now()-interval '15 minutes' THEN now() ELSE auth_limits.window_start END
           RETURNING attempts, GREATEST(1, ceil(extract(epoch FROM (window_start + interval '15 minutes') - clock_timestamp())))::int AS seconds`,
          [eraseLimitKey],
        )
      ).rows[0]!;
      if (attempt.attempts > 10) {
        throw new AppError(
          429,
          "RATE_LIMITED",
          "Quá nhiều lần thử xóa tài khoản. Hãy đợi rồi thử lại.",
          { retryAfterSeconds: attempt.seconds },
        );
      }
      return db.transaction(async (tx) => {
        const user = (
          await tx.query<{ id: string; password_hash: string; status: string }>(
            "SELECT id, password_hash, status FROM users WHERE id=$1 FOR UPDATE",
            [userId],
          )
        ).rows[0];
        if (!user || user.status !== "active") {
          throw new AppError(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn.");
        }
        const valid = await checkPassword(currentPassword, user.password_hash);
        if (!valid) {
          throw new AppError(401, "INVALID_CREDENTIALS", "Mật khẩu hiện tại chưa đúng.");
        }
        await tx.query("UPDATE users SET status='deleting' WHERE id=$1", [userId]);
        await tx.query(
          "UPDATE sessions SET revoked_at=COALESCE(revoked_at, now()) WHERE user_id=$1 AND revoked_at IS NULL",
          [userId],
        );
        const hasFamilies = (
          await tx.query<{ name: string | null }>("SELECT to_regclass('refresh_token_families') AS name")
        ).rows[0]?.name;
        if (hasFamilies) {
          await tx.query(
            "UPDATE refresh_token_families SET revoked_at=COALESCE(revoked_at, now()), revoke_reason=COALESCE(revoke_reason, 'account_erasure') WHERE user_id=$1 AND revoked_at IS NULL",
            [userId],
          );
          await tx.query(
            "UPDATE refresh_tokens SET revoked_at=COALESCE(revoked_at, now()) WHERE user_id=$1 AND revoked_at IS NULL",
            [userId],
          );
        }
        await tx.query("DELETE FROM auth_limits WHERE key=$1", [eraseLimitKey]);
        return { started: true, tombstoneUserId: randomUUID() };
      });
    },
    async finalizeErasure(userId: string) {
      const scrubbedHash = await hashPassword(randomBytes(32).toString("hex"));
      const redactedEmail = `deleted-${userId}@redacted.invalid`;
      return db.transaction(async (tx) => {
        const user = (
          await tx.query<{ id: string }>("SELECT id FROM users WHERE id=$1 FOR UPDATE", [userId])
        ).rows[0];
        if (!user) {
          throw new AppError(404, "ACCOUNT_NOT_FOUND", "Không tìm thấy tài khoản.");
        }
        const hasTable = async (tableName: string) =>
          Boolean(
            (await tx.query<{ name: string | null }>("SELECT to_regclass($1) AS name", [tableName]))
              .rows[0]?.name,
          );
        if (await hasTable("oauth_accounts")) {
          await tx.query("DELETE FROM oauth_accounts WHERE user_id=$1", [userId]);
        }
        if (await hasTable("refresh_tokens")) {
          await tx.query("DELETE FROM refresh_tokens WHERE user_id=$1", [userId]);
        }
        if (await hasTable("refresh_token_families")) {
          await tx.query("DELETE FROM refresh_token_families WHERE user_id=$1", [userId]);
        }
        await tx.query("DELETE FROM sessions WHERE user_id=$1", [userId]);
        if (await hasTable("product_feedback")) {
          await tx.query("DELETE FROM product_feedback WHERE user_id=$1", [userId]);
        }
        if (await hasTable("api_idempotency_keys")) {
          await tx.query("DELETE FROM api_idempotency_keys WHERE user_id=$1::text", [userId]);
        }
        await tx.query(
          "UPDATE users SET email=$2, name='Deleted User', date_of_birth=NULL, password_hash=$3, status='deleted', totp_secret_enc=NULL, totp_enabled=false, totp_last_step=NULL WHERE id=$1",
          [userId, redactedEmail, scrubbedHash],
        );
        await tx.query(
          "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,'account_erased')",
          [randomUUID(), userId, userId],
        );
        return { erased: true, userId, status: "deleted" as const };
      });
    },
    async exportUserData(userId: string) {
      const hasTable = async (tableName: string) =>
        Boolean(
          (await runRead<{ name: string | null }>(db, "SELECT to_regclass($1) AS name", [tableName]))
            .rows[0]?.name,
        );
      const userRow = (
        await runRead<UserRow & { created_at: Date }>(
          db,
          `SELECT ${PUBLIC_USER_COLS},u.created_at FROM users u WHERE u.id=$1`,
          [userId],
        )
      ).rows[0];
      if (!userRow) {
        throw new AppError(404, "ACCOUNT_NOT_FOUND", "Không tìm thấy tài khoản.");
      }
      const [sessions, hasOAuth, hasFeedback] = await Promise.all([
        runRead<{ id: string; created_at: Date; expires_at: Date; revoked_at: Date | null }>(
          db,
          "SELECT id, created_at, expires_at, revoked_at FROM sessions WHERE user_id=$1 ORDER BY created_at DESC",
          [userId],
        ).then((r) =>
          r.rows.map((s) => ({
            id: s.id,
            createdAt: new Date(s.created_at).toISOString(),
            expiresAt: new Date(s.expires_at).toISOString(),
            revokedAt: s.revoked_at ? new Date(s.revoked_at).toISOString() : null,
          })),
        ),
        hasTable("oauth_accounts"),
        hasTable("product_feedback"),
      ]);
      const [oauthAccounts, feedback] = await Promise.all([
        hasOAuth
          ? runRead<{ id: string; provider: string; created_at: Date; updated_at: Date }>(
              db,
              "SELECT id, provider, created_at, updated_at FROM oauth_accounts WHERE user_id=$1 ORDER BY created_at DESC",
              [userId],
            ).then((r) =>
              r.rows.map((o) => ({
                id: o.id,
                provider: o.provider,
                createdAt: new Date(o.created_at).toISOString(),
                updatedAt: new Date(o.updated_at).toISOString(),
              })),
            )
          : Promise.resolve([]),
        hasFeedback
          ? runRead<{
              id: string;
              category: string;
              message: string;
              page_ref: string | null;
              status: string;
              revision: number;
              created_at: Date;
            }>(
              db,
              "SELECT id, category, message, page_ref, status, revision, created_at FROM product_feedback WHERE user_id=$1 ORDER BY created_at DESC",
              [userId],
            ).then((r) =>
              r.rows.map((f) => ({
                id: f.id,
                category: f.category,
                message: f.message,
                pageRef: f.page_ref,
                status: f.status,
                revision: f.revision,
                createdAt: new Date(f.created_at).toISOString(),
              })),
            )
          : Promise.resolve([]),
      ]);
      return {
        profile: {
          ...userView(userRow),
          status: userRow.status,
          createdAt: new Date(userRow.created_at).toISOString(),
        },
        sessions,
        oauthAccounts,
        feedback,
      };
    },
  };
}
