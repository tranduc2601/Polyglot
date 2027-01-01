export const AI_NO_TRAIN_ROBOTS_TAG = "noai, noimageai";

export const ALLOWED_SEARCH_AI_BOTS = [
  "Googlebot",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "DuckAssistBot",
  "meta-webindexer",
  "Amzn-SearchBot",
  "Amzn-User",
  "MistralAI-Index",
  "MistralAI-User",
] as const;

export const BLOCKED_AI_TRAINING_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Meta-ExternalAgent",
  "FacebookBot",
  "Amazonbot",
  "MistralAI-Training",
  "Bytespider",
  "Diffbot",
  "cohere-ai",
  "Omgilibot",
  "omgili",
  "Scrapy",
  "DataForSeoBot",
] as const;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const BLOCKED_BOT_PATTERN = new RegExp(
  `(?<![a-z0-9_-])(?:${BLOCKED_AI_TRAINING_BOTS.map(escapeRegExp).join("|")})(?![a-z0-9_-])`,
  "i",
);

const ALLOWED_BOT_PATTERN = new RegExp(
  `(?<![a-z0-9_-])(?:${ALLOWED_SEARCH_AI_BOTS.map(escapeRegExp).join("|")})(?![a-z0-9_-])`,
  "i",
);

export const AI_BLOCKER_EXEMPT_PATHS: ReadonlySet<string> = new Set([
  "/robots.txt",
  "/health/live",
  "/health/ready",
  "/readyz",
  "/health",
]);

const NO_AI_EXCLUDED_PATHS: ReadonlySet<string> = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/rss.xml",
  "/humans.txt",
  "/.well-known/security.txt",
]);

const NO_AI_EXTRA_PATHS: ReadonlySet<string> = new Set([
  "/llms.txt",
  "/llms-full.txt",
]);

export type AiCrawlerClassification =
  | "blocked_training"
  | "allowed_search"
  | "other";

export function matchBlockedAiTrainingBot(
  userAgent: string | string[] | undefined,
): string | null {
  const ua = Array.isArray(userAgent) ? userAgent.join(" ") : userAgent;
  if (!ua || !ua.trim()) return null;
  const match = BLOCKED_BOT_PATTERN.exec(ua);
  return match ? match[0] : null;
}

export function classifyAiCrawler(
  userAgent: string | string[] | undefined,
): AiCrawlerClassification {
  if (matchBlockedAiTrainingBot(userAgent)) return "blocked_training";
  const ua = Array.isArray(userAgent) ? userAgent.join(" ") : userAgent;
  if (!ua || !ua.trim()) return "other";
  return ALLOWED_BOT_PATTERN.test(ua) ? "allowed_search" : "other";
}

export function isAiBlockerExemptPath(pathname: string, method: string): boolean {
  const verb = method.toUpperCase();
  if (verb !== "GET" && verb !== "HEAD") return false;
  return AI_BLOCKER_EXEMPT_PATHS.has(pathname);
}

export function shouldSendNoAiRobotsTag(
  pathname: string,
  contentType: string,
): boolean {
  if (pathname.startsWith("/api/") || NO_AI_EXCLUDED_PATHS.has(pathname)) {
    return false;
  }
  if (NO_AI_EXTRA_PATHS.has(pathname)) return true;
  return /^text\/(?:html|markdown)\b/i.test(contentType);
}
