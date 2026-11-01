import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { courses } from "../../apps/learning/content.js";

const out = resolve(process.argv[2] ?? "../../outputs/qa/spatial-recovery");
mkdirSync(out, { recursive: true });
const catalog = courses
  .filter((course) => course.language === "en")
  .slice(0, 2);
const user = {
  id: "3d500000-0000-4000-8000-000000000001",
  name: "Recovery learner",
  email: "recovery@example.invalid",
  role: "learner",
  uiLocale: "vi",
  timezone: "Asia/Saigon",
  ageAssurance: "unverified",
  dateOfBirth: "2000-01-01",
  themeMode: "light",
  presentationMode: "cinematic",
};
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const results: { name: string; passed: boolean; error?: string }[] = [];
try {
  for (const name of ["mobile-controls", "real-catalog", "webgl-recovery"]) {
    const context = await browser.newContext({
      viewport: { width: name === "mobile-controls" ? 320 : 1366, height: 844 },
      reducedMotion: "reduce",
    });
    await context.addInitScript(() => {
      localStorage.setItem("polyglot.presentation.active", "cinematic");
      localStorage.setItem("polyglot.presentation.guest", "cinematic");
      localStorage.setItem("polyglot.locale", "vi");
    });
    if (name === "webgl-recovery")
      await context.addInitScript(`
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type.startsWith('webgl') ? null : original.call(this, type, ...args);
      };
    `);
    await context.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/api/v1",
        "",
      );
      const data =
        path === "/me"
          ? user
          : path === "/me/preferences"
            ? { ...user, ...route.request().postDataJSON() }
            : path === "/courses"
              ? catalog
              : path === "/dashboard"
                ? {
                    enrollments: [],
                    completed: 0,
                    studySessions: 0,
                    streak: 0,
                    dueReview: 0,
                    streakTimezone: "Asia/Saigon",
                    activeDays: [],
                    serverTime: new Date().toISOString(),
                  }
                : path === "/study-plan"
                  ? {
                      serverTime: new Date().toISOString(),
                      day: "2026-10-23",
                      timezone: "Asia/Saigon",
                      enrollmentLimit: 20,
                      enrollments: [],
                    }
                  : path.startsWith("/courses/")
                    ? {
                        course: catalog[0],
                        lessons: [],
                        checkpointAvailable: false,
                      }
                    : path === "/attempts/active"
                      ? null
                      : [];
      await route.fulfill({ json: { data } });
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto("http://localhost:5173/#home", {
        waitUntil: "domcontentloaded",
      });
      await page.locator(".spatial-world-universe").waitFor();
      if (name === "mobile-controls") {
        await page.locator(".spatial-hud-topbar").waitFor({ state: "visible" });
        const clipped = await page
          .locator(
            ".spatial-hud-topbar select, .country-pill-btn, .spatial-auth-toggle-btn",
          )
          .evaluateAll((elements) =>
            elements
              .filter((element) => {
                const box = element.getBoundingClientRect();
                return (
                  box.width &&
                  box.height &&
                  (box.left < -1 ||
                    box.right > innerWidth + 1 ||
                    box.top < -1 ||
                    box.bottom > innerHeight)
                );
              })
              .map(
                (element) =>
                  element.getAttribute("aria-label") ?? element.textContent,
              ),
          );
        assert.deepEqual(
          clipped,
          [],
          "every language and recovery control must fit the phone viewport",
        );
        await page.locator(".capsule-level-card").first().waitFor();
        const overflowingText = await page
          .locator(".capsule-level-card")
          .evaluateAll((cards) =>
            cards.flatMap((card) => {
              const bounds = card.getBoundingClientRect();
              return [
                ...card.querySelectorAll(
                  ".level-card-info strong, .level-card-info p",
                ),
              ]
                .filter((text) => {
                  const box = text.getBoundingClientRect();
                  return (
                    box.left < bounds.left ||
                    box.right > bounds.right ||
                    box.bottom > bounds.bottom
                  );
                })
                .map((text) => text.textContent);
            }),
          );
        assert.deepEqual(
          overflowingText,
          [],
          "long course names and descriptions must fit their buttons",
        );
      } else if (name === "real-catalog") {
        await page.waitForTimeout(300);
        assert.deepEqual(
          await page.locator(".capsule-level-card").allTextContents(),
          catalog.map(
            (course) =>
              `${course.title.vi}${course.description.vi}${course.lessonCount} bài học`,
          ),
        );
        await page.locator(".capsule-level-card").first().click();
        await page.waitForURL(`**/#courses/${catalog[0]!.id}`);
      } else {
        await page.route("**/api/v1/me/preferences", (route) => route.abort());
        await page
          .getByRole("button", {
            name: "Chuyển sang giao diện cơ bản",
            exact: true,
          })
          .click({ timeout: 5000 });
        await page.waitForFunction(
          () => document.documentElement.dataset.presentationMode === "basic",
          undefined, { timeout: 5000 },
        );
        assert.equal(await page.locator(".spatial-world-universe").count(), 0);
      }
      assert.deepEqual(errors, []);
      results.push({ name, passed: true });
    } catch (error) {
      results.push({ name, passed: false, error: String(error) });
    } finally {
      await page.screenshot({ path: `${out}/${name}.png` });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
assert.ok(
  results.every((result) => result.passed),
  "spatial recovery acceptance failed",
);
