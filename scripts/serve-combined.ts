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
import { isInternalCorpusEnabled } from "../apps/learning/vault.js";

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
const RESERVED_PREFIXES = ["/api", "/health", "/readyz", "/metrics"];
const CANONICAL_SITE_ORIGIN = "https://polyglot.study";
const ORIGIN_REWRITE_FILES = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
]);
const LONG_LIVED_PUBLIC_FILES = new Set([
  "/site.webmanifest",
  "/manifest.webmanifest",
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

interface PrebuiltStaticPayload {
  contentType: string;
  cacheControl: string;
  raw: Buffer;
  br: Buffer | null;
  gzip: Buffer | null;
}

interface StaticGuideSpec {
  path: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  courseName: string;
  courseLanguage: string | readonly string[];
  educationalLevel: string;
  rows: ReadonlyArray<readonly [string, string, string]>;
  faqs: ReadonlyArray<readonly [string, string]>;
}

const STATIC_GUIDES: readonly StaticGuideSpec[] = [
  {
    path: "/guides/english-cefr",
    title: "English CEFR A0–C2 Self-Study Guide — Polyglot",
    description:
      "Structured CEFR A0–C2 English guide covering IPA phonetics, Opus listening and shadowing, FSRS vocabulary retention, and timed IELTS, VSTEP, and Cambridge mocks.",
    h1: "English Self-Study Guide (CEFR A0–C2)",
    summary:
      "Polyglot organizes English mastery from CEFR A0 phonics through C2 academic fluency using progressive lessons, IPA phonetics cues, compressed Opus listening clips, FSRS spaced repetition, and timed mock exams.",
    courseName: "English Self-Study Track (CEFR A0–C2)",
    courseLanguage: "en",
    educationalLevel: "CEFR A0–C2",
    rows: [
      ["A0–A2 Foundation", "High-frequency grammar, everyday dialogues, IPA phoneme drills", "Opus audio shadowing, guided typing recall, diagnostic placement"],
      ["B1–B2 Independent", "Workplace reading, structured listening, essay templates", "Timed VSTEP and Cambridge mocks, FSRS vocabulary decks"],
      ["C1–C2 Mastery", "Academic discourse, nuanced syntax, contrastive phrasing", "Timed IELTS mock tests, Smart Topic Vault dossiers, Mistake Clinic"],
    ],
    faqs: [
      [
        "How does Polyglot calibrate English CEFR levels?",
        "Learners take a four-skill diagnostic covering reading, typing, listening, and speaking evidence so the adaptive study plan assigns lessons matched to CEFR A0–C2 readiness.",
      ],
      [
        "Which standardized English mock exams are included?",
        "Polyglot offers server-timed IELTS, VSTEP, and Cambridge practice exams paired with a Mistake Clinic that replays missed questions in context.",
      ],
    ],
  },
  {
    path: "/guides/chinese-hsk",
    title: "Mandarin Chinese HSK 0–9 Self-Study Guide — Polyglot",
    description:
      "Structured HSK 0–9 Mandarin Chinese guide covering tones, Pinyin, Sino-Vietnamese cognates, Hanzi stroke order, Opus audio clips, and timed HSK practice exams.",
    h1: "Mandarin Chinese Self-Study Guide (HSK 0–9)",
    summary:
      "Polyglot teaches Mandarin Chinese from HSK 0 tone awareness through HSK 9 advanced literacy with Pinyin pitch contours, Simplified and Traditional script awareness, Sino-Vietnamese cognates, and dedicated Hanzi stroke coaching.",
    courseName: "Mandarin Chinese Self-Study Track (HSK 0–9)",
    courseLanguage: "zh",
    educationalLevel: "HSK 0–9",
    rows: [
      ["HSK 0–2 Foundation", "Four tones, Pinyin initials and finals, core radicals", "Stroke-by-stroke Hanzi canvas, Opus tone listening, Pinyin IME basics"],
      ["HSK 3–6 Intermediate", "Compound grammar, Sino-Vietnamese cognates, multi-paragraph reading", "FSRS vocabulary arena, dictation studio, timed HSK mock exams"],
      ["HSK 7–9 Advanced", "Formal register, idioms, technical and academic dossiers", "Smart Topic Vault trilingual dossiers, contrastive syntax review, Elo arena"],
    ],
    faqs: [
      [
        "Does Polyglot support both Simplified and Traditional Hanzi awareness?",
        "Yes. Lessons highlight core Simplified forms alongside Traditional script awareness and Sino-Vietnamese cognate roots for Vietnamese and English learners.",
      ],
      [
        "How are Mandarin tones practiced on Polyglot?",
        "Learners pair pitch-contour visualizers and sagittal vocal-tract cues with native-speed Opus audio clips for shadowing and dictation.",
      ],
    ],
  },
  {
    path: "/guides/hanzi-writing",
    title: "Hanzi Stroke-Order Handwriting & Pinyin IME Guide — Polyglot",
    description:
      "Learn how Polyglot separates interactive Hanzi stroke-order handwriting on SVG canvases from Pinyin system IME typing drills for accurate Chinese literacy.",
    h1: "Hanzi Stroke-Order Handwriting & Pinyin IME Guide",
    summary:
      "Polyglot keeps Chinese handwriting and typing as separate, complementary skill tracks so learners build authentic character-stroke memory without losing real-world keyboard fluency.",
    courseName: "Hanzi Stroke-Order & Pinyin IME Studio",
    courseLanguage: ["zh", "en", "vi"],
    educationalLevel: "HSK 0–9",
    rows: [
      ["Stroke-Order Canvas", "Interactive SVG stroke validation for direction, order, and radical structure", "Touch, stylus, or mouse input with guided outlines and blind recall"],
      ["System IME Typing", "Committed Pinyin-to-Hanzi selection using native desktop or mobile IMEs", "Separates phonetic retrieval speed from manual penmanship"],
      ["Retention Loop", "Missed characters automatically schedule into Mistake Clinic and FSRS queues", "Reinforces recognition, pronunciation, typing, and handwriting together"],
    ],
    faqs: [
      [
        "Why does Polyglot separate typing and handwriting?",
        "Typing measures Pinyin-to-character recognition speed via system IME, whereas handwriting verifies exact stroke sequence and spatial structure on canvas.",
      ],
      [
        "Can I practice Hanzi writing on both mobile touchscreens and desktop?",
        "Yes. The interactive stroke canvas supports touch, stylus, and mouse input down to 320px mobile viewports.",
      ],
    ],
  },
  {
    path: "/guides/methodology",
    title: "FSRS Spaced Repetition, 6,103 Opus Audio & Trilingual Methodology — Polyglot",
    description:
      "Technical overview of Polyglot pedagogy: independent vi/en/zh layers, FSRS spaced repetition, 6,103 Opus audio clips, Mistake Clinic, and privacy-first Elo rankings.",
    h1: "Polyglot Learning Methodology: FSRS, 6,103 Opus Audio & Trilingual Parity",
    summary:
      "Updated December 30, 2026. Polyglot combines independent Vietnamese, English, and Chinese language layers with FSRS spaced repetition, 6,103 compressed Opus audio clips, Mistake Clinic remediation, and privacy-preserving Elo rankings.",
    courseName: "Trilingual Contrastive & Spaced-Repetition Methodology",
    courseLanguage: ["vi", "en", "zh"],
    educationalLevel: "CEFR A0–C2 & HSK 0–9",
    rows: [
      ["Language Independence", "UI locale (vi/en/zh), explanation language, and target course stay decoupled", "Study Mandarin with Vietnamese or English explanations without changing UI"],
      ["Audio Corpus", "6,103 compressed Opus audio clips served with long-lived edge caching", "Powers listening, dictation, and shadowing drills at zero external API cost"],
      ["Memory & Arena", "FSRS spaced repetition, Mistake Clinic, and language-partitioned Elo matchmaking", "Strict opt-in public rankings with anonymous aliases by default"],
    ],
    faqs: [
      [
        "How many audio clips are included in the Polyglot corpus?",
        "Polyglot ships 6,103 compressed Opus audio clips spanning English and Mandarin listening, dictation, and shadowing prompts.",
      ],
      [
        "How does Polyglot protect learner privacy on leaderboards?",
        "Public standings are strictly opt-in and default to server-generated anonymous aliases while anti-farm decay keeps Elo matchmaking fair.",
      ],
    ],
  },
];

export function resolvePublicWebOrigin(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const raw = env.WEB_ORIGIN?.trim();
  if (!raw) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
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

function prebuildCompressedPayload(
  raw: Buffer,
  contentType: string,
  cacheControl: string,
): PrebuiltStaticPayload {
  const brCandidate = brotliCompressSync(raw, STATIC_BROTLI_OPTS);
  const gzipCandidate = gzipSync(raw, STATIC_GZIP_OPTS);
  return {
    contentType,
    cacheControl,
    raw,
    br: brCandidate.byteLength < raw.byteLength ? brCandidate : null,
    gzip: gzipCandidate.byteLength < raw.byteLength ? gzipCandidate : null,
  };
}

function escapeHtmlText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderStaticGuideHtml(spec: StaticGuideSpec, siteOrigin: string): string {
  const canonicalUrl = `${siteOrigin}${spec.path}`;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "EducationalOrganization"],
        "@id": `${siteOrigin}/#organization`,
        name: "Polyglot",
        alternateName: "Polyglot — Học Tiếng Anh & Tiếng Trung",
        url: `${siteOrigin}/`,
        sameAs: ["https://github.com/tranduc2601/Polyglot"],
      },
      {
        "@type": "Course",
        "@id": `${canonicalUrl}#course`,
        name: spec.courseName,
        description: spec.description,
        url: canonicalUrl,
        inLanguage: spec.courseLanguage,
        educationalLevel: spec.educationalLevel,
        dateModified: "2026-12-30",
        provider: { "@id": `${siteOrigin}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Polyglot Home", item: `${siteOrigin}/` },
          { "@type": "ListItem", position: 2, name: spec.h1, item: canonicalUrl },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        mainEntity: spec.faqs.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  }).replaceAll("<", "\\u003c");

  const tableRows = spec.rows
    .map(
      ([col1, col2, col3]) =>
        `<tr><td>${escapeHtmlText(col1)}</td><td>${escapeHtmlText(col2)}</td><td>${escapeHtmlText(col3)}</td></tr>`,
    )
    .join("");
  const faqItems = spec.faqs
    .map(
      ([q, a]) =>
        `<h3>${escapeHtmlText(q)}</h3><p>${escapeHtmlText(a)}</p>`,
    )
    .join("");
  const siblingLinks = STATIC_GUIDES.map(
    (g) =>
      `<li><a href="${g.path}">${escapeHtmlText(g.h1)}</a></li>`,
  ).join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtmlText(spec.title)}</title>
    <meta name="description" content="${escapeHtmlText(spec.description)}" />
    <meta name="robots" content="index, follow" />
    <meta name="color-scheme" content="light dark" />
    <link rel="canonical" href="${canonicalUrl}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Polyglot" />
    <meta property="og:title" content="${escapeHtmlText(spec.title)}" />
    <meta property="og:description" content="${escapeHtmlText(spec.description)}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${siteOrigin}/og-cover.png" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtmlText(spec.title)}" />
    <meta name="twitter:description" content="${escapeHtmlText(spec.description)}" />
    <meta name="twitter:image" content="${siteOrigin}/og-cover.png" />
    <script type="application/ld+json">${jsonLd}</script>
    <style>
      :root { color-scheme: light dark; --bg: #f4f7fb; --fg: #0f172a; --muted: #475569; --card: #ffffff; --border: #cbd5e1; --accent: #e11d48; }
      @media (prefers-color-scheme: dark) { :root { --bg: #050811; --fg: #f8fafc; --muted: #94a3b8; --card: #0b1222; --border: #1e293b; --accent: #fb7185; } }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.65; }
      main { max-width: 860px; margin: 0 auto; padding: 28px 18px 56px; }
      nav.top { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; font-size: 0.95rem; }
      a { color: var(--accent); text-decoration: none; }
      a:hover { text-decoration: underline; }
      h1 { font-size: clamp(1.6rem, 4vw, 2.2rem); line-height: 1.25; margin: 0 0 12px; }
      h2 { font-size: 1.25rem; margin: 28px 0 12px; }
      h3 { font-size: 1.02rem; margin: 18px 0 6px; }
      p { margin: 0 0 12px; color: var(--muted); }
      .table-wrap { overflow-x: auto; background: var(--card); border: 1px solid var(--border); border-radius: 14px; margin: 16px 0; }
      table { width: 100%; border-collapse: collapse; min-width: 280px; font-size: 0.94rem; }
      th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--border); vertical-align: top; }
      th { color: var(--fg); font-weight: 700; }
      tr:last-child td { border-bottom: 0; }
      ul.links { display: grid; gap: 8px; padding-left: 20px; }
      .cta { display: inline-flex; gap: 10px; flex-wrap: wrap; margin-top: 16px; }
      .cta a { padding: 10px 16px; border-radius: 10px; border: 1px solid var(--border); background: var(--card); font-weight: 600; }
    </style>
  </head>
  <body>
    <main>
      <nav class="top" aria-label="Breadcrumb">
        <a href="/">Polyglot Home</a>
        <a href="/#courses">Courses</a>
        <a href="/#library">Smart Topic Vault</a>
      </nav>
      <article>
        <h1>${escapeHtmlText(spec.h1)}</h1>
        <p>${escapeHtmlText(spec.summary)}</p>
        <p>Updated <time datetime="2026-12-30">December 30, 2026</time>.</p>
        <h2>Structured Progression Overview</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Stage / Layer</th>
                <th scope="col">Core Focus</th>
                <th scope="col">Tools &amp; Verification</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <h2>Frequently Asked Questions</h2>
        ${faqItems}
        <div class="cta">
          <a href="/#courses">Open Courses Workspace</a>
          <a href="/#library">Explore Smart Topic Vault</a>
          <a href="/">Launch Polyglot App</a>
        </div>
      </article>
      <section>
        <h2>All Polyglot Study Guides</h2>
        <ul class="links">${siblingLinks}</ul>
      </section>
    </main>
  </body>
</html>`;
}
const STATIC_COMPRESSIBLE_CTYPE_RE =
  /json|text\/(?:plain|html|css|xml)|javascript|svg\+xml|application\/xml/i;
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
  const rewriteOriginText = (text: string): string =>
    publicOrigin && publicOrigin !== CANONICAL_SITE_ORIGIN
      ? text.replaceAll(CANONICAL_SITE_ORIGIN, publicOrigin)
      : text;
  const indexBuffer = Buffer.from(
    rewriteOriginText(readFileSync(indexPath, "utf8")),
    "utf8",
  );
  const indexBrCandidate = brotliCompressSync(indexBuffer, STATIC_BROTLI_OPTS);
  const indexGzipCandidate = gzipSync(indexBuffer, STATIC_GZIP_OPTS);
  const indexBr =
    indexBrCandidate.byteLength < indexBuffer.byteLength ? indexBrCandidate : null;
  const indexGzip =
    indexGzipCandidate.byteLength < indexBuffer.byteLength ? indexGzipCandidate : null;
  const staticGuidePayloads = new Map<string, PrebuiltStaticPayload>();
  for (const guide of STATIC_GUIDES) {
    const htmlBuf = Buffer.from(renderStaticGuideHtml(guide, effectiveOrigin), "utf8");
    staticGuidePayloads.set(
      guide.path,
      prebuildCompressedPayload(
        htmlBuf,
        "text/html; charset=utf-8",
        "public, max-age=3600, stale-while-revalidate=86400",
      ),
    );
  }
  const rewrittenDiscoveryPayloads = new Map<string, PrebuiltStaticPayload>();
  if (publicOrigin && publicOrigin !== CANONICAL_SITE_ORIGIN) {
    for (const fileRoute of ORIGIN_REWRITE_FILES) {
      const diskPath = join(realWebRoot, fileRoute.slice(1));
      if (!existsSync(diskPath)) continue;
      const ext = extname(diskPath).toLowerCase();
      const contentType = STATIC_MIME_TYPES[ext] ?? "text/plain; charset=utf-8";
      const rewrittenBuf = Buffer.from(
        rewriteOriginText(readFileSync(diskPath, "utf8")),
        "utf8",
      );
      rewrittenDiscoveryPayloads.set(
        fileRoute,
        prebuildCompressedPayload(
          rewrittenBuf,
          contentType,
          "public, max-age=3600, stale-while-revalidate=86400",
        ),
      );
    }
  }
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

    const sendIndex = () => {
      reply.header("content-type", "text/html; charset=utf-8");
      reply.header("cache-control", "no-cache, must-revalidate");
      reply.header("cdn-cache-control", "no-store");
      reply.header("link", '</llms.txt>; rel="alternate"; type="text/plain"');
      appendVaryAcceptEncoding(reply);
      const encoding = pickStaticEncoding(request.headers["accept-encoding"]);
      const body =
        encoding === "br" && indexBr
          ? indexBr
          : encoding === "gzip" && indexGzip
            ? indexGzip
            : indexBuffer;
      if (body === indexBr) {
        reply.header("content-encoding", "br");
      } else if (body === indexGzip) {
        reply.header("content-encoding", "gzip");
      }
      reply.header("content-length", String(body.byteLength));
      if (request.method === "HEAD") return reply.status(200).send();
      return reply.status(200).send(body);
    };

    const sendPrebuilt = (payload: PrebuiltStaticPayload) => {
      reply.header("content-type", payload.contentType);
      reply.header("cache-control", payload.cacheControl);
      appendVaryAcceptEncoding(reply);
      const encoding = pickStaticEncoding(request.headers["accept-encoding"]);
      const body =
        encoding === "br" && payload.br
          ? payload.br
          : encoding === "gzip" && payload.gzip
            ? payload.gzip
            : payload.raw;
      if (body === payload.br) {
        reply.header("content-encoding", "br");
      } else if (body === payload.gzip) {
        reply.header("content-encoding", "gzip");
      }
      reply.header("content-length", String(body.byteLength));
      if (request.method === "HEAD") return reply.status(200).send();
      return reply.status(200).send(body);
    };

    if (decodedPath === "/" || decodedPath === "/index.html") {
      return sendIndex();
    }

    const guidePayload = staticGuidePayloads.get(decodedPath);
    if (guidePayload) {
      return sendPrebuilt(guidePayload);
    }

    const rewrittenPayload = rewrittenDiscoveryPayloads.get(decodedPath);
    if (rewrittenPayload) {
      return sendPrebuilt(rewrittenPayload);
    }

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
          reply.header("cache-control", "public, max-age=604800, stale-while-revalidate=86400");
        } else if (ORIGIN_REWRITE_FILES.has(decodedPath)) {
          reply.header("cache-control", "public, max-age=3600, stale-while-revalidate=86400");
        } else {
          reply.header("cache-control", "public, max-age=3600");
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

    const learningApp = await createLearningApp({
      db: serviceDbs.learning,
      secret,
      services: { identity: identityUrl },
      internalCorpus: { enabled: internalCorpusEnabled },
    });
    apps.push(learningApp);
    await learningApp.listen({ host: "127.0.0.1", port: 0 });
    const learningUrl = `http://127.0.0.1:${boundPortOf(learningApp, 4102)}`;

    const communityApp = await createCommunityApp({
      db: serviceDbs.community,
      secret,
      services: { identity: identityUrl, learning: learningUrl },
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
            Object.entries(buildSecurityHeaders({ env })),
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
