import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import type { SpeakingFeedback } from "../../packages/contracts/speaking-feedback.js";
import { unitCopy } from "../../apps/web/src/unit-copy.js";

const base = process.env.SPEAKING_HISTORY_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const guard = await (await fetch(base + "/__fixture_guard")).json();
assert.equal(guard.fixtureOnly, true); assert.equal(guard.upstreamProxy, false);
const scenarios = ["empty", "populated", "capped"].filter(value =>
  !process.env.SPEAKING_HISTORY_CASE || value === process.env.SPEAKING_HISTORY_CASE);
assert.ok(scenarios.length > 0);
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const emptyCopy = {
  en: "No matching items in these recent records.",
  vi: "Không có mục phù hợp trong các bản ghi gần đây này.",
  zh: "这些近期记录中暂无匹配项。",
};
const recentCopy = {
  en: "Each list shows up to 50 recently saved items. Open the lesson to see your text and work on older lesson versions.",
  vi: "Mỗi danh sách hiển thị tối đa 50 mục lưu gần đây. Mở bài học để xem nội dung của mình và bài luyện ở phiên bản bài học cũ.",
  zh: "每个列表显示最多50条最近保存记录。打开课时可查看自己的文字及旧课时版本练习。",
};
const filterCopy = { en: "Learning language", vi: "Ngôn ngữ học", zh: "学习语言" };
const retryCopy = { en: "Retry", vi: "Thử lại", zh: "重试" };
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
const results: Record<string, unknown>[] = [];
try {
  for (const scenario of scenarios)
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
        let user = { id: "a0690000-0000-4000-8000-000000000001", name: "Speaking history fixture",
          email: "speaking-history@example.invalid", role: "learner", uiLocale: locale,
          timezone: "Asia/Saigon", themeMode: "light", presentationMode: "basic",
          ageAssurance: "unverified", dateOfBirth: "2000-01-01" };
        const records = ["en", "zh"].map<SpeakingFeedback>((language, index) => ({
          requestId: "fixture-speaking-" + language, clipId: "fixture-clip-" + language,
          lessonId: "fixture-lesson-" + language, lessonVersion: index + 1, taskId: "fixture-task",
          language, transcript: language === "en" ? "I am a student." : "我是学生。",
          engine: "owned-history-fixture", durationSeconds: 3, createdAt: "2026-10-25T08:00:00.000Z",
          mode: "free", sample: null, comparison: null,
          feedback: { engine: "checks-v1", inputRevision: index + 2, textHash: "1".repeat(64),
            createdAt: "2026-10-25T08:00:00.000Z", issues: [], focus: [], rubric: [],
            model: language === "en" ? "I am a student." : "我是学生。",
            observed: [{ code: "fixture-observation", message: {
              vi: "Ghi nhận mẫu " + language, en: "Fixture observation " + language, zh: "示例观察 " + language,
            } }],
          },
        }));
        const capped = Array.from({ length: 50 }, (_, index) => ({
          ...records[index % 2]!, requestId: "fixture-cap-" + index, clipId: "fixture-cap-clip-" + index,
        }));
        let release!: () => void, requested = false, first = true;
        const gate = new Promise<void>(done => { release = done; });
        let phase = scenario === "capped" ? "capped" : scenario === "empty" ? "empty" : "both", speakingReads = 0;
        const unexpected: string[] = [], errors: string[] = [], writes: string[] = [];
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
          if (path === "/me") data = user;
          else if (path === "/me/preferences" && request.method() === "PATCH") {
            user = { ...user, ...request.postDataJSON() }; data = user;
          } else if (request.method() === "GET" && ["/history", "/work/history"].includes(path)) data = [];
          else if (path === "/tutor/speaking/history" && request.method() === "GET") {
            speakingReads++;
            if (first) { first = false; requested = true; await gate; }
            if (phase === "failed") {
              phase = "english";
              return route.fulfill({ status: 503, json: { error: { code: "SERVICE_UNAVAILABLE", message: "Fixture unavailable" } } });
            }
            data = phase === "capped" ? capped : phase === "capped49" ? capped.slice(0, 49)
              : phase === "empty" ? [] : phase === "english" ? records.slice(0, 1) : records;
          } else {
            unexpected.push(request.method() + " " + path);
            return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
          }
          return route.fulfill({ json: { data } });
        });
        const page = await context.newPage();
        page.setDefaultTimeout(7000);
        page.on("pageerror", error => errors.push(error.message));
        try {
          await page.goto(base + "/#history");
          const section = page.getByRole("region", { name: unitCopy(locale).speaking, exact: true });
          const filter = page.getByRole("combobox", { name: filterCopy[locale], exact: true });
          await expect.poll(() => requested).toBe(true);
          await expect(section.getByRole("status")).toBeVisible();
          assert.equal(await section.locator(".empty").count(), 0, "No empty message while loading");
          release();
          await expect(section.getByRole("status")).toHaveCount(0);
          if (scenario === "capped") {
            await expect(section.locator("article")).toHaveCount(50);
            const notice = page.getByRole("alert").filter({ hasText: recentCopy[locale] });
            if (locale === "vi" && width === 1280)
              await page.screenshot({ path: resolve(out, "speaking-capped-1280.png") });
            assert.equal(await notice.count(), 1, "Speaking-only capped history needs the recent50 warning");
            for (const mode of ["cinematic", "basic"]) {
              await page.locator("[data-presentation-picker]").first().selectOption(mode);
              await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
              await expect(notice).toHaveCount(1);
              await expect(section.locator("article")).toHaveCount(50);
            }
            phase = "capped49"; await page.reload();
            await expect(section.locator("article")).toHaveCount(49);
            assert.equal(await notice.count(), 0, "Below the history cap no truncation warning is implied");
            assert.deepEqual(writes, ["/me/preferences", "/me/preferences"]);
            assert.deepEqual(unexpected, []); assert.deepEqual(errors, []);
            results.push({ scenario, locale, width, passed: true, speakingReads,
              speakingOnlyCapNotice: true, belowCapNoticeAbsent: true, bothModes: true, aiGenerationCalls: 0 });
            continue;
          }
          if (scenario === "populated") {
            await expect(section.locator("article")).toHaveCount(2);
            assert.equal(await section.locator(".empty").count(), 0);
            await filter.selectOption("zh");
            const article = section.locator("article"), details = article.locator(":scope > details");
            await expect(article).toHaveCount(1);
            await expect(article.locator(".target-text").first()).toHaveText(records[1]!.transcript);
            await details.locator(":scope > summary").click();
            await expect(details).toHaveAttribute("open", "");
            await expect(details).toContainText(records[1]!.feedback.observed[0]!.message[locale]!);
            const node = await article.elementHandle();
            const before = speakingReads;
            for (const mode of ["cinematic", "basic"]) {
              await page.locator("[data-presentation-picker]").first().selectOption(mode);
              await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
              await expect(filter).toHaveValue("zh");
              await expect(details).toHaveAttribute("open", "");
              await expect(details).toContainText(records[1]!.feedback.observed[0]!.message[locale]!);
              assert.ok(await node!.evaluate(node => node.isConnected));
              assert.equal(speakingReads, before);
            }
            if (locale === "vi" && width === 375)
              await page.screenshot({ path: resolve(out, "feedback-375.png"), fullPage: true });
            phase = "failed";
            await page.reload();
            await expect(section.getByRole("alert")).toBeVisible();
            assert.equal(await section.locator(".empty").count(), 0, "No empty message instead of API error");
            await section.getByRole("button", { name: retryCopy[locale], exact: true }).click();
            await expect(section.getByRole("alert")).toHaveCount(0);
            await expect(section.locator("article")).toHaveCount(1);
            await expect(section.locator("article .target-text").first()).toHaveText(records[0]!.transcript);
            await filter.selectOption("zh");
            await expect(section.locator("article")).toHaveCount(0);
          }
          assert.equal(await section.locator(".empty").count(), 1,
            scenario === "empty" ? "Loaded empty speaking history needs a visible empty state" : "Empty speaking-language filter needs a visible empty state");
          await expect(section.locator(".empty")).toHaveText(emptyCopy[locale]);
          if (locale === "vi" && width === 375)
            await page.screenshot({ path: resolve(out, scenario + "-375.png"), fullPage: true });
          assert.deepEqual(writes, scenario === "empty" ? [] : ["/me/preferences", "/me/preferences"]);
          assert.deepEqual(unexpected, []);
          assert.deepEqual(errors, []);
          results.push({ scenario, locale, width, passed: true, speakingReads,
            emptyMessageLocalized: true, loadingErrorExcluded: true,
            populatedFeedbackAndModes: scenario === "populated", aiGenerationCalls: 0 });
        } catch (error) {
          results.push({ scenario, locale, width, passed: false, error: String(error), speakingReads, writes, unexpected, errors });
        } finally {
          release(); await context.close();
          writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
        }
      }
} finally { await browser.close(); }
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, scenarios.length * 3 * 2);
assert.ok(results.every(row => row.passed));
