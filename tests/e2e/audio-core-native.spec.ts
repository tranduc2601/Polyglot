import { test, expect } from "@playwright/test";
import { randomUUID, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { courses, lessons } from "../../apps/learning/content.js";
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
  const scope = JSON.parse(
    readFileSync("tests/fixtures/curriculum-audio-scope-evidence.json", "utf8"),
  );
  const reviewBytes = readFileSync(
    "scripts/audio/curriculum-lexicon-review.json",
  );
  expect(createHash("sha256").update(reviewBytes).digest("hex")).toBe(
    scope.reviewSha256,
  );
  const review = JSON.parse(reviewBytes.toString("utf8"));
  expect(
    createHash("sha256")
      .update(readFileSync("scripts/audio-input.json"))
      .digest("hex"),
  ).toBe(review.inputSnapshotSha256);
  expect(input).toHaveLength(5753);
  expect(input.length).toBe(scope.inputSources);
  expect(manifest.assets.length).toBe(input.length);
  expect(
    manifest.assets.map(({ id, language, text }: (typeof input)[number]) => ({
      id,
      language,
      text,
    })),
  ).toEqual(input);
  for (const entry of input)
    expect(
      findAudioSample(manifest, entry.text, entry.language),
      entry.id,
    ).not.toBeNull();
  const asset = (id: string) =>
    manifest.assets.find((item: { id: string }) => item.id === id);
  const configuration = JSON.parse(
    readFileSync("scripts/audio/qwen-catalog.config.example.json", "utf8"),
  );
  const model = JSON.parse(
    readFileSync("scripts/audio/qwen-model-inventory.json", "utf8"),
  );
  const contextSha256 = createHash("sha256")
    .update(readFileSync("scripts/audio/zh-context-lexicon.txt"))
    .digest("hex");
  const chinese = manifest.assets.filter(
    (item: { language: string }) => item.language === "zh",
  );
  expect(chinese).toHaveLength(3621);
  const scoped = new Map<string, { id: string; textSha256: string }>(
    review.sources.map((entry: { id: string; textSha256: string }) => [
      entry.id,
      entry,
    ]),
  );
  expect(scoped.size).toBe(25);
  for (const entry of scoped.values()) {
    const source = input.find((item) => item.id === entry.id);
    expect(source?.language).toBe("zh");
    expect(createHash("sha256").update(source!.text).digest("hex")).toBe(
      entry.textSha256,
    );
  }
  for (const item of chinese) {
    expect(item.voice).toBe("qwen-serena");
    expect(item.provenance.pipeline).toMatchObject({
      pipeline: "qwen-piper-native-mfa-chunks40-v2",
      speaker: "serena",
      model: model.model,
      revision: model.revision,
      contextSha256,
      mfaModelSha256: configuration.mfa.modelSha256,
    });
    expect(item.provenance.dictionarySha256).toBe(
      item.id === "zh-9-09-vocabulary-11"
        ? configuration.mfa.contextDictionarySha256
        : scoped.has(item.id)
          ? scope.scopedDictionarySha256
          : configuration.mfa.dictionarySha256,
    );
  }
  const detailed = (id: string) => {
    const summary = asset(id);
    const bytes = readFileSync(`apps/web/public${summary.alignmentSrc}`);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      summary.alignmentSha256,
    );
    const details = JSON.parse(bytes.toString("utf8"));
    expect(details.text).toBe(summary.text);
    expect(details.alignment.wavSha256).toBe(summary.sha256);
    expect(details.alignment.textSha256).toBe(
      createHash("sha256").update(summary.text).digest("hex"),
    );
    expect(details.alignment.method).toBe("measured-composite-v1");
    return details;
  };
  const percentage = detailed("zh-9-06");
  expect(percentage.text).toContain("75%");
  expect(
    percentage.alignment.tokens.filter(
      (token: { startOffset: number; endOffset: number }) =>
        percentage.text.slice(token.startOffset, token.endOffset) === "75%",
    ),
  ).toHaveLength(percentage.text.match(/75%/g).length);
  for (const id of ["zh-9-07", "zh-9-07-speaking-model"]) {
    const details = detailed(id);
    const segments = details.provenance.segments as {
      method: string;
      sourceStartOffset: number;
    }[];
    expect(segments.some((part) => part.method === "acoustic-forced-v1")).toBe(
      true,
    );
    const english = segments
      .flatMap((part, index) =>
        part.method === "native-duration-v1"
          ? [
              details.text.slice(
                part.sourceStartOffset,
                segments[index + 1]?.sourceStartOffset,
              ),
            ]
          : [],
      )
      .join(" ");
    expect(english).toContain("provided");
    expect(english).toContain("not yet convinced");
    expect(asset(id).sampleRate).toBe(24000);
  }
  for (const id of [
    "zh-6-01",
    "zh-6-01-writing-model",
    "zh-9-10-pronunciation-1",
    "zh-9-10-speaking-model",
  ])
    expect(detailed(id).provenance.pipeline.contextSha256).toBe(contextSha256);
});

const boundaries = courses.flatMap((course) => {
  const units = lessons.filter((lesson) => lesson.courseId === course.id);
  return [units[0]!.id, units.at(-1)!.id];
});
const cases = [
  ...boundaries.map((id) => ({ id, target: "reading" })),
  ...["en-c1-05", "zh-6-01", "zh-8-07", "zh-9-06", "zh-9-07"]
    .filter((id) => !boundaries.includes(id))
    .map((id) => ({ id, target: "reading" })),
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
      const section = page.getByRole("region", {
        name: "Speaking practice",
        exact: true,
      });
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
    const fetched = page.waitForResponse(
      (response) => new URL(response.url()).pathname === asset!.src,
      { timeout: 15000 },
    );
    await sample
      .getByRole("button", { name: "Listen to sample", exact: true })
      .click();
    const response = await fetched;
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("audio/wav");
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
