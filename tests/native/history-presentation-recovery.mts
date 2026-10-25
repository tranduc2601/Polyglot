import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";

const base = process.env.HISTORY_RECOVERY_URL ?? "http://127.0.0.1:5189";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
const results: Record<string, unknown>[] = [];
const languageLabels = { vi: "Ngôn ngữ học", en: "Learning language", zh: "学习语言" };
const retryLabels = { vi: "Thử lại", en: "Retry", zh: "重试" };
const paths = ["/history", "/work/history", "/tutor/speaking/history"];
try {
  for (const locale of ["vi", "en", "zh"] as const)
    for (const width of [375, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      await context.addInitScript(() => {
        localStorage.setItem("polyglot.presentation.active", "basic");
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement, type: string, ...args: any[]
        ) {
          return type.startsWith("webgl") ? null : (original as any).call(this, type, ...args);
        } as typeof original;
      });
      let user = {
        id: "a0680000-0000-4000-8000-000000000001", name: "History fixture",
        email: "history@example.invalid", role: "learner", uiLocale: locale,
        timezone: "Asia/Saigon", themeMode: "light", presentationMode: "basic",
        ageAssurance: "unverified", dateOfBirth: "2000-01-01",
      };
      const attempts = ["en", "zh"].map((language, index) => ({
        id: "fixture-attempt-" + language, courseId: "fixture-course-" + language, language,
        title: { vi: "Fixture " + language, en: "Fixture " + language, zh: "Fixture " + language },
        lessonVersion: index + 3, mode: "practice", result: { score: index ? 90 : 82 },
        createdAt: "2026-10-25T08:00:00.000Z",
      }));
      const work = attempts.map((attempt, index) => ({
        id: "fixture-work-" + attempt.language, lessonId: "fixture-lesson-" + attempt.language,
        lessonVersion: attempt.lessonVersion, language: attempt.language, title: attempt.title,
        kind: "writing", status: "draft", revision: index + 8,
        createdAt: attempt.createdAt, updatedAt: attempt.createdAt,
      }));
      const reads: Record<string, number> = {}, writes: string[] = [], errors: string[] = [], unexpected: string[] = [];
      await context.route("**/*", async (route) => {
        const request = route.request(), url = new URL(request.url());
        if (url.origin !== base) {
          if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
          return route.abort();
        }
        if (!url.pathname.startsWith("/api/")) return route.continue();
        const path = url.pathname.replace("/api/v1", "");
        let data: unknown;
        if (request.method() !== "GET") writes.push(path);
        if (path === "/me") data = user;
        else if (path === "/me/preferences" && request.method() === "PATCH") {
          user = { ...user, ...request.postDataJSON() };
          data = user;
        } else if (paths.includes(path) && request.method() === "GET") {
          reads[path] = (reads[path] ?? 0) + 1;
          if (path === "/history" && reads[path] === 1)
            return route.fulfill({ status: 503, json: { error: { code: "SERVICE_UNAVAILABLE", message: "Fixture unavailable" } } });
          data = path === "/history" ? attempts : path === "/work/history" ? work : [];
        } else {
          unexpected.push(request.method() + " " + path);
          return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
        }
        return route.fulfill({ json: { data } });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", error => errors.push(error.message));
      try {
        await page.goto(base + "/#history");
        const graded = page.locator('section[aria-labelledby="attempt-history-title"]');
        const portfolio = page.locator('section[aria-labelledby="work-history-title"]');
        const filter = page.getByRole("combobox", { name: languageLabels[locale], exact: true });
        const node = await filter.elementHandle();
        await expect(graded.getByRole("alert")).toBeVisible();
        await expect(portfolio.locator("tbody tr")).toHaveCount(2);
        await filter.selectOption("zh");
        await expect(portfolio.locator("tbody tr")).toHaveCount(1);
        await expect(portfolio.locator("tbody tr")).toContainText("Fixture zh");
        await graded.getByRole("button", { name: retryLabels[locale], exact: true }).click();
        await expect(graded.locator("tbody tr")).toHaveCount(1);
        await expect(graded.getByRole("alert")).toHaveCount(0);
        await expect(graded.locator("tbody tr")).toContainText("90%");
        await expect(portfolio.locator("tbody tr td").nth(3)).toHaveText("9");
        await expect.poll(() => paths.map(path => reads[path])).toEqual([2, 2, 2]);
        for (const mode of ["cinematic", "basic"]) {
          await page.locator("[data-presentation-picker]").first().selectOption(mode);
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
          await expect(filter).toHaveValue("zh");
          assert.ok(await node!.evaluate(node => node.isConnected));
          await expect(graded.locator("tbody tr")).toHaveCount(1);
          await expect(graded.locator("tbody tr")).toContainText("Fixture zh");
          await expect(portfolio.locator("tbody tr")).toContainText("Fixture zh");
          await expect(graded.locator("tbody tr")).toContainText("90%");
          await expect(portfolio.locator("tbody tr td").nth(3)).toHaveText("9");
          assert.deepEqual(paths.map(path => reads[path]), [2, 2, 2]);
        }
        await page.reload();
        await expect(filter).toHaveValue("");
        await expect(graded.locator("tbody tr")).toHaveCount(2);
        await expect(portfolio.locator("tbody tr")).toHaveCount(2);
        await expect(graded.locator("tbody tr").nth(0)).toContainText("82%");
        await expect(graded.locator("tbody tr").nth(1)).toContainText("90%");
        await expect(portfolio.locator("tbody tr").nth(0).locator("td").nth(3)).toHaveText("8");
        await expect(portfolio.locator("tbody tr").nth(1).locator("td").nth(3)).toHaveText("9");
        await expect.poll(() => paths.map(path => reads[path])).toEqual([3, 3, 3]);
        assert.deepEqual(writes, ["/me/preferences", "/me/preferences"]);
        assert.deepEqual(unexpected, []);
        assert.deepEqual(errors, []);
        results.push({ locale, width, passed: true, reads, modeFilterRetained: true,
          reloadScores: [82, 90], reloadWorkRevisions: [8, 9], learningMutations: 0 });
      } catch (error) {
        results.push({ locale, width, passed: false, error: String(error), reads, writes, unexpected, errors });
      } finally {
        await context.close();
        writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
      }
    }
} finally { await browser.close(); }
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, 6);
assert.ok(results.every(row => row.passed));
