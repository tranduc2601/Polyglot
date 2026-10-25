import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
const out = resolve(process.argv[2] ?? ".data/deferred-recovery");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.E2E_BROWSER_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const results: {
  name: string;
  passed: boolean;
  error?: string;
  requests: string[];
}[] = [];
const cases = [
  ...["en", "vi", "zh"].map((locale) => ({
    name: "world-chunk-failure-" + locale,
    locale,
    route: "home",
    block: "spatial-world",
  })),
  {
    name: "world-chunk-failure-offline",
    locale: "en",
    route: "home",
    block: "spatial-world",
  },
  {
    name: "world-chunk-failure-hung",
    locale: "en",
    route: "home",
    block: "spatial-world",
  },
  { name: "world-load-without-webgl", locale: "en", route: "home", block: "" },
  {
    name: "decorative-chunk-failure-keeps-shell",
    locale: "en",
    route: "courses",
    block: "cinematic-scene",
  },
  {
    name: "studio-late-load-and-close",
    locale: "en",
    route: "courses",
    block: "",
  },
  {
    name: "studio-chunk-failure-can-close",
    locale: "en",
    route: "courses",
    block: "spatial-language-hub",
  },
  {
    name: "studio-mobile-load-and-close",
    locale: "en",
    route: "courses",
    block: "",
  },
];
try {
  for (const item of cases.filter(
    (item) =>
      !process.env.DEFERRED_CASE || item.name === process.env.DEFERRED_CASE,
  )) {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: {
        width: item.name.includes("mobile") ? 320 : 1366,
        height: 844,
      },
    });
    const requests: string[] = [],
      errors: string[] = [];
    const page = await context.newPage();
    page.on("request", (request) =>
      requests.push(new URL(request.url()).pathname),
    );
    page.on("pageerror", (error) => errors.push(error.message));
    await context.addInitScript((locale) => {
      localStorage.setItem("polyglot.presentation.active", "cinematic");
      localStorage.setItem("polyglot.presentation.guest", "cinematic");
      localStorage.setItem("polyglot.locale", locale);
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: any[]
      ) {
        return type.startsWith("webgl")
          ? null
          : (original as any).call(this, type, ...args);
      } as typeof original;
    }, item.locale);
    let user = {
      id: "a0450000-0000-4000-8000-000000000001",
      name: "Deferred scenes fixture",
      email: "deferred@example.invalid",
      role: "learner",
      uiLocale: item.locale,
      timezone: "Asia/Saigon",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
      themeMode: "light",
      presentationMode: "cinematic",
    };
    await context.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/api/v1",
        "",
      );
      if (path === "/me/preferences" && item.name.endsWith("-offline")) {
        await route.abort();
        return;
      }
      if (path === "/me/preferences" && item.name.endsWith("-hung")) return;
      if (path === "/me/preferences")
        user = { ...user, ...route.request().postDataJSON() };
      const data =
        path === "/me" || path === "/me/preferences"
          ? user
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
                : path === "/tutor/threads/resolve"
                  ? { threadId: null, messages: [] }
                  : [];
      await route.fulfill({ json: { data } });
    });
    if (item.block)
      await context.route(
        process.env.DEFERRED_PRODUCTION === "1"
          ? "**/assets/" + item.block + "-*.js"
          : "**/src/" + item.block + ".tsx*",
        (route) => route.abort(),
      );
    try {
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://localhost:5173") +
          "/#" +
          item.route,
        { waitUntil: "networkidle" },
      );
      if (item.name.startsWith("world-chunk-failure")) {
        const label = {
          en: "Switch to Basic",
          vi: "Chuyển sang giao diện cơ bản",
          zh: "切换到基础界面",
        }[item.locale]!;
        await page
          .getByRole("button", { name: label, exact: true })
          .click({ timeout: 10000 });
        await page.locator(".app-shell").waitFor({ timeout: 10000 });
        assert.equal(await page.locator(".spatial-world-universe").count(), 0);
        assert.equal(
          user.presentationMode,
          /-(offline|hung)$/.test(item.name) ? "cinematic" : "basic",
        );
        if (/-(offline|hung)$/.test(item.name)) {
          assert.equal(new URL(page.url()).searchParams.get("view"), "basic");
          await page.reload();
          await page.locator(".app-shell").waitFor();
          assert.equal(
            await page.locator("html").getAttribute("data-presentation-mode"),
            "basic",
          );
        }
      } else if (item.name === "world-load-without-webgl") {
        await page.locator(".spatial-world-universe").waitFor();
        await page
          .getByRole("button", { name: "Switch to Basic mode", exact: true })
          .click();
        await page.locator(".app-shell").waitFor();
      } else if (item.name.startsWith("studio")) {
        const trigger = page.locator(".spatial-portal-btn").first();
        await trigger.waitFor();
        assert.equal(
          requests.filter((path) => /spatial-language-hub/.test(path)).length,
          0,
        );
        await trigger.click();
        const dialog = page.getByRole("dialog", {
          name: "3D Spatial Language Hub",
          exact: true,
        });
        await dialog.waitFor();
        await page.waitForFunction(() =>
          performance
            .getEntriesByType("resource")
            .some((entry) => entry.name.includes("spatial-language-hub")),
        );
        if (item.block)
          await dialog
            .getByRole("status")
            .filter({ hasText: "Unable to load 3D" })
            .waitFor();
        else await dialog.locator(".spatial-hub-wrapper").waitFor();
        const box = await dialog
          .getByRole("button", { name: "Đóng 3D Studio", exact: true })
          .boundingBox();
        const viewport = page.viewportSize()!;
        assert.ok(
          box &&
            box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= viewport.width &&
            box.y + box.height <= viewport.height,
          "Studio close button must fit inside the viewport",
        );
        await dialog
          .getByRole("button", { name: "Đóng 3D Studio", exact: true })
          .click();
        await dialog.waitFor({ state: "detached" });
        assert.equal(
          await trigger.evaluate(
            (element) => element === document.activeElement,
          ),
          true,
        );
        assert.equal(
          await page.evaluate(() =>
            document.documentElement.hasAttribute("data-3d-modal-open"),
          ),
          false,
        );
      } else {
        await page.locator(".app-shell").waitFor();
        await page.locator(".assistant-bubble").click();
        await page.locator(".assistant-panel").waitFor();
      }
      assert.deepEqual(errors, [], "scene failure must not crash the page");
      results.push({ name: item.name, passed: true, requests });
    } catch (error) {
      if (item.name.startsWith("studio")) {
        const geometry = await page
          .locator(".spatial-modal-close")
          .evaluate((element) => {
            const rows = [];
            for (
              let node: Element | null = element;
              node;
              node = node.parentElement
            ) {
              const box = node.getBoundingClientRect(),
                style = getComputedStyle(node);
              rows.push({
                tag: node.tagName,
                class: node.className,
                x: box.x,
                y: box.y,
                width: box.width,
                height: box.height,
                position: style.position,
                transform: style.transform,
                filter: style.filter,
                backdropFilter: style.backdropFilter,
                overflow: style.overflow,
              });
            }
            return rows;
          })
          .catch(() => []);
        writeFileSync(
          resolve(out, item.name + "-geometry.json"),
          JSON.stringify(geometry, null, 2),
        );
      }
      results.push({
        name: item.name,
        passed: false,
        error: String(error),
        requests,
      });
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
console.log(
  JSON.stringify(
    results.map(({ requests, ...result }) => result),
    null,
    2,
  ),
);
assert.ok(
  results.length ===
    cases.filter(
      (item) =>
        !process.env.DEFERRED_CASE || item.name === process.env.DEFERRED_CASE,
    ).length && results.every((result) => result.passed),
);
