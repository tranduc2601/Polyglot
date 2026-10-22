import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires the owned native QA stack");

async function register(page: Page) {
  const email = `pres-${randomUUID()}@example.invalid`;
  const password = "pres-native-test-password";
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Presentation Learner",
      email,
      password,
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
  return { email, password, user: (await response.json()).data.user };
}

test("presentation mode defaults to basic, switches to cinematic, and preserves active state and routes", async ({
  page,
}) => {
  await register(page);
  await page.goto("/#settings");

  // Account defaults to basic mode
  await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "basic");

  const picker = page.locator("select[data-presentation-picker]").first();
  await expect(picker).toHaveValue("basic");

  // Switch to cinematic 3D mode
  await picker.selectOption("cinematic");
  await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "cinematic");

  // Check 3D scene container presence
  const sceneContainer = page.locator(".cinematic-scene-container");
  await expect(sceneContainer).toBeAttached();

  // Navigate to Dashboard (#home)
  await page.goto("/#home");
  await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "cinematic");

  // Language Atlas 3D banner is present in cinematic mode
  await expect(page.locator(".cinematic-hero-banner")).toBeVisible();

  // Reload page to verify persistence
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "cinematic");

  // Switch back to Basic mode
  const topbarPicker = page.locator("select[data-presentation-picker]").first();
  await topbarPicker.selectOption("basic");
  await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "basic");

  // Basic mode hides the 3D scene and 3D hero banner
  await expect(page.locator(".cinematic-hero-banner")).not.toBeVisible();
});
