import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function createSpeechLikeWavBuffer(durationSec = 1.2, sampleRate = 24000): Buffer {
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

  let phase = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const freqHz = 180 + 70 * Math.sin(2 * Math.PI * 1.1 * t);
    phase += (2 * Math.PI * freqHz) / sampleRate;
    const harmonic = 0.55 * Math.sin(phase) + 0.25 * Math.sin(phase * 2) + 0.1 * Math.sin(phase * 3);
    const sample = Math.round(0.5 * 32767 * harmonic);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, sample)), 44 + i * 2);
  }
  return buf;
}

function sha256Hex(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

test("evaluateParityMetrics: enforces driftMs <= 60, mae <= 0.25, correlation >= 0.90", async () => {
  const mod = await import("../scripts/verify-audio-codec-parity.mjs");

  const pass = mod.evaluateParityMetrics({ driftMs: 12, mae: 0.14, correlation: 0.96 });
  assert.equal(pass.ok, true);
  assert.deepEqual(pass.reasons, []);

  const badDrift = mod.evaluateParityMetrics({ driftMs: 85, mae: 0.14, correlation: 0.96 });
  assert.equal(badDrift.ok, false);
  assert.ok(badDrift.reasons.some((r: string) => r.includes("DRIFT")));

  const badMae = mod.evaluateParityMetrics({ driftMs: 12, mae: 0.42, correlation: 0.96 });
  assert.equal(badMae.ok, false);
  assert.ok(badMae.reasons.some((r: string) => r.includes("MAE")));

  const badCorr = mod.evaluateParityMetrics({ driftMs: 12, mae: 0.14, correlation: 0.72 });
  assert.equal(badCorr.ok, false);
  assert.ok(badCorr.reasons.some((r: string) => r.includes("CORRELATION")));

  const badPacing = mod.evaluateParityMetrics({
    driftMs: 10,
    mae: 0.05,
    correlation: 0.99,
    pacingRegression: true,
  });
  assert.equal(badPacing.ok, false);
});

test("verifyCodecParity: verifies real transcoded EN+ZH WAV vs Ogg Opus pairs using real YIN + MFA alignment", async () => {
  const opt = await import("../scripts/optimize-media-assets.mjs");
  const mod = await import("../scripts/verify-audio-codec-parity.mjs");

  const root = mkdtempSync(join(tmpdir(), "polyglot-parity-fixture-"));
  const pubRoot = join(root, "public");
  const compressedRoot = join(root, "compressed");

  try {
    mkdirSync(join(pubRoot, "audio/en"), { recursive: true });
    mkdirSync(join(pubRoot, "audio/zh"), { recursive: true });

    const enHash = "a".repeat(64);
    const zhHash = "b".repeat(64);
    const enWav = createSpeechLikeWavBuffer(1.2, 22050);
    const zhWav = createSpeechLikeWavBuffer(1.1, 24000);
    const enWavSha = sha256Hex(enWav);
    const zhWavSha = sha256Hex(zhWav);

    const enText = "Hello world.";
    const zhText = "你好世界。";

    const enAlign = JSON.stringify({
      language: "en",
      text: enText,
      src: `/audio/en/${enHash}.wav`,
      contentHash: enHash,
      sha256: enWavSha,
      alignment: {
        schemaVersion: 1,
        method: "acoustic-forced-v1",
        textSha256: sha256Hex(enText),
        wavSha256: enWavSha,
        tokens: [
          { startOffset: 0, endOffset: 5, startSeconds: 0.05, endSeconds: 0.55 },
          { startOffset: 6, endOffset: 11, startSeconds: 0.56, endSeconds: 1.1 },
        ],
      },
    });
    const zhAlign = JSON.stringify({
      language: "zh",
      text: zhText,
      src: `/audio/zh/${zhHash}.wav`,
      contentHash: zhHash,
      sha256: zhWavSha,
      alignment: {
        schemaVersion: 1,
        method: "acoustic-forced-v1",
        textSha256: sha256Hex(zhText),
        wavSha256: zhWavSha,
        tokens: [
          { startOffset: 0, endOffset: 2, startSeconds: 0.05, endSeconds: 0.52 },
          { startOffset: 2, endOffset: 4, startSeconds: 0.53, endSeconds: 1.02 },
        ],
      },
    });

    writeFileSync(join(pubRoot, `audio/en/${enHash}.wav`), enWav);
    writeFileSync(join(pubRoot, `audio/en/${enHash}.json`), enAlign);
    writeFileSync(join(pubRoot, `audio/zh/${zhHash}.wav`), zhWav);
    writeFileSync(join(pubRoot, `audio/zh/${zhHash}.json`), zhAlign);

    writeFileSync(
      join(pubRoot, "audio/manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [
          {
            id: "en-test",
            language: "en",
            text: enText,
            src: `/audio/en/${enHash}.wav`,
            contentHash: enHash,
            sha256: enWavSha,
            durationSeconds: 1.2,
            sampleRate: 22050,
            channels: 1,
            source: "local-tts",
            voice: "piper-test",
            synthetic: true,
            reviewStatus: "pending",
            alignmentSrc: `/audio/en/${enHash}.json`,
            alignmentSha256: sha256Hex(enAlign),
          },
          {
            id: "zh-test",
            language: "zh",
            text: zhText,
            src: `/audio/zh/${zhHash}.wav`,
            contentHash: zhHash,
            sha256: zhWavSha,
            durationSeconds: 1.1,
            sampleRate: 24000,
            channels: 1,
            source: "local-tts",
            voice: "qwen-test",
            synthetic: true,
            reviewStatus: "pending",
            alignmentSrc: `/audio/zh/${zhHash}.json`,
            alignmentSha256: sha256Hex(zhAlign),
          },
        ],
      }),
    );

    await opt.runMediaOptimization({
      publicRoot: pubRoot,
      outDir: compressedRoot,
      textures: false,
      audioAll: true,
      activeOnly: true,
      dualAac: false,
      concurrency: 2,
    });

    const report = await mod.verifyCodecParity({
      publicRoot: pubRoot,
      compressedRoot,
      sampleCount: 2,
    });

    assert.equal(report.ok, true, `Expected parity pass, got failures: ${JSON.stringify(report.failures)}`);
    assert.equal(report.checked, 2);
    assert.ok(report.maxDriftMs <= 60);
    assert.ok(report.meanChaoMae <= 0.25);
    assert.ok(report.minCorrelation >= 0.90);
    assert.equal(report.failures.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
