import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
const out = resolve(process.argv[2] ?? ".data/audio-presentation-parity");
mkdirSync(out, { recursive: true });
const wav = Buffer.alloc(44 + 20 * 16000 * 2);
wav.write("RIFF");
wav.writeUInt32LE(wav.length - 8, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(16000, 24);
wav.writeUInt32LE(32000, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(wav.length - 44, 40);
const hash = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const results: any[] = [];
try {
  for (const language of ["en", "zh"]) {
    const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    const text = language === "en" ? "Alpha beta gamma." : "你 好 学",
      words =
        language === "en"
          ? [
              [0, 5],
              [6, 10],
              [11, 16],
            ]
          : [
              [0, 1],
              [2, 3],
              [4, 5],
            ],
      audioHash = hash(wav),
      contentHash = hash(language + text);
    const asset = {
      id: "parity-audio",
      language,
      text,
      src: `/audio/${language}/${contentHash}.wav`,
      contentHash,
      sha256: audioHash,
      durationSeconds: 20,
      sampleRate: 16000,
      channels: 1,
      source: "local-tts",
      voice: "silent-state-fixture",
      synthetic: true,
      reviewStatus: "pending",
      alignment: {
        schemaVersion: 1,
        method: "native-duration-v1",
        textSha256: hash(text),
        wavSha256: audioHash,
        tokens: words.map(([startOffset, endOffset], index) => ({
          startOffset,
          endOffset,
          startSeconds: index * 6,
          endSeconds: (index + 1) * 6,
        })),
      },
    };
    let user = {
      id: "a0470000-0000-4000-8000-000000000001",
      name: "Audio fixture",
      email: "audio@example.invalid",
      role: "learner",
      uiLocale: "en",
      timezone: "Asia/Saigon",
      themeMode: "light",
      presentationMode: "basic",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
    };
    const lesson = {
      id: "audio-parity",
      courseId: "audio-course",
      title: { en: "Audio parity", vi: "Kiểm thử âm thanh", zh: "音频测试" },
      skill: "reading",
      level: 1,
      minutes: 5,
      position: 1,
      version: 1,
      text,
      explanation: { en: "Fixture.", vi: "Kiểm thử.", zh: "测试。" },
      vocabulary: [],
      questions: [],
      audioLocale: language,
    };
    const errors: string[] = [],
      writes: string[] = [];
    let downloads = 0,
      manifests = 0;
    page.on("pageerror", (error) => errors.push(String(error)));
    await context.addInitScript(() => {
      (window as any).__revokedAudioURLs = [];
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = (url) => {
        (window as any).__revokedAudioURLs.push(url);
        revoke(url);
      };
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: any[]
      ) {
        return type.startsWith("webgl")
          ? null
          : (original as any).call(this, type, ...args);
      } as typeof original;
    });
    await context.route("**/audio/manifest.json", (route) => {
      manifests++;
      return route.fulfill({ json: { schemaVersion: 1, assets: [asset] } });
    });
    await context.route("**" + asset.src, (route) => {
      downloads++;
      return route.fulfill({ contentType: "audio/wav", body: wav });
    });
    await context.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname.replace(
          "/api/v1",
          "",
        ),
        method = route.request().method();
      if (method !== "GET") writes.push(path);
      let data: any;
      if (path === "/me/preferences") {
        user = { ...user, ...route.request().postDataJSON() };
        data = user;
      } else if (path === "/me") data = user;
      else if (path === "/lessons/" + lesson.id) data = lesson;
      else if (path === "/enrollments" || path === "/courses") data = [];
      else if (path === "/attempts/active") data = null;
      else
        return route.fulfill({
          status: 404,
          json: {
            error: {
              code: "NOT_FOUND",
              message: "Unrelated fixture endpoint unavailable",
            },
          },
        });
      return route.fulfill({ json: { data } });
    });
    try {
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://127.0.0.1:5189") +
          "/#lesson/" +
          lesson.id,
      );
      const sample = page.locator("#lesson-reading .audio-sample"),
        audio = sample.locator("audio"),
        reader = sample.locator(".audio-sample-text"),
        play = sample.locator(".audio-controls button").first();
      await expect(audio).toHaveCount(1);
      await expect(play).toBeEnabled();
      await play.click();
      await expect
        .poll(() =>
          audio.evaluate(
            (el: HTMLAudioElement) => !el.paused && el.currentTime > 0,
          ),
        )
        .toBe(true);
      await audio.evaluate((el: HTMLAudioElement) => {
        (window as any).__parityAudio = el;
        el.currentTime = 7.2;
      });
      await expect
        .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
        .toBeGreaterThanOrEqual(7.2);
      await sample.locator(".audio-controls select").selectOption("0.75");
      const marker = sample.locator('.audio-token[data-current="true"]');
      await expect(marker).toHaveText(language === "en" ? "beta" : "好");
      await reader.evaluate((el) => {
        (window as any).__parityReader = el;
      });
      const before = await audio.evaluate((el: HTMLAudioElement) => ({
        src: el.src,
        time: el.currentTime,
      }));
      for (const mode of ["cinematic", "basic"]) {
        await reader.focus();
        await page
          .locator("[data-presentation-picker]")
          .first()
          .selectOption(mode);
        await expect(page.locator("html")).toHaveAttribute(
          "data-presentation-mode",
          mode,
        );
        assert.ok(
          await reader.evaluate(
            (el) =>
              el === (window as any).__parityReader &&
              document.activeElement === el,
          ),
          "Context update preserves the focused reader node",
        );
        assert.ok(
          await audio.evaluate((el) => el === (window as any).__parityAudio),
          "Mode switch must preserve audio element",
        );
        const now = await audio.evaluate((el: HTMLAudioElement) => ({
          src: el.src,
          time: el.currentTime,
          paused: el.paused,
          rate: el.playbackRate,
        }));
        assert.equal(now.src, before.src);
        assert.equal(now.paused, false);
        assert.equal(now.rate, 0.75);
        assert.ok(now.time >= before.time && now.time < 12);
        await expect(marker).toHaveText(language === "en" ? "beta" : "好");
      }
      await reader.focus();
      await page
        .locator('select[aria-label="Ngôn ngữ giao diện"]')
        .selectOption("vi");
      await expect(page.locator("html")).toHaveAttribute("lang", "vi");
      assert.ok(
        await reader.evaluate(
          (el) =>
            el === (window as any).__parityReader &&
            document.activeElement === el,
        ),
      );
      const after = await audio.evaluate((el: HTMLAudioElement) => ({
        same: el === (window as any).__parityAudio,
        time: el.currentTime,
        paused: el.paused,
        rate: el.playbackRate,
        src: el.src,
      }));
      assert.ok(
        after.same &&
          !after.paused &&
          after.time >= before.time &&
          after.time < 12,
      );
      assert.equal(after.rate, 0.75);
      assert.equal(after.src, before.src);
      await expect(marker).toHaveText(language === "en" ? "beta" : "好");
      assert.equal(downloads, 1);
      assert.equal(manifests, 1);
      assert.ok(writes.every((path) => path === "/me/preferences"));
      await play.click();
      await expect
        .poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused))
        .toBe(true);
      await play.click();
      await expect
        .poll(() => audio.evaluate((el: HTMLAudioElement) => !el.paused))
        .toBe(true);
      await page.locator(".sidebar .nav-item").first().click();
      await expect(audio).toHaveCount(0);
      assert.ok(
        await page.evaluate(() => {
          const el = (window as any).__parityAudio as HTMLAudioElement;
          return (
            !el.isConnected &&
            el.paused &&
            (window as any).__revokedAudioURLs.includes(el.src)
          );
        }),
        "Leaving lesson pauses detached audio",
      );
      assert.deepEqual(errors, []);
      results.push({
        language,
        passed: true,
        downloads,
        manifests,
        positionBefore: before.time,
        positionAfter: after.time,
        rate: after.rate,
        focusPreserved: true,
        detachedPaused: true,
        silentPCMFixture: true,
        physicalAudioQuality: false,
      });
    } catch (error) {
      results.push({
        language,
        passed: false,
        error: String(error),
        errors,
        downloads,
        manifests,
      });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length === 2 && results.every((result) => result.passed));
