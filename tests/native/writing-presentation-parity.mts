import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect, type Page } from "@playwright/test";
import {
  medianToPad,
  strokeDataUrl,
} from "../../packages/contracts/handwriting.js";

const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const base = process.env.WRITING_PARITY_URL ?? "http://127.0.0.1:5189";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const character = "人";
const source = (
  JSON.parse(
    readFileSync("apps/web/public" + strokeDataUrl(character), "utf8"),
  ) as Record<string, { medians: number[][][] }>
)[character]!;
const owner = "a0600000-0000-4000-8000-000000000001";

async function draw(page: Page, stroke: number, touch: boolean) {
  const pad = page.getByTestId("hanzi-pad");
  await pad.scrollIntoViewIfNeeded();
  const points = source.medians[stroke]!.map((point: number[]) =>
    medianToPad(point),
  );
  const screen = await pad.evaluate(
    (node, points) =>
      points.map(({ x, y }) => {
        const svg = node as SVGSVGElement,
          point = svg.createSVGPoint();
        point.x = x;
        point.y = y;
        const screen = point.matrixTransform(svg.getScreenCTM()!);
        return { x: screen.x, y: screen.y };
      }),
    points,
  );
  await pad.evaluate(
    (node, expected) => {
      (window as any).__writingExpected = expected;
      (window as any).__writingTrace = [];
      for (const type of ["pointerdown", "pointermove", "pointerup"])
        node.addEventListener(
          type,
          (raw) => {
            const event = raw as PointerEvent,
              svg = node as SVGSVGElement;
            const point = svg.createSVGPoint();
            point.x = event.clientX;
            point.y = event.clientY;
            const local = point.matrixTransform(svg.getScreenCTM()!.inverse());
            const trace = (window as any).__writingTrace;
            if (trace.length < 64)
              trace.push({
                type,
                clientX: event.clientX,
                clientY: event.clientY,
                localX: local.x,
                localY: local.y,
                scrollY,
                pinyinStatus: document.querySelector(
                  ".pinyin-toolbar [role=status]",
                )?.textContent,
                top: svg.getBoundingClientRect().top,
              });
          },
          { once: type !== "pointermove" },
        );
    },
    { points, screen },
  );
  if (touch) {
    const session = await page.context().newCDPSession(page);
    for (let i = 0; i < screen.length; i++)
      await session.send("Input.dispatchTouchEvent", {
        type: i === 0 ? "touchStart" : "touchMove",
        touchPoints: [{ ...screen[i]!, id: 7 }],
      });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.detach();
  } else {
    await page.mouse.move(screen[0]!.x, screen[0]!.y);
    await page.mouse.down();
    for (const point of screen.slice(1))
      await page.mouse.move(point.x, point.y, { steps: 3 });
    await page.mouse.up();
  }
}
async function mode(page: Page, next: string) {
  await page
    .locator("[data-presentation-picker]")
    .first()
    .evaluate((node, value) => {
      const select = node as HTMLSelectElement;
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }, next);
  await expect(page.locator("html")).toHaveAttribute(
    "data-presentation-mode",
    next,
  );
}

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const results: Record<string, unknown>[] = [];
try {
  for (const scenario of [
    {
      name: "hanzi-mouse-desktop",
      width: 1280,
      language: "zh",
      initial: "basic",
      touch: false,
    },
    {
      name: "hanzi-touch-mobile",
      width: 375,
      language: "zh",
      initial: "cinematic",
      touch: true,
    },
    {
      name: "latin-mouse-tablet",
      width: 768,
      language: "en",
      initial: "basic",
      touch: false,
    },
  ]) {
    const context = await browser.newContext({
      viewport: { width: scenario.width, height: 900 },
      hasTouch: scenario.touch,
      reducedMotion: "reduce",
    });
    let user = {
      id: owner,
      name: "Writing fixture",
      email: "writing@example.invalid",
      role: "learner",
      uiLocale: "en",
      explanationLocale: "en",
      timezone: "Asia/Saigon",
      themeMode: "light",
      presentationMode: scenario.initial,
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
    };
    const calls: { path: string; method: string }[] = [],
      unexpected: string[] = [],
      errors: string[] = [],
      shards: string[] = [];
    await context.addInitScript(
      ({ initial, owner, language }) => {
        localStorage.setItem("polyglot.presentation.active", initial);
        localStorage.setItem("polyglot.presentation.account." + owner, initial);
        localStorage.setItem("polyglot.locale", "en");
        localStorage.setItem(
          "polyglot.workshop." + JSON.stringify([owner, "preferences", ""]),
          JSON.stringify({ mode: "both", language, latin: "I" }),
        );
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement,
          type: string,
          ...args: any[]
        ) {
          return type.startsWith("webgl")
            ? null
            : (original as any).call(this, type, ...args);
        } as typeof original;
      },
      { initial: scenario.initial, owner, language: scenario.language },
    );
    await context.route("**/*", async (route) => {
      const request = route.request(),
        url = new URL(request.url());
      if (url.origin !== base) {
        if (url.origin === "https://fonts.googleapis.com") return route.abort();
        unexpected.push("external resource");
        return route.abort();
      }
      if (url.pathname.startsWith("/strokes/")) shards.push(url.pathname);
      if (!url.pathname.startsWith("/api/")) return route.continue();
      calls.push({ path: url.pathname, method: request.method() });
      if (url.pathname === "/api/v1/me")
        return route.fulfill({ json: { data: user } });
      if (
        url.pathname === "/api/v1/me/preferences" &&
        request.method() === "PATCH"
      ) {
        user = { ...user, ...request.postDataJSON() };
        return route.fulfill({ json: { data: user } });
      }
      if (
        /^\/api\/v1\/lessons\/(zh-greetings|en-introductions)$/.test(
          url.pathname,
        )
      )
        return route.fulfill({
          status: 503,
          json: {
            error: {
              code: "FIXTURE_LESSON_UNAVAILABLE",
              message: "Games excluded from writing fixture",
            },
          },
        });
      unexpected.push(request.method() + " " + url.pathname);
      return route.fulfill({
        status: 500,
        json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } },
      });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(base + "/#workshop");
      const input = page.getByRole("textbox", {
        name: "Type on keyboard",
        exact: true,
      });
      await input.fill(scenario.language === "zh" ? character : "I");
      const inputNode = await input.elementHandle();
      const pad =
        scenario.language === "zh"
          ? page.getByTestId("hanzi-pad")
          : page.getByTestId("freehand-pad");
      if (scenario.language === "zh") {
        await expect(page.getByTestId("handwriting")).toHaveAttribute(
          "data-state",
          "ready",
        );
        await page
          .getByRole("button", {
            name: "Practice stroke by stroke",
            exact: true,
          })
          .click();
        await draw(page, 0, scenario.touch);
        await expect(page.getByTestId("handwriting")).toHaveAttribute(
          "data-correct-strokes",
          "1",
        );
      } else {
        await pad.scrollIntoViewIfNeeded();
        const box = (await pad.boundingBox())!;
        await page.mouse.move(
          box.x + box.width * 0.25,
          box.y + box.height * 0.2,
        );
        await page.mouse.down();
        await page.mouse.move(
          box.x + box.width * 0.25,
          box.y + box.height * 0.8,
          { steps: 12 },
        );
        await page.mouse.up();
        await expect(pad.locator("path")).toHaveCount(1);
      }
      const padNode = await pad.elementHandle();
      const draft = await page.evaluate(() =>
        Object.fromEntries(
          Object.entries(localStorage).filter(
            ([key]) =>
              key.startsWith("polyglot.hanzi-draft.") ||
              key.startsWith("polyglot.workshop."),
          ),
        ),
      );
      const pathBefore = await pad
        .locator("path")
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("d")));
      for (const next of [
        scenario.initial === "basic" ? "cinematic" : "basic",
        scenario.initial,
      ]) {
        await mode(page, next);
        assert.ok(
          await padNode!.evaluate(
            (node) =>
              node.isConnected &&
              node ===
                document.querySelector(
                  '[data-testid="hanzi-pad"],[data-testid="freehand-pad"]',
                ),
          ),
        );
        assert.ok(await inputNode!.evaluate((node) => node.isConnected));
        await expect(input).toHaveValue(
          scenario.language === "zh" ? character : "I",
        );
        if (scenario.language === "zh")
          await expect(page.getByTestId("handwriting")).toHaveAttribute(
            "data-correct-strokes",
            "1",
          );
        else
          assert.deepEqual(
            await pad
              .locator("path")
              .evaluateAll((nodes) =>
                nodes.map((node) => node.getAttribute("d")),
              ),
            pathBefore,
          );
        assert.deepEqual(
          await page.evaluate(() =>
            Object.fromEntries(
              Object.entries(localStorage).filter(
                ([key]) =>
                  key.startsWith("polyglot.hanzi-draft.") ||
                  key.startsWith("polyglot.workshop."),
              ),
            ),
          ),
          draft,
        );
      }
      await page.reload();
      await expect(input).toHaveValue(
        scenario.language === "zh" ? character : "I",
      );
      if (scenario.language === "zh") {
        await page
          .getByRole("button", { name: "Resume practice", exact: true })
          .click();
        await expect(page.getByTestId("handwriting")).toHaveAttribute(
          "data-correct-strokes",
          "1",
        );
        await draw(page, 1, scenario.touch);
        await expect(page.getByTestId("handwriting")).toHaveAttribute(
          "data-state",
          "complete",
        );
        await expect(page.getByTestId("practice-score")).toContainText("100%");
        assert.equal(
          shards.length,
          2,
          "Mode changes must not reload stroke data",
        );
      } else {
        assert.deepEqual(
          await pad
            .locator("path")
            .evaluateAll((nodes) =>
              nodes.map((node) => node.getAttribute("d")),
            ),
          pathBefore,
        );
        await expect(page.getByTestId("practice-score")).toHaveCount(0);
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(
        calls.filter((call) => call.method !== "GET").map((call) => call.path),
        ["/api/v1/me/preferences", "/api/v1/me/preferences"],
      );
      results.push({
        ...scenario,
        passed: true,
        browserPointerMechanism: scenario.touch
          ? "CDP emulated touch"
          : "Playwright mouse",
        preferenceWrites: 2,
        learningMutations: 0,
        samePadAcrossModes: true,
        draftReloaded: true,
        strokeShardFetches: shards.length,
      });
    } catch (error) {
      results.push({
        ...scenario,
        passed: false,
        error: String(error),
        pointerDiagnostic: await page.evaluate(() => ({
          expected: (window as any).__writingExpected,
          trace: (window as any).__writingTrace,
        })),
        errors,
        unexpected,
        calls,
      });
      await page.screenshot({
        path: resolve(out, scenario.name + "-failure.png"),
        fullPage: true,
      });
    } finally {
      await context.close();
      writeFileSync(
        resolve(out, "results.json"),
        JSON.stringify(results, null, 2),
      );
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
assert.equal(results.length, 3);
assert.ok(results.every((result) => result.passed));
