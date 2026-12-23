import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  runMediaOptimization,
  verifyStagedMediaManifest,
} from "../scripts/optimize-media-assets.mjs";
import { pruneOrphanAssets } from "../scripts/prune-orphan-assets.mjs";

function generateFfmpegWav(targetPath: string, freqHz: number, durationSec = 0.7): void {
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      `sine=frequency=${freqHz}:duration=${durationSec}`,
      "-ar",
      "24000",
      "-ac",
      "1",
      "-c:a",
      "pcm_s16le",
      targetPath,
    ],
    { windowsHide: true, timeout: 30000 },
  );
}

function sha256File(filePath: string): string {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function createFixtureRoot() {
  const root = join(tmpdir(), `polyglot_w505_${randomUUID()}`);
  const pubRoot = join(root, "public");
  const audioDir = join(pubRoot, "audio");
  const testbankDir = join(root, "testbank");
  const outRoot = join(root, "audio-compressed");

  mkdirSync(join(audioDir, "en"), { recursive: true });
  mkdirSync(join(audioDir, "zh"), { recursive: true });
  mkdirSync(join(audioDir, "vi"), { recursive: true });
  mkdirSync(testbankDir, { recursive: true });

  const activeSpecs = [
    { id: "active-en", lang: "en", stem: "active-en", freq: 330 },
    { id: "active-zh", lang: "zh", stem: "active-zh", freq: 440 },
    { id: "active-vi", lang: "vi", stem: "active-vi", freq: 520 },
  ];

  const assets = activeSpecs.map((spec) => {
    const wavRel = `${spec.lang}/${spec.stem}.wav`;
    const jsonRel = `${spec.lang}/${spec.stem}.json`;
    const wavPath = join(audioDir, wavRel);
    const jsonPath = join(audioDir, jsonRel);
    generateFfmpegWav(wavPath, spec.freq, 0.7);
    writeFileSync(
      jsonPath,
      JSON.stringify({
        schemaVersion: 1,
        language: spec.lang,
        durationSeconds: 0.7,
        words: [{ word: spec.stem, start: 0, end: 0.7 }],
      }),
    );
    return {
      id: spec.id,
      language: spec.lang,
      src: `/audio/${wavRel}`,
      alignmentSrc: `/audio/${jsonRel}`,
      sha256: sha256File(wavPath),
    };
  });

  const orphanEnPath = join(audioDir, "en/orphan-en.wav");
  const orphanViPath = join(audioDir, "vi/orphan-vi.wav");
  generateFfmpegWav(orphanEnPath, 260, 0.6);
  generateFfmpegWav(orphanViPath, 610, 0.6);

  writeFileSync(
    join(audioDir, "manifest.json"),
    JSON.stringify({
      schemaVersion: 1,
      assets,
    }),
  );

  return { root, pubRoot, audioDir, testbankDir, outRoot, assets, orphanEnPath, orphanViPath };
}

test("audio v2 optimize + prune: activeOnly converts en/zh/vi to Opus, skips orphans, and pruneOrphanAssets preserves active vi assets", async () => {
  const fixture = createFixtureRoot();
  const { root, pubRoot, audioDir, testbankDir, outRoot, assets, orphanEnPath, orphanViPath } = fixture;

  try {
    const summary = await runMediaOptimization({
      publicRoot: pubRoot,
      outDir: outRoot,
      textures: false,
      audioAll: true,
      activeOnly: true,
      dualAac: false,
      concurrency: 2,
    });

    assert.equal(summary.audio.convertedCount, 3);
    assert.equal(summary.manifest.audio.length, 3);

    const convertedRelPaths = summary.manifest.audio
      .map((entry: { sourceRelativePath: string }) => entry.sourceRelativePath)
      .sort();
    assert.deepEqual(convertedRelPaths, [
      "audio/en/active-en.wav",
      "audio/vi/active-vi.wav",
      "audio/zh/active-zh.wav",
    ]);

    assert.ok(existsSync(join(outRoot, "en/active-en.ogg")));
    assert.ok(existsSync(join(outRoot, "zh/active-zh.ogg")));
    assert.ok(existsSync(join(outRoot, "vi/active-vi.ogg")));
    assert.ok(!existsSync(join(outRoot, "en/orphan-en.ogg")));
    assert.ok(!existsSync(join(outRoot, "vi/orphan-vi.ogg")));

    const compressedManifestPath = join(outRoot, "audio-compressed-manifest.json");
    assert.ok(existsSync(compressedManifestPath));
    const compressedManifest = JSON.parse(readFileSync(compressedManifestPath, "utf8"));
    assert.equal(compressedManifest.schemaVersion, 2);
    assert.equal(compressedManifest.count, 3);

    const viAsset = assets.find((a) => a.language === "vi");
    assert.ok(viAsset);
    const viVariant = compressedManifest.variants["/audio/vi/active-vi.wav"];
    assert.ok(viVariant);
    assert.equal(viVariant.sourceWavSha256, viAsset.sha256);
    assert.equal(viVariant.opus, "/audio-compressed/vi/active-vi.ogg");
    assert.equal(viVariant.opusSha256, sha256File(join(outRoot, "vi/active-vi.ogg")));
    assert.ok(viVariant.opusBytes > 0);
    assert.ok(viVariant.opusDurationDeltaMs <= 60);

    const verified = await verifyStagedMediaManifest(summary.manifestPath, outRoot);
    assert.equal(verified.ok, true);
    assert.equal(verified.checkedFiles, 3);

    copyFileSync(join(outRoot, "en/active-en.ogg"), join(audioDir, "en/active-en.ogg"));
    copyFileSync(join(outRoot, "zh/active-zh.ogg"), join(audioDir, "zh/active-zh.ogg"));
    copyFileSync(join(outRoot, "vi/active-vi.ogg"), join(audioDir, "vi/active-vi.ogg"));

    const dry = await pruneOrphanAssets({
      audioDir,
      testbankDir,
      apply: false,
      only: ["audio"],
    });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.audio.kept, 6);
    assert.deepEqual([...dry.audio.orphans].sort(), [
      "en/orphan-en.wav",
      "vi/orphan-vi.wav",
    ]);
    assert.ok(existsSync(orphanEnPath));
    assert.ok(existsSync(orphanViPath));

    const applied = await pruneOrphanAssets({
      audioDir,
      testbankDir,
      apply: true,
      only: ["audio"],
    });
    assert.equal(applied.dryRun, false);
    assert.equal(applied.audio.kept, 6);
    assert.deepEqual([...applied.audio.orphans].sort(), [
      "en/orphan-en.wav",
      "vi/orphan-vi.wav",
    ]);

    for (const lang of ["en", "zh", "vi"]) {
      assert.ok(existsSync(join(audioDir, `${lang}/active-${lang}.wav`)));
      assert.ok(existsSync(join(audioDir, `${lang}/active-${lang}.json`)));
      assert.ok(existsSync(join(audioDir, `${lang}/active-${lang}.ogg`)));
    }
    assert.ok(existsSync(join(audioDir, "manifest.json")));
    assert.ok(!existsSync(orphanEnPath));
    assert.ok(!existsSync(orphanViPath));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("audio v2 optimize: stratified audioSample includes vi alongside en and zh", async () => {
  const fixture = createFixtureRoot();
  const { root, pubRoot, outRoot } = fixture;

  try {
    const summary = await runMediaOptimization({
      publicRoot: pubRoot,
      outDir: outRoot,
      textures: false,
      audioAll: false,
      audioSample: 3,
      activeOnly: true,
      dualAac: false,
      concurrency: 2,
    });

    assert.equal(summary.audio.convertedCount, 3);
    const convertedRelPaths = summary.manifest.audio
      .map((entry: { sourceRelativePath: string }) => entry.sourceRelativePath)
      .sort();
    assert.deepEqual(convertedRelPaths, [
      "audio/en/active-en.wav",
      "audio/vi/active-vi.wav",
      "audio/zh/active-zh.wav",
    ]);
    assert.ok(existsSync(join(outRoot, "vi/active-vi.ogg")));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
