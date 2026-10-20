import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setImmediate as turn } from "node:timers/promises";
import {
  MEDIA_LIMITS,
  type RoomRecordingGrant,
  type CurrentRoomMedia,
} from "../packages/contracts/media-consent.js";

class Clock {
  time = 0;
  id = 0;
  tasks = new Map<number, { at: number; work: () => void }>();
  now = () => this.time;
  set = (work: () => void, ms: number) => {
    const id = ++this.id;
    this.tasks.set(id, { at: this.time + ms, work });
    return id;
  };
  clear = (id: unknown) => {
    this.tasks.delete(id as number);
  };
  advance(ms: number) {
    this.time += ms;
    for (const [id, t] of [...this.tasks])
      if (t.at <= this.time) {
        this.tasks.delete(id);
        t.work();
      }
  }
}
class Track extends EventTarget {
  readyState = "live";
  constructor(public kind: string) {
    super();
  }
  end() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}
class Recorder {
  state: RecordingState = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  started = 0;
  stopped = 0;
  start(timeslice: number) {
    assert.equal(timeslice, 250);
    this.state = "recording";
    this.started++;
  }
  stop() {
    this.state = "inactive";
    this.stopped++;
  }
  chunk(data = new Blob([new Uint8Array(128)], { type: this.mimeType })) {
    this.ondataavailable?.({ data });
  }
  finish() {
    this.onstop?.();
  }
}
const load = () => import("../apps/web/src/room-recorder.js").catch(() => null);
async function fixture() {
  const module = await load();
  assert.equal(
    typeof module?.createRoomRecorder,
    "function",
    "Recording requires an explicit authorized owner that cannot persist preview or stale bytes",
  );
  const clock = new Clock(),
    owner = randomUUID(),
    room = randomUUID(),
    requestId = randomUUID(),
    ea = randomUUID(),
    eb = randomUUID(),
    peer = randomUUID();
  let prepares = 0,
    releases = 0,
    authorizations = 0;
  const recorders: Recorder[] = [],
    errors: string[] = [],
    states: string[] = [];
  const track = new Track("audio"),
    stream = { getTracks: () => [track] } as unknown as MediaStream;
  const grant: RoomRecordingGrant = {
    roomId: room,
    requestId,
    requesterId: owner,
    kind: "audio",
    revision: 5,
    state: "recording",
    participants: [
      { userId: owner, sessionEpoch: ea, allowed: true },
      { userId: peer, sessionEpoch: eb, allowed: true },
    ],
    expiresAt: new Date(1790000000000 + 120000).toISOString(),
  };
  const current: CurrentRoomMedia = {
    roomId: room,
    ownerId: owner,
    state: "active",
    consentRevision: 5,
    participants: grant.participants.map((p) => ({
      userId: p.userId,
      sessionEpoch: p.sessionEpoch,
    })),
    serverTime: new Date(1790000000000).toISOString(),
  };
  const snapshot = () => ({
    grant: structuredClone(grant),
    current: {
      ...structuredClone(current),
      serverTime: new Date(1790000000000 + clock.time).toISOString(),
    },
    observedAt: clock.time,
    authorityUntil: clock.time + 15000,
  });
  const options = {
    ownerId: owner,
    roomId: room,
    clock,
    authorize: async () => {
      authorizations++;
      return snapshot();
    },
    prepare: async () => {
      prepares++;
      return {
        stream,
        release: () => {
          releases++;
        },
      };
    },
    recorder: (source: MediaStream, mimeType: string) => {
      assert.equal(source, stream);
      const recorder = new Recorder();
      recorder.mimeType = mimeType;
      recorders.push(recorder);
      return recorder as unknown as MediaRecorder;
    },
    supports: (mime: string) => mime === "audio/webm;codecs=opus",
    onState: (state: string) => states.push(state),
    onError: (error: Error) => errors.push(error.message),
  };
  const client = module!.createRoomRecorder(options);
  return {
    module: module!,
    client,
    options,
    clock,
    grant,
    current,
    snapshot,
    track,
    stream,
    recorders,
    errors,
    states,
    counts: () => ({ prepares, releases, authorizations }),
  };
}

test("recording is explicit authorized and only local Stop exposes owned pending bytes", async () => {
  const f = await fixture();
  assert.deepEqual(f.counts(), { prepares: 0, releases: 0, authorizations: 0 });
  assert.equal(f.client.pending(), null);
  await f.client.start();
  assert.equal(f.recorders[0]?.started, 1);
  assert.equal(f.counts().authorizations, 1);
  f.recorders[0]!.chunk();
  f.clock.advance(600);
  f.client.stop();
  assert.equal(f.counts().releases, 1);
  assert.equal(f.recorders[0]?.stopped, 1);
  f.recorders[0]!.finish();
  const clip = f.client.pending();
  assert.ok(clip);
  assert.equal(clip.owner, f.current.ownerId);
  assert.equal(clip.roomId, f.current.roomId);
  assert.equal(clip.requestId, f.grant.requestId);
  assert.equal(clip.consentRevision, 5);
  assert.equal(clip.blob.size, 128);
  assert.equal(clip.durationSeconds, 0.6);
  assert.equal(f.client.take(), clip);
  assert.equal(f.client.pending(), null);
  f.client.dispose();
});

test("preview approval wrong owner stale revision and wrong request state cannot construct recorder", async () => {
  for (const kind of ["approved", "owner", "revision", "expired"]) {
    const f = await fixture();
    if (kind === "approved") f.grant.state = "approved";
    if (kind === "owner") f.current.ownerId = randomUUID();
    if (kind === "revision") f.current.consentRevision++;
    if (kind === "expired") f.grant.expiresAt = f.current.serverTime;
    await f.client.start();
    assert.equal(f.counts().prepares, 0);
    assert.equal(f.recorders.length, 0);
    assert.equal(f.errors.at(-1), "MEDIA_CONSENT_ENDED");
    f.client.dispose();
  }
});

test("Stop while composing releases late stream without constructing a recorder", async () => {
  const f = await fixture();
  let resolve!: (v: { stream: MediaStream; release: () => void }) => void,
    release = 0;
  const client = f.module.createRoomRecorder({
    ...f.options,
    prepare: () =>
      new Promise((r) => {
        resolve = r;
      }),
  });
  const starting = client.start();
  await turn();
  client.stop();
  resolve({
    stream: f.stream,
    release: () => {
      release++;
    },
  });
  await starting;
  assert.equal(release, 1);
  assert.equal(f.recorders.length, 0);
  client.dispose();
});

test("dispose during authorization suppresses late result and cannot be revived", async () => {
  const f = await fixture();
  let resolve!: (v: ReturnType<typeof f.snapshot>) => void;
  const client = f.module.createRoomRecorder({
    ...f.options,
    authorize: () =>
      new Promise((r) => {
        resolve = r;
      }),
  });
  const pending = client.start();
  client.dispose();
  resolve(f.snapshot());
  await pending;
  await client.start();
  assert.equal(f.counts().prepares, 0);
  assert.equal(f.recorders.length, 0);
});

test("revocation discards unsaved bytes and old callbacks cannot restore a clip", async () => {
  const f = await fixture();
  await f.client.start();
  const recorder = f.recorders[0]!;
  recorder.chunk();
  const late = recorder.onstop;
  f.current.consentRevision++;
  f.client.refresh(f.snapshot());
  assert.equal(f.counts().releases, 1);
  recorder.finish();
  late?.();
  assert.equal(f.client.pending(), null);
  assert.equal(f.errors.at(-1), "MEDIA_CONSENT_ENDED");
  f.client.dispose();
});

test("lease deadline stops capture while a late refresh cannot revive a throttled recorder", async () => {
  const f = await fixture();
  await f.client.start();
  f.recorders[0]!.chunk();
  f.clock.time = 16000;
  f.client.refresh(f.snapshot());
  assert.equal(f.counts().releases, 1);
  assert.equal(f.recorders[0]?.stopped, 1);
  f.recorders[0]!.finish();
  assert.equal(f.client.pending(), null);
  f.client.dispose();
});

test("fresh current lease can renew recording only until fixed server duration cap", async () => {
  const f = await fixture();
  await f.client.start();
  f.recorders[0]!.chunk();
  for (let i = 0; i < 23; i++) {
    f.clock.advance(5000);
    f.client.refresh(f.snapshot());
  }
  f.clock.advance(5001);
  assert.equal(f.recorders[0]?.stopped, 1);
  assert.equal(f.counts().releases, 1);
  f.recorders[0]!.finish();
  assert.equal(
    f.client.pending(),
    null,
    "Automatic authority expiry discards unconfirmed bytes",
  );
  f.client.dispose();
});

test("oversized chunk is refused before retained blob memory exceeds room cap", async () => {
  const f = await fixture();
  await f.client.start();
  const recorder = f.recorders[0]!;
  recorder.chunk(
    new Blob([new Uint8Array(MEDIA_LIMITS.recordingBytes + 1)], {
      type: recorder.mimeType,
    }),
  );
  recorder.finish();
  assert.equal(f.client.pending(), null);
  assert.equal(f.errors.at(-1), "MEDIA_RECORDING_TOO_LARGE");
  assert.equal(f.counts().releases, 1);
  f.client.dispose();
});

test("track end native recorder failure and unsupported MIME release owned graph without saving", async () => {
  for (const mode of ["track", "error", "mime"]) {
    const f = await fixture();
    const client =
      mode === "mime"
        ? f.module.createRoomRecorder({ ...f.options, supports: () => false })
        : f.client;
    await client.start();
    if (mode === "track") f.track.end();
    if (mode === "error") f.recorders[0]!.onerror?.();
    assert.equal(client.pending(), null);
    assert.ok(f.errors.length);
    assert.equal(f.counts().releases, mode === "mime" ? 0 : 1);
    client.dispose();
  }
});

test("refresh cannot replace original participant epochs even with copied request and revision", async () => {
  const f = await fixture();
  await f.client.start();
  const replaced = f.snapshot();
  replaced.grant.participants[1]!.sessionEpoch = randomUUID();
  replaced.current.participants[1]!.sessionEpoch =
    replaced.grant.participants[1]!.sessionEpoch;
  f.client.refresh(replaced);
  assert.equal(
    f.counts().releases,
    1,
    "The original approved participants cannot be swapped by a later response",
  );
  assert.equal(f.recorders[0]?.stopped, 1);
  assert.equal(f.errors.at(-1), "MEDIA_CONSENT_ENDED");
  f.client.dispose();
});

test("composition arriving after lease expiry is released without recorder construction", async () => {
  const f = await fixture();
  let resolve!: (v: { stream: MediaStream; release: () => void }) => void,
    release = 0;
  const owner = f.module.createRoomRecorder({
    ...f.options,
    prepare: () =>
      new Promise((r) => {
        resolve = r;
      }),
  });
  const pending = owner.start();
  await turn();
  f.clock.time = 16000;
  resolve({
    stream: f.stream,
    release: () => {
      release++;
    },
  });
  await pending;
  assert.equal(release, 1);
  assert.equal(f.recorders.length, 0);
  assert.equal(f.errors.at(-1), "MEDIA_CONSENT_ENDED");
  owner.dispose();
});

test("concurrent Start and stale stopped callback cannot create another recorder or overwrite new bytes", async () => {
  const f = await fixture();
  await Promise.all([f.client.start(), f.client.start()]);
  assert.equal(f.recorders.length, 1);
  const old = f.recorders[0]!,
    late = old.onstop;
  old.chunk();
  f.clock.advance(500);
  f.client.stop();
  old.finish();
  assert.ok(f.client.take());
  await f.client.start();
  assert.equal(f.recorders.length, 2);
  f.recorders[1]!.chunk();
  late?.();
  assert.equal(f.client.pending(), null);
  f.clock.advance(500);
  f.client.stop();
  f.recorders[1]!.finish();
  assert.ok(f.client.pending());
  f.client.revoke();
  assert.equal(
    f.client.pending(),
    null,
    "Unsaved bytes stay discardable before explicit Save",
  );
  f.client.dispose();
});

test("pending composition is cancelled at lease deadline and stalled native Stop cannot retain bytes forever", async () => {
  const f = await fixture();
  let signal: AbortSignal | undefined,
    resolve!: (v: { stream: MediaStream; release: () => void }) => void,
    release = 0;
  const client = f.module.createRoomRecorder({
    ...f.options,
    prepare: (_kind, abort) => {
      signal = abort;
      return new Promise((r) => {
        resolve = r;
      });
    },
  });
  const pending = client.start();
  await turn();
  f.clock.advance(15001);
  assert.equal(
    signal?.aborted,
    true,
    "Composition must receive cancellation at authority expiry even before its promise resolves",
  );
  resolve({
    stream: f.stream,
    release: () => {
      release++;
    },
  });
  await pending;
  assert.equal(release, 1);
  client.dispose();
  const next = await fixture();
  await next.client.start();
  next.recorders[0]!.chunk();
  next.clock.advance(500);
  next.client.stop();
  next.clock.advance(2001);
  assert.equal(next.errors.at(-1), "MEDIA_RECORDING_FAILED");
  assert.equal(next.client.pending(), null);
  assert.equal(next.counts().releases, 1);
  next.client.dispose();
});
