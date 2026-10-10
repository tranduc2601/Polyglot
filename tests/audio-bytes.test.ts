import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readVerifiedAudio } from "../apps/web/src/audio-data.js";

test("playback verifies actual downloaded bytes before using aligned timings", async () => {
  const bytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]);
  const expected = createHash("sha256").update(bytes).digest("hex");
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(bytes, { headers: { "content-type": "audio/wav" } });
    const blob = await readVerifiedAudio(
      "/audio/en/test.wav",
      expected,
      new AbortController().signal,
    );
    assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes);
    await assert.rejects(
      readVerifiedAudio(
        "/audio/en/test.wav",
        "a".repeat(64),
        new AbortController().signal,
      ),
      /integrity/,
    );
    globalThis.fetch = async () => new Response(null, { status: 404 });
    await assert.rejects(
      readVerifiedAudio(
        "/audio/en/test.wav",
        expected,
        new AbortController().signal,
      ),
      /unavailable/,
    );
    globalThis.fetch = async () =>
      new Response(bytes, { headers: { "content-length": "20971521" } });
    await assert.rejects(
      readVerifiedAudio(
        "/audio/en/test.wav",
        expected,
        new AbortController().signal,
      ),
      /limit/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
