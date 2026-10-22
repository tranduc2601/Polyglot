import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { lessons } from "../../apps/learning/content.js";

test.skip(
  !process.env.CORE_NATIVE_QA,
  "Requires the isolated agent-owned native QA stack",
);
for (const [courseId, lessonId] of [
  ["zh-1", "zh-1-02"],
  ["zh-2", "zh-2-10"],
  ["zh-3", "zh-3-01"],
] as const) {
  test(`${courseId}: released full renditions reach the live learner in all explanation languages`, async ({
    page,
  }) => {
    const headers = { origin: process.env.E2E_BASE_URL! };
    const registered = await page.request.post("/api/v1/auth/register", {
      headers,
      data: {
        name: "Rendition learner",
        email: `rendition-${randomUUID()}@example.invalid`,
        password: "native-rendition-test-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(registered.status()).toBe(201);
    expect(
      (
        await page.request.post("/api/v1/enrollments", {
          headers,
          data: { courseId, goals: ["reading"] },
        })
      ).status(),
    ).toBe(201);
    const source = lessons.find((l) => l.id === lessonId)!;
    const response = await page.request.get(`/api/v1/lessons/${source.id}`);
    expect(response.status()).toBe(200);
    const released = (await response.json()).data;
    expect(released.version).toBe(source.version);
    expect(released.text).toBe(source.text);
    expect(released.unit.readingTranslation).toEqual(
      source.unit!.readingTranslation,
    );
    await page.goto(`/#lesson/${source.id}`);
    await expect(page.locator(".reading-card .target-text")).toHaveText(
      source.text,
    );
    const translation = page
      .locator(".learning-unit section")
      .first()
      .locator("details");
    await translation.locator("summary").click();
    for (const locale of ["en", "vi", "zh"]) {
      await page
        .getByRole("combobox", { name: "Explanation language", exact: true })
        .selectOption(locale);
      await expect(translation.locator("p").first()).toHaveText(
        source.unit!.readingTranslation[locale]!,
      );
      await expect(page.locator(".reading-card .target-text")).toHaveText(
        source.text,
      );
      await expect(
        page.getByRole("button", { name: "History", exact: true }),
      ).toBeVisible();
    }
  });
}
for (const [courseId, lessonId, level] of [
  ["en-a1", "en-a1-01", 1],
  ["en-b1", "en-b1-12", 3],
  ["en-c2", "en-c2-12", 6],
  ["zh-1", "zh-1-01", 1],
  ["zh-5", "zh-5-10", 5],
  ["zh-9", "zh-9-10", 9],
] as const) {
  test(`${courseId}: real Identity/gateway/PostgreSQL placement, private writing, exam and history`, async ({
    page,
  }) => {
    const headers = { origin: process.env.E2E_BASE_URL! };
    const post = (path: string, data: unknown) =>
      page.request.post(`/api/v1${path}`, { headers, data });
    const registered = await post("/auth/register", {
      name: "Core QA learner",
      email: `core-${randomUUID()}@example.invalid`,
      password: "native-core-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    });
    expect(registered.status()).toBe(201);
    expect(
      (await post("/enrollments", { courseId, goals: ["reading"] })).status(),
    ).toBe(201);
    const issued = await post("/placement", { courseId });
    expect(issued.status()).toBe(201);
    const placement = (await issued.json()).data;
    await page.goto(`/#placement/${courseId}`);
    await expect(page.locator(".attempt-card legend").first()).toBeVisible();
    for (const [index, q] of placement.questions.entries()) {
      await page
        .getByRole("navigation", { name: "Question navigation", exact: true })
        .getByRole("button", { name: `Question ${index + 1}`, exact: true })
        .click();
      expect(q.answer).toBeUndefined();
      expect(q.feedback).toBeUndefined();
      const lesson = lessons.find((l) =>
        l.questions.some((question) => question.id === q.id),
      )!;
      const original = lesson.questions.find(
        (question) => question.id === q.id,
      )!;
      const answer =
        lesson.level <= level
          ? original.answer
          : (q.options?.find((option: string) => option !== original.answer) ??
            "__above_placement__");
      if (q.type === "choice")
        await page
          .getByRole("group", { name: q.prompt })
          .getByRole("button", { name: answer, exact: true })
          .click();
      else await page.getByLabel(q.prompt, { exact: true }).fill(answer);
    }
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(
      page
        .getByRole("status")
        .getByRole("button", { name: "Back to course", exact: true }),
    ).toBeVisible();
    const enrollment = (
      await (await page.request.get("/api/v1/enrollments")).json()
    ).data[0];
    expect(enrollment.placementLevel).toBe(level);
    for (const skill of ["listening", "speaking", "handwriting"])
      expect(enrollment.skillProfile[skill].status).toBe("unassessed");
    const plan = (await (await page.request.get("/api/v1/study-plan")).json())
      .data.enrollments[0];
    expect(plan.next.level).toBe(level);
    await page.goto(`/#lesson/${lessonId}`);
    const source = lessons.find((l) => l.id === lessonId)!;
    await expect(page.locator(".reading-card .target-text")).toHaveText(
      source.text,
    );
    const writing = page.getByRole("region", {
      name: "Writing practice",
      exact: true,
    });
    const draft = writing.getByRole("textbox", {
      name: "Writing draft",
      exact: true,
    });
    const task = source.unit!.tasks.find((t) => t.kind === "writing")!;
    await draft.fill(task.model);
    await writing
      .getByRole("button", { name: "Save draft", exact: true })
      .click();
    await expect(
      writing.getByRole("status").filter({ hasText: "Saved draft" }),
    ).toBeVisible();
    await page.reload();
    await expect(draft).toHaveValue(task.model);
    await writing
      .getByRole("button", { name: "Submit practice", exact: true })
      .click();
    await expect(
      writing.getByRole("status").filter({ hasText: "Submitted" }),
    ).toBeVisible();
    await writing.locator(".work-review > summary").click();
    await writing
      .getByRole("button", { name: "Save self-review", exact: true })
      .click();
    await expect(
      writing.getByRole("status").filter({ hasText: "Self-reviewed" }),
    ).toBeVisible();
    await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
    await expect(page.locator(".reading-card .target-text")).toHaveText(
      source.text,
    );
    await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
    const assessment = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/attempts") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Self test", exact: true }).click();
    const exam = (await (await assessment).json()).data;
    expect(exam.unit).toBeUndefined();
    expect(
      exam.questions.every(
        (q: { answer?: string; feedback?: unknown }) =>
          q.answer === undefined && q.feedback === undefined,
      ),
    ).toBe(true);
    await expect(writing).toHaveCount(0);
    await expect(
      page.locator(".productive-grid, .work-feedback, .phonetic-word"),
    ).toHaveCount(0);
    for (const q of source.questions) {
      if (q.type === "choice")
        await page
          .getByRole("group", { name: q.prompt })
          .getByRole("button", { name: q.answer, exact: true })
          .click();
      else await page.getByLabel(q.prompt, { exact: true }).fill(q.answer);
    }
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByText("100%", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "History", exact: true }).click();
    const portfolio = page.getByRole("region", {
      name: "My writing and speaking notes",
      exact: true,
    });
    await expect(portfolio).toContainText(source.title.en!);
    await expect(portfolio).toContainText("Self-reviewed");
    await expect(
      portfolio.getByRole("columnheader", { name: "Result", exact: true }),
    ).toHaveCount(0);
    await expect(portfolio.getByTestId("writing-target-match")).toHaveText(
      "Typed text match: 100%",
    );
    const history = (await (await page.request.get("/api/v1/history")).json())
      .data;
    expect(
      history.some(
        (h: { id: string; result: { score: number } }) =>
          h.id === exam.id && h.result.score === 100,
      ),
    ).toBe(true);
    const owner = (
      await (await page.request.get("/api/v1/work/history")).json()
    ).data;
    expect(owner).toHaveLength(1);
    expect(owner[0].text).toBeUndefined();
    expect(owner[0].checks).toBeUndefined();
    expect(owner[0].score).toBeUndefined();
    expect(owner[0].result).toBeUndefined();
    expect(owner[0].feedback.targetMatch).toEqual({
      percent: 100,
      exact: true,
      metric: "nfc-grapheme-edit-v1",
    });
  });
}
