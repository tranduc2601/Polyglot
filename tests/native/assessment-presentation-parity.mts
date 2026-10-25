import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
const out = resolve(process.argv[2] ?? ".data/assessment-presentation-parity");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const results: any[] = [];
try {
  for (const locale of ["en", "zh"]) {
    const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    const started = performance.now(),
      serverStart = Date.now(),
      courseId = "parity-course",
      attemptId = "a0460000-0000-4000-8000-000000000003";
    let user = {
      id: "a0460000-0000-4000-8000-000000000001",
      name: "Assessment fixture",
      email: "exam@example.invalid",
      role: "learner",
      uiLocale: locale,
      timezone: "Asia/Saigon",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
      themeMode: "light",
      presentationMode: "basic",
    };
    let savedAnswers: Record<string, string> = {},
      answerRevision = 0,
      recoveries = 0,
      timeRequests = 0;
    const writes: { path: string; body: any }[] = [],
      errors: string[] = [],
      epochs = new Set<string>();
    const events: any[] = [],
      tutorRequests: string[] = [];
    const attempt = {
      id: attemptId,
      courseId,
      scope: "course-checkpoint",
      mode: "exam",
      language: locale === "zh" ? "zh" : "en",
      state: "open",
      expiresAt: new Date(serverStart + 180000).toISOString(),
      checkpoint: { releaseId: "release-fixture", blueprintVersion: "fixture" },
      questions: [
        {
          id: "q1",
          prompt: "Assessment draft",
          type: "typing",
          skill: "typing",
        },
        {
          id: "q2",
          prompt: "Assessment choice",
          type: "choice",
          skill: "reading",
          options: ["alpha", "beta"],
        },
      ],
      passages: [],
    };
    page.on("pageerror", (error) => errors.push(String(error)));
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: any[]
      ) {
        return type.startsWith("webgl")
          ? null
          : (original as any).call(this, type, ...args);
      } as typeof original;
    });
    await context.route("**/audio/manifest.json", (route) =>
      route.fulfill({ status: 503, body: "State-only fixture" }),
    );
    await context.route("**/api/v1/**", (route) => {
      const url = new URL(route.request().url()),
        path = url.pathname.replace("/api/v1", ""),
        method = route.request().method();
      if (path.startsWith("/tutor")) tutorRequests.push(method + " " + path);
      const body = method === "GET" ? null : route.request().postDataJSON();
      if (method !== "GET") writes.push({ path, body });
      let data: any;
      if (path === "/me/preferences") {
        user = { ...user, ...body };
        data = user;
      } else if (path === "/me") data = user;
      else if (path === "/courses/" + courseId)
        data = {
          id: courseId,
          language: attempt.language,
          title: { en: "Assessment fixture", vi: "Kiểm thử", zh: "考试测试" },
          level: 1,
        };
      else if (path.endsWith("/checkpoint/eligibility"))
        data = {
          courseId,
          releaseId: "release-fixture",
          eligible: true,
          blockers: [],
          preview: null,
        };
      else if (path.endsWith("/skill-profile"))
        data = { history: [], formal: null, assisted: null };
      else if (path === "/attempts/active") {
        if (url.searchParams.get("scope") === "course-checkpoint") {
          recoveries++;
          data = { ...attempt, savedAnswers, answerRevision };
        } else data = null;
      } else if (path === "/time") {
        timeRequests++;
        data = {
          serverTime: new Date(
            serverStart + performance.now() - started,
          ).toISOString(),
        };
      } else if (path === "/enrollments" || path === "/courses") data = [];
      else if (path === `/attempts/${attemptId}/answers`) {
        assert.equal(body.expectedRevision, answerRevision);
        savedAnswers = body.answers;
        answerRevision++;
        data = { answers: savedAnswers, revision: answerRevision };
      } else if (path === `/attempts/${attemptId}/observation-session`) {
        epochs.add(body.sessionEpoch);
        data = {
          resourceId: attemptId,
          sessionEpoch: body.sessionEpoch,
          storedEvents: events.filter((e) => e.epoch === body.sessionEpoch)
            .length,
        };
      } else if (path === `/attempts/${attemptId}/observations`) {
        for (const event of body.events)
          if (
            !events.some(
              (e) =>
                e.epoch === body.sessionEpoch && e.sequence === event.sequence,
            )
          )
            events.push({ ...event, epoch: body.sessionEpoch });
        data = {
          sessionEpoch: body.sessionEpoch,
          acknowledged: body.events.map((e: any) => e.sequence),
        };
      } else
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
      const input = page.locator(
        '.assessment-workspace input[aria-label="Assessment draft"]',
      );
      await expect(input).toBeDisabled();
      await page.locator(".exam-fullscreen-notice button").click();
      await expect(input).toBeEnabled();
      const timer = page.locator(".assessment-timer strong");
      await expect(timer).toHaveText(/^[0-2]:\d{2}$/);
      const seconds = async () => {
        const [m, s] = (await timer.innerText()).split(":").map(Number);
        return m! * 60 + s!;
      };
      const initial = await seconds();
      assert.ok(initial > 160 && initial <= 180);
      const value =
        locale === "zh" ? "学习中文" : "Unsubmitted assessment answer";
      await input.fill(value);
      await expect.poll(() => savedAnswers.q1).toBe(value);
      await input.evaluate((el) => {
        (window as any).__assessmentInput = el;
      });
      const epochBefore = [...epochs];
      assert.equal(epochBefore.length, 1);
      await page.evaluate(() => {
        Date.now = () => 1;
      });
      for (const mode of ["cinematic", "basic"]) {
        await page
          .locator("[data-presentation-picker]")
          .first()
          .selectOption(mode);
        await expect(page.locator("html")).toHaveAttribute(
          "data-presentation-mode",
          mode,
        );
        await expect(input).toHaveValue(value);
        assert.ok(
          await input.evaluate(
            (el) => el === (window as any).__assessmentInput,
          ),
        );
        await expect(
          page.locator('.question-navigation [aria-current="step"]'),
        ).toHaveText("1");
        const bubble = page.locator(".assistant-bubble").last();
        await bubble.focus();
        await page.keyboard.press("Enter");
        const panel = page.locator(".assistant-panel");
        await expect(panel).toBeVisible();
        await expect(panel.locator("textarea")).toHaveCount(0);
        await expect(panel.locator("header button")).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(panel).toHaveCount(0);
        await expect(bubble).toBeFocused();
      }
      await expect.poll(seconds).toBeLessThan(initial);
      assert.equal(recoveries, 1);
      assert.equal(timeRequests, 1);
      assert.deepEqual([...epochs], epochBefore);
      const beforeReload = await seconds();
      assert.ok(
        beforeReload <= initial && beforeReload > initial - 20,
        "Changing Date.now must not extend or expire server deadline",
      );
      await page.locator(".question-navigation button").nth(1).click();
      await page.locator(".answer-options button").nth(1).click();
      await expect.poll(() => savedAnswers.q2).toBe("beta");
      const revision = answerRevision;
      await page.reload();
      await expect(page.locator(".assessment-workspace")).toBeVisible();
      const returnFullscreen = page.locator(".exam-fullscreen-notice button");
      if (await returnFullscreen.isVisible()) await returnFullscreen.click();
      await expect(input).toBeEnabled();
      await expect(input).toHaveValue(value);
      await expect(timer).toHaveText(/^[0-2]:\d{2}$/);
      assert.ok(
        (await seconds()) <= beforeReload,
        "Reload must not renew the server expiry",
      );
      await page.locator(".question-navigation button").nth(1).click();
      await expect(
        page.locator(".answer-options button").nth(1),
      ).toHaveAttribute("aria-pressed", "true");
      assert.equal(recoveries, 2);
      assert.equal(timeRequests, 2);
      assert.equal(answerRevision, revision);
      assert.equal(
        epochs.size,
        2,
        "Reload creates a telemetry epoch, not a new assessment",
      );
      assert.ok(
        writes.every(
          (w) =>
            w.path === "/me/preferences" ||
            w.path === `/attempts/${attemptId}/answers` ||
            w.path === `/attempts/${attemptId}/observation-session` ||
            w.path === `/attempts/${attemptId}/observations`,
        ),
        "No create/submit/cancel/finish/tutor writes during presentation/reload",
      );
      assert.deepEqual(errors, []);
      assert.deepEqual(
        tutorRequests,
        [],
        "Formal assessments never fetch hint material",
      );
      results.push({
        locale,
        passed: true,
        recoveries,
        timeRequests,
        answerRevision,
        telemetryEpochs: epochs.size,
        initialSeconds: initial,
        beforeReloadSeconds: beforeReload,
        afterReloadSeconds: await seconds(),
        wallClockSkew: true,
        tutorRequests: tutorRequests.length,
        realHeadlessFullscreen: true,
        physicalF11: false,
      });
    } catch (error) {
      results.push({
        locale,
        passed: false,
        error: String(error),
        errors,
        recoveries,
        timeRequests,
        writes: writes.map((w) => w.path),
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
assert.ok(results.length === 2 && results.every((r) => r.passed));
