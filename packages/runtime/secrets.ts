import { existsSync, readFileSync } from "node:fs";

const WEAK_PLACEHOLDERS = new Set([
  "changeme",
  "secret",
  "password",
  "dev-secret",
  "local-dev-secret",
  "test-secret",
  "replace-me",
  "default",
  "admin",
]);

/** Estimates Shannon entropy (bits per character) to catch repeated/trivial secrets. */
export function shannonEntropyBitsPerChar(value: string): number {
  if (!value) return 0;
  const counts = new Map<string, number>();
  for (const ch of value) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/** Flags known placeholders, repeated single-character padding, or low-entropy strings. */
export function isWeakSecret(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return true;
  if (WEAK_PLACEHOLDERS.has(normalized)) return true;
  if (/^(.)\1+$/.test(normalized)) return true;
  return shannonEntropyBitsPerChar(value) < 3.0;
}

export interface ReadSecretOptions {
  minLength?: number;
  required?: boolean;
  env?: NodeJS.ProcessEnv;
}

/**
 * Resolves a secret from `<NAME>_FILE` (Docker/Vault mounted secret file) before
 * falling back to `env[name]`, rejecting weak placeholders and low entropy in production.
 */
export function readSecretEnv(
  name: string,
  options: ReadSecretOptions = {},
): string | undefined {
  const sourceEnv = options.env ?? process.env;
  const fileVar = `${name}_FILE`;
  const secretPath = sourceEnv[fileVar]?.trim();
  let raw: string | undefined;

  if (secretPath) {
    if (!existsSync(secretPath)) {
      throw new Error(`Secret file ${fileVar} does not exist at configured path.`);
    }
    raw = readFileSync(secretPath, "utf8").trim();
  } else {
    const envVal = sourceEnv[name];
    raw = envVal !== undefined ? envVal.trim() : undefined;
  }

  if (!raw) {
    if (options.required) {
      throw new Error(`${name} (or ${fileVar}) must be configured and non-empty.`);
    }
    return undefined;
  }

  if (sourceEnv.NODE_ENV === "production" && isWeakSecret(raw)) {
    throw new Error(`${name} cannot use a weak placeholder or low-entropy secret in production.`);
  }

  if (options.minLength !== undefined && raw.length < options.minLength) {
    throw new Error(`${name} must have at least ${options.minLength} characters.`);
  }

  return raw;
}

/**
 * Returns `[primary]` plus optional `[previous]` key to allow zero-downtime HMAC
 * assertion rotation across Gateway and domain microservices.
 */
export function readSecretRotationSet(
  primaryName: string,
  previousName = `${primaryName}_PREVIOUS`,
  minLength = 32,
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const primary = readSecretEnv(primaryName, { minLength, required: true, env })!;
  const previous = readSecretEnv(previousName, { minLength, env });
  return previous && previous !== primary ? [primary, previous] : [primary];
}

export interface ValidatedServiceSecrets {
  internalSecrets: string[];
  jwtSigningKey: string;
  jwtPreviousKey?: string;
  dataEncryptionKey: string;
  dataEncryptionKeyPrevious?: string;
  databaseUrl?: string;
}

/**
 * Validates required service secrets at startup (supporting Docker `*_FILE` mounts).
 * Fails fast in production on missing/weak/short secrets; supplies explicit local dev fallbacks in non-prod.
 */
export function validateServiceSecrets(options: {
  service: string;
  requireDbUrl?: boolean;
  requireEncryptionKey?: boolean;
  requireJwtKey?: boolean;
  env?: NodeJS.ProcessEnv;
}): ValidatedServiceSecrets {
  const env = options.env ?? process.env;
  const isProd = env.NODE_ENV === "production";

  const hasPrimaryInternal =
    Boolean(env.INTERNAL_SECRET?.trim()) || Boolean(env.INTERNAL_SECRET_FILE?.trim());
  const internalName = hasPrimaryInternal ? "INTERNAL_SECRET" : "INTERNAL_API_KEY";
  const internalSecrets = readSecretRotationSet(
    internalName,
    hasPrimaryInternal ? "INTERNAL_SECRET_PREVIOUS" : "INTERNAL_API_KEY_PREVIOUS",
    32,
    env,
  );
  const internalPrimary = internalSecrets[0]!;

  // shortcut: in local non-prod dev/PGlite without dedicated JWT/DEK vars, derive/fall back from INTERNAL_SECRET so $0 local dev works without extra config; dedicated keys are required when explicit flags or production require them.
  const jwtRequired = isProd && (options.requireJwtKey ?? options.service === "identity");
  const dekRequired = isProd && (options.requireEncryptionKey ?? options.service === "identity");

  const jwtSigningKey =
    readSecretEnv("JWT_SIGNING_KEY", { minLength: 32, required: jwtRequired, env }) ??
    readSecretEnv("JWT_SECRET", { minLength: 32, env }) ??
    internalPrimary;
  const jwtPreviousKey =
    readSecretEnv("JWT_PREVIOUS_KEY", { minLength: 32, env }) ?? internalSecrets[1];

  const dataEncryptionKey =
    readSecretEnv("DATA_ENCRYPTION_KEY", { minLength: 32, required: dekRequired, env }) ??
    internalPrimary;
  const dataEncryptionKeyPrevious =
    readSecretEnv("DATA_ENCRYPTION_KEY_PREVIOUS", { minLength: 32, env }) ??
    internalSecrets[1];

  const dbVar = `${options.service.toUpperCase()}_DATABASE_URL`;
  const databaseUrl = readSecretEnv(dbVar, {
    minLength: isProd ? 16 : 8,
    required: options.requireDbUrl ?? false,
    env,
  });

  if (isProd && databaseUrl) {
    try {
      const parsed = new URL(databaseUrl);
      if (parsed.password && isWeakSecret(decodeURIComponent(parsed.password))) {
        throw new Error(`${dbVar} password is too weak for production.`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("too weak")) throw err;
      throw new Error(`${dbVar} is not a valid PostgreSQL connection URL.`);
    }
  }

  return {
    internalSecrets,
    jwtSigningKey,
    ...(jwtPreviousKey ? { jwtPreviousKey } : {}),
    dataEncryptionKey,
    ...(dataEncryptionKeyPrevious ? { dataEncryptionKeyPrevious } : {}),
    ...(databaseUrl ? { databaseUrl } : {}),
  };
}

/** Validates internal service discovery URLs before outgoing RPC traffic. */
export function assertSafeInternalServiceUrl(
  rawUrl: string,
  label = "SERVICE_URL",
): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`${label} is not a valid URL.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`${label} must use http or https.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${label} must not embed credentials in URL.`);
  }
  return parsed;
}
