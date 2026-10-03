import { test, expect } from "@playwright/test";

test("two learners complete the same Chinese ranked test independently of UI language", async ({
  browser,
}) => {
  const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  const pages = await Promise.all(contexts.map((context) => context.newPage()));
  const a = pages[0]!,
    b = pages[1]!;
  try {
    for (const [index, page] of pages.entries()) {
      const signup = await page.request.post("/api/v1/auth/register", {
        headers: { Origin: origin },
        data: {
          name: `Ranked learner ${index}`,
          email: `ranked-ui-${Date.now()}-${index}@example.invalid`,
          password: "ranked-test-password",
          dateOfBirth: "2000-01-01",
          uiLocale: "en",
        },
      });
      expect(signup.status()).toBe(201);
      await page.goto("/#practice");
      await page
        .getByLabel("Course language", { exact: true })
        .selectOption("zh");
      await page
        .getByRole("button", { name: "Self test", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Find a ranked opponent", exact: true })
        .click();
    }
    for (const page of pages)
      await page
        .getByRole("button", { name: "I am ready", exact: true })
        .click();
    for (const page of pages)
      await expect(
        page.getByRole("heading", { name: "Room is active" }),
      ).toBeVisible();
    const matches = await Promise.all(
      pages.map(
        async (page) =>
          (await (await page.request.get("/api/v1/matchmaking")).json()).data
            .match,
      ),
    );
    expect(matches[0].id).toBe(matches[1].id);
    expect(matches[0].questions).toEqual(matches[1].questions);
    for (const question of matches[0].questions) {
      expect(question.answer).toBeUndefined();
      expect(question.feedback).toBeUndefined();
      expect(
        [question.prompt, ...(question.options ?? [])].join(" "),
      ).not.toMatch(/[a-z]/i);
    }
    await a
      .getByRole("group", { name: /选择问候语/ })
      .getByRole("button", { name: "你好", exact: true })
      .click();
    await a
      .getByRole("group", { name: /“我”指的是谁/ })
      .getByRole("button", { name: "说话的人", exact: true })
      .click();
    await a.getByLabel("输入：你好", { exact: true }).fill("你好");
    await a
      .locator(".attempt-card")
      .getByRole("button", { name: "Submit", exact: true })
      .click();
    await expect(a.locator(".attempt-card")).toHaveCount(0);
    await b.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
    await expect(b.getByLabel("输入：你好", { exact: true })).toBeVisible();
    await b
      .locator(".attempt-card")
      .getByRole("button", { name: "Nộp bài", exact: true })
      .click();
    await expect(
      a.getByRole("heading", { name: "Session has ended" }),
    ).toBeVisible();
    const result = (
      await (await a.request.get(`/api/v1/matches/${matches[0].id}`)).json()
    ).data;
    expect(
      result.results
        .map((r: { score: number }) => r.score)
        .sort((x: number, y: number) => x - y),
    ).toEqual([0, 100]);
  } finally {
    for (const page of pages) {
      const response = await page.request
        .get("/api/v1/matchmaking")
        .catch(() => null);
      if (response?.ok()) {
        const state = (await response.json()).data;
        await page.request.post(
          state.match?.state === "active"
            ? `/api/v1/rooms/${state.match.id}/leave`
            : "/api/v1/matchmaking/cancel",
          { headers: { Origin: origin }, data: {} },
        );
      }
    }
    await Promise.all(contexts.map((context) => context.close()));
  }
});
test("two real accounts enter a private room, exchange text and block without automatic ban", async ({
  browser,
}) => {
  const first = await browser.newContext(),
    second = await browser.newContext();
  const a = await first.newPage(),
    b = await second.newPage();
  try {
    for (const [page, index] of [
      [a, 1],
      [b, 2],
    ] as const) {
      await page.goto("/");
      await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
      const response = await page.request.post("/api/v1/auth/register", {
        headers: {
          Origin: process.env.E2E_BASE_URL ?? "http://localhost:5173",
        },
        data: {
          dateOfBirth: "2000-01-01",
          name: `Practice learner ${index}`,
          email: `room-${Date.now()}-${index}@example.invalid`,
          password: "room-test-password",
          uiLocale: "en",
        },
      });
      expect(response.status()).toBe(201);
      await page.reload();
      await page
        .getByRole("button", { name: "Practice together", exact: true })
        .click();
      await page
        .getByLabel("Course language", { exact: true })
        .selectOption("zh");
      await page
        .getByRole("button", { name: "Find a practice partner", exact: true })
        .click();
    }
    await a.getByRole("button", { name: "I am ready", exact: true }).click();
    await b.getByRole("button", { name: "I am ready", exact: true }).click();
    await expect(
      a.getByRole("heading", { name: "Room is active" }),
    ).toBeVisible();
    await a
      .getByLabel("Message", { exact: true })
      .fill("Hello from a real partner.");
    await a.getByRole("button", { name: "Send", exact: true }).click();
    await expect(
      b.getByText("Hello from a real partner.", { exact: true }),
    ).toBeVisible();
    await b.getByRole("button", { name: "Report", exact: true }).click();
    await b
      .getByLabel("Report reason")
      .fill("Report workflow test; no harassment actually occurred.");
    await b.getByRole("button", { name: "Send", exact: true }).last().click();
    await b
      .getByRole("button", { name: "Block this person", exact: true })
      .click();
    await expect(
      a.getByRole("heading", { name: "Session has ended" }),
    ).toBeVisible();
    await expect(
      b.getByRole("button", { name: "Administration", exact: true }),
    ).toHaveCount(0);
    await b.screenshot({
      path: "docs/screenshots/practice-room.png",
      fullPage: true,
    });
  } finally {
    for (const page of [a, b]) {
      if (!page.isClosed()) {
        const status = await page.request
          .get("/api/v1/matchmaking")
          .catch(() => null);
        if (status?.ok()) {
          const state = (await status.json()).data;
          const path =
            state.match?.state === "active"
              ? `/api/v1/rooms/${state.match.id}/leave`
              : "/api/v1/matchmaking/cancel";
          await page.request.post(path, {
            headers: {
              Origin: process.env.E2E_BASE_URL ?? "http://localhost:5173",
            },
            data: {},
          });
        }
      }
    }
    await first.close();
    await second.close();
  }
});
