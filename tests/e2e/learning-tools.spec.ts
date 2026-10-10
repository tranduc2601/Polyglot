import { test, expect, type Page } from "@playwright/test";

const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";
async function openWorkshop(page: Page) {
  await page.goto("/");
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: {
      name: "Learning tools",
      email: `tools-${Date.now()}-${Math.random()}@example.invalid`,
      password: "learning-tools-password",
      dateOfBirth: "2000-01-01",
      uiLocale: "en",
    },
  });
  expect(response.status()).toBe(201);
  await page.reload();
  await page
    .getByRole("button", { name: "Writing & games", exact: true })
    .click();
}

test("Workshop converts Latin Pinyin and plays real Mandarin audio without a browser Mandarin voice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (window.speechSynthesis)
      Object.defineProperty(window.speechSynthesis, "getVoices", {
        value: () => [],
      });
  });
  await openWorkshop(page);
  const input = page.getByRole("textbox", {
    name: "Type on keyboard",
    exact: true,
  });
  await input.pressSequentially("nihao");
  await expect(
    page.getByRole("option", { name: /你好/ }).first(),
  ).toBeVisible();
  await input.press("Space");
  await expect(input).toHaveValue("你好");
  const media = page.locator(".audio-sample audio");
  await expect(media).toHaveAttribute(
    "src",
    /^\/audio\/zh\/[a-f0-9]{64}\.wav$/,
  );
  await expect
    .poll(() => media.evaluate((node: HTMLAudioElement) => node.readyState))
    .toBeGreaterThanOrEqual(1);
  expect(
    await media.evaluate((node: HTMLAudioElement) => node.duration),
  ).toBeGreaterThan(1);
  await page
    .getByRole("button", { name: "Listen to sample", exact: true })
    .click();
  await expect
    .poll(() => media.evaluate((node: HTMLAudioElement) => node.paused))
    .toBe(false);
  await page.getByLabel("Playback speed").selectOption("0.75");
  await expect
    .poll(() => media.evaluate((node: HTMLAudioElement) => node.playbackRate))
    .toBe(0.75);
  await page.getByRole("button", { name: "Stop audio", exact: true }).click();
  await expect
    .poll(() => media.evaluate((node: HTMLAudioElement) => node.paused))
    .toBe(true);
  await page.getByLabel("Course language", { exact: true }).selectOption("en");
  await input.fill("");
  await input.pressSequentially("hello world");
  await expect(input).toHaveValue("hello world");
  await expect(page.getByRole("option", { name: /你好/ })).toHaveCount(0);
});

test("Unavailable audio reports a retry state without pretending playback works", async ({
  page,
}) => {
  await page.route("**/audio/manifest.json", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await openWorkshop(page);
  await expect(page.locator(".audio-sample")).toContainText(
    "Sample audio could not play",
  );
  await expect(page.locator(".audio-sample audio")).toHaveCount(0);
  await expect(
    page
      .locator(".audio-sample")
      .getByRole("button", { name: "Try again", exact: true }),
  ).toBeEnabled();
});
