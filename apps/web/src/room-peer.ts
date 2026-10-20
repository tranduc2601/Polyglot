import {
  MEDIA_LIMITS,
  validMediaSignal,
  recordingRevokeMessage,
  parseRecordingRevoke,
  type MediaSignal,
} from "../../../packages/contracts/media-consent.js";

type Options = {
  sessionEpoch: string;
  peerEpoch: string;
  polite: boolean;
  configuration?: RTCConfiguration;
  send: (signal: MediaSignal) => Promise<void>;
  onRemoteTracks: (tracks: MediaStreamTrack[]) => void;
  onState: (state: RTCPeerConnectionState) => void;
  onError: (error: Error) => void;
  onRecordingRevoke?: (requestId: string) => void;
};
type Publish = { stream: MediaStream | null; audio: boolean; video: boolean };
export function createRoomPeer(
  options: Options,
  pc = new RTCPeerConnection(options.configuration),
) {
  let closed = false,
    makingOffer = false,
    ignoreOffer = false,
    settingAnswer = false;
  let sending = Promise.resolve(),
    receiving = Promise.resolve(),
    sendCount = 0,
    receiveCount = 0;
  let desired: Publish = { stream: null, audio: false, video: false },
    publishing: Promise<void> | null = null;
  const early: RTCIceCandidateInit[] = [],
    remote = new Set<MediaStreamTrack>(),
    received = new Map<string, string>();
  const audio = pc.addTransceiver("audio", { direction: "inactive" }),
    video = pc.addTransceiver("video", { direction: "inactive" });
  let control: RTCDataChannel | null = null,
    controlSent = 0,
    controlReceived = 0;
  const revoked = new Set<string>();
  if (options.onRecordingRevoke)
    try {
      control = pc.createDataChannel("room-recording-control", {
        negotiated: true,
        id: 0,
        ordered: true,
        maxPacketLifeTime: 1000,
      });
      control.onmessage = (event) => {
        if (
          closed ||
          controlReceived >= MEDIA_LIMITS.recordingControlsPerConnection
        )
          return;
        controlReceived++;
        const requestId = parseRecordingRevoke(
          event.data,
          options.sessionEpoch,
          options.peerEpoch,
        );
        if (!requestId || revoked.has(requestId)) return;
        revoked.add(requestId);
        options.onRecordingRevoke?.(requestId);
      };
    } catch {
      control = null;
    }
  function revokeRecording(requestId: string) {
    const wire = recordingRevokeMessage(
      requestId,
      options.sessionEpoch,
      options.peerEpoch,
    );
    if (
      closed ||
      !wire ||
      !control ||
      control.readyState !== "open" ||
      controlSent >= MEDIA_LIMITS.recordingControlsPerConnection ||
      control.bufferedAmount >
        MEDIA_LIMITS.recordingControlBytes *
          MEDIA_LIMITS.recordingControlsPerConnection
    )
      return false;
    try {
      control.send(wire);
      controlSent++;
      return true;
    } catch {
      return false;
    }
  }
  function project() {
    if (!closed)
      options.onRemoteTracks(
        [...remote].filter(
          (track) =>
            track.readyState === "live" &&
            (track.kind === "audio" ? desired.audio : desired.video),
        ),
      );
  }
  function ended(event: Event) {
    remote.delete(event.target as MediaStreamTrack);
    project();
  }
  function close() {
    if (closed) return;
    closed = true;
    early.length = 0;
    received.clear();
    revoked.clear();
    if (control) {
      control.onmessage = null;
      control.close();
      control = null;
    }
    pc.onnegotiationneeded = null;
    pc.onicecandidate = null;
    pc.ontrack = null;
    pc.onconnectionstatechange = null;
    for (const track of remote) {
      track.removeEventListener("ended", ended);
      if (track.readyState !== "ended") track.stop();
    }
    remote.clear();
    pc.close();
    options.onRemoteTracks([]);
    options.onState("closed");
  }
  function fail(code = "MEDIA_CONNECTION_FAILED"): Error {
    const error = new Error(code);
    if (!closed) {
      close();
      options.onError(error);
    }
    return error;
  }
  function send(signal: MediaSignal): Promise<void> {
    if (closed) return Promise.resolve();
    if (!validMediaSignal(signal))
      return Promise.reject(fail("MEDIA_SIGNAL_INVALID"));
    if (sendCount >= 32) return Promise.reject(fail("MEDIA_SIGNAL_LIMIT"));
    sendCount++;
    const task = sending
      .then(async () => {
        if (!closed) await options.send(signal);
      })
      .catch(() => {
        throw fail();
      })
      .finally(() => {
        sendCount--;
      });
    sending = task.catch(() => {});
    return task;
  }
  async function description() {
    if (closed) return;
    const data = pc.localDescription;
    if (!data || (data.type !== "offer" && data.type !== "answer") || !data.sdp)
      throw fail("MEDIA_SIGNAL_INVALID");
    await send({
      requestId: crypto.randomUUID(),
      toSessionEpoch: options.peerEpoch,
      kind: data.type,
      data: { type: data.type, sdp: data.sdp },
    });
  }
  pc.onnegotiationneeded = async () => {
    if (closed || makingOffer) return;
    try {
      makingOffer = true;
      await pc.setLocalDescription();
      if (!closed) await description();
    } catch {
      fail();
    } finally {
      makingOffer = false;
    }
  };
  pc.onicecandidate = (event) => {
    if (closed || !event.candidate) return;
    const data = event.candidate.toJSON();
    void send({
      requestId: crypto.randomUUID(),
      toSessionEpoch: options.peerEpoch,
      kind: "candidate",
      data: {
        candidate: data.candidate ?? "",
        sdpMid: data.sdpMid ?? null,
        sdpMLineIndex: data.sdpMLineIndex ?? null,
        usernameFragment: data.usernameFragment ?? null,
      },
    }).catch(() => {});
  };
  pc.ontrack = (event) => {
    if (closed) {
      event.track.stop();
      return;
    }
    for (const previous of remote) {
      if (previous !== event.track && previous.kind === event.track.kind) {
        previous.removeEventListener("ended", ended);
        previous.stop();
        remote.delete(previous);
      }
    }
    remote.add(event.track);
    event.track.addEventListener("ended", ended);
    project();
  };
  pc.onconnectionstatechange = () => {
    if (!closed) {
      if (pc.connectionState === "failed") fail();
      else options.onState(pc.connectionState);
    }
  };
  async function accept(signal: MediaSignal) {
    if (closed) return;
    if (signal.kind === "candidate") {
      if (ignoreOffer) return;
      if (!pc.remoteDescription) {
        if (early.length >= MEDIA_LIMITS.signalsPerEpoch)
          throw fail("MEDIA_SIGNAL_LIMIT");
        early.push(signal.data);
      } else await pc.addIceCandidate(signal.data);
      return;
    }
    const ready =
      !makingOffer && (pc.signalingState === "stable" || settingAnswer);
    ignoreOffer = !options.polite && signal.kind === "offer" && !ready;
    if (ignoreOffer) {
      early.length = 0;
      return;
    }
    settingAnswer = signal.kind === "answer";
    try {
      await pc.setRemoteDescription(signal.data);
    } finally {
      settingAnswer = false;
    }
    if (closed) return;
    while (early.length && !closed) await pc.addIceCandidate(early.shift()!);
    if (signal.kind === "offer" && !closed) {
      await pc.setLocalDescription();
      if (!closed) await description();
    }
  }
  function receive(envelope: {
    fromSessionEpoch: string;
    signal: unknown;
  }): Promise<void> {
    if (closed) return Promise.resolve();
    if (
      envelope.fromSessionEpoch !== options.peerEpoch ||
      !validMediaSignal(envelope.signal) ||
      envelope.signal.toSessionEpoch !== options.sessionEpoch
    )
      return Promise.reject(fail("MEDIA_PEER_CHANGED"));
    const signal = envelope.signal,
      digest = JSON.stringify(signal),
      prior = received.get(signal.requestId);
    if (prior) {
      if (prior !== digest) return Promise.reject(fail("MEDIA_SIGNAL_INVALID"));
      return receiving;
    }
    if (receiveCount >= 32 || received.size >= MEDIA_LIMITS.signalsPerEpoch)
      return Promise.reject(fail("MEDIA_SIGNAL_LIMIT"));
    received.set(signal.requestId, digest);
    receiveCount++;
    const task = receiving
      .then(() => accept(signal))
      .catch(() => {
        throw fail();
      })
      .finally(() => {
        receiveCount--;
      });
    receiving = task.catch(() => {});
    return task;
  }
  async function apply() {
    while (!closed) {
      const current = desired,
        tracks =
          current.stream
            ?.getTracks()
            .filter((track) => track.readyState === "live") ?? [];
      for (const [kind, transceiver, want] of [
        ["audio", audio, current.audio],
        ["video", video, current.video],
      ] as const) {
        if (closed) return;
        const track = tracks.find((track) => track.kind === kind) ?? null;
        await transceiver.sender.replaceTrack(track);
        if (closed) return;
        transceiver.direction = track
          ? want
            ? "sendrecv"
            : "sendonly"
          : want
            ? "recvonly"
            : "inactive";
      }
      if (desired === current) return;
    }
  }
  function publish(
    stream: MediaStream | null,
    receive: { audio: boolean; video: boolean },
  ): Promise<void> {
    if (closed) return Promise.resolve();
    if (
      typeof receive.audio !== "boolean" ||
      typeof receive.video !== "boolean"
    )
      return Promise.reject(fail("INVALID_INPUT"));
    desired = { stream, ...receive };
    project();
    publishing ??= apply()
      .catch(() => {
        throw fail();
      })
      .finally(() => {
        publishing = null;
      });
    return publishing;
  }
  return { publish, receive, close, revokeRecording };
}
