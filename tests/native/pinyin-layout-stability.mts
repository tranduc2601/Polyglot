import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";

const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const base = process.env.PINYIN_LAYOUT_URL ?? "http://127.0.0.1:5189";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const dictionary = readFileSync("apps/web/public/pinyin/lexicon.tsv");
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const locale of ["en", "vi", "zh"])
    for (const outcome of ["ready", "failed"]) {
      const context = await browser.newContext({
        viewport: { width: 375, height: 900 },
        reducedMotion: "reduce",
      });
      let release!: () => void,
        requested = false;
      const gate = new Promise<void>((done) => {
        release = done;
      });
      const unexpected: string[] = [],
        errors: string[] = [];
      await context.addInitScript(() => {
        localStorage.setItem("polyglot.presentation.active", "basic");
        localStorage.setItem("polyglot.presentation.guest", "basic");
      });
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== base) return route.abort();
        if (url.pathname === "/pinyin/lexicon.tsv") {
          requested = true;
          await gate;
          return outcome === "failed"
            ? route.fulfill({ status: 503, body: "Fixture unavailable" })
            : route.fulfill({
                contentType: "text/tab-separated-values",
                body: dictionary,
              });
        }
        if (url.pathname === "/api/v1/me")
          return route.fulfill({
            json: {
              data: {
                id: "a0610000-0000-4000-8000-000000000001",
                name: "Layout fixture",
                email: "layout@example.invalid",
                role: "learner",
                uiLocale: locale,
                timezone: "Asia/Saigon",
                themeMode: "light",
                presentationMode: "basic",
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
          unexpected.push(url.pathname);
          return route.fulfill({ status: 500, body: "{}" });
        }
        return route.continue();
      });
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      let geometry: Record<string, unknown> = {};
      try {
        await page.goto(base + "/#workshop", { waitUntil: "domcontentloaded" });
        const pad = page.getByTestId("hanzi-pad");
        await expect(page.getByTestId("handwriting")).toHaveAttribute(
          "data-state",
          "ready",
        );
        const status = page.locator(".pinyin-toolbar [role=status]");
        await expect(status).toBeVisible();
        assert.ok(requested);
        const before = await pad.evaluate((node) => ({
          top: node.getBoundingClientRect().top + scrollY,
          height: node.getBoundingClientRect().height,
        }));
        const loading = await status.innerText();
        release();
        await page.waitForFunction(
          (loading) =>
            document.querySelector<HTMLElement>(".pinyin-toolbar [role=status]")
              ?.innerText !== loading,
          loading,
        );
        await page.evaluate(
          () =>
            new Promise<void>((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => done())),
            ),
        );
        const after = await pad.evaluate((node) => ({
          top: node.getBoundingClientRect().top + scrollY,
          height: node.getBoundingClientRect().height,
        }));
        geometry = { before, after, deltaTop: after.top - before.top };
        assert.ok(
          Math.abs(after.top - before.top) < 1,
          "Dictionary state must not move the handwriting pad",
        );
        assert.equal(after.height, before.height);
        assert.deepEqual(errors, []);
        assert.deepEqual(unexpected, []);
        results.push({ locale, outcome, passed: true, ...geometry });
      } catch (error) {
        results.push({
          locale,
          outcome,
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
assert.equal(results.length, 6);
assert.ok(results.every((result) => result.passed));
