import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { test, expect, chromium } from "@playwright/test";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

let viteServer: Awaited<ReturnType<typeof createServer>> | null = null;
let fixtureRoot = "";
let fixtureUrl = "";

test.beforeAll(async () => {
  fixtureRoot = resolve(
    ".data/devtools-e2e-" + randomUUID().slice(0, 8),
  );
  mkdirSync(fixtureRoot, { recursive: true });
  const repoRoot = process.cwd().replaceAll("\\", "/");
  writeFileSync(
    resolve(fixtureRoot, "index.html"),
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>',
  );
  writeFileSync(
    resolve(fixtureRoot, "main.tsx"),
    `
import React from "react";
import { createRoot } from "react-dom/client";
import { evaluateExamDevToolsGuard } from "/@fs/${repoRoot}/apps/web/src/exam-devtools-guard.ts";
import { GuidedTour } from "/@fs/${repoRoot}/apps/web/src/guided-tour.tsx";

const params = new URLSearchParams(location.search);
const mode = params.get("mode") === "cinematic" ? "cinematic" : "basic";
const exam = params.get("exam") !== "0";

(window as any).__runDevToolsCheck = () =>
  evaluateExamDevToolsGuard({
    presentationMode: mode,
    allowDebuggerProbe: false,
  });

function App() {
  return (
    <main id="main-content">
      <div id="exam-surface">Exam Surface</div>
      <GuidedTour
        userId="devtools-e2e-user"
        page="home"
        locale="en"
        examMode={exam}
        studyFocus={false}
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
`,
  );

  viteServer = await createServer({
    configFile: false,
    root: fixtureRoot,
    plugins: [react()],
    server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd()] } },
  });
  await viteServer.listen();
  const addr = viteServer.httpServer?.address();
  if (!addr || typeof addr === "string") {
    throw new Error("Failed to bind fixture server");
  }
  fixtureUrl = `http://127.0.0.1:${addr.port}`;
});

test.afterAll(async () => {
  await viteServer?.close();
  if (fixtureRoot) {
    rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

test("Exam DevTools guard produces zero false positives across 320px, mobile, desktop Basic/Cinematic3D, and docked margin while suppressing GuidedTour in examMode", async () => {
  const executablePath = [
    process.env.E2E_BROWSER_PATH,
    chromium.executablePath(),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find((p) => p && existsSync(p));
  if (!executablePath) {
    throw new Error("Chrome or Edge executable is required for Playwright verification");
  }
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-gpu"],
  });
  try {
    const cases = [
      { name: "narrow-320px-basic", width: 320, height: 568, mode: "basic", sideDelta: 0 },
      { name: "mobile-390px-cinematic", width: 390, height: 844, mode: "cinematic", sideDelta: 0 },
      { name: "desktop-basic", width: 1280, height: 800, mode: "basic", sideDelta: 0 },
      { name: "desktop-cinematic", width: 1280, height: 800, mode: "cinematic", sideDelta: 0 },
      { name: "desktop-side-dock-margin", width: 1280, height: 800, mode: "basic", sideDelta: 300 },
    ];

    for (const c of cases) {
      const context = await browser.newContext({
        viewport: { width: c.width, height: c.height },
      });
      const page = await context.newPage();
      if (c.sideDelta > 0) {
        await page.addInitScript((delta) => {
          Object.defineProperty(window, "outerWidth", {
            configurable: true,
            get: () => window.innerWidth + delta,
          });
        }, c.sideDelta);
      }
      await page.goto(`${fixtureUrl}/?mode=${c.mode}&exam=1`, {
        waitUntil: "networkidle",
      });

      await expect(page.locator('[data-testid="guided-tour-popover"]')).toHaveCount(0);

      const res = await page.evaluate(() => (window as any).__runDevToolsCheck());
      expect(res.flagged, `Unexpected flag in case ${c.name}: ${JSON.stringify(res)}`).toBe(false);
      expect(res.certifiedExamScore).toBe(false);
      expect(res.score).toBeLessThan(55);

      await context.close();
    }
  } finally {
    await browser.close();
  }
});
