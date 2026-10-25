import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const repo = process.cwd(),
  require = createRequire(repo + "/package.json");
const { chromium, expect } = require("@playwright/test");
const out = resolve(process.argv[2] ?? ".data/assessment-layout-parity");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--disable-gpu"],
  }),
  results = [];
try {
  for (const locale of ["vi", "en", "zh"]) {
    const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    let user = {
      id: "a0480000-0000-4000-8000-000000000001",
      name: "Layout fixture",
      email: "layout@example.invalid",
      role: "learner",
      uiLocale: locale,
      timezone: "Asia/Saigon",
      themeMode: "light",
      presentationMode: "basic",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
    };
    const courseId = "layout-course",
      attemptId = "a0480000-0000-4000-8000-000000000003",
      sample = {
        vi: "Tiếp tục đi thẳng qua ngân hàng rồi rẽ trái ở ngã tư tiếp theo. ",
        en: "Continue straight past the bank, then turn left at the next crossing. ",
        zh: "经过银行继续直走，然后在下一个路口左转。",
      }[locale];
    const attempt = {
      id: attemptId,
      scope: "course-checkpoint",
      mode: "exam",
      state: "open",
      courseId,
      language: locale === "zh" ? "zh" : "en",
      expiresAt: new Date(Date.now() + 600000).toISOString(),
      checkpoint: { releaseId: "layout-release" },
      questions: [
        {
          id: "q1",
          type: "choice",
          skill: "reading",
          passageId: "p1",
          prompt: sample.repeat(3),
          options: [
            sample.repeat(2),
            sample.repeat(3),
            sample,
            locale === "zh" ? "汉".repeat(80) : "longword".repeat(20),
          ],
        },
      ],
      passages: [{ id: "p1", kind: "reading", text: sample.repeat(12) }],
    };
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await context.route(
      /^https?:\/\/(?!localhost[:/]|127\.0\.0\.1[:/])/,
      (route) => route.abort(),
    );
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith("webgl")
          ? null
          : original.call(this, type, ...args);
      };
    });
    await context.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname.replace(
          "/api/v1",
          "",
        ),
        body =
          route.request().method() === "GET"
            ? null
            : route.request().postDataJSON();
      let data;
      if (path === "/me/preferences") {
        user = { ...user, ...body };
        data = user;
      } else if (path === "/me") data = user;
      else if (path === "/courses/" + courseId)
        data = {
          id: courseId,
          language: attempt.language,
          title: { en: sample, vi: sample, zh: sample },
          level: 1,
        };
      else if (path.endsWith("/checkpoint/eligibility"))
        data = {
          courseId,
          releaseId: "layout-release",
          eligible: true,
          blockers: [],
          preview: null,
        };
      else if (path.endsWith("/skill-profile"))
        data = { history: [], formal: null, assisted: null };
      else if (path === "/attempts/active") data = attempt;
      else if (path === "/time")
        data = { serverTime: new Date().toISOString() };
      else if (path === "/enrollments" || path === "/courses") data = [];
      else if (path.endsWith("/observation-session"))
        data = {
          resourceId: attemptId,
          sessionEpoch: body.sessionEpoch,
          storedEvents: 0,
        };
      else if (path.endsWith("/observations"))
        data = {
          sessionEpoch: body.sessionEpoch,
          acknowledged: body.events.map((e) => e.sequence),
        };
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
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://127.0.0.1:5189") +
          "/#checkpoint/" +
          courseId,
      );
      await expect(page.locator(".answer-options button")).toHaveCount(4);
      for (const width of [320, 375, 768, 1280, 1920])
        for (const fontPercent of [100, 200])
          for (const mode of ["basic", "cinematic"]) {
            await page.setViewportSize({ width, height: 900 });
            await page.evaluate(
              (value) =>
                (document.documentElement.style.fontSize = value + "%"),
              fontPercent,
            );
            await page
              .locator("[data-presentation-picker]")
              .first()
              .selectOption(mode);
            await expect(page.locator("html")).toHaveAttribute(
              "data-presentation-mode",
              mode,
            );
            await page.evaluate(
              () =>
                new Promise((resolve) =>
                  requestAnimationFrame(() => requestAnimationFrame(resolve)),
                ),
            );
            const measurement = await page.evaluate(() => {
              const failures = [];
              if (document.documentElement.scrollWidth > innerWidth + 1)
                failures.push({
                  kind: "document-overflow",
                  width: document.documentElement.scrollWidth,
                  limit: innerWidth,
                });
              for (const node of document.querySelectorAll(
                ".assessment-workspace .attempt-card,.assessment-workspace fieldset,.assessment-workspace button,.assessment-workspace legend",
              )) {
                const rect = node.getBoundingClientRect();
                if (!rect.width || !rect.height) continue;
                if (rect.left < -1 || rect.right > innerWidth + 1)
                  failures.push({
                    kind: "outside-viewport",
                    tag: node.tagName,
                    class: node.className,
                    left: rect.left,
                    right: rect.right,
                  });
                if (node.scrollWidth > node.clientWidth + 2)
                  failures.push({
                    kind: "content-overflow",
                    tag: node.tagName,
                    class: node.className,
                    width: node.scrollWidth,
                    limit: node.clientWidth,
                  });
              }
              for (const node of document.querySelectorAll(
                ".presentation-picker select",
              )) {
                if (!node.getBoundingClientRect().height) continue;
                const style = getComputedStyle(node),
                  available =
                    node.clientHeight -
                    parseFloat(style.paddingTop) -
                    parseFloat(style.paddingBottom),
                  fontSize = parseFloat(style.fontSize);
                if (available + 1 < fontSize)
                  failures.push({
                    kind: "picker-text-clipped",
                    available,
                    fontSize,
                    paddingTop: style.paddingTop,
                    paddingBottom: style.paddingBottom,
                  });
              }
              return {
                rootFont: getComputedStyle(document.documentElement).fontSize,
                failures,
              };
            });
            const result = {
              locale,
              width,
              fontPercent,
              mode,
              ...measurement,
              passed: measurement.failures.length === 0 && errors.length === 0,
            };
            results.push(result);
            if (
              (!result.passed &&
                results.filter((r) => !r.passed).length <= 3) ||
              (locale === "vi" &&
                width === 320 &&
                fontPercent === 200 &&
                mode === "basic") ||
              (locale === "en" &&
                width === 1920 &&
                fontPercent === 200 &&
                mode === "cinematic")
            )
              await page.screenshot({
                path: resolve(
                  out,
                  `${locale}-${width}-${fontPercent}-${mode}.png`,
                ),
                fullPage: true,
              });
          }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
const failed = results.filter((r) => !r.passed);
console.log(
  JSON.stringify(
    {
      cases: results.length,
      passed: results.length - failed.length,
      failed: failed.length,
      firstFailures: failed.slice(0, 4),
    },
    null,
    2,
  ),
);
assert.equal(results.length, 60);
assert.equal(failed.length, 0);
