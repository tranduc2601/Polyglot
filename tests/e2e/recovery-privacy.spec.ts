import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";
async function register(page: Page) {
  await page.goto("/");
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: {
      dateOfBirth: "2000-01-01",
      name: "Recovery fixture",
      email: `recovery-${Date.now()}-${Math.random()}@example.invalid`,
      password: "recovery-password-long",
      uiLocale: "en",
    },
  });
  expect(response.status()).toBe(201);
  await page.reload();
  return (await response.json()).data.user;
}
test("pending microphone permission is closed after navigation without recording or upload", async ({
  page,
}) => {
  await register(page);
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({ json: { data: { speech: { available: true } } } }),
  );
  let uploads = 0;
  page.on("request", (request) => {
    if (request.url().includes("/tutor/pronunciation")) uploads++;
  });
  await page.goto("/#lesson/en-introductions");
  // goto creates a new document: install the synthetic permission hook on this document.
  await page.evaluate(() => {
    const w = window as any;
    w.syntheticAudio = new AudioContext();
    w.syntheticStream = w.syntheticAudio.createMediaStreamDestination().stream;
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () =>
        new Promise((resolve) => {
          w.releaseMic = () => resolve(w.syntheticStream);
        }),
    });
  });
  await page.getByLabel(/I agree/).check();
  await page.getByRole("button", { name: "Record voice", exact: true }).click();
  await page.waitForFunction(
    () => typeof (window as any).releaseMic === "function",
  );
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "History", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => (window as any).releaseMic());
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as any).syntheticStream.getTracks()[0].readyState,
        ),
      { timeout: 2000 },
    )
    .toBe("ended");
  expect(uploads).toBe(0);
  await page.evaluate(() => (window as any).syntheticAudio.close());
});
test("placement survives reload and navigation with the same attempt, draft and server deadline", async ({
  page,
}) => {
  await register(page);
  expect(
    (
      await page.request.post("/api/v1/enrollments", {
        headers: { Origin: origin },
        data: { courseId: "en-everyday", goals: [] },
      })
    ).status(),
  ).toBe(201);
  await page.goto("/#placement/en-everyday");
  await expect(page.locator(".placement-preparation")).toBeVisible();
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Question navigation", exact: true }),
  ).toBeVisible();
  const current = (
    await (
      await page.request.get("/api/v1/attempts/active?courseId=en-everyday")
    ).json()
  ).data;
  const question = current.questions[0];
  const answer = page.getByRole("button", {
    name: question.options[0],
    exact: true,
  });
  await answer.click();
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(
              "/api/v1/attempts/active?courseId=en-everyday",
            )
          ).json()
        ).data.savedAnswers[question.id],
    )
    .toBe(question.options[0]);
  const before = (
    await (
      await page.request.get("/api/v1/attempts/active?courseId=en-everyday")
    ).json()
  ).data;
  await page.reload();
  await expect(answer).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "History", exact: true }),
  ).toBeVisible();
  await page.goto("/#placement/en-everyday");
  await expect(answer).toHaveAttribute("aria-pressed", "true");
  expect(
    (
      await (
        await page.request.get("/api/v1/attempts/active?courseId=en-everyday")
      ).json()
    ).data,
  ).toEqual(before);
  await page.getByRole("button", { name: "Stop attempt", exact: true }).click();
  expect(
    (await (await page.request.get("/api/v1/learning-policy")).json()).data
      .examActive,
  ).toBe(false);
});
test("ranking privacy and account locale are restored, accepted handwriting survives character switching and explicit retry clears it", async ({
  page,
}) => {
  const user = await register(page);
  await page.request.put("/api/v1/rankings/preferences", {
    headers: { Origin: origin },
    data: { optIn: true, displayName: user.name },
  });
  await page.goto("/#rankings");
  const opt = page.getByLabel(/public ranking/);
  await expect(opt).toBeChecked();
  await opt.click();
  await expect(opt).not.toBeChecked();
  await page.reload();
  await expect(opt).not.toBeChecked();
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
  await expect
    .poll(
      async () =>
        (await (await page.request.get("/api/v1/me")).json()).data.uiLocale,
    )
    .toBe("vi");
  await page.evaluate(() => localStorage.setItem("polyglot.locale", "en"));
  await page.reload();
  await expect(page.getByLabel("Ngôn ngữ giao diện")).toHaveValue("vi");
  await page.goto("/#workshop");
  const engine = page.getByTestId("handwriting");
  await page
    .getByRole("button", { name: "Luyện từng nét", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-state", "practice");
  const pad = page.getByTestId("hanzi-pad");
  await pad.scrollIntoViewIfNeeded();
  const data = JSON.parse(
    await readFile("apps/web/public/strokes/v2.0.1/4e.json", "utf8"),
  );
  const points = await pad.evaluate((node, median: [number, number][]) => {
    const svg = node as SVGSVGElement;
    return median.map(([x, y]) => {
      const point = svg.createSVGPoint();
      point.x = 24 + (x * 272) / 1024;
      point.y = 24 + ((900 - y) * 272) / 1024;
      const screen = point.matrixTransform(svg.getScreenCTM()!);
      return [screen.x, screen.y];
    });
  }, data["人"].medians[0]);
  await page.mouse.move(points[0]![0]!, points[0]![1]!);
  await page.mouse.down();
  for (const [x, y] of points.slice(1))
    await page.mouse.move(x!, y!, { steps: 2 });
  await page.mouse.up();
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page.getByRole("button", { name: "口", exact: true }).click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "0");
  await page.getByRole("button", { name: "人", exact: true }).click();
  await page
    .getByRole("button", { name: "Tiếp tục luyện", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page.getByRole("button", { name: "Làm lại", exact: true }).click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "0");
  await page.reload();
  await expect(engine).toHaveAttribute("data-correct-strokes", "0");
  await page
    .getByRole("button", { name: "Tiếp tục luyện", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "0");
});
