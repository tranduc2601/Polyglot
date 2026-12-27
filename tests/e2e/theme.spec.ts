import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import pg from "pg";
test.skip(!process.env.LEARNER_NATIVE_QA, "Requires the owned native QA stack");
async function register(page: Page) {
  const email = `theme-${randomUUID()}@example.invalid`,
    password = "theme-native-test-password";
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Theme learner",
      email,
      password,
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
  return { email, password, user: (await response.json()).data.user };
}
test("explicit theme overrides OS changes, system follows them and reload has the saved first-frame colors", async ({
  page,
}) => {
  await register(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#settings");
  const picker = page
    .getByRole("combobox", { name: "Appearance", exact: true })
    .first();
  await expect(picker).toHaveValue("system");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(() =>
      page.evaluate(() => {
        const rgb = getComputedStyle(document.documentElement)
          .backgroundColor.match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number);
        return rgb.reduce((sum, channel) => sum + channel, 0) / (3 * 255);
      }),
    )
    .toBeLessThan(0.2);
  await picker.selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await picker.selectOption("system");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await picker.selectOption("dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    (window as any).themeFrames = [];
    const sample = () => {
      const rgb = getComputedStyle(document.documentElement)
        .backgroundColor.match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number);
      (window as any).themeFrames.push({
        mode: document.documentElement.dataset.theme,
        brightness: rgb.reduce((sum, value) => sum + value, 0) / (3 * 255),
      });
      if ((window as any).themeFrames.length < 10)
        requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.reload();
  await expect(picker).toHaveValue("dark");
  expect(
    (await (await page.request.get("/api/v1/me")).json()).data.themeMode,
  ).toBe("dark");
  await expect
    .poll(() => page.evaluate(() => (window as any).themeFrames.length))
    .toBeGreaterThan(2);
  expect(
    await page.evaluate(() =>
      (window as any).themeFrames.every(
        (frame: { mode: string; brightness: number }) =>
          frame.mode === "dark" && frame.brightness < 0.2,
      ),
    ),
  ).toBe(true);
});

test("an old account's delayed preference response cannot recolor or overwrite the next account", async ({
  page,
}) => {
  const b = await register(page),
    a = await register(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#settings");
  await page
    .getByRole("combobox", { name: "Appearance", exact: true })
    .first()
    .selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>((r) => (release = r)),
    accepted = new Promise<void>((r) => (entered = r));
  await page.route("**/api/v1/me/preferences", async (route) => {
    if (!route.request().postDataJSON().dateOfBirth) return route.continue();
    const response = await route.fetch();
    expect(response.status()).toBe(200);
    entered();
    await gate;
    await route.fulfill({ response });
  });
  try {
    await page.getByLabel("Date of birth", { exact: true }).fill("2001-02-03");
    await page
      .locator(".settings-card form")
      .getByRole("button", { name: "Save", exact: true })
      .click();
    await accepted;
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    const form = page.locator(".auth-form form");
    await form.getByLabel("Email", { exact: true }).fill(b.email);
    await form.getByLabel("Password", { exact: true }).fill(b.password);
    await form.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator(".app-shell")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  } finally {
    release();
  }
  await expect(
    page.getByRole("combobox", { name: "Appearance", exact: true }).first(),
  ).toBeEnabled();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const current = (await (await page.request.get("/api/v1/me")).json()).data;
  expect(current.id).toBe(b.user.id);
  expect(current.themeMode).toBe("system");
  expect(
    await page.evaluate(() => localStorage.getItem("polyglot.theme.active")),
  ).toBe("system");
  expect(
    await page.evaluate(
      (ids) =>
        ids.map((id) => localStorage.getItem(`polyglot.theme.account.${id}`)),
      [b.user.id, a.user.id],
    ),
  ).toEqual([null, null]);
});

test("blocked browser storage still allows server-owned theme and a failed save preserves the accepted choice", async ({
  page,
}) => {
  await register(page);
  const headers = { origin: process.env.E2E_BASE_URL! };
  expect(
    (
      await page.request.patch("/api/v1/me/preferences", {
        headers,
        data: { themeMode: "dark" },
      })
    ).status(),
  ).toBe(200);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    }),
  );
  await page.goto("/#settings");
  const picker = page
    .getByRole("combobox", { name: "Appearance", exact: true })
    .first();
  await expect(picker).toHaveValue("dark");
  await picker.selectOption("light");
  await expect(picker).toHaveValue("light");
  await page.route("**/api/v1/me/preferences", (route) =>
    route.fulfill({
      status: 503,
      json: { error: { code: "SERVICE_UNAVAILABLE", message: "Unavailable" } },
    }),
  );
  await picker.selectOption("dark");
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(picker).toHaveValue("light");
  expect(
    (await (await page.request.get("/api/v1/me")).json()).data.themeMode,
  ).toBe("light");
  expect(errors).toEqual([]);
});

test("changing theme recolors the real handwriting canvas without resetting an accepted stroke", async ({
  page,
}) => {
  await register(page);
  await page.goto("/#workshop");
  const engine = page.getByTestId("handwriting"),
    pad = page.getByTestId("hanzi-pad");
  await page
    .getByRole("button", { name: "Practice stroke by stroke", exact: true })
    .click();
  await expect(engine).toHaveAttribute("data-state", "practice");
  await pad.scrollIntoViewIfNeeded();
  const shard = JSON.parse(
    await readFile("apps/web/public/strokes/v2.0.1/4e.json", "utf8"),
  );
  const points = await pad.evaluate(
    (node, median: [number, number][]) =>
      median.map(([x, y]) => {
        const svg = node as SVGSVGElement,
          point = svg.createSVGPoint();
        point.x = 24 + (x * 272) / 1024;
        point.y = 24 + ((900 - y) * 272) / 1024;
        const screen = point.matrixTransform(svg.getScreenCTM()!);
        return [screen.x, screen.y];
      }),
    shard["人"].medians[0],
  );
  await page.mouse.move(points[0]![0]!, points[0]![1]!);
  await page.mouse.down();
  for (const [x, y] of points.slice(1))
    await page.mouse.move(x!, y!, { steps: 2 });
  await page.mouse.up();
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  const original = await pad.elementHandle();
  await page
    .getByRole("combobox", { name: "Appearance", exact: true })
    .first()
    .selectOption("dark");
  await expect
    .poll(() =>
      page.locator(".hanzi-canvas").evaluate((node) => {
        const rgb = getComputedStyle(node)
          .backgroundColor.match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number);
        return rgb.reduce((sum, value) => sum + value, 0) / (3 * 255);
      }),
    )
    .toBeLessThan(0.2);
  await expect(engine).toHaveAttribute("data-correct-strokes", "1");
  expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
  await writeFile(
    ".data/task5-probes/p01-handwriting-paint.json",
    JSON.stringify(
      await pad.evaluate((svg) => ({
        theme: document.documentElement.dataset.theme,
        variable: getComputedStyle(document.documentElement).getPropertyValue(
          "--glyph-stroke",
        ),
        paths: [...svg.querySelectorAll("path")].map((path) => ({
          defs: !!path.closest("defs"),
          fill: getComputedStyle(path).fill,
          stroke: getComputedStyle(path).stroke,
          opacity: getComputedStyle(path).opacity,
          parentOpacity: getComputedStyle(path.parentElement!).opacity,
        })),
      })),
      null,
      2,
    ),
  );
  await expect
    .poll(() =>
      pad.evaluate((svg) =>
        [...svg.querySelectorAll("path[clip-path]")].some((path) => {
          if (path.closest("defs")) return false;
          let opacity = 1,
            element: Element | null = path;
          while (element && element !== svg) {
            opacity *= Number(getComputedStyle(element).opacity);
            element = element.parentElement;
          }
          const rgb = getComputedStyle(path)
            .stroke.match(/[\d.]+/g)
            ?.slice(0, 3)
            .map(Number);
          return (
            opacity > 0.5 &&
            !!rgb &&
            rgb.reduce((sum, value) => sum + value, 0) / (3 * 255) > 0.5
          );
        }),
      ),
    )
    .toBe(true);
});

async function promoteOwnQaActor(id: string, email: string) {
  const env = JSON.parse(
    (await readFile(".data/core-qa-env.json", "utf8")).replace(/^\uFEFF/, ""),
  );
  const url = new URL(env.IDENTITY_DATABASE_URL);
  if (
    url.hostname !== "127.0.0.1" ||
    url.port !== "5449" ||
    url.pathname !== "/coreqa_identity_6e5f768403" ||
    url.username !== "coreqa_identity_6e5f768403"
  )
    throw new Error("Not owned QA Identity");
  const db = new pg.Client({ connectionString: url.toString() });
  await db.connect();
  try {
    expect(
      (
        await db.query(
          "UPDATE users SET role='admin' WHERE id=$1 AND email=$2 AND role='learner' RETURNING id",
          [id, email],
        )
      ).rowCount,
    ).toBe(1);
    await db.query(
      "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$2,$3)",
      [randomUUID(), id, "native.qa.theme-admin"],
    );
  } finally {
    await db.end();
  }
}

async function assertReadable(page: Page) {
  const ratios = await page.evaluate(() => {
    const rgba = (value: string) => {
      const numbers = value.match(/[\d.]+/g)!.map(Number);
      return [numbers[0]!, numbers[1]!, numbers[2]!, numbers[3] ?? 1];
    };
    const background = (node: Element | null): number[] => {
      if (!node) return [255, 255, 255];
      const color = rgba(getComputedStyle(node).backgroundColor),
        parent = color[3]! < 1 ? background(node.parentElement) : [0, 0, 0];
      return color
        .slice(0, 3)
        .map(
          (value, index) =>
            value * color[3]! + parent[index]! * (1 - color[3]!),
        );
    };
    const luminance = (rgb: number[]) =>
      rgb
        .map((value) => {
          const s = value / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        })
        .reduce(
          (sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!,
          0,
        );
    return [
      "html",
      ".card",
      ".lesson-contents",
      ".lesson-contents button",
      ".topbar select",
      ".assistant-panel",
      ".assistant-panel textarea",
      ".table-wrap",
      '.audio-token[data-current="true"]',
    ].flatMap((selector) => {
      const node = document.querySelector(selector);
      if (!node) return [];
      const fg = luminance(rgba(getComputedStyle(node).color).slice(0, 3)),
        bg = luminance(background(node));
      return [
        {
          selector,
          ratio: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05),
        },
      ];
    });
  });
  for (const item of ratios)
    expect(item.ratio, item.selector).toBeGreaterThanOrEqual(4.5);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
}

for (const locale of ["vi", "en", "zh"] as const) {
  test(`${locale}: themes keep lesson/admin/assistant readable with glass contents, narrow layout and enlarged rendering`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120000);
    const actor = await register(page);
    await promoteOwnQaActor(actor.user.id, actor.email);
    const headers = { origin: process.env.E2E_BASE_URL! };
    expect(
      (
        await page.request.post("/api/v1/enrollments", {
          headers,
          data: { courseId: "zh-1", goals: [] },
        })
      ).status(),
    ).toBe(201);
    const placement = (
      await (
        await page.request.post("/api/v1/placement", {
          headers,
          data: { courseId: "zh-1" },
        })
      ).json()
    ).data;
    expect(
      (
        await page.request.post(`/api/v1/attempts/${placement.id}/submit`, {
          headers,
          data: { answers: {} },
        })
      ).status(),
    ).toBe(200);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/#lesson/zh-1-01");
    const baselineMedia = await page.context().newCDPSession(page);
    const hostReducedTransparency = await page.evaluate(
      () => matchMedia("(prefers-reduced-transparency: reduce)").matches,
    );
    await baselineMedia.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-color-scheme", value: "dark" },
        { name: "prefers-reduced-transparency", value: "no-preference" },
        { name: "forced-colors", value: "none" },
      ],
    });
    await page
      .getByLabel("Ngôn ngữ giao diện", { exact: true })
      .selectOption(locale);
    const picker = page
      .getByRole("combobox", {
        name: { vi: "Giao diện", en: "Appearance", zh: "外观" }[locale],
        exact: true,
      })
      .first();
    let scrollFrames: { p50: number; p95: number } | undefined;
    for (const width of [1280, 320])
      for (const mode of ["light", "dark", "system"] as const) {
        await page.setViewportSize({ width, height: 812 });
        await picker.selectOption(mode);
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          mode === "light" ? "light" : "dark",
        );
        const contents = page.locator(".lesson-contents");
        await expect(contents).toBeVisible();
        await writeFile(
          `.data/task5-probes/p01-${locale}-glass-context.json`,
          JSON.stringify(
            await contents.evaluate((node) => ({
              supports: CSS.supports("backdrop-filter", "blur(12px)"),
              reduced: matchMedia("(prefers-reduced-transparency: reduce)")
                .matches,
              forced: matchMedia("(forced-colors: active)").matches,
              filter: getComputedStyle(node).backdropFilter,
              background: getComputedStyle(node).backgroundColor,
            })),
            null,
            2,
          ),
        );
        await expect
          .poll(() =>
            contents
              .locator("button")
              .evaluateAll((nodes) =>
                nodes.every(
                  (node) =>
                    Number.parseFloat(getComputedStyle(node).borderTopWidth) >
                      0 && getComputedStyle(node).borderTopStyle !== "none",
                ),
              ),
          )
          .toBe(true);
        await expect(contents).toHaveCSS("backdrop-filter", /^blur\(/);
        if (width === 1280 && mode === "dark") {
          scrollFrames = await page.evaluate(async () => {
            const times: number[] = [];
            let previous = await new Promise<number>(requestAnimationFrame);
            for (let frame = 0; frame < 60; frame++) {
              window.scrollTo(0, frame * 12);
              const now = await new Promise<number>(requestAnimationFrame);
              times.push(now - previous);
              previous = now;
            }
            window.scrollTo(0, 0);
            times.sort((a, b) => a - b);
            return { p50: times[30]!, p95: times[57]! };
          });
          expect(scrollFrames.p95).toBeLessThan(50);
        }
        await assertReadable(page);
        if (mode !== "system") {
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: `.data/follow-up/p01/${locale}-${mode}-${width}-lesson.png`,
            animations: "disabled",
          });
        }
        await page.locator(".assistant-bubble").click();
        await expect(page.locator(".assistant-panel")).toBeVisible();
        await assertReadable(page);
        if (mode === "dark" && width === 320)
          await page.screenshot({
            path: `.data/follow-up/p01/${locale}-dark-320-assistant.png`,
            animations: "disabled",
          });
        await page.locator(".assistant-panel header button").click();
      }
    await picker.selectOption("dark");
    const audio = page.locator("audio").first();
    await audio.evaluate((node: HTMLAudioElement) => node.play());
    await expect(
      page.locator('.audio-token[data-current="true"]').first(),
    ).toBeVisible();
    await assertReadable(page);
    await audio.evaluate((node: HTMLAudioElement) => node.pause());
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
    });
    const reduced = await page.evaluate(
      () => matchMedia("(prefers-reduced-transparency: reduce)").matches,
    );
    if (reduced)
      await expect(page.locator(".lesson-contents")).toHaveCSS(
        "backdrop-filter",
        "none",
      );
    await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
    await expect(page.locator(".lesson-contents")).toHaveCSS(
      "backdrop-filter",
      "none",
    );
    await page.locator(".lesson-contents button").first().focus();
    await expect(page.locator(".lesson-contents button").first()).toBeFocused();
    await assertReadable(page);
    await page.screenshot({
      path: `.data/follow-up/p01/${locale}-forced-colors.png`,
      animations: "disabled",
    });
    await page.emulateMedia({ forcedColors: "none", colorScheme: "dark" });
    await page.goto("/#admin");
    const accounts = page.getByRole("button", {
      name: { vi: "Tài khoản", en: "Accounts", zh: "账户" }[locale],
      exact: true,
    });
    await expect(accounts).toBeVisible();
    await assertReadable(page);
    await page.screenshot({
      path: `.data/follow-up/p01/${locale}-dark-320-admin.png`,
      animations: "disabled",
    });
    await accounts.click();
    await expect(page.locator(".table-wrap")).toBeVisible();
    await assertReadable(page);
    const zoom = await browser.newContext({
      storageState: await page.context().storageState(),
      viewport: { width: 640, height: 406 },
      deviceScaleFactor: 2,
      colorScheme: "dark",
    });
    try {
      const enlarged = await zoom.newPage();
      await enlarged.goto(`${process.env.E2E_BASE_URL}/#lesson/zh-1-01`);
      await expect(enlarged.locator(".lesson-contents")).toBeVisible();
      await assertReadable(enlarged);
      await enlarged.screenshot({
        path: `.data/follow-up/p01/${locale}-dark-enlarged-2x.png`,
        animations: "disabled",
      });
    } finally {
      await zoom.close();
    }
    await writeFile(
      `.data/follow-up/p01/${locale}-capabilities.json`,
      JSON.stringify(
        {
          reducedTransparencyEmulated: reduced,
          hostReducedTransparency,
          forcedColorsTested: true,
          glassScrollFrameMilliseconds: scrollFrames,
          rendering: "Brave headless with software rendering",
          enlargement:
            "640x406 CSS pixels at DPR2, equivalent physical1280x812 responsive layout; not native browser chrome zoom",
        },
        null,
        2,
      ),
    );
  });
}
