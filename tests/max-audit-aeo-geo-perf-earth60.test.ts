import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import * as combinedServer from "../scripts/serve-combined.js";

const ROOT = process.cwd();
const WEB_DIR = path.join(ROOT, "apps/web");
const WEB_SRC = path.join(WEB_DIR, "src");
const PUBLIC_DIR = path.join(WEB_DIR, "public");

const TEN_SSR_ROUTES = [
  "/about",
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

test("EARTH60-01: 3D Earth runs smooth 60 FPS on Auth, #home, and idle sub-routes with brief 150ms scroll-only throttle and reduced nested blur overdraw", () => {
  const loopSrc = fs.readFileSync(path.join(WEB_SRC, "scene-loop.ts"), "utf8");
  const sceneSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");

  assert.match(
    loopSrc,
    /next\s*&&\s*next\s*>\s*0\s*&&\s*next\s*<\s*60|next\s*>=\s*60\s*\?\s*0/,
    "scene-loop.ts must avoid rejecting native 60Hz requestAnimationFrame ticks when maxFps >= 60",
  );
  assert.match(
    sceneSrc,
    /SCROLL_THROTTLE_IDLE_MS\s*=\s*150/,
    "cinematic-scene.tsx must restore 60 FPS 150ms after scroll stops",
  );
  assert.match(
    sceneSrc,
    /resolveTargetMaxFps\([\s\S]*isScrolling/,
    "resolveTargetMaxFps must accept scrolling state so idle sub-routes run 60 FPS",
  );
  assert.equal(
    /return isMobile \? 12 : 20;/.test(sceneSrc),
    false,
    "cinematic-scene.tsx must not permanently cap idle sub-routes at 12/20 FPS",
  );
  assert.ok(
    sceneSrc.includes("dataset.earthTargetFps"),
    "cinematic-scene.tsx must expose data-earth-target-fps telemetry",
  );
  assert.match(
    cinematicCss,
    /:root\[data-presentation-mode="cinematic"\]\[data-theme="dark"\][\s\S]*?\.teaching-point-card[\s\S]*?-webkit-backdrop-filter:\s*none\s*!important;\s*\r?\n\s*backdrop-filter:\s*none\s*!important;/,
    "cinematic.css must eliminate nested inner-card backdrop-filter stacking over WebGL",
  );
});

test("PERF-MAX-01: non-render-blocking entry CSS via same-origin script, critical inline style, zero inline-size boot animation, and long-lived public cache headers", () => {
  const viteSrc = fs.readFileSync(path.join(WEB_DIR, "vite.config.ts"), "utf8");
  const indexHtml = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const serverSrc = fs.readFileSync(path.join(ROOT, "scripts/serve-combined.ts"), "utf8");

  assert.ok(
    viteSrc.includes("async-css.js") && viteSrc.includes('media="print"'),
    "vite.config.ts must convert entry stylesheet into non-render-blocking media=print activated by same-origin async-css.js",
  );
  assert.equal(
    viteSrc.includes("onload="),
    false,
    "vite.config.ts must not inject inline onload handlers that violate script-src 'self'",
  );
  assert.ok(
    indexHtml.includes("<style>") && indexHtml.includes(".polyglot-boot-overlay"),
    "index.html must include compact critical CSS so Entry / paints immediately without FOUC or CLS",
  );
  assert.equal(
    polishCss.includes("transition: inline-size"),
    false,
    "impeccable-polish.css must not animate non-composited inline-size on boot progress bar",
  );
  assert.ok(
    serverSrc.includes('"/theme-init.js"'),
    "serve-combined.ts must give /theme-init.js an explicit long-lived Cache-Control header",
  );
});

test("AEO-SCHEMA-01: index.html ships complete Schema.org graph, 6-question FAQ parity, bilingual Q&A headings, 72 grammar points table, authoritative links, and og-cover img", () => {
  const indexHtml = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");

  assert.match(
    indexHtml,
    /<link\b[^>]*rel="describedby"[^>]*type="text\/markdown"[^>]*href="\/llms\.txt"/i,
    "index.html must declare <link rel=\"describedby\" type=\"text/markdown\" href=\"/llms.txt\">",
  );
  assert.match(
    indexHtml,
    /<link\b[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*href="\/about\.md"/i,
    "index.html must declare <link rel=\"alternate\" type=\"text/markdown\" href=\"/about.md\">",
  );

  const ldMatch = indexHtml.match(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(ldMatch, "index.html missing JSON-LD");
  const graph = (JSON.parse(ldMatch[1]!) as { "@graph": Array<Record<string, unknown>> })["@graph"];

  const hasType = (t: string) =>
    graph.some((n) => (Array.isArray(n["@type"]) ? n["@type"].includes(t) : n["@type"] === t));

  for (const requiredType of [
    "Organization",
    "EducationalOrganization",
    "WebSite",
    "WebPage",
    "WebApplication",
    "SoftwareApplication",
    "Person",
    "Course",
    "HowTo",
    "BreadcrumbList",
    "FAQPage",
  ]) {
    assert.ok(hasType(requiredType), `index.html JSON-LD missing @type ${requiredType}`);
  }

  const website = graph.find((n) => n["@type"] === "WebSite") as Record<string, unknown> | undefined;
  assert.ok(
    website &&
      typeof website.potentialAction === "object" &&
      (website.potentialAction as Record<string, unknown>)["@type"] === "SearchAction",
    "WebSite JSON-LD must include SearchAction",
  );

  const faq = graph.find((n) => n["@type"] === "FAQPage") as
    | { mainEntity?: Array<{ name?: string }> }
    | undefined;
  assert.ok(faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length === 6, "FAQPage must have 6 questions");

  const rootMatch = indexHtml.match(/<div id="root">([\s\S]*?)<\/div>/);
  assert.ok(rootMatch, "index.html missing #root");
  const rootHtml = rootMatch[1]!;

  for (const item of faq.mainEntity) {
    assert.ok(rootHtml.includes(String(item.name)), `#root missing FAQ question: ${String(item.name)}`);
  }

  assert.match(
    rootHtml,
    /<img\b[^>]*src="\/og-cover\.png"[^>]*width="1200"[^>]*height="630"[^>]*alt="[^"]+"/i,
    "#root must include <img src=\"/og-cover.png\" width=\"1200\" height=\"630\" alt=\"...\">",
  );
  for (const token of ["6,103", "72", "FSRS-5", "2026-12-30"]) {
    assert.ok(rootHtml.includes(token), `#root missing factual token ${token}`);
  }

  const intLinks = [...rootHtml.matchAll(/<a\b[^>]*href="(\/[^"]*)"/gi)].map((m) => m[1]!);
  assert.ok(intLinks.length >= 6, `#root must have >= 6 internal links, found ${intLinks.length}`);

  assert.ok(
    rootHtml.includes("https://www.coe.int/en/web/common-european-framework-reference-languages"),
    "#root missing authoritative CEFR external reference",
  );
  assert.ok(
    rootHtml.includes("https://github.com/tranduc2601/Polyglot"),
    "#root missing verified GitHub external reference",
  );
  const extLinks = [...rootHtml.matchAll(/<a\b[^>]*href="https:\/\/[^"]+"[^>]*>/gi)].map((m) => m[0]!);
  assert.ok(extLinks.length >= 2, `#root must have >= 2 external links, found ${extLinks.length}`);
  for (const tag of extLinks) {
    assert.match(tag, /rel="[^"]*noopener[^"]*noreferrer[^"]*"/i, `External link missing rel="noopener noreferrer": ${tag}`);
  }
});

test("SSR-HUB-10-01: 10-page crawl-ready SSR hub, 10 Markdown twins, /llms-full.txt, 72 real grammar points, and dynamic WEB_ORIGIN rewriting", async () => {
  assert.ok(
    fs.existsSync(path.join(ROOT, "scripts/ssr-content-hub.ts")),
    "Missing scripts/ssr-content-hub.ts",
  );

  const sitemapXml = fs.readFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), "utf8");
  const llmsTxt = fs.readFileSync(path.join(PUBLIC_DIR, "llms.txt"), "utf8");
  for (const route of TEN_SSR_ROUTES) {
    assert.ok(sitemapXml.includes(route), `sitemap.xml missing ${route}`);
    assert.ok(llmsTxt.includes(route), `llms.txt missing ${route}`);
  }

  const webDir = await mkdtemp(path.join(tmpdir(), "polyglot-ssr-hub10-"));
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

  const publicOrigin = "https://localhost-0.tailc43450.ts.net";
  const server = await combinedServer.startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin: publicOrigin,
    secret: "ssr-hub10-test-secret-minimum-32-chars-0123456789abcdef",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
    env: {
      ...process.env,
      WEB_ORIGIN: publicOrigin,
    },
  });

  try {
    const rootRes = await fetch(`${server.url}/`);
    assert.equal(rootRes.status, 200);
    const rootLink = rootRes.headers.get("link") ?? "";
    assert.ok(
      rootLink.includes('rel="describedby"') && rootLink.includes('type="text/markdown"'),
      `GET / Link header must advertise describedby text/markdown, got: ${rootLink}`,
    );

    const llmsFullRes = await fetch(`${server.url}/llms-full.txt`);
    assert.equal(llmsFullRes.status, 200);
    const llmsFullBody = await llmsFullRes.text();
    assert.ok(llmsFullBody.includes(publicOrigin), "/llms-full.txt must rewrite origin to WEB_ORIGIN");
    assert.equal(llmsFullBody.includes("https://polyglot.study"), false, "/llms-full.txt must not leak polyglot.study");
    assert.ok(llmsFullBody.includes("/guides/grammar-english"), "/llms-full.txt missing grammar-english");
    assert.ok(llmsFullBody.includes("/guides/grammar-chinese"), "/llms-full.txt missing grammar-chinese");

    for (const route of TEN_SSR_ROUTES) {
      const res = await fetch(`${server.url}${route}`);
      assert.equal(res.status, 200, `${route} must return 200`);
      assert.match(res.headers.get("content-type") ?? "", /text\/html;\s*charset=utf-8/i);
      const cc = res.headers.get("cache-control") ?? "";
      assert.ok(cc.includes("public, max-age="), `${route} missing Cache-Control`);
      const linkHdr = res.headers.get("link") ?? "";
      assert.ok(linkHdr.includes(`</llms.txt>; rel="describedby"`), `${route} Link header missing describedby`);
      assert.ok(linkHdr.includes(`<${route}.md>; rel="alternate"`), `${route} Link header missing .md alternate`);

      const html = await res.text();
      assert.equal(/enable javascript/i.test(html), false, `${route} must not say Enable JavaScript`);
      assert.equal(html.includes("https://polyglot.study"), false, `${route} leaked polyglot.study`);
      assert.ok(html.includes(`rel="canonical" href="${publicOrigin}${route}"`), `${route} canonical mismatch`);
      assert.ok(html.includes(`rel="describedby" type="text/markdown" href="/llms.txt"`), `${route} missing describedby link`);
      assert.ok(html.includes(`rel="alternate" type="text/markdown" href="${route}.md"`), `${route} missing md alternate link`);
      assert.match(
        html,
        /<img\b[^>]*src="\/og-cover\.png"[^>]*width="1200"[^>]*height="630"[^>]*alt="[^"]+"/i,
        `${route} missing og-cover.png img with dimensions and alt`,
      );
      assert.ok(html.includes("min-height: 44px"), `${route} missing >= 44px mobile touch target CSS`);
      assert.ok(html.includes("font-size: 16px"), `${route} missing >= 16px responsive base font-size`);
      assert.ok(html.includes("<table") && html.includes("</table>"), `${route} missing HTML table`);
      for (const fact of ["6,103", "72", "FSRS-5", "2026-12-30"]) {
        assert.ok(html.includes(fact), `${route} missing factual token ${fact}`);
      }

      const bodyMatch = html.match(/<body>([\s\S]*?)<\/body>/i);
      assert.ok(bodyMatch, `${route} missing body`);
      const bodyHtml = bodyMatch[1]!;
      const bodyText = bodyHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const words = bodyText.split(" ").filter(Boolean).length;
      assert.ok(words >= 650 && words <= 1450, `${route} word count must be 650..1450, got ${words}`);

      const intLinks = [...bodyHtml.matchAll(/<a\b[^>]*href="(\/[^"]*)"/gi)].map((m) => m[1]!);
      assert.ok(intLinks.length >= 6, `${route} must have >= 6 internal links, got ${intLinks.length}`);
      assert.ok(bodyHtml.includes("https://www.coe.int/en/web/common-european-framework-reference-languages"), `${route} missing CEFR ref`);
      assert.ok(bodyHtml.includes("https://github.com/tranduc2601/Polyglot"), `${route} missing GitHub ref`);

      const ldMatch = html.match(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
      assert.ok(ldMatch, `${route} missing JSON-LD`);
      const graph = (JSON.parse(ldMatch[1]!) as { "@graph": Array<Record<string, unknown>> })["@graph"];
      for (const t of ["Organization", "EducationalOrganization", "WebSite", "WebPage", "Person", "Course", "BreadcrumbList", "FAQPage"]) {
        assert.ok(
          graph.some((n) => (Array.isArray(n["@type"]) ? n["@type"].includes(t) : n["@type"] === t)),
          `${route} JSON-LD missing ${t}`,
        );
      }

      if (route === "/guides/grammar-english") {
        assert.ok(html.includes("36") && html.includes("A0") && html.includes("B2"), "grammar-english missing real 36 EN A0-B2 summary");
      }
      if (route === "/guides/grammar-chinese") {
        assert.ok(html.includes("36") && html.includes("HSK1") && html.includes("HSK6"), "grammar-chinese missing real 36 ZH HSK1-6 summary");
      }

      const mdRes = await fetch(`${server.url}${route}.md`);
      assert.equal(mdRes.status, 200, `${route}.md must return 200`);
      assert.match(mdRes.headers.get("content-type") ?? "", /text\/markdown;\s*charset=utf-8/i);
      const mdBody = await mdRes.text();
      assert.ok(mdBody.startsWith("# "), `${route}.md must start with Markdown H1`);
      assert.ok(mdBody.includes(publicOrigin), `${route}.md must rewrite origin to WEB_ORIGIN`);
      assert.equal(mdBody.includes("https://polyglot.study"), false, `${route}.md leaked polyglot.study`);
    }
  } finally {
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});

test("HARDEN-01: accountAttempts tightened to 20 and unused lenis runtime dependency removed", () => {
  const repoSrc = fs.readFileSync(path.join(ROOT, "apps/identity/repository.ts"), "utf8");
  assert.match(repoSrc, /accountAttempts\.attempts\s*>\s*20/);
  assert.equal(/accountAttempts\.attempts\s*>\s*40/.test(repoSrc), false);

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
    dependencies: Record<string, string>;
  };
  assert.equal(Object.prototype.hasOwnProperty.call(pkg.dependencies, "lenis"), false);

  const lockRaw = fs.readFileSync(path.join(ROOT, "package-lock.json"), "utf8");
  assert.equal(lockRaw.includes('"node_modules/lenis"'), false);

  const notices = fs.readFileSync(path.join(ROOT, "THIRD_PARTY_NOTICES.md"), "utf8");
  assert.equal(notices.includes("`lenis`"), false);
});
