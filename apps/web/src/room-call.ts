import {
  MEDIA_LIMITS,
  validMediaSignal,
  recordingGrantIsCurrent,
  type CurrentRoomMedia,
  type RoomRecordingGrant,
  type MediaSignal,
} from "../../../packages/contracts/media-consent.js";
import { createRoomPeer } from "./room-peer.js";
import {
  validMediaIceConfiguration,
  type MediaIceConfiguration,
} from "../../../packages/contracts/media-ice.js";
import type { RecordingAuthority } from "./room-recorder.js";
export type RoomRecordingCommand = { requestId: string } & (
  | { action: "request"; expectedRevision: number; kind: "audio" | "video" }
  | { action: "decision"; expectedRevision: number; allow: boolean }
  | { action: "start"; expectedRevision: number }
  | { action: "stop" }
);
export interface RoomMediaSession extends CurrentRoomMedia {
  sessionEpoch: string;
  leaseUntil: string;
  polite: boolean;
  peer: { userId: string; sessionEpoch: string; leaseUntil: string } | null;
  recording: RoomRecordingGrant | null;
  ice?: MediaIceConfiguration;
}
type Clock = {
  now: () => number;
  set: (work: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
};
type Options = {
  ownerId: string;
  roomId: string;
  sessionEpoch?: string;
  configuration?: RTCConfiguration;
  request: (
    path: string,
    method: string,
    body: unknown,
    signal: AbortSignal,
  ) => Promise<unknown>;
  peerFactory?: typeof createRoomPeer;
  clock?: Clock;
  onSession: (value: RoomMediaSession) => void;
  onRemoteTracks: (tracks: MediaStreamTrack[]) => void;
  onState: (value: string) => void;
  onError: (error: Error) => void;
  onStop: () => void;
  onRecordingRevoke?: (requestId: string) => void;
};
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const temporary = (error: unknown) =>
  object(error) && [0, 429, 503, 504].includes(Number(error.status));
const safeCode = (error: unknown) =>
  error instanceof Error &&
  [
    "MEDIA_SESSION_ENDED",
    "MEDIA_PEER_CHANGED",
    "MEDIA_SIGNAL_INVALID",
  ].includes(error.message)
    ? error.message
    : "MEDIA_CONNECTION_FAILED";
export function createRoomCall(options: Options) {
  const epoch = options.sessionEpoch ?? crypto.randomUUID(),
    base = `/rooms/${options.roomId}/media`;
  const clock = options.clock ?? {
    now: () => performance.now(),
    set: (work: () => void, ms: number) => setTimeout(work, ms),
    clear: (handle: unknown) =>
      clearTimeout(handle as ReturnType<typeof setTimeout>),
  };
  const lifetime = new AbortController(),
    timers = new Set<unknown>();
  const waits = new Map<unknown, () => void>();
  let started = false,
    closed = false,
    authority = 0,
    guard: unknown,
    cursor = 0;
  let observedAt = 0,
    recordingBusy = false;
  let current: RoomMediaSession | null = null,
    peer: ReturnType<typeof createRoomPeer> | null = null;
  let desired = {
    stream: null as MediaStream | null,
    audio: false,
    video: false,
  };
  function schedule(work: () => void, ms: number) {
    const id = clock.set(
      () => {
        timers.delete(id);
        work();
      },
      Math.max(0, ms),
    );
    timers.add(id);
    return id;
  }
  function request(
    path: string,
    method = "GET",
    body?: unknown,
    detached = false,
    external?: AbortSignal,
  ) {
    return options.request(
      base + path,
      method,
      body,
      AbortSignal.any([
        ...(detached ? [] : [lifetime.signal]),
        ...(external ? [external] : []),
        AbortSignal.timeout(5000),
      ]),
    );
  }
  function closeReceipt() {
    void request("/session/close", "POST", { sessionEpoch: epoch }, true).catch(
      () => {},
    );
  }
  function close() {
    if (closed) return;
    closed = true;
    lifetime.abort();
    for (const id of timers) clock.clear(id);
    timers.clear();
    for (const cancel of waits.values()) cancel();
    waits.clear();
    peer?.close();
    peer = null;
    options.onRemoteTracks([]);
    options.onStop();
    options.onState("closed");
    if (started) closeReceipt();
  }
  function fail(code = "MEDIA_CONNECTION_FAILED") {
    if (!closed) {
      close();
      options.onError(new Error(code));
    }
  }
  function permitted() {
    if (closed) return false;
    if (!authority || clock.now() >= authority) {
      fail("MEDIA_SESSION_ENDED");
      return false;
    }
    return true;
  }
  function delay(ms: number) {
    return new Promise<void>((resolve) => {
      const id = schedule(() => {
        waits.delete(id);
        resolve();
      }, ms);
      waits.set(id, resolve);
    });
  }
  function validate(value: unknown): RoomMediaSession {
    if (
      !object(value) ||
      value.roomId !== options.roomId ||
      value.ownerId !== options.ownerId ||
      value.sessionEpoch !== epoch ||
      value.state !== "active" ||
      !Number.isSafeInteger(value.consentRevision) ||
      Number(value.consentRevision) < 1 ||
      typeof value.polite !== "boolean" ||
      typeof value.serverTime !== "string" ||
      typeof value.leaseUntil !== "string" ||
      !Array.isArray(value.participants)
    )
      throw new Error("MEDIA_SESSION_ENDED");
    const stamp = Date.parse(value.serverTime),
      until = Date.parse(value.leaseUntil);
    if (!Number.isFinite(stamp) || !Number.isFinite(until) || until <= stamp)
      throw new Error("MEDIA_SESSION_ENDED");
    if (
      value.ice !== undefined &&
      !validMediaIceConfiguration(value.ice, value.serverTime)
    )
      throw new Error("MEDIA_CONNECTION_FAILED");
    const other = value.peer;
    if (
      other !== null &&
      (!object(other) ||
        typeof other.userId !== "string" ||
        !uuid.test(other.userId) ||
        other.userId === options.ownerId ||
        typeof other.sessionEpoch !== "string" ||
        !uuid.test(other.sessionEpoch) ||
        typeof other.leaseUntil !== "string" ||
        !Number.isFinite(Date.parse(other.leaseUntil)) ||
        Date.parse(other.leaseUntil) <= stamp)
    )
      throw new Error("MEDIA_PEER_CHANGED");
    const expected = [
      { userId: options.ownerId, sessionEpoch: epoch },
      ...(object(other)
        ? [{ userId: other.userId, sessionEpoch: other.sessionEpoch }]
        : []),
    ];
    const participants = value.participants;
    if (
      participants.length !== expected.length ||
      !expected.every((p) =>
        participants.some(
          (row: unknown) =>
            object(row) &&
            row.userId === p.userId &&
            row.sessionEpoch === p.sessionEpoch,
        ),
      )
    )
      throw new Error("MEDIA_PEER_CHANGED");
    return value as unknown as RoomMediaSession;
  }
  async function send(signal: MediaSignal) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!permitted()) throw new Error("MEDIA_SESSION_ENDED");
      try {
        await request("/signals", "POST", { sessionEpoch: epoch, signal });
        return;
      } catch (error) {
        if (attempt || !temporary(error)) throw error;
        await delay(1000);
      }
    }
  }
  function accept(value: unknown, requestStart: number) {
    const next = validate(value),
      stamp = Date.parse(next.serverTime);
    const remaining = Math.min(
      MEDIA_LIMITS.leaseSeconds * 1000,
      Date.parse(next.leaseUntil) - stamp,
      ...(next.peer ? [Date.parse(next.peer.leaseUntil) - stamp] : []),
    );
    authority = requestStart + remaining;
    if (!permitted()) return;
    if (
      current?.peer &&
      (!next.peer ||
        current.peer.sessionEpoch !== next.peer.sessionEpoch ||
        current.peer.userId !== next.peer.userId)
    ) {
      fail("MEDIA_PEER_CHANGED");
      return;
    }
    if (guard !== undefined) {
      clock.clear(guard);
      timers.delete(guard);
    }
    guard = schedule(() => {
      permitted();
    }, authority - clock.now());
    current = next;
    observedAt = requestStart;
    options.onSession(next);
    if (closed) return;
    if (!peer && next.peer) {
      options.onState("connecting");
      peer = (options.peerFactory ?? createRoomPeer)({
        sessionEpoch: epoch,
        peerEpoch: next.peer.sessionEpoch,
        polite: next.polite,
        configuration: next.ice
          ? structuredClone({
              iceServers: next.ice.iceServers,
              iceTransportPolicy: next.ice.iceTransportPolicy,
            })
          : options.configuration,
        send,
        onRemoteTracks: (tracks) => {
          if (permitted()) options.onRemoteTracks(tracks);
        },
        onState: (state) => {
          if (!closed) options.onState(state);
        },
        onError: () => fail(),
        onRecordingRevoke: (requestId) => {
          if (permitted()) options.onRecordingRevoke?.(requestId);
        },
      });
      void peer
        .publish(desired.stream, { audio: desired.audio, video: desired.video })
        .catch(() => fail());
    }
    if (!peer) options.onState("waiting");
  }
  async function renew() {
    if (!permitted()) return;
    const stamp = clock.now();
    try {
      const next = await request("/session", "POST", { sessionEpoch: epoch });
      if (permitted()) accept(next, stamp);
    } catch (error) {
      if (!closed && !temporary(error)) fail(safeCode(error));
    }
    if (!closed)
      schedule(() => {
        void renew();
      }, MEDIA_LIMITS.heartbeatSeconds * 1000);
  }
  async function poll() {
    if (!permitted()) return;
    if (peer)
      try {
        const page = await request(
          `/signals?sessionEpoch=${epoch}&after=${cursor}`,
        );
        if (!permitted()) return;
        if (
          !object(page) ||
          !Array.isArray(page.items) ||
          page.items.length > MEDIA_LIMITS.signalPage ||
          !Number.isSafeInteger(page.nextCursor) ||
          Number(page.nextCursor) < cursor
        )
          throw new Error("MEDIA_SIGNAL_INVALID");
        let last = cursor;
        for (const item of page.items) {
          if (!permitted()) return;
          if (
            !object(item) ||
            !Number.isSafeInteger(item.sequence) ||
            Number(item.sequence) <= last ||
            typeof item.fromSessionEpoch !== "string" ||
            !validMediaSignal(item.signal)
          )
            throw new Error("MEDIA_SIGNAL_INVALID");
          await peer.receive({
            fromSessionEpoch: item.fromSessionEpoch,
            signal: item.signal,
          });
          last = Number(item.sequence);
        }
        if (page.nextCursor !== last) throw new Error("MEDIA_SIGNAL_INVALID");
        cursor = last;
      } catch (error) {
        if (!closed && !temporary(error)) fail(safeCode(error));
      }
    if (!closed)
      schedule(() => {
        void poll();
      }, 1000);
  }
  function recordingAuthority(): RecordingAuthority | null {
    if (
      !permitted() ||
      !current ||
      !current.recording ||
      current.recording.state !== "recording" ||
      !recordingGrantIsCurrent(current.recording, current)
    )
      return null;
    return structuredClone({
      grant: current.recording,
      current,
      observedAt,
      authorityUntil: authority,
    });
  }
  async function recordingCommand(
    command: RoomRecordingCommand,
    signal?: AbortSignal,
  ): Promise<RoomMediaSession> {
    const action = command.action;
    const allowed = [
      "action",
      "requestId",
      ...(action === "stop" ? [] : ["expectedRevision"]),
      ...(action === "request"
        ? ["kind"]
        : action === "decision"
          ? ["allow"]
          : []),
    ];
    if (
      !["request", "decision", "start", "stop"].includes(action) ||
      !uuid.test(command.requestId) ||
      Object.keys(command).some((key) => !allowed.includes(key)) ||
      (action !== "stop" &&
        (!Number.isSafeInteger(command.expectedRevision) ||
          command.expectedRevision < 1)) ||
      (action === "request" && !["audio", "video"].includes(command.kind)) ||
      (action === "decision" && typeof command.allow !== "boolean")
    )
      throw new Error("INVALID_INPUT");
    if (!permitted()) throw new Error("MEDIA_SESSION_ENDED");
    if (recordingBusy) throw new Error("MEDIA_BUSY");
    recordingBusy = true;
    try {
      signal?.throwIfAborted();
      const { action: _, ...body } = command;
      await request(
        `/recordings/${action}`,
        "POST",
        { ...body, sessionEpoch: epoch },
        false,
        signal,
      );
      if (!permitted()) throw new Error("MEDIA_SESSION_ENDED");
      const stamp = clock.now(),
        fresh = await request(
          `/session?sessionEpoch=${epoch}`,
          "GET",
          undefined,
          false,
          signal,
        );
      signal?.throwIfAborted();
      if (!permitted()) throw new Error("MEDIA_SESSION_ENDED");
      accept(fresh, stamp);
      if (!permitted() || !current) throw new Error("MEDIA_SESSION_ENDED");
      return structuredClone(current);
    } catch (error) {
      if (object(error) && Number(error.status) === 401)
        fail("MEDIA_SESSION_ENDED");
      throw error;
    } finally {
      recordingBusy = false;
    }
  }
  return {
    sessionEpoch: epoch,
    recordingCommand,
    recordingAuthority,
    notifyRecordingRevoke(requestId: string) {
      if (!uuid.test(requestId) || !permitted()) return false;
      options.onRecordingRevoke?.(requestId);
      return peer?.revokeRecording(requestId) ?? false;
    },
    async authorizeRecording(
      requestId: string,
      expectedRevision: number,
      signal: AbortSignal,
    ): Promise<RecordingAuthority> {
      await recordingCommand(
        { action: "start", requestId, expectedRevision },
        signal,
      );
      const active = recordingAuthority();
      if (!active || active.grant.requestId !== requestId)
        throw new Error("MEDIA_CONSENT_ENDED");
      return active;
    },
    async start() {
      if (started || closed) return;
      if (
        !uuid.test(options.roomId) ||
        !uuid.test(options.ownerId) ||
        !uuid.test(epoch)
      ) {
        fail("INVALID_INPUT");
        return;
      }
      started = true;
      options.onState("connecting");
      const stamp = clock.now();
      try {
        const next = await request("/session", "POST", { sessionEpoch: epoch });
        if (closed) {
          closeReceipt();
          return;
        }
        accept(next, stamp);
        if (!closed) {
          schedule(() => {
            void renew();
          }, 5000);
          schedule(() => {
            void poll();
          }, 1000);
        }
      } catch {
        fail();
      }
    },
    async publish(
      stream: MediaStream | null,
      receive: { audio: boolean; video: boolean },
    ) {
      if (closed) return;
      if (
        typeof receive.audio !== "boolean" ||
        typeof receive.video !== "boolean"
      ) {
        fail("INVALID_INPUT");
        return;
      }
      desired = { stream, ...receive };
      if (!started || !authority) return;
      if (!permitted()) return;
      await peer?.publish(stream, receive);
    },
    close,
  };
}
