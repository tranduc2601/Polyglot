import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { lessons } from "../../apps/learning/content.js";
import { curriculumCourses } from "../../apps/learning/curriculum/index.js";
import { findAudioSample } from "../../packages/contracts/audio.js";

test.skip(
  !process.env.CORE_NATIVE_QA,
  "Requires the owned native QA stack and final core audio assets",
);

test("complete core audio catalog covers frozen input and discloses corrected Mandarin provenance", () => {
  const manifest = JSON.parse(
    readFileSync("apps/web/public/audio/manifest.json", "utf8"),
  );
  const input = JSON.parse(
    readFileSync("scripts/audio-input.json", "utf8"),
  ) as { id: string; language: string; text: string }[];
  expect(input).toHaveLength(3267);
  expect(manifest.assets.length).toBe(input.length);
  for (const entry of input)
    expect(
      findAudioSample(manifest, entry.text, entry.language),
      entry.id,
    ).not.toBeNull();
  const asset = (id: string) =>
    manifest.assets.find((item: { id: string }) => item.id === id);
  expect(asset("zh-9-06").pronunciationTransforms).toContain("zh-percent-v1");
  expect(asset("zh-9-06").spokenText).toContain("百分之75");
  expect(asset("zh-9-06").text).toContain("75%");
  for (const id of ["zh-9-07", "zh-9-07-speaking-model"]) {
    expect(asset(id).mixedVoices).toEqual({
      zh: "zf_001",
      en: "piper-en_US-ljspeech-medium",
    });
    expect(asset(id).sampleRate).toBe(24000);
  }
  for (const id of [
    "zh-6-01",
    "zh-6-01-writing-model",
    "zh-9-10-pronunciation-1",
    "zh-9-10-speaking-model",
  ])
    expect(asset(id).contextPronunciation.phrases.length).toBeGreaterThan(0);
});

const capstones = curriculumCourses.map(
  (course) =>
    lessons.filter((lesson) => lesson.courseId === course.id).at(-1)!.id,
);
const cases = [
  ...capstones.map((id) => ({ id, target: "reading" })),
  ...["zh-6-01", "zh-8-07", "zh-9-06", "zh-9-07"].map((id) => ({
    id,
    target: "reading",
  })),
  { id: "zh-9-07", target: "speaking" },
  { id: "zh-9-10", target: "pronunciation" },
  { id: "zh-9-10", target: "speaking" },
];
for (const { id, target } of cases) {
  test(`${id} ${target}: real prepared WAV plays without browser speech voices`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(speechSynthesis, "getVoices", { value: () => [] });
      Object.defineProperty(speechSynthesis, "speak", {
        value: () => {
          throw new Error(
            "Prepared sample must not use browser speech synthesis",
          );
        },
      });
    });
    const registered = await page.request.post("/api/v1/auth/register", {
      headers: { origin: process.env.E2E_BASE_URL! },
      data: {
        name: "Native audio learner",
        email: `audio-${randomUUID()}@example.invalid`,
        password: "native-audio-test-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(registered.status()).toBe(201);
    await page.goto(`/#lesson/${id}`);
    const lesson = lessons.find((lesson) => lesson.id === id)!;
    let sample = page.locator(".reading-card .audio-sample");
    let expectedText = lesson.text;
    if (target === "speaking") {
      const section = page.locator(".productive-task").nth(1);
      await section.locator("details").first().locator("summary").click();
      sample = section.locator(".audio-sample");
      expectedText = lesson.unit!.tasks.find(
        (task) => task.kind === target,
      )!.model;
    } else if (target === "pronunciation") {
      sample = page
        .locator(".unit-pronunciation")
        .first()
        .locator(".audio-sample");
      expectedText = lesson.unit!.pronunciation[0]!.text;
    }
    const manifest = JSON.parse(
      readFileSync("apps/web/public/audio/manifest.json", "utf8"),
    );
    const asset = findAudioSample(manifest, expectedText, lesson.audioLocale);
    expect(asset).not.toBeNull();
    const audio = sample.locator("audio");
    await expect(audio).toHaveAttribute("src", asset!.src);
    await sample
      .getByRole("button", { name: "Listen to sample", exact: true })
      .click();
    await expect
      .poll(() =>
        audio.evaluate((element) => (element as HTMLAudioElement).currentTime),
      )
      .toBeGreaterThan(0.1);
    expect(
      await audio.evaluate((element) => (element as HTMLAudioElement).duration),
    ).toBeCloseTo(asset!.durationSeconds, 1);
    await sample
      .getByRole("combobox", { name: "Playback speed", exact: true })
      .selectOption("1.25");
    await expect
      .poll(() =>
        audio.evaluate((element) => (element as HTMLAudioElement).playbackRate),
      )
      .toBe(1.25);
    await sample
      .getByRole("button", { name: "Stop audio", exact: true })
      .click();
    await expect
      .poll(() =>
        audio.evaluate((element) => (element as HTMLAudioElement).paused),
      )
      .toBe(true);
  });
}
