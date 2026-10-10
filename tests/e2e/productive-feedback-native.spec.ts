import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
test.skip(
  !process.env.LEARNER_NATIVE_QA,
  "Requires the owned native QA stack and pinned local speech models",
);
const origin = process.env.E2E_BASE_URL!;
async function prepare(page: Page, courseId: string) {
  const registered = await page.request.post("/api/v1/auth/register", {
    headers: { origin },
    data: {
      name: "Feedback learner",
      email: `feedback-${randomUUID()}@example.invalid`,
      password: "feedback-native-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(registered.status()).toBe(201);
  const enrollment = await page.request.post("/api/v1/enrollments", {
    headers: { origin },
    data: { courseId, goals: [] },
  });
  expect(enrollment.status()).toBe(201);
  const id = (await enrollment.json()).data.id;
  expect(
    (
      await page.request.patch(`/api/v1/enrollments/${id}/preferences`, {
        headers: { origin },
        data: { explanationLocale: "en" },
      })
    ).status(),
  ).toBe(200);
  const issued = await page.request.post("/api/v1/placement", {
    headers: { origin },
    data: { courseId },
  });
  expect(issued.status()).toBe(201);
  const attempt = (await issued.json()).data;
  expect(
    (
      await page.request.post(`/api/v1/attempts/${attempt.id}/submit`, {
        headers: { origin },
        data: { answers: {} },
      })
    ).status(),
  ).toBe(200);
}
test("writing feedback survives reload, preserves earlier revision and drives the next practice suggestion", async ({
  page,
}) => {
  await prepare(page, "en-a1");
  await page.goto("/#lesson/en-a1-01");
  const writing = page.getByRole("region", {
    name: "Writing practice",
    exact: true,
  });
  const draft = writing.getByRole("textbox", {
    name: "Writing draft",
    exact: true,
  });
  const original =
    "Hello. My name is Mina. I is a student from Vietnam. She are a teacher in my English class. I like learning new words with my friends every day.";
  await draft.fill(original);
  await writing
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  const feedback = writing.getByRole("region", {
    name: "Feedback on this response",
  });
  await expect(feedback).toContainText("I am");
  await expect(feedback).toContainText("She is");
  await page.reload();
  await expect(feedback).toContainText("I am");
  await expect(draft).toHaveValue(original);
  const corrected = original
    .replace("I is", "I am")
    .replace("She are", "She is");
  await draft.fill(corrected);
  await expect(feedback).toHaveCount(0);
  await writing
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  await expect(feedback).not.toContainText("What to revise");
  await feedback
    .getByRole("button", { name: "Earlier feedback", exact: true })
    .click();
  await expect(feedback.getByText(/Response 1/)).toBeVisible();
  await feedback.getByText(/Response 1/).click();
  await expect(feedback).toContainText("She is");
  await draft.fill(original);
  await writing
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  await expect(feedback).toContainText("What to revise");
  await page.goto("/#home");
  await expect(page.locator(".practice-next")).toContainText(
    "Rewrite the sentence",
  );
  await page.goto("/#history");
  await expect(page.locator("main")).toContainText("Saved revision 3");
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("Chinese writing feedback corrects negative patterns and does not demand copying the model", async ({
  page,
}) => {
  await prepare(page, "zh-1");
  await page.goto("/#lesson/zh-1-01");
  const writing = page.getByRole("region", {
    name: "Writing practice",
    exact: true,
  });
  await writing
    .getByRole("textbox", { name: "Writing draft" })
    .fill(
      "我没是老师。我不有时间。你好，我叫小明，很高兴认识你，谢谢，下次见！",
    );
  await writing
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  const feedback = writing.getByRole("region", {
    name: "Feedback on this response",
  });
  await expect(feedback).toContainText("不是");
  await expect(feedback).toContainText("没有");
  await page.reload();
  await expect(feedback).toContainText("不是");
  await feedback.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: ".data/learner-experience/feedback-zh-desktop.png",
    fullPage: false,
  });
});
test("real captured Mandarin audio requires separate upload consent and restores owned feedback through reload and history", async ({
  page,
}) => {
  test.setTimeout(60000);
  await prepare(page, "zh-1");
  await page.goto("/#lesson/zh-1-01");
  const audio = await readFile(".data/learner-experience/speech/zh.wav");
  await page.route("**/__speaking-input.wav", (route) =>
    route.fulfill({ contentType: "audio/wav", body: audio }),
  );
  await page.evaluate(async () => {
    const context = new AudioContext();
    const buffer = await context.decodeAudioData(
      await (await fetch("/__speaking-input.wav")).arrayBuffer(),
    );
    const source = context.createBufferSource(),
      destination = context.createMediaStreamDestination();
    source.buffer = buffer;
    source.connect(destination);
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        await context.resume();
        source.start();
        return destination.stream;
      },
    });
    (window as any).feedbackAudioContext = context;
  });
  let uploads = 0;
  page.on("request", (request) => {
    if (
      request.url().endsWith("/tutor/speaking") &&
      request.method() === "POST"
    )
      uploads++;
  });
  const recorder = page.getByRole("region", {
    name: "Local speaking recordings",
    exact: true,
  });
  await expect(
    recorder.getByRole("combobox", { name: "Speaking mode", exact: true }),
  ).toBeVisible();
  await recorder
    .getByRole("combobox", { name: "Speaking mode", exact: true })
    .selectOption("sample");
  await expect(recorder.locator(".speaking-preparation")).toContainText(
    "李老师",
  );
  await recorder.getByRole("checkbox", { name: /I agree to record/ }).check();
  await recorder
    .getByRole("button", { name: "Start local recording", exact: true })
    .click();
  await expect(
    recorder.getByRole("button", {
      name: "Stop and keep locally",
      exact: true,
    }),
  ).toBeVisible();
  await page.waitForTimeout(4300);
  await recorder
    .getByRole("button", { name: "Stop and keep locally", exact: true })
    .click();
  const analyze = recorder.getByRole("button", {
    name: "Get speaking feedback",
    exact: true,
  });
  await expect(analyze).toBeVisible();
  await expect(analyze).toBeDisabled();
  expect(uploads).toBe(0);
  await recorder.getByRole("checkbox", { name: /Send this recording/ }).check();
  await analyze.click();
  const result = recorder.getByRole("region", {
    name: "Saved speaking feedback",
    exact: true,
  });
  await expect(result).toContainText("你好");
  await expect(result).toContainText("高兴");
  await expect(result).toContainText("Check the transcript");
  await expect(result).toContainText("Words recognized in the sample");
  await expect(result).toContainText("Not recognized as in the sample");
  expect(uploads).toBe(1);
  await result
    .getByRole("button", {
      name: "Use transcript as my speaking notes",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Speaking notes", exact: true }),
  ).toHaveValue(/你好/);
  await page.reload();
  await expect(result).toContainText("高兴");
  expect(uploads).toBe(1);
  await page.setViewportSize({ width: 375, height: 812 });
  await result.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: ".data/learner-experience/feedback-speaking-mobile.png",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto("/#history");
  await expect(page.locator("main")).toContainText("你好");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await prepare(page, "zh-1");
  await page.goto("/");
  await page.reload();
  await page.goto("/#lesson/zh-1-01");
  await expect(
    recorder.getByRole("region", {
      name: "Saved speaking feedback",
      exact: true,
    }),
  ).toHaveCount(0);
});
