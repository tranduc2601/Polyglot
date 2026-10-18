import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { rankingCopy } from "../../apps/web/src/ranking-copy.js";

test("two learners complete the same Chinese ranked test independently of UI language", async ({
  browser,
}) => {
  const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  const pages = await Promise.all(contexts.map((context) => context.newPage()));
  const a = pages[0]!,
    b = pages[1]!;
  try {
    for (const [index, page] of pages.entries()) {
      const signup = await page.request.post("/api/v1/auth/register", {
        headers: { Origin: origin },
        data: {
          name: `Ranked learner ${index}`,
          email: `ranked-ui-${Date.now()}-${index}@example.invalid`,
          password: "ranked-test-password",
          dateOfBirth: "2000-01-01",
          uiLocale: "en",
        },
      });
      expect(signup.status()).toBe(201);
      await page.goto("/#practice");
      await page
        .getByLabel("Course language", { exact: true })
        .selectOption("zh");
      await page
        .getByRole("button", { name: "Self test", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Find a ranked opponent", exact: true })
        .click();
    }
    for (const page of pages)
      await page
        .getByRole("button", { name: "I am ready", exact: true })
        .click();
    for (const page of pages)
      await expect(
        page.getByRole("heading", { name: "Room is active" }),
      ).toBeVisible();
    const matches = await Promise.all(
      pages.map(
        async (page) =>
          (await (await page.request.get("/api/v1/matchmaking")).json()).data
            .match,
      ),
    );
    expect(matches[0].id).toBe(matches[1].id);
    expect(matches[0].questions).toEqual(matches[1].questions);
    for (const question of matches[0].questions) {
      expect(question.answer).toBeUndefined();
      expect(question.feedback).toBeUndefined();
      expect(
        [question.prompt, ...(question.options ?? [])].join(" "),
      ).not.toMatch(/[a-z]/i);
    }
    await a
      .getByRole("group", { name: /选择问候语/ })
      .getByRole("button", { name: "你好", exact: true })
      .click();
    await a
      .getByRole("group", { name: /“我”指的是谁/ })
      .getByRole("button", { name: "说话的人", exact: true })
      .click();
    await a.getByLabel("输入：你好", { exact: true }).fill("你好");
    await a
      .locator(".attempt-card")
      .getByRole("button", { name: "Submit", exact: true })
      .click();
    await expect(a.locator(".attempt-card")).toHaveCount(0);
    await b.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
    await expect(b.getByLabel("输入：你好", { exact: true })).toBeVisible();
    await b
      .locator(".attempt-card")
      .getByRole("button", { name: "Nộp bài", exact: true })
      .click();
    await expect(
      a.getByRole("heading", { name: "Session has ended" }),
    ).toBeVisible();
    const result = (
      await (await a.request.get(`/api/v1/matches/${matches[0].id}`)).json()
    ).data;
    expect(
      result.results
        .map((r: { score: number }) => r.score)
        .sort((x: number, y: number) => x - y),
    ).toEqual([0, 100]);
  } finally {
    for (const page of pages) {
      const response = await page.request
        .get("/api/v1/matchmaking")
        .catch(() => null);
      if (response?.ok()) {
        const state = (await response.json()).data;
        await page.request.post(
          state.match?.state === "active"
            ? `/api/v1/rooms/${state.match.id}/leave`
            : "/api/v1/matchmaking/cancel",
          { headers: { Origin: origin }, data: {} },
        );
      }
    }
    await Promise.all(contexts.map((context) => context.close()));
  }
});
test("two real accounts enter a private room, exchange text and block without automatic ban", async ({
  browser,
}) => {
  const first = await browser.newContext(),
    second = await browser.newContext();
  const a = await first.newPage(),
    b = await second.newPage();
  try {
    for (const [page, index] of [
      [a, 1],
      [b, 2],
    ] as const) {
      await page.goto("/");
      await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
      const response = await page.request.post("/api/v1/auth/register", {
        headers: {
          Origin: process.env.E2E_BASE_URL ?? "http://localhost:5173",
        },
        data: {
          dateOfBirth: "2000-01-01",
          name: `Practice learner ${index}`,
          email: `room-${Date.now()}-${index}@example.invalid`,
          password: "room-test-password",
          uiLocale: "en",
        },
      });
      expect(response.status()).toBe(201);
      await page.reload();
      await page
        .getByRole("button", { name: "Practice together", exact: true })
        .click();
      await page
        .getByLabel("Course language", { exact: true })
        .selectOption("zh");
      await page
        .getByRole("button", { name: "Find a practice partner", exact: true })
        .click();
    }
    await a.getByRole("button", { name: "I am ready", exact: true }).click();
    await b.getByRole("button", { name: "I am ready", exact: true }).click();
    await expect(
      a.getByRole("heading", { name: "Room is active" }),
    ).toBeVisible();
    await a
      .getByLabel("Message", { exact: true })
      .fill("Hello from a real partner.");
    await a.getByRole("button", { name: "Send", exact: true }).click();
    await expect(
      b.getByText("Hello from a real partner.", { exact: true }),
    ).toBeVisible();
    await b.getByRole("button", { name: "Report", exact: true }).click();
    await b
      .getByLabel("Report reason")
      .fill("Report workflow test; no harassment actually occurred.");
    await b.getByRole("button", { name: "Send", exact: true }).last().click();
    await b
      .getByRole("button", { name: "Block this person", exact: true })
      .click();
    await expect(
      a.getByRole("heading", { name: "Session has ended" }),
    ).toBeVisible();
    await expect(
      b.getByRole("button", { name: "Administration", exact: true }),
    ).toHaveCount(0);
    await b.screenshot({
      path: "docs/screenshots/practice-room.png",
      fullPage: true,
    });
  } finally {
    for (const page of [a, b]) {
      if (!page.isClosed()) {
        const status = await page.request
          .get("/api/v1/matchmaking")
          .catch(() => null);
        if (status?.ok()) {
          const state = (await status.json()).data;
          const path =
            state.match?.state === "active"
              ? `/api/v1/rooms/${state.match.id}/leave`
              : "/api/v1/matchmaking/cancel";
          await page.request.post(path, {
            headers: {
              Origin: process.env.E2E_BASE_URL ?? "http://localhost:5173",
            },
            data: {},
          });
        }
      }
    }
    await first.close();
    await second.close();
  }
});

test("P06 anonymous ranking uses real settled EN/ZH matches, survives stale responses and never echoes a legacy client name", async ({
  browser,
}) => {
  test.skip(!process.env.LEARNER_NATIVE_QA, "Requires owned native QA");
  test.setTimeout(90000);
  const origin = process.env.E2E_BASE_URL!;
  const contexts = await Promise.all([
    browser.newContext({ baseURL: origin }),
    browser.newContext({ baseURL: origin }),
  ]);
  const pages = await Promise.all(contexts.map((c) => c.newPage())),
    a = pages[0]!,
    b = pages[1]!;
  const names = [
    `Private learner ${randomUUID().slice(0, 8)}`,
    `Public peer ${randomUUID().slice(0, 8)}`,
  ];
  let release: (() => void) | undefined;
  const post = async (page: typeof a, path: string, data: unknown = {}) => {
    const r = await page.request.post(`/api/v1${path}`, {
      headers: { origin },
      data,
    });
    expect(r.ok()).toBe(true);
    return (await r.json()).data;
  };
  try {
    for (const [i, page] of pages.entries()) {
      await post(page, "/auth/register", {
        name: names[i],
        email: `ranking-private-${randomUUID()}@example.invalid`,
        password: "ranking-native-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      });
    }
    const identity = (await (await a.request.get("/api/v1/me")).json()).data;
    expect(
      (await (await a.request.get("/api/v1/rankings/preferences")).json()).data
        .displayMode,
    ).toBe("anonymous");
    for (const language of ["en", "zh"]) {
      for (const page of pages)
        await post(page, "/matchmaking", { mode: "ranked", language });
      const matches = await Promise.all(
        pages.map(
          async (page) =>
            (await (await page.request.get("/api/v1/matchmaking")).json()).data
              .match,
        ),
      );
      expect(matches[0].id).toBe(matches[1].id);
      for (const q of matches[0].questions) expect(q.answer).toBeUndefined();
      for (const page of pages)
        await post(page, `/matches/${matches[0].id}/ready`);
      for (const page of pages)
        await post(page, `/matches/${matches[0].id}/submit`, { answers: {} });
      const settled = (
        await (await a.request.get(`/api/v1/matches/${matches[0].id}`)).json()
      ).data;
      expect(settled.state).toBe("finished");
      expect(settled.results.map((r: { score: number }) => r.score)).toEqual([
        0, 0,
      ]);
    }
    const peer = await b.request.put("/api/v1/rankings/preferences", {
      headers: { origin },
      data: { optIn: true, displayName: names[1] },
    });
    expect(peer.status()).toBe(200);
    expect((await peer.json()).data.displayMode).toBe("named");
    await a.goto("/#rankings");
    const mode = a.getByRole("combobox", {
      name: "Ranking identity",
      exact: true,
    });
    const participation = a.getByRole("checkbox");
    await expect(mode).toBeEnabled();
    await mode.selectOption("named");
    await expect(participation).toBeEnabled();
    await participation.click();
    await expect(participation).toBeChecked();
    await expect(mode).toBeEnabled();
    await expect(
      a.getByRole("cell", { name: names[0]!, exact: true }),
    ).toBeVisible();
    let arrived!: () => void, finished!: () => void;
    const held = new Promise<void>((resolve) => {
        release = resolve;
      }),
      seen = new Promise<void>((resolve) => {
        arrived = resolve;
      }),
      settledResponse = new Promise<void>((resolve) => {
        finished = resolve;
      });
    let hold = true;
    await a.route("**/api/v1/rankings?language=en", async (route) => {
      if (!hold) return route.continue();
      hold = false;
      const response = await route.fetch();
      expect(
        (await response.json()).data.some(
          (r: { name: string }) => r.name === names[0],
        ),
      ).toBe(true);
      arrived();
      await held;
      await route.fulfill({ response }).catch(() => {});
      finished();
    });
    await a
      .getByRole("button", { name: "Refresh rankings", exact: true })
      .click();
    await seen;
    const current = (
      await (await a.request.get("/api/v1/rankings/preferences")).json()
    ).data;
    const hidden = await a.request.put("/api/v1/rankings/preferences", {
      headers: { origin },
      data: {
        optIn: true,
        displayMode: "anonymous",
        expectedRevision: current.revision,
        displayName: names[0],
      },
    });
    expect(hidden.status()).toBe(200);
    const alias = (await hidden.json()).data.anonymousLabel;
    await a.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(mode).toHaveValue("anonymous");
    await expect(mode).toBeEnabled();
    await expect(
      a.getByRole("cell", { name: alias, exact: true }),
    ).toBeVisible();
    release!();
    await settledResponse;
    await expect(
      a.getByRole("cell", { name: names[0]!, exact: true }),
    ).toHaveCount(0);
    await a.unroute("**/api/v1/rankings?language=en");
    await mode.selectOption("named");
    await expect(mode).toBeEnabled();
    await expect(
      a.getByRole("cell", { name: names[0]!, exact: true }),
    ).toBeVisible();
    const confirmation = a.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/rankings/preferences") &&
        r.request().method() === "PUT",
    );
    await mode.selectOption("anonymous");
    const accepted = await confirmation;
    expect(accepted.status()).toBe(200);
    expect(accepted.request().postDataJSON().displayName).toBeUndefined();
    expect((await accepted.json()).data.anonymousLabel).toBe(alias);
    await expect(mode).toBeEnabled();
    await a.reload();
    await expect(mode).toHaveValue("anonymous");
    await expect(participation).toBeChecked();
    for (const language of ["en", "zh"]) {
      const result = await b.request.get(
          `/api/v1/rankings?language=${language}`,
        ),
        text = await result.text();
      expect(result.headers()["cache-control"]).toContain("no-store");
      expect(text).not.toContain(names[0]!);
      expect(text).not.toContain(identity.id);
      expect(text).not.toContain(identity.email);
      const row = JSON.parse(text).data.find(
        (r: { name: string }) => r.name === alias,
      );
      expect(row).toEqual({ name: alias, points: 1, matches: 1 });
    }
    await a
      .getByRole("combobox", { name: "Course language", exact: true })
      .selectOption("zh");
    for (const locale of ["vi", "zh", "en"] as const) {
      await a
        .getByRole("combobox", { name: "Ngôn ngữ giao diện", exact: true })
        .selectOption(locale);
      await expect(
        a.getByRole("combobox", {
          name: rankingCopy(locale).identity,
          exact: true,
        }),
      ).toHaveValue("anonymous");
      await expect(
        a.getByRole("cell", { name: alias, exact: true }),
      ).toBeVisible();
      if (locale === "zh") {
        await a.setViewportSize({ width: 375, height: 812 });
        await expect
          .poll(() =>
            a.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          )
          .toBe(true);
        await mkdir("docs/screenshots", { recursive: true });
        await a.screenshot({
          path: "docs/screenshots/rankings-anonymous-zh-375.png",
          fullPage: true,
        });
      }
    }
    const legacy = await a.request.put("/api/v1/rankings/preferences", {
      headers: { origin },
      data: { optIn: true, displayName: names[0] },
    });
    expect(legacy.status()).toBe(200);
    expect((await legacy.json()).data.displayName).toBe(alias);
    const conflict = a.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/rankings/preferences") &&
        r.request().method() === "PUT",
    );
    await expect(participation).toBeEnabled();
    await participation.click();
    expect((await conflict).status()).toBe(409);
    await expect(a.getByRole("alert")).toContainText(
      "ranking preferences changed",
    );
    await expect(participation).toBeEnabled();
    await expect(participation).toBeChecked();
    await participation.click();
    await expect(participation).not.toBeChecked();
    await expect(participation).toBeEnabled();
    for (const language of ["en", "zh"]) {
      const data = (
        await (
          await b.request.get(`/api/v1/rankings?language=${language}`)
        ).json()
      ).data;
      expect(data.some((r: { name: string }) => r.name === alias)).toBe(false);
      expect(data.find((r: { name: string }) => r.name === names[1])).toEqual({
        name: names[1],
        points: 1,
        matches: 1,
      });
    }
    expect((await (await a.request.get("/api/v1/me")).json()).data.name).toBe(
      names[0],
    );
  } finally {
    release?.();
    for (const [i, page] of pages.entries()) {
      await page.request
        .put("/api/v1/rankings/preferences", {
          headers: { origin },
          data: { optIn: false, displayName: names[i] },
        })
        .catch(() => {});
      const state = await page.request
        .get("/api/v1/matchmaking")
        .then((r) => r.json())
        .then((r) => r.data)
        .catch(() => null);
      if (state)
        await post(
          page,
          state.match?.state === "active"
            ? `/rooms/${state.match.id}/leave`
            : "/matchmaking/cancel",
        ).catch(() => {});
    }
    await Promise.all(contexts.map((c) => c.close()));
  }
});
