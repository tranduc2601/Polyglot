import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";

const base = process.env.ASSESSMENT_LAYOUT_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const scenarios = (["vi", "en", "zh"] as const).flatMap(locale =>
  (["en", "zh"] as const).flatMap(language => [320, 375, 768, 1280, 1920].flatMap(width =>
    [100, 200].map(textPercent => ({ locale, language, width, textPercent })))));
const selected = scenarios.filter(row => !process.env.ASSESSMENT_LAYOUT_CASE ||
  [row.locale, row.language, row.width, row.textPercent].join(":") === process.env.ASSESSMENT_LAYOUT_CASE);
assert.ok(selected.length > 0);
const out = resolve(process.argv[2]!); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
const results: Record<string, unknown>[] = [];
try {
  for (const scenario of selected) {
    const { locale, language, width, textPercent } = scenario;
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    await context.addInitScript(() => {
      localStorage.setItem("polyglot.presentation.active", "basic");
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: any[]) {
        return type.startsWith("webgl") ? null : (original as any).call(this, type, ...args);
      } as typeof original;
    });
    const courseId = "layout-course", attemptId = "a0740000-0000-4000-8000-000000000003";
    const options = language === "en"
      ? ["Turn right", "Continue straight past the bank", "Stop for lunch", "Turn left"]
      : ["向右转", "经过银行后继续直走，到小公园旁边再确认图书馆的入口。", "停下来吃午饭", "向左转"];
    const prompt = language === "en" ? "What should Sam do at the bank?" : "Sam 到银行后应该怎么走？";
    const passage = language === "en"
      ? "Sam asks a woman for help. Go straight along Market Street. Pass the bakery on your right. At the bank, turn left. The library is next to the small park, opposite the school."
      : "Sam 在公交车站找不到图书馆。他向一位女士问路。沿着市场街直走，经过右边的面包店。到银行后左转。图书馆在小公园旁边，学校对面。";
    const expiresAt = new Date(Date.now() + 1200000).toISOString();
    const attempt = { id: attemptId, courseId, scope: "course-checkpoint", mode: "exam", language,
      state: "open", expiresAt, checkpoint: { releaseId: "fixture-release", blueprintVersion: "fixture" },
      questions: [{ id: "q1", prompt, type: "choice", skill: "reading", passageId: "p1", options }],
      passages: [{ id: "p1", kind: "reading", text: passage, audioLocale: language }] };
    let user = { id: "a0740000-0000-4000-8000-000000000001", name: "Choice layout fixture",
      email: "choice@example.invalid", role: "learner", uiLocale: locale, timezone: "Asia/Saigon",
      themeMode: "light", presentationMode: "basic", ageAssurance: "unverified", dateOfBirth: "2000-01-01" };
    let savedAnswers: Record<string, string> = {}, answerRevision = 0, recoveries = 0;
    const writes: string[] = [], errors: string[] = [], unexpected: string[] = [];
    await context.route("**/*", async route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin !== base) {
        if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
        return route.abort();
      }
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const path = url.pathname.replace("/api/v1", ""), method = request.method();
      const body = method === "GET" ? null : request.postDataJSON();
      if (method !== "GET") writes.push(path);
      let data: unknown;
      if (path === "/me" && method === "GET") data = user;
      else if (path === "/me/preferences" && method === "PATCH") { user = { ...user, ...body }; data = user; }
      else if (path === "/courses/" + courseId && method === "GET")
        data = { id: courseId, language, title: { vi: "Kiểm tra", en: "Assessment", zh: "考试" }, level: "A1" };
      else if (path === "/courses/" + courseId + "/checkpoint/eligibility" && method === "GET")
        data = { courseId, releaseId: "fixture-release", eligible: true, blockers: [], preview: null };
      else if (path === "/courses/" + courseId + "/skill-profile" && method === "GET")
        data = { history: [], formal: null, assisted: null };
      else if (path === "/attempts/active" && method === "GET") {
        assert.equal(url.searchParams.get("scope"), "course-checkpoint");
        recoveries++; data = { ...attempt, savedAnswers, answerRevision };
      } else if (path === "/time" && method === "GET") data = { serverTime: new Date().toISOString() };
      else if (["/enrollments", "/courses"].includes(path) && method === "GET") data = [];
      else if (path === "/attempts/" + attemptId + "/answers") {
        assert.equal(body.expectedRevision, answerRevision);
        savedAnswers = body.answers; answerRevision++;
        data = { answers: savedAnswers, revision: answerRevision };
      } else if (path === "/attempts/" + attemptId + "/observation-session")
        data = { resourceId: attemptId, sessionEpoch: body.sessionEpoch, storedEvents: 0 };
      else if (path === "/attempts/" + attemptId + "/observations")
        data = { sessionEpoch: body.sessionEpoch, acknowledged: body.events.map((event: any) => event.sequence) };
      else {
        unexpected.push(method + " " + path);
        return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
      }
      return route.fulfill({ json: { data } });
    });
    const page = await context.newPage(); page.setDefaultTimeout(7000);
    page.on("pageerror", error => errors.push(error.message));
    const measurements: unknown[] = [];
    try {
      await page.goto(base + "/#checkpoint/" + courseId);
      if (textPercent === 200) await page.evaluate(() => {
        const root = document.documentElement;
        root.style.fontSize = parseFloat(getComputedStyle(root).fontSize) * 2 + "px";
      });
      const answers = page.locator(".answer-options button");
      await expect(answers).toHaveCount(4); await expect(answers.first()).toBeDisabled();
      await page.locator(".exam-fullscreen-notice button").click();
      await expect(answers.first()).toBeEnabled();
      assert.equal(await page.evaluate(() => innerWidth), width, "Fullscreen must preserve the configured viewport width");
      for (const mode of ["basic", "cinematic"] as const) {
        if (mode === "cinematic") await page.locator("[data-presentation-picker]").first().selectOption(mode);
        await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
        const boxes = await answers.evaluateAll(nodes => nodes.map(node => {
          const button = node.getBoundingClientRect(), labelNode = node.querySelector("span:last-child")!;
          const range = document.createRange(); range.selectNodeContents(labelNode);
          const label = range.getBoundingClientRect();
          const badge = node.querySelector(".choice-letter")!.getBoundingClientRect();
          return { left: button.left, right: button.right, top: button.top, bottom: button.bottom,
            labelLeft: label.left, labelRight: label.right, labelTop: label.top, labelBottom: label.bottom,
            badgeOffset: badge.left - button.left, height: button.height, labelHeight: label.height,
            whiteSpace: getComputedStyle(node).whiteSpace };
        }));
        const card = await page.locator(".attempt-card").boundingBox(), issues: string[] = [];
        assert.ok(card);
        for (const [index, box] of boxes.entries()) {
          if (box.labelLeft < box.left - 1 || box.labelRight > box.right + 1 ||
            box.labelTop < box.top - 1 || box.labelBottom > box.bottom + 1) issues.push("label:" + index);
          if (box.left < card.x - 1 || box.right > card.x + card.width + 1) issues.push("card:" + index);
        }
        if (Math.max(...boxes.map(box => box.badgeOffset)) - Math.min(...boxes.map(box => box.badgeOffset)) > 1)
          issues.push("choice-marker-alignment");
        measurements.push({ mode, issues, boxes });
        if (locale === "vi" && language === "en" && width === 1920 && textPercent === 100)
          await page.screenshot({ path: resolve(out, "assessment-" + mode + ".png"), fullPage: true });
        assert.deepEqual(issues, [], JSON.stringify(measurements));
        if (mode === "basic") {
          await answers.nth(1).click(); await expect.poll(() => savedAnswers.q1).toBe(options[1]);
        } else await expect(answers.nth(1)).toHaveAttribute("aria-pressed", "true");
      }
      assert.equal(recoveries, 1); assert.equal(answerRevision, 1);
      assert.ok(writes.every(path => ["/me/preferences", "/attempts/" + attemptId + "/answers",
        "/attempts/" + attemptId + "/observation-session", "/attempts/" + attemptId + "/observations"].includes(path)));
      assert.equal(writes.filter(path => path === "/me/preferences").length, 1);
      assert.deepEqual(errors, []); assert.deepEqual(unexpected, []);
      results.push({ ...scenario, passed: true, measurements, writes, recoveries, answerRevision,
        realHeadlessFullscreen: true, tutorCalls: 0 });
    } catch (error) {
      await page.screenshot({ path: resolve(out, "failure-" + [locale,language,width,textPercent].join("-") + ".png"), fullPage: true });
      const visiblePage = await page.locator("body").innerText();
      results.push({ ...scenario, passed: false, error: String(error), visiblePage, measurements, errors, unexpected, writes });
    } finally {
      await context.close(); writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
    }
  }
} finally { await browser.close(); }
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, selected.length); assert.ok(results.every(row => row.passed));
