import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, mkdir } from "node:fs/promises";
import { unitCopy } from "../../apps/web/src/unit-copy.js";
import { writingCopy } from "../../apps/web/src/writing-copy.js";

test.skip(
  !process.env.LEARNER_NATIVE_QA,
  "Requires the owned native QA services",
);

async function prepare(page: Page, courseId: string) {
  const headers = { origin: process.env.E2E_BASE_URL! };
  const registration = await page.request.post("/api/v1/auth/register", {
    headers,
    data: {
      name: "Writing learner",
      email: `writing-${randomUUID()}@example.invalid`,
      password: "writing-native-test-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(registration.status()).toBe(201);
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

test("Latin glyph choices preserve separate typing and drawn drafts through mode changes and account saves", async ({
  page,
}) => {
  await prepare(page, "en-a1");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#lesson/en-a1-01");
  const target = page.getByRole("combobox", {
    name: "Writing target",
    exact: true,
  });
  await expect(target).toBeVisible();
  await expect(target.locator("option")).toHaveCount(3);
  const active = page.locator(
    ".writing-practice-target:not([hidden]) .productive-task",
  );
  const mode = active.getByRole("combobox", {
    name: "Practice mode",
    exact: true,
  });
  await active.getByLabel("Writing draft", { exact: true }).fill("I");
  await mode.selectOption("both");
  const pad = active.getByTestId("freehand-pad");
  await expect(pad).toBeVisible();
  await pad.scrollIntoViewIfNeeded();
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8, {
    steps: 12,
  });
  await page.mouse.up();
  await expect(pad.locator("path")).toHaveCount(1);
  await mode.selectOption("drawing");
  await expect(
    active.getByLabel("Writing draft", { exact: true }),
  ).toBeHidden();
  await mode.selectOption("both");
  await expect(active.getByLabel("Writing draft", { exact: true })).toHaveValue(
    "I",
  );
  await expect(pad.locator("path")).toHaveCount(1);
  await target.selectOption({ label: "a" });
  await expect(active.getByLabel("Writing draft", { exact: true })).toHaveValue(
    "",
  );
  await active.getByLabel("Writing draft", { exact: true }).fill("a");
  await target.selectOption({ label: "I" });
  await expect(active.getByLabel("Writing draft", { exact: true })).toHaveValue(
    "I",
  );
  await expect(pad.locator("path")).toHaveCount(1);
  let dropAcknowledgement = true;
  await page.route("**/api/v1/work", async (route) => {
    if (route.request().method() === "POST" && dropAcknowledgement) {
      const committed = await route.fetch();
      expect(committed.status()).toBe(200);
      dropAcknowledgement = false;
      await route.abort("failed");
    } else await route.continue();
  });
  await active.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    active.getByRole("button", { name: "Retry the same save", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(mode).toHaveValue("both");
  await expect(pad.locator("path")).toHaveCount(1);
  await active
    .getByRole("button", { name: "Retry the same save", exact: true })
    .click();
  await expect(
    active.getByText("Saved draft", { exact: false }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(mode).toHaveValue("both");
  await expect(active.getByLabel("Writing draft", { exact: true })).toHaveValue(
    "I",
  );
  await expect(pad.locator("path")).toHaveCount(1);
  await active
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  await expect(active.getByTestId("writing-target-match")).toContainText(
    "100%",
  );
  const work = (
    await (await page.request.get("/api/v1/work?lessonId=en-a1-01")).json()
  ).data;
  expect(work).toHaveLength(1);
  expect(work[0].text).toBe("I");
  expect(work[0].practice.mode).toBe("both");
  expect(work[0].practice.drawing.kind).toBe("freehand");
  expect(work[0].practice.drawing.strokes).toHaveLength(1);
  expect(work[0].revision).toBe(2);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await mkdir(".data/follow-up/p02", { recursive: true });
  await page
    .locator(".lesson-contents")
    .getByRole("button", { name: "Writing practice", exact: true })
    .click();
  await page.screenshot({
    path: ".data/follow-up/p02/latin-375.png",
    animations: "disabled",
  });
  await prepare(page, "en-a1");
  await page.reload();
  await expect(mode).toHaveValue("typing");
  await expect(active.getByLabel("Writing draft", { exact: true })).toHaveValue(
    "",
  );
  await expect(active.getByTestId("freehand-pad")).toHaveCount(0);
  expect(
    (await (await page.request.get("/api/v1/work?lessonId=en-a1-01")).json())
      .data,
  ).toEqual([]);
});

test("Mandarin composition waits for commit and real touch strokes survive mode switches and draft reload", async ({
  page,
}) => {
  await prepare(page, "zh-1");
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/#lesson/zh-1-02");
  const active = page.locator(
    ".writing-practice-target:not([hidden]) .productive-task",
  );
  const mode = active.getByRole("combobox", {
    name: "Practice mode",
    exact: true,
  });
  const input = active.getByLabel("Writing draft", { exact: true });
  await input.dispatchEvent("compositionstart", { data: "r" });
  await input.fill("r");
  await expect(
    active.getByRole("button", { name: "Submit practice", exact: true }),
  ).toBeDisabled();
  await input.fill("人");
  await input.dispatchEvent("compositionend", { data: "人" });
  await mode.selectOption("both");
  const engine = active.getByTestId("handwriting"),
    pad = active.getByTestId("hanzi-pad");
  await expect(engine).toHaveAttribute("data-state", "ready");
  await active
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  const shard = JSON.parse(
    await readFile("apps/web/public/strokes/v2.0.1/4e.json", "utf8"),
  );
  const draw = async (median: [number, number][]) => {
    await pad.scrollIntoViewIfNeeded();
    const points = await pad.evaluate(
      (node, positions) =>
        positions.map(([x, y]) => {
          const svg = node as SVGSVGElement,
            point = svg.createSVGPoint();
          point.x = 24 + (x * 272) / 1024;
          point.y = 24 + ((900 - y) * 272) / 1024;
          const screen = point.matrixTransform(svg.getScreenCTM()!);
          return { x: screen.x, y: screen.y };
        }),
      median,
    );
    const cdp = await page.context().newCDPSession(page);
    expect(
      await page.evaluate(
        (positions) =>
          positions.every(({ x, y }) =>
            Boolean(
              document
                .elementFromPoint(x, y)
                ?.closest('[data-testid="hanzi-pad"]'),
            ),
          ),
        points,
      ),
    ).toBe(true);
    try {
      for (const [index, point] of points.entries())
        await cdp.send("Input.dispatchTouchEvent", {
          type: index ? "touchMove" : "touchStart",
          touchPoints: [{ ...point, id: 1 }],
        });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } finally {
      await cdp.detach();
    }
  };
  await draw(shard["人"].medians[0]);
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await mode.selectOption("typing");
  await expect(input).toHaveValue("人");
  await mode.selectOption("both");
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await draw(shard["人"].medians[1]);
  await expect(engine).toHaveAttribute("data-state", "complete");
  await active.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    active.getByText("Saved draft", { exact: false }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(mode).toHaveValue("both");
  await expect(input).toHaveValue("人");
  await active
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  await expect(active.getByTestId("writing-target-match")).toContainText(
    "100%",
  );
  const work = (
    await (await page.request.get("/api/v1/work?lessonId=zh-1-02")).json()
  ).data;
  expect(work[0].practice.drawing.glyphs).toEqual([
    {
      index: 0,
      character: "人",
      expectedStrokes: 2,
      correctStrokes: 2,
      mistakes: 0,
      hints: 0,
    },
  ]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await mkdir(".data/follow-up/p02", { recursive: true });
  await page
    .locator(".lesson-contents")
    .getByRole("button", { name: "Writing practice", exact: true })
    .click();
  await page.screenshot({
    path: ".data/follow-up/p02/hanzi-320.png",
    animations: "disabled",
  });
});

test("advanced paragraphs are optional, reachable from contents and leave course completion unchanged", async ({
  page,
}) => {
  await prepare(page, "en-c2");
  await page.goto("/#lesson/en-c2-01");
  const optional = page.locator("details.optional-writing");
  await expect(optional).not.toHaveAttribute("open", "");
  await expect(
    optional.getByLabel("Writing draft", { exact: true }),
  ).toBeHidden();
  const before = (await (await page.request.get("/api/v1/dashboard")).json())
    .data;
  await page
    .locator(".lesson-contents")
    .getByRole("button", { name: "Advanced writing (optional)", exact: true })
    .click();
  await expect(optional).toHaveAttribute("open", "");
  const model = (
    await (await page.request.get("/api/v1/lessons/en-c2-01")).json()
  ).data.unit.tasks.find(
    (task: { practiceTier?: string }) => task.practiceTier === "paragraph",
  ).model;
  await optional.getByLabel("Writing draft", { exact: true }).fill(model);
  await optional
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  await expect(
    optional.getByText("Submitted", { exact: false }).first(),
  ).toBeVisible();
  await expect(optional.getByTestId("writing-target-match")).toHaveCount(0);
  const after = (await (await page.request.get("/api/v1/dashboard")).json())
    .data;
  for (const field of ["completed", "streak", "activeDays", "enrollments"])
    expect(after[field]).toEqual(before[field]);
  await mkdir(".data/follow-up/p02", { recursive: true });
  await page
    .locator(".lesson-contents")
    .getByRole("button", { name: "Advanced writing (optional)", exact: true })
    .click();
  await page.screenshot({
    path: ".data/follow-up/p02/optional-paragraph-1280.png",
    animations: "disabled",
  });
});

test("the English workshop practices Latin characters and keeps a drawing across mode changes and reload", async ({
  page,
}) => {
  await prepare(page, "en-a1");
  await page.goto("/#workshop");
  await page
    .getByRole("combobox", { name: "Course language", exact: true })
    .selectOption("en");
  await expect(page.getByTestId("handwriting")).toHaveCount(0);
  const mode = page.getByRole("combobox", {
    name: "Type on keyboard",
    exact: true,
  });
  const input = page.getByRole("textbox", {
    name: "Type on keyboard",
    exact: true,
  });
  await input.focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("KeyI");
  await expect(page.locator(".keyboard-overlay kbd.pressed")).toHaveText("I");
  await page.keyboard.up("KeyI");
  await page.keyboard.up("Shift");
  await expect(input).toHaveValue("I");
  const pad = page.getByTestId("freehand-pad");
  await expect(pad).toBeVisible();
  await pad.scrollIntoViewIfNeeded();
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.8, {
    steps: 10,
  });
  await page.mouse.up();
  await expect(pad.locator("path")).toHaveCount(1);
  await mode.selectOption("typing");
  await mode.selectOption("both");
  await expect(pad.locator("path")).toHaveCount(1);
  await expect(input).toHaveValue("I");
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Course language", exact: true }),
  ).toHaveValue("en");
  await expect(pad.locator("path")).toHaveCount(1);
  await expect(input).toHaveValue("I");
});

for (const [locale, lessonId] of [
  ["vi", "en-a1-04"],
  ["zh", "en-a1-08"],
] as const) {
  test(`${locale}: word and sentence copying keep UI, explanation and course languages independent`, async ({
    page,
  }) => {
    await prepare(page, "en-a1");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/#lesson/${lessonId}`);
    await page
      .getByLabel("Ngôn ngữ giao diện", { exact: true })
      .selectOption(locale);
    const c = unitCopy(locale),
      w = writingCopy(locale);
    const active = page.locator(
      ".writing-practice-target:not([hidden]) .productive-task",
    );
    const input = active.getByLabel(c.writingDraft, { exact: true });
    const lesson = (
      await (await page.request.get(`/api/v1/lessons/${lessonId}`)).json()
    ).data;
    const model = lesson.unit.tasks.find(
      (task: { kind: string }) => task.kind === "writing",
    ).model;
    await expect(
      active.getByRole("combobox", { name: w.mode, exact: true }),
    ).toHaveValue("typing");
    if (locale === "vi") {
      await input.fill(model.toLowerCase());
      await active.getByRole("button", { name: c.submit, exact: true }).click();
      await expect(active.getByTestId("writing-target-match")).toContainText(
        "88%",
      );
      await expect(active.locator("blockquote strong")).toHaveText(model);
    }
    await input.fill(model);
    await active.getByRole("button", { name: c.submit, exact: true }).click();
    await expect(active.getByTestId("writing-target-match")).toContainText(
      "100%",
    );
    await page.reload();
    await expect(input).toHaveValue(model);
    const work = (
      await (await page.request.get(`/api/v1/work?lessonId=${lessonId}`)).json()
    ).data;
    expect(work[0].language).toBe("en");
    expect(lesson.audioLocale).toBe("en-US");
    expect(
      (await (await page.request.get("/api/v1/me")).json()).data.uiLocale,
    ).toBe(locale);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
