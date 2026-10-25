import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { feedbackCopy } from "../../apps/web/src/product-feedback.js";

const base = process.env.FEEDBACK_PARITY_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const locale of ["vi", "en", "zh"] as const)
    for (const width of [375, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      await context.addInitScript(() => {
        localStorage.setItem("polyglot.presentation.active", "basic");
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
      });
      let user = {
        id: "a0650000-0000-4000-8000-000000000001",
        name: "Feedback fixture",
        email: "feedback@example.invalid",
        role: "learner",
        uiLocale: locale,
        timezone: "Asia/Saigon",
        themeMode: "light",
        presentationMode: "basic",
        ageAssurance: "unverified",
        dateOfBirth: "2000-01-01",
      };
      const text = "Fixture feedback that must survive a temporary failure.";
      const writes: { path: string; body: any }[] = [],
        unexpected: string[] = [],
        errors: string[] = [];
      let release!: () => void,
        firstRequested = false,
        saved = false;
      const gate = new Promise<void>((done) => {
        release = done;
      });
      const item = {
        id: "a0650000-0000-4000-8000-000000000011",
        category: "bug",
        message: text,
        pageRef: "/settings",
        status: "new",
        revision: 0,
        createdAt: new Date().toISOString(),
      };
      await context.route("**/*", async (route) => {
        const request = route.request(),
          url = new URL(request.url());
        if (url.origin !== base) {
          if (url.origin !== "https://fonts.googleapis.com")
            unexpected.push("external resource");
          return route.abort();
        }
        if (!url.pathname.startsWith("/api/")) return route.continue();
        const path = url.pathname.replace("/api/v1", "");
        if (request.method() !== "GET")
          writes.push({ path, body: request.postDataJSON() });
        let data: unknown;
        if (path === "/me") data = user;
        else if (path === "/me/preferences" && request.method() === "PATCH") {
          user = { ...user, ...request.postDataJSON() };
          data = user;
        } else if (path === "/feedback" && request.method() === "GET")
          data = { items: saved ? [item] : [], nextCursor: null };
        else if (path === "/feedback" && request.method() === "POST") {
          const body = request.postDataJSON();
          assert.equal(body.message, text);
          assert.equal(body.category, "bug");
          assert.equal(body.pageRef, "/settings");
          const sends = writes.filter((row) => row.path === "/feedback");
          if (sends.length === 1) {
            firstRequested = true;
            await gate;
            return route.fulfill({
              status: 503,
              json: {
                error: {
                  code: "SERVICE_UNAVAILABLE",
                  message: "Fixture unavailable",
                },
              },
            });
          }
          assert.equal(sends.length, 2);
          assert.deepEqual(body, sends[0]!.body);
          saved = true;
          data = item;
        } else {
          unexpected.push(request.method() + " " + path);
          return route.fulfill({
            status: 500,
            json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } },
          });
        }
        return route.fulfill({ json: { data } });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", (error) => errors.push(error.message));
      const copy = feedbackCopy(locale);
      try {
        await page.goto(base + "/#settings");
        const form = page.locator(".product-feedback");
        const message = form.getByRole("textbox", {
          name: copy.message,
          exact: true,
        });
        await form
          .getByRole("combobox", { name: copy.category, exact: true })
          .selectOption("bug");
        await message.fill(text);
        const node = await message.elementHandle();
        const mode = async (value: string) => {
          await page
            .locator("[data-presentation-picker]")
            .first()
            .evaluate((node, value) => {
              const select = node as HTMLSelectElement;
              select.value = value;
              select.dispatchEvent(new Event("change", { bubbles: true }));
            }, value);
          await expect(page.locator("html")).toHaveAttribute(
            "data-presentation-mode",
            value,
          );
          assert.ok(await node!.evaluate((node) => node.isConnected));
          await expect(message).toHaveValue(text);
        };
        await mode("cinematic");
        await form
          .getByRole("button", { name: copy.send, exact: true })
          .click();
        await expect.poll(() => firstRequested).toBe(true);
        await expect(message).toBeDisabled();
        await mode("basic");
        await expect(message).toBeDisabled();
        release();
        await expect(
          form.getByRole("button", { name: copy.retry, exact: true }),
        ).toBeEnabled();
        await expect(message).toHaveValue(text);
        const key = "polyglot.feedback." + user.id;
        const pending = await page.evaluate(
          (key) => localStorage.getItem(key),
          key,
        );
        assert.ok(pending);
        assert.deepEqual(
          JSON.parse(pending).input,
          writes.find((row) => row.path === "/feedback")!.body,
        );
        await page.reload();
        await expect(message).toHaveValue(text);
        await expect(
          form.getByRole("combobox", { name: copy.category, exact: true }),
        ).toHaveValue("bug");
        await form
          .getByRole("button", { name: copy.retry, exact: true })
          .click();
        await expect(
          form.getByRole("status").filter({ hasText: copy.received }),
        ).toHaveText(copy.received);
        await expect(message).toHaveValue("");
        await expect(form.locator(".feedback-item")).toHaveCount(1);
        await expect(form.locator(".feedback-item")).toContainText(text);
        assert.equal(
          await page.evaluate((key) => localStorage.getItem(key), key),
          null,
        );
        assert.deepEqual(
          writes.map((row) => row.path),
          ["/me/preferences", "/feedback", "/me/preferences", "/feedback"],
        );
        assert.deepEqual(errors, []);
        assert.deepEqual(unexpected, []);
        results.push({
          locale,
          width,
          passed: true,
          sameInputAcrossModes: true,
          pendingDisabledAcrossModes: true,
          failedDraftReloaded: true,
          retrySameRequest: true,
          successfulPendingCleared: true,
          visibleFeedbackRows: 1,
        });
      } catch (error) {
        results.push({
          locale,
          width,
          passed: false,
          error: String(error),
          formDiagnostic: await page
            .locator(".product-feedback")
            .evaluateAll((nodes) =>
              nodes.map((node) => ({
                text: node.textContent,
                controls: [...node.querySelectorAll("select,textarea")].map(
                  (control) => ({
                    tag: control.tagName,
                    label: control.parentElement?.textContent,
                  }),
                ),
              })),
            ),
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
assert.equal(results.length, 6);
assert.ok(results.every((row) => row.passed));
