import { test, expect, type Page, type Request } from "@playwright/test";

function responseBarrier(page: Page) {
  let request: Request, finish!: () => void;
  const settled = new Promise<void>((resolve) => {
    finish = resolve;
  });
  page.on("response", (response) => {
    if (response.request() === request) void response.finished().then(finish);
  });
  page.on("requestfailed", (failed) => {
    if (failed === request) finish();
  });
  return {
    hold: (pending: Request) => {
      request = pending;
    },
    flush: async () => {
      await settled;
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      });
    },
  };
}

const user = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Request order",
  email: "order@example.invalid",
  role: "learner",
  uiLocale: "en",
  timezone: "Asia/Saigon",
  ageAssurance: "unverified",
  dateOfBirth: "2000-01-01",
};

test("an old room poll cannot reopen the interface after leaving", async ({
  page,
}) => {
  const barrier = responseBarrier(page);
  let ended = false,
    messages = 0;
  let release!: () => void, started!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const pending = new Promise<void>((resolve) => {
    started = resolve;
  });
  const match = () => ({
    id: "22222222-2222-4222-8222-222222222222",
    mode: "practice",
    language: "en",
    state: ended ? "finished" : "active",
    deadline: new Date(Date.now() + 600000).toISOString(),
    questions: [],
    partnerId: "33333333-3333-4333-8333-333333333333",
  });
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = [];
    if (path.endsWith("/me")) data = user;
    else if (path.endsWith("/matchmaking"))
      data = {
        ticket: { state: ended ? "finished" : "accepted" },
        match: match(),
        cooldownUntil: null,
      };
    else if (path.endsWith("/leave")) {
      ended = true;
      data = { left: true };
    } else if (path.endsWith("/messages")) {
      if (++messages === 2) {
        barrier.hold(route.request());
        started();
        await held;
      }
    } else if (path.includes("/matches/")) data = match();
    await route.fulfill({ json: { data } }).catch(() => {});
  });
  await page.goto("/#practice");
  await expect(
    page.getByRole("heading", { name: "Room is active" }),
  ).toBeVisible();
  await pending;
  await page.getByRole("button", { name: "Leave room", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Session has ended" }),
  ).toBeVisible();
  release();
  await barrier.flush();
  expect(await page.locator(".message-compose").count()).toBe(0);
  await expect(
    page.getByRole("heading", { name: "Session has ended" }),
  ).toBeVisible();
});

test("a slow previous resource search cannot replace results for the selected language", async ({
  page,
}) => {
  const barrier = responseBarrier(page);
  let release!: () => void, started!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const pending = new Promise<void>((resolve) => {
    started = resolve;
  });
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    let data: unknown = [];
    if (url.pathname.endsWith("/me")) data = user;
    else if (url.pathname.endsWith("/library/search")) {
      const language = url.searchParams.get("language");
      data = {
        resources: [
          {
            id: language,
            title: language === "zh" ? "Chinese result" : "English result",
            source: "fixture",
            license: "CC0",
            url: "",
          },
        ],
        remoteStatus: "disabled",
      };
      if (language === "en") {
        barrier.hold(route.request());
        started();
        await held;
      }
    }
    await route.fulfill({ json: { data } }).catch(() => {});
  });
  await page.goto("/#library");
  await pending;
  await page.getByLabel("Course language", { exact: true }).selectOption("zh");
  await expect(
    page.getByRole("heading", { name: "Chinese result" }),
  ).toBeVisible();
  release();
  await barrier.flush();
  expect(
    await page.getByRole("heading", { name: "English result" }).count(),
  ).toBe(0);
  await expect(
    page.getByRole("heading", { name: "Chinese result" }),
  ).toBeVisible();
});

test("failed ranked cancellation leaves the attempt usable for retry", async ({
  page,
}) => {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const match = {
      id: "22222222-2222-4222-8222-222222222222",
      mode: "ranked",
      language: "en",
      state: "active",
      deadline: new Date(Date.now() + 600000).toISOString(),
      questions: [
        {
          id: "q1",
          type: "choice",
          prompt: "Choose a word",
          options: ["hello", "bye"],
        },
      ],
      partnerId: "33333333-3333-4333-8333-333333333333",
    };
    if (path.endsWith("/leave")) {
      await route.fulfill({
        status: 503,
        json: {
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Service unavailable",
          },
        },
      });
      return;
    }
    const data = path.endsWith("/me")
      ? user
      : path.endsWith("/time")
        ? { serverTime: new Date().toISOString() }
        : path.endsWith("/matchmaking")
          ? { ticket: { state: "accepted" }, match, cooldownUntil: null }
          : path.includes("/matches/")
            ? match
            : [];
    await route.fulfill({ json: { data } });
  });
  await page.goto("/#practice");
  const attempt = page.locator(".attempt-card");
  await attempt
    .getByRole("button", { name: "Stop attempt", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(
    attempt.getByRole("button", { name: "Stop attempt", exact: true }),
  ).toBeEnabled();
  await expect(
    attempt.getByRole("button", { name: "Submit", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("heading", { name: "Room is active" }),
  ).toBeVisible();
});

test("rapid UI language changes persist the last choice despite a slow first save", async ({
  page,
}) => {
  let savedLocale = "en",
    completed = 0;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/me/preferences")) {
      const next = route.request().postDataJSON().uiLocale;
      if (next === "vi")
        await new Promise((resolve) => setTimeout(resolve, 500));
      savedLocale = next;
      ++completed;
    }
    const data =
      path.endsWith("/me") || path.endsWith("/me/preferences")
        ? { ...user, uiLocale: savedLocale }
        : [];
    await route.fulfill({ json: { data } });
  });
  await page.goto("/#settings");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("zh");
  await expect.poll(() => completed).toBe(2);
  await page.reload();
  await expect(page.getByLabel("Ngôn ngữ giao diện")).toHaveValue("zh");
});
