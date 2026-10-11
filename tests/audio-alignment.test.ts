import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  audioAlignment,
  activeAudioToken,
  findAudioSample,
  type AudioAsset,
} from "../packages/contracts/audio.js";

const text = "Hello, 世界!";
const textHash = createHash("sha256").update(text).digest("hex");
const asset = {
  id: "mixed",
  language: "zh" as const,
  text,
  src: `/audio/zh/${"a".repeat(64)}.wav`,
  contentHash: "a".repeat(64),
  sha256: "b".repeat(64),
  durationSeconds: 3,
  sampleRate: 24000,
  channels: 1,
  source: "local-tts" as const,
  voice: "zf_001",
  synthetic: true as const,
  reviewStatus: "pending" as const,
  alignment: {
    schemaVersion: 1,
    method: "native-duration-v1",
    textSha256: textHash,
    wavSha256: "b".repeat(64),
    tokens: [
      { startOffset: 0, endOffset: 5, startSeconds: 0.25, endSeconds: 0.8 },
      { startOffset: 7, endOffset: 8, startSeconds: 1.3, endSeconds: 1.6 },
      { startOffset: 8, endOffset: 9, startSeconds: 1.7, endSeconds: 2.3 },
    ],
  },
} satisfies AudioAsset;

test("native alignment binds the exact source and WAV hash with complete mixed-script coverage", () => {
  assert.deepEqual(audioAlignment(asset, textHash), asset.alignment);
  assert.equal(
    audioAlignment({ ...asset, sha256: "c".repeat(64) }, textHash),
    null,
  );
  assert.equal(audioAlignment(asset, "d".repeat(64)), null);
  assert.equal(
    audioAlignment(
      { ...asset, text: "Hello, 世人!" },
      createHash("sha256").update("Hello, 世人!").digest("hex"),
    ),
    null,
  );
  assert.equal(
    audioAlignment({ ...asset, alignment: undefined }, textHash),
    null,
  );
  assert.equal(
    audioAlignment(
      { ...asset, alignment: [] } as unknown as AudioAsset,
      textHash,
    ),
    null,
  );
});

test("acoustic alignment keeps source/WAV binding and uses the media clock across gaps and seeks", () => {
  const acoustic: AudioAsset = {
    ...asset,
    alignment: { ...asset.alignment, method: "acoustic-forced-v1" },
  };
  const alignment = audioAlignment(acoustic, textHash);
  assert.deepEqual(alignment, acoustic.alignment);
  assert.equal(activeAudioToken(alignment!, 0.3), 0);
  assert.equal(activeAudioToken(alignment!, 1), -1);
  assert.equal(activeAudioToken(alignment!, 2), 2);
  assert.equal(activeAudioToken(alignment!, 0.3), 0);
  assert.equal(
    audioAlignment({ ...acoustic, sha256: "c".repeat(64) }, textHash),
    null,
  );
  assert.equal(audioAlignment(acoustic, "d".repeat(64)), null);
  assert.equal(
    audioAlignment(
      {
        ...acoustic,
        alignment: { ...acoustic.alignment!, method: "estimated" },
      } as unknown as AudioAsset,
      textHash,
    ),
    null,
  );
});

test("measured composition preserves mixed-script source coverage and clock gaps", () => {
  const composite = {
    ...asset,
    alignment: { ...asset.alignment, method: "measured-composite-v1" },
  } as unknown as AudioAsset;
  const alignment = audioAlignment(composite, textHash);
  assert.deepEqual(alignment, composite.alignment);
  assert.equal(activeAudioToken(alignment!, 1), -1);
  assert.equal(activeAudioToken(alignment!, 1.5), 1);
  assert.equal(
    audioAlignment({ ...composite, sha256: "c".repeat(64) }, textHash),
    null,
  );
});

test("alignment rejects malformed, overlapping, partial, nonfinite and out-of-duration token spans", () => {
  for (const method of [
    "native-duration-v1",
    "acoustic-forced-v1",
    "measured-composite-v1",
  ] as const)
    for (const tokens of [
      [],
      asset.alignment.tokens.slice(1),
      [
        { ...asset.alignment.tokens[0]!, startOffset: -1 },
        ...asset.alignment.tokens.slice(1),
      ],
      [
        { ...asset.alignment.tokens[0]!, endOffset: 8 },
        ...asset.alignment.tokens.slice(1),
      ],
      [
        { ...asset.alignment.tokens[0]!, startSeconds: NaN },
        ...asset.alignment.tokens.slice(1),
      ],
      [
        { ...asset.alignment.tokens[0]!, endSeconds: 4 },
        ...asset.alignment.tokens.slice(1),
      ],
      [
        { ...asset.alignment.tokens[0]!, endSeconds: 0.25 },
        ...asset.alignment.tokens.slice(1),
      ],
      [
        asset.alignment.tokens[0]!,
        { ...asset.alignment.tokens[1]!, startSeconds: 0.7 },
        asset.alignment.tokens[2]!,
      ],
    ])
      assert.equal(
        audioAlignment(
          { ...asset, alignment: { ...asset.alignment, method, tokens } },
          textHash,
        ),
        null,
      );
});

test("active token follows media seconds through seek, pause, speed and replay without a separate elapsed timer", () => {
  const alignment = audioAlignment(asset, textHash)!;
  for (const [seconds, expected] of [
    [0, -1],
    [0.25, 0],
    [0.79, 0],
    [0.8, -1],
    [1.5, 1],
    [2, 2],
    [3, -1],
    [0.3, 0],
    [1.35, 1],
    [1.35, 1],
    [0, -1],
    [0.4, 0],
  ] as const)
    assert.equal(activeAudioToken(alignment, seconds), expected);
  assert.equal(activeAudioToken(alignment, NaN), -1);
  assert.equal(activeAudioToken(alignment, -1), -1);
});

test("audio lookup refuses a content hash that differs from the requested WAV path", () => {
  assert.equal(
    findAudioSample(
      { schemaVersion: 1, assets: [{ ...asset, contentHash: "c".repeat(64) }] },
      text,
      "zh-CN",
    ),
    null,
  );
});
