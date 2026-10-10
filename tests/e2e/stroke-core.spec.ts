import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";
async function workshop(page: Page, integrated = false) {
  if (process.env.STROKE_COMPONENT_TEST === "1")
    await page.route("**/api/v1/me", (route) =>
      route.fulfill({
        status: 401,
        json: { error: { code: "UNAUTHENTICATED" } },
      }),
    );
  await page.goto("/");
  if (process.env.STROKE_COMPONENT_TEST === "1") {
    if (integrated)
      await page.route("**/api/v1/lessons/**", (route) =>
        route.fulfill({
          status: 503,
          json: {
            error: {
              code: "SERVICE_UNAVAILABLE",
              message: "Lesson transport disabled in this component fixture",
            },
          },
        }),
      );
    const entry = await (await page.request.get("/src/main.tsx")).text();
    const reactUrl = entry.match(/from "([^"]+\/react\.js[^\"]*)"/)![1]!;
    const domUrl = entry.match(
      /from "([^"]+\/react-dom_client\.js[^\"]*)"/,
    )![1]!;
    await page.addScriptTag({
      type: "module",
      content: `
      import React from ${JSON.stringify(reactUrl)};
      import ReactDOM from ${JSON.stringify(domUrl)};
      import { Handwriting } from "/src/handwriting.tsx";
      import { Workshop } from "/src/workshop.tsx";
      import { AppContext } from "/src/context.tsx";
      import { translator } from "/src/i18n.ts";
      const { createElement, useState } = React; const { createRoot } = ReactDOM;
      const target = document.createElement("main"); document.body.replaceChildren(target);
      function Fixture() {
        const [character, setCharacter] = useState("人"); const [locale, setLocale] = useState("en"); const [owner, setOwner] = useState("isolated-stroke-test");
        return createElement("div", null,
          createElement("select", { "aria-label": "Ngôn ngữ giao diện", value: locale, onChange: (event) => setLocale(event.target.value) }, ...["en", "vi", "zh"].map(value => createElement("option", { value, key: value }, value))),
          createElement("select", { "aria-label": "Fixture account", value: owner, onChange: (event) => setOwner(event.target.value) }, ...["isolated-stroke-test", "other-stroke-test"].map(value => createElement("option", { value, key: value }, value))),
          ${integrated} ? createElement(AppContext.Provider, { value: {
            user: { id: owner, name: owner, email: owner + "@example.invalid", role: "learner", uiLocale: locale, timezone: "Asia/Saigon", ageAssurance: "unverified", dateOfBirth: "2000-01-01" },
            locale, t: translator(locale), updateUser: () => {}, go: () => {}, refresh: () => {}, revision: 0,
          } }, createElement(Workshop)) : createElement(Handwriting, { character, onCharacterChange: setCharacter, userId: owner, locale }));
      }
      createRoot(target).render(createElement(Fixture));
    `,
    });
    await expect(page.getByTestId("handwriting")).toHaveAttribute(
      "data-state",
      "ready",
    );
    return;
  }
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: {
      name: "Stroke practice",
      email: `strokes-${Date.now()}-${Math.random()}@example.invalid`,
      password: "stroke-practice-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
  await page.reload();
  await page
    .getByRole("button", { name: "Writing & games", exact: true })
    .click();
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-state",
    "ready",
  );
}

async function median(character: string, stroke: number) {
  const shard = Math.floor(character.codePointAt(0)! / 256).toString(16);
  const data = JSON.parse(
    await readFile(`apps/web/public/strokes/v2.0.1/${shard}.json`, "utf8"),
  );
  return data[character].medians[stroke] as [number, number][];
}

async function draw(page: Page, points: [number, number][], touch = false) {
  const pad = page.getByTestId("hanzi-pad");
  await pad.scrollIntoViewIfNeeded();
  const screen = await pad.evaluate(
    (node, positions) =>
      positions.map(([x, y]) => {
        const svg = node as SVGSVGElement;
        const point = svg.createSVGPoint();
        point.x = 24 + (x * 272) / 1024;
        point.y = 24 + ((900 - y) * 272) / 1024;
        const transformed = point.matrixTransform(svg.getScreenCTM()!);
        return [transformed.x, transformed.y] as [number, number];
      }),
    points,
  );
  if (touch) {
    const session = await page.context().newCDPSession(page);
    for (let index = 0; index < screen.length; index++) {
      const [x, y] = screen[index]!;
      await session.send("Input.dispatchTouchEvent", {
        type: index === 0 ? "touchStart" : "touchMove",
        touchPoints: [{ x, y, id: 7 }],
      });
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.detach();
  } else {
    await page.mouse.move(screen[0]![0]!, screen[0]![1]!);
    await page.mouse.down();
    for (const [x, y] of screen.slice(1))
      await page.mouse.move(x!, y!, { steps: 3 });
    await page.mouse.up();
  }
}

test("replay progressively draws real paths in order and the next stroke marker starts on the sourced median", async ({
  page,
}) => {
  await workshop(page);
  await page
    .getByRole("button", { name: "Replay strokes", exact: true })
    .click();
  const engine = page.getByTestId("handwriting");
  await expect(engine).toHaveAttribute("data-state", "animating");
  await expect(engine).toHaveAttribute("data-active-stroke", "1");
  const offsets: number[] = [];
  for (let sample = 0; sample < 5; sample++) {
    offsets.push(
      await page
        .getByTestId("hanzi-pad")
        .locator("path[stroke-dasharray]")
        .nth(2)
        .evaluate((node) =>
          Number.parseFloat((node as SVGElement).style.strokeDashoffset),
        ),
    );
    await page.waitForTimeout(100);
  }
  expect(new Set(offsets).size).toBeGreaterThan(1);
  await expect(engine).toHaveAttribute("data-active-stroke", "2");
  await expect(engine).toHaveAttribute("data-state", "ready");
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  const point = (await median("人", 0))[0]!;
  await expect(page.getByTestId("stroke-start")).toHaveAttribute(
    "cx",
    String(24 + (point[0] * 272) / 1024),
  );
  await expect(page.getByTestId("stroke-start")).toHaveAttribute(
    "cy",
    String(24 + ((900 - point[1]) * 272) / 1024),
  );
});

test("practice rejects backwards and out-of-order strokes, accepts ordered medians, and retry clears feedback", async ({
  page,
}) => {
  await workshop(page);
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await draw(page, [...(await median("人", 0))].reverse());
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-mistakes",
    "1",
  );
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-correct-strokes",
    "0",
  );
  await draw(page, await median("人", 1));
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-mistakes",
    "2",
  );
  await draw(page, await median("人", 0));
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-correct-strokes",
    "1",
  );
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-correct-strokes",
    "1",
  );
  await draw(page, await median("人", 1));
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-state",
    "complete",
  );
  await expect(page.getByTestId("practice-score")).toContainText("50%");
  await page.getByRole("button", { name: "Làm lại", exact: true }).click();
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-correct-strokes",
    "0",
  );
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-mistakes",
    "0",
  );
});

test("advanced and traditional characters load locally, and input remains aligned on a scrolled narrow screen", async ({
  page,
}) => {
  await workshop(page);
  await page.getByRole("textbox", { name: "Chinese character" }).fill("龍");
  await page
    .getByRole("button", { name: "Load character", exact: true })
    .click();
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-character",
    "龍",
  );
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-stroke-count",
    "16",
  );
  await page.getByRole("textbox", { name: "Chinese character" }).fill("学");
  await page
    .getByRole("button", { name: "Load character", exact: true })
    .click();
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-stroke-count",
    "8",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await page.getByTestId("hanzi-pad").scrollIntoViewIfNeeded();
  await draw(page, await median("学", 0), true);
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-correct-strokes",
    "1",
  );
  await expect(page.getByTestId("handwriting")).toHaveAttribute(
    "data-mistakes",
    "0",
  );
});

test("unsupported characters fail clearly and a cancelled load cannot overwrite a newer character", async ({
  page,
}) => {
  await workshop(page);
  const input = page.getByRole("textbox", { name: "Chinese character" });
  const engine = page.getByTestId("handwriting");
  await input.fill("龘");
  await page
    .getByRole("button", { name: "Load character", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-state", "error");
  await expect(
    page.getByText(
      "Stroke data is unavailable for this character. Try another character or retry.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(engine).toHaveAttribute("data-state", "error");
  await input.fill("学");
  await page
    .getByRole("button", { name: "Load character", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-state", "ready");
  let release: () => void = () => {};
  await page.route("**/strokes/v2.0.1/99.json", async (route) => {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    await route.continue().catch(() => {});
  });
  await input.fill("餐");
  await page
    .getByRole("button", { name: "Load character", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-state", "loading");
  await input.fill("中");
  await page
    .getByRole("button", { name: "Load character", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-state", "ready");
  release();
  await expect(engine).toHaveAttribute("data-character", "中");
  await expect(engine).toHaveAttribute("data-stroke-count", "4");
});

test("accepted strokes resume after reload without dropping retries, hints or the tracing choice", async ({
  page,
}) => {
  test.skip(
    process.env.STROKE_COMPONENT_TEST !== "1",
    "Uses the isolated component account fixture",
  );
  await workshop(page);
  const engine = page.getByTestId("handwriting");
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await page.getByLabel("Show tracing outline", { exact: true }).uncheck();
  await draw(page, [...(await median("人", 0))].reverse());
  await expect(engine).toHaveAttribute("data-mistakes", "1");
  await page
    .getByRole("button", { name: "Show next stroke", exact: true })
    .click();
  await draw(page, await median("人", 0));
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page.reload();
  await workshop(page);
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-active-stroke", "2");
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await expect(engine).toHaveAttribute("data-mistakes", "1");
  await expect(
    page.getByLabel("Show tracing outline", { exact: true }),
  ).not.toBeChecked();
  await expect(engine).toContainText("Hints: 1");
  await draw(page, [...(await median("人", 1))].reverse());
  await expect(engine).toHaveAttribute("data-mistakes", "2");
  await draw(page, await median("人", 1));
  await expect(engine).toHaveAttribute("data-state", "complete");
  await expect(page.getByTestId("practice-score")).toContainText("50%");
  await page.reload();
  await workshop(page);
  await expect(
    page.getByRole("button", { name: "Resume practice", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByTestId("practice-score")).toContainText("50%");
});

test("partial practice belongs to its account and character and explicit retry clears it", async ({
  page,
}) => {
  test.skip(
    process.env.STROKE_COMPONENT_TEST !== "1",
    "Uses the isolated component account fixture",
  );
  await workshop(page);
  const engine = page.getByTestId("handwriting");
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await page.getByLabel("Show tracing outline", { exact: true }).uncheck();
  await draw(page, await median("人", 0));
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page.getByLabel("Fixture account").selectOption("other-stroke-test");
  await expect(engine).toHaveAttribute("data-state", "ready");
  await expect(
    page.getByLabel("Show tracing outline", { exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("button", { name: "Resume practice", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Fixture account").selectOption("isolated-stroke-test");
  await expect(
    page.getByRole("button", { name: "Resume practice", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Show tracing outline", { exact: true }),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "口", exact: true }).click();
  await expect(engine).toHaveAttribute("data-character", "口");
  await expect(engine).toHaveAttribute("data-state", "ready");
  await expect(
    page.getByRole("button", { name: "Resume practice", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "人", exact: true }).click();
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "0");
  await page.reload();
  await workshop(page);
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "0");
});

test("unavailable browser storage does not claim saved progress or prevent practice", async ({
  page,
}) => {
  test.skip(
    process.env.STROKE_COMPONENT_TEST !== "1",
    "Uses the isolated component fixture",
  );
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("polyglot.hanzi"))
        throw new DOMException("Storage blocked", "QuotaExceededError");
      original.call(this, key, value);
    };
  });
  await workshop(page);
  const engine = page.getByTestId("handwriting");
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await draw(page, await median("人", 0));
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page
    .getByRole("button", { name: "Replay strokes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Stop demonstration", exact: true })
    .click();
  await expect(
    page.getByText("Saved practice in this browser", { exact: false }),
  ).toHaveCount(0);
  await expect(engine).toContainText("Browser storage is unavailable");
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await draw(page, await median("人", 1));
  await expect(engine).toHaveAttribute("data-state", "complete");
  await expect(page.getByTestId("practice-score")).toContainText("100%");
  await expect(engine).toContainText("Browser storage is unavailable");
});

test("actual Workshop remembers the active character and resumes after mode switches and reload per account", async ({
  page,
}) => {
  test.skip(
    process.env.STROKE_COMPONENT_TEST !== "1",
    "Uses the isolated Workshop context",
  );
  await workshop(page, true);
  const engine = page.getByTestId("handwriting");
  await page.getByRole("button", { name: "学", exact: true }).click();
  await expect(engine).toHaveAttribute("data-state", "ready");
  await expect(engine).toHaveAttribute("data-character", "学");
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await draw(page, await median("学", 0));
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  const mode = page.getByRole("combobox", {
    name: "Type on keyboard",
    exact: true,
  });
  await mode.selectOption("typing");
  await expect(engine).toHaveCount(0);
  await mode.selectOption("both");
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  await page.reload();
  await workshop(page, true);
  await expect(engine).toHaveAttribute("data-character", "学");
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-active-stroke", "2");
  await page.getByLabel("Fixture account").selectOption("other-stroke-test");
  await expect(engine).toHaveAttribute("data-character", "人");
  await expect(engine).toHaveAttribute("data-state", "ready");
  await expect(
    page.getByRole("button", { name: "Resume practice", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Fixture account").selectOption("isolated-stroke-test");
  await expect(engine).toHaveAttribute("data-character", "学");
  await page
    .getByRole("button", { name: "Resume practice", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
});
