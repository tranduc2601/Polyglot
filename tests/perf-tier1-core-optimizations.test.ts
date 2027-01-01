import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const WEB_SRC = path.join(ROOT, "apps/web/src");
const TEXTURES_DIR = path.join(ROOT, "apps/web/public/textures");

test("PERF-1A-01: optimized WebP Earth textures referenced by cinematic-earth.ts exist and total <= 1,500,000 B", () => {
  const earthSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  const webpRefs = [...earthSrc.matchAll(/["'](earth-[a-z-]+\.webp)["']/g)].map((m) => m[1]!);
  const uniqueRefs = [...new Set(webpRefs)];

  assert.ok(
    uniqueRefs.length >= 5,
    `Expected all 5 Earth textures to use optimized .webp primaries in cinematic-earth.ts, found ${uniqueRefs.length}: ${uniqueRefs.join(", ")}`,
  );

  let totalBytes = 0;
  for (const fileName of uniqueRefs) {
    const absPath = path.join(TEXTURES_DIR, fileName);
    assert.ok(fs.existsSync(absPath), `Missing optimized Earth texture on disk: ${absPath}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 1024, `Optimized texture ${fileName} unexpectedly small (${stat.size} B)`);
    totalBytes += stat.size;
  }

  assert.ok(
    totalBytes <= 1_500_000,
    `Combined optimized Earth textures (${totalBytes} B) must be <= 1,500,000 B (down from 8,018,806 B)`,
  );
  assert.ok(earthSrc.includes("LoadingManager"), "cinematic-earth.ts must preserve THREE.LoadingManager");
  assert.ok(earthSrc.includes("earth-topology.png"), "cinematic-earth.ts must keep earth-topology.png fallback");
  assert.ok(earthSrc.includes("earth-water.png"), "cinematic-earth.ts must keep earth-water.png fallback");
});

test("PERF-1A-02: main.tsx guards auth-experience.css behind !booting && !user and does not eagerly bundle learning-tools.css with StudyAssistant", () => {
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");

  const assistantLazyMatch = mainSrc.match(/const StudyAssistant = lazy\(([\s\S]*?)\);/);
  assert.ok(assistantLazyMatch, "Missing StudyAssistant lazy definition in main.tsx");
  assert.equal(
    assistantLazyMatch[1]!.includes("learning-tools.css"),
    false,
    "StudyAssistant lazy factory must not eagerly import learning-tools.css on Entry/Auth",
  );

  const authCssIdx = mainSrc.lastIndexOf('import("./auth-experience.css")');
  assert.ok(authCssIdx !== -1, "main.tsx must keep dynamic import(\"./auth-experience.css\")");
  const authEffectWindow = mainSrc.slice(Math.max(0, authCssIdx - 220), authCssIdx + 120);
  assert.ok(
    authEffectWindow.includes("if (booting) return;"),
    "auth-experience.css effect must bail out while booting === true",
  );
});

test("PERF-1A-03: serve-combined.ts caches compressed static payloads and serves immutable Cache-Control for /textures/", () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, "scripts/serve-combined.ts"), "utf8");

  assert.ok(
    serverSrc.includes('"/textures/"'),
    "serve-combined.ts must include /textures/ in immutable/long-lived cache prefixes",
  );
  assert.ok(
    /compressedCache|staticCompressCache|STATIC_COMPRESSED_CACHE/i.test(serverSrc),
    "serve-combined.ts must maintain a bounded in-memory compressed static payload cache",
  );
});

test("PERF-1A-04: scene-loop.ts and cinematic-scene.tsx enforce bounded sub-route FPS throttling and progressive non-blocking 3D mount", () => {
  const loopSrc = fs.readFileSync(path.join(WEB_SRC, "scene-loop.ts"), "utf8");
  const sceneSrc = fs.readFileSync(path.join(WEB_SRC, "cinematic-scene.tsx"), "utf8");

  assert.ok(
    loopSrc.includes("setMaxFps"),
    "scene-loop.ts must expose setMaxFps() for dynamic route-aware frame throttling",
  );
  assert.ok(
    sceneSrc.includes("setMaxFps"),
    "cinematic-scene.tsx must throttle background Earth frame rate on non-hero sub-routes",
  );
  assert.ok(
    sceneSrc.includes("compileAsync"),
    "cinematic-scene.tsx must preserve guarded renderer.compileAsync warmup",
  );
  assert.ok(
    sceneSrc.includes("earthInstanceCounter") && sceneSrc.includes("earth-${earthInstanceCounter}"),
    "cinematic-scene.tsx must preserve persistent earth-1 instance telemetry",
  );
  assert.ok(
    /scheduleMount|deferInit|requestAnimationFrame/.test(sceneSrc),
    "cinematic-scene.tsx must progressively defer WebGL setup after initial UI paint",
  );
  assert.ok(
    sceneSrc.includes("yieldSlice"),
    "cinematic-scene.tsx must yield between WebGL setup chunks to reduce main-thread TBT",
  );
});

test("PERF-1A-05: main#main-content keeps 100dvh min-height, DirectActionDeck stays above async WayfindingDashboard, and spatial toggle pill clears bottom dock", () => {
  const cinematicCss = fs.readFileSync(path.join(WEB_SRC, "cinematic.css"), "utf8");
  const polishCss = fs.readFileSync(path.join(WEB_SRC, "impeccable-polish.css"), "utf8");
  const dashboardSrc = fs.readFileSync(path.join(WEB_SRC, "study/dashboard-page.tsx"), "utf8");

  assert.match(
    cinematicCss,
    /:root\[data-presentation-mode="cinematic"\]\s+main#main-content\s*\{[^}]*min-height:\s*100dvh\s*!important;/,
    "cinematic.css must keep main#main-content min-height: 100dvh !important to prevent footer CLS",
  );
  assert.match(
    polishCss,
    /:root\[data-presentation-mode="basic"\]\s+main#main-content\s*\{[^}]*min-height:\s*100dvh\s*!important;/,
    "impeccable-polish.css must keep main#main-content min-height: 100dvh !important to prevent footer CLS",
  );
  assert.match(
    cinematicCss,
    /html\[data-presentation-mode="cinematic"\]\s+\.spatial-bottom-inline-row\s*\{[^}]*bottom:\s*calc\(20px\s*\+\s*env\(safe-area-inset-bottom\)\)\s*!important;/,
    "spatial-bottom-inline-row must anchor inline SpatialDock and course toggle pill cleanly at bottom",
  );
  assert.match(
    cinematicCss,
    /html\[data-presentation-mode="cinematic"\]\s+\.spatial-course-toggle-pill\s*\{[^}]*min-height:\s*54px\s*!important;/,
    "spatial-course-toggle-pill must keep >= 44px touch target matching SpatialDock height",
  );

  const deckIdx = dashboardSrc.indexOf("<DirectActionDeck state={state} catalog={catalog} />");
  const wayfindingIdx = dashboardSrc.indexOf("<WayfindingDashboard />");
  assert.ok(deckIdx !== -1 && wayfindingIdx !== -1 && deckIdx < wayfindingIdx, "DirectActionDeck must render above async WayfindingDashboard to eliminate Mobile CLS");
});

test("PERF-2C-01: dashboard-pet-chip-slot reserves >= 46px min-height to eliminate S5a DirectActionDeck CLS", () => {
  const layoutCss = fs.readFileSync(path.join(WEB_SRC, "layout-repairs.css"), "utf8");
  const match = layoutCss.match(/\.dashboard-pet-chip-slot\s*\{[^}]*min-height:\s*(\d+)px;/);
  assert.ok(match, "Missing .dashboard-pet-chip-slot min-height rule in layout-repairs.css");
  assert.ok(
    Number(match[1]) >= 46,
    `.dashboard-pet-chip-slot min-height (${match[1]}px) must be >= 46px to prevent 4px shift on PetVitalChip hydration`,
  );
});

test("PERF-2C-02: serve-combined.ts, audio-sample, dictation-studio, and shadowing-studio use /audio/lookup instead of eagerly fetching 14 MB manifest on lesson mount", () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, "scripts/serve-combined.ts"), "utf8");
  const audioDataSrc = fs.readFileSync(path.join(WEB_SRC, "audio-data.ts"), "utf8");
  const audioSampleSrc = fs.readFileSync(path.join(WEB_SRC, "audio-sample.tsx"), "utf8");
  const dictationSrc = fs.readFileSync(path.join(WEB_SRC, "dictation-studio.tsx"), "utf8");
  const shadowingSrc = fs.readFileSync(path.join(WEB_SRC, "shadowing-studio.tsx"), "utf8");

  assert.ok(
    serverSrc.includes('"/audio/lookup"'),
    "serve-combined.ts must expose /audio/lookup for single-lesson manifest lookup",
  );
  assert.ok(
    audioDataSrc.includes("export async function lookupAudioSample") ||
      audioDataSrc.includes("export function lookupAudioSample"),
    "audio-data.ts must export lookupAudioSample()",
  );
  for (const [label, src] of [
    ["audio-sample.tsx", audioSampleSrc],
    ["dictation-studio.tsx", dictationSrc],
    ["shadowing-studio.tsx", shadowingSrc],
  ] as const) {
    assert.ok(
      src.includes("lookupAudioSample("),
      `${label} must use lookupAudioSample() instead of eagerly downloading full 14 MB manifest.json`,
    );
    assert.equal(
      src.includes("loadAudioCatalog()"),
      false,
      `${label} must not eagerly call loadAudioCatalog() on lesson mount`,
    );
  }
});

test("PERF-2C-03: main.tsx avoids synchronous detectWebGLSupport() during render and verifies WebGL support asynchronously", () => {
  const mainSrc = fs.readFileSync(path.join(WEB_SRC, "main.tsx"), "utf8");

  assert.equal(
    /const\s+cinematicRequested\s*=\s*viewParam\s*===\s*"cinematic"\s*&&\s*detectWebGLSupport\(\)/.test(
      mainSrc,
    ),
    false,
    "main.tsx must not invoke detectWebGLSupport() synchronously during App() render",
  );
  assert.ok(
    mainSrc.includes('const cinematicRequested = viewParam === "cinematic";'),
    "main.tsx must resolve cinematicRequested without synchronous WebGL context probing",
  );
  assert.ok(
    mainSrc.includes("if (!detectWebGLSupport())"),
    "main.tsx must keep deferred WebGL fallback to basic when hardware WebGL2 is unavailable",
  );
});

test("PERF-2D-01: presentation-recovery-notice mobile rules stay position:fixed, bounded inside 320px viewport, wrap cleanly, and avoid top-heading overlap", () => {
  const layoutCss = fs.readFileSync(path.join(WEB_SRC, "layout-repairs.css"), "utf8");
  const mobileBlockMatch = layoutCss.match(
    /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?\.app-shell\s+\.workspace\s*>\s*\.presentation-recovery-notice[\s\S]*?\}\s*\}/,
  );
  assert.ok(
    mobileBlockMatch,
    "Missing @media (max-width: 640px) .app-shell .workspace > .presentation-recovery-notice block in layout-repairs.css",
  );
  const block = mobileBlockMatch[0]!;
  assert.match(block, /position:\s*fixed\s*!important;/, "Notice must stay position: fixed !important to preserve S5a CLS <= 0.02");
  assert.match(block, /left:\s*12px\s*!important;/, "Notice must bind left edge inside 320px viewport");
  assert.match(block, /right:\s*12px\s*!important;/, "Notice must bind right edge inside 320px viewport");
  assert.match(block, /max-width:\s*calc\(100vw\s*-\s*24px\)\s*!important;/, "Notice must cap max-width inside 320px viewport");
  assert.match(block, /bottom:\s*calc\(\d+px\s*\+\s*env\(safe-area-inset-bottom\)\)\s*!important;/, "Notice must anchor above bottom dock to avoid h1/topbar overlap");
  assert.match(block, /overflow-wrap:\s*anywhere;/, "Notice must allow clean text wrapping on narrow viewports");
});

test("PERF-2D-02: lesson.tsx progressively defers below-the-fold interactive practice sections while preserving SSR rendering and anchor-click immediate reveal", () => {
  const lessonSrc = fs.readFileSync(path.join(WEB_SRC, "lesson.tsx"), "utf8");
  const navSrc = fs.readFileSync(path.join(WEB_SRC, "lesson-navigation.tsx"), "utf8");

  assert.ok(
    lessonSrc.includes("IntersectionObserver"),
    "lesson.tsx must use IntersectionObserver to progressively mount below-the-fold practice sections",
  );
  assert.ok(
    lessonSrc.includes('typeof window === "undefined"'),
    "lesson.tsx must preserve immediate SSR rendering when window is undefined",
  );
  assert.ok(
    lessonSrc.includes("onRevealSection"),
    "lesson.tsx must wire onRevealSection for immediate TOC/anchor-click reveal",
  );
  assert.ok(
    navSrc.includes("onRevealSection"),
    "lesson-navigation.tsx must accept and invoke onRevealSection before scrolling to deferred sections",
  );
  assert.ok(
    lessonSrc.includes("DeferredLessonSection"),
    "lesson.tsx must wrap below-the-fold interactive sections with DeferredLessonSection",
  );
});
