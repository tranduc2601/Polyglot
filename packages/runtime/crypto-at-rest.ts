import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import { AppError } from "./security.js";
import { readSecretEnv } from "./secrets.js";

const ENVELOPE_PREFIX = "enc:v1:";
const BINARY_MAGIC = Buffer.from("PGENC1\0", "ascii");

export interface EncryptionKeyRing {
  activeKeyId: string;
  keys: ReadonlyMap<string, Buffer>;
}

function normalizeKeyId(kid: string): string {
  const cleaned = kid.trim();
  if (!cleaned || !/^[A-Za-z0-9_-]{1,32}$/.test(cleaned)) {
    throw new Error(`Invalid encryption key ID: ${kid}`);
  }
  return cleaned;
}

function deriveAes256Key(rawSecret: string, kid: string): Buffer {
  const trimmed = rawSecret.trim();
  if (/^[0-9a-f]{64}$/i.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  if (/^[A-Za-z0-9_-]{43,44}$/.test(trimmed)) {
    const decoded = Buffer.from(trimmed, "base64url");
    if (decoded.length === 32) return decoded;
  }
  if (trimmed.length < 16) {
    throw new Error(`Encryption key "${kid}" must be at least 16 characters.`);
  }
  return Buffer.from(
    hkdfSync("sha256", Buffer.from(trimmed, "utf8"), "polyglot-at-rest-v1", kid, 32),
  );
}

/** Creates a key-versioned AES-256-GCM key ring supporting seamless ciphertext rotation. */
export function createEncryptionKeyRing(options: {
  activeKeyId: string;
  keys: Record<string, string>;
}): EncryptionKeyRing {
  const activeKeyId = normalizeKeyId(options.activeKeyId);
  const map = new Map<string, Buffer>();
  for (const [kidRaw, secret] of Object.entries(options.keys)) {
    const kid = normalizeKeyId(kidRaw);
    if (secret) map.set(kid, deriveAes256Key(secret, kid));
  }
  if (!map.has(activeKeyId)) {
    throw new Error(`Active encryption key ID "${activeKeyId}" is missing from key map.`);
  }
  return { activeKeyId, keys: map };
}

/** Builds an EncryptionKeyRing from `DATA_ENCRYPTION_KEY*` env or fallback secret in local dev. */
export function createEncryptionKeyRingFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  fallbackSecret?: string,
): EncryptionKeyRing {
  const activeKeyId = env.DATA_ENCRYPTION_KEY_ID?.trim() || "v1";
  const primary =
    readSecretEnv("DATA_ENCRYPTION_KEY", { minLength: 32, env }) ??
    fallbackSecret;
  if (!primary) {
    throw new Error("DATA_ENCRYPTION_KEY (or fallback secret) is required for encryption at rest.");
  }
  const previous = readSecretEnv("DATA_ENCRYPTION_KEY_PREVIOUS", { minLength: 32, env });
  const prevId = env.DATA_ENCRYPTION_KEY_PREVIOUS_ID?.trim() || "v0";
  const keys: Record<string, string> = { [activeKeyId]: primary };
  if (previous && prevId !== activeKeyId) {
    keys[prevId] = previous;
  }
  return createEncryptionKeyRing({ activeKeyId, keys });
}

export function isEncryptedEnvelope(value: string): boolean {
  return value.startsWith(ENVELOPE_PREFIX);
}

/** Encrypts a sensitive string with AES-256-GCM using a fresh 12-byte IV and key-version prefix. */
export function encryptField(
  plaintext: string,
  ring: EncryptionKeyRing,
  aad?: string,
): string {
  const key = ring.keys.get(ring.activeKeyId);
  if (!key) {
    throw new AppError(500, "ENCRYPTION_FAILED", "Active encryption key missing.");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  if (aad !== undefined) {
    cipher.setAAD(Buffer.from(aad, "utf8"));
  }
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${ENVELOPE_PREFIX}${ring.activeKeyId}:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

/** Decrypts and verifies an `enc:v1:<kid>:<iv>:<tag>:<ct>` envelope using key-version lookup. */
export function decryptField(
  envelope: string,
  ring: EncryptionKeyRing,
  aad?: string,
): string {
  if (!envelope.startsWith(ENVELOPE_PREFIX)) {
    throw new AppError(500, "DECRYPTION_FAILED", "Invalid encrypted envelope format.");
  }
  const parts = envelope.slice(ENVELOPE_PREFIX.length).split(":");
  if (parts.length !== 4) {
    throw new AppError(500, "DECRYPTION_FAILED", "Malformed encrypted envelope.");
  }
  const [kid, ivB64, tagB64, ctB64] = parts as [string, string, string, string];
  const key = ring.keys.get(kid);
  if (!key) {
    throw new AppError(500, "DECRYPTION_FAILED", `Unknown encryption key ID: ${kid}`);
  }
  try {
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const ct = Buffer.from(ctB64, "base64url");
    if (iv.length !== 12 || tag.length !== 16) {
      throw new Error("Invalid IV or tag length");
    }
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    if (aad !== undefined) {
      decipher.setAAD(Buffer.from(aad, "utf8"));
    }
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
  } catch {
    throw new AppError(500, "DECRYPTION_FAILED", "Failed to decrypt or authenticate field.");
  }
}

/** Rotates an encrypted envelope onto `ring.activeKeyId` without exposing plaintext outside memory. */
export function reencryptField(
  envelope: string,
  ring: EncryptionKeyRing,
  aad?: string,
): string {
  const plaintext = decryptField(envelope, ring, aad);
  return encryptField(plaintext, ring, aad);
}

/** Encrypts binary artifacts (e.g., PostgreSQL backup dumps) with AES-256-GCM. */
export function encryptBuffer(
  plaintext: Buffer,
  ring: EncryptionKeyRing,
  aad?: string,
): Buffer {
  const key = ring.keys.get(ring.activeKeyId);
  if (!key) {
    throw new AppError(500, "ENCRYPTION_FAILED", "Active encryption key missing.");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  if (aad !== undefined) {
    cipher.setAAD(Buffer.from(aad, "utf8"));
  }
  const ct = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const header = Buffer.from(
    JSON.stringify({
      kid: ring.activeKeyId,
      iv: iv.toString("base64url"),
      tag: tag.toString("base64url"),
    }),
    "utf8",
  );
  const len = Buffer.allocUnsafe(2);
  len.writeUInt16BE(header.length, 0);
  return Buffer.concat([BINARY_MAGIC, len, header, ct]);
}

/** Decrypts binary backup artifacts encrypted with `encryptBuffer`. */
export function decryptBuffer(
  payload: Buffer,
  ring: EncryptionKeyRing,
  aad?: string,
): Buffer {
  if (
    payload.length < BINARY_MAGIC.length + 2 ||
    !payload.subarray(0, BINARY_MAGIC.length).equals(BINARY_MAGIC)
  ) {
    throw new AppError(500, "DECRYPTION_FAILED", "Invalid binary encrypted header.");
  }
  const headerLen = payload.readUInt16BE(BINARY_MAGIC.length);
  const headerStart = BINARY_MAGIC.length + 2;
  const headerEnd = headerStart + headerLen;
  if (headerLen === 0 || headerEnd > payload.length) {
    throw new AppError(500, "DECRYPTION_FAILED", "Corrupt encrypted header length.");
  }
  try {
    const meta = JSON.parse(
      payload.subarray(headerStart, headerEnd).toString("utf8"),
    ) as { kid?: string; iv?: string; tag?: string };
    const key = meta.kid ? ring.keys.get(meta.kid) : undefined;
    if (!key || !meta.iv || !meta.tag) {
      throw new Error("Missing key metadata");
    }
    const iv = Buffer.from(meta.iv, "base64url");
    const tag = Buffer.from(meta.tag, "base64url");
    if (iv.length !== 12 || tag.length !== 16) {
      throw new Error("Invalid IV or tag");
    }
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    if (aad !== undefined) {
      decipher.setAAD(Buffer.from(aad, "utf8"));
    }
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(payload.subarray(headerEnd)),
      decipher.final(),
    ]);
  } catch {
    throw new AppError(500, "DECRYPTION_FAILED", "Binary backup decryption failed.");
  }
}
