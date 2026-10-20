import {
  MEDIA_LIMITS,
  recordingGrantIsCurrent,
  type CurrentRoomMedia,
  type RoomRecordingGrant,
} from "../../../packages/contracts/media-consent.js";
export interface RecordingAuthority {
  grant: RoomRecordingGrant;
  current: CurrentRoomMedia;
  observedAt: number;
  authorityUntil: number;
}
export interface PendingRoomClip {
  id: string;
  owner: string;
  roomId: string;
  requestId: string;
  consentRevision: number;
  kind: "audio" | "video";
  blob: Blob;
  durationSeconds: number;
  createdAt: string;
}
type Graph = { stream: MediaStream; release: () => void };
type Options = {
  ownerId: string;
  roomId: string;
  authorize: (signal: AbortSignal) => Promise<RecordingAuthority>;
  prepare: (kind: "audio" | "video", signal: AbortSignal) => Promise<Graph>;
  recorder?: (stream: MediaStream, mimeType: string) => MediaRecorder;
  supports?: (mime: string) => boolean;
  clock?: {
    now: () => number;
    set: (work: () => void, ms: number) => unknown;
    clear: (id: unknown) => void;
  };
  onState: (state: string) => void;
  onError: (error: Error) => void;
};
export function createRoomRecorder(options: Options) {
  let acquisition: AbortController | null = null;
  const clock = options.clock ?? {
    now: () => performance.now(),
    set: (work: () => void, ms: number) => setTimeout(work, ms),
    clear: (id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>),
  };
  let stage = "idle",
    disposed = false,
    generation = 0,
    graph: Graph | null = null,
    recorder: MediaRecorder | null = null;
  let grant: RoomRecordingGrant | null = null,
    deadline = 0,
    absoluteEnd = 0,
    began = 0,
    stopAt: number | null = null,
    bytes = 0,
    timer: unknown;
  let chunks: Blob[] = [],
    clip: PendingRoomClip | null = null;
  function state(next: string) {
    stage = next;
    if (!disposed) options.onState(next);
  }
  function release() {
    const owned = graph;
    graph = null;
    for (const track of owned?.stream.getTracks() ?? [])
      track.removeEventListener("ended", trackEnded);
    owned?.release();
  }
  function clearTimer() {
    if (timer !== undefined) clock.clear(timer);
    timer = undefined;
  }
  function reset() {
    generation++;
    acquisition?.abort();
    acquisition = null;
    clearTimer();
    const active = recorder;
    recorder = null;
    if (active) {
      active.ondataavailable = null;
      active.onstop = null;
      active.onerror = null;
      if (active.state !== "inactive")
        try {
          active.stop();
        } catch {}
    }
    release();
    chunks = [];
    bytes = 0;
    grant = null;
    stopAt = null;
  }
  function cancel() {
    reset();
    clip = null;
    state("idle");
  }
  function fail(code = "MEDIA_RECORDING_FAILED") {
    cancel();
    if (!disposed) options.onError(new Error(code));
  }
  function trackEnded() {
    fail("MEDIA_CAPTURE_INCOMPLETE");
  }
  function valid(snapshot: RecordingAuthority) {
    return (
      snapshot.current.ownerId === options.ownerId &&
      snapshot.current.roomId === options.roomId &&
      snapshot.grant.state === "recording" &&
      recordingGrantIsCurrent(snapshot.grant, snapshot.current) &&
      Number.isFinite(snapshot.observedAt) &&
      snapshot.observedAt <= clock.now() &&
      Number.isFinite(snapshot.authorityUntil) &&
      snapshot.authorityUntil > clock.now()
    );
  }
  function endAt(snapshot: RecordingAuthority) {
    return Math.min(
      snapshot.authorityUntil,
      snapshot.observedAt +
        Date.parse(snapshot.grant.expiresAt) -
        Date.parse(snapshot.current.serverTime),
    );
  }
  function guard() {
    if (disposed || !grant || clock.now() >= deadline) {
      fail("MEDIA_CONSENT_ENDED");
      return false;
    }
    return true;
  }
  function arm() {
    clearTimer();
    timer = clock.set(
      () => {
        fail("MEDIA_CONSENT_ENDED");
      },
      Math.max(0, deadline - clock.now()),
    );
  }
  return {
    pending: () => clip,
    take() {
      const value = clip;
      clip = null;
      if (stage === "ready") state("idle");
      return value;
    },
    discard() {
      clip = null;
      if (stage === "ready") state("idle");
    },
    refresh(snapshot: RecordingAuthority) {
      if (stage !== "recording") return;
      if (!guard()) return;
      if (
        !valid(snapshot) ||
        !grant ||
        !recordingGrantIsCurrent(grant, snapshot.current) ||
        snapshot.grant.requestId !== grant.requestId ||
        snapshot.grant.requesterId !== grant.requesterId ||
        snapshot.grant.kind !== grant.kind ||
        snapshot.grant.revision !== grant.revision ||
        snapshot.grant.expiresAt !== grant.expiresAt
      ) {
        fail("MEDIA_CONSENT_ENDED");
        return;
      }
      deadline = Math.min(absoluteEnd, endAt(snapshot));
      if (!guard()) return;
      arm();
    },
    async start() {
      if (disposed || stage !== "idle" || clip) return;
      const ticket = ++generation;
      const controller = new AbortController();
      acquisition = controller;
      state("starting");
      try {
        const authority = await options.authorize(controller.signal);
        if (disposed || ticket !== generation) return;
        if (!valid(authority)) {
          fail("MEDIA_CONSENT_ENDED");
          return;
        }
        grant = structuredClone(authority.grant);
        deadline = endAt(authority);
        if (!guard()) return;
        const mime = (
          grant.kind === "audio"
            ? ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"]
            : [
                "video/webm;codecs=vp8,opus",
                "video/webm;codecs=vp9,opus",
                "video/mp4",
              ]
        ).find((type) =>
          (
            options.supports ??
            ((value) =>
              typeof MediaRecorder !== "undefined" &&
              MediaRecorder.isTypeSupported(value))
          )(type),
        );
        if (!mime) {
          fail("MEDIA_RECORDING_UNAVAILABLE");
          return;
        }
        arm();
        const prepared = await options.prepare(grant.kind, controller.signal);
        if (disposed || ticket !== generation) {
          prepared.release();
          return;
        }
        graph = prepared;
        if (!guard()) return;
        const tracks = graph.stream.getTracks();
        if (
          !tracks.length ||
          tracks.some((t) => t.readyState !== "live") ||
          (grant.kind === "audio" && tracks.some((t) => t.kind !== "audio")) ||
          (grant.kind === "video" && !tracks.some((t) => t.kind === "video"))
        ) {
          fail("MEDIA_CAPTURE_INCOMPLETE");
          return;
        }
        for (const track of tracks) track.addEventListener("ended", trackEnded);
        const active = (
          options.recorder ??
          ((source, type) =>
            new MediaRecorder(source, {
              mimeType: type,
              audioBitsPerSecond: 96000,
              videoBitsPerSecond: 1500000,
            }))
        )(graph.stream, mime);
        recorder = active;
        began = clock.now();
        absoluteEnd = Math.min(
          began + MEDIA_LIMITS.recordingSeconds * 1000,
          authority.observedAt +
            Date.parse(grant.expiresAt) -
            Date.parse(authority.current.serverTime),
        );
        deadline = Math.min(deadline, absoluteEnd);
        bytes = 0;
        chunks = [];
        stopAt = null;
        active.ondataavailable = (event) => {
          if (disposed || ticket !== generation || recorder !== active) return;
          if (stage === "recording" && !guard()) return;
          if (event.data.size > MEDIA_LIMITS.recordingBytes - bytes) {
            fail("MEDIA_RECORDING_TOO_LARGE");
            return;
          }
          if (event.data.size) {
            chunks.push(event.data);
            bytes += event.data.size;
          }
        };
        active.onerror = () => {
          if (ticket === generation && recorder === active) fail();
        };
        active.onstop = () => {
          if (disposed || ticket !== generation || recorder !== active) return;
          if (stage !== "stopping" || stopAt === null || !grant) {
            fail();
            return;
          }
          const duration = (stopAt - began) / 1000;
          if (
            !bytes ||
            duration <= 0 ||
            duration > MEDIA_LIMITS.recordingSeconds
          ) {
            fail("MEDIA_RECORDING_EMPTY");
            return;
          }
          const savedGrant = grant,
            blob = new Blob(chunks, { type: active.mimeType || mime });
          reset();
          clip = {
            id: crypto.randomUUID(),
            owner: options.ownerId,
            roomId: options.roomId,
            requestId: savedGrant.requestId,
            consentRevision: savedGrant.revision,
            kind: savedGrant.kind,
            blob,
            durationSeconds: duration,
            createdAt: new Date().toISOString(),
          };
          state("ready");
        };
        active.start(250);
        state("recording");
        arm();
      } catch {
        if (!disposed && ticket === generation) fail();
      }
    },
    stop() {
      if (disposed) return;
      if (stage === "starting") {
        cancel();
        return;
      }
      if (stage !== "recording" || !recorder || !guard()) return;
      stopAt = clock.now();
      clearTimer();
      state("stopping");
      timer = clock.set(() => fail(), 2000);
      try {
        if (recorder.state !== "inactive") recorder.stop();
        release();
      } catch {
        fail();
      }
    },
    revoke() {
      if (!disposed) fail("MEDIA_CONSENT_ENDED");
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      reset();
      clip = null;
      stage = "closed";
    },
  };
}
