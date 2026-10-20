import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setImmediate as turn } from "node:timers/promises";
import {
  validMediaSignal,
  type MediaSignal,
} from "../packages/contracts/media-consent.js";

class Peer {
  channels: { label: string; options: RTCDataChannelInit; channel: Channel }[] =
    [];
  createDataChannel(label: string, options: RTCDataChannelInit) {
    const channel = new Channel();
    this.channels.push({ label, options, channel });
    return channel;
  }
  signalingState: RTCSignalingState = "stable";
  connectionState: RTCPeerConnectionState = "new";
  localDescription: RTCSessionDescriptionInit | null = null;
  remoteDescription: RTCSessionDescriptionInit | null = null;
  onnegotiationneeded: ((...args: never[]) => unknown) | null = null;
  onicecandidate:
    | ((event: {
        candidate: { toJSON: () => RTCIceCandidateInit } | null;
      }) => unknown)
    | null = null;
  ontrack: ((event: { track: MediaStreamTrack }) => unknown) | null = null;
  onconnectionstatechange: (() => unknown) | null = null;
  descriptions: { type: string; before: string }[] = [];
  ice: RTCIceCandidateInit[] = [];
  transceivers: {
    kind: string;
    direction: RTCRtpTransceiverDirection;
    sender: {
      track: MediaStreamTrack | null;
      replaceTrack: (track: MediaStreamTrack | null) => Promise<void>;
    };
  }[] = [];
  delayLocal: Promise<void> | null = null;
  delayRemote: Promise<void> | null = null;
  closed = 0;
  addTransceiver(kind: string) {
    const sender = {
      track: null as MediaStreamTrack | null,
      async replaceTrack(track: MediaStreamTrack | null) {
        this.track = track;
      },
    };
    const t = {
      kind,
      direction: "inactive" as RTCRtpTransceiverDirection,
      sender,
    };
    this.transceivers.push(t);
    return t;
  }
  async setLocalDescription() {
    await this.delayLocal;
    const type =
      this.signalingState === "have-remote-offer" ? "answer" : "offer";
    this.localDescription = { type, sdp: "v=0\r\ns=controlled-" + type };
    this.signalingState = type === "offer" ? "have-local-offer" : "stable";
  }
  async setRemoteDescription(data: RTCSessionDescriptionInit) {
    await this.delayRemote;
    this.descriptions.push({ type: data.type, before: this.signalingState });
    this.remoteDescription = data;
    this.signalingState =
      data.type === "offer" ? "have-remote-offer" : "stable";
  }
  async addIceCandidate(data: RTCIceCandidateInit) {
    assert.ok(
      this.remoteDescription,
      "Early ICE must wait for remote description",
    );
    this.ice.push(data);
  }
  close() {
    this.closed++;
    this.connectionState = "closed";
    this.signalingState = "closed";
  }
}
class Channel {
  readyState: RTCDataChannelState = "open";
  bufferedAmount = 0;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  sent: string[] = [];
  closed = 0;
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.closed++;
    this.readyState = "closed";
  }
}
class Track extends EventTarget {
  readyState: MediaStreamTrackState = "live";
  stops = 0;
  constructor(public kind: "audio" | "video") {
    super();
  }
  stop() {
    this.stops++;
    this.readyState = "ended";
  }
}
const load = () => import("../apps/web/src/room-peer.js").catch(() => null);
async function fixture(
  polite = false,
  send?: (signal: MediaSignal) => Promise<void>,
  onRecordingRevoke?: (requestId: string) => void,
) {
  const module = await load();
  assert.equal(
    typeof module?.createRoomPeer,
    "function",
    "Real optional calls need a native peer negotiation owner before UI can claim connectivity",
  );
  const pc = new Peer(),
    sent: MediaSignal[] = [],
    errors: Error[] = [],
    remote: MediaStreamTrack[][] = [];
  const own = randomUUID(),
    peer = randomUUID();
  const client = module!.createRoomPeer(
    {
      sessionEpoch: own,
      peerEpoch: peer,
      polite,
      onRecordingRevoke,
      send: async (s) => {
        sent.push(s);
        await send?.(s);
      },
      onRemoteTracks: (tracks) => remote.push(tracks),
      onState: () => {},
      onError: (error) => errors.push(error),
    },
    pc as unknown as RTCPeerConnection,
  );
  const signal = (
    kind: "offer" | "answer" | "candidate" = "offer",
  ): MediaSignal =>
    kind === "candidate"
      ? {
          requestId: randomUUID(),
          toSessionEpoch: own,
          kind,
          data: { candidate: "candidate:controlled" },
        }
      : {
          requestId: randomUUID(),
          toSessionEpoch: own,
          kind,
          data: { type: kind, sdp: "v=0\r\ns=remote-" + kind },
        };
  return { pc, client, sent, errors, remote, own, peer, signal };
}

test("native-shaped peer directions come from explicit live publishing and receive choices", async () => {
  const f = await fixture();
  assert.equal(f.pc.transceivers.length, 2);
  assert.ok(f.pc.transceivers.every((t) => t.direction === "inactive"));
  assert.equal(f.sent.length, 0);
  const audio = new Track("audio");
  await f.client.publish(
    { getTracks: () => [audio] } as unknown as MediaStream,
    { audio: false, video: true },
  );
  assert.equal(
    f.pc.transceivers.find((t) => t.kind === "audio")!.direction,
    "sendonly",
  );
  assert.equal(
    f.pc.transceivers.find((t) => t.kind === "video")!.direction,
    "recvonly",
  );
  await f.pc.onnegotiationneeded?.();
  assert.equal(f.sent[0]?.kind, "offer");
  assert.ok(validMediaSignal(f.sent[0]));
  assert.equal(f.sent[0]?.toSessionEpoch, f.peer);
  await f.client.publish(null, { audio: false, video: false });
  assert.ok(f.pc.transceivers.every((t) => t.direction === "inactive"));
  f.client.close();
  assert.equal(
    audio.stops,
    0,
    "Local tracks remain capture owner's responsibility",
  );
});

test("early ICE waits for the correct remote description and accepted offers get native answers", async () => {
  const f = await fixture(true);
  await f.client.receive({
    fromSessionEpoch: f.peer,
    signal: f.signal("candidate"),
  });
  assert.equal(f.pc.ice.length, 0);
  await f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() });
  assert.equal(f.pc.ice.length, 1);
  assert.equal(f.pc.descriptions[0]?.type, "offer");
  assert.equal(f.sent[0]?.kind, "answer");
  f.pc.onicecandidate?.({
    candidate: {
      toJSON: () => ({
        candidate: "candidate:outbound",
        sdpMid: "0",
        sdpMLineIndex: 0,
      }),
    },
  });
  await turn();
  assert.equal(f.sent.at(-1)?.kind, "candidate");
  assert.ok(f.sent.every(validMediaSignal));
  f.client.close();
});

test("impolite glare ignores colliding offer and ICE until the accepted answer", async () => {
  const f = await fixture(false);
  await f.pc.onnegotiationneeded?.();
  await f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() });
  assert.equal(f.pc.descriptions.length, 0);
  await f.client.receive({
    fromSessionEpoch: f.peer,
    signal: f.signal("candidate"),
  });
  assert.equal(f.pc.ice.length, 0);
  await f.client.receive({
    fromSessionEpoch: f.peer,
    signal: f.signal("answer"),
  });
  await f.client.receive({
    fromSessionEpoch: f.peer,
    signal: f.signal("candidate"),
  });
  assert.equal(f.pc.ice.length, 1);
  assert.equal(f.errors.length, 0);
  f.client.close();
});

test("polite glare delegates implicit rollback to native remote-description handling", async () => {
  const f = await fixture(true);
  await f.pc.onnegotiationneeded?.();
  await f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() });
  assert.deepEqual(f.pc.descriptions, [
    { type: "offer", before: "have-local-offer" },
  ]);
  assert.equal(f.sent.at(-1)?.kind, "answer");
  assert.equal(f.pc.signalingState, "stable");
  f.client.close();
});

test("foreign epoch and malformed signal never reach native connection", async () => {
  for (const wrong of ["sender", "target", "payload"]) {
    const f = await fixture();
    const signal = f.signal();
    const value =
      wrong === "target"
        ? { ...signal, toSessionEpoch: randomUUID() }
        : wrong === "payload"
          ? { ...signal, data: { type: "offer", sdp: "invalid" } }
          : signal;
    await assert.rejects(
      f.client.receive({
        fromSessionEpoch: wrong === "sender" ? randomUUID() : f.peer,
        signal: value,
      }),
    );
    assert.equal(f.pc.descriptions.length, 0);
    assert.equal(f.pc.closed, 1);
  }
});

test("close suppresses a late native offer result and clears remote tracks and callbacks", async () => {
  const f = await fixture();
  let release!: () => void;
  f.pc.delayLocal = new Promise<void>((r) => {
    release = r;
  });
  const pending = f.pc.onnegotiationneeded?.();
  const remote = new Track("video");
  f.pc.ontrack?.({ track: remote as unknown as MediaStreamTrack });
  f.client.close();
  release();
  await pending;
  assert.equal(f.sent.length, 0);
  assert.equal(remote.stops, 1);
  assert.equal(f.pc.onicecandidate, null);
  assert.equal(f.pc.ontrack, null);
  assert.equal(f.pc.closed, 1);
  await f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() });
  assert.equal(f.pc.descriptions.length, 0);
});

test("remote track projection follows explicit receive choices and handles native end", async () => {
  const f = await fixture(),
    video = new Track("video"),
    audio = new Track("audio");
  f.pc.ontrack?.({ track: video as unknown as MediaStreamTrack });
  f.pc.ontrack?.({ track: audio as unknown as MediaStreamTrack });
  assert.deepEqual(f.remote.at(-1), []);
  await f.client.publish(null, { audio: true, video: false });
  assert.deepEqual(f.remote.at(-1), [audio]);
  await f.client.publish(null, { audio: false, video: true });
  assert.deepEqual(f.remote.at(-1), [video]);
  video.readyState = "ended";
  video.dispatchEvent(new Event("ended"));
  assert.deepEqual(f.remote.at(-1), []);
  f.client.close();
  assert.equal(audio.stops, 1);
});

test("duplicate accepted signal is idempotent while reused request identity fails closed", async () => {
  const f = await fixture(true),
    signal = f.signal();
  await f.client.receive({ fromSessionEpoch: f.peer, signal });
  await f.client.receive({ fromSessionEpoch: f.peer, signal });
  assert.equal(f.pc.descriptions.length, 1);
  assert.equal(f.sent.length, 1);
  await assert.rejects(
    f.client.receive({
      fromSessionEpoch: f.peer,
      signal: { ...signal, data: { type: "offer", sdp: "v=0\r\ns=changed" } },
    }),
  );
  assert.equal(f.pc.closed, 1);
});

test("pending inbound queue is bounded while a native operation waits", async () => {
  const f = await fixture(true);
  let release!: () => void;
  f.pc.delayRemote = new Promise<void>((r) => {
    release = r;
  });
  const waiting = Array.from({ length: 32 }, () =>
    f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() }),
  );
  await assert.rejects(
    f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() }),
    /MEDIA_SIGNAL_LIMIT/,
  );
  assert.equal(f.pc.closed, 1);
  release();
  await Promise.allSettled(waiting);
  assert.equal(f.sent.length, 0);
});

test("outbound queue cannot grow indefinitely behind a stalled authenticated send", async () => {
  let release!: () => void;
  const held = new Promise<void>((r) => {
    release = r;
  });
  const f = await fixture(false, () => held);
  for (let i = 0; i < 33; i++)
    f.pc.onicecandidate?.({
      candidate: { toJSON: () => ({ candidate: "candidate:bounded-" + i }) },
    });
  assert.equal(f.pc.closed, 1);
  assert.equal(f.errors[0]?.message, "MEDIA_SIGNAL_LIMIT");
  release();
  await turn();
  assert.ok(f.sent.length <= 1);
});

test("connection lifetime signal quota cannot be refilled by draining queued ICE", async () => {
  const f = await fixture(true);
  await f.client.receive({ fromSessionEpoch: f.peer, signal: f.signal() });
  for (let i = 1; i < 128; i++)
    await f.client.receive({
      fromSessionEpoch: f.peer,
      signal: f.signal("candidate"),
    });
  await assert.rejects(
    f.client.receive({
      fromSessionEpoch: f.peer,
      signal: f.signal("candidate"),
    }),
    /MEDIA_SIGNAL_LIMIT/,
  );
  assert.equal(f.pc.closed, 1);
});

test("rapid publish changes coalesce into the latest snapshot behind one native replacement", async () => {
  const f = await fixture();
  let release!: () => void;
  const hold = new Promise<void>((r) => {
    release = r;
  });
  const sender = f.pc.transceivers.find((t) => t.kind === "audio")!.sender,
    replace = sender.replaceTrack.bind(sender);
  let calls = 0;
  sender.replaceTrack = async (track) => {
    if (++calls === 1) await hold;
    await replace(track);
  };
  const old = new Track("audio"),
    current = new Track("video");
  const one = f.client.publish(
    { getTracks: () => [old] } as unknown as MediaStream,
    { audio: true, video: false },
  );
  for (let i = 0; i < 100; i++)
    void f.client.publish(null, { audio: false, video: false });
  const last = f.client.publish(
    { getTracks: () => [current] } as unknown as MediaStream,
    { audio: false, video: true },
  );
  release();
  await Promise.all([one, last]);
  assert.equal(sender.track, null);
  assert.equal(
    f.pc.transceivers.find((t) => t.kind === "video")!.sender.track,
    current,
  );
  assert.equal(calls, 2);
  f.client.close();
});

test("send failure closes peer without returning private native error text", async () => {
  const f = await fixture(false, async () => {
    throw new Error("candidate-private-ip-secret");
  });
  await f.pc.onnegotiationneeded?.();
  assert.equal(f.pc.closed, 1);
  assert.equal(f.errors[0]?.message, "MEDIA_CONNECTION_FAILED");
});

test("remote track replacement retains at most one owned track per kind", async () => {
  const f = await fixture(),
    first = new Track("audio"),
    next = new Track("audio");
  await f.client.publish(null, { audio: true, video: false });
  f.pc.ontrack?.({ track: first as unknown as MediaStreamTrack });
  f.pc.ontrack?.({ track: next as unknown as MediaStreamTrack });
  assert.equal(
    first.stops,
    1,
    "Repeated remote track events cannot accumulate live owned tracks",
  );
  assert.deepEqual(f.remote.at(-1), [next]);
  f.client.close();
  assert.equal(next.stops, 1);
});

test("peer revoke control carries only exact scoped Stop and cannot grant recording", async () => {
  const stopped: string[] = [],
    f = await fixture(false, undefined, (id) => stopped.push(id)),
    requestId = randomUUID();
  assert.equal(
    typeof f.client.revokeRecording,
    "function",
    "Peer needs an immediate stop-only control independent of server polling",
  );
  assert.equal(f.pc.channels.length, 1);
  const { channel, options } = f.pc.channels[0]!;
  assert.deepEqual(options, {
    negotiated: true,
    id: 0,
    ordered: true,
    maxPacketLifeTime: 1000,
  });
  assert.equal(f.client.revokeRecording(requestId), true);
  assert.equal(channel.sent.length, 1);
  assert.deepEqual(JSON.parse(channel.sent[0]!), {
    type: "recording-revoke",
    requestId,
    fromSessionEpoch: f.own,
    toSessionEpoch: f.peer,
  });
  const wire = JSON.stringify({
    type: "recording-revoke",
    requestId,
    fromSessionEpoch: f.peer,
    toSessionEpoch: f.own,
  });
  channel.onmessage?.({ data: wire });
  channel.onmessage?.({ data: wire });
  assert.deepEqual(stopped, [requestId]);
  for (const data of [
    "broken",
    new ArrayBuffer(2),
    JSON.stringify({
      type: "recording-start",
      requestId,
      fromSessionEpoch: f.peer,
      toSessionEpoch: f.own,
    }),
    JSON.stringify({
      type: "recording-revoke",
      requestId: randomUUID(),
      fromSessionEpoch: randomUUID(),
      toSessionEpoch: f.own,
    }),
  ])
    channel.onmessage?.({ data });
  assert.deepEqual(stopped, [requestId]);
  assert.equal(f.pc.closed, 0);
  f.client.close();
  assert.equal(channel.closed, 1);
  assert.equal(channel.onmessage, null);
  assert.equal(f.client.revokeRecording(randomUUID()), false);
});

test("optional revoke channel failure falls back without disconnecting practice or accumulating unbounded controls", async () => {
  const received: string[] = [],
    f = await fixture(false, undefined, (id) => received.push(id)),
    channel = f.pc.channels[0]!.channel;
  channel.readyState = "connecting";
  assert.equal(f.client.revokeRecording(randomUUID()), false);
  channel.readyState = "open";
  assert.equal(f.client.revokeRecording("invalid"), false);
  for (let i = 0; i < 32; i++) {
    assert.equal(f.client.revokeRecording(randomUUID()), true);
    channel.onmessage?.({
      data: JSON.stringify({
        type: "recording-revoke",
        requestId: randomUUID(),
        fromSessionEpoch: f.peer,
        toSessionEpoch: f.own,
      }),
    });
  }
  assert.equal(f.client.revokeRecording(randomUUID()), false);
  channel.onmessage?.({
    data: JSON.stringify({
      type: "recording-revoke",
      requestId: randomUUID(),
      fromSessionEpoch: f.peer,
      toSessionEpoch: f.own,
    }),
  });
  assert.equal(received.length, 32);
  assert.equal(channel.sent.length, 32);
  assert.equal(f.pc.closed, 0);
  f.client.close();
});
