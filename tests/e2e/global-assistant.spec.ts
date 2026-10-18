import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires owned native QA services");
test("saved document AI explains actual text in Vietnamese, English and Chinese with verifiable source excerpts", async ({
  page,
}) => {
  test.setTimeout(120000);
  await learner(page);
  const saved = await page.request.post("/api/v1/library/save", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: { resourceId: "local-en-foundation" },
  });
  expect(saved.status()).toBe(201);
  const resourceId = (await saved.json()).data.id;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/#library/${resourceId}`);
  const panel = page.getByRole("dialog", {
    name: "Study assistant",
    exact: true,
  });
  const field = panel.getByRole("textbox", {
    name: "Your question",
    exact: true,
  });
  await expect(field).toBeEnabled();
  await field.fill('Từ "student" trong tài liệu nghĩa là gì?');
  const response = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/chat") && r.request().method() === "POST",
  );
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  const actual = await response;
  expect(actual.status()).toBe(200);
  const answer = (await actual.json()).data;
  expect(answer.source).toBe("ai_grounded_resource");
  expect(answer.liveAI).toBe(true);
  expect(answer.answer).toMatch(/học sinh|sinh viên|người học/iu);
  expect(answer.citations.length).toBeGreaterThan(0);
  await expect(panel.locator(".assistant-answer")).toHaveText(answer.answer);
  await panel.getByText("Source excerpts", { exact: true }).click();
  await expect(panel.locator("blockquote").first()).toContainText(
    answer.citations[0].excerpt,
  );
  const original = (
    await (
      await page.request.get(`/api/v1/library/${resourceId}/download`)
    ).json()
  ).data.content;
  for (const citation of answer.citations)
    expect(original).toContain(citation.excerpt);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await mkdir("docs/screenshots", { recursive: true });
  await page.screenshot({
    path: "docs/screenshots/assistant-resource-375.png",
  });
  const samples = [
    { locale: "vi", answer: answer.answer, citations: answer.citations },
  ];
  for (const sample of [
    {
      locale: "en",
      question: 'What is the speaker’s name in "My name is Lan"?',
      expected: /Lan/u,
    },
    {
      locale: "zh",
      question: "资料中“I am”在自我介绍时是什么意思？",
      expected: /我是|介绍自己|身份/u,
    },
  ]) {
    await expect(field).toBeEnabled();
    await field.fill(sample.question);
    const next = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/tutor/chat") &&
        r.request().method() === "POST",
    );
    await panel.getByRole("button", { name: "Ask", exact: true }).click();
    const reply = await next;
    expect(reply.status()).toBe(200);
    expect(reply.request().postDataJSON().locale).toBe(sample.locale);
    const data = (await reply.json()).data;
    expect(data.liveAI).toBe(true);
    expect(data.source).toBe("ai_grounded_resource");
    expect(data.answer).toMatch(sample.expected);
    for (const citation of data.citations)
      expect(original).toContain(citation.excerpt);
    samples.push({
      locale: sample.locale,
      answer: data.answer,
      citations: data.citations,
    });
  }
  await expect(field).toBeEnabled();
  await field.fill(
    'What does "student" mean, and what is the capital of France?',
  );
  const unsupported = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/chat") && r.request().method() === "POST",
  );
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  expect((await unsupported).status()).toBe(422);
  await expect(panel.locator(".assistant-answer")).toHaveCount(3);
  await mkdir(".data/task5-probes", { recursive: true });
  await writeFile(
    ".data/task5-probes/p04-document-language-quality.json",
    JSON.stringify(
      {
        verifiedAt: new Date().toISOString(),
        syntheticQaMaterial: true,
        samples,
      },
      null,
      2,
    ),
  );
});
test("Settings deletes legacy and scoped history and an open bubble can start a fresh conversation", async ({
  page,
}) => {
  await learner(page);
  await page.goto("/#settings");
  await page
    .getByRole("button", { name: "Study assistant", exact: true })
    .click();
  const panel = page.getByRole("dialog", {
    name: "Study assistant",
    exact: true,
  });
  const ask = async () => {
    await expect(panel.getByRole("textbox")).toBeEnabled();
    await panel
      .getByRole("textbox")
      .fill("How do I change the interface language?");
    const response = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/tutor/chat") &&
        r.request().method() === "POST",
    );
    await panel.getByRole("button", { name: "Ask", exact: true }).click();
    const answer = await response;
    expect(answer.status()).toBe(200);
    return (await answer.json()).data;
  };
  const before = await ask();
  const legacy = await page.request.post("/api/v1/tutor/help", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      lessonId: "en-introductions",
      locale: "en",
      question: "What does student mean?",
      requestId: randomUUID(),
    },
  });
  expect(legacy.status()).toBe(200);
  const deletion = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/history") &&
      r.request().method() === "DELETE",
  );
  await page
    .getByRole("button", { name: "Delete help history", exact: true })
    .click();
  expect((await deletion).status()).toBe(200);
  await expect(panel.locator(".assistant-answer")).toHaveCount(0);
  expect(
    (await (await page.request.get("/api/v1/tutor/history")).json()).data,
  ).toEqual([]);
  const fresh = await ask();
  expect(fresh.threadId).not.toBe(before.threadId);
  await expect(panel.locator(".assistant-answer")).toHaveCount(1);
});

test("an assessment in a second tab hides an open chat and a delayed prior answer cannot unlock it", async ({
  page,
  context,
}) => {
  await learner(page);
  await page.goto("/#lesson/en-introductions");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const panel = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  const field = panel.getByRole("textbox");
  await expect(field).toBeEnabled();
  let release!: () => void, accepted!: () => void, finished!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const arrived = new Promise<void>((resolve) => {
    accepted = resolve;
  });
  const settled = new Promise<void>((resolve) => {
    finished = resolve;
  });
  await page.route("**/api/v1/tutor/chat", async (route) => {
    const response = await route.fetch();
    expect(response.status()).toBe(200);
    accepted();
    await held;
    await route.fulfill({ response }).catch(() => {});
    finished();
  });
  try {
    await field.fill("What does student mean?");
    await panel.getByRole("button", { name: "Ask", exact: true }).click();
    await arrived;
    const other = await context.newPage();
    await other.goto("/#lesson/en-introductions");
    await other.getByRole("button", { name: "Self test", exact: true }).click();
    await expect(
      other.getByRole("heading", { name: "Self test", exact: true }),
    ).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(panel).toContainText("Help is locked");
    release();
    await settled;
    await expect(panel.locator(".assistant-answer")).toHaveCount(0);
    await expect(field).toHaveCount(0);
    await other.close();
  } finally {
    release();
  }
});

test("opening chat during an exam does not flash cached hints while the policy reply is pending", async ({
  page,
}) => {
  await learner(page);
  await page.goto("/#lesson/en-introductions");
  const bubble = page.getByRole("button", {
    name: "Lesson assistant",
    exact: true,
  });
  await bubble.click();
  const panel = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  await expect(panel.getByRole("textbox")).toBeEnabled();
  await panel.getByRole("textbox").fill("What does student mean?");
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(panel.locator(".assistant-answer")).toHaveCount(1);
  await panel
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  await page.getByRole("button", { name: "Self test", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Self test", exact: true }),
  ).toBeVisible();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/tutor/threads/resolve", async (route) => {
    const rejected = await route.fetch();
    expect(rejected.status()).toBe(403);
    await gate;
    await route.fulfill({ response: rejected });
  });
  try {
    await bubble.click();
    expect(await panel.locator(".assistant-answer").count()).toBe(0);
  } finally {
    release();
  }
  await expect(panel).toContainText("Help is locked");
});
test("an advanced Chinese conversation receives actual bounded local AI evidence selection through the scoped chat", async ({
  page,
}) => {
  test.setTimeout(65000);
  await learner(page, "zh-9");
  await page.goto("/#lesson/zh-9-07");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const panel = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  const field = panel.getByRole("textbox", {
    name: "Your question",
    exact: true,
  });
  await expect(field).toBeEnabled();
  await field.fill(
    "原信里的“尚未确信”和“证明无效”为什么不能互换？请指出关键英文。",
  );
  const response = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/tutor/chat") && r.request().method() === "POST",
  );
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  const actual = await response;
  expect(actual.status()).toBe(200);
  expect(actual.request().postDataJSON().locale).toBe("zh");
  const answer = (await actual.json()).data;
  expect(answer.liveAI).toBe(true);
  expect(answer.source).toBe("ai_selected_curriculum");
  expect(answer.answer).toContain("not yet convinced");
  await expect(panel.locator(".assistant-answer").last()).toHaveText(
    answer.answer,
  );
});
test("one shell assistant keeps separate product, course, lesson and owned resource conversations", async ({
  page,
}) => {
  await learner(page);
  async function ask(title: string, question: string) {
    const bubble = page.getByRole("button", { name: title, exact: true });
    const panel = page.getByRole("dialog", { name: title, exact: true });
    if (!(await panel.isVisible())) await bubble.click();
    await expect(page.locator(".assistant-bubble")).toHaveCount(1);
    const field = panel.getByRole("textbox", {
      name: "Your question",
      exact: true,
    });
    await expect(field).toBeEnabled();
    await field.fill(question);
    const response = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/tutor/chat") &&
        r.request().method() === "POST",
    );
    await panel.getByRole("button", { name: "Ask", exact: true }).click();
    const actual = await response;
    expect(actual.status()).toBe(200);
    const answer = (await actual.json()).data;
    await expect(panel.locator(".assistant-answer").last()).toHaveText(
      answer.answer,
    );
    return { answer, input: actual.request().postDataJSON(), panel };
  }
  await page.goto("/#settings");
  const product = await ask(
    "Study assistant",
    "How do I change the interface language?",
  );
  expect(product.input.scope.kind).toBe("product");
  expect(product.answer.source).toBe("product_guide");
  await page.goto("/#courses/en-everyday");
  const course = await ask("Study assistant", "What should I study next?");
  expect(course.input.scope.kind).toBe("course");
  expect(course.answer.source).toBe("course_guide");
  expect(course.answer.answer).toContain("Everyday English");
  await page.goto("/#lesson/en-introductions");
  const lesson = await ask("Lesson assistant", "What does student mean?");
  expect(lesson.input.scope.kind).toBe("lesson");
  expect(lesson.answer.answer).toBe("student — a person who studies");
  const followup = await ask("Lesson assistant", "And how do I pronounce it?");
  expect(followup.input.threadId).toBe(lesson.answer.threadId);
  expect(followup.input.locale).toBe("en");
  expect(followup.answer.answer).toContain("ˈstuːdənt");
  await page.reload();
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect(page.locator(".assistant-answer")).toHaveCount(2);
  const saved = await page.request.post("/api/v1/library/save", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: { resourceId: "local-en-foundation" },
  });
  expect(saved.status()).toBe(201);
  const resourceId = (await saved.json()).data.id;
  await page.goto("/#library");
  await page
    .getByRole("button", { name: "Ask about this resource", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`#library/${resourceId}$`));
  const resource = await ask(
    "Study assistant",
    "How do I download these notes?",
  );
  expect(resource.input.scope).toEqual({
    kind: "ownedResource",
    resourceId,
    revision: "current",
  });
  expect(resource.answer.source).toBe("saved_resource");
});
async function learner(
  page: import("@playwright/test").Page,
  courseId = "en-everyday",
) {
  const headers = { origin: process.env.E2E_BASE_URL! };
  const registered = await page.request.post("/api/v1/auth/register", {
    headers,
    data: {
      name: "Global learner",
      email: `global-${randomUUID()}@example.invalid`,
      password: "global-native-test-password",
      dateOfBirth: "2000-01-01",
      uiLocale: "en",
    },
  });
  expect(registered.status()).toBe(201);
  expect(
    (
      await page.request.post("/api/v1/enrollments", {
        headers,
        data: { courseId, goals: [] },
      })
    ).status(),
  ).toBe(201);
  const attempt = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId },
      })
    ).json()
  ).data;
  expect(
    (
      await page.request.post(`/api/v1/attempts/${attempt.id}/submit`, {
        headers,
        data: { answers: {} },
      })
    ).status(),
  ).toBe(200);
}
test("starting a self test immediately locks an already open conversation and removes prior hints", async ({
  page,
}) => {
  await learner(page);
  await page.goto("/#lesson/en-introductions");
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Lesson assistant",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("What does student mean?");
  await expect(
    dialog.getByRole("button", { name: "Ask", exact: true }),
  ).toBeEnabled();
  await dialog.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(1);
  await page.getByRole("button", { name: "Self test", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Self test", exact: true }),
  ).toBeVisible();
  await expect(dialog.locator(".assistant-answer")).toHaveCount(0);
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await expect(dialog).toContainText("Help is locked");
});
test("login offers labelled product help without sending a private chat or pretending to run AI", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("polyglot.locale", "en"));
  const privateCalls: string[] = [];
  page.on("request", (request) => {
    if (/\/tutor\/(?:chat|threads)/.test(request.url()))
      privateCalls.push(request.url());
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Study assistant", exact: true })
    .click();
  const panel = page.getByRole("dialog", {
    name: "Study assistant",
    exact: true,
  });
  await expect(panel).toBeVisible();
  await panel
    .getByRole("button", { name: "Interface language", exact: true })
    .click();
  await expect(panel.locator(".assistant-answer")).toContainText(
    "interface language",
  );
  await expect(panel).toContainText("Product guide");
  await expect(panel.getByRole("textbox")).toHaveCount(0);
  expect(privateCalls).toEqual([]);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
});
