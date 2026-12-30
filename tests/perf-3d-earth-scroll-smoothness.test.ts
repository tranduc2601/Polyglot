import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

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
