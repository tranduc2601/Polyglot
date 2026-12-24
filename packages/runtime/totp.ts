import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  decryptField,
  encryptField,
  type EncryptionKeyRing,
} from "./crypto-at-rest.js";
import { AppError } from "./security.js";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BASE32_LOOKUP = new Map<string, number>(
  Array.from(BASE32_ALPHABET, (ch, idx) => [ch, idx]),
);

export function encodeBase32(input: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < input.length; i++) {
    value = (value << 8) | input[i]!;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]!;
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31]!;
  }
  return output;
}

export function decodeBase32(input: string): Buffer {
  const cleaned = input.trim().toUpperCase().replace(/[\s=-]+/g, "");
  if (!cleaned) {
    throw new AppError(400, "INVALID_INPUT", "Invalid Base32 TOTP secret.");
  }
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_LOOKUP.get(cleaned[i]!);
    if (idx === undefined) {
      throw new AppError(400, "INVALID_INPUT", "Invalid Base32 TOTP secret.");
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(byteLength = 20): string {
  return encodeBase32(randomBytes(byteLength));
}

export function buildOtpAuthUri(options: {
  secret: string;
  accountName: string;
  issuer?: string;
  digits?: number;
  periodSeconds?: number;
}): string {
  const issuer = options.issuer ?? "Polyglot Platform";
  const digits = options.digits ?? 6;
  const period = options.periodSeconds ?? 30;
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(options.accountName)}`;
  const params = new URLSearchParams({
    secret: options.secret,
    issuer,
    algorithm: "SHA1",
    digits: String(digits),
    period: String(period),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function totpTimeStep(nowMs = Date.now(), periodSeconds = 30): number {
  return Math.floor(nowMs / 1000 / periodSeconds);
}

export function computeTotpForStep(
  secretBase32: string,
  step: number,
  digits = 6,
): string {
  if (!Number.isSafeInteger(step) || step < 0) {
    throw new AppError(400, "INVALID_INPUT", "Invalid TOTP time step.");
  }
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step), 0);
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const codeInt =
    ((digest[offset]! & 0x7f) << 24) |
    ((digest[offset + 1]! & 0xff) << 16) |
    ((digest[offset + 2]! & 0xff) << 8) |
    (digest[offset + 3]! & 0xff);
  const mod = 10 ** digits;
  return String(codeInt % mod).padStart(digits, "0");
}

export function generateTotpCode(
  secretBase32: string,
  nowMs = Date.now(),
  periodSeconds = 30,
  digits = 6,
): string {
  return computeTotpForStep(
    secretBase32,
    totpTimeStep(nowMs, periodSeconds),
    digits,
  );
}

export function verifyTotpCode(
  secretBase32: string,
  code: string,
  options: {
    nowMs?: number;
    periodSeconds?: number;
    digits?: number;
    window?: number;
    lastUsedStep?: number | null;
  } = {},
): { valid: boolean; matchedStep: number | null } {
  const digits = options.digits ?? 6;
  const periodSeconds = options.periodSeconds ?? 30;
  const window = options.window ?? 1;
  const normalized = code.trim();
  if (normalized.length !== digits) {
    return { valid: false, matchedStep: null };
  }
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    if (ch < 48 || ch > 57) {
      return { valid: false, matchedStep: null };
    }
  }
  const actualBuf = Buffer.from(normalized, "utf8");
  const currentStep = totpTimeStep(options.nowMs ?? Date.now(), periodSeconds);
  let matchedStep: number | null = null;
  for (let offset = -window; offset <= window; offset++) {
    const step = currentStep + offset;
    if (step < 0) continue;
    const expected = computeTotpForStep(secretBase32, step, digits);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      actualBuf.length === expectedBuf.length &&
      timingSafeEqual(actualBuf, expectedBuf)
    ) {
      if (matchedStep === null) matchedStep = step;
    }
  }
  if (matchedStep === null) {
    return { valid: false, matchedStep: null };
  }
  if (
    options.lastUsedStep !== null &&
    options.lastUsedStep !== undefined &&
    Number.isFinite(options.lastUsedStep) &&
    matchedStep <= options.lastUsedStep
  ) {
    return { valid: false, matchedStep: null };
  }
  return { valid: true, matchedStep };
}

export function encryptTotpSecret(
  secretBase32: string,
  ring: EncryptionKeyRing,
  userId: string,
): string {
  return encryptField(secretBase32, ring, `totp:${userId}`);
}

export function decryptTotpSecret(
  envelope: string,
  ring: EncryptionKeyRing,
  userId: string,
): string {
  return decryptField(envelope, ring, `totp:${userId}`);
}
