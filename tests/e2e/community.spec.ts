import { test, expect } from "@playwright/test";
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
    await first.close();
    await second.close();
  }
});
