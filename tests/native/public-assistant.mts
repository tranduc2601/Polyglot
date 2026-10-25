import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
const out = resolve(process.argv[2] ?? ".data/public-assistant");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const results: { mode: string; passed: boolean; error?: string }[] = [];
try {
  for (const mode of ["basic", "cinematic"]) {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const calls: string[] = [];
    await context.addInitScript((mode) => {
      localStorage.setItem("polyglot.presentation.active", mode);
      localStorage.setItem("polyglot.presentation.guest", mode);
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
    }, mode);
    await context.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      calls.push(url.pathname + url.search);
      if (url.pathname.endsWith("/me"))
        await route.fulfill({
          status: 401,
          json: { error: { code: "UNAUTHENTICATED", message: "Sign in" } },
        });
      else if (url.pathname.endsWith("/tutor/product-help"))
        await route.fulfill({
          json: {
            data: {
              answer:
                "Choose the interface language using the language picker.",
              source: "product_guide",
              liveAI: false,
            },
          },
        });
      else
        await route.fulfill({
          status: 500,
          json: {
            error: {
              code: "UNEXPECTED_TEST_REQUEST",
              message: "Unexpected request",
            },
          },
        });
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://localhost:5173") + "/#home",
        { waitUntil: "networkidle" },
      );
      assert.equal(
        calls.filter((path) => path.includes("/tutor/")).length,
        0,
        "opening a guest page must not request inference or help",
      );
      await page.locator(".assistant-bubble").waitFor({ timeout: 10000 });
      assert.equal(
        await page.locator(".assistant-bubble").count(),
        1,
        "one public assistant on every guest presentation",
      );
      await page
        .getByRole("button", { name: "Study assistant", exact: true })
        .click();
      const panel = page.getByRole("dialog", {
        name: "Study assistant",
        exact: true,
      });
      await panel
        .getByRole("button", { name: "Interface language", exact: true })
        .click();
      await panel
        .locator(".assistant-answer")
        .filter({ hasText: "Choose the interface language" })
        .waitFor();
      assert.equal(
        await panel.getByRole("textbox").count(),
        0,
        "anonymous visitors receive allowlisted guides, not unrestricted model chat",
      );
      assert.deepEqual(
        calls.filter((path) => path.includes("/tutor/")),
        ["/api/v1/tutor/product-help?topic=language&locale=en"],
      );
      results.push({ mode, passed: true });
    } catch (error) {
      writeFileSync(
        resolve(out, mode + "-main.js"),
        await (
          await page.request.get(new URL("/src/main.tsx", page.url()).href)
        ).text(),
      );
      writeFileSync(resolve(out, mode + "-dom.html"), await page.content());
      writeFileSync(
        resolve(out, mode + "-diagnostic.json"),
        JSON.stringify(
          {
            errors,
            calls,
            text: await page.locator("body").innerText(),
            sourceContainsPublicMode: (
              await (
                await page.request.get(
                  new URL("/src/main.tsx", page.url()).href,
                )
              ).text()
            ).includes("publicMode"),
          },
          null,
          2,
        ),
      );
      results.push({ mode, passed: false, error: String(error) });
    } finally {
      await context.close();
      writeFileSync(
        resolve(out, "results.json"),
        JSON.stringify(results, null, 2),
      );
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length === 2 && results.every((result) => result.passed));
