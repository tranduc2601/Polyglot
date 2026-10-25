import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/basic-recovery-url");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--disable-gpu"],
  }),
  results: any[] = [];
try {
  for (const failure of ["offline", "hung"]) {
    const context = await browser.newContext({ reducedMotion: "reduce" }),
      page = await context.newPage();
    let rejectSave = true;
    let user = {
      id: "a0450000-0000-4000-8000-000000000001",
      name: "Recovery fixture",
      email: "recovery@example.invalid",
      role: "learner",
      uiLocale: "en",
      timezone: "Asia/Saigon",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
      themeMode: "light",
      presentationMode: "cinematic",
    };
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await context.addInitScript(() => {
      localStorage.setItem("polyglot.locale", "en");
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: any[]
      ) {
        return type.startsWith("webgl")
          ? null
          : (original as any).call(this, type, ...args);
      } as typeof original;
    });
    await context.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/api/v1",
        "",
      );
      if (path === "/me/preferences" && rejectSave) {
        if (failure === "offline") return route.abort();
        return;
      }
      if (path === "/me/preferences")
        user = { ...user, ...route.request().postDataJSON() };
      return route.fulfill({
        json: {
          data:
            path === "/me" || path === "/me/preferences"
              ? user
              : path === "/attempts/active"
                ? null
                : [],
        },
      });
    });
    try {
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://localhost:5188") +
          "/#courses",
      );
      await page.locator(".app-shell").waitFor();
      await expect(page.locator("html")).toHaveAttribute(
        "data-presentation-mode",
        "cinematic",
      );
      await page
        .locator("[data-presentation-picker]")
        .first()
        .selectOption("basic");
      await expect(page.locator("html")).toHaveAttribute(
        "data-presentation-mode",
        "basic",
      );
      assert.equal(new URL(page.url()).searchParams.get("view"), "basic");
      assert.equal(user.presentationMode, "cinematic");
      await page.reload();
      await page.locator(".app-shell").waitFor();
      await expect(page.locator("html")).toHaveAttribute(
        "data-presentation-mode",
        "basic",
      );
      assert.equal(
        user.presentationMode,
        "cinematic",
        "Fixture server preference remains unsaved",
      );
      rejectSave = false;
      await page
        .locator("[data-presentation-picker]")
        .first()
        .selectOption("cinematic");
      await expect(page.locator("html")).toHaveAttribute(
        "data-presentation-mode",
        "cinematic",
      );
      assert.equal(
        new URL(page.url()).searchParams.has("view"),
        false,
        "Successful Cinematic selection clears recovery override",
      );
      assert.deepEqual(errors, []);
      results.push({ name: failure + "-reload-and-return", passed: true });
    } catch (error) {
      results.push({
        name: failure + "-reload-and-return",
        passed: false,
        error: String(error),
        errors,
      });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length === 2 && results.every((r) => r.passed));
