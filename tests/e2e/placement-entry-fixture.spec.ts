import { test, expect } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";

test.skip(!process.env.UNIT_FIXTURE, "Isolated placement navigation fixture");

for (const locale of ["vi", "en", "zh"] as const) {
  for (const placed of [false, true]) {
    test(`placement entry remains discoverable in ${locale}, assessed=${placed}`, async ({
      page,
    }) => {
      const writes: string[] = [];
      const course = {
        id: "en-a1",
        title: { vi: "Tiếng Anh A1", en: "English A1", zh: "英语 A1" },
        description: { vi: "Giao tiếp", en: "Communication", zh: "交流" },
        language: "en",
        level: "A1",
        lessonCount: 0,
        lessons: [],
        access: { state: "granted", entryAssessmentRequired: !placed },
      };
      await page.route("**/api/v1/**", async (route) => {
        const request = route.request();
        const path = new URL(request.url()).pathname.replace("/api/v1", "");
        if (request.method() !== "GET") writes.push(path);
        let data: unknown = [];
        if (path === "/me") {
          data = {
            id: "11111111-1111-4111-8111-111111111111",
            name: "Placement learner",
            role: "learner",
            uiLocale: locale,
            themeMode: "light",
            presentationMode: "basic",
            dateOfBirth: "2000-01-01",
          };
        } else if (path === "/courses/en-a1") data = course;
        else if (path === "/enrollments") {
          data = [
            {
              id: "22222222-2222-4222-8222-222222222222",
              courseId: "en-a1",
              placementLevel: placed ? 1 : null,
              completedLessons: [],
              requiredLessonIds: [],
              explanationLocale: locale,
              showPhonetics: false,
            },
          ];
        } else if (path === "/courses/en-a1/placement/preparation") {
          data = {
            attempt: null,
            preview: {
              id: "a".repeat(64),
              courseId: "en-a1",
              retakeOf: null,
              questionCount: 18,
              durationSeconds: 1800,
              timingPolicyRevision: "fixture",
            },
          };
        } else if (path.endsWith("/curriculum-upgrade")) data = null;
        await route.fulfill({ json: { data } });
      });
      await page.goto("/?view=basic#courses/en-a1");
      const button = page.locator(".placement-card").getByRole("button", {
        name: translator(locale)("placement"),
        exact: true,
      });
      await expect(button).toBeVisible();
      await button.click();
      await expect(page).toHaveURL(/#placement\/en-a1$/);
      await expect(page.locator(".placement-preparation")).toBeVisible();
      expect(writes).toEqual([]);
    });
  }
}
