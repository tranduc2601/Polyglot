import { test, expect, type Page } from "@playwright/test";
test.skip(!process.env.UNIT_FIXTURE, "Use isolated fixture");

function data(owner: string) {
  return {
    serverTime: "2026-10-05T17:30:00.000Z",
    day: "2026-10-06",
    timezone: "Asia/Saigon",
    enrollmentLimit: 20,
    enrollments: [
      {
        enrollmentId: owner + "-e",
        courseId: "en-b1",
        language: "en",
        title: {
          en: owner + " B1 study",
          vi: owner + " Học B1",
          zh: owner + " B1学习",
        },
        placementLevel: 3,
        goals: ["typing"],
        weakSkills: [{ skill: "typing", score: 20 }],
        status: "ready",
        suggestedCourse: null,
        next: {
          id: "en-b1-02",
          title: {
            en: owner + " Next lesson",
            vi: owner + " Bài tiếp theo",
            zh: owner + " 下一课",
          },
        },
        review: [
          {
            id: "en-a1-01",
            title: {
              en: owner + " Review lesson",
              vi: owner + " Ôn bài",
              zh: owner + " 复习",
            },
            mistakes: 6,
            questionCount: 2,
            dueAt: "2026-10-04T08:00:00.000Z",
          },
        ],
      },
      {
        enrollmentId: owner + "-z",
        courseId: "zh-1",
        language: "zh",
        title: { en: owner + " Chinese" },
        placementLevel: 9,
        goals: [],
        weakSkills: [],
        status: "course-suggested",
        next: null,
        review: [],
        suggestedCourse: {
          id: "zh-9",
          level: "9",
          title: { en: "Chinese level nine" },
        },
      },
    ],
  };
}
async function setup(
  page: Page,
  options: { old?: Promise<void>; fail?: () => boolean } = {},
) {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const owner = route.request().headers().cookie?.includes("fixtureOwner=two")
      ? "two"
      : "one";
    if (path.endsWith("/study-plan")) {
      if (owner === "one" && options.old) await options.old;
      if (options.fail?.())
        return route.fulfill({
          status: 503,
          json: {
            error: { code: "SERVICE_UNAVAILABLE", message: "unavailable" },
          },
        });
      return route.fulfill({ json: { data: data(owner) } }).catch(() => {});
    }
    if (path.endsWith("/dashboard"))
      return route.fulfill({
        json: {
          data: {
            enrollments: [],
            completed: 0,
            studySessions: 0,
            streak: 0,
            dueReview: 0,
            streakTimezone: "Asia/Saigon",
            activeDays: [],
            serverTime: "2026-10-05T17:30:00.000Z",
          },
        },
      });
    return route.fulfill({ json: { data: [] } });
  });
  await page.goto("/?view=daily");
}
test("daily study offers review and advanced next steps independently of client clock and UI locale", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2039-01-01T00:00:00Z"));
  await setup(page);
  const plan = page.getByRole("region", { name: "Today's study suggestions" });
  await expect(plan).toBeVisible();
  await expect(plan).toContainText("2026-10-06");
  await expect(plan).toContainText("Typing · 20%");
  await expect(plan).not.toContainText("Speaking ·");
  await plan.getByRole("button", { name: /one Review lesson/ }).click();
  await expect(page.getByLabel("Fixture destination")).toHaveText(
    "lesson/en-a1-01",
  );
  await plan.getByRole("button", { name: /one Next lesson/ }).click();
  await expect(page.getByLabel("Fixture destination")).toHaveText(
    "lesson/en-b1-02",
  );
  await plan.getByRole("button", { name: /Chinese level nine/ }).click();
  await expect(page.getByLabel("Fixture destination")).toHaveText(
    "courses/zh-9",
  );
  await page.getByLabel("Fixture UI locale").selectOption("vi");
  await expect(
    page.getByRole("region", { name: "Gợi ý học hôm nay" }),
  ).toContainText("one Bài tiếp theo");
});
test("daily study discards a delayed response from the previous account", async ({
  page,
}) => {
  let release!: () => void;
  const old = new Promise<void>((resolve) => {
    release = resolve;
  });
  await setup(page, { old });
  await page.getByLabel("Fixture account").selectOption("two");
  const plan = page.getByRole("region", { name: "Today's study suggestions" });
  await expect(plan).toContainText("two B1 study");
  release();
  await page
    .getByRole("button", { name: "Fixture refresh", exact: true })
    .click();
  await expect(plan).toContainText("two Next lesson");
  await expect(plan).not.toContainText("one B1 study");
});
test("daily study has its own outage and retry", async ({ page }) => {
  let failed = true;
  await setup(page, { fail: () => failed });
  const plan = page.getByRole("region", { name: "Today's study suggestions" });
  await expect(plan.getByRole("alert")).toBeVisible();
  failed = false;
  await plan.getByRole("button", { name: "Try again" }).click();
  await expect(plan).toContainText("one Next lesson");
});
