import { resolve } from "node:path";
import { openDatabase, parseReadReplicaUrls } from "../packages/runtime/database.js";
import {
  readSecretEnv,
  readSecretRotationSet,
  validateServiceSecrets,
} from "../packages/runtime/secrets.js";
import { assertInternalServiceTransport } from "../packages/runtime/tls.js";
import { parseTrustedProxyCidrs } from "../packages/runtime/edge-security.js";
import {
  resolveServiceUrls,
  SERVICE_DEFAULT_PORTS,
  type DomainServiceName,
} from "../packages/runtime/service-discovery.js";
import { createRedisClientFromEnv } from "../packages/runtime/redis.js";
import { RedisCacheStore, registerExternalCacheStore } from "../packages/runtime/cache.js";
import { RedisRateLimitStore } from "../packages/runtime/rate-limit.js";

function logServiceEvent(
  level: "info" | "error",
  service: string,
  event: string,
  fields: Record<string, unknown> = {},
) {
  const line = `${JSON.stringify({ ts: new Date().toISOString(), level, service, event, ...fields })}\n`;
  if (level === "error") process.stderr.write(line);
  else process.stdout.write(line);
}

const name = process.argv[2];
const ports = SERVICE_DEFAULT_PORTS;
if (!name || !(name in ports))
  throw new Error("Choose identity, learning, community, tutor or gateway.");
const serviceName = name as DomainServiceName;
const validatedSecrets = validateServiceSecrets({ service: serviceName, requireDbUrl: false });
const secrets = readSecretRotationSet("INTERNAL_SECRET", "INTERNAL_SECRET_PREVIOUS", 32);
const secret = secrets[0]!;
const previousSecrets = validatedSecrets.internalSecrets.slice(1);
const dbUrl =
  name === "gateway"
    ? undefined
    : readSecretEnv(`${name.toUpperCase()}_DATABASE_URL`);
const readReplicaUrls =
  name === "gateway"
    ? []
    : parseReadReplicaUrls(
        readSecretEnv(`${name.toUpperCase()}_READ_DATABASE_URL`) ??
          process.env.READ_DATABASE_URL,
      );
const db =
  name === "gateway"
    ? undefined
    : await openDatabase({
        name,
        dataDir: resolve(".data"),
        postgresUrl: dbUrl,
        ...(readReplicaUrls.length ? { readPostgresUrls: readReplicaUrls } : {}),
      });
const redis = createRedisClientFromEnv(process.env, serviceName);
if (redis && (process.env.CACHE_BACKEND ?? "").trim().toLowerCase() !== "memory") {
  registerExternalCacheStore(
    ({ name: cacheName, defaultTtlMs }) =>
      new RedisCacheStore(redis, { name: cacheName, defaultTtlMs }),
  );
}
const rateLimitStore =
  name === "gateway" && redis ? new RedisRateLimitStore(redis) : undefined;
const module = await import(`../apps/${name}/app.js`);
const factory = module[`create${name[0]!.toUpperCase()}${name.slice(1)}App`];
const trustProxy = parseTrustedProxyCidrs(process.env.TRUST_PROXY_CIDRS);
const enableHttps =
  process.env.ENABLE_HTTPS === "true" || process.env.ENABLE_HTTPS === "1";
const secureCookies =
  enableHttps ||
  process.env.SECURE_COOKIES === "1" ||
  (process.env.NODE_ENV === "production" && process.env.SECURE_COOKIES !== "0");
const extraOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const services = resolveServiceUrls(process.env);
for (const [service, url] of Object.entries(services)) {
  assertInternalServiceTransport(url, { label: `${service.toUpperCase()}_URL` });
}
const app = await factory({
  db,
  secret,
  previousSecrets,
  origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  extraOrigins,
  enableHttps,
  secureCookies,
  internalMetricsAuth: true,
  requireInternalLogout: true,
  ...(trustProxy?.length ? { trustProxy } : {}),
  ...(redis ? { redis } : {}),
  ...(rateLimitStore ? { rateLimitStore } : {}),
  services,
});
await app.listen({
  port: Number(process.env.PORT ?? ports[serviceName]),
  host: process.env.HOST ?? "127.0.0.1",
});
logServiceEvent("info", name, "service_ready", {
  port: Number(process.env.PORT ?? ports[serviceName]),
  dbMode: db?.mode ?? "gateway",
  redisEnabled: Boolean(redis),
  secureCookies,
});
let closing = false;
async function shutdown(initialExit = 0) {
  if (closing) return;
  closing = true;
  const forced = setTimeout(() => process.exit(1), 35000);
  forced.unref();
  let exitCode = initialExit;
  try {
    await app.close();
  } catch (err) {
    logServiceEvent("error", serviceName, "http_close_error", {
      message: err instanceof Error ? err.message : String(err),
    });
    exitCode = 1;
  }
  try {
    await db?.close();
  } catch (err) {
    logServiceEvent("error", serviceName, "db_close_error", {
      message: err instanceof Error ? err.message : String(err),
    });
    exitCode = 1;
  }
  try {
    rateLimitStore?.close();
    await redis?.close();
  } catch (err) {
    logServiceEvent("error", serviceName, "redis_close_error", {
      message: err instanceof Error ? err.message : String(err),
    });
    exitCode = 1;
  }
  clearTimeout(forced);
  process.exit(exitCode);
}
process.on("SIGINT", () => void shutdown(0));
process.on("SIGTERM", () => void shutdown(0));
process.on("unhandledRejection", (reason) => {
  logServiceEvent("error", name, "unhandled_rejection", {
    message: reason instanceof Error ? reason.message : String(reason),
  });
  void shutdown(1);
});
process.on("uncaughtException", (err) => {
  logServiceEvent("error", name, "uncaught_exception", {
    message: err.message,
  });
  void shutdown(1);
});
