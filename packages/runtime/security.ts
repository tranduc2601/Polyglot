import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

export interface Principal {
  userId: string;
  role: "learner" | "editor" | "admin";
  sessionId: string;
  deviceFingerprint?: string;
  ipFingerprint?: string;
  ianaTimezone?: string;
  timezoneRevision?: number;
}
const scrypt = promisify(scryptCallback);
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
  secret: string,
  now = Math.floor(Date.now() / 1000),
): Principal | null {
  try {
    const [body, signature, extra] = token.split(".");
    if (!body || !signature || extra || token.length > 2000) return null;
    const expected = createHmac("sha256", secret).update(body).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return null;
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
      ...(claims.ianaTimezone ? { ianaTimezone: claims.ianaTimezone as string } : {}),
      ...(claims.timezoneRevision !== undefined ? { timezoneRevision: claims.timezoneRevision as number } : {}),
    };
  } catch {
    return null;
  }
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}
export async function checkPassword(
  password: string,
  encoded: string,
): Promise<boolean> {
  const [kind, salt, digest] = encoded.split(":");
  if (kind !== "scrypt" || !salt || !digest) return false;
  const expected = Buffer.from(digest, "hex");
  const actual = (await scrypt(password, salt, 64)) as Buffer;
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
