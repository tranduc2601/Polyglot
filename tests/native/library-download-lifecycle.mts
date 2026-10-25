import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect, type Download } from "@playwright/test";
import { translator } from "../../apps/web/src/i18n.js";
const base = process.env.LIBRARY_LIFECYCLE_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const scenario of [
    "active-mode-switch",
    "leave-before-response",
    "logout-before-response",
  ]) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    await context.addInitScript(() => {
      localStorage.setItem("polyglot.presentation.active", "basic");
      const audit = {
        consumed: false,
        aborted: false,
        anchors: 0,
        created: [] as string[],
        revoked: [] as string[],
      };
      (window as any).__downloadAudit = audit;
      const create = URL.createObjectURL.bind(URL),
        revoke = URL.revokeObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        audit.created.push(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        audit.revoked.push(url);
        revoke(url);
      };
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) audit.anchors++;
        return click.call(this);
      };
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: any[]
      ) {
        return type.startsWith("webgl")
          ? null
          : (original as any).call(this, type, ...args);
      } as typeof original;
      const fetch = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const download = /\/library\/[^/]+\/download$/.test(String(input));
        if (download)
          init?.signal?.addEventListener(
            "abort",
            () => {
              audit.aborted = true;
            },
            { once: true },
          );
        const response = await fetch(
          input,
          download ? { ...init, signal: undefined } : init,
        );
        if (download) {
          const json = response.json.bind(response);
          response.json = async () => {
            const body = await json();
            audit.consumed = true;
            return body;
          };
        }
        return response;
      };
    });
    let user = {
      id: "a0660000-0000-4000-8000-000000000001",
      name: "Library fixture",
      email: "library@example.invalid",
      role: "learner",
      uiLocale: "en",
      timezone: "Asia/Saigon",
      themeMode: "light",
      presentationMode: "basic",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
    };
    const resource = "a0660000-0000-4000-8000-000000000011",
      content = "Owned fixture notes — English 中文.";
    let release!: () => void,
      requested = false,
      loggedOut = false;
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const unexpected: string[] = [],
      errors: string[] = [],
      writes: string[] = [];
    await context.route("**/*", async (route) => {
      const request = route.request(),
        url = new URL(request.url());
      if (url.origin !== base) {
        if (url.origin !== "https://fonts.googleapis.com")
          unexpected.push("external");
        return route.abort();
      }
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const path = url.pathname.replace("/api/v1", "");
      if (request.method() !== "GET") writes.push(path);
      let data: unknown;
      if (path === "/me" && loggedOut)
        return route.fulfill({
          status: 401,
          json: { error: { code: "UNAUTHENTICATED" } },
        });
      if (path === "/auth/logout" && request.method() === "POST") {
        loggedOut = true;
        data = {};
      } else if (path === "/me") data = user;
      else if (path === "/me/preferences" && request.method() === "PATCH") {
        user = { ...user, ...request.postDataJSON() };
        data = user;
      } else if (path === "/library")
        data = [
          {
            id: resource,
            metadata: {
              id: resource,
              title: "Owned notes",
              source: "Fixture",
              license: "Fixture",
              url: "",
            },
          },
        ];
      else if (path === "/library/search")
        data = { resources: [], remoteStatus: "disabled" };
      else if (path === "/feedback") data = { items: [], nextCursor: null };
      else if (path === "/library/" + resource + "/download") {
        requested = true;
        await gate;
        data = { filename: "fixture-notes.txt", content };
      } else {
        unexpected.push(request.method() + " " + path);
        return route.fulfill({
          status: 500,
          json: { error: { code: "UNEXPECTED" } },
        });
      }
      return route.fulfill({ json: { data } });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", (error) => errors.push(error.message));
    const downloads: string[] = [];
    page.on("download", (download) =>
      downloads.push(download.suggestedFilename()),
    );
    let observed: unknown;
    try {
      await page.goto(base + "/#library");
      const t = translator("en");
      await page
        .getByRole("button", { name: t("download"), exact: true })
        .click();
      await expect.poll(() => requested).toBe(true);
      let download: Promise<Download> | undefined;
      if (scenario === "leave-before-response") {
        await page.evaluate(() => {
          location.hash = "settings";
        });
        await expect(page.locator(".product-feedback")).toBeVisible();
      } else if (scenario === "logout-before-response") {
        await page
          .getByRole("button", { name: t("logout"), exact: true })
          .click();
        await expect(page.locator("input[type=email]")).toBeVisible();
      } else {
        await page
          .locator("[data-presentation-picker]")
          .first()
          .evaluate((node) => {
            const select = node as HTMLSelectElement;
            select.value = "cinematic";
            select.dispatchEvent(new Event("change", { bubbles: true }));
          });
        await expect(page.locator("html")).toHaveAttribute(
          "data-presentation-mode",
          "cinematic",
        );
        download = page.waitForEvent("download");
      }
      release();
      await page.waitForFunction(
        () => (window as any).__downloadAudit.consumed,
      );
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      if (scenario === "active-mode-switch") {
        const file = await download!;
        assert.equal(file.suggestedFilename(), "fixture-notes.txt");
        const path = resolve(out, "downloaded-fixture.txt");
        await file.saveAs(path);
        assert.equal(readFileSync(path, "utf8"), content);
        await expect
          .poll(() =>
            page.evaluate(() => (window as any).__downloadAudit.revoked.length),
          )
          .toBe(1);
      }
      observed = await page.evaluate(() => (window as any).__downloadAudit);
      assert.equal(
        (observed as any).aborted,
        scenario !== "active-mode-switch",
      );
      assert.equal(
        (observed as any).anchors,
        scenario === "active-mode-switch" ? 1 : 0,
        "Leaving the library must prevent a late private download",
      );
      assert.equal(
        (observed as any).created.length,
        scenario === "active-mode-switch" ? 1 : 0,
      );
      assert.deepEqual(
        downloads,
        scenario === "active-mode-switch" ? ["fixture-notes.txt"] : [],
      );
      assert.deepEqual(
        writes,
        scenario === "active-mode-switch"
          ? ["/me/preferences"]
          : scenario === "logout-before-response"
            ? ["/auth/logout"]
            : [],
      );
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      results.push({ scenario, passed: true, observed });
    } catch (error) {
      results.push({
        scenario,
        passed: false,
        error: String(error),
        observed,
        downloads,
        errors,
        unexpected,
        writes,
      });
    } finally {
      release();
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
assert.equal(results.length, 3);
assert.ok(results.every((row) => row.passed));
