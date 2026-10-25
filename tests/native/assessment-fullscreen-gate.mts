import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/assessment-fullscreen-gate");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--disable-gpu"],
  }),
  results: any[] = [];
const cases: { kind: string; mode: string; clockFailure?: boolean }[] = [
  { kind: "checkpoint", mode: "exam" },
  { kind: "lesson", mode: "exam" },
  { kind: "ranked", mode: "exam" },
  { kind: "placement", mode: "placement" },
  { kind: "checkpoint", mode: "practice" },
  { kind: "lesson", mode: "practice" },
  { kind: "lesson", mode: "practice", clockFailure: true },
];
try {
  for (const item of cases) {
    const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    const id = "a0490000-0000-4000-8000-000000000003",
      user = {
        id: "a0490000-0000-4000-8000-000000000001",
        name: "Gate fixture",
        email: "gate@example.invalid",
        role: "learner",
        uiLocale: "en",
        timezone: "Asia/Saigon",
        themeMode: "light",
        presentationMode: "basic",
        ageAssurance: "unverified",
        dateOfBirth: "2000-01-01",
      },
      formal = item.mode !== "practice";
    const lesson = {
      id: "gate-lesson",
      courseId: "gate-course",
      title: { en: "Gate fixture", vi: "Kiểm thử", zh: "测试" },
      skill: "reading",
      level: 1,
      minutes: 5,
      position: 1,
      version: 1,
      text: "Fixture.",
      explanation: { en: "Fixture.", vi: "Kiểm thử.", zh: "测试。" },
      vocabulary: [],
      questions: [],
      audioLocale: "en",
    };
    const attempt = {
      id,
      lessonId: lesson.id,
      courseId: lesson.courseId,
      scope: item.kind === "checkpoint" ? "course-checkpoint" : "lesson",
      mode: item.mode,
      language: "en",
      state: "open",
      expiresAt: new Date(Date.now() + 600000).toISOString(),
      checkpoint: { releaseId: "gate-release" },
      questions: [
        { id: "q1", prompt: "Gate answer", type: "typing", skill: "typing" },
      ],
      passages: [],
    };
    const match = {
      id,
      state: "active",
      mode: "ranked",
      language: "en",
      deadline: attempt.expiresAt,
      questions: attempt.questions,
      partnerId: "a0490000-0000-4000-8000-000000000002",
      yourSubmitted: false,
      media: { available: false },
    };
    let release!: () => void;
    const leaseGate = new Promise<void>((done) => {
      release = done;
    });
    let claims = 0,
      timeRequests = 0,
      submits = 0;
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await context.route("**/audio/manifest.json", (route) =>
      route.fulfill({ status: 503, body: "Fixture audio disabled" }),
    );
    await context.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace(
          "/api/v1",
          "",
        ),
        method = route.request().method();
      let data: any;
      if (path === "/me") data = user;
      else if (path === "/lessons/" + lesson.id) data = lesson;
      else if (path === "/courses/" + lesson.courseId)
        data = {
          id: lesson.courseId,
          title: lesson.title,
          language: "en",
          level: 1,
        };
      else if (path.endsWith("/placement/preparation"))
        data = { preview: null, attempt };
      else if (path.endsWith("/checkpoint/eligibility"))
        data = {
          courseId: lesson.courseId,
          releaseId: "gate-release",
          eligible: true,
          blockers: [],
          preview: null,
        };
      else if (path.endsWith("/skill-profile"))
        data = { history: [], formal: null, assisted: null };
      else if (path === "/attempts/active") data = attempt;
      else if (path === "/matchmaking") data = { ticket: null, match };
      else if (path === "/matches/" + id) data = match;
      else if (path.endsWith("/messages")) data = [];
      else if (path === "/time") {
        timeRequests++;
        if (item.clockFailure)
          return route.fulfill({
            status: 503,
            json: {
              error: {
                code: "CONNECTION_FAILED",
                message: "Clock fixture unavailable",
              },
            },
          });
        data = { serverTime: new Date().toISOString() };
      } else if (path === "/enrollments" || path === "/courses") data = [];
      else if (path.endsWith("/observation-session")) {
        claims++;
        const body = route.request().postDataJSON();
        await leaseGate;
        data = {
          resourceId: id,
          sessionEpoch: body.sessionEpoch,
          storedEvents: 0,
        };
      } else if (path.endsWith("/observations")) {
        const body = route.request().postDataJSON();
        data = {
          sessionEpoch: body.sessionEpoch,
          acknowledged: body.events.map((e: any) => e.sequence),
        };
      } else if (path.endsWith("/answers")) {
        const body = route.request().postDataJSON();
        data = { answers: body.answers, revision: body.expectedRevision + 1 };
      } else if (path.endsWith("/submit") && method === "POST") {
        submits++;
        return route.fulfill({
          status: 503,
          json: {
            error: {
              code: "CONNECTION_FAILED",
              message: "Grading outside this fixture scope",
            },
          },
        });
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
      const route =
        item.kind === "checkpoint"
          ? "checkpoint/" + lesson.courseId
          : item.kind === "placement"
            ? "placement/" + lesson.courseId
            : item.kind === "ranked"
              ? "practice"
              : "lesson/" + lesson.id;
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://localhost:5173") +
          "/#" +
          route,
      );
      const input = page.locator(
          '.attempt-card input[aria-label="Gate answer"]',
        ),
        form = page.locator(".attempt-card"),
        submit = form.locator("button.primary"),
        timer = page.locator(
          ".assessment-timer strong,.attempt-heading .badge",
        );
      await expect(input).toHaveCount(1);
      if (item.clockFailure)
        await expect(form.getByRole("alert")).toBeVisible();
      else await expect(timer).toHaveText(/^\d+:\d{2}$/);
      assert.equal(timeRequests, 1);
      if (formal) {
        await expect(input).toBeDisabled();
        await expect(submit).toBeDisabled();
        const beforeStart = await timer.innerText();
        await form.evaluate((el) =>
          el.dispatchEvent(
            new Event("submit", { bubbles: true, cancelable: true }),
          ),
        );
        await expect(timer).not.toHaveText(beforeStart);
        assert.equal(submits, 0);
        await page.locator(".exam-fullscreen-notice button").click();
        await expect
          .poll(() =>
            page.evaluate(
              () => document.fullscreenElement === document.documentElement,
            ),
          )
          .toBe(true);
        if (item.kind === "placement") {
          await expect(input).toBeDisabled();
          await expect(submit).toBeDisabled();
        } else {
          await expect(input).toBeEnabled();
          await expect(submit).toBeEnabled();
        }
        release();
        await expect(input).toBeEnabled();
        await expect(submit).toBeEnabled();
        await input.fill("Preserved answer");
        await page.evaluate(() => document.exitFullscreen());
        await expect(input).toBeDisabled();
        await expect(submit).toBeDisabled();
        await expect(input).toHaveValue("Preserved answer");
        const afterExit = await timer.innerText();
        await form.evaluate((el) =>
          el.dispatchEvent(
            new Event("submit", { bubbles: true, cancelable: true }),
          ),
        );
        await expect(timer).not.toHaveText(afterExit);
        assert.equal(submits, 0);
        await page.locator(".exam-fullscreen-notice button").click();
        await expect(input).toBeEnabled();
        await expect(input).toHaveValue("Preserved answer");
        assert.equal(timeRequests, 1);
      } else {
        await expect(input).toBeEnabled();
        await expect(submit).toBeEnabled();
        await expect(page.locator(".exam-fullscreen-notice")).toHaveCount(0);
        assert.equal(claims, 0);
      }
      assert.deepEqual(errors, []);
      results.push({
        ...item,
        passed: true,
        realHeadlessFullscreen: formal,
        physicalF11: false,
        timeRequests,
        submits,
      });
    } catch (error) {
      results.push({
        ...item,
        passed: false,
        error: String(error),
        errors,
        timeRequests,
        claims,
        submits,
      });
    } finally {
      release();
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length === cases.length && results.every((r) => r.passed));
