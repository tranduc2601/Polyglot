import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import {
  AI_NO_TRAIN_ROBOTS_TAG,
  ALLOWED_SEARCH_AI_BOTS,
  BLOCKED_AI_TRAINING_BOTS,
  classifyAiCrawler,
  isAiBlockerExemptPath,
  matchBlockedAiTrainingBot,
  shouldSendNoAiRobotsTag,
} from "../packages/runtime/ai-crawler-policy.js";
import { startCombinedServer } from "../scripts/serve-combined.js";

const ROOT = resolve(".");
const PUBLIC_DIR = join(ROOT, "apps", "web", "public");
const ROBOTS_PATH = join(PUBLIC_DIR, "robots.txt");

const EXPECTED_ALLOWED_BOTS = [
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

const EXPECTED_BLOCKED_BOTS = [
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

function parseRobotsGroups(text: string): Map<string, { allow: string[]; disallow: string[] }> {
  const groups = new Map<string, { allow: string[]; disallow: string[] }>();
  let activeAgents: string[] = [];
  let sawRule = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === "user-agent") {
      if (sawRule) {
        activeAgents = [];
        sawRule = false;
      }
      activeAgents.push(val);
      if (!groups.has(val)) {
        groups.set(val, { allow: [], disallow: [] });
      }
    } else if (key === "allow" && activeAgents.length > 0) {
      sawRule = true;
      for (const agent of activeAgents) {
        groups.get(agent)!.allow.push(val);
      }
    } else if (key === "disallow" && activeAgents.length > 0) {
      sawRule = true;
      for (const agent of activeAgents) {
        groups.get(agent)!.disallow.push(val);
      }
    }
  }
  return groups;
}

function createTempWebDir(): string {
  const webDir = mkdtempSync(join(tmpdir(), "polyglot-ai-policy-"));
  copyFileSync(join(ROOT, "apps", "web", "index.html"), join(webDir, "index.html"));
  for (const name of [
    "robots.txt",
    "sitemap.xml",
    "llms.txt",
    "llms-full.txt",
    "site.webmanifest",
    "og-cover.png",
    "og-cover.svg",
    "theme-init.js",
  ]) {
    copyFileSync(join(PUBLIC_DIR, name), join(webDir, name));
  }
  return webDir;
}

test("AI-POLICY-01: robots.txt blocks all training bots and allows all search/AI-search bots while disallowing private paths", () => {
  const robots = readFileSync(ROBOTS_PATH, "utf8");
  const groups = parseRobotsGroups(robots);

  assert.deepEqual([...ALLOWED_SEARCH_AI_BOTS], [...EXPECTED_ALLOWED_BOTS]);
  assert.deepEqual([...BLOCKED_AI_TRAINING_BOTS], [...EXPECTED_BLOCKED_BOTS]);

  const wildcard = groups.get("*");
  assert.ok(wildcard, "robots.txt must keep wildcard group");
  for (const requiredDisallow of ["/api/", "/admin", "/metrics", "/health"]) {
    assert.ok(
      wildcard.disallow.includes(requiredDisallow),
      `wildcard group missing Disallow: ${requiredDisallow}`,
    );
  }
  for (const requiredAllow of [
    "/",
    "/llms.txt",
    "/llms-full.txt",
    "/rss.xml",
    "/humans.txt",
    "/.well-known/security.txt",
    "/images/",
  ]) {
    assert.ok(
      wildcard.allow.includes(requiredAllow),
      `wildcard group missing Allow: ${requiredAllow}`,
    );
  }

  for (const bot of EXPECTED_ALLOWED_BOTS) {
    const group = groups.get(bot);
    assert.ok(group, `robots.txt missing explicit group for allowed bot ${bot}`);
    assert.ok(group.allow.includes("/"), `allowed bot ${bot} must allow /`);
    assert.equal(
      group.disallow.includes("/"),
      false,
      `allowed bot ${bot} must not disallow /`,
    );
    for (const priv of ["/api/", "/admin", "/metrics", "/health"]) {
      assert.ok(
        group.disallow.includes(priv),
        `allowed bot ${bot} must explicitly disallow ${priv}`,
      );
    }
  }

  for (const bot of EXPECTED_BLOCKED_BOTS) {
    const group = groups.get(bot);
    assert.ok(group, `robots.txt missing explicit group for blocked bot ${bot}`);
    assert.deepEqual(
      group.disallow,
      ["/"],
      `blocked bot ${bot} must have Disallow: /`,
    );
    assert.deepEqual(
      group.allow,
      [],
      `blocked bot ${bot} must not have any Allow rules`,
    );
  }

  assert.ok(robots.includes("Sitemap: https://polyglot.study/sitemap.xml"));
});

test("AI-POLICY-02: classifier handles case-insensitivity, prefix/suffix siblings, spoofing, and no-AI header rules", () => {
  assert.equal(AI_NO_TRAIN_ROBOTS_TAG, "noai, noimageai");

  const chromeUa =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  assert.equal(matchBlockedAiTrainingBot(chromeUa), null);
  assert.equal(classifyAiCrawler(chromeUa), "other");
  assert.equal(classifyAiCrawler(undefined), "other");
  assert.equal(classifyAiCrawler(""), "other");

  const allowedSamples = [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
    "DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)",
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)",
    "Claude-SearchBot/1.0 (+https://support.anthropic.com)",
    "Claude-User/1.0 (+https://support.anthropic.com)",
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
    "Perplexity-User/1.0",
    "DuckAssistBot/1.0",
    "meta-webindexer/1.1",
    "Amzn-SearchBot/1.0",
    "Amzn-User/1.0",
    "MistralAI-Index/1.0",
    "MistralAI-User/1.0",
  ];
  for (const ua of allowedSamples) {
    assert.equal(matchBlockedAiTrainingBot(ua), null, `false positive block on ${ua}`);
    assert.equal(classifyAiCrawler(ua), "allowed_search", `expected allowed_search for ${ua}`);
  }

  const blockedSamples = [
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "gptbot/1.0",
    "Mozilla/5.0 compatible; ClaudeBot/1.0; +claudebot@anthropic.com",
    "claudebot/1.0",
    "anthropic-ai",
    "Mozilla/5.0 (compatible; Google-Extended/1.0)",
    "Applebot-Extended/0.1",
    "CCBot/2.0 (https://commoncrawl.org/faq/)",
    "Meta-ExternalAgent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
    "FacebookBot",
    "Mozilla/5.0 (compatible; Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot)",
    "MistralAI-Training/1.0",
    "Bytespider",
    "Diffbot/0.1",
    "cohere-ai",
    "Omgilibot/0.5",
    "omgili/0.5",
    "Scrapy/2.11.0 (+https://scrapy.org)",
    "Mozilla/5.0 (compatible; DataForSeoBot/1.0; +https://dataforseo.com/dataforseo-bot)",
    "Googlebot/2.1 GPTBot/1.0",
  ];
  for (const ua of blockedSamples) {
    assert.ok(matchBlockedAiTrainingBot(ua), `expected blocked match for ${ua}`);
    assert.equal(classifyAiCrawler(ua), "blocked_training", `expected blocked_training for ${ua}`);
  }

  assert.equal(isAiBlockerExemptPath("/robots.txt", "GET"), true);
  assert.equal(isAiBlockerExemptPath("/robots.txt", "HEAD"), true);
  assert.equal(isAiBlockerExemptPath("/robots.txt", "POST"), false);
  assert.equal(isAiBlockerExemptPath("/health/live", "GET"), true);
  assert.equal(isAiBlockerExemptPath("/health/ready", "GET"), true);
  assert.equal(isAiBlockerExemptPath("/guides/english-cefr", "GET"), false);
  assert.equal(isAiBlockerExemptPath("/llms.txt", "GET"), false);
  assert.equal(isAiBlockerExemptPath("/api/v1/grammar", "GET"), false);

  assert.equal(shouldSendNoAiRobotsTag("/", "text/html; charset=utf-8"), true);
  assert.equal(shouldSendNoAiRobotsTag("/guides/english-cefr", "text/html; charset=utf-8"), true);
  assert.equal(shouldSendNoAiRobotsTag("/guides/english-cefr.md", "text/markdown; charset=utf-8"), true);
  assert.equal(shouldSendNoAiRobotsTag("/llms.txt", "text/plain; charset=utf-8"), true);
  assert.equal(shouldSendNoAiRobotsTag("/llms-full.txt", "text/plain; charset=utf-8"), true);
  assert.equal(shouldSendNoAiRobotsTag("/robots.txt", "text/plain; charset=utf-8"), false);
  assert.equal(shouldSendNoAiRobotsTag("/sitemap.xml", "application/xml; charset=utf-8"), false);
  assert.equal(shouldSendNoAiRobotsTag("/rss.xml", "application/rss+xml; charset=utf-8"), false);
  assert.equal(shouldSendNoAiRobotsTag("/api/v1/grammar", "application/json; charset=utf-8"), false);
});

test("AI-POLICY-03: live combined server blocks training bots with 403 and allows search bots with X-Robots-Tag", async () => {
  const webDir = createTempWebDir();
  const origin = "https://polyglot.study";
  const server = await startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "ai-training-blocker-test-secret-minimum-32-chars-0123456789",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
    env: {
      ...process.env,
      WEB_ORIGIN: origin,
    },
  });

  const blockedAgents = [
    "GPTBot/1.0",
    "ClaudeBot/1.0",
    "Google-Extended",
    "CCBot/2.0",
    "Bytespider",
    "Meta-ExternalAgent/1.1",
    "Amazonbot/0.1",
  ];
  const blockedRoutes = [
    "/",
    "/guides/english-cefr",
    "/guides/english-cefr.md",
    "/llms.txt",
    "/llms-full.txt",
    "/api/v1/grammar",
  ];
  const allowedAgents = [
    "Googlebot/2.1",
    "Bingbot/2.0",
    "OAI-SearchBot/1.0",
    "Claude-SearchBot/1.0",
    "PerplexityBot/1.0",
    "Applebot/0.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
  ];

  try {
    for (const ua of blockedAgents) {
      const robotsRes = await fetch(`${server.url}/robots.txt`, {
        headers: { "user-agent": ua },
      });
      assert.equal(robotsRes.status, 200, `${ua} must still read /robots.txt`);
      assert.equal(robotsRes.headers.get("x-robots-tag"), null);

      for (const route of blockedRoutes) {
        const res = await fetch(`${server.url}${route}`, {
          headers: { "user-agent": ua },
        });
        assert.equal(res.status, 403, `expected 403 for ${ua} on ${route}, got ${res.status}`);
        assert.match(res.headers.get("cache-control") ?? "", /no-store/i);
        assert.match(res.headers.get("vary") ?? "", /user-agent/i);
        const body = (await res.json()) as { error?: { code?: string } };
        assert.equal(body.error?.code, "AI_TRAINING_BLOCKED");
      }
    }

    for (const ua of allowedAgents) {
      for (const route of ["/", "/guides/english-cefr", "/guides/english-cefr.md", "/llms.txt", "/llms-full.txt"]) {
        const res = await fetch(`${server.url}${route}`, {
          headers: { "user-agent": ua },
        });
        assert.equal(res.status, 200, `expected 200 for ${ua} on ${route}, got ${res.status}`);
        assert.equal(
          res.headers.get("x-robots-tag"),
          "noai, noimageai",
          `missing X-Robots-Tag for ${ua} on ${route}`,
        );
      }

      const apiRes = await fetch(`${server.url}/api/v1/grammar`, {
        headers: { "user-agent": ua },
      });
      assert.equal(apiRes.status, 200, `expected 200 for ${ua} on /api/v1/grammar`);
      assert.equal(apiRes.headers.get("x-robots-tag"), null);

      const sitemapRes = await fetch(`${server.url}/sitemap.xml`, {
        headers: { "user-agent": ua },
      });
      assert.equal(sitemapRes.status, 200);
      assert.equal(sitemapRes.headers.get("x-robots-tag"), null);
    }
  } finally {
    await server.close();
    rmSync(webDir, { recursive: true, force: true });
  }
});
