import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { captionWav, startCaptionAudio } from "../apps/web/src/caption-audio.js";

test("canceling while the worklet module loads closes the caption context immediately", async () => {
  const original = globalThis.AudioContext;
  let closeCount = 0, release!: () => void;
  globalThis.AudioContext = class {
    audioWorklet = { addModule: () => new Promise<void>((done) => { release = done; }) };
    close() { closeCount++; return Promise.resolve(); }
  } as unknown as typeof AudioContext;
  const controller = new AbortController();
  const task = (startCaptionAudio as Function)({ getAudioTracks: () => [] }, () => {}, controller.signal);
  try {
    controller.abort();
    assert.equal(closeCount, 1, "initializing audio must not survive leaving/revoking");
  } finally {
    release(); await task.catch(() => {});
    globalThis.AudioContext = original;
  }
});

test("caption PCM encoder resamples to bounded canonical mono16k and clips safely", () => {
  for (const rate of [16000, 48000]) {
    const samples = new Float32Array(rate * 4).fill(.25);
    samples[0] = 2; samples[3 * rate / 16000] = -2;
    const bytes = Buffer.from(captionWav(samples, rate), "base64");
    assert.equal(bytes.length, 128044);
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.readUInt32LE(4), bytes.length - 8);
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt32LE(24), 16000);
    assert.equal(bytes.readUInt16LE(34), 16);
    assert.equal(bytes.readInt16LE(44), 32767);
    assert.equal(bytes.readInt16LE(50), -32767);
    assert.equal(bytes.readInt16LE(200), 8191);
  }
  assert.throws(() => captionWav(new Float32Array(16000 * 7), 16000));
  assert.throws(() => captionWav(new Float32Array(20), 16000));
});

test("caption worklet emits bounded mono segments, ignores silence and honors actual sample rate", () => {
  const source = readFileSync("apps/web/src/caption-processor.js", "utf8");
  for (const rate of [16000, 48000]) {
    const messages: Float32Array[] = [];
    let Processor: any;
    vm.runInNewContext(source, {
      sampleRate: rate, Float32Array,
      AudioWorkletProcessor: class { port = { postMessage: (value: Float32Array) => messages.push(value) }; },
      registerProcessor: (_: string, value: any) => { Processor = value; },
    });
    const processor = new Processor();
    for (let i = 0; i < rate * 4 / 128; i++) processor.process([[new Float32Array(128)]]);
    assert.equal(messages.length, 0, "silence must never become invented words");
    for (let i = 0; i < Math.ceil(rate * 4 / 128); i++) {
      processor.process([[new Float32Array(128).fill(.1), new Float32Array(128).fill(.3)]]);
    }
    assert.equal(messages.length, 1);
    assert.equal(messages[0]!.length, rate * 4);
    assert.ok(Math.abs(messages[0]![rate]!- .2) < .00001, "both input channels are mixed");
    assert.equal(processor.buffer.length, rate * 4, "working memory must remain fixed");
  }
});
