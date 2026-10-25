import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";

const base = process.env.ADMIN_ACTION_URL ?? "http://127.0.0.1:5189";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const locale of ["vi", "en", "zh"] as const)
    for (const width of [320, 375, 768, 1280, 1920])
      for (const mode of ["basic", "cinematic"]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion: "reduce",
        });
        await context.addInitScript(() => {
          localStorage.setItem("polyglot.presentation.active", "basic");
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (
            this: HTMLCanvasElement, type: string, ...args: any[]
          ) {
            return type.startsWith("webgl")
              ? null
              : (original as any).call(this, type, ...args);
          } as typeof original;
        });
        let user = {
          id: "a0670000-0000-4000-8000-000000000001",
          name: "Action fixture", email: "action@example.invalid", role: "editor",
          uiLocale: locale, timezone: "Asia/Saigon", themeMode: "light",
          presentationMode: "basic", ageAssurance: "unverified", dateOfBirth: "2000-01-01",
        };
        const writes: { path: string; body: unknown }[] = [];
        const unexpected: string[] = [], errors: string[] = [];
        const lesson = { id: "fixture-lesson", version: 7, title: { en: "Owned fixture" } };
        await context.route("**/*", async (route) => {
          const request = route.request(), url = new URL(request.url());
          if (url.origin !== base) {
            if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
            return route.abort();
          }
          if (!url.pathname.startsWith("/api/")) return route.continue();
          const path = url.pathname.replace("/api/v1", "");
          let data: unknown;
          if (request.method() !== "GET") writes.push({ path, body: request.postDataJSON() });
          if (path === "/me") data = user;
          else if (path === "/me/preferences" && request.method() === "PATCH") {
            user = { ...user, ...request.postDataJSON() };
            data = user;
          } else if (request.method() === "GET" && ["/admin/languages", "/admin/courses"].includes(path))
            data = [];
          else if (path === "/admin/lessons/fixture-lesson" && request.method() === "PUT") data = {};
          else {
            unexpected.push(request.method() + " " + path);
            return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
          }
          return route.fulfill({ json: { data } });
        });
        const page = await context.newPage();
        page.setDefaultTimeout(7000);
        page.on("pageerror", (error) => errors.push(error.message));
        let point: unknown;
        try {
          const t = translator(locale);
          await page.goto(base + "/#admin");
          await page.getByRole("button", { name: t("content"), exact: true }).click();
          if (mode === "cinematic") {
            await page.locator("[data-presentation-picker]").first().selectOption(mode);
            await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
          }
          await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
          await page.getByLabel(t("code"), { exact: true }).fill(lesson.id);
          await page.locator("textarea.code-editor").nth(1).fill(JSON.stringify(lesson));
          const version = page.getByLabel(t("version"), { exact: true });
          await version.fill("7");
          const save = page.getByRole("button", { name: t("save"), exact: true });
          await save.scrollIntoViewIfNeeded();
          point = await save.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
            const top = document.elementFromPoint(x, y);
            return { x, y, width: rect.width, height: rect.height,
              hitTarget: top === node || node.contains(top),
              topClass: top?.getAttribute("class") ?? null };
          });
          await save.evaluate((node) => {
            node.addEventListener("click", (event) => {
              const mouse = event as MouseEvent;
              const top = document.elementFromPoint(mouse.clientX, mouse.clientY);
              (window as any).__saveClick = {
                trusted: event.isTrusted, hitTarget: top === node || node.contains(top),
                x: mouse.clientX, y: mouse.clientY,
              };
            }, { once: true });
          });
          await save.click();
          const click = await page.evaluate(() => (window as any).__saveClick);
          assert.ok(click?.trusted && click.hitTarget, "Save must receive a real unobstructed pointer event");
          await expect(version).toHaveValue("8");
          await version.focus();
          await page.keyboard.press("Tab");
          await expect(save).toBeFocused();
          await page.keyboard.press("Enter");
          await expect(version).toHaveValue("9");
          assert.deepEqual(writes, [
            ...(mode === "cinematic" ? [{ path: "/me/preferences", body: { presentationMode: mode } }] : []),
            { path: "/admin/lessons/fixture-lesson", body: { expectedVersion: 7, lesson } },
            { path: "/admin/lessons/fixture-lesson", body: { expectedVersion: 8, lesson } },
          ]);
          assert.deepEqual(unexpected, []);
          assert.deepEqual(errors, []);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
            "The page must not overflow horizontally at text 200%");
          if (locale === "vi" && width === 375)
            await page.screenshot({ path: resolve(out, `save-375-${mode}.png`), fullPage: true });
          results.push({ locale, width, mode, textPercent: 200, passed: true, point, click,
            pointerSave: true, keyboardSave: true, versions: [7, 8, 9] });
        } catch (error) {
          await page.screenshot({ path: resolve(out, `failed-${locale}-${width}-${mode}.png`), fullPage: true }).catch(() => {});
          results.push({ locale, width, mode, passed: false, error: String(error), point, writes, unexpected, errors });
        } finally {
          await context.close();
          writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
        }
      }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ cases: results.length, passed: results.filter((row) => row.passed).length,
  failures: results.filter((row) => !row.passed) }, null, 2));
assert.equal(results.length, 30);
assert.ok(results.every((row) => row.passed));
