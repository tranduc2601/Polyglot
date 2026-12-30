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

test("3D-SMOOTH-01: deferred-scenes.tsx probes detectWebGLSupport before lazy 3D import and removes artificial mount delays", () => {
  const deferredSrc = fs.readFileSync(path.join(WEB_SRC, "deferred-scenes.tsx"), "utf8");

  assert.ok(
    deferredSrc.includes("detectWebGLSupport"),
    "deferred-scenes.tsx must probe detectWebGLSupport() before lazy-importing 3D bundles",
  );
  assert.equal(
    /1250|1550/.test(deferredSrc),
    false,
    "deferred-scenes.tsx must not impose multi-second artificial mount delays",
  );
  assert.equal(
    deferredSrc.includes("window.setTimeout"),
    false,
    "deferred-scenes.tsx must not defer CinematicScene mount with setTimeout",
  );
});

test("3D-SMOOTH-02: main.tsx settles WebGL fallback and cinematic styles before hiding BootLoadingOverlay without 1600ms post-boot snap", () => {
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");

  assert.equal(
    mainSrc.includes("}, 1600);"),
    false,
    "main.tsx must not keep the 1600ms post-boot WebGL fallback timer that causes Auth layout jump",
  );
  const bootIdx = mainSrc.indexOf("consumeInitialSessionProbe(controller.signal)");
  const bootEndIdx = mainSrc.indexOf("setBooting(false);", bootIdx);
  assert.ok(bootIdx !== -1 && bootEndIdx > bootIdx, "Expected boot effect in main.tsx");
  const bootBlock = mainSrc.slice(bootIdx, bootEndIdx);
  assert.ok(
    bootBlock.includes("detectWebGLSupport()"),
    "main.tsx boot effect must resolve detectWebGLSupport() before setBooting(false)",
  );
  assert.ok(
    bootBlock.includes('import("./cinematic-runtime.js")'),
    "main.tsx boot effect must preload cinematic-runtime.js before setBooting(false) in cinematic mode",
  );
});

test("3D-SMOOTH-03: earth-clouds.webp is compressed to <= 122,880 B while preserving earth-clouds.png fallback", () => {
  const webpPath = path.join(WEB_DIR, "public/textures/earth-clouds.webp");
  const pngPath = path.join(WEB_DIR, "public/textures/earth-clouds.png");

  assert.ok(fs.existsSync(webpPath), "earth-clouds.webp must exist");
  assert.ok(fs.existsSync(pngPath), "earth-clouds.png fallback must remain untouched");
  const stat = fs.statSync(webpPath);
  assert.ok(stat.size > 4096, `earth-clouds.webp unexpectedly small: ${stat.size} B`);
  assert.ok(
    stat.size <= 122_880,
    `earth-clouds.webp must be <= 122,880 B (<= 120 KiB), found ${stat.size} B`,
  );
});

test("3D-SMOOTH-04: 3D Earth maintains continuous delta-driven rotation on Auth and #home with living cloud drift and compositor isolation", () => {
  const earthSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  const spatialSrc = fs.readFileSync(path.join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const sceneSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-scene.tsx"), "utf8");
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");

  const syncIdx = earthSrc.indexOf("const syncVariantMode =");
  assert.ok(syncIdx !== -1, "Expected syncVariantMode in cinematic-earth.ts");
  const syncBlock = earthSrc.slice(syncIdx, earthSrc.indexOf("const applyFraming =", syncIdx));
  assert.equal(
    syncBlock.includes("autoRotate = false"),
    false,
    "syncVariantMode must not freeze autoRotate to false on spatial-home",
  );
  assert.ok(
    earthSrc.includes("cloudLayer.rotation.y +="),
    "cinematic-earth.ts must advance cloudLayer.rotation.y continuously using delta",
  );
  assert.ok(
    spatialSrc.includes("const [autoSpinEnabled, setAutoSpinEnabled] = useState(true)"),
    "spatial-world.tsx must default autoSpinEnabled to true so #home Earth spins continuously",
  );
  assert.ok(
    sceneSrc.includes('domElement.style.contain = "strict"') &&
      sceneSrc.includes('domElement.style.transform = "translateZ(0)"'),
    "cinematic-scene.tsx must isolate the WebGL canvas on its own compositor layer",
  );
  assert.ok(
    cinematicCss.includes("contain: strict;") && cinematicCss.includes("isolation: isolate;"),
    "cinematic.css must isolate .cinematic-scene-container compositor layer",
  );
});

test("3D-SMOOTH-05: native browser scroll replaces Lenis wheel interception and StarCursorTrail sleeps cleanly when idle or scrolling", () => {
  const smoothSrc = fs.readFileSync(path.join(WEB_SRC, "smooth-scroll.ts"), "utf8");
  const trailSrc = fs.readFileSync(path.join(WEB_SRC, "shell/StarCursorTrail.tsx"), "utf8");

  assert.equal(
    smoothSrc.includes('import("lenis")'),
    false,
    "smooth-scroll.ts must not dynamically import Lenis or intercept native wheel scrolling",
  );
  assert.equal(
    smoothSrc.includes("smoothWheel: true"),
    false,
    "smooth-scroll.ts must not enable Lenis smoothWheel interception",
  );
  assert.ok(
    trailSrc.includes('canvas.style.visibility = "hidden"'),
    "StarCursorTrail.tsx must hide the fullscreen canvas when idle or scrolling",
  );
  assert.ok(
    trailSrc.includes("canvas.width = 0") && trailSrc.includes("canvas.height = 0"),
    "StarCursorTrail.tsx must release fullscreen canvas buffer while dormant",
  );
  assert.ok(
    trailSrc.includes('"wheel"') || trailSrc.includes('"scroll"'),
    "StarCursorTrail.tsx must sleep cleanly on scroll/wheel events",
  );
});

test("3D-SMOOTH-06: serve-combined.ts aliases /manifest.webmanifest to site.webmanifest and index.html provides static AEO fallback inside #root", () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, "scripts/serve-combined.ts"), "utf8");
  const indexHtml = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");

  assert.ok(
    serverSrc.includes('"/manifest.webmanifest"') && serverSrc.includes('"site.webmanifest"'),
    "serve-combined.ts must alias /manifest.webmanifest to site.webmanifest",
  );
  const rootMatch = indexHtml.match(/<div id="root">([\s\S]*?)<\/div>/);
  assert.ok(rootMatch, "index.html must contain <div id=\"root\">");
  const innerText = rootMatch[1]!.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.ok(
    innerText.length >= 120,
    `Static AEO fallback inside #root must contain >= 120 chars of real copy, found ${innerText.length}`,
  );
  assert.ok(
    rootMatch[1]!.includes("<h1"),
    "Static AEO fallback inside #root must include semantic <h1>",
  );
});

test("3D-SMOOTH-07: LightPullCord keeps compact hang clearance above Guest banner and all CSS files order -webkit-backdrop-filter before backdrop-filter", () => {
  const cordSrc = fs.readFileSync(path.join(WEB_SRC, "shell/LightPullCord.tsx"), "utf8");
  const guestCss = fs.readFileSync(path.join(WEB_SRC, "guest-cookie.css"), "utf8");

  const segMatch = cordSrc.match(/const\s+SEG_LEN\s*=\s*([0-9.]+)/);
  assert.ok(segMatch, "Expected SEG_LEN in LightPullCord.tsx");
  assert.ok(
    Number(segMatch[1]) <= 4.0,
    `SEG_LEN (${segMatch[1]}) must be <= 4.0 so pull cord does not touch Guest banner`,
  );
  assert.match(
    guestCss,
    /\.guest-unsaved-banner\s*\{[^}]*margin:\s*(?:1[2-9]|2\d)px\s+0\s+16px;/s,
    "guest-cookie.css must add top clearance margin on .guest-unsaved-banner",
  );

  const cssFiles = fs.readdirSync(WEB_SRC).filter((f) => f.endsWith(".css"));
  for (const file of cssFiles) {
    const lines = fs.readFileSync(path.join(WEB_SRC, file), "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*backdrop-filter\s*:/.test(lines[i]!)) {
        const prev = i > 0 ? lines[i - 1]! : "";
        assert.match(
          prev,
          /^\s*-webkit-backdrop-filter\s*:/,
          `${file}:${i + 1} must place -webkit-backdrop-filter immediately before backdrop-filter`,
        );
      }
    }
  }
});

test("3D-SMOOTH-08: index.html enforces AEO meta description length and static root h1/h2 FAQ, and mobile CSS clears app-footer above floating dock", () => {
  const indexHtml = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");

  const descMatch = indexHtml.match(
    /<meta\s+name="description"\s+content="([^"]+)"\s*\/>/i,
  );
  assert.ok(descMatch, "index.html must include <meta name=\"description\" content=\"...\" />");
  const descText = descMatch[1]!.trim();
  assert.ok(
    descText.length >= 120 && descText.length <= 160,
    `meta description must be 120..160 chars, found ${descText.length}`,
  );

  const rootMatch = indexHtml.match(/<div id="root">([\s\S]*?)<\/div>/);
  assert.ok(rootMatch, "index.html must contain <div id=\"root\">");
  const rootHtml = rootMatch[1]!;
  const h1Count = (rootHtml.match(/<h1\b/gi) ?? []).length;
  const h2Count = (rootHtml.match(/<h2\b/gi) ?? []).length;
  assert.equal(h1Count, 1, `Static #root must contain strictly 1 <h1>, found ${h1Count}`);
  assert.ok(h2Count >= 2, `Static #root must contain >= 2 <h2> sections, found ${h2Count}`);

  for (const question of [
    "What languages does Polyglot support?",
    "How does Polyglot teach Chinese characters and pronunciation?",
    "How do ranked matches and leaderboard privacy work?",
  ]) {
    assert.ok(
      rootHtml.includes(question),
      `Static #root FAQ must include JSON-LD question: ${question}`,
    );
  }

  const mobileClearanceMatch = polishCss.match(
    /@media\s*\(max-width:\s*768px\)\s*\{[\s\S]*?\.app-shell:not\(\.exam-focus\):not\(\.study-focus\)\s+\.workspace[\s\S]*?\.app-shell:not\(\.exam-focus\):not\(\.study-focus\)\s+\.app-footer[\s\S]*?\}\s*\}/,
  );
  assert.ok(
    mobileClearanceMatch,
    "impeccable-polish.css must define @media (max-width: 768px) footer/workspace bottom clearance for .app-shell:not(.exam-focus):not(.study-focus)",
  );
  const block = mobileClearanceMatch[0]!;
  assert.match(
    block,
    /padding-bottom:\s*calc\(\d+px\s*\+\s*env\(safe-area-inset-bottom\)\)\s*!important;/,
    "Mobile clearance rule must reserve safe-area-aware bottom padding on .workspace",
  );
  assert.match(
    block,
    /margin-bottom:\s*(?:\d+px|calc\([^)]+\))\s*!important;/,
    "Mobile clearance rule must enforce bottom margin on .app-footer",
  );
});

test("3D-SMOOTH-09: index.html AEO/GEO citability, rich Schema.org graph, 1200x630 PNG OG cover, and compositor-only CSS animations", () => {
  const indexHtml = fs.readFileSync(path.join(WEB_DIR, "index.html"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const ogPngPath = path.join(WEB_DIR, "public/og-cover.png");
  const ogSvgPath = path.join(WEB_DIR, "public/og-cover.svg");

  assert.equal(
    /enable javascript/i.test(indexHtml),
    false,
    "index.html must not contain Enable JavaScript boilerplate",
  );

  const descMatch = indexHtml.match(/<meta\s+name="description"\s+content="([^"]+)"\s*\/>/i);
  const ogDescMatch = indexHtml.match(/<meta\s+property="og:description"\s+content="([^"]+)"\s*\/>/i);
  const twDescMatch = indexHtml.match(/<meta\s+name="twitter:description"\s+content="([^"]+)"\s*\/>/i);
  assert.ok(descMatch && ogDescMatch && twDescMatch, "Expected description, og:description, and twitter:description");
  const desc = descMatch[1]!.trim();
  assert.ok(desc.length >= 130 && desc.length <= 155, `meta description length must be 130..155, got ${desc.length}`);
  assert.equal(ogDescMatch[1]!.trim(), desc, "og:description must match meta description");
  assert.equal(twDescMatch[1]!.trim(), desc, "twitter:description must match meta description");

  assert.ok(fs.existsSync(ogSvgPath), "og-cover.svg must remain untouched");
  assert.ok(fs.existsSync(ogPngPath), "og-cover.png must exist");
  const pngBuf = fs.readFileSync(ogPngPath);
  assert.equal(pngBuf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "og-cover.png must have valid PNG signature");
  assert.equal(pngBuf.readUInt32BE(16), 1200, "og-cover.png width must be 1200");
  assert.equal(pngBuf.readUInt32BE(20), 630, "og-cover.png height must be 630");
  assert.ok(
    indexHtml.includes('property="og:image" content="https://polyglot.study/og-cover.png"'),
    "og:image must point to og-cover.png",
  );
  assert.ok(
    indexHtml.includes('property="og:image:type" content="image/png"'),
    "og:image:type must be image/png",
  );
  assert.ok(
    indexHtml.includes('name="twitter:image" content="https://polyglot.study/og-cover.png"'),
    "twitter:image must point to og-cover.png",
  );

  const rootMatch = indexHtml.match(/<div id="root">([\s\S]*?)<\/div>/);
  assert.ok(rootMatch, "index.html must contain <div id=\"root\">");
  const rootHtml = rootMatch[1]!;
  const rootText = rootHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const wordCount = rootText.split(" ").filter(Boolean).length;
  assert.ok(
    wordCount >= 550 && wordCount <= 800,
    `Static #root word count must be 550..800, got ${wordCount}`,
  );
  assert.equal((rootHtml.match(/<h1\b/gi) ?? []).length, 1, "Static #root must have strictly 1 <h1>");
  assert.ok(rootHtml.includes("<table") && rootHtml.includes("</table>"), "Static #root must contain a structured comparison table");
  for (const token of ["6,103", "Opus", "FSRS", "CEFR A0", "HSK 0", '<time datetime="2026-12-30">']) {
    assert.ok(rootHtml.includes(token), `Static #root missing required token: ${token}`);
  }
  assert.ok(rootHtml.includes("<nav"), "Static #root must include <nav> for static guide links");
  for (const route of [
    "/guides/english-cefr",
    "/guides/chinese-hsk",
    "/guides/hanzi-writing",
    "/guides/methodology",
  ]) {
    assert.ok(rootHtml.includes(`href="${route}"`), `Static #root nav missing guide link: ${route}`);
  }

  const ldMatch = indexHtml.match(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(ldMatch, "index.html must include JSON-LD script");
  const ldJson = JSON.parse(ldMatch[1]!) as { "@graph": Array<Record<string, unknown>> };
  const graph = ldJson["@graph"];
  const org = graph.find(
    (node) =>
      Array.isArray(node["@type"]) &&
      node["@type"].includes("Organization") &&
      node["@type"].includes("EducationalOrganization"),
  );
  assert.ok(org, "JSON-LD @graph must include Organization + EducationalOrganization node");
  assert.equal(org.alternateName, "Polyglot — Học Tiếng Anh & Tiếng Trung");
  assert.ok(
    Array.isArray(org.sameAs) && org.sameAs.includes("https://github.com/tranduc2601/Polyglot"),
    "Organization JSON-LD must include verified GitHub sameAs URL",
  );
  const website = graph.find((node) => node["@type"] === "WebSite");
  assert.ok(website, "JSON-LD @graph must include WebSite node");
  assert.equal(website.dateModified, "2026-12-30");
  assert.deepEqual(website.inLanguage, ["vi", "en", "zh"]);

  const breadcrumb = graph.find((node) => node["@type"] === "BreadcrumbList");
  assert.ok(breadcrumb, "JSON-LD @graph must include static initial BreadcrumbList");

  const courses = graph.filter((node) => node["@type"] === "Course");
  assert.ok(courses.length >= 2, `JSON-LD @graph must include >= 2 standalone Course entries, got ${courses.length}`);

  const faq = graph.find((node) => node["@type"] === "FAQPage") as
    | { mainEntity?: Array<{ name?: string }> }
    | undefined;
  assert.ok(faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length >= 5, "FAQPage must include >= 5 questions");
  for (const item of faq.mainEntity) {
    assert.ok(
      typeof item.name === "string" && rootHtml.includes(item.name),
      `Static #root must include FAQ question verbatim: ${String(item.name)}`,
    );
  }

  assert.equal(
    polishCss.includes("@property --loader-angle"),
    false,
    "impeccable-polish.css must remove non-composited @property --loader-angle animation",
  );
  const loaderSpinMatch = polishCss.match(/@keyframes\s+loaderSpin\s*\{([\s\S]*?)\n\}/);
  assert.ok(loaderSpinMatch, "Expected @keyframes loaderSpin in impeccable-polish.css");
  assert.equal(
    loaderSpinMatch[1]!.includes("--loader-angle"),
    false,
    "loaderSpin must animate transform only",
  );
  const shimmerMatch = polishCss.match(/@keyframes\s+skeletonShimmer\s*\{([\s\S]*?)\n\}/);
  assert.ok(shimmerMatch, "Expected @keyframes skeletonShimmer in impeccable-polish.css");
  assert.equal(
    /background-position/i.test(shimmerMatch[1]!),
    false,
    "skeletonShimmer must not animate background-position",
  );
  assert.ok(
    shimmerMatch[1]!.includes("translateX"),
    "skeletonShimmer must use compositor-only transform: translateX",
  );
});

test("3D-SMOOTH-10: SSR /guides/* routes, dynamic WEB_ORIGIN rewriting, discovery manifests, and explicit Cache-Control headers", async () => {
  const guideRoutes = [
    "/guides/english-cefr",
    "/guides/chinese-hsk",
    "/guides/hanzi-writing",
    "/guides/methodology",
  ];
  const sitemapXml = fs.readFileSync(path.join(WEB_DIR, "public/sitemap.xml"), "utf8");
  const llmsTxt = fs.readFileSync(path.join(WEB_DIR, "public/llms.txt"), "utf8");
  for (const route of guideRoutes) {
    assert.ok(sitemapXml.includes(route), `sitemap.xml missing ${route}`);
    assert.ok(llmsTxt.includes(route), `llms.txt missing ${route}`);
  }

  assert.equal(
    typeof combinedServer.resolvePublicWebOrigin,
    "function",
    "serve-combined.ts must export resolvePublicWebOrigin",
  );
  assert.equal(combinedServer.resolvePublicWebOrigin({ WEB_ORIGIN: "http://localhost:4100" }), null);
  assert.equal(combinedServer.resolvePublicWebOrigin({ WEB_ORIGIN: "https://localhost:4100" }), null);
  assert.equal(combinedServer.resolvePublicWebOrigin({ WEB_ORIGIN: "https://127.0.0.1:4100" }), null);
  assert.equal(
    combinedServer.resolvePublicWebOrigin({ WEB_ORIGIN: "https://localhost-0.tailc43450.ts.net/" }),
    "https://localhost-0.tailc43450.ts.net",
  );

  const webDir = await mkdtemp(path.join(tmpdir(), "polyglot-aeo-ssr-"));
  await copyFile(path.join(WEB_DIR, "index.html"), path.join(webDir, "index.html"));
  for (const name of [
    "robots.txt",
    "sitemap.xml",
    "llms.txt",
    "site.webmanifest",
    "og-cover.png",
    "og-cover.svg",
  ]) {
    await copyFile(path.join(WEB_DIR, "public", name), path.join(webDir, name));
  }

  const publicOrigin = "https://localhost-0.tailc43450.ts.net";
  const server = await combinedServer.startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin: publicOrigin,
    secret: "aeo-ssr-combined-test-secret-minimum-32-chars-0123456789",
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
    const rootHtml = await rootRes.text();
    assert.ok(rootHtml.includes(`rel="canonical" href="${publicOrigin}/"`), "GET / must rewrite canonical to public WEB_ORIGIN");
    assert.equal(rootHtml.includes("https://polyglot.study"), false, "GET / must rewrite all polyglot.study URLs to public WEB_ORIGIN");

    for (const fileRoute of ["/robots.txt", "/sitemap.xml", "/llms.txt"]) {
      const res = await fetch(`${server.url}${fileRoute}`);
      assert.equal(res.status, 200, `${fileRoute} must return 200`);
      const cc = res.headers.get("cache-control") ?? "";
      assert.ok(cc.includes("max-age="), `${fileRoute} must emit explicit Cache-Control, got ${cc}`);
      const body = await res.text();
      assert.ok(body.includes(publicOrigin), `${fileRoute} must contain rewritten public WEB_ORIGIN`);
      assert.equal(body.includes("https://polyglot.study"), false, `${fileRoute} must not leak polyglot.study under public WEB_ORIGIN`);
    }

    for (const assetRoute of [
      "/site.webmanifest",
      "/manifest.webmanifest",
      "/og-cover.png",
      "/og-cover.svg",
    ]) {
      const res = await fetch(`${server.url}${assetRoute}`);
      assert.equal(res.status, 200, `${assetRoute} must return 200`);
      const cc = res.headers.get("cache-control") ?? "";
      assert.ok(cc.includes("public, max-age="), `${assetRoute} must emit explicit Cache-Control, got ${cc}`);
    }

    for (const route of guideRoutes) {
      const res = await fetch(`${server.url}${route}`);
      assert.equal(res.status, 200, `${route} must return 200`);
      assert.match(res.headers.get("content-type") ?? "", /text\/html;\s*charset=utf-8/i);
      const cc = res.headers.get("cache-control") ?? "";
      assert.ok(cc.includes("public, max-age="), `${route} must emit Cache-Control`);
      const html = await res.text();
      assert.ok(html.includes("<h1"), `${route} missing <h1>`);
      assert.ok(html.includes("<table"), `${route} missing comparison <table>`);
      assert.ok(html.includes(`rel="canonical" href="${publicOrigin}${route}"`), `${route} missing canonical`);
      assert.ok(html.includes('href="/#courses"') && html.includes('href="/#library"') && html.includes('href="/"'), `${route} missing workspace links`);
      const ldMatch = html.match(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
      assert.ok(ldMatch, `${route} missing JSON-LD`);
      const ld = JSON.parse(ldMatch[1]!) as { "@graph": Array<{ "@type": string }> };
      assert.ok(ld["@graph"].some((n) => n["@type"] === "Course"), `${route} JSON-LD missing Course`);
      assert.ok(ld["@graph"].some((n) => n["@type"] === "BreadcrumbList"), `${route} JSON-LD missing BreadcrumbList`);
    }
  } finally {
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});
