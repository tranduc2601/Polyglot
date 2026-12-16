export const APP_VERSION = "0.1.0";

export const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export interface ReleaseMetadata {
  version: string;
  commit: string;
  buildTime: string | null;
}

export function isValidSemVer(value: string): boolean {
  return SEMVER_RE.test(value.trim());
}

/**
 * Shared immutable release identity exposed across all 5 Fastify services
 * (/health/live, /health/ready, /metrics) and the web bundle.
 */
export function getReleaseMetadata(): ReleaseMetadata {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const rawVersion = env?.POLYGLOT_RELEASE_VERSION?.trim();
  const version = rawVersion && isValidSemVer(rawVersion) ? rawVersion : APP_VERSION;
  const commit = env?.GIT_SHA?.trim() || "local";
  const buildTime = env?.BUILD_TIME?.trim() || null;
  return { version, commit, buildTime };
}
