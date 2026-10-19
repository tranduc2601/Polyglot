import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires owned native QA services");
for (const [courseId, lessonId, expected] of [
  [
    "en-everyday",
    "en-introductions",
    {
      vi: "CEFR — Bản bổ sung (2020)",
      en: "CEFR Companion Volume (2020)",
      zh: "欧洲语言共同参考框架补充卷（2020）",
    },
  ],
  [
    "zh-1",
    "zh-1-01",
    {
      vi: "Chuẩn trình độ tiếng Trung GF0025-2021",
      en: "Chinese proficiency standard GF0025-2021",
      zh: "国际中文教育中文水平等级标准 GF0025-2021",
    },
  ],
] as const) {
  test(`${courseId}: source names follow the interface language while frozen lesson metadata and links remain intact`, async ({
    page,
  }) => {
    expect(new URL(process.env.E2E_BASE_URL!).origin).toBe(
      "http://127.0.0.1:5196",
    );
    const headers = { origin: process.env.E2E_BASE_URL! };
    const registered = await page.request.post("/api/v1/auth/register", {
      headers,
      data: {
        name: "Source-label learner",
        email: `source-labels-${randomUUID()}@example.invalid`,
        password: "native-source-label-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(registered.status()).toBe(201);
    expect(
      (
        await page.request.post("/api/v1/enrollments", {
          headers,
          data: { courseId, goals: [] },
        })
      ).status(),
    ).toBe(201);
    const issued = await page.request.post("/api/v1/placement", {
      headers,
      data: { courseId },
    });
    expect(issued.status()).toBe(201);
    expect(
      (
        await page.request.post(
          `/api/v1/attempts/${(await issued.json()).data.id}/submit`,
          { headers, data: { answers: {} } },
        )
      ).status(),
    ).toBe(200);
    const before = (
      await (await page.request.get(`/api/v1/lessons/${lessonId}`)).json()
    ).data;
    await page.setViewportSize({ width: 375, height: 812 });
    await mkdir("docs/screenshots", { recursive: true });
    for (const locale of ["en", "vi", "zh"] as const) {
      expect(
        (
          await page.request.patch("/api/v1/me/preferences", {
            headers,
            data: { uiLocale: locale },
          })
        ).status(),
      ).toBe(200);
      await page.goto(`/#lesson/${lessonId}`);
      await page.reload();
      const panel = page.locator("#lesson-review details");
      await panel.locator("summary").click();
      const link = panel.getByRole("link", {
        name: expected[locale],
        exact: true,
      });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", before.unit.sources[0].url);
      await expect(panel).not.toContainText(
        /authoring reference|teaching reference|certification|equivalence/iu,
      );
      expect(await panel.locator("a").count()).toBe(before.unit.sources.length);
      await panel.screenshot({
        path: `docs/screenshots/lesson-sources-${courseId}-${locale}-375.png`,
      });
    }
    const after = (
      await (await page.request.get(`/api/v1/lessons/${lessonId}`)).json()
    ).data;
    expect(after.version).toBe(before.version);
    expect(after.unit.sources).toEqual(before.unit.sources);
    expect(after.text).toBe(before.text);
  });
}
