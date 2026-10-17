import { test, expect, type Page } from "@playwright/test";
test.skip(!process.env.UNIT_FIXTURE, "Use isolated component fixture");
async function setup(
  page: Page,
  duration: number,
  transit = 0,
  typing = false,
) {
  let deadline = 0,
    revision = 0;
  let saved: Record<string, string> = {};
  const id = "6fdbb317-dc18-4b15-b56f-8f5c7557d671";
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = [];
    if (path.endsWith("/courses/test"))
      data = { id: "test", title: { en: "Placement" } };
    if (path.endsWith("/placement")) {
      deadline = Date.now() + duration;
      data = {
        id,
        courseId: "test",
        lessonId: "placement-test",
        mode: "placement",
        expiresAt: new Date(deadline).toISOString(),
        questions: [
          {
            id: "q",
            type: typing ? "typing" : "choice",
            skill: "reading",
            prompt: "Choose an answer",
            options: ["Alpha", "Beta"],
          },
        ],
      };
    }
    if (path.endsWith("/time")) {
      data = { serverTime: new Date().toISOString() };
      await new Promise((r) => setTimeout(r, transit));
    }
    if (path.endsWith("/answers")) {
      await new Promise((r) => setTimeout(r, 20));
      if (Date.now() >= deadline)
        return route.fulfill({
          status: 409,
          json: { error: { code: "ATTEMPT_EXPIRED", message: "Expired" } },
        });
      saved = route.request().postDataJSON().answers;
      data = { answers: saved, revision: ++revision };
    }
    if (path.endsWith("/finish"))
      data = {
        attemptId: id,
        score: Object.keys(saved).length ? 100 : 0,
        correct: Object.keys(saved).length,
        total: 1,
        feedback: [],
        assisted: false,
        outcome: "deadline",
      };
    await route.fulfill({ json: { data } });
  });
  await page.goto("/?course=test");
  await expect(page.getByRole("timer")).toBeVisible();
  return { saved: () => saved, deadline: () => deadline };
}
test("a final-second choice reaches the server without a trailing delay", async ({
  page,
}) => {
  const state = await setup(page, 1600);
  await expect(
    page.getByRole("button", { name: "Alpha", exact: true }),
  ).toBeEnabled();
  await page.waitForTimeout(Math.max(0, state.deadline() - Date.now() - 350));
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect.poll(() => state.saved().q).toBe("Alpha");
  await expect(page.locator(".result-card")).toContainText("100%");
});
test("continuous editing cannot starve saves", async ({ page }) => {
  const state = await setup(page, 1600, 0, true);
  const input = page.getByRole("textbox", { name: "Choose an answer" });
  await expect(input).toBeEnabled();
  await input.pressSequentially("abcdefghijk", { delay: 90 });
  expect(state.saved().q?.length ?? 0).toBeGreaterThan(3);
  await expect.poll(() => state.saved().q).toBe("abcdefghijk");
});
test("delayed server time cannot advertise the response transit as answering time", async ({
  page,
}) => {
  const state = await setup(page, 6000, 2000);
  await expect(
    page.getByRole("button", { name: "Alpha", exact: true }),
  ).toBeEnabled();
  const shown = (await page.getByRole("timer").locator("strong").innerText())
    .split(":")
    .map(Number);
  const remaining = shown[0]! * 60 + shown[1]!;
  expect(remaining).toBeLessThanOrEqual(
    Math.ceil((state.deadline() - Date.now()) / 1000),
  );
  expect(remaining).toBeLessThanOrEqual(4);
});

test("changes rejected at expiry remain in the local draft and are reported beside the result", async ({
  page,
}) => {
  await setup(page, 1400);
  await page.route("**/api/v1/attempts/*/answers", async (route) => {
    await new Promise((r) => setTimeout(r, 1600));
    await route.fulfill({
      status: 409,
      json: { error: { code: "ATTEMPT_EXPIRED", message: "Expired" } },
    });
  });
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect(page.locator(".result-card")).toContainText(
    "Some changes could not be accepted before the deadline",
  );
  expect(
    await page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem(
            "polyglot.placement.one:6fdbb317-dc18-4b15-b56f-8f5c7557d671",
          )!,
        ).answers.q,
    ),
  ).toBe("Alpha");
});
