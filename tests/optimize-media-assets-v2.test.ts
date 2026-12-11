import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function createSyntheticWavBuffer(durationSec = 0.8, sampleRate = 22050, freqHz = 330): Buffer {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.round(0.45 * 32767 * Math.sin((2 * Math.PI * freqHz * i) / sampleRate));
    buf.writeInt16LE(sample, 44 + i * 2);
  }
  return buf;
}

function sha256Hex(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

test("optimize-media-assets v2: buildOpusFfmpegArgs and buildAacFfmpegArgs enforce 48kHz mono flags", async () => {
  const mod = await import("../scripts/optimize-media-assets.mjs");
  const opusArgs = mod.buildOpusFfmpegArgs("/tmp/in.wav", "/tmp/out.ogg");
  const aacArgs = mod.buildAacFfmpegArgs("/tmp/in.wav", "/tmp/out.m4a");

  for (const [args, codec] of [
    [opusArgs, "libopus"],
    [aacArgs, "aac"],
  ] as const) {
    assert.ok(args.includes("-ar"), `Expected -ar in ${codec} args`);
    assert.equal(args[args.indexOf("-ar") + 1], "48000", `Expected 48000Hz for ${codec}`);
    assert.equal(args[args.indexOf("-ac") + 1], "1", `Expected mono channel for ${codec}`);
    assert.equal(args[args.indexOf("-c:a") + 1], codec);
    assert.ok(!args.includes("24000"), `Must not resample to 24000Hz in ${codec}`);
  }

  assert.equal(opusArgs[opusArgs.indexOf("-b:a") + 1], "32k");
  assert.equal(opusArgs[opusArgs.indexOf("-application") + 1], "voip");
  assert.equal(aacArgs[aacArgs.indexOf("-b:a") + 1], "48k");
  assert.equal(mod.MAX_AUDIO_DURATION_DRIFT_SECONDS, 0.06);
});

test("optimize-media-assets v2: --active-only skips orphan WAVs and writes flat schemaVersion 2 Opus-only manifest", async () => {
  const mod = await import("../scripts/optimize-media-assets.mjs");
  const root = mkdtempSync(join(tmpdir(), "polyglot-opt-v2-"));
  const pubRoot = join(root, "public");
  const outRoot = join(root, "audio-compressed");

  try {
    mkdirSync(join(pubRoot, "audio/en"), { recursive: true });
    const activeWav = createSyntheticWavBuffer(0.8, 22050, 330);
    const orphanWav = createSyntheticWavBuffer(0.9, 22050, 440);
    const activeSha = sha256Hex(activeWav);

    writeFileSync(join(pubRoot, "audio/en/active1.wav"), activeWav);
    writeFileSync(join(pubRoot, "audio/en/orphan2.wav"), orphanWav);
    writeFileSync(
      join(pubRoot, "audio/manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [
          {
            id: "active-1",
            language: "en",
            src: "/audio/en/active1.wav",
            sha256: activeSha,
          },
        ],
      }),
    );

    const cliDefaults = mod.parseCliArgs(["--out-dir", outRoot]);
    assert.equal(cliDefaults.activeOnly, false);
    assert.equal(cliDefaults.dualAac, false);

    const cliFlags = mod.parseCliArgs(["--out-dir", outRoot, "--active-only", "--dual-aac"]);
    assert.equal(cliFlags.activeOnly, true);
    assert.equal(cliFlags.dualAac, true);

    const summary = await mod.runMediaOptimization({
      publicRoot: pubRoot,
      outDir: outRoot,
      textures: false,
      audioAll: true,
      activeOnly: true,
      dualAac: false,
      concurrency: 2,
    });

    assert.equal(summary.audio.convertedCount, 1);
    assert.equal(summary.manifest.audio.length, 1);
    assert.equal(summary.manifest.audio[0]?.sourceRelativePath, "audio/en/active1.wav");
    assert.equal(summary.manifest.audio[0]?.opus.relativePath, "en/active1.ogg");
    assert.equal(summary.manifest.audio[0]?.aac, undefined);

    assert.ok(existsSync(join(outRoot, "en/active1.ogg")));
    assert.ok(!existsSync(join(outRoot, "en/orphan2.ogg")));
    assert.ok(!existsSync(join(outRoot, "audio/audio-compressed-manifest.json")));

    const runtimeManifestPath = join(outRoot, "audio-compressed-manifest.json");
    assert.ok(existsSync(runtimeManifestPath));
    const runtimeManifest = JSON.parse(readFileSync(runtimeManifestPath, "utf8"));
    assert.equal(runtimeManifest.schemaVersion, 2);
    assert.equal(runtimeManifest.count, 1);

    const variant = runtimeManifest.variants["/audio/en/active1.wav"];
    assert.ok(variant);
    assert.equal(variant.sourceWavSha256, activeSha);
    assert.equal(variant.opus, "/audio-compressed/en/active1.ogg");
    assert.equal(typeof variant.opusSha256, "string");
    assert.equal(variant.opusPreSkipMs, 6.5);
    assert.ok(variant.opusDurationDeltaMs <= 60);
    assert.equal(variant.aac, undefined);

    // verifyStagedMediaManifest & resume must not crash when audio.aac is absent
    const verified = await mod.verifyStagedMediaManifest(summary.manifestPath, outRoot);
    assert.equal(verified.ok, true);
    assert.equal(verified.checkedFiles, 1);

    const resumed = await mod.convertAudioSampleToOpusAac({
      publicRoot: pubRoot,
      outDir: outRoot,
      all: true,
      activeOnly: true,
      dualAac: false,
      resume: true,
    });
    assert.equal(resumed.convertedCount, 1);
    assert.equal(resumed.entries[0]?.reused, true);
    assert.equal(resumed.entries[0]?.aac, undefined);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("optimize-media-assets v2: dualAac outputs AAC + priming metadata and rejects >60ms drift", async () => {
  const mod = await import("../scripts/optimize-media-assets.mjs");
  const root = mkdtempSync(join(tmpdir(), "polyglot-opt-v2-dual-"));
  const pubRoot = join(root, "public");
  const outRoot = join(root, "audio-compressed");

  try {
    mkdirSync(join(pubRoot, "audio/zh"), { recursive: true });
    const zhWav = createSyntheticWavBuffer(0.75, 24000, 220);
    const zhSha = sha256Hex(zhWav);
    writeFileSync(join(pubRoot, "audio/zh/sample.wav"), zhWav);
    writeFileSync(
      join(pubRoot, "audio/manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [{ id: "zh-1", language: "zh", src: "/audio/zh/sample.wav", sha256: zhSha }],
      }),
    );

    const summary = await mod.runMediaOptimization({
      publicRoot: pubRoot,
      outDir: outRoot,
      textures: false,
      audioAll: true,
      activeOnly: true,
      dualAac: true,
      concurrency: 1,
    });

    assert.equal(summary.audio.convertedCount, 1);
    const runtimeManifest = JSON.parse(
      readFileSync(join(outRoot, "audio-compressed-manifest.json"), "utf8"),
    );
    const variant = runtimeManifest.variants["/audio/zh/sample.wav"];
    assert.equal(variant.opus, "/audio-compressed/zh/sample.ogg");
    assert.equal(variant.aac, "/audio-compressed/zh/sample.m4a");
    assert.equal(variant.aacPrimingMs, 21.33);
    assert.equal(typeof variant.aacSha256, "string");

    const verified = await mod.verifyStagedMediaManifest(summary.manifestPath, outRoot);
    assert.equal(verified.ok, true);
    assert.equal(verified.checkedFiles, 2);

    // Drift gate rejects duration drift exceeding tolerance
    await assert.rejects(
      () =>
        mod.transcodeAudioVariant({
          wavPath: join(pubRoot, "audio/zh/sample.wav"),
          opusPath: join(outRoot, "zh/drift-check.ogg"),
          maxDriftSeconds: 0.00001,
        }),
      /DURATION_DRIFT_EXCEEDED/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
