import { existsSync, readFileSync } from "node:fs";
import type { ConnectionOptions } from "node:tls";
import { assertSafeInternalServiceUrl } from "./secrets.js";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function readOptionalPemFile(path: string | undefined, label: string): string | undefined {
  const cleaned = path?.trim();
  if (!cleaned) return undefined;
  if (!existsSync(cleaned)) {
    throw new Error(`${label} file does not exist: ${cleaned}`);
  }
  return readFileSync(cleaned, "utf8");
}

/**
 * Builds PostgreSQL TLS configuration from `PGSSLMODE` or `DATABASE_SSL` plus optional
 * CA/client mTLS certificate files (`PGSSLROOTCERT`/`DATABASE_SSL_CA_FILE`, `PGSSLCERT`, `PGSSLKEY`).
 * Returns `undefined` when SSL is disabled so local loopback / PGlite mode works unmodified.
 */
export function buildPostgresSslConfig(
  env: NodeJS.ProcessEnv = process.env,
): ConnectionOptions | undefined {
  const mode = (
    env.PGSSLMODE?.trim() ||
    env.DATABASE_SSL?.trim() ||
    "disable"
  ).toLowerCase();
  if (!mode || mode === "disable" || mode === "allow") {
    return undefined;
  }

  const ca = readOptionalPemFile(
    env.PGSSLROOTCERT ?? env.DATABASE_SSL_CA_FILE,
    "PGSSLROOTCERT",
  );
  const cert = readOptionalPemFile(
    env.PGSSLCERT ?? env.DATABASE_SSL_CERT_FILE,
    "PGSSLCERT",
  );
  const key = readOptionalPemFile(
    env.PGSSLKEY ?? env.DATABASE_SSL_KEY_FILE,
    "PGSSLKEY",
  );

  const rejectUnauthorized =
    mode === "verify-ca" || mode === "verify-full"
      ? true
      : env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false";

  return {
    rejectUnauthorized,
    ...(ca ? { ca } : {}),
    ...(cert ? { cert } : {}),
    ...(key ? { key } : {}),
  };
}

/**
 * Validates internal microservice URLs and enforces HTTPS/mTLS certs when `INTERNAL_TLS_REQUIRED=true`
 * for non-loopback hosts in production, without breaking local loopback HTTP dev.
 */
export function assertInternalServiceTransport(
  rawUrl: string,
  options: {
    label?: string;
    requireHttpsInProd?: boolean;
    env?: NodeJS.ProcessEnv;
  } = {},
): URL {
  const env = options.env ?? process.env;
  const parsed = assertSafeInternalServiceUrl(rawUrl, options.label ?? "SERVICE_URL");
  const isProd = env.NODE_ENV === "production";
  const enforceTls =
    (options.requireHttpsInProd ?? (isProd && env.INTERNAL_TLS_REQUIRED === "true"));

  const bareHost = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (enforceTls && !LOOPBACK_HOSTS.has(bareHost) && parsed.protocol !== "https:") {
    throw new Error(
      `${options.label ?? "SERVICE_URL"} must use https:// when INTERNAL_TLS_REQUIRED=true.`,
    );
  }

  readOptionalPemFile(env.INTERNAL_TLS_CA_FILE, "INTERNAL_TLS_CA_FILE");
  readOptionalPemFile(env.INTERNAL_TLS_CERT_FILE, "INTERNAL_TLS_CERT_FILE");
  readOptionalPemFile(env.INTERNAL_TLS_KEY_FILE, "INTERNAL_TLS_KEY_FILE");

  return parsed;
}
