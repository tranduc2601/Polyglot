import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires owned native QA services");
const headers = () => ({ origin: process.env.E2E_BASE_URL! });
async function prepare(page: Page, courseId: string) {
  expect(
    (
      await page.request.post("/api/v1/auth/register", {
        headers: headers(),
        data: {
          name: "Phonetics learner",
          email: `phonetics-${randomUUID()}@example.invalid`,
          password: "native-phonetics-password",
          uiLocale: "en",
          dateOfBirth: "2000-01-01",
        },
      })
    ).status(),
  ).toBe(201);
  const enrollment = await page.request.post("/api/v1/enrollments", {
    headers: headers(),
    data: { courseId, goals: [] },
  });
  expect(enrollment.status()).toBe(201);
  const placement = await page.request.post("/api/v1/placement", {
    headers: headers(),
    data: { courseId },
  });
  expect(placement.status()).toBe(201);
  const issued = (await placement.json()).data;
  expect(
    (
      await page.request.post(`/api/v1/attempts/${issued.id}/submit`, {
        headers: headers(),
        data: { answers: {} },
      })
    ).status(),
  ).toBe(200);
  return (await enrollment.json()).data;
}

for (const [language, course, lesson, reading] of [
  ["en", "en-everyday", "en-introductions", "/ˈstuːdənt/"],
  ["zh", "zh-foundations", "zh-greetings", "nǐ"],
] as const) {
  test(`${language}: native word phonetics survive reload and UI locale changes without changing audio or exam payloads`, async ({
    page,
  }) => {
    await prepare(page, course);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/#lesson/${lesson}`);
    const section = page.locator("#lesson-pronunciation");
    const toggle = page.getByRole("checkbox", {
      name: "Show IPA / Pinyin during practice",
      exact: true,
    });
    await expect(toggle).toBeEnabled();
    await expect(section.locator("rt").first()).toHaveText(reading);
    await expect(section.locator("ruby").first().locator("rp")).toHaveCount(2);
    await page
      .locator(".lesson-contents")
      .getByRole("button", { name: "Pronunciation coaching", exact: true })
      .click();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await mkdir("docs/screenshots", { recursive: true });
    await page.screenshot({
      path: `docs/screenshots/phonetics-${language}-375.png`,
    });
    const original = (
      await (await page.request.get(`/api/v1/lessons/${lesson}`)).json()
    ).data;
    await toggle.uncheck();
    await expect(section.locator("rt")).toHaveCount(0);
    await page.reload();
    await expect(toggle).not.toBeChecked();
    await expect(section.locator("rt")).toHaveCount(0);
    const profile = await page.request.patch("/api/v1/me/preferences", {
      headers: headers(),
      data: { uiLocale: "vi" },
    });
    expect(profile.status()).toBe(200);
    await page.reload();
    const translated = page.getByRole("checkbox", {
      name: "Hiện IPA / Pinyin khi luyện",
      exact: true,
    });
    await expect(translated).not.toBeChecked();
    await translated.check();
    await expect(section.locator("rt").first()).toHaveText(reading);
    await page.reload();
    await expect(translated).toBeChecked();
    const after = (
      await (await page.request.get(`/api/v1/lessons/${lesson}`)).json()
    ).data;
    expect(after.text).toBe(original.text);
    expect(
      after.unit.pronunciation.map((p: { text: string }) => p.text),
    ).toEqual(original.unit.pronunciation.map((p: { text: string }) => p.text));
    // At a narrower reflow width the complete source remains selectable and wraps.
    await page.setViewportSize({ width: 320, height: 720 });
    await page.addStyleTag({ content: "html{font-size:200%}" });
    await section.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await expect(section.locator("rt").first()).toBeVisible();
    const exam = await page.request.post("/api/v1/attempts", {
      headers: headers(),
      data: { lessonId: lesson, mode: "exam" },
    });
    expect(exam.status()).toBe(201);
    expect(await exam.text()).not.toMatch(
      /annotations|pinyin|sourceRevision|guide|rubric/,
    );
    await page.reload();
    await expect(section).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: /IPA/ })).toHaveCount(0);
  });
}

test("a failed preference save restores the previous display and course preferences share the same remembered choice", async ({
  page,
}) => {
  const enrollment = await prepare(page, "en-everyday");
  await page.goto("/#lesson/en-introductions");
  const toggle = page.getByRole("checkbox", {
    name: "Show IPA / Pinyin during practice",
    exact: true,
  });
  await expect(toggle).toBeEnabled();
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    `**/api/v1/enrollments/${enrollment.id}/preferences`,
    async (route) => {
      await held;
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: "AUTHORITY_UNAVAILABLE",
            message: "Please try again.",
          },
        }),
      });
    },
  );
  await toggle.uncheck();
  await expect(toggle).toBeDisabled();
  await expect(page.locator("#lesson-pronunciation rt")).toHaveCount(0);
  release();
  await expect(toggle).toBeEnabled();
  await expect(toggle).toBeChecked();
  await expect(page.locator("#lesson-pronunciation rt")).toHaveCount(2);
  await page.unrouteAll({ behavior: "wait" });
  await page.goto("/#courses/en-everyday");
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await expect(toggle).toBeEnabled();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await page.goto("/#lesson/en-introductions");
  await expect(toggle).not.toBeChecked();
  await expect(page.locator("#lesson-pronunciation rt")).toHaveCount(0);
});

test("advanced sentence IPA wraps word by word at a narrow width while original text stays intact", async ({
  page,
}) => {
  await prepare(page, "en-c2");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#lesson/en-c2-01");
  const section = page.locator("#lesson-pronunciation");
  await expect(section.locator("ruby").first()).toBeVisible();
  await page
    .locator(".lesson-contents")
    .getByRole("button", { name: "Pronunciation coaching", exact: true })
    .click();
  const source = await section
    .locator("h3")
    .first()
    .evaluate((e) => {
      const copy = e.cloneNode(true) as HTMLElement;
      copy.querySelectorAll("rt,rp").forEach((child) => child.remove());
      return copy.textContent;
    });
  expect(source).toBe(
    "We will REVIEW your objections; we have not promised to ACCEPT them.",
  );
  expect(await section.ariaSnapshot()).toContain("REVIEW");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.screenshot({
    path: "docs/screenshots/phonetics-sentence-375.png",
  });
});
