import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type { AudioAsset } from "../packages/contracts/audio.js";

function sha256Hex(buf: Uint8Array | Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function makeResponse(body: Uint8Array | string, status = 200, contentType = "application/octet-stream"): Response {
  const bytes = typeof body === "string" ? Buffer.from(body, "utf8") : Buffer.from(body);
  return new Response(bytes, {
    status,
    headers: {
      "content-type": contentType,
      "content-length": String(bytes.byteLength),
    },
  });
}

function makeAsset(wavBytes: Uint8Array): AudioAsset {
  const hash = "1".repeat(64);
  return {
    id: "en-wiring-1",
    language: "en",
    text: "Hello world.",
    src: `/audio/en/${hash}.wav`,
    contentHash: hash,
    sha256: sha256Hex(wavBytes),
    durationSeconds: 1.2,
    sampleRate: 22050,
    channels: 1,
    source: "local-tts",
    voice: "piper-test",
    synthetic: true,
    reviewStatus: "pending",
  };
}

test("audio-codec wiring: uses verified Opus .ogg without fetching .wav", async () => {
  const codecMod = await import("../packages/contracts/audio-codec.js");
  const dataMod = await import("../apps/web/src/audio-data.js");

  const wavBytes = Buffer.from("RIFF_WAV_DATA_123456");
  const oggBytes = Buffer.from("OggS_OPUS_BYTES_123456");
  const asset = makeAsset(wavBytes);
  const oggSha = sha256Hex(oggBytes);

  const manifest = {
    schemaVersion: 2,
    variants: {
      [asset.src]: {
        sourceWavSha256: asset.sha256,
        opus: `/audio-compressed/en/${asset.contentHash}.ogg`,
        opusSha256: oggSha,
        opusPreSkipMs: 6.5,
      },
    },
  };

  const candidates = codecMod.selectOptimalAudioSources(asset, manifest.variants[asset.src], () => true);
  assert.equal(candidates[0]?.codec, "opus");
  assert.equal(candidates[0]?.sha256, oggSha);
  assert.equal(candidates[0]?.primingOffsetSeconds, 0.0065);

  const fetchedUrls: string[] = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (input: URL | RequestInfo) => {
    const url = String(input);
    fetchedUrls.push(url);
    if (url.endsWith(".ogg")) return makeResponse(oggBytes, 200, "audio/ogg");
    throw new Error(`Unexpected fetch: ${url}`);
  }) as typeof fetch;

  try {
    const res = await dataMod.readVerifiedAudioAsset(asset, manifest, new AbortController().signal, () => true);
    assert.equal(res.codec, "opus");
    assert.equal(res.src, `/audio-compressed/en/${asset.contentHash}.ogg`);
    assert.equal(res.primingOffsetSeconds, 0.0065);
    assert.deepEqual(fetchedUrls, [`/audio-compressed/en/${asset.contentHash}.ogg`]);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("audio-codec wiring: falls back to verified WAV on corrupt or 404 .ogg, or missing opusSha256", async () => {
  const dataMod = await import("../apps/web/src/audio-data.js");

  const wavBytes = Buffer.from("RIFF_WAV_FALLBACK_999");
  const oggBytes = Buffer.from("OggS_VALID_OPUS_999");
  const asset = makeAsset(wavBytes);
  const oggSha = sha256Hex(oggBytes);

  const origFetch = globalThis.fetch;

  try {
    // Case A: corrupted .ogg bytes fail SHA-256 and fall back to WAV
    const fetchedA: string[] = [];
    globalThis.fetch = (async (input: URL | RequestInfo) => {
      const url = String(input);
      fetchedA.push(url);
      if (url.endsWith(".ogg")) return makeResponse(Buffer.from("CORRUPTED_BYTES"), 200, "audio/ogg");
      if (url.endsWith(".wav")) return makeResponse(wavBytes, 200, "audio/wav");
      return makeResponse("", 404);
    }) as typeof fetch;

    const resCorrupt = await dataMod.readVerifiedAudioAsset(
      asset,
      {
        schemaVersion: 2,
        variants: {
          [asset.src]: {
            sourceWavSha256: asset.sha256,
            opus: `/audio-compressed/en/${asset.contentHash}.ogg`,
            opusSha256: oggSha,
          },
        },
      },
      new AbortController().signal,
      () => true,
    );
    assert.equal(resCorrupt.codec, "wav");
    assert.equal(resCorrupt.src, asset.src);
    assert.deepEqual(fetchedA, [`/audio-compressed/en/${asset.contentHash}.ogg`, asset.src]);

    // Case B: missing opusSha256 must skip Opus and NEVER verify .ogg against WAV sha256
    const fetchedB: string[] = [];
    globalThis.fetch = (async (input: URL | RequestInfo) => {
      const url = String(input);
      fetchedB.push(url);
      if (url.endsWith(".wav")) return makeResponse(wavBytes, 200, "audio/wav");
      return makeResponse(wavBytes, 200, "audio/ogg");
    }) as typeof fetch;

    const resMissingHash = await dataMod.readVerifiedAudioAsset(
      asset,
      {
        schemaVersion: 2,
        variants: {
          [asset.src]: {
            sourceWavSha256: asset.sha256,
            opus: `/audio-compressed/en/${asset.contentHash}.ogg`,
          },
        },
      },
      new AbortController().signal,
      () => true,
    );
    assert.equal(resMissingHash.codec, "wav");
    assert.deepEqual(fetchedB, [asset.src]);

    // Case C: stale sourceWavSha256 falls straight back to WAV
    const fetchedC: string[] = [];
    globalThis.fetch = (async (input: URL | RequestInfo) => {
      const url = String(input);
      fetchedC.push(url);
      return makeResponse(wavBytes, 200, "audio/wav");
    }) as typeof fetch;

    const resStale = await dataMod.readVerifiedAudioAsset(
      asset,
      {
        schemaVersion: 2,
        variants: {
          [asset.src]: {
            sourceWavSha256: "f".repeat(64),
            opus: `/audio-compressed/en/${asset.contentHash}.ogg`,
            opusSha256: oggSha,
          },
        },
      },
      new AbortController().signal,
      () => true,
    );
    assert.equal(resStale.codec, "wav");
    assert.deepEqual(fetchedC, [asset.src]);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("audio-codec wiring: loadCompressedAudioManifest handles 404 silently and supports cache reset", async () => {
  const dataMod = await import("../apps/web/src/audio-data.js");
  const origFetch = globalThis.fetch;

  try {
    dataMod.resetCompressedAudioManifestCacheForTests();
    globalThis.fetch = (async () => makeResponse("Not Found", 404)) as typeof fetch;
    const missing = await dataMod.loadCompressedAudioManifest();
    assert.equal(missing, null);

    dataMod.resetCompressedAudioManifestCacheForTests();
    globalThis.fetch = (async () =>
      makeResponse(JSON.stringify({ schemaVersion: 2, variants: { "/audio/en/x.wav": { opus: "/audio-compressed/en/x.ogg", opusSha256: "a".repeat(64) } } }), 200, "application/json")) as typeof fetch;
    const loaded = await dataMod.loadCompressedAudioManifest();
    assert.equal(loaded?.schemaVersion, 2);
    assert.equal(loaded?.variants["/audio/en/x.wav"]?.opus, "/audio-compressed/en/x.ogg");
  } finally {
    dataMod.resetCompressedAudioManifestCacheForTests();
    globalThis.fetch = origFetch;
  }
});
