import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

export function hashJson(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export interface Principal {
  userId: string;
  role: "learner" | "editor" | "admin";
  sessionId: string;
  deviceFingerprint?: string;
  ipFingerprint?: string;
  freshDevice?: boolean;
  ianaTimezone?: string;
  timezoneRevision?: number;
  communityEligible?: boolean;
}
export interface SessionProof {
  jti: string;
  expMs: number;
  sig: string;
}

const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SESSION_PROOF_MAX_TTL_MS = 5000;
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

export function getScryptConcurrencyLimit(env: NodeJS.ProcessEnv = process.env): number {
  const poolSize = Number(env.UV_THREADPOOL_SIZE) || 4;
  return Math.max(2, Math.min(3, poolSize - 1));
}

let activeScryptOps = 0;
const scryptWaitQueue: Array<() => void> = [];

export function getScryptLimiterStats(): { active: number; queued: number; limit: number } {
  return {
    active: activeScryptOps,
    queued: scryptWaitQueue.length,
    limit: getScryptConcurrencyLimit(),
  };
}

function acquireScryptSlot(): Promise<void> {
  const limit = getScryptConcurrencyLimit();
  if (activeScryptOps < limit) {
    activeScryptOps++;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    scryptWaitQueue.push(() => {
      activeScryptOps++;
      resolve();
    });
  });
}

function releaseScryptSlot(): void {
  activeScryptOps = Math.max(0, activeScryptOps - 1);
  const limit = getScryptConcurrencyLimit();
  if (activeScryptOps < limit && scryptWaitQueue.length > 0) {
    const next = scryptWaitQueue.shift()!;
    next();
  }
}

const scryptAsync = async (
  password: string,
  salt: string,
  keylen: number,
  options?: { N?: number; r?: number; p?: number; maxmem?: number },
): Promise<Buffer> => {
  await acquireScryptSlot();
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      scryptCallback(password, salt, keylen, options ?? {}, (err, derived) => {
        if (err) reject(err);
        else resolve(derived);
      });
    });
  } finally {
    releaseScryptSlot();
  }
};

function sessionProofPayload(principal: Principal, jti: string, expMs: number): string {
  const eligibility =
    principal.communityEligible === undefined
      ? ""
      : principal.communityEligible
        ? "1"
        : "0";
  return `polyglot-session-proof:v2:${jti}:${expMs}:${principal.userId}:${principal.sessionId}:${principal.role}:${principal.ianaTimezone ?? ""}:${principal.timezoneRevision ?? ""}:${eligibility}`;
}

export function signSessionProof(
  principal: Principal,
  secret: string,
  nowMs = Date.now(),
  ttlMs = SESSION_PROOF_MAX_TTL_MS,
): SessionProof {
  const boundedTtl = Math.max(500, Math.min(SESSION_PROOF_MAX_TTL_MS, Math.trunc(ttlMs)));
  const jti = randomBytes(12).toString("base64url");
  const expMs = nowMs + boundedTtl;
  const sig = createHmac("sha256", secret)
    .update(sessionProofPayload(principal, jti, expMs))
    .digest("base64url");
  return { jti, expMs, sig };
}

export function verifySessionProof(
  proof: unknown,
  principal: Principal,
  secretOrSecrets: string | readonly string[],
  nowMs = Date.now(),
): SessionProof | null {
  if (!proof || typeof proof !== "object") return null;
  const record = proof as Record<string, unknown>;
  const jti = record.jti;
  const expMs = record.expMs;
  const sig = record.sig;
  if (
    !Number.isFinite(nowMs) ||
    typeof jti !== "string" ||
    jti.length < 8 ||
    jti.length > 64 ||
    !BASE64URL_RE.test(jti) ||
    typeof expMs !== "number" ||
    !Number.isSafeInteger(expMs) ||
    expMs <= nowMs ||
    expMs - nowMs > SESSION_PROOF_MAX_TTL_MS + 1000 ||
    typeof sig !== "string" ||
    sig.length < 16 ||
    sig.length > 128 ||
    !BASE64URL_RE.test(sig)
  ) {
    return null;
  }
  const secrets = Array.isArray(secretOrSecrets) ? secretOrSecrets : [secretOrSecrets];
  const actual = Buffer.from(sig, "utf8");
  const payload = sessionProofPayload(principal, jti, expMs);
  for (const candidate of secrets) {
    if (!candidate) continue;
    const expected = Buffer.from(
      createHmac("sha256", candidate).update(payload).digest("base64url"),
      "utf8",
    );
    if (actual.length === expected.length && timingSafeEqual(actual, expected)) {
      return { jti, expMs, sig };
    }
  }
  return null;
}

export function constantTimeEqual(a: string | undefined, b: string): boolean {
  if (typeof a !== "string") return false;
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}
export function signAssertion(
  principal: Principal,
  secret: string,
  now = Math.floor(Date.now() / 1000) - 1,
  options?: { sessionProof?: SessionProof },
): string {
  const body = Buffer.from(
    JSON.stringify({
      userId: principal.userId,
      role: principal.role,
      sessionId: principal.sessionId,
      ...(principal.deviceFingerprint ? { deviceFingerprint: principal.deviceFingerprint } : {}),
      ...(principal.ipFingerprint ? { ipFingerprint: principal.ipFingerprint } : {}),
      ...(principal.freshDevice === true ? { freshDevice: true } : {}),
      ...(principal.ianaTimezone ? { ianaTimezone: principal.ianaTimezone } : {}),
      ...(principal.timezoneRevision !== undefined
        ? { timezoneRevision: principal.timezoneRevision }
        : {}),
      ...(typeof principal.communityEligible === "boolean"
        ? { communityEligible: principal.communityEligible }
        : {}),
      ...(options?.sessionProof ? { sp: options.sessionProof } : {}),
      iat: now,
      exp: now + 60,
      aud: "polyglot-internal",
    }),
  ).toString("base64url");
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}

export function extractVerifiedSessionProof(
  token: string,
  secretOrSecrets: string | readonly string[],
  now = Math.floor(Date.now() / 1000),
  nowMs = Date.now(),
): { principal: Principal; proof: SessionProof } | null {
  const principal = verifyAssertion(token, secretOrSecrets, now);
  if (!principal) return null;
  try {
    const body = token.split(".")[0];
    if (!body) return null;
    const claims = JSON.parse(
      Buffer.from(body, "base64url").toString(),
    ) as Record<string, unknown>;
    const proof = verifySessionProof(claims.sp, principal, secretOrSecrets, nowMs);
    if (!proof) return null;
    return { principal, proof };
  } catch {
    return null;
  }
}
export function verifyAssertion(
  token: string,
  secretOrSecrets: string | readonly string[],
  now = Math.floor(Date.now() / 1000),
): Principal | null {
  try {
    const [body, signature, extra] = token.split(".");
    if (
      !body ||
      !signature ||
      extra ||
      token.length > 2000 ||
      !BASE64URL_RE.test(body) ||
      !BASE64URL_RE.test(signature)
    )
      return null;
    const secrets = Array.isArray(secretOrSecrets) ? secretOrSecrets : [secretOrSecrets];
    const actual = Buffer.from(signature, "utf8");
    let matched = false;
    for (const candidate of secrets) {
      if (!candidate) continue;
      const expected = Buffer.from(
        createHmac("sha256", candidate).update(body).digest("base64url"),
        "utf8",
      );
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
      (claims.timezoneRevision !== undefined && (!Number.isSafeInteger(claims.timezoneRevision) || Number(claims.timezoneRevision) < 0)) ||
      (claims.communityEligible !== undefined && typeof claims.communityEligible !== "boolean")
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
      ...(typeof claims.communityEligible === "boolean" ? { communityEligible: claims.communityEligible } : {}),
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

export function failAppError(status: number, code: string, message: string): never {
  throw new AppError(status, code, message);
}

export function matchesVerifiedSessionProof(
  authorizationHeader: string | undefined,
  expectedPrincipal: Principal,
  secretOrSecrets: string | readonly string[],
  nowMs = Date.now(),
): { principal: Principal; proof: SessionProof } | null {
  if (typeof authorizationHeader !== "string" || !authorizationHeader.startsWith("Bearer ")) {
    return null;
  }
  const verified = extractVerifiedSessionProof(
    authorizationHeader.slice(7),
    secretOrSecrets,
    Math.floor(nowMs / 1000),
    nowMs,
  );
  if (
    !verified ||
    verified.principal.userId !== expectedPrincipal.userId ||
    verified.principal.sessionId !== expectedPrincipal.sessionId ||
    verified.principal.role !== expectedPrincipal.role ||
    verified.principal.ianaTimezone !== expectedPrincipal.ianaTimezone ||
    verified.principal.timezoneRevision !== expectedPrincipal.timezoneRevision ||
    verified.principal.communityEligible !== expectedPrincipal.communityEligible
  ) {
    return null;
  }
  return verified;
}
