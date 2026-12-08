import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

function createSyntheticWavBuffer(durationSec = 0.6, sampleRate = 24000, freqHz = 440): Buffer {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // Mono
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

// Minimal valid 64x32 RGB PNG using Node's zlib
import { deflateSync } from "node:zlib";
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function createSyntheticPng(width = 64, height = 32): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x++) {
      raw[rowStart + 1 + x * 3] = (x * 4) & 255;
      raw[rowStart + 2 + x * 3] = (y * 8) & 255;
      raw[rowStart + 3 + x * 3] = 140;
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

test("optimize-media-assets: guards against writing inside publicRoot without allowInPlace", async () => {
  const mod = await import("../scripts/optimize-media-assets.mjs");
  const fakeRepo = resolve("tmp-repo-check");
  const fakePublic = join(fakeRepo, "apps/web/public");
  assert.throws(
    () => mod.validateOutputDirectorySafety(join(fakePublic, "audio"), fakePublic, false),
    /SAFETY_OUTPUT_GUARD/,
  );
  assert.doesNotThrow(
    () => mod.validateOutputDirectorySafety(join(fakePublic, "audio"), fakePublic, true),
  );
});

test("optimize-media-assets: transcodes real WAV & PNG fixtures via ffmpeg and verifies SHA-256 manifest + tamper rejection", async () => {
  const mod = await import("../scripts/optimize-media-assets.mjs");
  const root = mkdtempSync(join(tmpdir(), "polyglot-media-test-"));
  const pubRoot = join(root, "public");
  const outRoot = join(root, "staged");
  try {
    mkdirSync(join(pubRoot, "audio/en"), { recursive: true });
    mkdirSync(join(pubRoot, "audio/zh"), { recursive: true });
    mkdirSync(join(pubRoot, "textures"), { recursive: true });

    writeFileSync(join(pubRoot, "audio/en/sample1.wav"), createSyntheticWavBuffer(0.8, 22050, 330));
    writeFileSync(join(pubRoot, "audio/zh/sample2.wav"), createSyntheticWavBuffer(0.7, 24000, 220));
    writeFileSync(join(pubRoot, "textures/earth-blue-marble.png"), createSyntheticPng(128, 64));
    writeFileSync(join(pubRoot, "mam-assistant.png"), createSyntheticPng(128, 128));

    const footprint = await mod.analyzeMediaFootprint(pubRoot);
    assert.equal(footprint.audio.wavCount, 2);
    assert.ok(footprint.audio.wavBytes > 50000);

    const summary = await mod.runMediaOptimization({
      publicRoot: pubRoot,
      outDir: outRoot,
      textures: true,
      audioSample: 2,
      concurrency: 2,
    });

    assert.equal(summary.audio.convertedCount, 2);
    assert.ok(summary.audio.opusTotalBytes < summary.audio.sourceBytes);
    assert.ok(summary.audio.aacTotalBytes < summary.audio.sourceBytes);
    assert.ok(summary.textures.convertedFiles.length >= 2);
    assert.ok(existsSync(summary.manifestPath));

    // Verify clean pass
    const verified = await mod.verifyStagedMediaManifest(summary.manifestPath, outRoot);
    assert.equal(verified.ok, true);
    assert.equal(verified.checkedFiles, summary.audio.convertedCount * 2 + summary.textures.convertedFiles.length);

    // Tamper check: mutate one output file and verify detection
    const firstAudio = summary.manifest.audio[0];
    assert.ok(firstAudio);
    const opusFile = join(outRoot, firstAudio.opus.relativePath);
    const orig = readFileSync(opusFile);
    writeFileSync(opusFile, Buffer.concat([orig, Buffer.from([0x01])]));
    await assert.rejects(
      () => mod.verifyStagedMediaManifest(summary.manifestPath, outRoot),
      /CHECKSUM_MISMATCH|SIZE_MISMATCH/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("audit-wave5-readiness: inspects repo read-only and emits structured Wave 5 metrics", async () => {
  const mod = await import("../scripts/audit-wave5-readiness.mjs");
  const repoRoot = resolve(".");
  const report = await mod.auditWave5Readiness(repoRoot);
  assert.ok(report.auditedAt);
  assert.equal(typeof report.metrics.inlineMigrationsCount, "number");
  assert.ok(report.metrics.inlineMigrationsCount >= 10);
  assert.equal(typeof report.metrics.crossServiceAppImportsCount, "number");
  assert.equal(typeof report.metrics.publicAudioWavCount, "number");
  assert.ok(report.metrics.publicAudioWavCount > 0);
  assert.ok(Array.isArray(report.readinessChecklist));
  assert.ok(report.readinessChecklist.length >= 4);
});
