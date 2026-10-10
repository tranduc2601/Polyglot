import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.skip(
  !process.env.LEARNER_NATIVE_QA,
  "Requires the owned native learner QA stack",
);

test.beforeEach(async ({ page }) => {
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Experience learner",
      email: `experience-${randomUUID()}@example.invalid`,
      password: "native-experience-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
});

test("catalog separates course languages, counts lessons correctly and keeps the choice on reload", async ({
  page,
}) => {
  await page.goto("/#courses");
  const languages = page.getByRole("group", {
    name: "Course language",
    exact: true,
  });
  await expect(languages).toBeVisible();
  await expect(
    languages.getByRole("button", { name: "English", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".course-card")).toHaveCount(7);
  await expect(page.locator(".course-card").first()).toContainText(
    "12 lessons",
  );
  await expect(page.locator("main")).not.toContainText("lessons completed");
  await languages
    .getByRole("button", { name: "Mandarin Chinese", exact: true })
    .click();
  await expect(page.locator(".course-card")).toHaveCount(10);
  await page.reload();
  await expect(
    languages.getByRole("button", { name: "Mandarin Chinese", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".course-card")).toHaveCount(10);
});

test("a lesson has reachable contents and prominent consented recording, including on mobile", async ({
  page,
}) => {
  await page.request.post("/api/v1/enrollments", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: { courseId: "zh-1", goals: ["conversation"] },
  });
  await page.goto("/#lesson/zh-1-01");
  const contents = page.getByRole("navigation", {
    name: "Lesson contents",
    exact: true,
  });
  await expect(contents).toBeVisible();
  await contents
    .getByRole("button", { name: "Speaking practice", exact: true })
    .click();
  const speaking = page.getByRole("region", {
    name: "Speaking practice",
    exact: true,
  });
  await expect(speaking).toBeInViewport();
  const recorder = speaking.locator(".local-recordings");
  await expect(recorder).toBeInViewport();
  const consent = recorder.getByRole("checkbox");
  await expect(consent).not.toBeChecked();
  await expect(
    recorder.getByRole("button", {
      name: "Start local recording",
      exact: true,
    }),
  ).toBeDisabled();
  await expect(page.locator("main")).not.toContainText(
    "Prepared synthetic sample audio",
  );
  await expect(page.locator("main")).not.toContainText(
    "Pronunciation assessment is not connected",
  );
  await page.setViewportSize({ width: 375, height: 812 });
  for (const name of [
    "Learning objectives",
    "Language in use",
    "Pronunciation coaching",
    "Writing practice",
    "Speaking practice",
    "Recall before the next lesson",
  ]) {
    await contents.getByRole("button", { name, exact: true }).click();
    await expect(
      page.locator("[data-lesson-section][tabindex='-1']:focus"),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await expect(page).toHaveURL(/#lesson\/zh-1-01$/);
  }
});

test("course and dashboard show completed versus total rather than opening-page credit", async ({
  page,
}) => {
  await page.request.post("/api/v1/enrollments", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: { courseId: "en-a1", goals: ["reading"] },
  });
  await page.goto("/#courses/en-a1");
  const progress = page.getByRole("progressbar", {
    name: "Course progress",
    exact: true,
  });
  await expect(progress).toHaveAttribute("value", "0");
  await expect(progress).toHaveAttribute("max", "12");
  await page.goto("/#lesson/en-a1-01");
  await expect(page.locator(".reading-card")).toBeVisible();
  await page.goto("/#courses/en-a1");
  await expect(progress).toHaveAttribute("value", "0");
  await page.goto("/#home");
  await expect(
    page.getByRole("progressbar", { name: "Course progress", exact: true }),
  ).toHaveAttribute("max", "12");
  await expect(page.locator(".continue-card")).toContainText("0 / 12");
});
