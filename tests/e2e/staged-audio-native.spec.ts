import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import type { AudioAsset } from "../../packages/contracts/audio.js";
import type { Lesson } from "../../packages/contracts/index.js";

const publishedAudio = process.env.PUBLISHED_AUDIO_QA === "1";
const artifactPrefix = publishedAudio ? "published" : "candidate";

test.skip(
  !process.env.LEARNER_NATIVE_QA || !process.env.STAGED_AUDIO_PREVIEW,
  "Requires the owned QA stack and verified real-curriculum candidate samples",
);

for (const language of ["en", "zh"] as const) {
  for (const width of [320, 375]) {
    test(`${language} ${width}px: a real released reading plays native ${artifactPrefix} timings without altering lesson content`, async ({
      page,
    }) => {
      const fixtures = JSON.parse(
        readFileSync(process.env.STAGED_AUDIO_PREVIEW!, "utf8"),
      ) as { file: string; asset: AudioAsset }[];
      const { asset, file } = fixtures.find(
        (f) => f.asset.language === language,
      )!;
      const origin = process.env.E2E_BASE_URL!;
      const registered = await page.request.post("/api/v1/auth/register", {
        headers: { origin },
        data: {
          name: "Candidate audio learner",
          email: `candidate-${randomUUID()}@example.invalid`,
          password: "native-candidate-audio-password",
          uiLocale: "en",
          dateOfBirth: "2000-01-01",
        },
      });
      expect(registered.status()).toBe(201);
      const isSpeakingModel = asset.id.endsWith("-speaking-model");
      const lessonId = isSpeakingModel
        ? asset.id.slice(0, -"-speaking-model".length)
        : asset.id;
      const source = await page.request.get(`/api/v1/lessons/${lessonId}`);
      expect(source.status()).toBe(200);
      const lesson = (await source.json()).data as Lesson;
      expect(
        isSpeakingModel
          ? lesson.unit?.tasks.find((task) => task.kind === "speaking")?.model
          : lesson.text,
      ).toBe(asset.text);
      if (publishedAudio) {
        const response = await page.request.get("/audio/manifest.json");
        expect(response.status()).toBe(200);
        const manifest = (await response.json()) as { assets: AudioAsset[] };
        expect(
          manifest.assets.find((item) => item.id === asset.id),
        ).toMatchObject({
          id: asset.id,
          language: asset.language,
          text: asset.text,
          sha256: asset.sha256,
          alignmentSrc: asset.alignmentSrc,
          alignmentSha256: asset.alignmentSha256,
        });
        for (const [url, digest] of [
          [asset.src, asset.sha256],
          [asset.alignmentSrc!, asset.alignmentSha256!],
        ]) {
          const resource = await page.request.get(url!);
          expect(resource.status()).toBe(200);
          expect(
            createHash("sha256")
              .update(await resource.body())
              .digest("hex"),
          ).toBe(digest);
        }
      } else {
        let catalogAsset = asset;
        if (process.env.SPLIT_AUDIO_PREVIEW) {
          const details = readFileSync(file.replace(/\.wav$/, ".json"));
          const { alignment, ...summary } = asset;
          catalogAsset = {
            ...summary,
            alignmentSrc: asset.src.replace(/\.wav$/, ".json"),
            alignmentSha256: createHash("sha256").update(details).digest("hex"),
          };
          await page.route(`**${catalogAsset.alignmentSrc}`, (route) =>
            route.fulfill({ body: details, contentType: "application/json" }),
          );
        }
        await page.route("**/audio/manifest.json", (route) =>
          route.fulfill({ json: { schemaVersion: 1, assets: [catalogAsset] } }),
        );
        await page.route(`**${asset.src}`, (route) =>
          route.fulfill({ body: readFileSync(file), contentType: "audio/wav" }),
        );
      }
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/#lesson/${lessonId}`);
      const speakingSection = page.getByRole("region", {
        name: "Speaking practice",
        exact: true,
      });
      if (isSpeakingModel)
        await speakingSection
          .getByText("Worked model", { exact: true })
          .click();
      const sample = isSpeakingModel
        ? speakingSection.locator("details .audio-sample")
        : page.locator(".reading-card .audio-sample");
      await expect(sample.locator(".target-text")).toHaveText(asset.text);
      await expect(sample.locator(".audio-token")).toHaveCount(
        asset.alignment!.tokens.length,
      );
      await sample
        .getByRole("button", { name: "Listen to sample", exact: true })
        .click();
      await expect
        .poll(() =>
          sample
            .locator("audio")
            .evaluate(
              (a: HTMLAudioElement) => !a.paused && a.currentTime > 0.03,
            ),
        )
        .toBe(true);
      await sample
        .getByRole("button", { name: "Stop audio", exact: true })
        .click();
      const slider = sample.getByRole("slider", { name: "Audio position" });
      await slider.evaluate((el) => el.scrollIntoView({ block: "end" }));
      await page.evaluate(() => window.scrollBy(0, 40));
      expect(
        await slider.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return (
            document.elementFromPoint(
              rect.right - 4,
              rect.top + rect.height / 2,
            ) === el
          );
        }),
      ).toBe(true);
      const sliderBounds = (await slider.boundingBox())!;
      await page.mouse.click(
        sliderBounds.x + sliderBounds.width - 8,
        sliderBounds.y + sliderBounds.height / 2,
      );
      await expect
        .poll(() =>
          sample
            .locator("audio")
            .evaluate((a: HTMLAudioElement) => a.currentTime / a.duration),
        )
        .toBeGreaterThan(0.9);
      const tokens = asset.alignment!.tokens;
      const languageBoundaries = new Set<number>();
      let previousScript: string | undefined;
      let previousScriptIndex = -1;
      tokens.forEach((token, index) => {
        const source = asset.text.slice(token.startOffset, token.endOffset);
        const script = /[\u3400-\u9fff]/.test(source)
          ? "zh"
          : /[A-Za-z]/.test(source)
            ? "en"
            : undefined;
        if (!script) return;
        if (previousScript && script !== previousScript) {
          languageBoundaries.add(previousScriptIndex);
          languageBoundaries.add(index);
        }
        previousScript = script;
        previousScriptIndex = index;
      });
      const indices = new Set([
        0,
        Math.floor(tokens.length / 2),
        tokens.length - 1,
        ...languageBoundaries,
        ...tokens.flatMap((token, index) =>
          /〇|[0-9]\s*[%％]/.test(
            asset.text.slice(token.startOffset, token.endOffset),
          )
            ? [index]
            : [],
        ),
      ]);
      const segments = (
        asset as AudioAsset & {
          provenance?: { segments?: { sourceStartOffset: number }[] };
        }
      ).provenance?.segments;
      for (const segment of segments ?? []) {
        if (segment.sourceStartOffset === 0) continue;
        const next = tokens.findIndex(
          (token) => token.startOffset >= segment.sourceStartOffset,
        );
        expect(
          next,
          "Every measured audio segment retains source coverage",
        ).toBeGreaterThan(0);
        indices.add(next - 1);
        indices.add(next);
      }
      for (const index of indices) {
        const token = tokens[index]!;
        await sample.locator("audio").evaluate(
          (a: HTMLAudioElement, time) => {
            a.currentTime = time;
          },
          (token.startSeconds + token.endSeconds) / 2,
        );
        await expect(
          sample.locator('.audio-token[data-current="true"]'),
        ).toHaveText(asset.text.slice(token.startOffset, token.endOffset));
        await expect(
          sample.locator('.audio-token[data-current="true"]'),
        ).toBeInViewport();
        if (
          /〇|[0-9]\s*[%％]/.test(
            asset.text.slice(token.startOffset, token.endOffset),
          )
        )
          await sample.screenshot({
            path: `.data/learner-experience/${artifactPrefix}-${asset.id}-${width}-transformed.png`,
          });
        if (languageBoundaries.has(index))
          await sample.screenshot({
            path: `.data/learner-experience/${artifactPrefix}-${asset.id}-${width}-language-boundary.png`,
          });
      }
      await sample
        .getByRole("combobox", { name: "Playback speed" })
        .selectOption("0.75");
      await sample
        .getByRole("button", { name: "Replay sample", exact: true })
        .click();
      await expect
        .poll(() =>
          sample
            .locator("audio")
            .evaluate(
              (a: HTMLAudioElement) =>
                !a.paused && a.currentTime < 3 && a.playbackRate === 0.75,
            ),
        )
        .toBe(true);
      await expect
        .poll(() => sample.locator('.audio-token[data-current="true"]').count())
        .toBe(1);
      await expect(
        sample.locator('.audio-token[data-current="true"]'),
      ).toBeInViewport();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await sample.screenshot({
        path: `.data/learner-experience/${artifactPrefix}-${publishedAudio ? asset.id : language}-${width}-real-source-mobile.png`,
      });
      await sample
        .getByRole("button", { name: "Stop audio", exact: true })
        .click();
    });
  }
}
