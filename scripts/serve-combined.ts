import { createHash } from "node:crypto";
import { createReadStream, existsSync, readFileSync, realpathSync } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import {
  brotliCompress,
  brotliCompressSync,
  constants as zlibConstants,
  createBrotliCompress,
  createGzip,
  gzip,
  gzipSync,
} from "node:zlib";
import type { FastifyInstance } from "fastify";
import {
  openDatabase,
  parseReadReplicaUrls,
  resolveMigrationDatabaseUrl,
  shouldSkipStartupMigrations,
  type Database,
} from "../packages/runtime/database.js";
import {
  readSecretEnv,
  readSecretRotationSet,
  validateServiceSecrets,
} from "../packages/runtime/secrets.js";
import { parseTrustedProxyCidrs } from "../packages/runtime/edge-security.js";
import {
  AI_NO_TRAIN_ROBOTS_TAG,
  shouldSendNoAiRobotsTag,
} from "../packages/runtime/ai-crawler-policy.js";
import { buildSecurityHeaders } from "../packages/runtime/security-headers.js";
import { createRedisClientFromEnv } from "../packages/runtime/redis.js";
import {
  RedisCacheStore,
  registerExternalCacheStore,
} from "../packages/runtime/cache.js";
import { RedisRateLimitStore } from "../packages/runtime/rate-limit.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { normalizePath } from "../apps/gateway/shield.js";
import {
  assertAdminNetworkAllowed,
  isAdminApiPath,
} from "../packages/runtime/admin-network-guard.js";
import { isInternalCorpusEnabled } from "../apps/learning/vault.js";
import {
  SSR_HUB_PAGES,
  renderHumansTxt,
  renderLlmsFullMarkdown,
  renderRssXml,
  renderSecurityTxt,
  renderSsrHubHtml,
  renderSsrHubMarkdown,
} from "./ssr-content-hub.js";

const DOMAIN_SERVICES = [
  "identity",
  "learning",
  "community",
  "tutor",
] as const;

type DomainKey = (typeof DOMAIN_SERVICES)[number];

const STATIC_MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".wasm": "application/wasm",
  ".glb": "model/gltf-binary",
};

const IMMUTABLE_PREFIXES = [
  "/assets/",
  "/fonts/",
  "/textures/",
  "/pets/",
  "/strokes/",
];
const NO_FALLBACK_PREFIXES = [
  "/assets/",
  "/fonts/",
  "/textures/",
  "/pets/",
  "/strokes/",
  "/audio/",
  "/audio-compressed/",
];
const STATIC_COMPRESS_CACHE_MAX_ENTRIES = 64;
const STATIC_COMPRESS_CACHE_MAX_BYTES = 16 * 1024 * 1024;
const SSR_RESPONSE_CACHE_MAX_ENTRIES = 128;
const RESERVED_PREFIXES = ["/api", "/health", "/readyz", "/metrics"];
const CANONICAL_SITE_ORIGIN = "https://polyglot.study";
const INDEXNOW_KEY_RE = /^[A-Za-z0-9-]{8,128}$/;
const DEFAULT_READINESS_TTL_MS = 2500;
const DEFAULT_READINESS_TIMEOUT_MS = 3500;
const READINESS_PATHS = new Set(["/health/ready", "/readyz", "/health"]);

export interface ReadinessCheckResult {
  ok: boolean;
  latencyMs: number;
  cached: boolean;
  error?: string;
}

export function resolveIndexNowKey(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const raw = env.INDEXNOW_KEY?.trim();
  if (!raw || !INDEXNOW_KEY_RE.test(raw)) return null;
  return raw;
}

export function resolveReadinessTimeoutMs(
  env: NodeJS.ProcessEnv = process.env,
): number {
  const parsed = Number(env.POLYGLOT_READINESS_TIMEOUT_MS);
  if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 15000) {
    return DEFAULT_READINESS_TIMEOUT_MS;
  }
  return Math.round(parsed);
}

export function createReadinessCoalescer(
  probe: () => Promise<void>,
  opts: { ttlMs?: number; timeoutMs?: number } = {},
): () => Promise<ReadinessCheckResult> {
  const ttlMs = opts.ttlMs ?? DEFAULT_READINESS_TTL_MS;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_READINESS_TIMEOUT_MS;
  let lastReadyAt = 0;
  let lastLatencyMs = 0;
  let inFlight: Promise<ReadinessCheckResult> | null = null;
  return () => {
    const now = Date.now();
    if (ttlMs > 0 && lastReadyAt > 0 && now - lastReadyAt < ttlMs) {
      return Promise.resolve({ ok: true, latencyMs: lastLatencyMs, cached: true });
    }
    if (inFlight) return inFlight;
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = Promise.race([
      probe().then(() => {
        const latencyMs = Math.round(performance.now() - started);
        lastReadyAt = Date.now();
        lastLatencyMs = latencyMs;
        return { ok: true, latencyMs, cached: false } satisfies ReadinessCheckResult;
      }),
      new Promise<ReadinessCheckResult>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Readiness probe timeout")), timeoutMs);
        timer.unref?.();
      }),
    ])
      .catch((err: unknown): ReadinessCheckResult => {
        lastReadyAt = 0;
        const latencyMs = Math.round(performance.now() - started);
        return {
          ok: false,
          latencyMs,
          cached: false,
          error: err instanceof Error ? err.message : String(err),
        };
      })
      .finally(() => {
        if (timer) clearTimeout(timer);
        inFlight = null;
      });
    inFlight = run;
    return run;
  };
}
const SSR_HUB_BY_PATH = new Map(SSR_HUB_PAGES.map((p) => [p.path, p]));
const SSR_HUB_BY_MD_PATH = new Map(SSR_HUB_PAGES.map((p) => [`${p.path}.md`, p]));
const ORIGIN_REWRITE_FILES = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
]);
const LONG_LIVED_PUBLIC_FILES = new Set([
  "/site.webmanifest",
  "/manifest.webmanifest",
  "/theme-init.js",
  "/og-cover.png",
  "/og-cover.svg",
  "/apple-touch-icon.png",
  "/favicon.ico",
  "/favicon.svg",
  "/favicon-32x32.png",
  "/favicon-dark.png",
  "/favicon-light.png",
  "/icon-192.png",
  "/icon-512.png",
]);
const LOCAL_ONLY_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
  "0.0.0.0",
]);

interface CachedSsrEntry {
  contentType: string;
  cacheControl: string;
  cdnCacheControl?: string;
  linkHeader?: string;
  etag: string;
  body: Buffer;
  encoding: "br" | "gzip" | null;
}

function normalizeAllowedHttpsOrigin(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    LOCAL_ONLY_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return null;
  }
  return parsed.origin;
}

function buildAllowedOriginMap(env: NodeJS.ProcessEnv): Map<string, string> {
  const map = new Map<string, string>();
  const candidates = [
    env.WEB_ORIGIN,
    ...(env.CORS_ALLOWED_ORIGINS ?? "").split(","),
  ];
  for (const raw of candidates) {
    const origin = normalizeAllowedHttpsOrigin(raw);
    if (!origin) continue;
    const host = new URL(origin).host.toLowerCase();
    map.set(host, origin);
  }
  return map;
}

function pickRequestOrigin(
  request: import("fastify").FastifyRequest,
  allowedByHost: ReadonlyMap<string, string>,
  fallbackOrigin: string,
): string {
  const forwarded = request.headers["x-forwarded-host"];
  const rawForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const rawHost =
    (typeof rawForwarded === "string" ? rawForwarded.split(",")[0] : undefined) ??
    request.headers.host;
  if (typeof rawHost === "string" && rawHost.trim()) {
    const candidate = rawHost.trim().toLowerCase();
    const matched = allowedByHost.get(candidate);
    if (matched) return matched;
  }
  return fallbackOrigin;
}

function makeWeakFreeEtag(buf: Buffer): string {
  return `"${createHash("sha256").update(buf).digest("base64url").slice(0, 22)}"`;
}

function compressForEncoding(
  raw: Buffer,
  encoding: "br" | "gzip" | null,
): { body: Buffer; encoding: "br" | "gzip" | null } {
  if (encoding === "br") {
    const br = brotliCompressSync(raw, STATIC_BROTLI_OPTS);
    if (br.byteLength < raw.byteLength) return { body: br, encoding: "br" };
  }
  if (encoding === "gzip") {
    const gz = gzipSync(raw, STATIC_GZIP_OPTS);
    if (gz.byteLength < raw.byteLength) return { body: gz, encoding: "gzip" };
  }
  return { body: raw, encoding: null };
}

function matchesIfNoneMatch(header: unknown, etag: string): boolean {
  if (typeof header !== "string" || !header) return false;
  return header
    .split(",")
    .map((part) => part.trim())
    .some((part) => part === "*" || part === etag || part === `W/${etag}`);
}

export function resolvePublicWebOrigin(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  return normalizeAllowedHttpsOrigin(env.WEB_ORIGIN);
}

const STATIC_COMPRESSIBLE_CTYPE_RE =
  /json|text\/(?:plain|html|css|xml|markdown)|javascript|svg\+xml|application\/xml/i;
const STATIC_BR_RE = /\bbr\b/;
const STATIC_BR_ZERO_RE = /\bbr\s*;\s*q\s*=\s*0(?:\.0+)?\b/;
const STATIC_GZIP_RE = /\bgzip\b/;
const STATIC_GZIP_ZERO_RE = /\bgzip\s*;\s*q\s*=\s*0(?:\.0+)?\b/;
const STATIC_COMPRESS_MIN_BYTES = 256;
const STATIC_COMPRESS_INLINE_MAX_BYTES = 512 * 1024;
const STATIC_COMPRESS_MAX_BYTES = 16 * 1024 * 1024;
const STATIC_BROTLI_OPTS = {
  params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
};
const STATIC_GZIP_OPTS = { level: 6 };
const staticBrotliAsync = promisify(brotliCompress);
const staticGzipAsync = promisify(gzip);

function pickStaticEncoding(header: unknown): "br" | "gzip" | null {
  if (typeof header !== "string" || !header) return null;
  const normalized = header.toLowerCase();
  if (STATIC_BR_RE.test(normalized) && !STATIC_BR_ZERO_RE.test(normalized)) {
    return "br";
  }
  if (STATIC_GZIP_RE.test(normalized) && !STATIC_GZIP_ZERO_RE.test(normalized)) {
    return "gzip";
  }
  return null;
}

function appendVaryAcceptEncoding(reply: import("fastify").FastifyReply): void {
  const existing = reply.getHeader("vary");
  if (!existing) {
    reply.header("vary", "Accept-Encoding");
    return;
  }
  const value = Array.isArray(existing) ? existing.join(", ") : String(existing);
  if (!/\baccept-encoding\b/i.test(value)) {
    reply.header("vary", `${value}, Accept-Encoding`);
  }
}

export interface CombinedDatabaseTarget {
  service: DomainKey;
  postgresUrl?: string;
  readReplicaUrls: string[];
}

export interface CombinedServerOptions {
  host?: string;
  port?: number;
  origin?: string;
  extraOrigins?: readonly string[];
  secret?: string;
  previousSecrets?: readonly string[];
  dataDir?: string | null;
  webDir?: string | null;
  serveWeb?: boolean;
  internalCorpusEnabled?: boolean;
  sharedEmbeddedDb?: boolean;
  dbPoolMax?: number;
  env?: NodeJS.ProcessEnv;
}

export interface CombinedServerHandle {
  url: string;
  host: string;
  port: number;
  serviceUrls: Record<DomainKey, string>;
  dbMode: "embedded" | "postgres";
  uniqueDatabaseCount: number;
  dbPoolMax: number;
  internalCorpusEnabled: boolean;
  webServed: boolean;
  gateway: FastifyInstance;
  close(): Promise<void>;
}

function logCombinedEvent(
  level: "info" | "error",
  event: string,
  fields: Record<string, unknown> = {},
): void {
  const line = `${JSON.stringify({ ts: new Date().toISOString(), level, service: "combined", event, ...fields })}\n`;
  if (level === "error") process.stderr.write(line);
  else process.stdout.write(line);
}

export function resolveCombinedDatabaseTargets(
  env: NodeJS.ProcessEnv = process.env,
): Record<DomainKey, CombinedDatabaseTarget> {
  const sharedUrl = readSecretEnv("DATABASE_URL", { env });
  const sharedReplicas = parseReadReplicaUrls(env.READ_DATABASE_URL);
  const targets = {} as Record<DomainKey, CombinedDatabaseTarget>;
  for (const service of DOMAIN_SERVICES) {
    const specificUrl = readSecretEnv(`${service.toUpperCase()}_DATABASE_URL`, {
      env,
    });
    const specificReplicas = parseReadReplicaUrls(
      readSecretEnv(`${service.toUpperCase()}_READ_DATABASE_URL`, { env }),
    );
    const postgresUrl = specificUrl ?? sharedUrl;
    const readReplicaUrls = specificReplicas.length
      ? specificReplicas
      : sharedReplicas;
    targets[service] = {
      service,
      ...(postgresUrl ? { postgresUrl } : {}),
      readReplicaUrls,
    };
  }
  return targets;
}

function boundPortOf(app: FastifyInstance, fallback: number): number {
  const addr = app.server.address();
  if (addr && typeof addr === "object") return addr.port;
  return fallback;
}

function isReservedPath(pathname: string): boolean {
  return RESERVED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function installStaticWebHandler(
  gateway: FastifyInstance,
  webRoot: string,
  securityHeaders: ReadonlyArray<readonly [string, string]>,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const indexPath = join(webRoot, "index.html");
  if (!existsSync(indexPath)) return false;
  const realWebRoot = realpathSync(webRoot);
  const publicOrigin = resolvePublicWebOrigin(env);
  const effectiveOrigin = publicOrigin ?? CANONICAL_SITE_ORIGIN;
  const indexNowKey = resolveIndexNowKey(env);
  const allowedOriginByHost = buildAllowedOriginMap(env);
  const rawIndexTemplate = readFileSync(indexPath, "utf8");
  const rawDiscoveryTemplates = new Map<string, { contentType: string; raw: string }>();
  for (const fileRoute of ORIGIN_REWRITE_FILES) {
    if (fileRoute === "/llms-full.txt") continue;
    const diskPath = join(realWebRoot, fileRoute.slice(1));
    if (!existsSync(diskPath)) continue;
    const ext = extname(diskPath).toLowerCase();
    rawDiscoveryTemplates.set(fileRoute, {
      contentType: STATIC_MIME_TYPES[ext] ?? "text/plain; charset=utf-8",
      raw: readFileSync(diskPath, "utf8"),
    });
  }
  const ssrResponseCache = new Map<string, CachedSsrEntry>();
  const getOrBuildSsrEntry = (
    requestOrigin: string,
    pathname: string,
    encoding: "br" | "gzip" | null,
  ): CachedSsrEntry | null => {
    const cacheKey = `${requestOrigin}\0${pathname}\0${encoding ?? "identity"}`;
    const cached = ssrResponseCache.get(cacheKey);
    if (cached) {
      ssrResponseCache.delete(cacheKey);
      ssrResponseCache.set(cacheKey, cached);
      return cached;
    }
    const rewriteOrigin = (text: string): string =>
      requestOrigin !== CANONICAL_SITE_ORIGIN
        ? text.replaceAll(CANONICAL_SITE_ORIGIN, requestOrigin)
        : text;
    let raw: Buffer | null = null;
    let contentType = "text/html; charset=utf-8";
    let cacheControl = "public, max-age=86400, stale-while-revalidate=604800";
    let cdnCacheControl: string | undefined;
    let linkHeader: string | undefined;
    if (pathname === "/" || pathname === "/index.html") {
      raw = Buffer.from(rewriteOrigin(rawIndexTemplate), "utf8");
      cacheControl = "no-cache, must-revalidate";
      cdnCacheControl = "no-store";
      linkHeader =
        '</llms.txt>; rel="alternate"; type="text/plain", </llms.txt>; rel="describedby"; type="text/markdown", </llms-full.txt>; rel="alternate"; type="text/plain", </rss.xml>; rel="alternate"; type="application/rss+xml"';
    } else if (SSR_HUB_BY_PATH.has(pathname)) {
      const page = SSR_HUB_BY_PATH.get(pathname)!;
      raw = Buffer.from(renderSsrHubHtml(page, requestOrigin), "utf8");
      linkHeader = page.isContact
        ? `</contact.md>; rel="describedby"; type="text/markdown", </contact.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="alternate"; type="text/plain", </rss.xml>; rel="alternate"; type="application/rss+xml"`
        : `</llms.txt>; rel="describedby"; type="text/markdown", <${page.path}.md>; rel="alternate"; type="text/markdown", </rss.xml>; rel="alternate"; type="application/rss+xml"`;
    } else if (SSR_HUB_BY_MD_PATH.has(pathname)) {
      const page = SSR_HUB_BY_MD_PATH.get(pathname)!;
      raw = Buffer.from(renderSsrHubMarkdown(page, requestOrigin), "utf8");
      contentType = "text/markdown; charset=utf-8";
      linkHeader = page.isContact
        ? `</contact.md>; rel="describedby"; type="text/markdown", <${page.path}>; rel="canonical"; type="text/html"`
        : `</llms.txt>; rel="describedby"; type="text/markdown", <${page.path}>; rel="canonical"; type="text/html"`;
    } else if (pathname === "/llms-full.txt") {
      raw = Buffer.from(renderLlmsFullMarkdown(requestOrigin), "utf8");
      contentType = "text/plain; charset=utf-8";
    } else if (pathname === "/rss.xml") {
      raw = Buffer.from(renderRssXml(requestOrigin), "utf8");
      contentType = "application/rss+xml; charset=utf-8";
    } else if (pathname === "/humans.txt") {
      raw = Buffer.from(renderHumansTxt(requestOrigin), "utf8");
      contentType = "text/plain; charset=utf-8";
    } else if (pathname === "/.well-known/security.txt") {
      raw = Buffer.from(renderSecurityTxt(requestOrigin), "utf8");
      contentType = "text/plain; charset=utf-8";
    } else if (indexNowKey && pathname === `/${indexNowKey}.txt`) {
      raw = Buffer.from(indexNowKey, "utf8");
      contentType = "text/plain; charset=utf-8";
    } else if (rawDiscoveryTemplates.has(pathname)) {
      const tpl = rawDiscoveryTemplates.get(pathname)!;
      raw = Buffer.from(rewriteOrigin(tpl.raw), "utf8");
      contentType = tpl.contentType;
    }
    if (!raw) return null;
    const compressed = compressForEncoding(raw, encoding);
    const entry: CachedSsrEntry = {
      contentType,
      cacheControl,
      ...(cdnCacheControl ? { cdnCacheControl } : {}),
      ...(linkHeader ? { linkHeader } : {}),
      etag: makeWeakFreeEtag(compressed.body),
      body: compressed.body,
      encoding: compressed.encoding,
    };
    while (ssrResponseCache.size >= SSR_RESPONSE_CACHE_MAX_ENTRIES) {
      const oldestKey = ssrResponseCache.keys().next().value;
      if (oldestKey === undefined) break;
      ssrResponseCache.delete(oldestKey);
    }
    ssrResponseCache.set(cacheKey, entry);
    return entry;
  };
  const rawAudioDir = env.POLYGLOT_AUDIO_DIR?.trim() || resolve("apps/web/public/audio");
  const rawCompressedAudioDir =
    env.POLYGLOT_COMPRESSED_AUDIO_DIR?.trim() || resolve("apps/web/public/audio-compressed");
  const realAudioRoot = existsSync(rawAudioDir) ? realpathSync(rawAudioDir) : null;
  const realCompressedAudioRoot = existsSync(rawCompressedAudioDir)
    ? realpathSync(rawCompressedAudioDir)
    : null;
  let audioIndexState: {
    sig: string;
    byKey: Map<string, unknown>;
  } | null = null;
  let audioIndexLoading: Promise<Map<string, unknown> | null> | null = null;
  const getAudioLookupMap = async (): Promise<Map<string, unknown> | null> => {
    if (!realAudioRoot) return null;
    const manifestPath = join(realAudioRoot, "manifest.json");
    let fileStat;
    try {
      fileStat = await stat(manifestPath);
      if (!fileStat.isFile()) return null;
    } catch {
      return null;
    }
    const sig = `${fileStat.mtimeMs}:${fileStat.size}`;
    if (audioIndexState && audioIndexState.sig === sig) {
      return audioIndexState.byKey;
    }
    if (!audioIndexLoading) {
      audioIndexLoading = readFile(manifestPath, "utf8")
        .then((raw) => {
          const parsed = JSON.parse(raw) as {
            schemaVersion?: unknown;
            assets?: unknown;
          };
          const byKey = new Map<string, unknown>();
          if (parsed?.schemaVersion === 1 && Array.isArray(parsed.assets)) {
            for (const item of parsed.assets) {
              if (!item || typeof item !== "object") continue;
              const rec = item as { language?: unknown; text?: unknown };
              if (
                (rec.language === "en" ||
                  rec.language === "zh" ||
                  rec.language === "vi") &&
                typeof rec.text === "string"
              ) {
                const normalized = rec.text.normalize("NFC").trim();
                const digest = createHash("sha256")
                  .update(normalized, "utf8")
                  .digest("hex");
                const key = `${rec.language}:${digest}`;
                if (!byKey.has(key)) byKey.set(key, item);
              }
            }
          }
          audioIndexState = { sig, byKey };
          return byKey;
        })
        .catch(() => null)
        .finally(() => {
          audioIndexLoading = null;
        });
    }
    return audioIndexLoading;
  };
  let compressedIndexState: {
    sig: string;
    variants: Record<string, unknown>;
  } | null = null;
  let compressedIndexLoading: Promise<Record<string, unknown> | null> | null =
    null;
  const getCompressedVariantsMap = async (): Promise<Record<
    string,
    unknown
  > | null> => {
    if (!realCompressedAudioRoot) return null;
    const manifestPath = join(
      realCompressedAudioRoot,
      "audio-compressed-manifest.json",
    );
    let fileStat;
    try {
      fileStat = await stat(manifestPath);
      if (!fileStat.isFile()) return null;
    } catch {
      return null;
    }
    const sig = `${fileStat.mtimeMs}:${fileStat.size}`;
    if (compressedIndexState && compressedIndexState.sig === sig) {
      return compressedIndexState.variants;
    }
    if (!compressedIndexLoading) {
      compressedIndexLoading = readFile(manifestPath, "utf8")
        .then((raw) => {
          const parsed = JSON.parse(raw) as { variants?: unknown };
          const variants =
            parsed?.variants &&
            typeof parsed.variants === "object" &&
            !Array.isArray(parsed.variants)
              ? (parsed.variants as Record<string, unknown>)
              : {};
          compressedIndexState = { sig, variants };
          return variants;
        })
        .catch(() => null)
        .finally(() => {
          compressedIndexLoading = null;
        });
    }
    return compressedIndexLoading;
  };
  const staticCompressCache = new Map<
    string,
    { body: Buffer; encoding: "br" | "gzip" | null }
  >();
  let staticCompressCacheBytes = 0;
  const setStaticCompressCache = (
    key: string,
    entry: { body: Buffer; encoding: "br" | "gzip" | null },
  ) => {
    if (entry.body.byteLength > STATIC_COMPRESS_CACHE_MAX_BYTES) return;
    const prev = staticCompressCache.get(key);
    if (prev) {
      staticCompressCacheBytes -= prev.body.byteLength;
      staticCompressCache.delete(key);
    }
    while (
      staticCompressCache.size >= STATIC_COMPRESS_CACHE_MAX_ENTRIES ||
      staticCompressCacheBytes + entry.body.byteLength > STATIC_COMPRESS_CACHE_MAX_BYTES
    ) {
      const oldestKey = staticCompressCache.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = staticCompressCache.get(oldestKey);
      staticCompressCache.delete(oldestKey);
      if (oldest) staticCompressCacheBytes -= oldest.body.byteLength;
    }
    staticCompressCache.set(key, entry);
    staticCompressCacheBytes += entry.body.byteLength;
  };

  const applySecurityHeaders = (reply: import("fastify").FastifyReply) => {
    for (let i = 0; i < securityHeaders.length; i++) {
      const [key, value] = securityHeaders[i]!;
      reply.header(key, value);
    }
  };

  gateway.setNotFoundHandler(async (request, reply) => {
    applySecurityHeaders(reply);
    const rawUrl = request.raw.url ?? request.url;
    const qIdx = rawUrl.indexOf("?");
    const rawPathname = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
    const sendNotFound = () => {
      reply.header("cache-control", "no-store");
      return reply.status(404).send({
        error: {
          code: "NOT_FOUND",
          message: "Not found.",
          requestId: request.id,
        },
      });
    };

    if (
      (request.method !== "GET" && request.method !== "HEAD") ||
      isReservedPath(rawPathname)
    ) {
      return sendNotFound();
    }

    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(rawPathname);
    } catch {
      return sendNotFound();
    }
    if (
      decodedPath.includes("\0") ||
      decodedPath.includes("\\") ||
      decodedPath.split("/").some((segment) => segment === "." || segment === "..")
    ) {
      return sendNotFound();
    }

    const sendCachedSsr = (entry: CachedSsrEntry) => {
      reply.header("content-type", entry.contentType);
      reply.header("cache-control", entry.cacheControl);
      if (entry.cdnCacheControl) {
        reply.header("cdn-cache-control", entry.cdnCacheControl);
      }
      if (entry.linkHeader) {
        reply.header("link", entry.linkHeader);
      }
      if (shouldSendNoAiRobotsTag(decodedPath, entry.contentType)) {
        reply.header("x-robots-tag", AI_NO_TRAIN_ROBOTS_TAG);
      }
      reply.header("etag", entry.etag);
      appendVaryAcceptEncoding(reply);
      if (matchesIfNoneMatch(request.headers["if-none-match"], entry.etag)) {
        return reply.status(304).send();
      }
      if (entry.encoding) {
        reply.header("content-encoding", entry.encoding);
      }
      reply.header("content-length", String(entry.body.byteLength));
      if (request.method === "HEAD") return reply.status(200).send();
      return reply.status(200).send(entry.body);
    };

    const requestOrigin = pickRequestOrigin(
      request,
      allowedOriginByHost,
      effectiveOrigin,
    );
    const requestEncoding = pickStaticEncoding(request.headers["accept-encoding"]);
    const ssrEntry = getOrBuildSsrEntry(
      requestOrigin,
      decodedPath,
      requestEncoding,
    );
    if (ssrEntry) {
      return sendCachedSsr(ssrEntry);
    }

    const sendIndex = () => {
      const entry = getOrBuildSsrEntry(requestOrigin, "/", requestEncoding);
      if (entry) return sendCachedSsr(entry);
      return sendNotFound();
    };

    if (decodedPath === "/audio/lookup") {
      const params = new URLSearchParams(qIdx === -1 ? "" : rawUrl.slice(qIdx + 1));
      const lang = (params.get("language") ?? "").toLowerCase();
      const digest = (params.get("textSha256") ?? "").toLowerCase();
      if (
        (lang !== "en" && lang !== "zh" && lang !== "vi") ||
        !/^[a-f0-9]{64}$/.test(digest)
      ) {
        reply.header("cache-control", "no-store");
        return reply.status(400).send({
          error: {
            code: "INVALID_AUDIO_LOOKUP",
            message: "Invalid audio lookup parameters.",
            requestId: request.id,
          },
        });
      }
      const index = await getAudioLookupMap();
      if (!index) return sendNotFound();
      const match = index.get(`${lang}:${digest}`);
      const payload = Buffer.from(
        JSON.stringify({ schemaVersion: 1, assets: match ? [match] : [] }),
        "utf8",
      );
      reply.header("content-type", "application/json; charset=utf-8");
      reply.header("cache-control", "no-cache");
      reply.header("content-length", String(payload.byteLength));
      if (request.method === "HEAD") return reply.status(200).send();
      return reply.status(200).send(payload);
    }

    if (decodedPath === "/audio-compressed/lookup") {
      const params = new URLSearchParams(qIdx === -1 ? "" : rawUrl.slice(qIdx + 1));
      const src = params.get("src") ?? "";
      if (!/^\/audio\/(?:en|zh|vi)\/[a-f0-9]{64}\.wav$/.test(src)) {
        reply.header("cache-control", "no-store");
        return reply.status(400).send({
          error: {
            code: "INVALID_AUDIO_LOOKUP",
            message: "Invalid compressed audio lookup parameter.",
            requestId: request.id,
          },
        });
      }
      const variants = await getCompressedVariantsMap();
      if (!variants) return sendNotFound();
      const variant = Object.prototype.hasOwnProperty.call(variants, src)
        ? variants[src]
        : undefined;
      const payload = Buffer.from(
        JSON.stringify({
          schemaVersion: 1,
          variants: variant ? { [src]: variant } : {},
        }),
        "utf8",
      );
      reply.header("content-type", "application/json; charset=utf-8");
      reply.header("cache-control", "no-cache");
      reply.header("content-length", String(payload.byteLength));
      if (request.method === "HEAD") return reply.status(200).send();
      return reply.status(200).send(payload);
    }

    const tryServeFromRoot = async (baseRoot: string, relativeSubpath: string) => {
      const candidate = resolve(baseRoot, relativeSubpath);
      if (candidate === baseRoot || !candidate.startsWith(`${baseRoot}${sep}`)) return false;
      try {
        const realCandidate = await realpath(candidate);
        if (!realCandidate.startsWith(`${baseRoot}${sep}`)) return false;
        const fileStat = await stat(realCandidate);
        if (!fileStat.isFile()) return false;
        const ext = extname(realCandidate).toLowerCase();
        const contentType = STATIC_MIME_TYPES[ext] ?? "application/octet-stream";
        reply.header("content-type", contentType);
        if (shouldSendNoAiRobotsTag(decodedPath, contentType)) {
          reply.header("x-robots-tag", AI_NO_TRAIN_ROBOTS_TAG);
        }
        if (
          decodedPath === "/audio/manifest.json" ||
          decodedPath === "/audio-compressed/audio-compressed-manifest.json" ||
          decodedPath === "/pets/models/manifest.json"
        ) {
          reply.header("cache-control", "no-cache");
        } else if (
          IMMUTABLE_PREFIXES.some((p) => decodedPath.startsWith(p)) ||
          decodedPath.startsWith("/audio/") ||
          decodedPath.startsWith("/audio-compressed/")
        ) {
          reply.header("cache-control", "public, max-age=31536000, immutable");
          reply.header("cdn-cache-control", "public, max-age=31536000, immutable");
        } else if (decodedPath === "/sw.js") {
          reply.header("cache-control", "no-cache, must-revalidate");
          reply.header("cdn-cache-control", "no-store");
        } else if (
          LONG_LIVED_PUBLIC_FILES.has(decodedPath) ||
          decodedPath.startsWith("/favicons/")
        ) {
          reply.header("cache-control", "public, max-age=31536000, stale-while-revalidate=86400");
        } else if (ORIGIN_REWRITE_FILES.has(decodedPath)) {
          reply.header("cache-control", "public, max-age=86400, stale-while-revalidate=604800");
        } else {
          reply.header("cache-control", "public, max-age=86400");
        }
        const canCompress =
          STATIC_COMPRESSIBLE_CTYPE_RE.test(contentType) &&
          fileStat.size >= STATIC_COMPRESS_MIN_BYTES &&
          fileStat.size <= STATIC_COMPRESS_MAX_BYTES;
        if (canCompress) {
          appendVaryAcceptEncoding(reply);
          const encoding = pickStaticEncoding(request.headers["accept-encoding"]);
          if (encoding) {
            if (fileStat.size <= STATIC_COMPRESS_INLINE_MAX_BYTES) {
              const cacheKey = `${realCandidate}:${fileStat.mtimeMs}:${fileStat.size}:${encoding}`;
              let cached = staticCompressCache.get(cacheKey);
              if (!cached) {
                const rawBuf = await readFile(realCandidate);
                const compressed =
                  encoding === "br"
                    ? await staticBrotliAsync(rawBuf, STATIC_BROTLI_OPTS)
                    : await staticGzipAsync(rawBuf, STATIC_GZIP_OPTS);
                cached =
                  compressed.byteLength < rawBuf.byteLength
                    ? { body: compressed, encoding }
                    : { body: rawBuf, encoding: null };
                setStaticCompressCache(cacheKey, cached);
              }
              if (cached.encoding) {
                reply.header("content-encoding", cached.encoding);
              }
              reply.header("content-length", String(cached.body.byteLength));
              if (request.method === "HEAD") {
                void reply.status(200).send();
              } else {
                void reply.status(200).send(cached.body);
              }
              return true;
            }
            reply.header("content-encoding", encoding);
            reply.removeHeader("content-length");
            if (request.method === "HEAD") {
              void reply.status(200).send();
            } else {
              const source = createReadStream(realCandidate);
              const compressor =
                encoding === "br"
                  ? createBrotliCompress(STATIC_BROTLI_OPTS)
                  : createGzip(STATIC_GZIP_OPTS);
              source.on("error", (err) => compressor.destroy(err));
              void reply.status(200).send(source.pipe(compressor));
            }
            return true;
          }
        }
        reply.header("content-length", String(fileStat.size));
        if (request.method === "HEAD") {
          void reply.status(200).send();
        } else {
          void reply.status(200).send(createReadStream(realCandidate));
        }
        return true;
      } catch {
        return false;
      }
    };

    if (decodedPath === "/manifest.webmanifest") {
      if (await tryServeFromRoot(realWebRoot, "site.webmanifest")) return reply;
    }
    const relPath = decodedPath.replace(/^\/+/, "");
    if (await tryServeFromRoot(realWebRoot, relPath)) return reply;
    if (realAudioRoot && decodedPath.startsWith("/audio/")) {
      if (await tryServeFromRoot(realAudioRoot, decodedPath.slice("/audio/".length))) {
        return reply;
      }
    }
    if (realCompressedAudioRoot && decodedPath.startsWith("/audio-compressed/")) {
      if (
        await tryServeFromRoot(
          realCompressedAudioRoot,
          decodedPath.slice("/audio-compressed/".length),
        )
      ) {
        return reply;
      }
    }

    const lastSegment = decodedPath.slice(decodedPath.lastIndexOf("/") + 1);
    if (
      NO_FALLBACK_PREFIXES.some((p) => decodedPath.startsWith(p)) ||
      lastSegment.includes(".")
    ) {
      return sendNotFound();
    }

    return sendIndex();
  });

  return true;
}

export async function startCombinedServer(
  options: CombinedServerOptions = {},
): Promise<CombinedServerHandle> {
  const env = options.env ?? process.env;
  const host = options.host ?? env.HOST ?? "127.0.0.1";
  const requestedPort = options.port ?? Number(env.PORT ?? 4100);
  const rawPoolMax = options.dbPoolMax ?? Number(env.DB_POOL_MAX ?? 4);
  const dbPoolMax =
    Number.isSafeInteger(rawPoolMax) && rawPoolMax >= 1 && rawPoolMax <= 50
      ? rawPoolMax
      : 4;
  const hadProcessPoolMax = Object.prototype.hasOwnProperty.call(
    process.env,
    "DB_POOL_MAX",
  );
  const previousProcessPoolMax = process.env.DB_POOL_MAX;
  if (!hadProcessPoolMax || options.dbPoolMax !== undefined) {
    process.env.DB_POOL_MAX = String(dbPoolMax);
  }

  let secret: string;
  let previousSecrets: readonly string[];
  if (options.secret) {
    secret = options.secret;
    previousSecrets = options.previousSecrets ?? [];
  } else {
    const validated = validateServiceSecrets({
      service: "identity",
      requireDbUrl: false,
      env,
    });
    const secrets = readSecretRotationSet(
      "INTERNAL_SECRET",
      "INTERNAL_SECRET_PREVIOUS",
      32,
      env,
    );
    secret = secrets[0]!;
    previousSecrets = validated.internalSecrets.slice(1);
  }

  const internalCorpusEnabled =
    options.internalCorpusEnabled ??
    isInternalCorpusEnabled(env.POLYGLOT_INTERNAL_CORPUS_ENABLED);
  const dbTargets = resolveCombinedDatabaseTargets(env);
  const openedDbs = new Set<Database>();
  const serviceDbs = {} as Record<DomainKey, Database>;
  const apps: FastifyInstance[] = [];
  let gatewayApp: FastifyInstance | undefined;
  let redis: ReturnType<typeof createRedisClientFromEnv> = null;
  let rateLimitStore: RedisRateLimitStore | undefined;

  const cleanup = async () => {
    const errors: unknown[] = [];
    if (gatewayApp) {
      try {
        await gatewayApp.close();
      } catch (err) {
        errors.push(err);
      }
      gatewayApp = undefined;
    }
    for (let i = apps.length - 1; i >= 0; i--) {
      try {
        await apps[i]!.close();
      } catch (err) {
        errors.push(err);
      }
    }
    apps.length = 0;
    for (const db of openedDbs) {
      try {
        await db.close();
      } catch (err) {
        errors.push(err);
      }
    }
    openedDbs.clear();
    try {
      rateLimitStore?.close();
      await redis?.close();
    } catch (err) {
      errors.push(err);
    }
    if (!hadProcessPoolMax) {
      delete process.env.DB_POOL_MAX;
    } else if (options.dbPoolMax !== undefined) {
      process.env.DB_POOL_MAX = previousProcessPoolMax;
    }
    if (errors.length > 0) {
      throw errors[0];
    }
  };

  try {
    const pgByKey = new Map<string, Database>();
    const pgKeys = new Set<string>();
    for (const service of DOMAIN_SERVICES) {
      const target = dbTargets[service];
      if (target.postgresUrl) {
        pgKeys.add(`${target.postgresUrl}\0${target.readReplicaUrls.join(",")}`);
      }
    }
    let sharedEmbedded: Database | undefined;
    const resolvedDataDir =
      options.dataDir === undefined ? resolve(".data") : options.dataDir;
    const useSharedEmbedded =
      options.sharedEmbeddedDb ??
      (resolvedDataDir === null || !existsSync(join(resolvedDataDir, "identity")));

    const skipMigrations = shouldSkipStartupMigrations(env);
    const migrationPostgresUrl = resolveMigrationDatabaseUrl(env);
    for (const service of DOMAIN_SERVICES) {
      const target = dbTargets[service];
      if (target.postgresUrl) {
        const key = `${target.postgresUrl}\0${target.readReplicaUrls.join(",")}`;
        let db = pgByKey.get(key);
        if (!db) {
          db = await openDatabase({
            name: pgKeys.size === 1 ? "combined" : service,
            postgresUrl: target.postgresUrl,
            ...(target.readReplicaUrls.length
              ? { readPostgresUrls: target.readReplicaUrls }
              : {}),
            ...(!skipMigrations &&
            migrationPostgresUrl &&
            migrationPostgresUrl !== target.postgresUrl
              ? { migrationPostgresUrl }
              : {}),
            skipMigrations,
          });
          pgByKey.set(key, db);
          openedDbs.add(db);
        }
        serviceDbs[service] = db;
      } else if (useSharedEmbedded) {
        if (!sharedEmbedded) {
          sharedEmbedded = await openDatabase({
            name: "combined",
            ...(resolvedDataDir ? { dataDir: resolvedDataDir } : {}),
            skipMigrations,
          });
          openedDbs.add(sharedEmbedded);
        }
        serviceDbs[service] = sharedEmbedded;
      } else {
        const db = await openDatabase({
          name: service,
          ...(resolvedDataDir ? { dataDir: resolvedDataDir } : {}),
          skipMigrations,
        });
        openedDbs.add(db);
        serviceDbs[service] = db;
      }
    }

    redis = createRedisClientFromEnv(env, "gateway");
    if (
      redis &&
      (env.CACHE_BACKEND ?? "").trim().toLowerCase() !== "memory"
    ) {
      registerExternalCacheStore(
        ({ name: cacheName, defaultTtlMs }) =>
          new RedisCacheStore(redis!, { name: cacheName, defaultTtlMs }),
      );
    }
    rateLimitStore = redis ? new RedisRateLimitStore(redis) : undefined;

    const identityApp = await createIdentityApp({
      db: serviceDbs.identity,
      secret,
      previousSecrets,
      requireInternalLogout: true,
    });
    apps.push(identityApp);
    await identityApp.listen({ host: "127.0.0.1", port: 0 });
    const identityUrl = `http://127.0.0.1:${boundPortOf(identityApp, 4101)}`;

    const examObservationsEnabled = env.EXAM_OBSERVATIONS_ENABLED !== "0";

    const learningApp = await createLearningApp({
      db: serviceDbs.learning,
      secret,
      services: { identity: identityUrl },
      examObservations: { enabled: examObservationsEnabled },
      internalCorpus: { enabled: internalCorpusEnabled },
    });
    apps.push(learningApp);
    await learningApp.listen({ host: "127.0.0.1", port: 0 });
    const learningUrl = `http://127.0.0.1:${boundPortOf(learningApp, 4102)}`;

    const communityApp = await createCommunityApp({
      db: serviceDbs.community,
      secret,
      services: { identity: identityUrl, learning: learningUrl },
      examObservations: { enabled: examObservationsEnabled },
      ...(redis ? { redis } : {}),
    });
    apps.push(communityApp);
    await communityApp.listen({ host: "127.0.0.1", port: 0 });
    const communityUrl = `http://127.0.0.1:${boundPortOf(communityApp, 4103)}`;

    const tutorApp = await createTutorApp({
      db: serviceDbs.tutor,
      secret,
      services: {
        identity: identityUrl,
        learning: learningUrl,
        community: communityUrl,
      },
      ...(redis ? { redis } : {}),
    });
    apps.push(tutorApp);
    await tutorApp.listen({ host: "127.0.0.1", port: 0 });
    const tutorUrl = `http://127.0.0.1:${boundPortOf(tutorApp, 4104)}`;

    const serviceUrls: Record<DomainKey, string> = {
      identity: identityUrl,
      learning: learningUrl,
      community: communityUrl,
      tutor: tutorUrl,
    };

    const trustProxy = parseTrustedProxyCidrs(env.TRUST_PROXY_CIDRS);
    const enableHttps =
      env.ENABLE_HTTPS === "true" || env.ENABLE_HTTPS === "1";
    const secureCookies =
      enableHttps ||
      env.SECURE_COOKIES === "1" ||
      (env.NODE_ENV === "production" && env.SECURE_COOKIES !== "0");
    const extraOrigins = options.extraOrigins ??
      (env.CORS_ALLOWED_ORIGINS ?? "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);
    const defaultOriginPort = requestedPort > 0 ? requestedPort : 4100;
    const origin =
      options.origin ??
      env.WEB_ORIGIN ??
      `http://localhost:${defaultOriginPort}`;

    gatewayApp = createGatewayApp({
      services: serviceUrls,
      secret,
      origin,
      extraOrigins,
      enableHttps,
      secureCookies,
      internalMetricsAuth: true,
      ...(trustProxy?.length ? { trustProxy } : {}),
      ...(redis ? { redis } : {}),
      ...(rateLimitStore ? { rateLimitStore } : {}),
    });

    const combinedSecurityHeaders = Object.entries(buildSecurityHeaders({ env }));
    const readinessTimeoutMs = resolveReadinessTimeoutMs(env);
    const checkCombinedReady = createReadinessCoalescer(
      async () => {
        const checks = await Promise.all(
          Object.entries(serviceUrls).map(async ([svc, base]) => {
            const response = await fetch(`${base}/health/ready`, {
              signal: AbortSignal.timeout(readinessTimeoutMs),
              redirect: "error",
            });
            return [svc, response.ok] as const;
          }),
        );
        const down = checks.filter(([, ok]) => !ok).map(([svc]) => svc);
        if (down.length > 0) {
          throw new Error(`upstream readiness failed: ${down.join(", ")}`);
        }
      },
      { ttlMs: DEFAULT_READINESS_TTL_MS, timeoutMs: readinessTimeoutMs },
    );
    gatewayApp.addHook("onRequest", async (request, reply) => {
      if (isAdminApiPath(normalizePath(request.url))) {
        assertAdminNetworkAllowed(request, env);
      }
      if (request.method !== "GET" && request.method !== "HEAD") return;
      const rawUrl = request.raw.url ?? request.url;
      const qIdx = rawUrl.indexOf("?");
      const pathname = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
      if (!READINESS_PATHS.has(pathname)) return;
      for (const [k, v] of combinedSecurityHeaders) reply.header(k, v);
      reply.header("cache-control", "no-store");
      const result = await checkCombinedReady();
      if (result.ok) {
        const payload = {
          data: {
            service: "gateway",
            status: "ready",
            latencyMs: result.latencyMs,
            uptimeSeconds: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
            checks: { cached: result.cached },
          },
        };
        if (request.method === "HEAD") return reply.status(200).send();
        return reply.status(200).send(payload);
      }
      const errPayload = {
        error: {
          code: "NOT_READY",
          message: "Service is not ready.",
          requestId: request.id,
        },
        data: {
          service: "gateway",
          status: "degraded",
          latencyMs: result.latencyMs,
          timestamp: new Date().toISOString(),
        },
      };
      if (request.method === "HEAD") return reply.status(503).send();
      return reply.status(503).send(errPayload);
    });

    const serveWebFlag = env.POLYGLOT_SERVE_WEB?.trim().toLowerCase();
    const shouldServeWeb =
      options.serveWeb ?? (serveWebFlag !== "0" && serveWebFlag !== "false");
    const webDir =
      options.webDir === undefined ? resolve("dist/web") : options.webDir;
    const webServed =
      shouldServeWeb && webDir
        ? installStaticWebHandler(
            gatewayApp,
            webDir,
            combinedSecurityHeaders,
            env,
          )
        : false;

    await gatewayApp.listen({ host, port: requestedPort });
    const boundPort = boundPortOf(gatewayApp, requestedPort);
    const urlHost = host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host;

    let closed = false;
    return {
      url: `http://${urlHost}:${boundPort}`,
      host,
      port: boundPort,
      serviceUrls,
      dbMode: serviceDbs.identity.mode,
      uniqueDatabaseCount: openedDbs.size,
      dbPoolMax,
      internalCorpusEnabled,
      webServed,
      gateway: gatewayApp,
      async close() {
        if (closed) return;
        closed = true;
        await cleanup();
      },
    };
  } catch (err) {
    await cleanup().catch(() => {});
    throw err;
  }
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const server = await startCombinedServer();
  logCombinedEvent("info", "combined_ready", {
    host: server.host,
    port: server.port,
    dbMode: server.dbMode,
    uniqueDatabaseCount: server.uniqueDatabaseCount,
    dbPoolMax: server.dbPoolMax,
    internalCorpusEnabled: server.internalCorpusEnabled,
    webServed: server.webServed,
  });

  let shuttingDown = false;
  async function shutdown(initialExit = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    const forced = setTimeout(() => process.exit(1), 35000);
    forced.unref();
    let exitCode = initialExit;
    try {
      await server.close();
    } catch (err) {
      logCombinedEvent("error", "combined_shutdown_error", {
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
    logCombinedEvent("error", "unhandled_rejection", {
      message: reason instanceof Error ? reason.message : String(reason),
    });
    void shutdown(1);
  });
  process.on("uncaughtException", (err) => {
    logCombinedEvent("error", "uncaught_exception", {
      message: err.message,
    });
    void shutdown(1);
  });
}
