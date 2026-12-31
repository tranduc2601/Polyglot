import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import * as combinedServer from "../scripts/serve-combined.js";

function rawHttpGet(
  urlStr: string,
  headers: Record<string, string>,
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: "GET",
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

const ROOT = process.cwd();
const WEB_DIR = path.join(ROOT, "apps/web");
const PUBLIC_DIR = path.join(WEB_DIR, "public");

const GUIDE_ROUTES = [
  "/guides/english-cefr",
  "/guides/chinese-hsk",
  "/guides/hanzi-writing",
  "/guides/methodology",
  "/guides/grammar-english",
  "/guides/grammar-chinese",
  "/guides/english-from-zero",
  "/guides/chinese-from-zero",
  "/guides/ielts-hsk-roadmap",
] as const;

const ALL_HUB_ROUTES = ["/about", "/contact", ...GUIDE_ROUTES] as const;

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function countSyllables(rawWord: string): number {
  const word = rawWord.toLowerCase().replace(/[^a-z]/g, "");
  if (!word) return 0;
  if (word.length <= 3) return 1;
  const trimmed = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

function fleschReadingEase(text: string): number {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const sentences = cleaned.split(/[.!?]+/).filter((s) => s.trim().length > 2);
  const words = cleaned.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) ?? [];
  if (sentences.length === 0 || words.length === 0) return 0;
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  return 206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (syllables / words.length);
}

function extractProseParagraphs(html: string): string {
  const blocks = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) =>
    stripHtmlTags(m[1]!),
  );
  return blocks
    .filter((p) => p.length > 40 && !/^Author:\s*Tran Minh Duc/i.test(p))
    .join(" ");
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function extractJsonLdGraph(html: string): Array<Record<string, unknown>> {
  const match = html.match(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(match, "Missing application/ld+json script");
  const parsed = JSON.parse(match[1]!) as { "@graph"?: Array<Record<string, unknown>> };
  assert.ok(Array.isArray(parsed["@graph"]), "JSON-LD missing @graph array");
  return parsed["@graph"];
}

function hasSchemaType(graph: Array<Record<string, unknown>>, target: string): boolean {
  return graph.some((node) => {
    const t = node["@type"];
    return Array.isArray(t) ? t.includes(target) : t === target;
  });
}

async function createTempWebDir(): Promise<string> {
  const webDir = await mkdtemp(path.join(tmpdir(), "polyglot-aeo-geo-95-"));
  await copyFile(path.join(WEB_DIR, "index.html"), path.join(webDir, "index.html"));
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
    await copyFile(path.join(PUBLIC_DIR, name), path.join(webDir, name));
  }
  return webDir;
}

test("AEO-GEO-95-01: index.html metadata lengths, /about + /contact links, single-language H2s, table lead-in, FAQ quality, and Flesch >= 60", () => {
  const html = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  assert.ok(titleMatch, "index.html missing <title>");
  const titleText = stripHtmlTags(titleMatch[1]!);
  assert.ok(titleText.length > 10 && titleText.length <= 60, `index.html <title> must be <= 60 chars, got ${titleText.length}: ${titleText}`);

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  assert.ok(descMatch, "index.html missing meta description");
  const descText = descMatch[1]!.replaceAll("&amp;", "&").replaceAll("&quot;", '"');
  assert.ok(
    descText.length >= 130 && descText.length <= 155,
    `index.html meta description must be 130..155 chars, got ${descText.length}: ${descText}`,
  );

  assert.equal(/youtube\.com\/@ts/i.test(html), false, "index.html must not contain fabricated youtube.com/@ts");
  assert.equal(/Updated\s+December\s+30,\s*2026/i.test(html), false, "index.html must not contain future-date prose stamp");

  const rootMatch = html.match(/<div id="root">([\s\S]*?)<\/div>/);
  assert.ok(rootMatch, "index.html missing #root");
  const rootHtml = rootMatch[1]!;

  assert.match(rootHtml, /<a\b[^>]*href="\/about"[^>]*>/i, "index.html #root missing visible /about link");
  assert.match(rootHtml, /<a\b[^>]*href="\/contact"[^>]*>/i, "index.html #root missing visible /contact link");

  const h2s = [...rootHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripHtmlTags(m[1]!));
  assert.ok(h2s.length >= 3, "index.html #root must have >= 3 h2 headings");
  for (const h2 of h2s) {
    assert.equal(/\s+\/\s+/.test(h2), false, `index.html h2 must not mix languages with slash: ${h2}`);
  }

  assert.match(
    rootHtml,
    /<p\b[^>]*>[^<]{20,}<\/p>\s*(?:<div[^>]*>\s*)?<table\b/i,
    "index.html table must be preceded by a lead-in summary sentence",
  );

  const graph = extractJsonLdGraph(html);
  const faq = graph.find((n) => n["@type"] === "FAQPage") as
    | { mainEntity?: Array<{ name?: string; acceptedAnswer?: { text?: string } }> }
    | undefined;
  assert.ok(faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length === 6);
  for (const item of faq.mainEntity) {
    const answer = String(item.acceptedAnswer?.text ?? "").trim();
    assert.equal(/^(?:yes|no)[.,!]/i.test(answer), false, `Home FAQ starts with bare Yes/No: ${answer}`);
    assert.ok(countWords(answer) >= 30, `Home FAQ answer must be >= 30 words, got ${countWords(answer)}: ${answer}`);
  }

  const prose = extractProseParagraphs(rootHtml);
  const score = fleschReadingEase(prose);
  assert.ok(score >= 60, `index.html prose Flesch Reading Ease must be >= 60, got ${score.toFixed(1)}`);
});

test("AEO-GEO-95-02: sitemap.xml includes /contact and excludes .txt files; llms.txt & llms-full.txt include /contact", () => {
  const sitemap = fs.readFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), "utf8");
  const llms = fs.readFileSync(path.join(PUBLIC_DIR, "llms.txt"), "utf8");

  assert.ok(sitemap.includes("/contact"), "sitemap.xml missing /contact");
  assert.equal(/<loc>[^<]*\.txt<\/loc>/i.test(sitemap), false, "sitemap.xml must not list .txt URLs");
  assert.equal(sitemap.includes("/llms.txt"), false, "sitemap.xml must not include /llms.txt");
  assert.equal(sitemap.includes("/llms-full.txt"), false, "sitemap.xml must not include /llms-full.txt");

  assert.ok(llms.includes("/contact"), "llms.txt missing /contact");
  assert.ok(llms.includes("/contact.md"), "llms.txt missing /contact.md");
  assert.equal(/youtube\.com\/@ts/i.test(llms), false, "llms.txt must not contain fabricated youtube.com/@ts");
});

test("AEO-GEO-95-03: SSR hub serves /contact, unique guide openings, E-E-A-T, tables, FAQs, Flesch >= 60, and dynamic cached origin isolation", async () => {
  const webDir = await createTempWebDir();
  const originA = "https://alpha.polyglot.example";
  const originB = "https://beta.polyglot.example";
  const server = await combinedServer.startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin: originA,
    extraOrigins: [originB],
    secret: "aeo-geo-95-test-secret-minimum-32-chars-0123456789abcdef",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
    env: {
      ...process.env,
      WEB_ORIGIN: originA,
      CORS_ALLOWED_ORIGINS: originB,
    },
  });

  try {
    const contactRes = await fetch(`${server.url}/contact`);
    assert.equal(contactRes.status, 200, "/contact must return 200");
    const contactHtml = await contactRes.text();
    const contactGraph = extractJsonLdGraph(contactHtml);
    assert.ok(hasSchemaType(contactGraph, "ContactPage"), "/contact JSON-LD missing ContactPage");
    assert.ok(
      hasSchemaType(contactGraph, "Organization") || hasSchemaType(contactGraph, "EducationalOrganization"),
      "/contact JSON-LD missing Organization",
    );
    assert.ok(hasSchemaType(contactGraph, "BreadcrumbList"), "/contact JSON-LD missing BreadcrumbList");
    assert.match(
      contactHtml,
      /<link\b[^>]*rel="describedby"[^>]*href="\/contact\.md"/i,
      "/contact missing rel=describedby pointing to /contact.md",
    );
    assert.ok(contactHtml.includes("Tran Minh Duc"), "/contact missing creator Tran Minh Duc");
    assert.ok(contactHtml.includes("https://github.com/tranduc2601/Polyglot"), "/contact missing GitHub repo link");
    assert.ok(contactHtml.includes("/#settings"), "/contact missing in-app feedback portal link");
    assert.equal(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(contactHtml), false, "/contact must not fabricate email addresses");

    const contactMdRes = await fetch(`${server.url}/contact.md`);
    assert.equal(contactMdRes.status, 200, "/contact.md must return 200");
    const contactMd = await contactMdRes.text();
    assert.ok(contactMd.startsWith("# "), "/contact.md must start with H1");
    assert.ok(contactMd.includes("https://github.com/tranduc2601/Polyglot"));
    assert.ok(contactMd.includes("/#settings"));

    const llmsFullRes = await fetch(`${server.url}/llms-full.txt`);
    assert.equal(llmsFullRes.status, 200);
    const llmsFull = await llmsFullRes.text();
    assert.ok(llmsFull.includes("/contact"), "/llms-full.txt missing /contact");
    assert.ok(llmsFull.includes("/contact.md"), "/llms-full.txt missing /contact.md");

    const guideOpenings = new Set<string>();
    for (const route of ALL_HUB_ROUTES) {
      const res = await fetch(`${server.url}${route}`);
      assert.equal(res.status, 200, `${route} must return 200`);
      const html = await res.text();
      assert.equal(/youtube\.com\/@ts/i.test(html), false, `${route} contains fabricated youtube.com/@ts`);
      assert.equal(
        /Follow this repeatable four-step workflow/i.test(html),
        false,
        `${route} contains duplicated four-step workflow boilerplate`,
      );
      assert.equal(
        /Updated\s+December\s+30,\s*2026/i.test(html),
        false,
        `${route} contains awkward future-date prose stamp`,
      );
      assert.match(html, /<a\b[^>]*href="\/about"[^>]*>/i, `${route} missing /about link`);
      assert.match(html, /<a\b[^>]*href="\/contact"[^>]*>/i, `${route} missing /contact link`);

      const bodyMatch = html.match(/<body>([\s\S]*?)<\/body>/i);
      assert.ok(bodyMatch, `${route} missing body`);
      const bodyHtml = bodyMatch[1]!;

      const h2s = [...bodyHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripHtmlTags(m[1]!));
      for (const h2 of h2s) {
        assert.equal(/\s+\/\s+/.test(h2), false, `${route} h2 mixes languages with slash: ${h2}`);
      }

      const tableCount = (bodyHtml.match(/<table\b/gi) ?? []).length;
      const leadInTableCount = (bodyHtml.match(/<p\b[^>]*>[^<]{20,}<\/p>\s*(?:<div[^>]*>\s*)?<table\b/gi) ?? []).length;
      assert.ok(tableCount >= 1, `${route} must include at least one table`);
      assert.equal(leadInTableCount, tableCount, `${route} every table must have a preceding 1-sentence lead-in paragraph`);

      const graph = extractJsonLdGraph(html);
      const person = graph.find((n) => n["@type"] === "Person") as
        | { name?: string; sameAs?: string[] }
        | undefined;
      assert.ok(person, `${route} missing Person schema`);
      assert.equal(person.name, "Tran Minh Duc", `${route} Person schema name mismatch`);
      assert.ok(
        Array.isArray(person.sameAs) && person.sameAs.includes("https://github.com/tranduc2601/Polyglot"),
        `${route} Person schema sameAs must include GitHub repo URL`,
      );

      const faq = graph.find((n) => n["@type"] === "FAQPage") as
        | { mainEntity?: Array<{ acceptedAnswer?: { text?: string } }> }
        | undefined;
      assert.ok(faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length >= 3, `${route} missing FAQPage`);
      for (const item of faq.mainEntity) {
        const answer = String(item.acceptedAnswer?.text ?? "").trim();
        assert.equal(/^(?:yes|no)[.,!]/i.test(answer), false, `${route} FAQ starts with bare Yes/No: ${answer}`);
        assert.ok(countWords(answer) >= 30, `${route} FAQ answer must be >= 30 words, got ${countWords(answer)}`);
      }

      if (GUIDE_ROUTES.includes(route as (typeof GUIDE_ROUTES)[number])) {
        const leadMatch = bodyHtml.match(/<p class="lead">([\s\S]*?)<\/p>/i);
        assert.ok(leadMatch, `${route} missing <p class="lead"> opening paragraph`);
        const leadText = stripHtmlTags(leadMatch[1]!);
        assert.equal(guideOpenings.has(leadText), false, `${route} duplicates another guide's opening paragraph`);
        guideOpenings.add(leadText);
        if (route === "/guides/methodology") {
          assert.equal(
            /public standings are strictly opt-in/i.test(leadText),
            false,
            "/guides/methodology opening must focus on methodology, not leaderboard opt-in",
          );
          assert.ok(/fsrs-5/i.test(leadText), "/guides/methodology opening must define FSRS-5 methodology");
        }
        const bodyWords = countWords(stripHtmlTags(bodyHtml));
        assert.ok(
          bodyWords >= 900 && bodyWords <= 1250,
          `${route} word count must be 900..1250, got ${bodyWords}`,
        );
        const flesch = fleschReadingEase(extractProseParagraphs(bodyHtml));
        assert.ok(flesch >= 60, `${route} Flesch Reading Ease must be >= 60, got ${flesch.toFixed(1)}`);
      }
    }

    const tCold0 = performance.now();
    const brRes1 = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "br",
      host: "alpha.polyglot.example",
    });
    const coldMs = performance.now() - tCold0;
    assert.equal(brRes1.status, 200);
    assert.equal(brRes1.headers["content-encoding"], "br");
    assert.match(String(brRes1.headers["vary"] ?? ""), /accept-encoding/i);
    assert.ok(brRes1.headers["etag"], "SSR cache response must include ETag");
    const brText1 = brotliDecompressSync(brRes1.body).toString("utf8");
    assert.ok(brText1.includes(originA), "originA response must contain originA canonical");
    assert.equal(brText1.includes(originB), false, "originA response must not leak originB");

    const tWarm0 = performance.now();
    const brRes2 = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "br",
      host: "alpha.polyglot.example",
    });
    const warmMs = performance.now() - tWarm0;
    assert.equal(brRes2.status, 200);
    assert.equal(brRes2.headers["content-encoding"], "br");
    assert.deepEqual(brRes2.body, brRes1.body, "warm cached br response must be byte-identical");
    assert.ok(warmMs <= coldMs + 25, `warm response (${warmMs.toFixed(2)}ms) should stay fast vs cold (${coldMs.toFixed(2)}ms)`);

    const notModRes = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "br",
      host: "alpha.polyglot.example",
      "if-none-match": String(brRes1.headers["etag"]!),
    });
    assert.equal(notModRes.status, 304, "matching ETag must return 304 Not Modified");

    const gzBetaRes = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "gzip",
      host: "beta.polyglot.example",
    });
    assert.equal(gzBetaRes.status, 200);
    assert.equal(gzBetaRes.headers["content-encoding"], "gzip");
    assert.match(String(gzBetaRes.headers["vary"] ?? ""), /accept-encoding/i);
    const gzBetaText = gunzipSync(gzBetaRes.body).toString("utf8");
    assert.ok(gzBetaText.includes(originB), "originB Host must return isolated originB canonical");
    assert.equal(gzBetaText.includes(originA), false, "originB response must not leak originA");

    const spoofRes = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "identity",
      host: "evil.attacker.invalid",
    });
    assert.equal(spoofRes.status, 200);
    const spoofText = spoofRes.body.toString("utf8");
    assert.equal(spoofText.includes("evil.attacker.invalid"), false, "unallowlisted Host must never poison SSR origin");
    assert.ok(spoofText.includes(originA), "unallowlisted Host must fall back to configured WEB_ORIGIN");
  } finally {
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});
