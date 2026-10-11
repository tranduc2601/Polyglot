import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import type { AudioAsset } from "../../packages/contracts/audio.js";

test.skip(
  !process.env.LEARNER_NATIVE_QA || !process.env.STAGED_AUDIO_PREVIEW,
  "Requires owned QA and verified staged curriculum audio",
);

async function setup(page: Page) {
  const fixtures = (
    JSON.parse(readFileSync(process.env.STAGED_AUDIO_PREVIEW!, "utf8")) as {
      file: string;
      asset: AudioAsset;
    }[]
  ).map((f) => {
    const details = readFileSync(f.file.replace(/\.wav$/, ".json"));
    const { alignment, ...asset } = f.asset;
    return {
      ...f,
      details,
      summary: {
        ...asset,
        alignmentSrc: asset.src.replace(/\.wav$/, ".json"),
        alignmentSha256: createHash("sha256").update(details).digest("hex"),
      } as AudioAsset,
    };
  });
  const registered = await page.request.post("/api/v1/auth/register", {
    headers: { origin: process.env.E2E_BASE_URL! },
    data: {
      name: "Metadata learner",
      email: `metadata-${randomUUID()}@example.invalid`,
      password: "native-metadata-password",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    },
  });
  expect(registered.status()).toBe(201);
  for (const f of fixtures) {
    const source = await page.request.get(`/api/v1/lessons/${f.asset.id}`);
    expect(source.status()).toBe(200);
    expect((await source.json()).data.text).toBe(f.asset.text);
    await page.route(`**${f.asset.src}`, (r) =>
      r.fulfill({ body: readFileSync(f.file), contentType: "audio/wav" }),
    );
  }
  return fixtures;
}

test("a corrupt timing file cannot display highlights; a fresh retry restores verified real playback", async ({
  page,
}) => {
  const fixtures = await setup(page);
  const fixture = fixtures.find((f) => f.asset.language === "en")!;
  let corrupt = true,
    catalogRequests = 0,
    detailRequests = 0;
  await page.route("**/audio/manifest.json", (r) => {
    catalogRequests++;
    return r.fulfill({
      json: { schemaVersion: 1, assets: fixtures.map((f) => f.summary) },
    });
  });
  for (const f of fixtures)
    await page.route(`**${f.summary.alignmentSrc}`, (r) => {
      detailRequests++;
      return r.fulfill({
        body: corrupt
          ? Buffer.concat([f.details, Buffer.from(" ")])
          : f.details,
        contentType: "application/json",
      });
    });
  await page.goto(`/#lesson/${fixture.asset.id}`);
  const sample = page.locator(".reading-card .audio-sample");
  await expect(sample.getByRole("status")).toContainText(
    "Sample audio could not play",
  );
  await expect(sample.locator(".audio-token")).toHaveCount(0);
  await expect(sample.locator("audio")).toHaveCount(0);
  corrupt = false;
  await sample.getByRole("button", { name: "Try again", exact: true }).click();
  await expect.poll(() => catalogRequests).toBe(2);
  await expect.poll(() => detailRequests).toBe(2);
  await expect(sample.locator(".audio-token")).toHaveCount(
    fixture.asset.alignment!.tokens.length,
  );
  await sample
    .getByRole("button", { name: "Listen to sample", exact: true })
    .click();
  await expect
    .poll(() =>
      sample
        .locator("audio")
        .evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.03),
    )
    .toBe(true);
  await expect
    .poll(() => sample.locator('.audio-token[data-current="true"]').count())
    .toBe(1);
  await sample.getByRole("button", { name: "Stop audio", exact: true }).click();
});

test("leaving a pending metadata request aborts its scope and preserves the next real lesson", async ({
  page,
}) => {
  const fixtures = await setup(page);
  const old = fixtures.find((f) => f.asset.language === "en")!;
  const next = fixtures.find((f) => f.asset.language === "zh")!;
  const failures: { path: string; elapsed: number }[] = [];
  let began = 0,
    release!: () => void,
    entered!: () => void;
  const gate = new Promise<void>((r) => (release = r)),
    started = new Promise<void>((r) => (entered = r));
  page.on("requestfailed", (r) =>
    failures.push({
      path: new URL(r.url()).pathname,
      elapsed: Date.now() - began,
    }),
  );
  await page.route("**/audio/manifest.json", (r) =>
    r.fulfill({
      json: { schemaVersion: 1, assets: fixtures.map((f) => f.summary) },
    }),
  );
  await page.route(`**${old.summary.alignmentSrc}`, async (r) => {
    began = Date.now();
    entered();
    await gate;
    await r
      .fulfill({ body: old.details, contentType: "application/json" })
      .catch(() => {});
  });
  await page.route(`**${next.summary.alignmentSrc}`, (r) =>
    r.fulfill({ body: next.details, contentType: "application/json" }),
  );
  try {
    await page.goto(`/#lesson/${old.asset.id}`);
    await started;
    await page.goto(`/#lesson/${next.asset.id}`);
    const sample = page.locator(".reading-card .audio-sample");
    await expect(sample.locator(".target-text")).toHaveText(next.asset.text);
    await expect(sample.locator(".audio-token")).toHaveCount(
      next.asset.alignment!.tokens.length,
    );
    release();
    await expect
      .poll(() => failures.some((f) => f.path === old.summary.alignmentSrc))
      .toBe(true);
    expect(
      failures.find((f) => f.path === old.summary.alignmentSrc)!.elapsed,
    ).toBeLessThan(8000);
    await expect(sample.locator(".target-text")).toHaveText(next.asset.text);
    await expect(
      sample.getByRole("button", { name: "Listen to sample", exact: true }),
    ).toBeEnabled();
  } finally {
    release();
  }
});
