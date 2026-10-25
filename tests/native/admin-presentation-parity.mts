import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";

const base = process.env.ADMIN_PARITY_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const locale of ["en", "vi", "zh"] as const)
    for (const role of ["admin", "editor", "learner"])
      for (const width of [375, 1280]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion: "reduce",
        });
        await context.addInitScript(() => {
          localStorage.setItem("polyglot.presentation.active", "basic");
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (
            this: HTMLCanvasElement,
            type: string,
            ...args: any[]
          ) {
            return type.startsWith("webgl")
              ? null
              : (original as any).call(this, type, ...args);
          } as typeof original;
        });
        let user = {
          id: "a0640000-0000-4000-8000-000000000001",
          name: "Author fixture",
          email: "author@example.invalid",
          role,
          uiLocale: locale,
          timezone: "Asia/Saigon",
          themeMode: "light",
          presentationMode: "basic",
          ageAssurance: "unverified",
          dateOfBirth: "2000-01-01",
        };
        const calls: string[] = [],
          writes: string[] = [],
          errors: string[] = [],
          unexpected: string[] = [];
        await context.route("**/*", async (route) => {
          const request = route.request(),
            url = new URL(request.url());
          if (url.origin !== base) {
            if (url.origin !== "https://fonts.googleapis.com")
              unexpected.push("external resource");
            return route.abort();
          }
          if (!url.pathname.startsWith("/api/")) return route.continue();
          const path = url.pathname.replace("/api/v1", "");
          calls.push(path);
          if (request.method() !== "GET") writes.push(path);
          let data: unknown;
          if (path === "/me") data = user;
          else if (path === "/me/preferences" && request.method() === "PATCH") {
            user = { ...user, ...request.postDataJSON() };
            data = user;
          } else if (
            role !== "learner" &&
            request.method() === "GET" &&
            [
              "/admin/languages",
              "/admin/courses",
              "/admin/accounts",
              "/admin/reports",
            ].includes(path)
          )
            data = [];
          else {
            unexpected.push(request.method() + " " + path);
            return route.fulfill({
              status: 500,
              json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } },
            });
          }
          return route.fulfill({ json: { data } });
        });
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        page.on("pageerror", (error) => errors.push(error.message));
        const t = translator(locale);
        try {
          await page.goto(base + "/#admin");
          const editors = page.locator("textarea.code-editor");
          const courseDraft =
            '{"id":"unsaved-course","title":{"en":"Keep me"}}';
          const lessonDraft = '{"version":7,"title":{"en":"Unsaved lesson"}}';
          let courseNode, lessonNode;
          if (role === "learner") {
            await expect(page.getByRole("alert")).toContainText("403");
            assert.equal(
              calls.filter((path) => path.startsWith("/admin/")).length,
              0,
            );
          } else {
            await page
              .getByRole("button", { name: t("content"), exact: true })
              .click();
            await expect(editors).toHaveCount(2);
            await editors.nth(0).fill(courseDraft);
            await editors.nth(1).fill(lessonDraft);
            await page.getByLabel(t("version"), { exact: true }).fill("7");
            await page
              .getByLabel(t("code"), { exact: true })
              .fill("unsaved-lesson-id");
            courseNode = await editors.nth(0).elementHandle();
            lessonNode = await editors.nth(1).elementHandle();
          }
          const adminReadsBefore = calls.filter((path) =>
            path.startsWith("/admin/"),
          ).length;
          for (const mode of ["cinematic", "basic"]) {
            await page
              .locator("[data-presentation-picker]")
              .first()
              .evaluate((node, mode) => {
                const select = node as HTMLSelectElement;
                select.value = mode;
                select.dispatchEvent(new Event("change", { bubbles: true }));
              }, mode);
            await expect(page.locator("html")).toHaveAttribute(
              "data-presentation-mode",
              mode,
            );
            if (role === "learner") {
              await expect(page.getByRole("alert")).toContainText("403");
              await expect(editors).toHaveCount(0);
            } else {
              await expect(editors.nth(0)).toHaveValue(courseDraft);
              await expect(editors.nth(1)).toHaveValue(lessonDraft);
              assert.ok(await courseNode!.evaluate((node) => node.isConnected));
              assert.ok(await lessonNode!.evaluate((node) => node.isConnected));
              await expect(
                page.getByLabel(t("version"), { exact: true }),
              ).toHaveValue("7");
              await expect(
                page.getByLabel(t("code"), { exact: true }),
              ).toHaveValue("unsaved-lesson-id");
            }
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
              "Administrative controls must not overflow the page",
            );
            if (locale === "vi" && role === "admin")
              await page.screenshot({
                path: resolve(out, `admin-${width}-${mode}.png`),
                fullPage: true,
              });
          }
          assert.equal(
            calls.filter((path) => path.startsWith("/admin/")).length,
            adminReadsBefore,
          );
          assert.deepEqual(writes, ["/me/preferences", "/me/preferences"]);
          assert.deepEqual(errors, []);
          assert.deepEqual(unexpected, []);
          results.push({
            locale,
            role,
            width,
            passed: true,
            authoringMutations: 0,
            learnerRouteDenied: role === "learner",
            draftsRetained: role !== "learner",
          });
        } catch (error) {
          results.push({
            locale,
            role,
            width,
            passed: false,
            error: String(error),
            calls,
            writes,
            errors,
            unexpected,
          });
        } finally {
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
assert.equal(results.length, 18);
assert.ok(results.every((row) => row.passed));
