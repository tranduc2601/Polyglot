import { test, expect } from "@playwright/test";
import { createHash, randomUUID } from "node:crypto";
import { lessons } from "../../apps/learning/content.js";
import {
  findAudioSample,
  type AudioAsset,
} from "../../packages/contracts/audio.js";

test.skip(
  !process.env.CORE_NATIVE_QA,
  "Requires the owned published native QA stack",
);

for (const id of ["en-a1-20", "zh-9-20"]) {
  test(`${id}: actual published audio highlights match verified timing through playback, pause, seek and replay`, async ({
    page,
  }, info) => {
    await page.addInitScript(() => {
      Object.defineProperty(speechSynthesis, "getVoices", { value: () => [] });
      Object.defineProperty(speechSynthesis, "speak", {
        value: () => {
          throw new Error("Published audio must not use browser synthesis");
        },
      });
    });
    const registered = await page.request.post("/api/v1/auth/register", {
      headers: { origin: process.env.E2E_BASE_URL! },
      data: {
        name: "Published alignment learner",
        email: `published-alignment-${randomUUID()}@example.invalid`,
        password: "published-alignment-test-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(registered.status()).toBe(201);
    const lesson = lessons.find((entry) => entry.id === id)!;
    const manifest = await page.request.get("/audio/manifest.json");
    expect(manifest.status()).toBe(200);
    const asset = findAudioSample(
      await manifest.json(),
      lesson.text,
      lesson.audioLocale,
    )!;
    expect(asset).not.toBeNull();
    const sidecar = await page.request.get(asset.alignmentSrc!);
    expect(sidecar.status()).toBe(200);
    expect(
      createHash("sha256")
        .update(await sidecar.body())
        .digest("hex"),
    ).toBe(asset.alignmentSha256);
    const details: AudioAsset = await sidecar.json();
    const tokens = details.alignment!.tokens;
    expect(tokens.length).toBeGreaterThan(2);
    await page.goto(`/#lesson/${id}`);
    const sample = page.locator(".reading-card .audio-sample");
    const audio = sample.locator("audio");
    const active = sample.locator('.audio-token[data-current="true"]');
    await expect(sample.locator(".audio-token")).toHaveCount(tokens.length);
    await sample
      .getByRole("button", { name: "Listen to sample", exact: true })
      .click();
    await expect
      .poll(() =>
        audio.evaluate(
          (element: HTMLAudioElement) =>
            !element.paused && element.currentTime > 0.1,
        ),
      )
      .toBe(true);
    await expect(active).toHaveCount(1);
    await sample
      .getByRole("button", { name: "Stop audio", exact: true })
      .click();
    await expect
      .poll(() => audio.evaluate((element: HTMLAudioElement) => element.paused))
      .toBe(true);
    for (const index of [0, Math.floor(tokens.length / 2), tokens.length - 1]) {
      const token = tokens[index]!;
      await audio.evaluate(
        (element: HTMLAudioElement, time) => {
          element.currentTime = time;
        },
        (token.startSeconds + token.endSeconds) / 2,
      );
      await expect(active).toHaveText(
        lesson.text.slice(token.startOffset, token.endOffset),
      );
      const background = await active.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      expect(background).not.toBe("rgba(0, 0, 0, 0)");
      expect(background).not.toBe("transparent");
    }
    await sample
      .getByRole("combobox", { name: "Playback speed", exact: true })
      .selectOption("1.25");
    await expect
      .poll(() =>
        audio.evaluate((element: HTMLAudioElement) => element.playbackRate),
      )
      .toBe(1.25);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await expect
      .poll(() =>
        sample.locator(".audio-sample-text").evaluate((region) => {
          const marker = region.querySelector('[data-current="true"]');
          if (!marker) return false;
          const area = region.getBoundingClientRect();
          const word = marker.getBoundingClientRect();
          const top = area.top + region.clientTop;
          return word.top >= top && word.bottom <= top + region.clientHeight;
        }),
      )
      .toBe(true);
    await sample.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: info.outputPath("published-highlight-mobile.png"),
    });
    await sample
      .getByRole("button", { name: "Replay sample", exact: true })
      .click();
    await expect
      .poll(() =>
        audio.evaluate(
          (element: HTMLAudioElement) =>
            !element.paused && element.currentTime < 1,
        ),
      )
      .toBe(true);
    await sample
      .getByRole("button", { name: "Stop audio", exact: true })
      .click();
  });
}
