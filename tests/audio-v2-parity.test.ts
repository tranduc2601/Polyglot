import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { buildOpusFfmpegArgs } from "../scripts/optimize-media-assets.mjs";
import {
  MAX_PARITY_CHAO_MAE,
  MAX_PARITY_DRIFT_MS,
  MIN_PARITY_CORRELATION,
  MIN_VOICED_RECALL,
  verifyCodecParity,
} from "../scripts/verify-audio-codec-parity.mjs";

const execFileAsync = promisify(execFile);

function sha256Hex(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

async function generateSyntheticVoicedWav(
  wavPath: string,
  baseHz: number,
  chirpHzPerSec: number,
  durationSec: number,
  sampleRate = 24000,
): Promise<void> {
  const expr = `0.5*(0.55*sin(2*PI*(${baseHz}+${chirpHzPerSec}*t)*t)+0.25*sin(4*PI*(${baseHz}+${chirpHzPerSec}*t)*t)+0.1*sin(6*PI*(${baseHz}+${chirpHzPerSec}*t)*t))`;
  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      `aevalsrc=${expr}:s=${sampleRate}:d=${durationSec}`,
      "-ac",
      "1",
      "-ar",
      String(sampleRate),
      "-c:a",
      "pcm_s16le",
      wavPath,
    ],
    { windowsHide: true, timeout: 60000 },
  );
}

interface FixtureSpec {
  id: string;
  language: "en" | "zh" | "vi";
  text: string;
  baseHz: number;
  chirpHzPerSec: number;
  durationSeconds: number;
  voice: string;
  tokens: Array<{ startOffset: number; endOffset: number; startSeconds: number; endSeconds: number }>;
}

async function buildParityFixture(
  root: string,
  specs: FixtureSpec[],
): Promise<{ publicRoot: string; compressedRoot: string }> {
  const publicRoot = join(root, "public");
  const compressedRoot = join(root, "compressed");
  const assets: Record<string, unknown>[] = [];
  const variants: Record<string, Record<string, unknown>> = {};

  for (const spec of specs) {
    const langDir = join(publicRoot, "audio", spec.language);
    const compLangDir = join(compressedRoot, spec.language);
    mkdirSync(langDir, { recursive: true });
    mkdirSync(compLangDir, { recursive: true });

    const contentHash = sha256Hex(`${spec.language}:${spec.text}`);
    const wavPath = join(langDir, `${contentHash}.wav`);
    const alignPath = join(langDir, `${contentHash}.json`);
    const oggPath = join(compLangDir, `${contentHash}.ogg`);

    await generateSyntheticVoicedWav(
      wavPath,
      spec.baseHz,
      spec.chirpHzPerSec,
      spec.durationSeconds,
      24000,
    );
    await execFileAsync("ffmpeg", buildOpusFfmpegArgs(wavPath, oggPath), {
      windowsHide: true,
      timeout: 60000,
    });

    const wavBuf = readFileSync(wavPath);
    const oggBuf = readFileSync(oggPath);
    const wavSha = sha256Hex(wavBuf);
    const oggSha = sha256Hex(oggBuf);
    const src = `/audio/${spec.language}/${contentHash}.wav`;
    const alignmentSrc = `/audio/${spec.language}/${contentHash}.json`;
    const alignPayload = JSON.stringify({
      language: spec.language,
      text: spec.text,
      src,
      contentHash,
      sha256: wavSha,
      alignment: {
        schemaVersion: 1,
        method: "acoustic-forced-v1",
        textSha256: sha256Hex(spec.text),
        wavSha256: wavSha,
        tokens: spec.tokens,
      },
    });
    writeFileSync(alignPath, alignPayload, "utf8");

    assets.push({
      id: spec.id,
      language: spec.language,
      text: spec.text,
      src,
      contentHash,
      sha256: wavSha,
      bytes: wavBuf.byteLength,
      durationSeconds: spec.durationSeconds,
      sampleRate: 24000,
      channels: 1,
      source: "local-tts",
      voice: spec.voice,
      synthetic: true,
      reviewStatus: "reviewed",
      alignmentSrc,
      alignmentSha256: sha256Hex(alignPayload),
    });

    variants[src] = {
      sourceWavSha256: wavSha,
      opus: `/audio-compressed/${spec.language}/${contentHash}.ogg`,
      opusBytes: oggBuf.byteLength,
      opusSha256: oggSha,
      durationSeconds: spec.durationSeconds,
    };
  }

  writeFileSync(
    join(publicRoot, "audio", "manifest.json"),
    JSON.stringify({ schemaVersion: 1, assets }),
    "utf8",
  );
  writeFileSync(
    join(compressedRoot, "audio-compressed-manifest.json"),
    JSON.stringify({
      schemaVersion: 2,
      generatedAt: new Date().toISOString(),
      count: assets.length,
      variants,
    }),
    "utf8",
  );

  return { publicRoot, compressedRoot };
}

test("verifyCodecParity includes vi samples alongside en and zh with full parity thresholds", async () => {
  const root = join(tmpdir(), `polyglot_w503_parity_${randomUUID()}`);
  try {
    const { publicRoot, compressedRoot } = await buildParityFixture(root, [
      {
        id: "en-parity-1",
        language: "en",
        text: "Hello world.",
        baseHz: 170,
        chirpHzPerSec: 35,
        durationSeconds: 1.2,
        voice: "en-test",
        tokens: [
          { startOffset: 0, endOffset: 5, startSeconds: 0.05, endSeconds: 0.55 },
          { startOffset: 6, endOffset: 11, startSeconds: 0.56, endSeconds: 1.1 },
        ],
      },
      {
        id: "zh-parity-1",
        language: "zh",
        text: "你好世界。",
        baseHz: 190,
        chirpHzPerSec: 30,
        durationSeconds: 1.1,
        voice: "zh-test",
        tokens: [
          { startOffset: 0, endOffset: 2, startSeconds: 0.05, endSeconds: 0.52 },
          { startOffset: 2, endOffset: 4, startSeconds: 0.53, endSeconds: 1.02 },
        ],
      },
      {
        id: "vi-parity-1",
        language: "vi",
        text: "Xin chào Việt Nam.",
        baseHz: 180,
        chirpHzPerSec: 40,
        durationSeconds: 1.2,
        voice: "vi-test",
        tokens: [
          { startOffset: 0, endOffset: 3, startSeconds: 0.05, endSeconds: 0.3 },
          { startOffset: 4, endOffset: 8, startSeconds: 0.31, endSeconds: 0.58 },
          { startOffset: 9, endOffset: 13, startSeconds: 0.59, endSeconds: 0.85 },
          { startOffset: 14, endOffset: 17, startSeconds: 0.86, endSeconds: 1.12 },
        ],
      },
    ]);

    const report = await verifyCodecParity({
      publicRoot,
      compressedRoot,
      sampleCount: 6,
    });

    assert.equal(report.ok, true, `Expected parity pass, got: ${JSON.stringify(report.failures)}`);
    assert.equal(report.checked, 3);
    assert.equal(report.samples.some((s) => s.language === "en"), true);
    assert.equal(report.samples.some((s) => s.language === "zh"), true);
    assert.equal(report.samples.some((s) => s.language === "vi"), true);
    assert.ok(report.maxDriftMs <= MAX_PARITY_DRIFT_MS);
    assert.ok(report.meanChaoMae <= MAX_PARITY_CHAO_MAE);
    assert.ok(report.minCorrelation >= MIN_PARITY_CORRELATION);
    assert.ok(report.samples.every((s) => s.voicedRecall >= MIN_VOICED_RECALL));
    assert.equal(report.failures.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verifyCodecParity preserves legacy EN+ZH manifest behavior when no vi files exist", async () => {
  const root = join(tmpdir(), `polyglot_w503_parity_${randomUUID()}`);
  try {
    const { publicRoot, compressedRoot } = await buildParityFixture(root, [
      {
        id: "en-legacy-1",
        language: "en",
        text: "Good morning.",
        baseHz: 175,
        chirpHzPerSec: 32,
        durationSeconds: 1.2,
        voice: "en-test",
        tokens: [
          { startOffset: 0, endOffset: 4, startSeconds: 0.05, endSeconds: 0.52 },
          { startOffset: 5, endOffset: 12, startSeconds: 0.53, endSeconds: 1.1 },
        ],
      },
      {
        id: "zh-legacy-1",
        language: "zh",
        text: "早上好。",
        baseHz: 195,
        chirpHzPerSec: 28,
        durationSeconds: 1.1,
        voice: "zh-test",
        tokens: [
          { startOffset: 0, endOffset: 2, startSeconds: 0.05, endSeconds: 0.55 },
          { startOffset: 2, endOffset: 3, startSeconds: 0.56, endSeconds: 1.02 },
        ],
      },
    ]);

    const report = await verifyCodecParity({
      publicRoot,
      compressedRoot,
      sampleCount: 4,
    });

    assert.equal(report.ok, true, `Expected legacy EN+ZH parity pass, got: ${JSON.stringify(report.failures)}`);
    assert.equal(report.checked, 2);
    assert.equal(report.samples.some((s) => s.language === "en"), true);
    assert.equal(report.samples.some((s) => s.language === "zh"), true);
    assert.equal(report.samples.some((s) => s.language === "vi"), false);
    assert.equal(report.failures.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
