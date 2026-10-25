import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const decorative = process.env.SCENE_KIND === "decorative";
const out = resolve(process.argv[2] ?? ".data/scene-motion");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({
  viewport: { width: 640, height: 480 },
  deviceScaleFactor: 1,
  reducedMotion: "no-preference",
});
await context.addInitScript(() => {
  localStorage.setItem("polyglot.presentation.active", "cinematic");
  localStorage.setItem("polyglot.presentation.guest", "cinematic");
  localStorage.setItem("polyglot.locale", "en");
  (window as any).__motionDraws = 0;
  (window as any).__testHidden = false;

  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (
    type: string,
    ...args: any[]
  ) {
    const gl = (original as any).call(this, type, ...args);
    if (type.startsWith("webgl") && gl && !gl.__motionInstrumented) {
      gl.__motionInstrumented = true;
      (window as any).__motionGL = gl;
      for (const name of [
        "drawArrays",
        "drawElements",
        "drawArraysInstanced",
        "drawElementsInstanced",
      ]) {
        const draw = gl[name];
        if (draw)
          gl[name] = (...values: any[]) => {
            (window as any).__motionDraws++;
            return draw.apply(gl, values);
          };
      }
    }
    return gl;
  } as typeof original;
});
await context.addInitScript({
  content:
    'Object.defineProperty(document,"hidden",{configurable:true,get(){return window.__testHidden;}});',
});
await context.route("**/api/v1/**", (route) => {
  if (!decorative)
    return route.fulfill({
      status: 401,
      json: { error: { code: "UNAUTHENTICATED", message: "Sign in" } },
    });
  const path = new URL(route.request().url()).pathname;
  return route.fulfill({
    json: {
      data:
        path.endsWith("/me") || path.endsWith("/me/preferences")
          ? {
              id: "a0450000-0000-4000-8000-000000000001",
              name: "Motion fixture",
              email: "motion@example.invalid",
              role: "learner",
              uiLocale: "en",
              timezone: "Asia/Saigon",
              ageAssurance: "unverified",
              dateOfBirth: "2000-01-01",
              themeMode: "light",
              presentationMode: "cinematic",
            }
          : [],
    },
  });
});
const page = await context.newPage(),
  results: any[] = [],
  errors: string[] = [];
page.on("pageerror", (error) => errors.push(String(error)));
const draws = () =>
  page.evaluate(() => (window as any).__motionDraws as number);
const quiet = async (name: string) => {
  await page.waitForTimeout(300);
  const before = await draws();
  await page.waitForTimeout(400);
  const after = await draws();
  results.push({ name, before, after, passed: before === after });
};
const progressing = async (name: string) => {
  const before = await draws();
  await page.waitForFunction((n) => (window as any).__motionDraws > n, before, {
    timeout: 10000,
  });
  results.push({ name, passed: true });
};
try {
  await page.goto(
    (process.env.DEFERRED_BASE_URL ?? "http://localhost:5188") +
      (decorative ? "/#courses" : "/#home"),
    { waitUntil: "domcontentloaded" },
  );
  await page.waitForFunction(
    () => (window as any).__motionDraws > 0,
    undefined,
    { timeout: 30000 },
  );
  results.push({ name: "normal-actually-renders", passed: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await quiet("reduced-motion-no-idle-draw");
  const canvas = page
      .locator(
        decorative
          ? ".cinematic-scene-container canvas"
          : ".spatial-world-universe canvas",
      )
      .first(),
    bounds = await canvas.boundingBox();
  assert.ok(bounds);
  const beforeWheel = await draws();
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await page.mouse.wheel(0, 40);
  await page.waitForFunction(
    (n) => (window as any).__motionDraws > n,
    beforeWheel,
    { timeout: 10000 },
  );
  results.push({ name: "reduced-motion-wheel-redraw", passed: true });
  await quiet("reduced-motion-settles-after-input");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await progressing("motion-preference-resumes");
  await page.evaluate(() => {
    (window as any).__testHidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await quiet("visibility-event-stops-draw");
  await page.evaluate(() => {
    (window as any).__testHidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await progressing("visibility-event-resumes");
  await canvas.evaluate((el) => {
    el.style.transform = "translateY(300vh)";
  });
  await quiet("offscreen-canvas-stops-draw");
  await canvas.evaluate((el) => {
    el.style.transform = "";
  });
  await progressing("onscreen-canvas-resumes");
  if (decorative) {
    await page.evaluate(() => {
      const gl = (window as any).__motionGL;
      const extension = gl.getExtension("WEBGL_lose_context");
      if (!extension) throw new Error("Context loss extension unavailable");
      extension.loseContext();
    });
    await page
      .locator(".cinematic-scene-container")
      .waitFor({ state: "detached" });
    await quiet("lost-context-stops-loop");
    await page.locator(".app-shell").waitFor();
    results.push({ name: "lost-context-keeps-shell", passed: !errors.length });
  }
} catch (error) {
  results.push({
    name: "unexpected-error",
    passed: false,
    error: String(error),
    view: await page.locator("body").innerText(),
    draws: await draws(),
    errors,
  });
} finally {
  await context.close();
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(
  results.length === (decorative ? 11 : 9) &&
    results.every((row) => row.passed),
  "All bounded scene motion cases must pass",
);
