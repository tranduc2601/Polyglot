import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";

const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const base = process.env.SCENE_LAYOUT_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const width of [375, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      hasTouch: width === 375,
    });
    let release!: () => void,
      requested = false;
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const unexpected: string[] = [],
      errors: string[] = [];
    await context.addInitScript(() => {
      localStorage.setItem("polyglot.presentation.active", "cinematic");
      (window as any).__webglAttempts = 0;
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: any[]
      ) {
        if (type.startsWith("webgl")) {
          (window as any).__webglAttempts++;
          return null;
        }
        return (original as any).call(this, type, ...args);
      } as typeof original;
    });
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== base) {
        if (url.origin !== "https://fonts.googleapis.com")
          unexpected.push("external resource");
        return route.abort();
      }
      if (
        /\/src\/cinematic-scene\.tsx$|\/assets\/cinematic-scene-[^/]+\.js$/.test(
          url.pathname,
        )
      ) {
        requested = true;
        await gate;
      }
      if (url.pathname === "/pinyin/lexicon.tsv")
        return route.fulfill({ status: 503, body: "Fixture unavailable" });
      if (url.pathname === "/api/v1/me")
        return route.fulfill({
          json: {
            data: {
              id: "a0620000-0000-4000-8000-000000000001",
              name: "Scene layout fixture",
              email: "scene@example.invalid",
              role: "learner",
              uiLocale: "en",
              timezone: "Asia/Saigon",
              themeMode: "light",
              presentationMode: "cinematic",
              ageAssurance: "unverified",
              dateOfBirth: "2000-01-01",
            },
          },
        });
      if (url.pathname.startsWith("/api/v1/lessons/"))
        return route.fulfill({
          status: 503,
          json: { error: { code: "FIXTURE_LESSON_UNAVAILABLE" } },
        });
      if (url.pathname.startsWith("/api/")) {
        unexpected.push(route.request().method() + " " + url.pathname);
        return route.fulfill({ status: 500, body: "{}" });
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", (error) => errors.push(error.message));
    let geometry: Record<string, unknown> = {};
    try {
      await page.goto(base + "/#workshop", { waitUntil: "domcontentloaded" });
      const pad = page.getByTestId("hanzi-pad");
      await expect(page.getByTestId("handwriting")).toHaveAttribute(
        "data-state",
        "ready",
      );
      await expect(page.locator(".pinyin-status")).toContainText("unavailable");
      await expect.poll(() => requested).toBe(true);
      await pad.scrollIntoViewIfNeeded();
      const measure = () =>
        pad.evaluate((node) => ({
          documentTop: node.getBoundingClientRect().top + scrollY,
          height: node.getBoundingClientRect().height,
          documentHeight: document.documentElement.scrollHeight,
        }));
      const before = await measure();
      assert.equal(
        await page.evaluate(() => (window as any).__webglAttempts),
        0,
      );
      release();
      await page.waitForFunction(() => (window as any).__webglAttempts > 0);
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      const after = await measure();
      geometry = {
        before,
        after,
        deltaTop: after.documentTop - before.documentTop,
      };
      assert.ok(
        Math.abs(after.documentTop - before.documentTop) < 1,
        "Late decorative scene failure must not move the writing pad",
      );
      assert.equal(after.height, before.height);
      assert.equal(after.documentHeight, before.documentHeight);
      await expect(
        page.locator("[data-presentation-picker]").first(),
      ).toBeEnabled();
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      results.push({ width, passed: true, ...geometry });
    } catch (error) {
      results.push({
        width,
        passed: false,
        error: String(error),
        ...geometry,
        errors,
        unexpected,
      });
    } finally {
      release();
      await context.close();
      writeFileSync(
        resolve(out, "results.json"),
        JSON.stringify(results, null, 2),
      );
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
assert.equal(results.length, 2);
assert.ok(results.every((result) => result.passed));
