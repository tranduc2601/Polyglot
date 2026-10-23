import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { setImmediate as turn } from "node:timers/promises";

class Track extends EventTarget {
  readyState = "live";
  enabled = true;
  muted = false;
  stops = 0;
  stop() {
    this.stops++;
  }
}

async function fixture(t: TestContext, resume: () => Promise<void> = async () => {}) {
  const module = await import("../apps/web/src/microphone-meter.js").catch(() => null);
  assert.equal(typeof module?.startMicrophoneMeter, "function", "Microphone needs a real sample meter using the existing capture");
  const track = new Track();
  const stream = { getAudioTracks: () => [track] } as unknown as MediaStream;
  let frame = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const contexts: Audio[] = [];
  const restore: (() => void)[] = [];
  class Node {
    disconnected = 0;
    connected: unknown[] = [];
    connect(node: unknown) { this.connected.push(node); }
    disconnect() { this.disconnected++; }
  }
  class Audio {
    state = "running";
    onstatechange: (() => void) | null = null;
    source = new Node();
    sample = 0;
    wave: number[] | null = null;
    closed = 0;
    input: MediaStream | undefined;
    analyser = Object.assign(new Node(), {
      fftSize: 0,
      getFloatTimeDomainData: (samples: Float32Array) => {
        for (let i = 0; i < samples.length; i++) samples[i] = this.wave ? this.wave[i % this.wave.length]! : this.sample;
      },
    });
    constructor() { contexts.push(this); }
    createMediaStreamSource(value: MediaStream) { this.input = value; return this.source; }
    createAnalyser() { return this.analyser; }
    resume() { return resume(); }
    async close() { this.closed++; this.state = "closed"; }
  }
  for (const [name, value] of Object.entries({
    AudioContext: Audio,
    requestAnimationFrame: (callback: FrameRequestCallback) => { frames.set(++frame, callback); return frame; },
    cancelAnimationFrame: (id: number) => frames.delete(id),
  })) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    restore.push(() => { if (prior) Object.defineProperty(globalThis, name, prior); else Reflect.deleteProperty(globalThis, name); });
  }
  const levels: (number | null)[] = [];
  const stop = module!.startMicrophoneMeter(stream, (value) => levels.push(value));
  t.after(() => { stop(); restore.forEach((work) => work()); });
  await turn();
  function tick() {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(0));
  }
  return { contexts, stream, track, levels, stop, frames, tick };
}

test("microphone meter measures silence and real nonzero PCM without capturing or playing sound", async (t) => {
  const f = await fixture(t);
  assert.equal(f.contexts.length, 1);
  const audio = f.contexts[0]!;
  assert.equal(audio.input, f.stream);
  assert.deepEqual(audio.source.connected, [audio.analyser]);
  assert.deepEqual(audio.analyser.connected, []);
  f.tick();
  assert.equal(f.levels.at(-1), 0);
  audio.sample = 0.25;
  f.tick();
  assert.equal(f.levels.at(-1), 0.25);
  audio.wave = [0, 0.5, 0, -0.5];
  f.tick();
  assert.ok(Math.abs(f.levels.at(-1)! - 0.3535533905932738) < 0.00001);
  f.track.enabled = false;
  f.tick();
  assert.equal(f.levels.at(-1), 0);
  f.track.enabled = true;
  f.track.muted = true;
  f.tick();
  assert.equal(f.levels.at(-1), 0);
});

test("meter cleanup cancels samples and releases audio graph without stopping borrowed capture", async (t) => {
  const f = await fixture(t);
  f.stop();
  f.stop();
  assert.equal(f.frames.size, 0);
  assert.equal(f.contexts[0]!.closed, 1);
  assert.equal(f.contexts[0]!.source.disconnected, 1);
  assert.equal(f.contexts[0]!.analyser.disconnected, 1);
  assert.equal(f.track.stops, 0);
  const count = f.levels.length;
  f.tick();
  f.track.dispatchEvent(new Event("ended"));
  assert.equal(f.levels.length, count);
});

test("ending the input track closes its meter and reports unavailable", async (t) => {
  const f = await fixture(t);
  f.track.readyState = "ended";
  f.track.dispatchEvent(new Event("ended"));
  assert.equal(f.frames.size, 0);
  assert.equal(f.contexts[0]!.closed, 1);
  assert.equal(f.levels.at(-1), null);
  assert.equal(f.track.stops, 0);
});

test("suspended audio context never displays fabricated live signal", async (t) => {
  const f = await fixture(t);
  f.contexts[0]!.sample = 0.5;
  f.contexts[0]!.state = "suspended";
  f.tick();
  assert.equal(f.levels.at(-1), null);
  f.contexts[0]!.state = "running";
  f.tick();
  assert.equal(f.levels.at(-1), 0.5);
});

test("cleanup while audio resume is pending cannot restart a disposed meter", async (t) => {
  let resumed!: () => void;
  const f = await fixture(t, () => new Promise<void>((resolve) => { resumed = resolve; }));
  f.stop();
  resumed();
  await turn();
  assert.equal(f.frames.size, 0);
  assert.equal(f.contexts[0]!.closed, 1);
  assert.equal(f.track.stops, 0);
});

test("audio resume rejection reports unavailable and releases graph", async (t) => {
  const f = await fixture(t, () => Promise.reject(new Error("blocked")));
  assert.equal(f.levels.at(-1), null);
  assert.equal(f.frames.size, 0);
  assert.equal(f.contexts[0]!.closed, 1);
  assert.equal(f.track.stops, 0);
});
