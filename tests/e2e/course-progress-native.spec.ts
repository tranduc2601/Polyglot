import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { courses, lessons } from "../../apps/learning/content.js";
import { learnerCopy } from "../../apps/web/src/learner-copy.js";
import { translator } from "../../apps/web/src/i18n.js";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires the owned native QA stack");

test("real completions advance only their course, survive locale changes and replay without extra credit", async ({
  page,
}) => {
  test.setTimeout(90000);
  const headers = { origin: process.env.E2E_BASE_URL! };
  const post = (path: string, data: unknown) =>
    page.request.post(`/api/v1${path}`, { headers, data });
  const registered = await post("/auth/register", {
    name: "Progress learner",
    email: `progress-${randomUUID()}@example.invalid`,
    password: "native-progress-test-password",
    uiLocale: "en",
    dateOfBirth: "2000-01-01",
  });
  expect(registered.status()).toBe(201);
  for (const courseId of ["en-a1", "en-b1", "zh-1"]) {
    expect(
      (await post("/enrollments", { courseId, goals: ["reading"] })).status(),
    ).toBe(201);
    const placement = await post("/placement", { courseId });
    expect(placement.status()).toBe(201);
    const issued = (await placement.json()).data;
    expect(
      (await post(`/attempts/${issued.id}/submit`, { answers: {} })).status(),
    ).toBe(200);
  }

  const expected = new Map([
    ["en-a1", ["en-a1-01"]],
    ["en-b1", []],
    ["zh-1", ["zh-1-01"]],
  ]);
  for (const lessonId of ["en-a1-01", "zh-1-01"]) {
    const source = lessons.find((lesson) => lesson.id === lessonId)!;
    await page.goto(`/#lesson/${lessonId}`);
    const started = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/v1/attempts") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Practice", exact: true }).click();
    const attempt = (await (await started).json()).data;
    const answers = Object.fromEntries(
      source.questions.map((question) => [question.id, question.answer]),
    );
    for (const question of source.questions) {
      if (question.type === "choice")
        await page
          .getByRole("group", { name: question.prompt })
          .getByRole("button", { name: question.answer, exact: true })
          .click();
      else
        await page
          .getByLabel(question.prompt, { exact: true })
          .fill(question.answer);
    }
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.locator(".result-card")).toContainText("100%");
    await page
      .locator(".result-card")
      .getByRole("button", { name: "Back to course", exact: true })
      .click();
    await expect(
      page.getByRole("progressbar", { name: "Course progress", exact: true }),
    ).toHaveAttribute("value", "1");
    await expect(page.locator(".course-overview")).toContainText(
      source.audioLocale === "en-US"
        ? "Remaining lessons: 11"
        : "Remaining lessons: 9",
    );
    const next = page
      .locator(".course-overview")
      .getByRole("button", { name: /^Continue learning:/ });
    await next.click();
    await expect(page).toHaveURL(new RegExp(`#lesson/${source.courseId}-02$`));
    const before = (await (await page.request.get("/api/v1/dashboard")).json())
      .data;
    expect(
      (await post(`/attempts/${attempt.id}/submit`, { answers })).status(),
    ).toBe(200);
    const after = (await (await page.request.get("/api/v1/dashboard")).json())
      .data;
    expect(after.completed).toBe(before.completed);
    expect(after.studySessions).toBe(before.studySessions);
    expect(after.streak).toBe(before.streak);
  }

  const failed = (
    await (
      await post("/attempts", { lessonId: "en-b1-01", mode: "practice" })
    ).json()
  ).data;
  const failedResult = await post(`/attempts/${failed.id}/submit`, {
    answers: {},
  });
  expect(failedResult.status()).toBe(200);
  expect((await failedResult.json()).data.score).toBe(0);
  for (const locale of ["vi", "zh", "en"] as const) {
    await page.getByLabel("Ngôn ngữ giao diện").selectOption(locale);
    const c = learnerCopy(locale);
    await page.goto("/#courses");
    const languages = page.getByRole("group", {
      name: c.language,
      exact: true,
    });
    for (const [language, label] of [
      ["en", c.en],
      ["zh", c.zh],
    ] as const) {
      await languages.getByRole("button", { name: label, exact: true }).click();
      for (const [courseId, completed] of expected) {
        if (!courseId.startsWith(language)) continue;
        const course = courses.find((entry) => entry.id === courseId)!;
        const card = page.getByRole("button", {
          name: course.title[locale]!,
          exact: true,
        });
        await expect(
          card.getByRole("progressbar", { name: c.progress, exact: true }),
        ).toHaveAttribute("value", String(completed.length));
        const enrolled = (
          await (await page.request.get("/api/v1/enrollments")).json()
        ).data;
        expect(
          enrolled.find(
            (entry: { courseId: string }) => entry.courseId === courseId,
          ).completedLessons,
        ).toEqual(completed);
        await page.goto(`/#courses/${courseId}`);
        await expect(
          page.getByRole("progressbar", { name: c.progress, exact: true }),
        ).toHaveAttribute("value", String(completed.length));
        await page.reload();
        await expect(
          page.getByRole("progressbar", { name: c.progress, exact: true }),
        ).toHaveAttribute("value", String(completed.length));
        await page.goto("/#courses");
        await languages
          .getByRole("button", { name: label, exact: true })
          .click();
        await expect(
          card.getByRole("progressbar", { name: c.progress, exact: true }),
        ).toHaveAttribute("value", String(completed.length));
      }
    }
    await page.goto("/#home");
    await expect(
      page
        .locator(".continue-card")
        .getByRole("progressbar", { name: c.progress, exact: true }),
    ).toHaveCount(3);
    await expect(
      page.locator(".continue-card .course-row").filter({ hasText: "1 / 12" }),
    ).toHaveCount(1);
    await expect(
      page.locator(".continue-card .course-row").filter({ hasText: "0 / 12" }),
    ).toHaveCount(1);
    await expect(
      page.locator(".continue-card .course-row").filter({ hasText: "1 / 10" }),
    ).toHaveCount(1);
    await expect(
      page.getByRole("button", {
        name: translator(locale)("courses"),
        exact: true,
      }),
    ).toBeVisible();
  }
  await page.clock.setFixedTime(new Date("2099-12-31T23:59:59Z"));
  const dashboardResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/dashboard") &&
      response.request().method() === "GET",
  );
  await page.reload();
  const server = (await (await dashboardResponse).json()).data;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: server.streakTimezone,
  }).format(new Date(server.serverTime));
  await expect(page.locator(".activity-grid .day")).toHaveCount(28);
  await expect(page.locator(".activity-grid .day").last()).toHaveAttribute(
    "title",
    today,
  );
  await expect(page.locator(".activity-grid .day").last()).toHaveClass(
    "day studied",
  );
});
