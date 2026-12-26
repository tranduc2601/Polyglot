import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const SENSITIVE_KEY_RE =
  /(secret|password|passwd|token|api[_-]?key|private[_-]?key|encryption[_-]?key|authorization|cookie|connection[_-]?string|database_url|pgpassword|credential|salt|dsn)/i;

function sanitizeValue(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.replace(/([a-z]+:\/\/[^:\s/]+:)([^@\s/]+)(@)/gi, "$1[REDACTED]$3");
  }
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item));
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? "[REDACTED]" : sanitizeValue(v);
    }
    return out;
  }
  return value;
}

const SAFE_ENV_FLAGS = [
  "NODE_ENV",
  "LOG_LEVEL",
  "CACHE_BACKEND",
  "DB_POOL_MAX",
  "DB_STATEMENT_TIMEOUT_MS",
  "ENABLE_HTTPS",
  "SECURE_COOKIES",
  "OAUTH_ENABLED",
  "TUTOR_PROVIDER",
  "SPEAKING_PROVIDER",
  "ZERO_START_BOOT_ENABLED",
  "OTEL_EXPORTER_OTLP_ENDPOINT",
] ;

/**
 * Produces a secret-free diagnostic bundle (node memory, uptime, safe env flags,
 * plus redacted optional service health/metrics/extra diagnostics).
 */
export async function collectIncidentBundle(options = {}) {
  const env = options.env ?? process.env;
  const mem = process.memoryUsage();
  const envFlags = {};
  for (const key of SAFE_ENV_FLAGS) {
    if (env[key] !== undefined) {
      envFlags[key] = sanitizeValue(env[key]);
    }
  }

  let endpoints = [];
  if (Array.isArray(options.baseUrls) && options.baseUrls.length > 0) {
    endpoints = await Promise.all(
      options.baseUrls.map(async (rawUrl) => {
        const base = String(rawUrl).replace(/\/+$/, "");
        try {
          const [readyRes, metricsRes] = await Promise.all([
            fetch(`${base}/health/ready`, { signal: AbortSignal.timeout(2000) }),
            fetch(`${base}/metrics`, {
              headers: options.internalKey ? { "x-internal-key": options.internalKey } : undefined,
              signal: AbortSignal.timeout(2000),
            }),
          ]);
          return {
            baseUrl: sanitizeValue(base),
            readyStatus: readyRes.status,
            ready: await readyRes.json().catch(() => null),
            metricsStatus: metricsRes.status,
            metrics: await metricsRes.json().catch(() => null),
          };
        } catch (err) {
          return {
            baseUrl: sanitizeValue(base),
            error: err instanceof Error ? err.message : String(err),
          };
        }
      }),
    );
  }

  return sanitizeValue({
    ok: true,
    collectedAt: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    uptimeSeconds: Math.round(process.uptime()),
    memoryBytes: {
      heapUsed: mem.heapUsed,
      heapTotal: mem.heapTotal,
      rss: mem.rss,
    },
    envFlags,
    endpoints,
    ...(options.extra ? { extra: options.extra } : {}),
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const urls = process.argv
    .filter((a) => a.startsWith("--url="))
    .map((a) => a.slice(6));
  const bundle = await collectIncidentBundle({
    baseUrls: urls,
    internalKey: process.env.INTERNAL_SECRET,
  });
  console.log(JSON.stringify(bundle, null, 2));
}
