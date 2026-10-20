import test from "node:test";
import assert from "node:assert/strict";

class Track extends EventTarget {
  readyState: "live" | "ended" = "live";
  enabled = true;
  stops = 0;
  constructor(public kind: "video" | "audio") {
    super();
  }
  stop() {
    this.stops++;
    this.readyState = "ended";
  }
  end() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}
const stream = (...tracks: Track[]) =>
  ({
    getTracks: () => tracks,
    getVideoTracks: () => tracks.filter((t) => t.kind === "video"),
    getAudioTracks: () => tracks.filter((t) => t.kind === "audio"),
  }) as unknown as MediaStream;
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (reason: Error) => void;
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
const load = () => import("../apps/web/src/room-capture.js").catch(() => null);

test("room capture stays off until explicit choice and releases live owned devices on Stop", async () => {
  const module = await load();
  assert.equal(
    typeof module?.createRoomCapture,
    "function",
    "Room preview needs a native capture owner that cannot leak delayed permission streams",
  );
  const requested: MediaStreamConstraints[] = [];
  const video = new Track("video"),
    audio = new Track("audio"),
    source = stream(video, audio);
  const owner = module!.createRoomCapture(
    () => {},
    async (constraints) => {
      requested.push(constraints);
      return source;
    },
  );
  assert.deepEqual(owner.snapshot(), {
    stream: null,
    camera: false,
    microphone: false,
    pending: false,
  });
  assert.equal(requested.length, 0);
  assert.equal(await owner.choose({ camera: true, microphone: true }), source);
  assert.equal(requested.length, 1);
  assert.equal(requested[0]!.audio, true);
  assert.equal(typeof requested[0]!.video, "object");
  assert.deepEqual(owner.snapshot(), {
    stream: source,
    camera: true,
    microphone: true,
    pending: false,
  });
  owner.stop();
  owner.stop();
  assert.equal(video.stops, 1);
  assert.equal(audio.stops, 1);
  assert.equal(owner.snapshot().stream, null);
  await owner.choose({ camera: false, microphone: false });
  assert.equal(requested.length, 1, "Choosing text-only cannot open devices");
  owner.dispose();
});

test("Stop and dispose discard delayed permission results before publication", async () => {
  const module = await load();
  assert.ok(module);
  for (const cancel of ["stop", "dispose"] as const) {
    const permission = deferred<MediaStream>(),
      video = new Track("video"),
      updates: unknown[] = [];
    let calls = 0;
    const owner = module.createRoomCapture(
      (value) => updates.push(value.stream),
      () => {
        calls++;
        return permission.promise;
      },
    );
    const pending = owner.choose({ camera: true, microphone: false });
    assert.equal(owner.snapshot().pending, true);
    owner[cancel]();
    permission.resolve(stream(video));
    assert.equal(await pending, null);
    assert.equal(video.stops, 1);
    assert.equal(owner.snapshot().stream, null);
    assert.equal(updates.some(Boolean), false);
    if (cancel === "dispose") {
      assert.equal(
        await owner.choose({ camera: true, microphone: false }),
        null,
      );
      assert.equal(calls, 1);
    }
    owner.dispose();
  }
});

test("a newer explicit device choice wins a reversed permission race and survives an older error", async () => {
  const module = await load();
  assert.ok(module);
  for (const lateError of [false, true]) {
    const first = deferred<MediaStream>(),
      second = deferred<MediaStream>(),
      oldTrack = new Track("video"),
      newTrack = new Track("audio"),
      fresh = stream(newTrack);
    let calls = 0;
    const owner = module.createRoomCapture(
      () => {},
      () => (++calls === 1 ? first.promise : second.promise),
    );
    const old = owner.choose({ camera: true, microphone: false }),
      current = owner.choose({ camera: false, microphone: true });
    second.resolve(fresh);
    assert.equal(await current, fresh);
    if (lateError) first.reject(new Error("late denied"));
    else first.resolve(stream(oldTrack));
    assert.equal(await old, null);
    assert.equal(owner.snapshot().stream, fresh);
    assert.equal(newTrack.stops, 0);
    assert.equal(oldTrack.stops, lateError ? 0 : 1);
    owner.dispose();
    assert.equal(newTrack.stops, 1);
  }
});

test("active permission denial is recoverable only by a new explicit choice", async () => {
  const module = await load();
  assert.ok(module);
  let calls = 0;
  const track = new Track("audio");
  const denied = new Error("permission denied");
  const owner = module.createRoomCapture(
    () => {},
    async () => {
      if (++calls === 1) throw denied;
      return stream(track);
    },
  );
  await assert.rejects(
    owner.choose({ camera: false, microphone: true }),
    (e) => e === denied,
  );
  assert.equal(owner.snapshot().pending, false);
  assert.equal(owner.snapshot().microphone, false);
  assert.equal(calls, 1);
  await owner.choose({ camera: false, microphone: true });
  assert.equal(owner.snapshot().microphone, true);
  owner.dispose();
});

test("native track end stops the remaining device and invalidates the preview", async () => {
  const module = await load();
  assert.ok(module);
  const video = new Track("video"),
    audio = new Track("audio"),
    owner = module.createRoomCapture(
      () => {},
      async () => stream(video, audio),
    );
  await owner.choose({ camera: true, microphone: true });
  video.end();
  assert.equal(audio.stops, 1);
  assert.equal(owner.snapshot().stream, null);
  assert.equal(owner.snapshot().camera, false);
  owner.dispose();
  assert.equal(audio.stops, 1);
});

test("replacement stops old tracks first and malformed or unrequested device results fail closed", async () => {
  const module = await load();
  assert.ok(module);
  const oldTrack = new Track("video"),
    second = deferred<MediaStream>();
  let calls = 0;
  const owner = module.createRoomCapture(
    () => {},
    () => (++calls === 1 ? Promise.resolve(stream(oldTrack)) : second.promise),
  );
  await owner.choose({ camera: true, microphone: false });
  const replacing = owner.choose({ camera: false, microphone: true });
  assert.equal(oldTrack.stops, 1);
  assert.equal(owner.snapshot().stream, null);
  const extraVideo = new Track("video"),
    audio = new Track("audio");
  second.resolve(stream(extraVideo, audio));
  await assert.rejects(replacing, /MEDIA_CAPTURE_INCOMPLETE/);
  assert.equal(extraVideo.stops, 1);
  assert.equal(audio.stops, 1);
  assert.equal(owner.snapshot().stream, null);
  await assert.rejects(
    owner.choose({ camera: "true" as unknown as boolean, microphone: false }),
    /INVALID_INPUT/,
  );
  assert.equal(calls, 2);
  owner.dispose();
});
