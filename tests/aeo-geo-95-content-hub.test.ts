import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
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

    const brRes1 = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "br",
      host: "alpha.polyglot.example",
    });
    assert.equal(brRes1.status, 200);
    assert.equal(brRes1.headers["content-encoding"], "br");
    assert.match(String(brRes1.headers["vary"] ?? ""), /accept-encoding/i);
    assert.ok(brRes1.headers["etag"], "SSR cache response must include ETag");
    const brText1 = brotliDecompressSync(brRes1.body).toString("utf8");
    assert.ok(brText1.includes(originA), "originA response must contain originA canonical");
    assert.equal(brText1.includes(originB), false, "originA response must not leak originB");

    const brRes2 = await rawHttpGet(`${server.url}/guides/methodology`, {
      "accept-encoding": "br",
      host: "alpha.polyglot.example",
    });
    assert.equal(brRes2.status, 200);
    assert.equal(brRes2.headers["content-encoding"], "br");
    assert.deepEqual(brRes2.body, brRes1.body, "warm cached br response must be byte-identical");
    assert.equal(brRes2.headers["etag"], brRes1.headers["etag"]);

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

function collectIdReferences(value: unknown, out: string[] = []): string[] {
  if (!value || typeof value !== "object") return out;
  if (Array.isArray(value)) {
    for (const item of value) collectIdReferences(item, out);
    return out;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length === 1 && keys[0] === "@id" && typeof obj["@id"] === "string") {
    out.push(obj["@id"]);
    return out;
  }
  for (const k of keys) {
    if (k === "@id") continue;
    collectIdReferences(obj[k], out);
  }
  return out;
}

function assertValidGraphIntegrity(graph: Array<Record<string, unknown>>, label: string): void {
  const definedIds = new Set<string>();
  for (const node of graph) {
    if (typeof node["@id"] === "string") {
      definedIds.add(node["@id"]);
    }
    assert.equal("aggregateRating" in node, false, `${label} must not fabricate aggregateRating`);
    assert.equal("review" in node, false, `${label} must not fabricate review`);
  }
  const refs = collectIdReferences(graph);
  assert.ok(refs.length >= 6, `${label} must cross-link >= 6 @id references, got ${refs.length}`);
  for (const ref of refs) {
    assert.ok(definedIds.has(ref), `${label} has broken @id reference: ${ref}`);
  }
}

test("AEO-GEO-PASS2-01: index.html <= 38 KiB, Flesch >= 65, Key Facts, RSS link, unified @graph with SpeakableSpecification and zero broken @id refs", () => {
  const html = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");
  const rawBytes = Buffer.byteLength(html, "utf8");
  assert.ok(rawBytes <= 38 * 1024, `index.html raw size must be <= 38 KiB, got ${rawBytes}`);
  assert.match(
    html,
    /<link\b[^>]*rel="alternate"[^>]*type="application\/rss\+xml"[^>]*href="\/rss\.xml"/i,
    "index.html missing RSS alternate link",
  );
  const rootMatch = html.match(/<div id="root">([\s\S]*?)<\/div>/);
  assert.ok(rootMatch, "index.html missing #root");
  const rootHtml = rootMatch[1]!;
  for (const token of ["27,861", "36", "4,941", "58,923", "340", "72", "6,103", "GF0025-2021", "11,000", "FSRS-5", "$0"]) {
    assert.ok(rootHtml.includes(token), `index.html #root missing verified metric ${token}`);
  }
  assert.match(rootHtml, /<address\b[\s\S]*?Tran Minh Duc[\s\S]*?\/about[\s\S]*?\/contact[\s\S]*?<\/address>/i, "index.html missing <address> author attribution");
  const prose = extractProseParagraphs(rootHtml);
  const score = fleschReadingEase(prose);
  assert.ok(score >= 65, `index.html Flesch Reading Ease must be >= 65, got ${score.toFixed(1)}`);

  const graph = extractJsonLdGraph(html);
  assertValidGraphIntegrity(graph, "index.html");
  assert.ok(hasSchemaType(graph, "Article"), "index.html JSON-LD missing Article node");
  assert.ok(
    graph.some((n) => typeof n["@id"] === "string" && n["@id"].endsWith("#author-tran-minh-duc")),
    "index.html JSON-LD missing #author-tran-minh-duc anchor",
  );
  const speakableNode = graph.find((n) => {
    const sp = n.speakable as Record<string, unknown> | undefined;
    return sp && sp["@type"] === "SpeakableSpecification" && Array.isArray(sp.cssSelector) && sp.cssSelector.length >= 1;
  });
  assert.ok(speakableNode, "index.html JSON-LD missing SpeakableSpecification");
});

test("AEO-GEO-PASS2-02: SSR guides reach 1,150..1,450 words, Flesch >= 62, Key Takeaways, compact zero-amber SVG diagrams, and unified @graph with SpeakableSpecification", async () => {
  const webDir = await createTempWebDir();
  const origin = "https://pass2.polyglot.example";
  const server = await combinedServer.startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "aeo-geo-pass2-test-secret-minimum-32-chars-0123456789abcdef",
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

  try {
    const svgDir = path.join(PUBLIC_DIR, "images/guides");
    assert.equal(fs.existsSync(svgDir), true, "apps/web/public/images/guides directory must exist");
    const svgFiles = fs.readdirSync(svgDir).filter((f) => f.endsWith(".svg"));
    assert.ok(svgFiles.length >= 3 && svgFiles.length <= 4, `Expected 3..4 SVG diagrams, got ${svgFiles.length}`);
    for (const file of svgFiles) {
      const fullPath = path.join(svgDir, file);
      const stat = fs.statSync(fullPath);
      assert.ok(stat.size > 200 && stat.size < 6144, `SVG ${file} must be < 6 KiB, got ${stat.size}`);
      const content = fs.readFileSync(fullPath, "utf8");
      assert.equal(/#(F59E0B|D97706|FBBF24|FCD34D)/i.test(content), false, `SVG ${file} contains banned amber color`);
      assert.equal(/<!--|(^|[^:])\/\/|\/\*/.test(content), false, `SVG ${file} contains comments`);
    }

    for (const route of ALL_HUB_ROUTES) {
      const res = await fetch(`${server.url}${route}`);
      assert.equal(res.status, 200, `${route} must return 200`);
      const html = await res.text();
      assert.match(
        html,
        /<link\b[^>]*rel="alternate"[^>]*type="application\/rss\+xml"[^>]*href="\/rss\.xml"/i,
        `${route} missing RSS alternate link`,
      );
      const graph = extractJsonLdGraph(html);
      assertValidGraphIntegrity(graph, route);
      assert.ok(hasSchemaType(graph, "Article"), `${route} missing Article schema`);
      assert.ok(
        graph.some((n) => typeof n["@id"] === "string" && n["@id"].endsWith("#author-tran-minh-duc")),
        `${route} missing #author-tran-minh-duc anchor`,
      );
      assert.ok(
        graph.some((n) => {
          const sp = n.speakable as Record<string, unknown> | undefined;
          return sp && sp["@type"] === "SpeakableSpecification" && Array.isArray(sp.cssSelector);
        }),
        `${route} missing SpeakableSpecification`,
      );

      if (route === "/about" || GUIDE_ROUTES.includes(route as (typeof GUIDE_ROUTES)[number])) {
        const bodyHtml = html.match(/<body>([\s\S]*?)<\/body>/i)![1]!;
        assert.match(bodyHtml, /class="key-takeaways"/, `${route} missing Key Takeaways section`);
        const svgMatch = bodyHtml.match(/<img\b[^>]*src="(\/images\/guides\/[^"]+\.svg)"[^>]*>/i);
        assert.ok(svgMatch, `${route} missing SVG diagram <img>`);
        const imgTag = svgMatch[0]!;
        assert.match(imgTag, /\bwidth="\d+"/i, `${route} SVG img missing explicit width`);
        assert.match(imgTag, /\bheight="\d+"/i, `${route} SVG img missing explicit height`);
        assert.match(imgTag, /\balt="[^"]{12,}"/i, `${route} SVG img missing descriptive alt`);
        assert.match(imgTag, /\bloading="lazy"/i, `${route} SVG img missing loading="lazy"`);
        assert.match(imgTag, /\bdecoding="async"/i, `${route} SVG img missing decoding="async"`);
        const diskSvg = path.join(PUBLIC_DIR, svgMatch[1]!.slice(1));
        assert.equal(fs.existsSync(diskSvg), true, `${route} references missing SVG ${diskSvg}`);

        if (GUIDE_ROUTES.includes(route as (typeof GUIDE_ROUTES)[number])) {
          const words = countWords(stripHtmlTags(bodyHtml));
          assert.ok(words >= 1150 && words <= 1450, `${route} must have 1150..1450 words, got ${words}`);
          const flesch = fleschReadingEase(extractProseParagraphs(bodyHtml));
          assert.ok(flesch >= 62, `${route} Flesch Reading Ease must be >= 62, got ${flesch.toFixed(1)}`);
        }
      }
    }
  } finally {
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});

test("AEO-GEO-PASS2-03: /rss.xml, /humans.txt, /.well-known/security.txt, IndexNow key route (200/404), and ping-indexnow.mjs --dry-run", async () => {
  const validKey = "polyglot-indexnow-test-key-2026";
  const origin = "https://syndicate.polyglot.example";
  const webDir = await createTempWebDir();
  const serverWithKey = await combinedServer.startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "aeo-geo-pass2-rss-secret-minimum-32-chars-0123456789abcdef",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
    env: {
      ...process.env,
      WEB_ORIGIN: origin,
      INDEXNOW_KEY: validKey,
    },
  });

  try {
    const rssRes = await fetch(`${serverWithKey.url}/rss.xml`);
    assert.equal(rssRes.status, 200, "/rss.xml must return 200");
    assert.match(rssRes.headers.get("content-type") ?? "", /application\/rss\+xml/i);
    const rssXml = await rssRes.text();
    assert.ok(rssXml.includes('<rss version="2.0"'), "/rss.xml must be RSS 2.0");
    assert.ok(rssXml.includes(`href="${origin}/rss.xml" rel="self"`), "/rss.xml missing Atom self link with dynamic origin");
    for (const route of ALL_HUB_ROUTES) {
      assert.ok(rssXml.includes(`<link>${origin}${route}</link>`), `/rss.xml missing ${route}`);
    }

    const humansRes = await fetch(`${serverWithKey.url}/humans.txt`);
    assert.equal(humansRes.status, 200, "/humans.txt must return 200");
    const humansTxt = await humansRes.text();
    assert.ok(humansTxt.includes("Tran Minh Duc"), "/humans.txt missing author");

    const secRes = await fetch(`${serverWithKey.url}/.well-known/security.txt`);
    assert.equal(secRes.status, 200, "/.well-known/security.txt must return 200");
    const secTxt = await secRes.text();
    assert.match(secTxt, /^Contact:\s+https:\/\//m, "security.txt missing HTTPS Contact");
    assert.match(secTxt, /^Expires:\s+\d{4}-\d{2}-\d{2}T/m, "security.txt missing RFC 9116 Expires");
    assert.ok(secTxt.includes(`${origin}/.well-known/security.txt`), "security.txt missing dynamic Canonical URL");

    const keyRes = await fetch(`${serverWithKey.url}/${validKey}.txt`);
    assert.equal(keyRes.status, 200, "valid INDEXNOW_KEY route must return 200");
    assert.match(keyRes.headers.get("content-type") ?? "", /text\/plain/i);
    assert.equal(await keyRes.text(), validKey, "INDEXNOW_KEY route must return exact key");

    const badKeyRes = await fetch(`${serverWithKey.url}/wrong-indexnow-key-12345.txt`);
    assert.equal(badKeyRes.status, 404, "non-matching key route must return 404");

    const robotsRes = await fetch(`${serverWithKey.url}/robots.txt`);
    const robotsTxt = await robotsRes.text();
    for (const allowLine of ["Allow: /rss.xml", "Allow: /humans.txt", "Allow: /.well-known/security.txt", "Allow: /images/"]) {
      assert.ok(robotsTxt.includes(allowLine), `robots.txt missing ${allowLine}`);
    }
  } finally {
    await serverWithKey.close();
  }

  const serverNoKey = await combinedServer.startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "aeo-geo-pass2-nokey-secret-minimum-32-chars-0123456789abcd",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
    env: {
      ...process.env,
      WEB_ORIGIN: origin,
      INDEXNOW_KEY: "bad!",
    },
  });
  try {
    const res = await fetch(`${serverNoKey.url}/${validKey}.txt`);
    assert.equal(res.status, 404, "unset or invalid INDEXNOW_KEY must return 404");
  } finally {
    await serverNoKey.close();
    await rm(webDir, { recursive: true, force: true });
  }

  const pingPath = path.join(ROOT, "scripts/ping-indexnow.mjs");
  assert.equal(fs.existsSync(pingPath), true, "scripts/ping-indexnow.mjs must exist");
  const dryOut = execFileSync(process.execPath, [pingPath, "--dry-run"], {
    env: {
      ...process.env,
      WEB_ORIGIN: origin,
      INDEXNOW_KEY: validKey,
    },
    encoding: "utf8",
  });
  const payload = JSON.parse(dryOut) as {
    host: string;
    key: string;
    keyLocation: string;
    urlList: string[];
  };
  assert.equal(payload.host, "syndicate.polyglot.example");
  assert.equal(payload.key, validKey);
  assert.equal(payload.keyLocation, `${origin}/${validKey}.txt`);
  assert.ok(Array.isArray(payload.urlList) && payload.urlList.length >= 12);
  assert.ok(payload.urlList.includes(`${origin}/`));
  assert.ok(payload.urlList.includes(`${origin}/contact`));
});

test("AEO-GEO-PASS2-04: createReadinessCoalescer dedupes concurrent probes, caches fresh ready state, avoids false 1.5s timeout, and returns failure when upstream truly fails", async (t) => {
  const mod = combinedServer as unknown as {
    createReadinessCoalescer?: (
      probe: () => Promise<void>,
      opts?: { ttlMs?: number; timeoutMs?: number },
    ) => () => Promise<{ ok: boolean; latencyMs: number; cached: boolean; error?: string }>;
  };
  assert.equal(typeof mod.createReadinessCoalescer, "function", "serve-combined.ts must export createReadinessCoalescer");

  t.mock.timers.enable({ apis: ["Date"], now: 1_767_225_600_000 });
  try {
    let calls = 0;
    let shouldFail = false;
    let gate: Promise<void> | null = null;
    let releaseGate!: () => void;
    const check = mod.createReadinessCoalescer!(
      async () => {
        calls += 1;
        if (gate) await gate;
        if (shouldFail) throw new Error("upstream down");
      },
      { ttlMs: 200, timeoutMs: 300 },
    );

    gate = new Promise<void>((r) => {
      releaseGate = r;
    });
    const concurrent = Promise.all([check(), check(), check()]);
    releaseGate();
    gate = null;
    const [r1, r2, r3] = await concurrent;
    assert.equal(calls, 1, "concurrent readiness checks must coalesce into 1 probe");
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(r3.ok, true);

    const rCached = await check();
    assert.equal(calls, 1, "fresh TTL window must serve cached ready state");
    assert.equal(rCached.cached, true);

    t.mock.timers.tick(230);
    shouldFail = true;
    const rFail = await check();
    assert.equal(calls, 2, "expired TTL must trigger fresh probe");
    assert.equal(rFail.ok, false, "real persistent failure must return ok: false");
  } finally {
    t.mock.timers.reset();
  }

  t.mock.timers.enable();
  try {
    const checkTimeout = mod.createReadinessCoalescer!(
      () => new Promise<void>(() => {}),
      { ttlMs: 200, timeoutMs: 300 },
    );
    const pendingTimeout = checkTimeout();
    t.mock.timers.tick(350);
    const rTimeout = await pendingTimeout;
    assert.equal(rTimeout.ok, false, "probe exceeding timeoutMs must return ok: false");
  } finally {
    t.mock.timers.reset();
  }
});
