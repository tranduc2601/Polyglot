import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as turn } from "node:timers/promises";

class Track extends EventTarget {
  readyState = "live";
  enabled = true;
  stops = 0;
  clones: Track[] = [];
  constructor(public kind: string) {
    super();
  }
  clone() {
    const next = new Track(this.kind);
    this.clones.push(next);
    return next;
  }
  stop() {
    this.readyState = "ended";
    this.stops++;
  }
  end() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}
class Stream {
  constructor(public tracks: Track[] = []) {}
  getTracks() {
    return this.tracks;
  }
  getAudioTracks() {
    return this.tracks.filter((t) => t.kind === "audio");
  }
  getVideoTracks() {
    return this.tracks.filter((t) => t.kind === "video");
  }
  addTrack(t: Track) {
    this.tracks.push(t);
  }
}
class Node {
  connections: unknown[] = [];
  disconnected = 0;
  gain = { value: 1 };
  connect(target: unknown) {
    this.connections.push(target);
    return target;
  }
  disconnect() {
    this.disconnected++;
  }
}
async function environment(
  work: (env: {
    contexts: {
      sources: { stream: Stream; node: Node }[];
      gains: Node[];
      destination: { stream: Stream };
      closed: number;
      state: string;
      onstatechange: (() => void) | null;
    }[];
    videos: {
      srcObject: Stream | null;
      muted: boolean;
      playsInline: boolean;
      paused: number;
    }[];
    canvases: {
      width: number;
      height: number;
      fps: number;
      draws: unknown[][];
    }[];
    setResume: (work: () => Promise<void>) => void;
    setPlay: (work: () => Promise<void>) => void;
  }) => Promise<void>,
) {
  const contexts: Audio[] = [],
    videos: Video[] = [],
    canvases: Canvas[] = [];
  let resume = async () => {},
    play = async () => {};
  class Audio {
    state = "running";
    sources: { stream: Stream; node: Node }[] = [];
    gains: Node[] = [];
    destination = { stream: new Stream([new Track("audio")]) };
    closed = 0;
    onstatechange: (() => void) | null = null;
    constructor() {
      contexts.push(this);
    }
    createMediaStreamDestination() {
      return this.destination;
    }
    createMediaStreamSource(stream: Stream) {
      const node = new Node();
      this.sources.push({ stream, node });
      return node;
    }
    createGain() {
      const gain = new Node();
      this.gains.push(gain);
      return gain;
    }
    resume() {
      return resume();
    }
    async close() {
      this.closed++;
      this.state = "closed";
    }
  }
  class Video {
    srcObject: Stream | null = null;
    muted = false;
    playsInline = false;
    videoWidth = 640;
    videoHeight = 360;
    readyState = 4;
    paused = 0;
    removed = 0;
    constructor() {
      videos.push(this);
    }
    play() {
      return play();
    }
    pause() {
      this.paused++;
    }
    remove() {
      this.removed++;
    }
    removeAttribute() {}
  }
  class Canvas {
    width = 0;
    height = 0;
    fps = 0;
    output = new Stream([new Track("video")]);
    draws: unknown[][] = [];
    context = {
      fillStyle: "",
      fillRect: (..._args: unknown[]) => {},
      drawImage: (...args: unknown[]) => {
        this.draws.push(args);
      },
    };
    constructor() {
      canvases.push(this);
    }
    getContext() {
      return this.context;
    }
    captureStream(fps: number) {
      this.fps = fps;
      return this.output;
    }
  }
  const originals = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries({
    AudioContext: Audio,
    MediaStream: Stream,
    document: {
      createElement: (tag: string) =>
        tag === "video"
          ? new Video()
          : tag === "canvas"
            ? new Canvas()
            : (() => {
                throw Error("Unexpected element");
              })(),
    },
  })) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      value,
      writable: true,
      configurable: true,
    });
  }
  try {
    await work({
      contexts,
      videos,
      canvases,
      setResume: (value) => {
        resume = value;
      },
      setPlay: (value) => {
        play = value;
      },
    });
  } finally {
    for (const [name, original] of originals) {
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}
const native = (stream: Stream) => stream as unknown as MediaStream;
const load = () =>
  import("../apps/web/src/room-recording-graph.js").catch(() => null);

test("room audio composition mixes two owned clones into one destination without playing to speakers", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.equal(
      typeof module?.prepareRoomRecordingGraph,
      "function",
      "Two-party recordings need a bounded native mixing graph, not a recorder choosing only one track",
    );
    const a = new Track("audio"),
      b = new Track("audio");
    const graph = await module!.prepareRoomRecordingGraph(
      "audio",
      [native(new Stream([a])), native(new Stream([b]))],
      new AbortController().signal,
    );
    assert.equal(graph.stream.getTracks().length, 1);
    assert.equal(graph.stream.getTracks()[0]!.kind, "audio");
    assert.equal(e.contexts.length, 1);
    assert.equal(e.contexts[0]!.sources.length, 2);
    assert.ok(e.contexts[0]!.gains.every((g) => g.gain.value === 0.5));
    assert.ok(
      e.contexts[0]!.gains.every(
        (g) => g.connections[0] === e.contexts[0]!.destination,
      ),
    );
    graph.release();
    graph.release();
    assert.equal(a.stops, 0);
    assert.equal(b.stops, 0);
    assert.equal(a.clones[0]?.stops, 1);
    assert.equal(b.clones[0]?.stops, 1);
    assert.equal(e.contexts[0]!.closed, 1);
    assert.ok(graph.stream.getTracks().every((t) => t.readyState === "ended"));
  });
});

test("video composition draws both sources into one bounded canvas plus one mixed audio track", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.ok(module);
    const av = new Track("video"),
      aa = new Track("audio"),
      bv = new Track("video"),
      ba = new Track("audio");
    const graph = await module.prepareRoomRecordingGraph(
      "video",
      [native(new Stream([aa, av])), native(new Stream([ba, bv]))],
      new AbortController().signal,
    );
    assert.deepEqual(
      graph.stream
        .getTracks()
        .map((t) => t.kind)
        .sort(),
      ["audio", "video"],
    );
    assert.equal(e.canvases[0]?.width, 1280);
    assert.equal(e.canvases[0]?.height, 720);
    assert.equal(e.canvases[0]?.fps, 20);
    assert.equal(e.videos.length, 2);
    assert.ok(e.videos.every((v) => v.muted && v.playsInline));
    assert.equal(e.canvases[0]!.draws.length, 2);
    const count = e.canvases[0]!.draws.length;
    graph.release();
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(e.canvases[0]!.draws.length, count);
    assert.ok(e.videos.every((v) => v.srcObject === null && v.paused === 1));
    assert.equal(av.stops, 0);
    assert.equal(bv.stops, 0);
    assert.ok([aa, av, ba, bv].every((t) => t.clones[0]?.stops === 1));
  });
});

test("video-only composition does not allocate an audio context and audio-only never opens video elements", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.ok(module);
    const video = new Track("video");
    const graph = await module.prepareRoomRecordingGraph(
      "video",
      [native(new Stream([video]))],
      new AbortController().signal,
    );
    assert.equal(e.contexts.length, 0);
    assert.equal(graph.stream.getTracks().length, 1);
    graph.release();
    const audio = new Track("audio"),
      otherVideo = new Track("video");
    const clips = await module.prepareRoomRecordingGraph(
      "audio",
      [native(new Stream([audio, otherVideo]))],
      new AbortController().signal,
    );
    assert.equal(otherVideo.clones.length, 0);
    assert.equal(e.videos.length, 1);
    clips.release();
  });
});

test("abort during native audio resume releases partial graph and refuses late completion", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.ok(module);
    let resume!: () => void;
    e.setResume(
      () =>
        new Promise((r) => {
          resume = r;
        }),
    );
    const track = new Track("audio"),
      controller = new AbortController();
    const pending = module.prepareRoomRecordingGraph(
      "audio",
      [native(new Stream([track]))],
      controller.signal,
    );
    await turn();
    controller.abort();
    await assert.rejects(pending);
    resume();
    await turn();
    assert.equal(track.stops, 0);
    assert.equal(track.clones[0]?.stops, 1);
    assert.equal(e.contexts[0]?.closed, 1);
  });
});

test("native play failure and input track end release all owned graph resources", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.ok(module);
    e.setPlay(async () => {
      throw Error("private device failure");
    });
    const failed = new Track("video");
    await assert.rejects(
      module.prepareRoomRecordingGraph(
        "video",
        [native(new Stream([failed]))],
        new AbortController().signal,
      ),
      /MEDIA_RECORDING_UNAVAILABLE/,
    );
    assert.equal(failed.clones[0]?.stops, 1);
    assert.ok(e.videos.every((v) => v.srcObject === null));
    e.setPlay(async () => {});
    const audio = new Track("audio");
    const graph = await module.prepareRoomRecordingGraph(
      "audio",
      [native(new Stream([audio]))],
      new AbortController().signal,
    );
    audio.clones[0]!.end();
    assert.ok(graph.stream.getTracks().every((t) => t.readyState === "ended"));
    assert.equal(audio.stops, 0);
    graph.release();
  });
});

test("missing chosen media extra participants and already-aborted preparation allocate nothing", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.ok(module);
    const controller = new AbortController();
    controller.abort();
    const track = new Track("audio"),
      stream = native(new Stream([track]));
    await assert.rejects(
      module.prepareRoomRecordingGraph("audio", [stream], controller.signal),
    );
    await assert.rejects(
      module.prepareRoomRecordingGraph(
        "audio",
        [stream, stream, stream],
        new AbortController().signal,
      ),
    );
    await assert.rejects(
      module.prepareRoomRecordingGraph(
        "audio",
        [native(new Stream([new Track("video")]))],
        new AbortController().signal,
      ),
    );
    assert.equal(e.contexts.length, 0);
    assert.equal(e.canvases.length, 0);
    assert.equal(track.clones.length, 0);
  });
});

test("interrupted native audio context ends composed output instead of silently recording no audio", async () => {
  await environment(async (e) => {
    const module = await load();
    assert.ok(module);
    const track = new Track("audio");
    const graph = await module.prepareRoomRecordingGraph(
      "audio",
      [native(new Stream([track]))],
      new AbortController().signal,
    );
    e.contexts[0]!.state = "suspended";
    e.contexts[0]!.onstatechange?.();
    assert.ok(graph.stream.getTracks().every((t) => t.readyState === "ended"));
    assert.equal(track.stops, 0);
    assert.equal(e.contexts[0]!.closed, 1);
    graph.release();
  });
});
