import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/presentation-draft-parity");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--disable-gpu"],
  }),
  results: any[] = [];
const cases = [
  { name: "practice-en-desktop", locale: "en", width: 1280, feedback: false },
  { name: "practice-zh-mobile", locale: "zh", width: 375, feedback: false },
  { name: "feedback-vi-tablet", locale: "vi", width: 768, feedback: true },
];
try {
  for (const item of cases) {
    const context = await browser.newContext({
        viewport: { width: item.width, height: 900 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    let user = {
      id: "a0450000-0000-4000-8000-000000000001",
      name: "Parity fixture",
      email: "parity@example.invalid",
      role: "learner",
      uiLocale: item.locale,
      timezone: "Asia/Saigon",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
      themeMode: "light",
      presentationMode: "basic",
    };
    const now = new Date(),
      attempt = {
        id: "a0450000-0000-4000-8000-000000000003",
        lessonId: "parity-lesson",
        scope: "lesson",
        mode: "practice",
        language: item.locale === "zh" ? "zh" : "en",
        expiresAt: new Date(now.getTime() + 600000).toISOString(),
        state: "open",
        questions: [
          { id: "q1", prompt: "Draft answer", type: "typing", skill: "typing" },
          {
            id: "q2",
            prompt: "Choose",
            type: "choice",
            skill: "reading",
            options: ["alpha", "beta"],
          },
        ],
      };
    const lesson = {
      id: "parity-lesson",
      courseId: "parity-course",
      title: { en: "Parity lesson", vi: "Bài kiểm thử", zh: "测试课程" },
      skill: "reading",
      level: 1,
      minutes: 5,
      position: 1,
      version: 1,
      text: "A short fixture passage.",
      explanation: { en: "Fixture.", vi: "Kiểm thử.", zh: "测试。" },
      vocabulary: [],
      questions: attempt.questions,
      audioLocale: attempt.language,
    };
    const writes: { path: string; body: any }[] = [],
      errors: string[] = [];
    let lessonRecovery = 0,
      timeRequests = 0;
    page.on("pageerror", (error) => errors.push(error.stack ?? String(error)));
    await context.addInitScript((locale) => {
      localStorage.clear();
      localStorage.setItem("polyglot.locale", locale);
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: any[]
      ) {
        return type.startsWith("webgl")
          ? null
          : (original as any).call(this, type, ...args);
      } as typeof original;
    }, item.locale);
    await context.route("**/audio/manifest.json", (route) =>
      route.fulfill({
        status: 503,
        body: "Fixture audio unavailable; state-only check",
      }),
    );
    await context.route("**/api/v1/**", (route) => {
      const url = new URL(route.request().url()),
        path = url.pathname.replace("/api/v1", ""),
        method = route.request().method();
      if (method !== "GET")
        writes.push({ path, body: route.request().postDataJSON() });
      if (path === "/me/preferences")
        user = { ...user, ...route.request().postDataJSON() };
      let data: any;
      if (path === "/me" || path === "/me/preferences") data = user;
      else if (path === "/lessons/parity-lesson") data = lesson;
      else if (path === "/attempts/active") {
        if (url.searchParams.has("lessonId")) {
          lessonRecovery++;
          data = attempt;
        } else data = null;
      } else if (path === "/time") {
        timeRequests++;
        data = { serverTime: now.toISOString() };
      } else if (path === "/feedback") data = { items: [], nextCursor: null };
      else if (path === "/enrollments" || path === "/courses") data = [];
      else
        return route.fulfill({
          status: 404,
          json: {
            error: {
              code: "NOT_FOUND",
              message: "Unrelated fixture endpoint unavailable",
            },
          },
        });
      return route.fulfill({ json: { data } });
    });
    try {
      const hash = item.feedback ? "settings" : "lesson/parity-lesson";
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://localhost:5189") +
          "/#" +
          hash,
      );
      await page.locator(".app-shell").waitFor();
      const input = item.feedback
        ? page.locator(".product-feedback textarea")
        : page.locator('.attempt-card input[aria-label="Draft answer"]');
      await input.waitFor();
      const value = item.feedback
        ? "Góp ý kiểm thử — bản nháp chưa gửi."
        : item.locale === "zh"
          ? "学习中文"
          : "An unsent answer";
      await input.fill(value);
      await input.evaluate((el) => {
        (window as any).__parityInput = el;
      });
      if (!item.feedback) {
        await page.locator(".attempt-card button.answer").nth(1).click();
        await expect(
          page.locator(".attempt-card button.primary"),
        ).toBeEnabled();
        await input.dispatchEvent("compositionstart", { data: value });
        await expect(
          page.locator(".attempt-card button.primary"),
        ).toBeDisabled();
      }
      const writesBefore = writes.length;
      for (const mode of ["cinematic", "basic"]) {
        await page
          .locator("[data-presentation-picker]")
          .first()
          .selectOption(mode);
        await expect(page.locator("html")).toHaveAttribute(
          "data-presentation-mode",
          mode,
        );
        assert.equal(new URL(page.url()).hash, "#" + hash);
        await expect(input).toHaveValue(value);
        assert.ok(
          await input.evaluate((el) => el === (window as any).__parityInput),
          "Mode change must preserve input DOM identity",
        );
        if (!item.feedback) {
          await expect(
            page.locator(".attempt-card button.answer").nth(1),
          ).toHaveAttribute("aria-pressed", "true");
          await expect(
            page.locator(".attempt-card button.primary"),
          ).toBeDisabled();
        }
      }
      if (!item.feedback) {
        assert.equal(lessonRecovery, 1);
        assert.equal(timeRequests, 1);
        const draft = await page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
          "polyglot.draft." + user.id + ":" + attempt.id,
        );
        assert.deepEqual(draft, { q1: value, q2: "beta" });
        await input.dispatchEvent("compositionend", { data: value });
        await expect(
          page.locator(".attempt-card button.primary"),
        ).toBeEnabled();
      }
      assert.ok(
        writes
          .slice(writesBefore)
          .every((write) => write.path === "/me/preferences"),
        "Presentation change must not submit/create/cancel learning or feedback",
      );
      assert.deepEqual(errors, []);
      results.push({
        name: item.name,
        passed: true,
        lessonRecovery,
        timeRequests,
        preferenceWrites: writes.filter((w) => w.path === "/me/preferences")
          .length,
        simulatedComposition: !item.feedback,
      });
    } catch (error) {
      results.push({
        name: item.name,
        passed: false,
        error: String(error),
        errors,
        lessonRecovery,
        timeRequests,
      });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(
  results.length === cases.length && results.every((row) => row.passed),
);
