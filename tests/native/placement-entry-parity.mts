import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";
import { assessmentCopy } from "../../apps/web/src/assessment-copy.js";
import type { Course, Enrollment, LessonSummary } from "../../packages/contracts/index.js";

const base = process.env.PLACEMENT_ENTRY_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
const results: Record<string, unknown>[] = [];
try {
  for (const locale of ["vi", "en", "zh"] as const)
    for (const language of ["en", "zh"] as const)
      for (const width of [375, 1280])
        for (const placed of [false, true]) {
          const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
          await context.addInitScript(() => {
            localStorage.setItem("polyglot.presentation.active", "basic");
            const original = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (
              this: HTMLCanvasElement, type: string, ...args: any[]
            ) { return type.startsWith("webgl") ? null : (original as any).call(this, type, ...args); } as typeof original;
          });
          const courseId = language === "en" ? "en-a1" : "zh-foundations";
          const title = language === "en"
            ? { vi: "Tiếng Anh A1", en: "English A1", zh: "英语 A1" }
            : { vi: "Tiếng Trung nhập môn", en: "Mandarin foundations", zh: "中文入门" };
          const lessons: (LessonSummary & { version: number })[] = Array.from({ length: 20 }, (_, index) => ({
            id: "a0730000-0000-4000-8000-" + String(index + 1).padStart(12, "0"),
            courseId, title: { vi: "Bài " + (index + 1), en: "Lesson " + (index + 1), zh: "第" + (index + 1) + "课" },
            skill: "reading", level: 1, minutes: 5, position: index + 1, version: 1,
          }));
          const course: Course & { lessons: typeof lessons } = { id: courseId, title, description: title,
            language, level: "A1", script: language === "en" ? "latin" : "simplified",
            lessonCount: lessons.length, lessons, access: { state: placed ? "granted" : "placement-required",
              minimumLevel: 1, placementLevel: placed ? 1 : null, recommendedCourseId: null,
              entryAssessmentRequired: !placed } };
          const enrollment: Enrollment = { id: "a0720000-0000-4000-8000-000000000002", courseId,
            language, goals: [], placementLevel: placed ? 1 : null, completedLessons: [],
            requiredLessonIds: lessons.map(lesson => lesson.id), explanationLocale: locale,
            showPinyin: false, showPhonetics: false, skillProfile: {} };
          let user = { id: "a0720000-0000-4000-8000-000000000001", name: "Placement fixture",
            email: "placement@example.invalid", role: "learner", uiLocale: locale, timezone: "Asia/Saigon",
            themeMode: "light", presentationMode: "basic", ageAssurance: "unverified", dateOfBirth: "2000-01-01" };
          const writes: string[] = [], errors: string[] = [], unexpected: string[] = [];
          const reads: Record<string, number> = {};
          await context.route("**/*", async route => {
            const request = route.request(), url = new URL(request.url());
            if (url.origin !== base) {
              if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
              return route.abort();
            }
            if (!url.pathname.startsWith("/api/")) return route.continue();
            const path = url.pathname.replace("/api/v1", "");
            let data: unknown;
            if (request.method() !== "GET") writes.push(path);
            else reads[path] = (reads[path] ?? 0) + 1;
            if (path === "/me") data = user;
            else if (path === "/me/preferences" && request.method() === "PATCH") {
              user = { ...user, ...request.postDataJSON() }; data = user;
            } else if (request.method() === "GET" && path === "/courses/" + courseId) data = course;
            else if (request.method() === "GET" && path === "/courses") data = [course];
            else if (request.method() === "GET" && path === "/enrollments") data = [enrollment];
            else if (request.method() === "GET" && path === "/courses/" + courseId + "/placement/preparation")
              data = { attempt: null, preview: { id: "a".repeat(64), courseId, retakeOf: null,
                questionCount: 18, durationSeconds: 1800, timingPolicyRevision: "fixture-v1" } };
            else if (request.method() === "GET" && path === "/courses/" + courseId + "/curriculum-upgrade") data = null;
            else if (request.method() === "GET" && path === "/review") data = [];
            else {
              unexpected.push(request.method() + " " + path);
              return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
            }
            return route.fulfill({ json: { data } });
          });
          const page = await context.newPage();
          page.setDefaultTimeout(7000);
          page.on("pageerror", error => errors.push(error.message));
          try {
            const t = translator(locale), copy = assessmentCopy(locale);
            await page.goto(base + "/#courses/" + courseId);
            for (const mode of ["basic", "cinematic"] as const) {
              if (mode === "cinematic")
                await page.locator("[data-presentation-picker]").first().selectOption(mode);
              await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
              await expect(page.locator(".lesson-row")).toHaveCount(20);
              assert.ok(await page.locator(".lesson-row").evaluateAll((nodes, blocked) =>
                nodes.every(node => (node as HTMLButtonElement).disabled === blocked), !placed),
                "Lesson access must reflect the course placement gate");
              const entry = page.locator(".placement-card").getByRole("button", { name: t("placement"), exact: true });
              await expect(entry).toBeVisible(); await expect(entry).toBeEnabled();
              await entry.click();
              await expect(page).toHaveURL(new RegExp("#placement/" + courseId + "$"));
              const preparation = page.locator(".placement-preparation");
              await expect(preparation).toBeVisible();
              await expect(preparation.locator("p").nth(0)).toHaveText(copy.questions + ": 18");
              await expect(preparation.locator("p").nth(1)).toHaveText(copy.duration + ": 30 " + copy.minutes);
              await expect(page.getByRole("heading", { name: title[locale], exact: true })).toBeVisible();
              await expect(preparation.getByRole("button", { name: copy.start, exact: true })).toBeEnabled();
              if (locale === "vi" && language === "en" && width === 375 && !placed)
                await page.screenshot({ path: resolve(out, "placement-" + mode + ".png"), fullPage: true });
              if (mode === "basic") await page.getByRole("button", { name: t("backCourse"), exact: true }).click();
            }
            const preparation = await page.locator(".placement-preparation").elementHandle();
            await page.locator("[data-presentation-picker]").first().selectOption("basic");
            await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "basic");
            assert.ok(await preparation!.evaluate(node => node.isConnected), "Mode switch must preserve preparation DOM");
            await expect(page).toHaveURL(new RegExp("#placement/" + courseId + "$"));
            await page.reload();
            await expect(page.locator(".placement-preparation")).toBeVisible();
            await expect(page.locator(".placement-preparation p").nth(0)).toHaveText(copy.questions + ": 18");
            await expect(page.locator(".placement-preparation p").nth(1)).toHaveText(copy.duration + ": 30 " + copy.minutes);
            await expect(page.locator(".placement-preparation").getByRole("button", { name: copy.start, exact: true })).toBeEnabled();
            assert.deepEqual(writes, ["/me/preferences", "/me/preferences"]);
            assert.deepEqual(errors, []); assert.deepEqual(unexpected, []);
            results.push({ locale, language, width, placed, passed: true, reads, writes,
              bothPresentationsReachPreparation: true, preparationRetainedAndReloaded: true, attemptIssueCalls: 0,
              lessonCount: 20, accessState: course.access!.state, lessonGatePreserved: true });
          } catch (error) {
            results.push({ locale, language, width, placed, passed: false, error: String(error), reads, writes, errors, unexpected });
          } finally {
            await context.close();
            writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
          }
        }
} finally { await browser.close(); }
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, 24);
assert.ok(results.every(row => row.passed));
