import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import type { AudioAsset } from "../../packages/contracts/audio.js";

test.skip(
  !process.env.LEARNER_NATIVE_QA,
  "Requires owned QA stack and native duration probes",
);

for (const language of ["en", "zh"] as const) {
  test(`${language}: actual native WAV highlights through playback, seek, pause, speed and replay`, async ({
    page,
  }) => {
    const fixture = (
      JSON.parse(
        readFileSync(".data/task5-probes/ui-fixtures.json", "utf8"),
      ) as { file: string; asset: AudioAsset }[]
    ).find((x) => x.asset.language === language)!;
    const { asset } = fixture;
    const id = language === "en" ? "en-a1-01" : "zh-1-01";
    const response = await page.request.post("/api/v1/auth/register", {
      headers: { origin: process.env.E2E_BASE_URL! },
      data: {
        name: "Aligned audio learner",
        email: `aligned-${randomUUID()}@example.invalid`,
        password: "native-aligned-audio-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(response.status()).toBe(201);
    await page.route(`**/api/v1/lessons/${id}`, async (route) => {
      const original = await route.fetch();
      expect(original.status()).toBe(200);
      const payload = await original.json();
      await route.fulfill({
        json: { ...payload, data: { ...payload.data, text: asset.text } },
      });
    });
    await page.route("**/audio/manifest.json", (route) =>
      route.fulfill({ json: { schemaVersion: 1, assets: [asset] } }),
    );
    await page.route(`**${asset.src}`, (route) =>
      route.fulfill({
        body: readFileSync(fixture.file),
        contentType: "audio/wav",
      }),
    );
    await page.goto(`/#lesson/${id}`);
    const sample = page.locator(".reading-card .audio-sample");
    await expect(sample.locator(".audio-token")).toHaveCount(2);
    await sample
      .getByRole("button", { name: "Listen to sample", exact: true })
      .click();
    await expect
      .poll(() =>
        sample
          .locator("audio")
          .evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.02),
      )
      .toBe(true);
    await expect(
      sample.locator('.audio-token[data-current="true"]'),
    ).toHaveCount(1);
    await sample
      .getByRole("button", { name: "Stop audio", exact: true })
      .click();
    await expect
      .poll(() =>
        sample.locator("audio").evaluate((a: HTMLAudioElement) => a.paused),
      )
      .toBe(true);
    const held = await sample
      .locator("audio")
      .evaluate((a: HTMLAudioElement) => a.currentTime);
    await page.waitForTimeout(150);
    expect(
      await sample
        .locator("audio")
        .evaluate((a: HTMLAudioElement) => a.currentTime),
    ).toBeCloseTo(held, 2);
    const second = asset.alignment!.tokens[1]!;
    await sample.locator("audio").evaluate(
      (a: HTMLAudioElement, time) => {
        a.currentTime = time;
      },
      (second.startSeconds + second.endSeconds) / 2,
    );
    await expect(
      sample.locator('.audio-token[data-current="true"]'),
    ).toHaveText(asset.text.slice(second.startOffset, second.endOffset));
    await sample
      .getByRole("combobox", { name: "Playback speed" })
      .selectOption("1.25");
    expect(
      await sample
        .locator("audio")
        .evaluate((a: HTMLAudioElement) => a.playbackRate),
    ).toBe(1.25);
    const active = sample.locator('.audio-token[data-current="true"]');
    const color = await active.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );
    expect(color).not.toBe("rgba(0, 0, 0, 0)");
    await sample
      .getByRole("button", { name: "Replay sample", exact: true })
      .click();
    await expect
      .poll(() =>
        sample
          .locator("audio")
          .evaluate((a: HTMLAudioElement) => a.currentTime < 0.2 && !a.paused),
      )
      .toBe(true);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await sample.locator("audio").evaluate(
      (a: HTMLAudioElement, time) => {
        a.pause();
        a.currentTime = time;
      },
      (second.startSeconds + second.endSeconds) / 2,
    );
    await expect(
      sample.locator('.audio-token[data-current="true"]'),
    ).toHaveText(asset.text.slice(second.startOffset, second.endOffset));
    await sample.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `.data/learner-experience/audio-alignment-${language}-mobile.png`,
    });
  });
}

test("leaving an in-flight audio download does not keep the next lesson disabled", async ({
  page,
}) => {
  const fixtures = JSON.parse(
    readFileSync(".data/task5-probes/ui-fixtures.json", "utf8"),
  ) as { file: string; asset: AudioAsset }[];
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Audio recovery learner",
      email: `recovery-${randomUUID()}@example.invalid`,
      password: "native-aligned-audio-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
  for (const [index, id] of ["en-a1-01", "zh-1-01"].entries()) {
    await page.route(`**/api/v1/lessons/${id}`, async (route) => {
      const original = await route.fetch(),
        payload = await original.json();
      await route.fulfill({
        json: {
          ...payload,
          data: { ...payload.data, text: fixtures[index]!.asset.text },
        },
      });
    });
  }
  await page.route("**/audio/manifest.json", (route) =>
    route.fulfill({
      json: { schemaVersion: 1, assets: fixtures.map((x) => x.asset) },
    }),
  );
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let downloadStarted = false;
  await page.route(`**${fixtures[0]!.asset.src}`, async (route) => {
    downloadStarted = true;
    await gate;
    await route
      .fulfill({
        body: readFileSync(fixtures[0]!.file),
        contentType: "audio/wav",
      })
      .catch(() => {});
  });
  await page.goto("/#lesson/en-a1-01");
  const sample = page.locator(".reading-card .audio-sample");
  await sample
    .getByRole("button", { name: "Listen to sample", exact: true })
    .click();
  await expect.poll(() => downloadStarted).toBe(true);
  await page.evaluate(() => {
    location.hash = "lesson/zh-1-01";
  });
  await expect(sample.locator(".audio-sample-text")).toHaveText(
    fixtures[1]!.asset.text,
  );
  await expect(
    sample.getByRole("button", { name: "Listen to sample", exact: true }),
  ).toBeEnabled();
  release();
});

test("a WAV integrity failure offers catalog refresh and recovers only after matching actual bytes", async ({
  page,
}) => {
  const fixture = (
    JSON.parse(readFileSync(".data/task5-probes/ui-fixtures.json", "utf8")) as {
      file: string;
      asset: AudioAsset;
    }[]
  ).find((x) => x.asset.language === "zh")!;
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Audio integrity learner",
      email: `integrity-${randomUUID()}@example.invalid`,
      password: "native-aligned-audio-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(response.status()).toBe(201);
  await page.route("**/api/v1/lessons/zh-1-01", async (route) => {
    const original = await route.fetch(),
      payload = await original.json();
    await route.fulfill({
      json: { ...payload, data: { ...payload.data, text: fixture.asset.text } },
    });
  });
  let requests = 0;
  await page.route("**/audio/manifest.json", (route) => {
    requests++;
    const asset =
      requests === 1
        ? {
            ...fixture.asset,
            sha256: "f".repeat(64),
            alignment: {
              ...fixture.asset.alignment!,
              wavSha256: "f".repeat(64),
            },
          }
        : fixture.asset;
    return route.fulfill({ json: { schemaVersion: 1, assets: [asset] } });
  });
  await page.route(`**${fixture.asset.src}`, (route) =>
    route.fulfill({
      body: readFileSync(fixture.file),
      contentType: "audio/wav",
    }),
  );
  await page.goto("/#lesson/zh-1-01");
  const sample = page.locator(".reading-card .audio-sample");
  await sample
    .getByRole("button", { name: "Listen to sample", exact: true })
    .click();
  await expect(sample.getByRole("status")).toContainText(
    "Sample audio could not play",
  );
  expect(
    await sample.locator("audio").evaluate((a: HTMLAudioElement) => a.paused),
  ).toBe(true);
  await sample.getByRole("button", { name: "Try again", exact: true }).click();
  await expect.poll(() => requests).toBe(2);
  await sample
    .getByRole("button", { name: "Listen to sample", exact: true })
    .click();
  await expect
    .poll(() =>
      sample.locator("audio").evaluate((a: HTMLAudioElement) => !a.paused),
    )
    .toBe(true);
  await expect(sample.getByRole("status")).toHaveCount(0);
});
