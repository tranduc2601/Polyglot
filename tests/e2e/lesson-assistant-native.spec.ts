import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.skip(
  !process.env.LEARNER_NATIVE_QA,
  "Requires the owned native learner QA stack",
);
async function scopedHistory(page: Page, lessonId = "zh-1-01") {
  const lesson = (
    await (await page.request.get(`/api/v1/lessons/${lessonId}`)).json()
  ).data;
  return page.request.post("/api/v1/tutor/threads/resolve", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: { scope: { kind: "lesson", lessonId, version: lesson.version } },
  });
}

test.beforeEach(async ({ page }) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  const register = await page.request.post("/api/v1/auth/register", {
    headers,
    data: {
      name: "Lesson assistance learner",
      email: `assistance-${randomUUID()}@example.invalid`,
      password: "native-assistance-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(register.status()).toBe(201);
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "zh-1", goals: [] },
  });
  const placement = await page.request.post("/api/v1/placement", {
    headers,
    data: { courseId: "zh-1" },
  });
  expect(placement.status()).toBe(201);
  const issued = (await placement.json()).data;
  const submitted = await page.request.post(
    `/api/v1/attempts/${issued.id}/submit`,
    { headers, data: { answers: {} } },
  );
  expect(submitted.status()).toBe(200);
});

test("a lesson opens a round bottom-right assistant with accessible close and usable mobile bounds", async ({
  page,
}) => {
  await page.goto("/#lesson/zh-1-01");
  const open = page.getByRole("button", {
    name: "Lesson assistant",
    exact: true,
  });
  await expect(open).toBeVisible();
  const box = await open.boundingBox();
  const view = page.viewportSize()!;
  expect(box!.x).toBeGreaterThan(view.width - 120);
  expect(box!.y).toBeGreaterThan(view.height - 120);
  await open.click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: ".data/learner-experience/assistant-desktop.png",
  });
  await expect(
    dialog.getByRole("textbox", { name: "Your question", exact: true }),
  ).toBeFocused();
  await page.setViewportSize({ width: 320, height: 560 });
  const mobile = await dialog.boundingBox();
  expect(mobile!.width).toBeLessThanOrEqual(320);
  expect(mobile!.height).toBeLessThanOrEqual(560);
  await page.screenshot({
    path: ".data/learner-experience/assistant-mobile.png",
  });
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, "height", {
      configurable: true,
      value: 230,
    });
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(dialog).toHaveClass(/assistant-keyboard/);
  const send = dialog.getByRole("button", { name: "Ask", exact: true });
  await expect(send).toBeVisible();
  const keyboardSend = await send.boundingBox();
  expect(keyboardSend!.y + keyboardSend!.height).toBeLessThanOrEqual(230);
  await dialog
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(open).toBeFocused();
});

test("real assistance answers different questions, restores owned lesson history and locks the bubble during exams", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/#lesson/zh-1-01");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  const field = dialog.getByRole("textbox", {
    name: "Your question",
    exact: true,
  });
  await field.fill("Tôi không hiểu câu 我姓李 nghĩa là gì?");
  const response = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/chat") && r.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  const result = await response;
  expect(result.status()).toBe(200);
  expect(result.request().postDataJSON().locale).toBe("vi");
  const answer = (await result.json()).data.answer;
  await expect(dialog.locator(".assistant-answer").last()).toHaveText(answer);
  await field.fill("Why do I use 我叫林月 for a full name?");
  const second = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/chat") && r.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  const next = await second;
  expect(next.status()).toBe(200);
  expect(next.request().postDataJSON().locale).toBe("en");
  expect((await next.json()).data.answer).not.toBe(answer);
  await page.reload();
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(2);
  await dialog
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  await page.getByRole("button", { name: "Self test", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Lesson assistant", exact: true }),
  ).toHaveCount(1);
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(0);
  await expect(dialog).toContainText("Help is locked");
  const history = await scopedHistory(page);
  expect(history.status()).toBe(403);
});

test("a late reply cannot enter another lesson", async ({ page }) => {
  await page.goto("/#lesson/zh-1-01");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>((r) => (release = r)),
    start = new Promise<void>((r) => (entered = r));
  await page.route("**/api/v1/tutor/chat", async (route) => {
    entered();
    await gate;
    await route
      .fulfill({
        json: {
          data: {
            answer: "PRIVATE OLD LESSON ANSWER",
            source: "curriculum",
            lessonId: "zh-1-01",
            lessonVersion: 2,
          },
        },
      })
      .catch(() => {});
  });
  await dialog
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("What does 你好 mean?");
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  await start;
  await page.goto("/#lesson/zh-1-02");
  release();
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(0);
  await expect(
    page.getByText("PRIVATE OLD LESSON ANSWER", { exact: true }),
  ).toHaveCount(0);
});

test("a late reply cannot enter a different signed-in account", async ({
  page,
}) => {
  await page.goto("/#lesson/zh-1-01");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>((r) => (release = r)),
    start = new Promise<void>((r) => (entered = r));
  await page.route("**/api/v1/tutor/chat", async (route) => {
    entered();
    await gate;
    await route
      .fulfill({
        json: {
          data: {
            answer: "PRIVATE OLD ACCOUNT ANSWER",
            source: "curriculum",
            lessonId: "zh-1-01",
            lessonVersion: 2,
          },
        },
      })
      .catch(() => {});
  });
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("What does 你好 mean?");
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  await start;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  const registered = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Other learner",
      email: `assistant-other-${randomUUID()}@example.invalid`,
      password: "other-assistant-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(registered.status()).toBe(201);
  await page.reload();
  await page.goto("/#lesson/zh-1-01");
  release();
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(0);
  await expect(
    page.getByText("PRIVATE OLD ACCOUNT ANSWER", { exact: true }),
  ).toHaveCount(0);
});

test("retry after a lost server reply returns one saved answer and one history entry", async ({
  page,
}) => {
  await page.goto("/#lesson/zh-1-01");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  let lost = true;
  await page.route("**/api/v1/tutor/chat", async (route) => {
    if (lost) {
      lost = false;
      const reply = await route.fetch();
      expect(reply.status()).toBe(200);
      await route.abort("failed");
    } else await route.continue();
  });
  await dialog
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("Why is 我姓李 used for a surname?");
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(1);
  const history = await scopedHistory(page);
  expect(history.status()).toBe(200);
  expect((await history.json()).data.messages).toHaveLength(1);
});

test("an advanced Mandarin question uses actual bounded local AI selection with authored evidence", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.goto("/#lesson/zh-9-07");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("原信里的“尚未确信”和“证明无效”为什么不能互换？请指出关键英文。");
  const reply = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/chat") && r.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  const result = await reply;
  expect(result.status()).toBe(200);
  const data = (await result.json()).data;
  expect(data.liveAI).toBe(true);
  expect(data.source).toBe("ai_selected_curriculum");
  expect(data.answer).toContain("not yet convinced");
  expect(data.answer).not.toContain("prove invalid");
  await expect(dialog.locator(".assistant-answer").last()).toHaveText(
    data.answer,
  );
});

test("cancelling a real request releases capacity without saving an answer", async ({
  page,
}) => {
  await page.goto("/#lesson/zh-9-07");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("原信里的“尚未确信”和“证明无效”为什么不能互换？请指出关键英文。");
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get("/api/v1/capabilities")).json()).data
          .tutor.active,
      { intervals: [50, 100, 100], timeout: 2500 },
    )
    .toBe(1);
  await dialog
    .getByRole("button", { name: "Cancel request", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get("/api/v1/capabilities")).json()).data
          .tutor.active,
      { intervals: [50, 100, 100], timeout: 4000 },
    )
    .toBe(0);
  const history = await scopedHistory(page, "zh-9-07");
  expect(history.status()).toBe(200);
  expect((await history.json()).data.messages).toHaveLength(0);
  await expect(
    dialog.getByRole("textbox", { name: "Your question", exact: true }),
  ).toBeEditable();
});
