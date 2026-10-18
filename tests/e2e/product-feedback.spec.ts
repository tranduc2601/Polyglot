import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, mkdir } from "node:fs/promises";
import { feedbackCopy } from "../../apps/web/src/product-feedback.js";
import { openDatabase } from "../../packages/runtime/database.js";
import type { Locale } from "../../packages/contracts/index.js";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires owned native QA services");
const headers = () => ({ origin: process.env.E2E_BASE_URL! });
async function register(page: Page, locale: Locale = "en") {
  const credentials = {
    email: `feedback-native-${randomUUID()}@example.invalid`,
    password: "feedback-native-password",
  };
  const response = await page.request.post("/api/v1/auth/register", {
    headers: headers(),
    data: {
      ...credentials,
      name: "Feedback learner",
      uiLocale: locale,
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
  return credentials;
}
test("feedback gateway routes owned submissions to Identity and returns persisted history", async ({
  page,
}) => {
  await register(page);
  const response = await page.request.post("/api/v1/feedback", {
    headers: headers(),
    data: {
      requestId: randomUUID(),
      category: "suggestion",
      message: "Please improve lesson bookmark navigation.",
      pageRef: "/settings",
    },
  });
  expect(response.status()).toBe(201);
  const id = (await response.json()).data.id;
  const history = (await (await page.request.get("/api/v1/feedback")).json())
    .data;
  expect(history.items).toHaveLength(1);
  expect(history.items[0].id).toBe(id);
});

for (const locale of ["vi", "en", "zh"] as const)
  test(`${locale}: feedback retries a lost acknowledgement across reload without duplicate content or executable markup`, async ({
    page,
  }) => {
    const credentials = await register(page, locale),
      copy = feedbackCopy(locale);
    await page.addInitScript(
      (value) => localStorage.setItem("polyglot.locale", value),
      locale,
    );
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/#settings");
    const panel = page.getByRole("region", { name: copy.title, exact: true });
    const message = `Feedback ${locale}: improve lesson bookmarks. <img src=x onerror="window.feedbackXss=true">`;
    await panel
      .getByRole("textbox", { name: copy.message, exact: true })
      .fill(message);
    let first = true,
      requestId = "";
    await page.route("**/api/v1/feedback", async (route) => {
      if (route.request().method() !== "POST" || !first)
        return route.continue();
      first = false;
      requestId = route.request().postDataJSON().requestId;
      const accepted = await route.fetch();
      expect(accepted.status()).toBe(201);
      await route.abort("connectionreset");
    });
    await panel.getByRole("button", { name: copy.send, exact: true }).click();
    await expect(
      panel.getByRole("button", { name: copy.retry, exact: true }),
    ).toBeEnabled();
    await page.reload();
    await expect(
      panel.getByRole("textbox", { name: copy.message, exact: true }),
    ).toHaveValue(message);
    if (locale === "vi") {
      await page.request.post("/api/v1/auth/logout", { headers: headers() });
      await register(page, locale);
      await page.reload();
      await expect(
        panel.getByRole("textbox", { name: copy.message, exact: true }),
      ).toHaveValue("");
      await expect(
        panel.getByRole("button", { name: copy.send, exact: true }),
      ).toBeVisible();
      await page.request.post("/api/v1/auth/logout", { headers: headers() });
      const login = await page.request.post("/api/v1/auth/login", {
        headers: headers(),
        data: credentials,
      });
      expect(login.status()).toBe(200);
      await page.reload();
      await expect(
        panel.getByRole("textbox", { name: copy.message, exact: true }),
      ).toHaveValue(message);
    }
    const replay = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/feedback") && r.request().method() === "POST",
    );
    await panel.getByRole("button", { name: copy.retry, exact: true }).click();
    const response = await replay;
    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON().requestId).toBe(requestId);
    await expect(
      panel.getByRole("status").filter({ hasText: copy.received }),
    ).toHaveText(copy.received);
    await expect(panel.locator(".feedback-item")).toHaveCount(1);
    await expect(panel.locator(".feedback-item p")).toHaveText(message);
    await expect(panel.locator("img")).toHaveCount(0);
    expect(
      await page.evaluate(() => (window as any).feedbackXss),
    ).toBeUndefined();
    await expect(
      panel.getByRole("textbox", { name: copy.message, exact: true }),
    ).toHaveValue("");
    expect(
      (await (await page.request.get("/api/v1/feedback")).json()).data.items,
    ).toHaveLength(1);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    if (locale === "vi") {
      await mkdir("docs/screenshots", { recursive: true });
      await page.screenshot({
        path: "docs/screenshots/product-feedback-vi-375.png",
        fullPage: true,
      });
    }
  });

test("administrator triage persists and the learner sees each status while editors cannot open the queue", async ({
  page,
  browser,
}) => {
  await register(page);
  const message = `Native triage ${randomUUID()}: please improve course bookmarks.`;
  await page.goto("/#settings");
  const learner = page.getByRole("region", {
    name: "Product feedback",
    exact: true,
  });
  await learner
    .getByRole("textbox", { name: "Your feedback", exact: true })
    .fill(message);
  await learner
    .getByRole("button", { name: "Send feedback", exact: true })
    .click();
  await expect(learner.locator(".feedback-item")).toContainText("New");
  const adminContext = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL,
  });
  const admin = await adminContext.newPage();
  const adminCredentials = await register(admin);
  const user = (await (await admin.request.get("/api/v1/me")).json()).data;
  const env = JSON.parse(await readFile(".data/core-qa-env.json", "utf8"));
  const url = new URL(env.IDENTITY_DATABASE_URL);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.port).toBe("5449");
  expect(url.pathname).toBe("/coreqa_identity_6e5f768403");
  const db = await openDatabase({
    name: "feedback-native-owned-role",
    postgresUrl: url.toString(),
  });
  try {
    const elevated = await db.query(
      "UPDATE users SET role='admin' WHERE id=$1 AND email=$2 AND role='learner' RETURNING id",
      [user.id, adminCredentials.email],
    );
    expect(elevated.rows).toHaveLength(1);
    await admin.goto("/#admin");
    await admin
      .getByRole("button", { name: "Product feedback", exact: true })
      .click();
    const card = admin.locator(".feedback-item").filter({ hasText: message });
    await card.getByRole("button", { name: "Triage", exact: true }).click();
    await admin
      .getByRole("combobox", { name: "Feedback status", exact: true })
      .selectOption("triaged");
    await expect(card).toContainText("Triaged");
    await card
      .getByRole("button", { name: "Close feedback", exact: true })
      .click();
    await admin
      .getByRole("combobox", { name: "Feedback status", exact: true })
      .selectOption("closed");
    await expect(card).toContainText("Closed");
    await page.reload();
    await expect(learner.locator(".feedback-item")).toContainText("Closed");
    await admin
      .getByRole("combobox", { name: "Appearance", exact: true })
      .selectOption("dark");
    await admin.setViewportSize({ width: 375, height: 812 });
    await expect
      .poll(() =>
        admin.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      .toBe(true);
    await mkdir("docs/screenshots", { recursive: true });
    await admin.screenshot({
      path: "docs/screenshots/product-feedback-admin-375.png",
      fullPage: true,
    });
    await db.query("UPDATE users SET role='editor' WHERE id=$1 AND email=$2", [
      user.id,
      adminCredentials.email,
    ]);
    expect((await admin.request.get("/api/v1/admin/feedback")).status()).toBe(
      403,
    );
    await admin.reload();
    await expect(
      admin.getByRole("button", { name: "Product feedback", exact: true }),
    ).toHaveCount(0);
  } finally {
    await db.query("UPDATE users SET role='learner' WHERE id=$1 AND email=$2", [
      user.id,
      adminCredentials.email,
    ]);
    await db.close();
    await adminContext.close();
  }
});
