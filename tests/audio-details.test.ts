import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as audioData from "../apps/web/src/audio-data.js";
import type { AudioAsset } from "../packages/contracts/audio.js";

const resolve = Reflect.get(audioData, "resolveAudioAsset") as (
  asset: AudioAsset,
  hash: string,
  signal: AbortSignal,
) => Promise<AudioAsset>;
const text = "Hello";
const textHash = createHash("sha256").update(text).digest("hex");
const detailed = {
  id: "test",
  language: "en",
  text,
  src: `/audio/en/${"a".repeat(64)}.wav`,
  contentHash: "a".repeat(64),
  sha256: "b".repeat(64),
  durationSeconds: 1,
  sampleRate: 22050,
  channels: 1,
  source: "local-tts",
  voice: "test",
  synthetic: true,
  reviewStatus: "pending",
  alignment: {
    schemaVersion: 1,
    method: "native-duration-v1",
    textSha256: textHash,
    wavSha256: "b".repeat(64),
    tokens: [
      { startOffset: 0, endOffset: 5, startSeconds: 0.1, endSeconds: 0.9 },
    ],
  },
};
function fixture(value = detailed) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const { alignment, ...summary } = detailed;
  return {
    bytes,
    asset: {
      ...summary,
      alignmentSrc: summary.src.replace(/\.wav$/, ".json"),
      alignmentSha256: createHash("sha256").update(bytes).digest("hex"),
    } as AudioAsset,
  };
}

test("per-sample details bind verified metadata to the exact published source, voice and WAV", async () => {
  const original = globalThis.fetch;
  try {
    const { asset, bytes } = fixture();
    globalThis.fetch = async (src, options) => {
      assert.equal(src, asset.alignmentSrc);
      assert.equal(options?.cache, "no-cache");
      return new Response(bytes);
    };
    const result = await resolve(asset, textHash, new AbortController().signal);
    assert.deepEqual(result.alignment, detailed.alignment);
    assert.equal(result.sha256, asset.sha256);
    globalThis.fetch = async () => {
      throw new Error("Inline timings must not fetch details");
    };
    assert.equal(
      await resolve(
        detailed as AudioAsset,
        textHash,
        new AbortController().signal,
      ),
      detailed,
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("metadata corruption or a validly hashed different source cannot change the selected WAV or timings", async () => {
  const original = globalThis.fetch;
  try {
    const base = fixture();
    globalThis.fetch = async () => new Response(new Uint8Array([123, 125]));
    await assert.rejects(
      resolve(base.asset, textHash, new AbortController().signal),
      /integrity/,
    );
    for (const override of [
      { text: "Other" },
      { voice: "other" },
      { sha256: "c".repeat(64) },
      { src: `/audio/en/${"c".repeat(64)}.wav` },
    ]) {
      const altered = fixture({ ...detailed, ...override });
      globalThis.fetch = async () => new Response(altered.bytes);
      await assert.rejects(
        resolve(altered.asset, textHash, new AbortController().signal),
        /metadata/,
      );
    }
    const changed = fixture({
      ...detailed,
      alignment: { ...detailed.alignment, textSha256: "c".repeat(64) },
    });
    globalThis.fetch = async () => new Response(changed.bytes);
    await assert.rejects(
      resolve(changed.asset, textHash, new AbortController().signal),
      /alignment/,
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("metadata reading has a byte limit, cancels oversized streams, and respects scope cancellation", async () => {
  const original = globalThis.fetch;
  try {
    const { asset } = fixture();
    let cancelled = false;
    globalThis.fetch = async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(new Uint8Array(1024 * 1024));
            c.enqueue(new Uint8Array(1));
          },
          cancel() {
            cancelled = true;
          },
        }),
      );
    await assert.rejects(
      resolve(asset, textHash, new AbortController().signal),
      /limit/,
    );
    assert.equal(cancelled, true);
    globalThis.fetch = async () =>
      new Response(new Uint8Array(1), {
        headers: { "content-length": "1048577" },
      });
    await assert.rejects(
      resolve(asset, textHash, new AbortController().signal),
      /limit/,
    );
    globalThis.fetch = async (_src, options) =>
      new Promise((_accept, reject) =>
        options!.signal!.addEventListener(
          "abort",
          () => reject(options!.signal!.reason),
          { once: true },
        ),
      );
    const controller = new AbortController();
    const pending = resolve(asset, textHash, controller.signal);
    controller.abort();
    await assert.rejects(pending, { name: "AbortError" });
  } finally {
    globalThis.fetch = original;
  }
});
