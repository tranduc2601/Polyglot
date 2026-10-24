import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import type { Page } from "@playwright/test";

async function resumePlacementFullscreen(page: Page) {
  const control = page.getByRole("button", { name: "Return to fullscreen", exact: true });
  if (!(await page.evaluate(() => document.fullscreenElement === document.documentElement))) {
    await expect(control).toBeVisible();
    await control.click();
  }
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement)).toBe(true);
}

async function reloadPlacement(page: Page) {
  const prior = await page.evaluate(() => performance.timeOrigin);
  const acceptReload = async (dialog: import("@playwright/test").Dialog) => {
    expect(dialog.type()).toBe("beforeunload");
    await dialog.accept();
  };
  page.once("dialog", acceptReload);
  try {
    await page.reload();
    await expect.poll(() => page.evaluate(() => performance.timeOrigin)).not.toBe(prior);
  } finally { page.off("dialog", acceptReload); }
}

async function prepareLessonActions(page: Page, courseId: string) {
  const headers = { origin: process.env.E2E_BASE_URL! };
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
  const snapshot = await learningDb(
    async (db) =>
      (
        await db.query("SELECT content FROM learning_attempts WHERE id=$1", [
          attempt.id,
        ])
      ).rows[0].content,
  );
  expect(
    (
      await page.request.post(`/api/v1/attempts/${attempt.id}/submit`, {
        headers,
        data: {
          answers: Object.fromEntries(
            snapshot.questions.map((q: { id: string; answer: string }) => [
              q.id,
              q.answer,
            ]),
          ),
        },
      })
    ).status(),
  ).toBe(200);
}

async function learningDb<T>(work: (db: pg.Client) => Promise<T>) {
  const env = JSON.parse(
    (await readFile(".data/core-qa-env.json", "utf8")).replace(/^\uFEFF/, ""),
  );
  const url = new URL(env.LEARNING_DATABASE_URL);
  if (
    url.hostname !== "127.0.0.1" ||
    url.port !== "5449" ||
    url.pathname !== "/coreqa_learning_6e5f768403" ||
    url.username !== "coreqa_learning_6e5f768403"
  )
    throw new Error("Not the owned QA Learning database");
  const db = new pg.Client({ connectionString: url.toString() });
  await db.connect();
  try {
    return await work(db);
  } finally {
    await db.end();
  }
}

test.skip(
  !process.env.LEARNER_NATIVE_QA,
  "Requires the owned native learner QA stack",
);

test.beforeEach(async ({ page }) => {
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Experience learner",
      email: `experience-${randomUUID()}@example.invalid`,
      password: "native-experience-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
});

for (const [courseId, lessonId] of [
  ["en-c2", "en-c2-12"],
  ["zh-9", "zh-9-10"],
]) {
  test(`P00 ${courseId}: long-lesson actions enter the correct assessment and keyboard result on desktop/mobile`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await prepareLessonActions(page, courseId!);
    for (const width of [1280, 320, 375])
      for (const [label, mode] of [
        ["Practice", "practice"],
        ["Self test", "exam"],
      ]) {
        await page.setViewportSize({ width, height: 812 });
        await page.goto(`/#lesson/${lessonId}`);
        const start = page.getByRole("button", { name: label, exact: true });
        await start.scrollIntoViewIfNeeded();
        await start.focus();
        const issued = page.waitForResponse(
          (r) =>
            r.url().endsWith("/api/v1/attempts") &&
            r.request().method() === "POST",
        );
        await start.press("Enter");
        const response = await issued;
        expect(response.status()).toBe(201);
        const attempt = (await response.json()).data;
        expect(attempt.mode).toBe(mode);
        const form = page.locator("form.attempt-card");
        await expect(form).toBeFocused();
        await expect(
          form.getByRole("heading", { name: label, exact: true }),
        ).toBeInViewport();
        await expect(form.locator("fieldset")).toHaveCount(
          attempt.questions.length,
        );
        if (width === 320 && mode === "exam") {
          await page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise<void>((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            );
          });
          await page.screenshot({
            path: `.data/learner-experience/p00-${courseId}-self-test-320.png`,
            animations: "disabled",
          });
        }
        await page.reload();
        await expect(form).toBeFocused();
        const active = (
          await (
            await page.request.get(
              `/api/v1/attempts/active?lessonId=${lessonId}`,
            )
          ).json()
        ).data;
        expect(active.id).toBe(attempt.id);
        const submit = form.getByRole("button", {
          name: "Submit",
          exact: true,
        });
        await submit.focus();
        await submit.press("Enter");
        const result = page.locator(".result-card");
        await expect(result).toBeFocused();
        await expect(result.locator("h2")).toBeInViewport();
        await result
          .getByRole("button", { name: "Back to course", exact: true })
          .press("Enter");
        await expect(page).toHaveURL(new RegExp(`#courses/${courseId}$`));
      }
  });
}

test("P00 long-lesson pending/error/retry remains visible and cannot duplicate a committed attempt", async ({
  page,
}) => {
  await prepareLessonActions(page, "en-c2");
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/#lesson/en-c2-12");
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>((r) => (release = r)),
    accepted = new Promise<void>((r) => (entered = r));
  let attemptId = "",
    calls = 0;
  await page.route("**/api/v1/attempts", async (route) => {
    calls++;
    const response = await route.fetch();
    expect(response.status()).toBe(201);
    attemptId = (await response.json()).data.id;
    entered();
    await gate;
    await route.abort("failed");
  });
  const start = page.getByRole("button", { name: "Practice", exact: true });
  try {
    await start.click();
    await accepted;
    await expect(start).toBeDisabled();
    await expect(
      page.getByRole("status").filter({ hasText: /^Loading/ }),
    ).toBeInViewport();
    await start.evaluate((button) => {
      (button as HTMLButtonElement).click();
      (button as HTMLButtonElement).click();
    });
    expect(calls).toBe(1);
  } finally {
    release();
  }
  await expect(page.getByRole("alert").first()).toBeInViewport();
  await expect(start).toBeEnabled();
  await page.unroute("**/api/v1/attempts");
  await start.click();
  await expect(page.locator("form.attempt-card")).toBeFocused();
  const active = (
    await (
      await page.request.get("/api/v1/attempts/active?lessonId=en-c2-12")
    ).json()
  ).data;
  expect(active.id).toBe(attemptId);
  expect(
    (
      await learningDb(
        async (db) =>
          (
            await db.query(
              "SELECT id FROM learning_attempts WHERE user_id=(SELECT user_id FROM learning_attempts WHERE id=$1) AND lesson_id='en-c2-12'",
              [attemptId],
            )
          ).rows,
      )
    ).length,
  ).toBe(1);
});

test("P00 unplaced learners see prerequisite errors beside the action without receiving an attempt", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "zh-9", goals: [] },
  });
  await page.goto("/#lesson/zh-9-10");
  for (const label of ["Practice", "Self test"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeInViewport();
    await expect(page.locator("form.attempt-card")).toHaveCount(0);
    expect(
      (
        await (
          await page.request.get("/api/v1/attempts/active?lessonId=zh-9-10")
        ).json()
      ).data,
    ).toBeNull();
  }
});

test("catalog separates course languages, counts lessons correctly and keeps the choice on reload", async ({
  page,
}) => {
  const catalog = (await (await page.request.get("/api/v1/courses")).json()).data;
  const english = catalog.filter((c: { language: string }) => c.language === "en");
  const chinese = catalog.filter((c: { language: string }) => c.language === "zh");
  await page.goto("/#courses");
  const languages = page.getByRole("group", {
    name: "Course language",
    exact: true,
  });
  await expect(languages).toBeVisible();
  await expect(
    languages.getByRole("button", { name: "English", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".course-card")).toHaveCount(english.length);
  await expect(page.locator(".course-card").first()).toContainText(
    `${english[0].lessonCount} lessons`,
  );
  await expect(page.locator(".course-card").first()).not.toContainText("Twelve connected units");
  await expect(page.locator("main")).not.toContainText("lessons completed");
  await languages
    .getByRole("button", { name: "Mandarin Chinese", exact: true })
    .click();
  await expect(page.locator(".course-card")).toHaveCount(chinese.length);
  await page.reload();
  await expect(
    languages.getByRole("button", { name: "Mandarin Chinese", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".course-card")).toHaveCount(chinese.length);
});

test("a lesson has reachable contents and prominent consented recording, including on mobile", async ({
  page,
}) => {
  await prepareLessonActions(page, "zh-1");
  await page.goto("/#lesson/zh-1-01");
  const contents = page.getByRole("navigation", {
    name: "Lesson contents",
    exact: true,
  });
  await expect(contents).toBeVisible();
  await contents
    .getByRole("button", { name: "Speaking practice", exact: true })
    .click();
  const speaking = page.getByRole("region", {
    name: "Speaking practice",
    exact: true,
  });
  await expect(speaking).toBeInViewport();
  const recorder = speaking.locator(".local-recordings");
  await expect(recorder).toBeInViewport();
  const consent = recorder.getByRole("checkbox");
  await expect(consent).not.toBeChecked();
  await expect(
    recorder.getByRole("button", {
      name: "Start local recording",
      exact: true,
    }),
  ).toBeDisabled();
  await expect(page.locator("main")).not.toContainText(
    "Prepared synthetic sample audio",
  );
  await expect(page.locator("main")).not.toContainText(
    "Pronunciation assessment is not connected",
  );
  await page.setViewportSize({ width: 375, height: 812 });
  for (const name of [
    "Learning objectives",
    "Language in use",
    "Pronunciation coaching",
    "Writing practice",
    "Speaking practice",
    "Recall before the next lesson",
  ]) {
    await contents.getByRole("button", { name, exact: true }).click();
    await expect(
      page.locator("[data-lesson-section][tabindex='-1']:focus"),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await expect(page).toHaveURL(/#lesson\/zh-1-01$/);
  }
});

test("course and dashboard show completed versus total rather than opening-page credit", async ({
  page,
}) => {
  await prepareLessonActions(page, "en-a1");
  const course = (await (await page.request.get("/api/v1/courses/en-a1")).json()).data;
  const total = String(course.release.requiredLessonIds.length);
  expect(Number(total)).toBeGreaterThan(0);
  await page.goto("/#courses/en-a1");
  const progress = page.getByRole("progressbar", {
    name: "Course progress",
    exact: true,
  });
  await expect(progress).toHaveAttribute("value", "0");
  await expect(progress).toHaveAttribute("max", total);
  await page.goto("/#lesson/en-a1-01");
  await expect(page.locator(".reading-card")).toBeVisible();
  await page.goto("/#courses/en-a1");
  await expect(progress).toHaveAttribute("value", "0");
  await page.goto("/#home");
  await expect(
    page.getByRole("progressbar", { name: "Course progress", exact: true }),
  ).toHaveAttribute("max", total);
  await expect(page.locator(".continue-card")).toContainText(`0 / ${total}`);
  const headers = { origin: process.env.E2E_BASE_URL! };
  const issued = await page.request.post("/api/v1/attempts", { headers, data: { lessonId: course.release.requiredLessonIds[0], mode: "practice" } });
  expect(issued.status()).toBe(201);
  const attempt = (await issued.json()).data;
  const me = (await (await page.request.get("/api/v1/me")).json()).data;
  const snapshot = await learningDb(async db => (await db.query("SELECT content FROM learning_attempts WHERE id=$1 AND user_id=$2", [attempt.id, me.id])).rows[0].content);
  const submitted = await page.request.post(`/api/v1/attempts/${attempt.id}/submit`, {
    headers, data: { answers: Object.fromEntries(snapshot.questions.map((q: { id: string; answer: string }) => [q.id, q.answer])) },
  });
  expect(submitted.status()).toBe(200);
  const enrolledChinese = await page.request.post("/api/v1/enrollments", { headers, data: { courseId: "zh-1", goals: [] } });
  expect(enrolledChinese.status()).toBe(201);
  const chineseCourse = (await (await page.request.get("/api/v1/courses/zh-1")).json()).data;
  await page.reload();
  const englishRow = page.locator(".continue-card .course-row").filter({ has: page.getByRole("heading", { name: course.title.en, exact: true }) });
  const chineseRow = page.locator(".continue-card .course-row").filter({ has: page.getByRole("heading", { name: chineseCourse.title.en, exact: true }) });
  await expect(englishRow.getByRole("progressbar")).toHaveAttribute("value", "1");
  await expect(englishRow).toContainText(`1 / ${total}`);
  await expect(chineseRow.getByRole("progressbar")).toHaveAttribute("value", "0");
  await page.goto("/#courses/en-a1");
  await expect(progress).toHaveAttribute("value", "1");
  await expect(page.locator(".course-overview")).toContainText(`Remaining lessons: ${Number(total) - 1}`);
});

for (const courseId of ["en-a1", "zh-1"]) {
  test(`${courseId}: placement keeps the matching passage and one active question beside visible time and navigation`, async ({
    page,
  }) => {
    const headers = { origin: process.env.E2E_BASE_URL! };
    await page.request.post("/api/v1/enrollments", {
      headers,
      data: { courseId, goals: ["reading"] },
    });
    const response = await page.request.post("/api/v1/placement", {
      headers,
      data: { courseId },
    });
    const attempt = (await response.json()).data;
    await page.goto(`/#placement/${courseId}`);
    await page.getByRole("button", { name: "Return to fullscreen", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement)).toBe(true);
    const navigation = page.getByRole("navigation", {
      name: "Question navigation",
      exact: true,
    });
    await expect(navigation).toBeVisible();
    const timer = page.getByRole("timer", {
      name: "Time remaining",
      exact: true,
    });
    await expect(timer).toBeInViewport();
    const readings = page.getByRole("region", {
      name: "Assessment reading",
      exact: true,
    });
    const readingBox = await readings.boundingBox();
    const questionBox = await page.locator(".attempt-card").boundingBox();
    expect(readingBox!.x + readingBox!.width).toBeLessThanOrEqual(
      questionBox!.x,
    );
    for (const index of [0, 3, 1]) {
      const q = attempt.questions[index];
      await navigation
        .getByRole("button", { name: `Question ${index + 1}`, exact: true })
        .click();
      await expect(page.locator(".attempt-card fieldset")).toHaveCount(1);
      await expect(
        page.getByRole("group", { name: q.prompt, exact: true }),
      ).toBeVisible();
      await expect(readings).toHaveText(
        new RegExp(
          attempt.passages
            .find((p: { id: string }) => p.id === q.passageId)
            .text.slice(0, 12)
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        ),
      );
      if (q.type === "choice") {
        expect(q.options).toHaveLength(4);
        await expect(page.locator(".answer .choice-letter")).toHaveText([
          "A",
          "B",
          "C",
          "D",
        ]);
        await page
          .getByRole("button", { name: q.options[0], exact: true })
          .click();
      }
    }
    await navigation
      .getByRole("button", { name: "Question 1", exact: true })
      .click();
    const first = attempt.questions[0];
    await expect(
      page.getByRole("button", { name: first.options[0], exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.setViewportSize({ width: 320, height: 812 });
    const returnToFullscreen = page.getByRole("button", { name: "Return to fullscreen", exact: true });
    if (await returnToFullscreen.isVisible()) await returnToFullscreen.click();
    await expect(timer).toBeInViewport();
    const narrowReading = await readings.boundingBox();
    const narrowQuestion = await page.locator(".attempt-card").boundingBox();
    expect(narrowReading!.y + narrowReading!.height).toBeLessThanOrEqual(
      narrowQuestion!.y,
    );
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.locator("fieldset .answer").first().scrollIntoViewIfNeeded();
    await expect(timer).toBeInViewport();
    await expect(navigation).toBeInViewport();
  });
}

test("placement autosaves, resumes the same deadline despite client wall-clock changes, and marks only saved answers on expiry", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "en-a1", goals: [] },
  });
  const attempt = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId: "en-a1" },
      })
    ).json()
  ).data;
  const expiresAt = await learningDb(async (db) =>
    (
      await db.query(
        "UPDATE learning_attempts SET expires_at=clock_timestamp()+interval '12 seconds' WHERE id=$1 RETURNING expires_at",
        [attempt.id],
      )
    ).rows[0].expires_at.toISOString(),
  );
  await page.addInitScript(() => {
    Date.now = () => 4102444800000;
  });
  await page.goto("/#placement/en-a1");
  await resumePlacementFullscreen(page);
  const q = attempt.questions[0];
  await page.getByRole("button", { name: q.options[0], exact: true }).click();
  await expect(
    page
      .getByRole("status", { exact: false })
      .filter({ hasText: /^Answers saved$/ }),
  ).toBeVisible();
  const accepted = (
    await (
      await page.request.get("/api/v1/attempts/active?courseId=en-a1")
    ).json()
  ).data;
  expect(accepted.savedAnswers[q.id]).toBe(q.options[0]);
  expect(accepted.answerRevision).toBe(1);
  expect(accepted.expiresAt).toBe(expiresAt);
  await reloadPlacement(page);
  await resumePlacementFullscreen(page);
  await expect(
    page.getByRole("button", { name: q.options[0], exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    (
      await (
        await page.request.get("/api/v1/attempts/active?courseId=en-a1")
      ).json()
    ).data.expiresAt,
  ).toBe(expiresAt);
  await expect(
    page
      .getByRole("status")
      .getByText("Time is up. Your saved answers have been marked.", {
        exact: true,
      }),
  ).toBeVisible({ timeout: 18000 });
  const result = await learningDb(
    async (db) =>
      (
        await db.query(
          "SELECT result FROM learning_results WHERE attempt_id=$1",
          [attempt.id],
        )
      ).rows,
  );
  expect(result).toHaveLength(1);
  expect(result[0].result.outcome).toBe("deadline");
  expect(result[0].result.total).toBe(attempt.questions.length);
  expect(
    (
      await page.request.put(`/api/v1/attempts/${attempt.id}/answers`, {
        headers,
        data: { answers: { [q.id]: q.options[1] }, expectedRevision: 1 },
      })
    ).status(),
  ).toBe(409);
  const accountId = (await (await page.request.get("/api/v1/me")).json()).data
    .id;
  await expect
    .poll(() =>
      page.evaluate(
        (id) => localStorage.getItem(`polyglot.placement.${id}`),
        `${accountId}:${attempt.id}`,
      ),
    )
    .toBeNull();
});

for (const keepDraft of [false, true]) {
  test(`placement explicitly resolves two-tab changes using the ${keepDraft ? "local" : "saved"} answers`, async ({
    page,
    context,
  }) => {
    test.setTimeout(70000);
    const headers = { origin: process.env.E2E_BASE_URL! };
    await page.request.post("/api/v1/enrollments", {
      headers,
      data: { courseId: "en-a1", goals: [] },
    });
    const attempt = (
      await (
        await page.request.post("/api/v1/placement", {
          headers,
          data: { courseId: "en-a1" },
        })
      ).json()
    ).data;
    const q = attempt.questions[0];
    await page.goto("/#placement/en-a1");
    await resumePlacementFullscreen(page);
    const other = await context.newPage();
    await other.goto("/#placement/en-a1");
    await expect(other.getByRole("timer")).toContainText(/\d+:\d{2}/);
    await page.bringToFront();
    await resumePlacementFullscreen(page);
    await page.getByRole("button", { name: q.options[0], exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: /^Answers saved$/ }),
    ).toBeVisible();
    await page.close();
    await other.bringToFront();
    await resumePlacementFullscreen(other);
    await expect(other.getByRole("button", { name: q.options[1], exact: true })).toBeEnabled({ timeout: 45000 });
    await other
      .getByRole("button", { name: q.options[1], exact: true })
      .click();
    await expect(
      other.getByText(
        "Answers changed on another device. Compare the saved answers before continuing.",
        { exact: true },
      ),
    ).toBeVisible();
    await other
      .getByRole("button", { name: "Load saved answers", exact: true })
      .click();
    await expect(other.locator("dl")).toContainText(q.options[0]);
    await expect(other.locator("dl")).toContainText(q.options[1]);
    await other
      .getByRole("button", {
        name: keepDraft ? "Keep my answers" : "Use saved answers",
        exact: true,
      })
      .click();
    await expect(
      other.getByRole("button", {
        name: q.options[keepDraft ? 1 : 0],
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      other.getByRole("status").filter({ hasText: /^Answers saved$/ }),
    ).toBeVisible();
    const saved = (
      await (
        await other.request.get("/api/v1/attempts/active?courseId=en-a1")
      ).json()
    ).data;
    expect(saved.savedAnswers[q.id]).toBe(q.options[keepDraft ? 1 : 0]);
    expect(saved.answerRevision).toBe(keepDraft ? 2 : 1);
    await other.close();
  });
}

test("placement retries a lost acknowledgement without duplicating the accepted save", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "en-a1", goals: [] },
  });
  const attempt = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId: "en-a1" },
      })
    ).json()
  ).data;
  const q = attempt.questions[0];
  let dropped = false;
  await page.route(
    `**/api/v1/attempts/${attempt.id}/answers`,
    async (route) => {
      if (!dropped) {
        dropped = true;
        const accepted = await route.fetch();
        expect(accepted.status()).toBe(200);
        await route.abort("failed");
      } else await route.continue();
    },
  );
  await page.goto("/#placement/en-a1");
  await resumePlacementFullscreen(page);
  await page.getByRole("button", { name: q.options[0], exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Unable to connect. Check your connection and try again.",
  );
  await expect(
    page.getByRole("button", { name: q.options[0], exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: /^Answers saved$/ }),
  ).toBeVisible();
  const saved = (
    await (
      await page.request.get("/api/v1/attempts/active?courseId=en-a1")
    ).json()
  ).data;
  expect(saved.answerRevision).toBe(1);
  expect(saved.savedAnswers[q.id]).toBe(q.options[0]);
});

test("voluntary placement submission still requires acknowledgement of exam observations", async ({ page }) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  expect((await page.request.post("/api/v1/enrollments", { headers, data: { courseId: "en-a1", goals: [] } })).status()).toBe(201);
  const issued = await page.request.post("/api/v1/placement", { headers, data: { courseId: "en-a1" } });
  expect(issued.status()).toBe(201);
  const attempt = (await issued.json()).data;
  await page.goto("/#placement/en-a1");
  await resumePlacementFullscreen(page);
  const submit = page.getByRole("button", { name: "Submit", exact: true });
  await expect(submit).toBeEnabled();
  let submitted = 0;
  page.on("request", request => { if (new URL(request.url()).pathname.endsWith(`/attempts/${attempt.id}/submit`)) submitted++; });
  await page.route(`**/api/v1/attempts/${attempt.id}/observations`, route => route.request().method() === "POST" ? route.abort("failed") : route.continue());
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Unable to connect.");
  expect(submitted).toBe(0);
  const current = (await (await page.request.get(`/api/v1/attempts/${attempt.id}`)).json()).data;
  expect(current.result).toBeUndefined();
  expect(Date.parse(current.expiresAt)).toBeGreaterThan(Date.now());
});

test("placement does not substitute device time when server time cannot be loaded", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "zh-1", goals: [] },
  });
  let offline = true;
  await page.route("**/api/v1/time", (route) =>
    offline ? route.abort("failed") : route.continue(),
  );
  await page.goto("/#placement/zh-1");
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Unable to connect. Check your connection and try again.",
  );
  await expect(page.getByRole("timer")).toContainText("—");
  await expect(page.locator("fieldset .answer").first()).toBeDisabled();
  offline = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByRole("timer")).toContainText(/\d+:\d{2}/);
  await expect(page.locator("fieldset .answer").first()).toBeEnabled();
});

for (const courseId of ["en-everyday", "zh-foundations"]) {
  test(`${courseId}: placement presents four choices and the original passage for every legacy question`, async ({
    page,
  }) => {
    const headers = { origin: process.env.E2E_BASE_URL! };
    await page.request.post("/api/v1/enrollments", {
      headers,
      data: { courseId, goals: [] },
    });
    const attempt = (
      await (
        await page.request.post("/api/v1/placement", {
          headers,
          data: { courseId },
        })
      ).json()
    ).data;
    expect(attempt.passages).toHaveLength(2);
    await page.goto(`/#placement/${courseId}`);
    for (const [index, q] of attempt.questions.entries()) {
      await page
        .getByRole("navigation", { name: "Question navigation", exact: true })
        .getByRole("button", { name: `Question ${index + 1}`, exact: true })
        .click();
      const passage = attempt.passages.find(
        (p: { id: string }) => p.id === q.passageId,
      );
      expect(passage).toBeDefined();
      await expect(page.locator(".assessment-reading p")).toHaveText(
        passage.text,
      );
      if (q.type === "choice") {
        expect(q.options).toHaveLength(4);
        await expect(page.locator(".choice-letter")).toHaveText([
          "A",
          "B",
          "C",
          "D",
        ]);
      } else
        await expect(
          page.getByRole("textbox", { name: q.prompt, exact: true }),
        ).toBeVisible();
    }
  });
}

test("placement deadline grades the stored answers without waiting for the closed monitoring channel", async ({ page }) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  expect((await page.request.post("/api/v1/enrollments", { headers, data: { courseId: "en-a1", goals: [] } })).status()).toBe(201);
  const issued = await page.request.post("/api/v1/placement", { headers, data: { courseId: "en-a1" } });
  expect(issued.status()).toBe(201);
  const attempt = (await issued.json()).data;
  await learningDb(db => db.query("UPDATE learning_attempts SET expires_at=clock_timestamp()+interval '8 seconds' WHERE id=$1", [attempt.id]));
  await page.goto("/#placement/en-a1");
  await resumePlacementFullscreen(page);
  const option = attempt.questions[0].options[0];
  await page.getByRole("button", { name: option, exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Answers saved$/ })).toBeVisible();
  await expect(page.getByText("Time is up. Your saved answers have been marked.", { exact: true })).toBeVisible({ timeout: 15000 });
  const rows = await learningDb(db => db.query("SELECT result FROM learning_results WHERE attempt_id=$1", [attempt.id]));
  expect(rows.rows).toHaveLength(1);
  expect(rows.rows[0].result.outcome).toBe("deadline");
  expect(rows.rows[0].result.total).toBe(attempt.questions.length);
});

test("placement recovers an already marked result after the final response is lost", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "en-a1", goals: [] },
  });
  const attempt = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId: "en-a1" },
      })
    ).json()
  ).data;
  await learningDb((db) =>
    db.query(
      "UPDATE learning_attempts SET expires_at=clock_timestamp()+interval '5 seconds' WHERE id=$1",
      [attempt.id],
    ),
  );
  let lost = false;
  await page.route(`**/api/v1/attempts/${attempt.id}/finish`, async (route) => {
    if (!lost) {
      lost = true;
      expect((await route.fetch()).status()).toBe(200);
      await route.abort("failed");
    } else await route.continue();
  });
  await page.goto("/#placement/en-a1");
  const recover = page.getByRole("button", { name: "Get result", exact: true });
  await expect(recover).toBeVisible({ timeout: 10000 });
  await expect(page.locator("fieldset .answer").first()).toBeDisabled();
  expect(lost).toBe(true);
  await reloadPlacement(page);
  await expect(
    page.getByText("Time is up. Your saved answers have been marked.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(
    (
      await learningDb((db) =>
        db.query(
          "SELECT attempt_id FROM learning_results WHERE attempt_id=$1",
          [attempt.id],
        ),
      )
    ).rowCount,
  ).toBe(1);
  const recovered = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId: "en-a1" },
      })
    ).json()
  ).data;
  expect(recovered.id).toBe(attempt.id);
  expect(recovered.result.attemptId).toBe(attempt.id);
  const enrollments = (
    await (await page.request.get("/api/v1/enrollments")).json()
  ).data;
  const countAttempts = () =>
    learningDb(
      async (db) =>
        (
          await db.query(
            "SELECT id FROM learning_attempts WHERE user_id=(SELECT user_id FROM learning_attempts WHERE id=$1) AND course_id='en-a1'",
            [attempt.id],
          )
        ).rows,
    );
  await reloadPlacement(page);
  await expect(page.locator(".result-card h2")).toHaveText(
    `${recovered.result.score}%`,
  );
  expect(await countAttempts()).toHaveLength(1);
  expect(
    (await (await page.request.get("/api/v1/enrollments")).json()).data,
  ).toEqual(enrollments);
  await page
    .getByRole("button", { name: "Retake placement", exact: true })
    .click();
  await expect(page.locator(".placement-preparation")).toBeVisible();
  expect(await countAttempts()).toHaveLength(1);
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect(page.getByRole("timer")).toBeVisible();
  expect(await countAttempts()).toHaveLength(2);
});

test("reloading an expired pending placement marks the original attempt without starting a new clock", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "zh-1", goals: [] },
  });
  const attempt = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId: "zh-1" },
      })
    ).json()
  ).data;
  await learningDb((db) =>
    db.query(
      "UPDATE learning_attempts SET expires_at=clock_timestamp()+interval '5 seconds' WHERE id=$1",
      [attempt.id],
    ),
  );
  let offline = true;
  await page.route(`**/api/v1/attempts/${attempt.id}/finish`, (route) =>
    offline ? route.abort("failed") : route.continue(),
  );
  await page.goto("/#placement/zh-1");
  await expect(
    page.getByRole("button", { name: "Get result", exact: true }),
  ).toBeVisible({ timeout: 10000 });
  const pending = (
    await (
      await page.request.get("/api/v1/attempts/active?courseId=zh-1")
    ).json()
  ).data;
  expect(pending.id).toBe(attempt.id);
  offline = false;
  await reloadPlacement(page);
  await expect(
    page.getByText("Time is up. Your saved answers have been marked.", {
      exact: true,
    }),
  ).toBeVisible();
  const account = (await (await page.request.get("/api/v1/me")).json()).data;
  const attempts = (
    await learningDb((db) =>
      db.query(
        "SELECT id,submitted_at FROM learning_attempts WHERE user_id=$1 AND mode='placement'",
        [account.id],
      ),
    )
  ).rows;
  expect(attempts).toHaveLength(1);
  expect(attempts[0].id).toBe(attempt.id);
  expect(attempts[0].submitted_at).not.toBeNull();
});

test("a placement draft stays with its account when a different learner signs in", async ({
  page,
}) => {
  const headers = { origin: process.env.E2E_BASE_URL! };
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "en-a1", goals: [] },
  });
  const first = (
    await (
      await page.request.post("/api/v1/placement", {
        headers,
        data: { courseId: "en-a1" },
      })
    ).json()
  ).data;
  const firstAccount = (await (await page.request.get("/api/v1/me")).json())
    .data.id;
  await page.route(`**/api/v1/attempts/${first.id}/answers`, (route) =>
    route.abort("failed"),
  );
  await page.goto("/#placement/en-a1");
  await resumePlacementFullscreen(page);
  await page
    .getByRole("button", { name: first.questions[0].options[0], exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  const key = `polyglot.placement.${firstAccount}:${first.id}`;
  const originalDraft = await page.evaluate(
    (key) => localStorage.getItem(key),
    key,
  );
  expect(originalDraft).not.toBeNull();
  const registered = await page.request.post("/api/v1/auth/register", {
    headers,
    data: {
      name: "Second placement learner",
      email: `placement-scope-${randomUUID()}@example.invalid`,
      password: "native-experience-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(registered.status()).toBe(201);
  await page.request.post("/api/v1/enrollments", {
    headers,
    data: { courseId: "en-a1", goals: [] },
  });
  await reloadPlacement(page);
  await page.getByRole("button", { name: "Start placement", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Question navigation", exact: true }),
  ).toBeVisible();
  await expect(page.locator('.answer[aria-pressed="true"]')).toHaveCount(0);
  const second = (
    await (
      await page.request.get("/api/v1/attempts/active?courseId=en-a1")
    ).json()
  ).data;
  expect(second.id).not.toBe(first.id);
  expect(second.savedAnswers).toEqual({});
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    originalDraft,
  );
  expect(
    (
      await page.request.put(`/api/v1/attempts/${first.id}/answers`, {
        headers,
        data: { answers: {}, expectedRevision: 0 },
      })
    ).status(),
  ).toBe(404);
});
