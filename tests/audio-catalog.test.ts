import test from "node:test";
import assert from "node:assert/strict";
import { findAudioSample } from "../packages/contracts/audio.js";

const asset = {
  id: "zh-greeting",
  language: "zh",
  text: "你好。",
  src: `/audio/zh/${"a".repeat(64)}.wav`,
  contentHash: "a".repeat(64),
  sha256: "b".repeat(64),
  durationSeconds: 1.2,
  sampleRate: 24000,
  channels: 1,
  source: "local-tts",
  voice: "zf_001",
  synthetic: true,
  reviewStatus: "pending",
};

test("audio lookup matches the full passage and target language, not the lesson ID", () => {
  const manifest = { schemaVersion: 1, assets: [asset] };
  assert.equal(findAudioSample(manifest, "你好。", "zh-CN")?.src, asset.src);
  assert.equal(findAudioSample(manifest, "你好。", "en-US"), null);
  assert.equal(findAudioSample(manifest, "你好。我叫小明。", "zh-CN"), null);
});

test("audio lookup refuses broken metadata and remote or mismatched-language files", () => {
  for (const override of [
    { src: "https://example.com/audio.wav" },
    { src: `/audio/en/${"a".repeat(64)}.wav` },
    { durationSeconds: 0 },
    { sampleRate: 0 },
    { synthetic: false },
    {
      alignmentSrc: "https://example.com/timing.json",
      alignmentSha256: "c".repeat(64),
    },
    {
      alignmentSrc: `/audio/en/${"a".repeat(64)}.json`,
      alignmentSha256: "c".repeat(64),
    },
    {
      alignmentSrc: `/audio/zh/${"c".repeat(64)}.json`,
      alignmentSha256: "c".repeat(64),
    },
    { alignmentSrc: `/audio/zh/${"a".repeat(64)}.json` },
  ]) {
    assert.equal(
      findAudioSample(
        { schemaVersion: 1, assets: [{ ...asset, ...override }] },
        "你好。",
        "zh-CN",
      ),
      null,
    );
  }
  assert.equal(findAudioSample({ assets: [asset] }, "你好。", "zh-CN"), null);
});

test("audio lookup uses the same Unicode normalization and outer whitespace rules as preparation", () => {
  const normalized = {
    ...asset,
    language: "en",
    text: "Café",
    src: `/audio/en/${"a".repeat(64)}.wav`,
  };
  assert.equal(
    findAudioSample(
      { schemaVersion: 1, assets: [normalized] },
      " Cafe\u0301 ",
      "en-US",
    )?.src,
    normalized.src,
  );
  assert.equal(
    findAudioSample(
      { schemaVersion: 1, assets: [{ ...normalized, text: undefined }] },
      "Café",
      "en-US",
    ),
    null,
  );
});
