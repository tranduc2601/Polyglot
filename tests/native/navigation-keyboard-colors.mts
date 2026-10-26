import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";

const base = process.env.NAVIGATION_QA_URL ?? "http://127.0.0.1:5189";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190", "http://127.0.0.1:5191"].includes(base));
const extended = process.env.NAVIGATION_EXTENDED === "1";
const viewportCases: [number, number][] = extended
  ? [[320, 100], [768, 100], [1920, 100],
    ...[320, 375, 768, 1280, 1920].map(width => [width, 200] as [number, number])]
  : [[375, 100], [1280, 100]];
const scenarios = (["vi", "en", "zh"] as const).flatMap(locale =>
  viewportCases.flatMap(([width, textPercent]) => (["none", "active"] as const)
    .map(forcedColors => ({ locale, width, textPercent, forcedColors }))));
const selected = scenarios.filter(row => !process.env.NAVIGATION_CASE ||
  [row.locale, row.width, row.textPercent, row.forcedColors].join(":") === process.env.NAVIGATION_CASE);
assert.ok(selected.length > 0, "Requested scenario must exist in the selected matrix");
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
const results: Record<string, unknown>[] = [];
try {
  for (const { locale, width, textPercent, forcedColors } of selected) {
        const context = await browser.newContext({
          viewport: { width, height: 900 }, reducedMotion: "reduce", forcedColors,
        });
        await context.addInitScript(() => {
          localStorage.setItem("polyglot.presentation.active", "basic");
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (
            this: HTMLCanvasElement, type: string, ...args: any[]
          ) {
            return type.startsWith("webgl") ? null : (original as any).call(this, type, ...args);
          } as typeof original;
        });
        let user = { id: "a0710000-0000-4000-8000-000000000001", name: "Navigation fixture",
          email: "navigation@example.invalid", role: "learner", uiLocale: locale,
          timezone: "Asia/Saigon", themeMode: "light", presentationMode: "basic",
          ageAssurance: "unverified", dateOfBirth: "2000-01-01" };
        const writes: string[] = [], errors: string[] = [], unexpected: string[] = [];
        await context.route("**/*", async route => {
          const request = route.request(), url = new URL(request.url());
          if (url.origin !== base) {
            if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
            return route.abort();
          }
          if (!url.pathname.startsWith("/api/")) return route.continue();
          const path = url.pathname.replace("/api/v1", "");
          let data: unknown;
          if (request.method() !== "GET") writes.push(path);
          if (path === "/me") data = user;
          else if (path === "/me/preferences" && request.method() === "PATCH") {
            user = { ...user, ...request.postDataJSON() }; data = user;
          } else if (request.method() === "GET" &&
            ["/history", "/work/history", "/tutor/speaking/history", "/library"].includes(path)) data = [];
          else if (path === "/library/search" && request.method() === "GET") data = { resources: [], remoteStatus: "disabled" };
          else {
            unexpected.push(request.method() + " " + path);
            return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
          }
          return route.fulfill({ json: { data } });
        });
        const page = await context.newPage();
        page.setDefaultTimeout(7000);
        page.on("pageerror", error => errors.push(error.message));
        let menuKind = "", focusAfterEscape: unknown, focusStyle: unknown;
        const closingFailures: string[] = [];
        try {
          const t = translator(locale);
          await page.goto(base + "/#history");
          if (textPercent === 200) await page.evaluate(() => {
            const root = document.documentElement;
            root.style.fontSize = parseFloat(getComputedStyle(root).fontSize) * 2 + "px";
          });
          assert.equal(await page.evaluate(() => matchMedia("(forced-colors: active)").matches), forcedColors === "active");
          const basicLibrary = page.locator(".sidebar").getByRole("button", { name: t("library"), exact: true });
          await basicLibrary.focus();
          await page.keyboard.press("Enter");
          await expect(page).toHaveURL(/#library$/);
          await page.locator(".sidebar").getByRole("button", { name: t("history"), exact: true }).focus();
          await page.keyboard.press("Enter");
          await expect(page).toHaveURL(/#history$/);
          await page.locator("[data-presentation-picker]").first().selectOption("cinematic");
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "cinematic");
          const moon = page.locator(".celestial-moon-button");
          if (await moon.count()) {
            menuKind = "floating-disclosure";
            await moon.focus();
            await page.keyboard.press("Enter");
            await expect(moon).toHaveAttribute("aria-expanded", "true");
            await page.keyboard.press("Shift+Tab");
            assert.ok(await page.evaluate(() => Boolean(document.activeElement?.closest(".celestial-moon-menu"))),
              "Keyboard must first move into the open navigation");
            await page.keyboard.press("Escape");
            await expect(moon).toHaveAttribute("aria-expanded", "false");
            focusAfterEscape = await page.evaluate(() => ({
              tag: document.activeElement?.tagName, className: document.activeElement?.getAttribute("class"),
            }));
            if (locale === "vi" && width === 375 && forcedColors === "active")
              await page.screenshot({ path: resolve(out, "floating-escape-forced.png"), fullPage: true });
            assert.ok(await moon.evaluate(node => document.activeElement === node),
              "Escape must return focus to the floating navigation trigger");
            await moon.hover();
            await expect(moon).toHaveAttribute("aria-expanded", "true");
            await page.keyboard.press("Escape");
            await expect(moon).toHaveAttribute("aria-expanded", "false");
            if (await page.locator(".celestial-moon-menu").isVisible())
              closingFailures.push("Escape with pointer over widget leaves dismissed popup visible");
            await page.mouse.move(0, 0);
            const outside = page.locator(".workspace select").last();
            await outside.focus(); await page.keyboard.press("Escape");
            await expect(outside).toBeFocused();
            await moon.focus(); await page.keyboard.press("Enter");
            await expect(moon).toHaveAttribute("aria-expanded", "true");
          } else menuKind = "static-dock";
          const navigation = page.locator(menuKind === "floating-disclosure" ? ".celestial-moon-widget" : ".spatial-dock");
          const library = navigation.getByRole("menuitem", { name: t("library"), exact: true });
          await library.focus();
          focusStyle = await library.evaluate(node => {
            const style = getComputedStyle(node);
            return { color: style.color, background: style.backgroundColor,
              outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth, outlineColor: style.outlineColor };
          });
          await expect(library).toBeFocused();
          if (menuKind === "floating-disclosure") {
            const geometry = await page.locator(".celestial-moon-menu").evaluate(node => {
              const bounds = node.getBoundingClientRect();
              return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom,
                viewportWidth: innerWidth, viewportHeight: innerHeight,
                horizontalOverflow: node.scrollWidth - node.clientWidth };
            });
            assert.ok(geometry.left >= -1 && geometry.right <= geometry.viewportWidth + 1 &&
              geometry.top >= -1 && geometry.bottom <= geometry.viewportHeight + 1,
              "Popup must stay within the viewport: " + JSON.stringify(geometry));
            if (geometry.horizontalOverflow > 1) {
              const overflow = await page.locator(".celestial-moon-menu").evaluate(menu => {
                const bounds = menu.getBoundingClientRect();
                return [...menu.querySelectorAll("*")].map(node => {
                  const box = node.getBoundingClientRect(), style = getComputedStyle(node);
                  return { className: node.getAttribute("class"), left: box.left - bounds.left,
                    right: box.right - bounds.left, width: box.width,
                    minWidth: style.minWidth, whiteSpace: style.whiteSpace, flexShrink: style.flexShrink };
                }).filter(row => row.right > bounds.width - 1);
              });
              if (locale === "vi" && width === 375 && forcedColors === "active")
                await page.screenshot({ path: resolve(out, "navigation-overflow-text200.png"), fullPage: true });
              assert.fail("Popup contents must wrap without horizontal overflow: " + JSON.stringify({ geometry, overflow }));
            }
          }
          if (menuKind === "floating-disclosure") {
            const roleLines = await page.locator(".moon-user-role").evaluate(node => {
              const range = document.createRange();
              range.selectNodeContents(node);
              return new Set([...range.getClientRects()].map(box => box.top)).size;
            });
            assert.equal(roleLines, 1, "Account role must remain one readable line");
          }
          if (menuKind === "floating-disclosure") {
            const clipped = await page.locator(".moon-nav-item").evaluateAll(buttons => buttons.flatMap(button => {
              const label = button.querySelector(".moon-item-label")!;
              const box = button.getBoundingClientRect(), text = label.getBoundingClientRect();
              return text.top < box.top - 1 || text.bottom > box.bottom + 1
                ? [{ label: label.textContent, buttonHeight: box.height, labelHeight: text.height,
                  computedHeight: getComputedStyle(button).height }] : [];
            }));
            assert.deepEqual(clipped, [], "Wrapped labels must remain inside their own buttons");
          }
          if (menuKind === "floating-disclosure" && forcedColors === "active")
            assert.match(await page.locator(".celestial-moon-menu").evaluate(node => getComputedStyle(node).backgroundColor),
              /^rgb\([\d, ]+\)$/, "Forced-colors popup must have an opaque system background");
          if (locale === "vi" && width === 375 && forcedColors === "active")
            await page.screenshot({ path: resolve(out, "navigation-open-forced.png"), fullPage: true });
          await page.keyboard.press("Enter");
          await expect(page).toHaveURL(/#library$/);
          if (menuKind === "floating-disclosure") {
            await expect(moon).toHaveAttribute("aria-expanded", "false");
            if (!(await moon.evaluate(node => document.activeElement === node)))
              closingFailures.push("Route activation hides the focused menu item without restoring focus");
            assert.deepEqual(closingFailures, []);
          }
          await page.locator("[data-presentation-picker]").first().selectOption("basic");
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", "basic");
          assert.deepEqual(writes, ["/me/preferences", "/me/preferences"]);
          assert.deepEqual(unexpected, []); assert.deepEqual(errors, []);
          results.push({ locale, width, textPercent, forcedColors, menuKind, passed: true, focusAfterEscape, focusStyle,
            basicAndCinematicKeyboardActivation: true, escapeFocusApplicable: menuKind === "floating-disclosure" });
        } catch (error) {
          results.push({ locale, width, textPercent, forcedColors, menuKind, passed: false, error: String(error),
            focusAfterEscape, focusStyle, writes, unexpected, errors });
        } finally {
          await context.close();
          writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
        }
      }
} finally { await browser.close(); }
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, selected.length);
assert.ok(results.every(row => row.passed));
