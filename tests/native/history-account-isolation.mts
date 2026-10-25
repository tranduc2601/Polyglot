import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";
import { unitCopy } from "../../apps/web/src/unit-copy.js";

const base = process.env.HISTORY_ACCOUNT_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const paths = ["/history", "/work/history", "/tutor/speaking/history"];
const filterCopy = { vi: "Ngôn ngữ học", en: "Learning language", zh: "学习语言" };
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
try {
  for (const logoutMode of ["basic", "cinematic"])
    for (const locale of ["vi", "en", "zh"] as const)
      for (const width of [375, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      await context.addInitScript(() => {
        const paths = ["/history", "/work/history", "/tutor/speaking/history"];
        const delayed = localStorage.getItem("fixture.history-hold") === "1";
        localStorage.removeItem("fixture.history-hold");
        localStorage.setItem("polyglot.presentation.active", "basic");
        const remaining = new Set(delayed ? paths : []);
        const audit = Object.fromEntries(paths.map(path => [path, { aborted: false, consumed: false }]));
        (window as any).__historyAudit = audit;
        const fetch = window.fetch.bind(window);
        window.fetch = async (input, init) => {
          const path = paths.find(path => String(input).endsWith("/api/v1" + path));
          const detach = path !== undefined && remaining.delete(path);
          if (detach) init?.signal?.addEventListener("abort", () => {
            audit[path!]!.aborted = true;
          }, { once: true });
          const response = await fetch(input, detach ? { ...init, signal: undefined } : init);
          if (detach) {
            const json = response.json.bind(response);
            response.json = async () => {
              const body = await json();
              if (body.fixtureOwner !== "a")
                throw new Error("Late-response witness must consume account A body");
              audit[path!]!.consumed = true;
              return body;
            };
          }
          return response;
        };
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement, type: string, ...args: any[]
        ) {
          return type.startsWith("webgl") ? null : (original as any).call(this, type, ...args);
        } as typeof original;
      });
      const a = { id: "a0700000-0000-4000-8000-000000000001", name: "Account A fixture",
        email: "old-history@example.invalid", role: "learner", uiLocale: locale,
        timezone: "Asia/Saigon", themeMode: "light", presentationMode: "basic",
        ageAssurance: "unverified", dateOfBirth: "2000-01-01" };
      const b = { ...a, id: "a0700000-0000-4000-8000-000000000002",
        name: "Account B fixture", email: "new-history@example.invalid" };
      let current: typeof a | null = a, hold = false, release!: () => void;
      const gate = new Promise<void>(done => { release = done; });
      const held = new Set<string>(), writes: string[] = [], unexpected: string[] = [], errors: string[] = [];
      const reads: { owner: string; path: string }[] = [];
      const records = (owner: string, path: string) => (owner === "a" ? ["en", "zh"] : ["en"]).map((language, index) => {
        const title = { vi: owner + "-private-" + language, en: owner + "-private-" + language, zh: owner + "-private-" + language };
        const common = { id: owner + "-" + language, lessonId: "fixture-" + language,
          lessonVersion: index + 1, language, title, createdAt: "2026-10-25T08:00:00.000Z" };
        if (path === "/history") return { ...common, courseId: "fixture-course-" + language,
          mode: "practice", result: { score: owner === "a" ? 82 : 27 } };
        if (path === "/work/history") return { ...common, taskId: "fixture-writing", kind: "writing",
          status: "draft", revision: owner === "a" ? 8 : 7, updatedAt: common.createdAt };
        return { ...common, requestId: owner + "-request-" + language, clipId: owner + "-clip-" + language,
          taskId: "fixture-speaking", transcript: owner + "-private-transcript-" + language,
          engine: "owned-history-fixture", durationSeconds: 3, mode: "free", sample: null, comparison: null,
          feedback: { engine: "checks-v1", inputRevision: 1, textHash: "1".repeat(64), createdAt: common.createdAt,
            model: owner + "-private-model-" + language, rubric: [], issues: [], focus: [],
            observed: [{ code: "fixture", message: { vi: owner + "-private-feedback-" + language,
              en: owner + "-private-feedback-" + language, zh: owner + "-private-feedback-" + language } }],
          },
        };
      });
      await context.route("**/*", async route => {
        const request = route.request(), url = new URL(request.url());
        if (url.origin !== base) {
          if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
          return route.abort();
        }
        if (!url.pathname.startsWith("/api/")) return route.continue();
        const path = url.pathname.replace("/api/v1", "");
        const owner = current?.id === a.id ? "a" : current?.id === b.id ? "b" : "guest";
        if (request.method() !== "GET") writes.push(owner + ":" + path);
        let data: unknown;
        if (path === "/auth/logout" && request.method() === "POST") { current = null; data = {}; }
        else if (path === "/auth/login" && request.method() === "POST") {
          assert.equal(request.postDataJSON().email, b.email);
          current = { ...b }; data = { user: current };
        } else if (path === "/me") {
          if (!current) return route.fulfill({ status: 401, json: { error: { code: "UNAUTHENTICATED" } } });
          data = current;
        } else if (path === "/me/preferences" && current && request.method() === "PATCH") {
          current = { ...current, ...request.postDataJSON() }; data = current;
        } else if (paths.includes(path) && current && request.method() === "GET") {
          data = records(owner, path);
          reads.push({ owner, path });
          if (hold && owner === "a") { held.add(path); await gate; }
          return route.fulfill({ json: { data, fixtureOwner: owner } });
        } else if (request.method() === "GET" && ["/courses", "/enrollments", "/review"].includes(path)) data = [];
        else if (request.method() === "GET" && path === "/attempts/active") data = null;
        else if (request.method() === "GET" && path === "/dashboard") data = {
          enrollments: [], completed: 0, studySessions: 0, streak: 0, dueReview: 0,
          activeDays: [], streakTimezone: "Asia/Saigon", serverTime: "2026-10-26T00:00:00.000Z",
        };
        else if (request.method() === "GET" && path === "/study-plan") data = {
          enrollments: [], enrollmentLimit: 20, timezone: "Asia/Saigon", day: "2026-10-26",
          serverTime: "2026-10-26T00:00:00.000Z",
        };
        else {
          unexpected.push(request.method() + " " + path);
          return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
        }
        return route.fulfill({ json: { data } });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", error => errors.push(error.message));
      try {
        const t = translator(locale);
        await page.goto(base + "/#history");
        const graded = page.locator('section[aria-labelledby="attempt-history-title"]');
        const work = page.locator('section[aria-labelledby="work-history-title"]');
        const speaking = page.getByRole("region", { name: unitCopy(locale).speaking, exact: true });
        const filter = page.getByRole("combobox", { name: filterCopy[locale], exact: true });
        await expect(graded.locator("tbody tr")).toHaveCount(2);
        await expect(work.locator("tbody tr")).toHaveCount(2);
        await expect(speaking.locator("article")).toHaveCount(2);
        for (const mode of ["cinematic", "basic"]) {
          await page.locator("[data-presentation-picker]").first().selectOption(mode);
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
          await expect(graded.locator("tbody tr")).toHaveCount(2);
        }
        hold = true;
        await page.evaluate(() => localStorage.setItem("fixture.history-hold", "1"));
        await page.reload();
        await expect.poll(() => held.size).toBe(3);
        await filter.selectOption("zh");
        const prior = await graded.elementHandle();
        if (logoutMode === "cinematic") {
          await page.locator("[data-presentation-picker]").first().selectOption("cinematic");
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "cinematic");
          const moon = page.locator(".celestial-moon-button");
          if (await moon.count()) {
            await moon.focus();
            await page.keyboard.press("Enter");
            await expect(moon).toHaveAttribute("aria-expanded", "true");
          }
        }
        await page.getByRole("button", { name: t("logout"), exact: true }).click();
        await expect(page.locator(".sidebar-footer strong")).toHaveCount(0);
        await page.locator("[data-presentation-picker]").first().selectOption("basic");
        await expect(page.locator(".auth-form input[type=email]")).toBeVisible();
        await page.locator(".auth-form input[type=email]").fill(b.email);
        await page.locator(".auth-form input[type=password]").fill("Owned-history-fixture-only-2026");
        await page.locator(".auth-form form button[type=submit]").click();
        await expect(page.locator(".sidebar-footer strong")).toHaveText(b.name);
        await expect(page).toHaveURL(/#home$/);
        await page.evaluate(() => { location.hash = "history"; });
        await expect(filter).toHaveValue("");
        const assertB = async () => {
          await expect(graded.locator("tbody tr")).toHaveCount(1);
          await expect(graded.locator("tbody tr")).toContainText("b-private-en");
          await expect(graded.locator("tbody tr")).toContainText("27%");
          await expect(work.locator("tbody tr")).toHaveCount(1);
          await expect(work.locator("tbody tr")).toContainText("b-private-en");
          await expect(work.locator("tbody tr td").nth(3)).toHaveText("7");
          await expect(speaking.locator("article")).toHaveCount(1);
          await expect(speaking.locator("article .target-text").first()).toHaveText("b-private-transcript-en");
          assert.ok(!(await page.locator(".workspace").innerText()).includes("a-private-"));
        };
        await assertB();
        assert.equal(await prior!.evaluate(node => node.isConnected), false);
        release();
        await expect.poll(() => page.evaluate(() => Object.values((window as any).__historyAudit)
          .every((value: any) => value.consumed))).toBe(true);
        await page.evaluate(() => new Promise<void>(done =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        const audit = await page.evaluate(() => (window as any).__historyAudit);
        for (const path of paths) assert.deepEqual(audit[path], { aborted: true, consumed: true });
        await assertB();
        const details = speaking.locator("article > details");
        await details.locator(":scope > summary").click();
        await expect(details).toContainText("b-private-feedback-en");
        const currentNode = await speaking.locator("article").elementHandle();
        for (const mode of ["cinematic", "basic"]) {
          await page.locator("[data-presentation-picker]").first().selectOption(mode);
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
          await assertB();
          await expect(details).toHaveAttribute("open", "");
          await expect(details).toContainText("b-private-feedback-en");
          assert.ok(await currentNode!.evaluate(node => node.isConnected));
        }
        assert.deepEqual(writes, ["a:/me/preferences", "a:/me/preferences",
          ...(logoutMode === "cinematic" ? ["a:/me/preferences"] : []),
          "a:/auth/logout", "guest:/auth/login", "b:/me/preferences", "b:/me/preferences"]);
        assert.deepEqual(unexpected, []); assert.deepEqual(errors, []);
        results.push({ locale, width, logoutMode, passed: true, audit, oldHistoryDomDetached: true,
          currentAccountRecordsVisible: true, filterReset: true, noOldMarkersRendered: true,
          accountScopedWrites: writes, aiGenerationCalls: 0 });
      } catch (error) {
        results.push({ locale, width, logoutMode, passed: false, error: String(error), writes, reads, held: [...held], unexpected, errors });
      } finally {
        release(); await context.close();
        writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
      }
    }
} finally { await browser.close(); }
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, 12);
assert.ok(results.every(row => row.passed));
