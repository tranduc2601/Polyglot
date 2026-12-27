import assert from "node:assert/strict";
import { chromium, expect, type Route } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/preference-account-boundary");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
const user = (id: string, name: string) => ({
  id,
  name,
  email: name + "@example.invalid",
  role: "learner",
  uiLocale: "en",
  timezone: "Asia/Saigon",
  dateOfBirth: "2000-01-01",
  ageAssurance: "unverified",
  themeMode: "light",
  presentationMode: "basic",
});
const sameAccount = process.env.PREFERENCE_SAME_ACCOUNT === "1";
const a = user("a0450000-0000-4000-8000-000000000001", "BoundaryA"),
  b = user(
    sameAccount ? a.id : "a0450000-0000-4000-8000-000000000002",
    "BoundaryB",
  );
let current: any = a,
  held: Route | undefined,
  heldReply: any,
  oldAborted = false,
  oldResponseSeen = false;
const writes: { owner: string; patch: any }[] = [],
  results: any[] = [],
  errors: string[] = [];
await context.addInitScript(() => {
  localStorage.clear();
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
if (sameAccount)
  await context.addInitScript({
    content: `
const nativeFetch=window.fetch;
let ignoredFirstPreference=false;
window.fetch=function(input,options){
 if(!ignoredFirstPreference&&String(input).endsWith("/me/preferences")){
  ignoredFirstPreference=true;
  return nativeFetch.call(this,input,{...options,signal:undefined});
 }
 return nativeFetch.call(this,input,options);
};
`,
  });
await context.route("**/api/v1/**", async (route) => {
  const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
  if (path === "/me/preferences") {
    const patch = route.request().postDataJSON();
    writes.push({ owner: current?.id, patch });
    if (current?.name === a.name) {
      held = route;
      heldReply = { ...a, ...patch };
      return;
    }
    current = { ...current, ...patch };
    return route.fulfill({ json: { data: current } });
  }
  if (path === "/auth/logout") {
    current = null;
    return route.fulfill({ json: { data: {} } });
  }
  if (path === "/auth/login") {
    current = b;
    return route.fulfill({ json: { data: { user: b } } });
  }
  if (path === "/me")
    return route.fulfill({
      status: current ? 200 : 401,
      json: current
        ? { data: current }
        : { error: { code: "UNAUTHENTICATED", message: "Sign in" } },
    });
  const data =
    path === "/dashboard"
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
          : ["/courses", "/enrollments"].includes(path)
            ? []
            : undefined;
  if (data === undefined)
    return route.fulfill({
      status: 404,
      json: {
        error: {
          code: "NOT_FOUND",
          message: "Unrelated fixture endpoint unavailable",
        },
      },
    });
  return route.fulfill({ json: { data } });
});
const page = await context.newPage();
page.on("response", async (response) => {
  if (response.url().endsWith("/me/preferences")) {
    const payload = await response.json().catch(() => null);
    if (payload?.data?.uiLocale === "vi") oldResponseSeen = true;
  }
});
page.on("pageerror", (error) => errors.push(error.stack ?? String(error)));
page.on("requestfailed", (request) => {
  if (
    request.url().endsWith("/me/preferences") &&
    request.failure()?.errorText.includes("ABORTED")
  )
    oldAborted = true;
});
const record = async (name: string, check: () => Promise<void>) => {
  try {
    await check();
    results.push({ name, passed: true });
  } catch (error) {
    results.push({ name, passed: false, error: String(error) });
  }
};
try {
  await page.goto(
    (process.env.DEFERRED_BASE_URL ?? "http://localhost:5188") + "/#settings",
  );
  await expect(page.locator(".sidebar-footer strong")).toHaveText(a.name);
  await page
    .locator('select[aria-label="Ngôn ngữ giao diện"]')
    .selectOption("vi");
  await expect.poll(() => Boolean(held)).toBe(true);
  await page.locator(".sidebar-footer button").click();
  await page.locator(".auth-layout").waitFor();
  await record("guest-not-held-by-old-account-save", () =>
    expect(page.locator("[data-presentation-picker]").first()).toBeEnabled({
      timeout: 1500,
    }),
  );
  await page.locator('.auth-form input[type="email"]').fill(b.email);
  await page
    .locator('.auth-form input[type="password"]')
    .fill("Boundary-fixture-only-2026");
  await page.locator(".auth-form form button").last().click();
  await expect(page.locator(".sidebar-footer strong")).toHaveText(b.name);
  await page.evaluate(() => {
    location.hash = "settings";
  });
  await expect(page.locator(".sidebar-footer strong")).toHaveText(b.name);
  const picker = page.locator("[data-presentation-picker]").first();
  await record("new-account-save-independent-of-old-request", async () => {
    await expect(picker).toBeEnabled({ timeout: 1500 });
    await picker.selectOption("cinematic");
    await expect
      .poll(() =>
        writes.some(
          (w) => w.owner === b.id && w.patch.presentationMode === "cinematic",
        ),
      )
      .toBe(true);
  });
  if (held) {
    await held.fulfill({ json: { data: heldReply } }).catch(() => {});
  }
  if (sameAccount) await expect.poll(() => oldResponseSeen).toBe(true);
  await page.waitForTimeout(200);
  await record("old-response-cannot-repaint-new-account", async () => {
    await expect(page.locator(".sidebar-footer strong")).toHaveText(b.name);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    assert.equal(
      await page.evaluate(() =>
        localStorage.getItem("polyglot.presentation.active"),
      ),
      writes.some(
        (w) => w.owner === b.id && w.patch.presentationMode === "cinematic",
      )
        ? "cinematic"
        : "basic",
    );
    assert.equal(
      await page.evaluate(
        (id) => localStorage.getItem("polyglot.presentation.account." + id),
        b.id,
      ),
      null,
    );
  });
  await record(
    sameAccount
      ? "stale-session-guard-without-fetch-cancellation"
      : "old-preference-fetch-cancelled-on-account-exit",
    async () => {
      if (sameAccount) assert.equal(oldAborted, false);
      else await expect.poll(() => oldAborted).toBe(true);
    },
  );
  assert.deepEqual(errors, []);
} catch (error) {
  results.push({
    name: "unexpected-error",
    passed: false,
    error: String(error),
    errors,
  });
} finally {
  await context.close();
  await browser.close();
  writeFileSync(
    resolve(out, "results.json"),
    JSON.stringify({ results, writes, oldAborted, oldResponseSeen }, null, 2),
  );
}
console.log(
  JSON.stringify({ results, writes, oldAborted, oldResponseSeen }, null, 2),
);
assert.ok(results.length === 4 && results.every((r) => r.passed));
