import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { courses, lessons } from "../../apps/learning/content.js";
import { translator } from "../../apps/web/src/i18n.js";
import { unitCopy } from "../../apps/web/src/unit-copy.js";

test.skip(
  !process.env.CORE_NATIVE_QA,
  "Requires the owned published native QA stack",
);

for (const course of courses) {
  test(`${course.id}: published first and last lessons preserve course content across three UI and explanation languages`, async ({
    page,
  }) => {
    const headers = { origin: process.env.E2E_BASE_URL! };
    const registration = await page.request.post("/api/v1/auth/register", {
      headers,
      data: {
        name: "Published curriculum learner",
        email: `published-${randomUUID()}@example.invalid`,
        password: "published-curriculum-test-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(registration.status()).toBe(201);
    const response = await page.request.get(`/api/v1/courses/${course.id}`);
    expect(response.status()).toBe(200);
    const published = (await response.json()).data;
    const source = lessons.filter((lesson) => lesson.courseId === course.id);
    expect(source).toHaveLength(20);
    expect(published.lessonCount).toBe(20);
    expect(published.releaseId).toEqual(expect.any(String));
    expect(
      published.lessons.map((lesson: { id: string }) => lesson.id),
    ).toEqual(source.map((lesson) => lesson.id));
    expect(
      (
        await page.request.post("/api/v1/enrollments", {
          headers,
          data: { courseId: course.id, goals: ["reading"] },
        })
      ).status(),
    ).toBe(201);

    for (const lesson of [source[0]!, source.at(-1)!]) {
      const actual = await page.request.get(`/api/v1/lessons/${lesson.id}`);
      expect(actual.status()).toBe(200);
      const payload = (await actual.json()).data;
      expect(payload.version).toBe(lesson.version);
      expect(payload.text).toBe(lesson.text);
      await page.goto(`/#lesson/${lesson.id}`);
      const translation = page.locator("#lesson-objectives details");
      await translation.locator("summary").click();

      for (const locale of ["en", "vi", "zh"] as const) {
        await page
          .getByLabel("Ngôn ngữ giao diện", { exact: true })
          .selectOption(locale);
        await expect(
          page.getByRole("heading", {
            name: lesson.title[locale]!,
            exact: true,
          }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", {
            name: translator(locale)("history"),
            exact: true,
          }),
        ).toBeVisible();
        await expect(page.locator("#lesson-objectives h2")).toHaveText(
          unitCopy(locale).objectives,
        );
        const explanation = page.locator(".explanation-panel select").first();
        await expect(explanation).toBeEnabled();
        await explanation.selectOption(locale);
        await expect(explanation).toHaveValue(locale);
        await expect(translation.locator("p").first()).toHaveText(
          lesson.unit!.readingTranslation[locale]!,
        );
        await expect(page.locator(".explanation-panel > p").first()).toHaveText(
          lesson.explanation[locale]!,
        );
        await expect(
          page.locator(".reading-card .audio-sample-text"),
        ).toHaveText(lesson.text);
      }
      await page.reload();
      await expect(
        page.getByLabel("Ngôn ngữ giao diện", { exact: true }),
      ).toHaveValue("zh");
      await expect(
        page.locator(".explanation-panel select").first(),
      ).toHaveValue("zh");
      await expect(page.locator(".reading-card .audio-sample-text")).toHaveText(
        lesson.text,
      );
    }
  });
}
