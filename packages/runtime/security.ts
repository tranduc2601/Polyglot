import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

export const sha256Json = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

export interface Principal {
  userId: string;
  role: "learner" | "editor" | "admin";
  sessionId: string;
  deviceFingerprint?: string;
  ipFingerprint?: string;
  freshDevice?: boolean;
  ianaTimezone?: string;
  timezoneRevision?: number;
}
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const scryptAsync = (
  password: string,
  salt: string,
  keylen: number,
  options?: { N?: number; r?: number; p?: number; maxmem?: number },
): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, options ?? {}, (err, derived) => {
      if (err) reject(err);
      else resolve(derived);
    });
  });

export function constantTimeEqual(a: string | undefined, b: string): boolean {
  if (typeof a !== "string") return false;
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}
export function signAssertion(
  principal: Principal,
  secret: string,
  // Backdate issuance conservatively; verification still rejects future and expired claims.
  now = Math.floor(Date.now() / 1000) - 1,
): string {
  const body = Buffer.from(
    JSON.stringify({
      ...principal,
      iat: now,
      exp: now + 60,
      aud: "polyglot-internal",
    }),
  ).toString("base64url");
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}
export function verifyAssertion(
  token: string,
  secretOrSecrets: string | readonly string[],
  now = Math.floor(Date.now() / 1000),
): Principal | null {
  try {
    const [body, signature, extra] = token.split(".");
    if (!body || !signature || extra || token.length > 2000) return null;
    const secrets = Array.isArray(secretOrSecrets) ? secretOrSecrets : [secretOrSecrets];
    const actual = Buffer.from(signature, "base64url");
    let matched = false;
    for (const candidate of secrets) {
      if (!candidate) continue;
      const expected = createHmac("sha256", candidate).update(body).digest();
      if (actual.length === expected.length && timingSafeEqual(actual, expected)) {
        matched = true;
        break;
      }
    }
    if (!matched) return null;
    const claims = JSON.parse(
      Buffer.from(body, "base64url").toString(),
    ) as Record<string, unknown>;
    if (
      claims.aud !== "polyglot-internal" ||
      typeof claims.iat !== "number" ||
      typeof claims.exp !== "number" ||
      !Number.isFinite(claims.iat) ||
      !Number.isFinite(claims.exp) ||
      claims.iat > now ||
      claims.exp <= now ||
      claims.exp - claims.iat > 60 ||
      typeof claims.userId !== "string" ||
      typeof claims.sessionId !== "string" ||
      !["learner", "editor", "admin"].includes(String(claims.role)) ||
      [claims.deviceFingerprint, claims.ipFingerprint].some(value => value !== undefined && (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value))) ||
      (claims.freshDevice !== undefined && typeof claims.freshDevice !== "boolean") ||
      (claims.ianaTimezone !== undefined && (typeof claims.ianaTimezone !== "string" || claims.ianaTimezone.length > 80)) ||
      (claims.timezoneRevision !== undefined && (!Number.isSafeInteger(claims.timezoneRevision) || Number(claims.timezoneRevision) < 0))
    )
      return null;
    return {
      userId: claims.userId,
      sessionId: claims.sessionId,
      role: claims.role as Principal["role"],
      ...(claims.deviceFingerprint ? { deviceFingerprint: claims.deviceFingerprint as string } : {}),
      ...(claims.ipFingerprint ? { ipFingerprint: claims.ipFingerprint as string } : {}),
      ...(claims.freshDevice === true ? { freshDevice: true } : {}),
      ...(claims.ianaTimezone ? { ianaTimezone: claims.ianaTimezone as string } : {}),
      ...(claims.timezoneRevision !== undefined ? { timezoneRevision: claims.timezoneRevision as number } : {}),
    };
  } catch {
    return null;
  }
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, 64, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}
export async function checkPassword(
  password: string,
  encoded: string,
): Promise<boolean> {
  if (encoded.startsWith("scrypt$")) {
    const [kind, nStr, rStr, pStr, salt, digest, extra] = encoded.split("$");
    const N = Number(nStr), r = Number(rStr), p = Number(pStr);
    if (
      kind !== "scrypt" ||
      extra !== undefined ||
      !salt ||
      !digest ||
      !/^[a-f0-9]+$/i.test(digest) ||
      !Number.isSafeInteger(N) ||
      N < 1024 ||
      N > 131072 ||
      (N & (N - 1)) !== 0 ||
      !Number.isSafeInteger(r) ||
      r < 1 ||
      r > 32 ||
      !Number.isSafeInteger(p) ||
      p < 1 ||
      p > 16
    )
      return false;
    const expected = Buffer.from(digest, "hex");
    if (!expected.length) return false;
    const actual = await scryptAsync(password, salt, expected.length, {
      N,
      r,
      p,
      maxmem: Math.max(64 * 1024 * 1024, 256 * N * r),
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
  const [kind, salt, digest, extra] = encoded.split(":");
  if (kind !== "scrypt" || extra !== undefined || !salt || !digest) return false;
  const expected = Buffer.from(digest, "hex");
  if (!expected.length) return false;
  const actual = await scryptAsync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { cooldownUntil?: string; reason?: string; retryAfterSeconds?: number },
  ) {
    super(message);
  }
}
