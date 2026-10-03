import { test, expect, type Page } from "@playwright/test";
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
  await page.getByLabel("Write: I / am / a / student").fill("I am a student");
  const before = (
    await page.request.get("/api/v1/attempts/active?courseId=en-everyday")
  ).json();
  await page.reload();
  await expect(page.getByLabel("Write: I / am / a / student")).toHaveValue(
    "I am a student",
  );
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "History", exact: true }),
  ).toBeVisible();
  await page.goto("/#placement/en-everyday");
  await expect(page.getByLabel("Write: I / am / a / student")).toHaveValue(
    "I am a student",
  );
  expect(
    (
      await (
        await page.request.get("/api/v1/attempts/active?courseId=en-everyday")
      ).json()
    ).data,
  ).toEqual((await before).data);
  await page.getByRole("button", { name: "Stop attempt", exact: true }).click();
  expect(
    (await (await page.request.get("/api/v1/learning-policy")).json()).data
      .examActive,
  ).toBe(false);
});
test("ranking privacy and account locale are restored, handwriting undo and character switching persist separately", async ({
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
  const pad = page.getByRole("img", { name: "Viết bằng chuột / cảm ứng" });
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.8, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(pad.locator(".user-stroke")).toHaveCount(1);
  await page.getByRole("button", { name: "口", exact: true }).click();
  await expect(pad.locator(".user-stroke")).toHaveCount(0);
  await page.getByRole("button", { name: "人", exact: true }).click();
  await expect(pad.locator(".user-stroke")).toHaveCount(1);
  await page.getByRole("button", { name: "Lùi một nét", exact: true }).click();
  await page.reload();
  await expect(pad.locator(".user-stroke")).toHaveCount(0);
});
