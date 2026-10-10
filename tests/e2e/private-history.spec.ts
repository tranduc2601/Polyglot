import { test, expect, type Page } from "@playwright/test";

test.skip(!process.env.UNIT_FIXTURE, "Use the isolated unit fixture config");
const entries = (owner: string) => [
  {
    id: owner + "-zh",
    lessonId: "zh-9-10",
    lessonVersion: 1,
    taskId: "zh-9-10-writing",
    kind: "writing",
    language: "zh",
    title: {
      en: owner + " Chinese synthesis",
      vi: owner + " Tổng hợp Trung",
      zh: owner + " 中文综合",
    },
    status: "self-reviewed",
    revision: 4,
    updatedAt: "2026-10-05T08:00:00.000Z",
  },
  {
    id: owner + "-en",
    lessonId: "en-c2-12",
    lessonVersion: 2,
    taskId: "en-c2-12-speaking",
    kind: "speaking",
    language: "en",
    title: {
      en: owner + " English briefing",
      vi: owner + " Trình bày Anh",
      zh: owner + " 英语简报",
    },
    status: "submitted",
    revision: 2,
    updatedAt: "2026-10-05T07:00:00.000Z",
  },
];
async function setup(
  page: Page,
  options: { waitForOld?: Promise<void>; failWork?: () => boolean } = {},
) {
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    const owner = request.headers().cookie?.includes("fixtureOwner=two")
      ? "two"
      : "one";
    if (owner === "one" && options.waitForOld && path.endsWith("/work/history"))
      await options.waitForOld;
    if (path.endsWith("/work/history")) {
      if (options.failWork?.())
        return route.fulfill({
          status: 503,
          json: {
            error: { code: "SERVICE_UNAVAILABLE", message: "Unavailable" },
          },
        });
      return route.fulfill({ json: { data: entries(owner) } }).catch(() => {});
    }
    if (path.endsWith("/tutor/speaking/history"))
      return route.fulfill({ json: { data: [] } });
    if (path.endsWith("/history"))
      return route.fulfill({
        json: {
          data: [
            {
              id: owner + "-exam",
              courseId: "en-c2",
              language: "en",
              title: {
                en: owner + " graded assessment",
                vi: owner + " Bài kiểm tra",
                zh: owner + " 测验",
              },
              lessonVersion: 1,
              mode: "exam",
              result: { score: 83 },
              createdAt: "2026-10-05T06:00:00.000Z",
            },
          ],
        },
      });
    return route.fulfill({ json: { data: [] } });
  });
  await page.goto("/?view=history");
}

test("private history separates grades from productive state, filters language and reopens work", async ({
  page,
}) => {
  await setup(page);
  const portfolio = page.getByRole("region", {
    name: "My writing and speaking notes",
  });
  await expect(portfolio).toBeVisible();
  await expect(page.getByText("83%", { exact: true })).toBeVisible();
  const row = portfolio
    .getByRole("row")
    .filter({ hasText: "one Chinese synthesis" });
  await expect(row).toContainText("Self-reviewed");
  await expect(row).toContainText("Writing practice");
  await expect(portfolio).not.toContainText("83%");
  await expect(
    portfolio.getByRole("row").filter({ hasText: "one English briefing" }),
  ).toContainText("Speaking notes");
  await page.getByLabel("Learning language").selectOption("zh");
  await expect(row).toBeVisible();
  await expect(
    page.getByText("one English briefing", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("83%", { exact: true })).toHaveCount(0);
  await row.getByRole("button", { name: "Open lesson" }).click();
  await expect(page.getByLabel("Fixture destination")).toHaveText(
    "lesson/zh-9-10",
  );
  await page.getByLabel("Fixture UI locale").selectOption("vi");
  await expect(
    page.getByRole("region", { name: "Bài viết và ghi chú nói của tôi" }),
  ).toContainText("one Tổng hợp Trung");
  await expect(page.getByLabel("Ngôn ngữ học")).toHaveValue("zh");
});

test("late private history from a previous account cannot appear after account switch", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await setup(page, { waitForOld: gate });
  await expect(
    page.getByText("one graded assessment", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Fixture account").selectOption("two");
  await expect(
    page.getByText("two Chinese synthesis", { exact: true }),
  ).toBeVisible();
  release();
  await expect(
    page.getByText("one Chinese synthesis", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("one graded assessment", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("two graded assessment", { exact: true }),
  ).toBeVisible();
});

test("private history outage retains graded attempts and retry recovers the portfolio", async ({
  page,
}) => {
  let fail = true;
  await setup(page, { failWork: () => fail });
  await expect(page.getByText("83%", { exact: true })).toBeVisible();
  const portfolio = page.getByRole("region", {
    name: "My writing and speaking notes",
  });
  await expect(portfolio.getByRole("alert")).toBeVisible();
  fail = false;
  await portfolio.getByRole("button", { name: "Retry" }).click();
  await expect(
    page.getByText("one Chinese synthesis", { exact: true }),
  ).toBeVisible();
  await expect(portfolio.getByRole("alert")).toHaveCount(0);
});
