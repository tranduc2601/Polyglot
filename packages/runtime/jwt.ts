import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { AppError, type Principal } from "./security.js";
import { readSecretEnv } from "./secrets.js";

export interface JwtKeyRing {
  activeKid: string;
  keys: ReadonlyMap<string, string>;
}

export interface AccessJwtClaims {
  sub: string;
  sid: string;
  role: Principal["role"];
  jti: string;
  iss: "polyglot-identity";
  aud: "polyglot-api";
  iat: number;
  exp: number;
}

const VALID_ROLES = new Set<Principal["role"]>(["learner", "editor", "admin"]);

function validateKid(kid: string): string {
  const cleaned = kid.trim();
  if (!cleaned || !/^[A-Za-z0-9_-]{1,32}$/.test(cleaned)) {
    throw new Error(`Invalid JWT key ID: ${kid}`);
  }
  return cleaned;
}

/** Creates a `kid`-keyed HMAC-SHA256 signing/verification ring for zero-downtime JWT key rotation. */
export function createJwtKeyRing(options: {
  activeKid: string;
  keys: Record<string, string>;
}): JwtKeyRing {
  const activeKid = validateKid(options.activeKid);
  const map = new Map<string, string>();
  for (const [rawKid, secret] of Object.entries(options.keys)) {
    const kid = validateKid(rawKid);
    if (secret && secret.length >= 32) {
      map.set(kid, secret);
    } else if (secret) {
      throw new Error(`JWT key "${kid}" must have at least 32 characters.`);
    }
  }
  if (!map.has(activeKid)) {
    throw new Error(`Active JWT key ID "${activeKid}" is missing from key map.`);
  }
  return { activeKid, keys: map };
}

/** Builds a JwtKeyRing from `JWT_SIGNING_KEY*` env or fallback HMAC secrets in local dev. */
export function createJwtKeyRingFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  fallbackSecrets: readonly string[] = [],
): JwtKeyRing {
  const activeKid = env.JWT_SIGNING_KEY_ID?.trim() || "k1";
  const primary =
    readSecretEnv("JWT_SIGNING_KEY", { minLength: 32, env }) ??
    fallbackSecrets[0];
  if (!primary) {
    throw new Error("JWT_SIGNING_KEY (or fallback internal secret) is required.");
  }
  const previous =
    readSecretEnv("JWT_PREVIOUS_KEY", { minLength: 32, env }) ??
    fallbackSecrets[1];
  const prevKid = env.JWT_PREVIOUS_KEY_ID?.trim() || (activeKid === "k0" ? "k-prev" : "k0");
  const keys: Record<string, string> = { [activeKid]: primary };
  if (previous && prevKid !== activeKid) {
    keys[prevKid] = previous;
  }
  return createJwtKeyRing({ activeKid, keys });
}

/** Signs a short-lived `HS256` JWT stamped with the active `kid` header. */
export function signAccessJwt(
  claims: {
    sub: string;
    sid: string;
    role: Principal["role"];
    ttlSeconds?: number;
    jti?: string;
  },
  ring: JwtKeyRing,
  nowSec = Math.floor(Date.now() / 1000),
): { token: string; kid: string; expiresIn: number; jti: string } {
  const secret = ring.keys.get(ring.activeKid);
  if (!secret) {
    throw new AppError(500, "JWT_SIGN_FAILED", "Active JWT signing key not found.");
  }
  const ttl = Math.max(60, Math.min(3600, Math.floor(claims.ttlSeconds ?? 900)));
  const jti = claims.jti ?? randomUUID();
  const headerB64 = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT", kid: ring.activeKid }),
    "utf8",
  ).toString("base64url");
  const payload: AccessJwtClaims = {
    sub: claims.sub,
    sid: claims.sid,
    role: claims.role,
    jti,
    iss: "polyglot-identity",
    aud: "polyglot-api",
    iat: nowSec,
    exp: nowSec + ttl,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signingInput = `${headerB64}.${payloadB64}`;
  const sig = createHmac("sha256", secret).update(signingInput).digest("base64url");
  return {
    token: `${signingInput}.${sig}`,
    kid: ring.activeKid,
    expiresIn: ttl,
    jti,
  };
}

/**
 * Verifies an access JWT with strict `alg === "HS256"` pinning, unknown-`kid` rejection,
 * constant-time HMAC comparison, and strict claim bounds.
 */
export function verifyAccessJwt(
  token: string,
  ring: JwtKeyRing,
  nowSec = Math.floor(Date.now() / 1000),
): AccessJwtClaims {
  const invalid = () => new AppError(401, "INVALID_TOKEN", "Access token không hợp lệ hoặc đã hết hạn.");
  if (typeof token !== "string" || token.length === 0 || token.length > 4096) {
    throw invalid();
  }
  const parts = token.split(".");
  if (parts.length !== 3) throw invalid();
  const [headerB64, payloadB64, sigB64] = parts as [string, string, string];
  if (!headerB64 || !payloadB64 || !sigB64) throw invalid();

  let header: Record<string, unknown>;
  let claims: Record<string, unknown>;
  try {
    header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8")) as Record<string, unknown>;
    claims = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    throw invalid();
  }

  // Strict algorithm pinning blocks alg:none and RS/HS key-confusion attacks.
  if (
    header.alg !== "HS256" ||
    header.typ !== "JWT" ||
    typeof header.kid !== "string"
  ) {
    throw invalid();
  }
  const secret = ring.keys.get(header.kid);
  if (!secret) throw invalid();

  const expectedSig = createHmac("sha256", secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest();
  const actualSig = Buffer.from(sigB64, "base64url");
  if (
    actualSig.length !== expectedSig.length ||
    !timingSafeEqual(actualSig, expectedSig)
  ) {
    throw invalid();
  }

  if (
    claims.iss !== "polyglot-identity" ||
    claims.aud !== "polyglot-api" ||
    typeof claims.sub !== "string" ||
    typeof claims.sid !== "string" ||
    typeof claims.jti !== "string" ||
    !VALID_ROLES.has(claims.role as Principal["role"]) ||
    typeof claims.iat !== "number" ||
    typeof claims.exp !== "number" ||
    !Number.isFinite(claims.iat) ||
    !Number.isFinite(claims.exp) ||
    claims.iat > nowSec + 5 ||
    claims.exp <= nowSec ||
    claims.exp - claims.iat > 3600
  ) {
    throw invalid();
  }

  return {
    sub: claims.sub,
    sid: claims.sid,
    role: claims.role as Principal["role"],
    jti: claims.jti,
    iss: "polyglot-identity",
    aud: "polyglot-api",
    iat: claims.iat,
    exp: claims.exp,
  };
}
