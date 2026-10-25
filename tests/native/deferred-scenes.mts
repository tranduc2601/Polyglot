import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const out = resolve(process.argv[2] ?? ".data/deferred-scenes");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const results: unknown[] = [];
try {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const requests: string[] = [];
  const page = await context.newPage();
  page.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  await context.addInitScript(() => {
    localStorage.setItem("polyglot.presentation.active", "basic");
    localStorage.setItem("polyglot.presentation.guest", "basic");
    localStorage.setItem("polyglot.locale", "en");
  });
  await context.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    const data =
      path === "/me"
        ? {
            id: "a0450000-0000-4000-8000-000000000001",
            name: "Deferred scenes fixture",
            email: "deferred@example.invalid",
            role: "learner",
            uiLocale: "en",
            timezone: "Asia/Saigon",
            ageAssurance: "unverified",
            dateOfBirth: "2000-01-01",
            themeMode: "light",
            presentationMode: "basic",
          }
        : path === "/dashboard"
          ? {
              enrollments: [],
              completed: 0,
              studySessions: 0,
              streak: 0,
              dueReview: 0,
              activeDays: [],
              streakTimezone: "Asia/Saigon",
              serverTime: new Date().toISOString(),
            }
          : path === "/study-plan"
            ? {
                serverTime: new Date().toISOString(),
                day: "2026-10-25",
                timezone: "Asia/Saigon",
                enrollmentLimit: 20,
                enrollments: [],
              }
            : path === "/attempts/active"
              ? null
              : [];
    await route.fulfill({ json: { data } });
  });
  try {
    await page.goto(
      (process.env.DEFERRED_BASE_URL ?? "http://localhost:5173") + "/#home",
      { waitUntil: "networkidle" },
    );
    await page.locator(".app-shell").waitFor({ timeout: 10000 });
    const eager = requests.filter((path) =>
      /(?:three(?:\.js|_src)?|cinematic-scene|spatial-world|spatial-language-hub)/i.test(
        path,
      ),
    );
    assert.deepEqual(
      eager,
      [],
      "Basic must not download Three or scene implementations",
    );
    results.push({ name: "basic-no-3d-download", passed: true });
  } catch (error) {
    results.push({
      name: "basic-no-3d-download",
      passed: false,
      error: String(error),
    });
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length > 0 && results.every((result: any) => result.passed));
