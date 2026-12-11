import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHybridSpeakingProvider } from "../apps/tutor/hybrid-speaking-provider.js";

function makeWav(seconds = 1): string {
  const b = Buffer.alloc(44 + Math.round(seconds * 32000));
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  return b.toString("base64");
}

test("local-speech.ts preserves sherpa-onnx SHA-256 verification and never uses ggml-base.bin", () => {
  const source = readFileSync(resolve("apps/tutor/local-speech.ts"), "utf8");
  assert.ok(source.includes("sherpa-onnx-whisper-base/base-encoder.int8.onnx"));
  assert.ok(source.includes("0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11"));
  assert.ok(source.includes("silero_vad.onnx"));
  assert.equal(source.includes("ggml-base.bin"), false);
});

test("hybrid speaking routes Local -> Groq Whisper -> Cloudflare Workers AI -> AppError(503 SPEECH_UNCERTAIN)", async () => {
  const wav = makeWav(1);

  // 1. Local available -> 0 remote fetches
  let cloudCalls = 0;
  const localFirst = createHybridSpeakingProvider({
    localProvider: async () => ({
      transcript: "Hello world.",
      engine: "sherpa-onnx",
      durationSeconds: 1,
    }),
    groqApiKey: "gsk_123",
    cfAccountId: "cfacct",
    cfApiToken: "cftoken",
    fetchFn: async () => {
      cloudCalls++;
      return new Response("should not call", { status: 500 });
    },
  });
  const localRes = await localFirst({ wav, language: "en", signal: AbortSignal.timeout(5000) });
  assert.equal(localRes.transcript, "Hello world.");
  assert.equal(cloudCalls, 0);

  // 2. No local -> Groq 429 -> Cloudflare Workers AI succeeds
  const urls: string[] = [];
  const cloudFallback = createHybridSpeakingProvider({
    localProvider: undefined,
    groqApiKey: "gsk_123",
    groqModel: "whisper-large-v3-turbo",
    cfAccountId: "cfacct",
    cfApiToken: "cftoken",
    fetchFn: async (input) => {
      const u = typeof input === "string" ? input : input.toString();
      urls.push(u);
      if (u.startsWith("https://api.groq.com")) {
        return new Response(JSON.stringify({ error: "rate limited" }), { status: 429 });
      }
      if (u.startsWith("https://api.cloudflare.com")) {
        return new Response(JSON.stringify({ result: { text: "Cloudflare transcript." } }), {
          status: 200,
        });
      }
      return new Response("unexpected", { status: 404 });
    },
  });
  const cfRes = await cloudFallback({ wav, language: "en", signal: AbortSignal.timeout(5000) });
  assert.equal(cfRes.transcript, "Cloudflare transcript.");
  assert.equal(urls.length, 2);
  assert.ok(urls[0]!.startsWith("https://api.groq.com/openai/v1/audio/transcriptions"));
  assert.ok(urls[1]!.startsWith("https://api.cloudflare.com/client/v4/accounts/cfacct/ai/v1/audio/transcriptions"));

  // 3. Both Groq & Cloudflare fail -> AppError(503, SPEECH_UNCERTAIN)
  const bothDown = createHybridSpeakingProvider({
    localProvider: undefined,
    groqApiKey: "gsk_123",
    cfAccountId: "cfacct",
    cfApiToken: "cftoken",
    fetchFn: async () => new Response("down", { status: 503 }),
  });
  await assert.rejects(
    bothDown({ wav, language: "en", signal: AbortSignal.timeout(5000) }),
    (err: unknown) =>
      Boolean(
        err &&
          typeof err === "object" &&
          "status" in err &&
          err.status === 503 &&
          "code" in err &&
          err.code === "SPEECH_UNCERTAIN",
      ),
  );
});
