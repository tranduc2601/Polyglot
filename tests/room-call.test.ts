import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setImmediate as turn } from "node:timers/promises";
import type { MediaSignal } from "../packages/contracts/media-consent.js";
import type { RoomRecordingGrant } from "../packages/contracts/media-consent.js";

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
  async advance(ms: number) {
    const end = this.time + ms;
    for (;;) {
      const next = [...this.tasks]
        .filter(([, t]) => t.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      this.time = next[1].at;
      this.tasks.delete(next[0]);
      next[1].work();
      await turn();
    }
    this.time = end;
    await turn();
  }
}
const load = () => import("../apps/web/src/room-call.js").catch(() => null);
async function fixture(
  options: {
    peer?: boolean;
    request?: (
      path: string,
      method: string,
      body: unknown,
      signal: AbortSignal,
    ) => Promise<unknown>;
  } = {},
) {
  const module = await load();
  assert.equal(
    typeof module?.createRoomCall,
    "function",
    "Native peer connection needs current authenticated server lease management before it can publish",
  );
  const clock = new Clock(),
    owner = randomUUID(),
    room = randomUUID(),
    epoch = randomUUID(),
    peerId = randomUUID(),
    peerEpoch = randomUUID();
  const requests: { path: string; method: string; body: unknown }[] = [],
    errors: Error[] = [],
    sessions: unknown[] = [],
    peers: {
      options: Parameters<
        typeof import("../apps/web/src/room-peer.js").createRoomPeer
      >[0];
      closed: number;
      published: number;
      received: unknown[];
      revoked: string[];
    }[] = [];
  let stopped = 0,
    hasPeer = options.peer !== false;
  const revoked: string[] = [];
  const states: string[] = [];
  const at = () => new Date(1790000000000 + clock.time).toISOString();
  const session = () => ({
    roomId: room,
    ownerId: owner,
    state: "active",
    sessionEpoch: epoch,
    leaseUntil: new Date(1790000000000 + clock.time + 15000).toISOString(),
    serverTime: at(),
    consentRevision: 3,
    polite: true,
    peer: hasPeer
      ? {
          userId: peerId,
          sessionEpoch: peerEpoch,
          leaseUntil: new Date(
            1790000000000 + clock.time + 15000,
          ).toISOString(),
        }
      : null,
    participants: [
      { userId: owner, sessionEpoch: epoch },
      ...(hasPeer ? [{ userId: peerId, sessionEpoch: peerEpoch }] : []),
    ],
    recording: null,
  });
  const call = module!.createRoomCall({
    ownerId: owner,
    roomId: room,
    sessionEpoch: epoch,
    clock,
    request: async (path, method, body, signal) => {
      requests.push({ path, method, body });
      if (options.request) return options.request(path, method, body, signal);
      return path.includes("signals?")
        ? { items: [], nextCursor: 0, serverTime: at() }
        : path.endsWith("/close")
          ? { closed: true }
          : session();
    },
    peerFactory: (peerOptions) => {
      const row = {
        options: peerOptions,
        closed: 0,
        published: 0,
        received: [] as unknown[],
        revoked: [] as string[],
      };
      peers.push(row);
      return {
        close: () => {
          row.closed++;
        },
        publish: async () => {
          row.published++;
        },
        receive: async (value) => {
          row.received.push(value);
        },
        revokeRecording: (requestId: string) => {
          row.revoked.push(requestId);
          return true;
        },
      };
    },
    onSession: (value) => sessions.push(value),
    onRemoteTracks: () => {},
    onState: (state) => states.push(state),
    onError: (error) => errors.push(error),
    onRecordingRevoke: (requestId) => revoked.push(requestId),
    onStop: () => {
      stopped++;
    },
  });
  return {
    call,
    revoked,
    states,
    clock,
    requests,
    errors,
    sessions,
    peers,
    owner,
    room,
    epoch,
    peerId,
    peerEpoch,
    session,
    stopped: () => stopped,
    setPeer: (value: boolean) => {
      hasPeer = value;
    },
  };
}

test("call stays idle until explicit Start and close immediately ends tracks authority without awaiting HTTP", async () => {
  const f = await fixture();
  assert.equal(f.requests.length, 0);
  assert.equal(f.peers.length, 0);
  await f.call.start();
  assert.equal(f.peers.length, 1);
  assert.ok(f.requests[0]?.path.endsWith("/session"));
  assert.equal(
    (f.requests[0]?.body as { sessionEpoch: string }).sessionEpoch,
    f.epoch,
  );
  const initialPublishes = f.peers[0]!.published;
  await f.call.publish(null, { audio: true, video: false });
  assert.equal(f.peers[0]?.published, initialPublishes + 1);
  f.call.close();
  f.call.close();
  assert.equal(f.peers[0]?.closed, 1);
  assert.equal(f.stopped(), 1);
  assert.equal(f.clock.tasks.size, 0);
  await f.clock.advance(20000);
  assert.equal(f.peers.length, 1);
});

test("owned server ICE configuration reaches the peer and invalid configuration cannot create it", async () => {
  let f: Awaited<ReturnType<typeof fixture>>;
  const ice = {
    iceServers: [
      {
        urls: ["turns:turn.example.invalid:443?transport=tcp"],
        username: "1790001200:0123456789abcdef0123456789abcdef",
        credential: "c2FmZS1maXh0dXJlLWNyZWRlbnRpYWw=",
      },
    ],
    iceTransportPolicy: "relay",
    expiresAt: new Date(1790000000000 + 1200000).toISOString(),
  };
  f = await fixture({
    request: async (path) =>
      path.includes("signals?")
        ? { items: [], nextCursor: 0 }
        : {
            ...f.session(),
            ice,
          },
  });
  await f.call.start();
  assert.deepEqual(f.peers[0]?.options.configuration, {
    iceServers: ice.iceServers,
    iceTransportPolicy: "relay",
  });
  f.call.close();
  f = await fixture({
    request: async () => ({
      ...f.session(),
      ice: { ...ice, expiresAt: f.session().serverTime },
    }),
  });
  await f.call.start();
  assert.equal(f.peers.length, 0);
  assert.equal(f.stopped(), 1);
});

test("failed renewal cannot extend authority and browser wall-clock tricks do not keep call alive", async () => {
  let f: Awaited<ReturnType<typeof fixture>>;
  let claims = 0;
  f = await fixture({
    request: async (path) => {
      if (path.includes("signals?"))
        return { items: [], nextCursor: 0, serverTime: f.session().serverTime };
      if (path.endsWith("/close")) return { closed: true };
      if (++claims > 1) throw { status: 503 };
      return f.session();
    },
  });
  await f.call.start();
  const realNow = Date.now;
  Date.now = () => 4070908800000;
  try {
    await f.clock.advance(15001);
    assert.equal(f.stopped(), 1);
    assert.equal(f.peers[0]?.closed, 1);
    assert.equal(f.errors.at(-1)?.message, "MEDIA_SESSION_ENDED");
  } finally {
    Date.now = realNow;
    f.call.close();
  }
});

test("full request round-trip is conservatively subtracted and late expired claim never opens peer", async () => {
  let f: Awaited<ReturnType<typeof fixture>>;
  let resolve!: (v: unknown) => void;
  f = await fixture({
    request: async (path) =>
      path.endsWith("/close")
        ? { closed: true }
        : new Promise((r) => {
            resolve = r;
          }),
  });
  const starting = f.call.start();
  await turn();
  const response = f.session();
  f.clock.time = 16000;
  resolve(response);
  await starting;
  assert.equal(f.peers.length, 0);
  assert.equal(f.stopped(), 1);
  assert.equal(f.errors.at(-1)?.message, "MEDIA_SESSION_ENDED");
});

test("late claim after local close is closed again without recreating transport", async () => {
  let f: Awaited<ReturnType<typeof fixture>>;
  let resolve!: (v: unknown) => void;
  f = await fixture({
    request: async (path) =>
      path.endsWith("/close")
        ? { closed: true }
        : new Promise((r) => {
            resolve = r;
          }),
  });
  const pending = f.call.start();
  await turn();
  f.call.close();
  resolve(f.session());
  await pending;
  await turn();
  assert.equal(f.peers.length, 0);
  assert.equal(f.stopped(), 1);
  assert.ok(f.requests.filter((r) => r.path.endsWith("/close")).length >= 1);
});

test("peer replacement closes the current call instead of silently reusing recording consent", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    claims = 0;
  f = await fixture({
    request: async (path) => {
      if (path.includes("signals?"))
        return { items: [], nextCursor: 0, serverTime: f.session().serverTime };
      if (path.endsWith("/close")) return { closed: true };
      const value = f.session();
      if (++claims > 1) {
        value.peer!.sessionEpoch = randomUUID();
        value.participants[1]!.sessionEpoch = value.peer!.sessionEpoch;
      }
      return value;
    },
  });
  await f.call.start();
  await f.clock.advance(5000);
  assert.equal(f.peers[0]?.closed, 1);
  assert.equal(f.stopped(), 1);
  assert.equal(f.errors.at(-1)?.message, "MEDIA_PEER_CHANGED");
});

test("initial text-only peer absence waits without transport and first current peer joins only after Start", async () => {
  const f = await fixture({ peer: false });
  await f.call.start();
  assert.equal(f.peers.length, 0);
  f.setPeer(true);
  await f.clock.advance(5000);
  assert.equal(f.peers.length, 1);
  f.call.close();
});

test("definitive revoked-session error closes immediately before lease expiry", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    claims = 0;
  f = await fixture({
    request: async (path) => {
      if (path.includes("signals?"))
        return { items: [], nextCursor: 0, serverTime: f.session().serverTime };
      if (path.endsWith("/close")) return { closed: true };
      if (++claims > 1) throw { status: 401 };
      return f.session();
    },
  });
  await f.call.start();
  await f.clock.advance(5000);
  assert.equal(f.stopped(), 1);
  assert.equal(f.clock.time, 5000);
});

test("one transient signal retry preserves exact owned request and target epoch", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    signals = 0;
  const bodies: unknown[] = [];
  f = await fixture({
    request: async (path, method, body) => {
      if (path.endsWith("/signals") && method === "POST") {
        bodies.push(body);
        if (++signals === 1) throw { status: 429 };
        return { sequence: 1 };
      }
      if (path.includes("signals?"))
        return { items: [], nextCursor: 0, serverTime: f.session().serverTime };
      if (path.endsWith("/close")) return { closed: true };
      return f.session();
    },
  });
  await f.call.start();
  const signal: MediaSignal = {
    requestId: randomUUID(),
    toSessionEpoch: f.peerEpoch,
    kind: "candidate",
    data: { candidate: "candidate:private" },
  };
  const pending = f.peers[0]!.options.send(signal);
  await turn();
  await f.clock.advance(1000);
  await pending;
  assert.equal(signals, 2);
  assert.deepEqual(bodies[0], bodies[1]);
  assert.equal(f.stopped(), 0);
  f.call.close();
});

test("a renewal delivered after old monotonic authority expired cannot revive a throttled tab", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    claims = 0,
    resolve!: (value: unknown) => void;
  f = await fixture({
    request: async (path) => {
      if (path.includes("signals?"))
        return { items: [], nextCursor: 0, serverTime: f.session().serverTime };
      if (path.endsWith("/close")) return { closed: true };
      if (++claims > 1)
        return new Promise((r) => {
          resolve = r;
        });
      return f.session();
    },
  });
  await f.call.start();
  await f.clock.advance(5000);
  f.clock.time = 16000;
  resolve(f.session());
  await turn();
  assert.equal(
    f.stopped(),
    1,
    "A stalled deadline callback cannot let a late successful renewal revive continuous capture",
  );
  assert.equal(f.peers[0]?.closed, 1);
});

test("current successful heartbeat renews authority without creating another peer connection", async () => {
  const f = await fixture();
  await f.call.start();
  await f.clock.advance(21000);
  assert.equal(f.stopped(), 0);
  assert.equal(f.peers.length, 1);
  assert.equal(
    f.requests.filter((r) => r.path.endsWith("/session") && r.method === "POST")
      .length,
    5,
  );
  f.call.close();
});

test("stalled poll does not queue overlapping HTTP reads while heartbeats continue", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    reads = 0,
    resolve!: (value: unknown) => void;
  f = await fixture({
    request: async (path) => {
      if (path.includes("signals?")) {
        reads++;
        return new Promise((r) => {
          resolve = r;
        });
      }
      if (path.endsWith("/close")) return { closed: true };
      return f.session();
    },
  });
  await f.call.start();
  await f.clock.advance(11000);
  assert.equal(reads, 1);
  assert.equal(f.stopped(), 0);
  resolve({ items: [], nextCursor: 0, serverTime: f.session().serverTime });
  await turn();
  await f.clock.advance(1000);
  assert.equal(reads, 2);
  f.call.close();
  resolve({ items: [], nextCursor: 0 });
  await turn();
});

test("directed signal page advances cursor only after native peer receives every bounded item", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    reads = 0;
  f = await fixture({
    request: async (path) => {
      if (path.includes("signals?")) {
        reads++;
        return reads === 1
          ? {
              items: [
                {
                  sequence: 1,
                  fromSessionEpoch: f.peerEpoch,
                  signal: {
                    requestId: randomUUID(),
                    toSessionEpoch: f.epoch,
                    kind: "candidate",
                    data: { candidate: "candidate:owned" },
                  },
                },
              ],
              nextCursor: 1,
              serverTime: f.session().serverTime,
            }
          : { items: [], nextCursor: 1, serverTime: f.session().serverTime };
      }
      if (path.endsWith("/close")) return { closed: true };
      return f.session();
    },
  });
  await f.call.start();
  await f.clock.advance(2000);
  assert.equal(f.peers[0]?.received.length, 1);
  assert.ok(f.requests.some((r) => r.path.endsWith("&after=1")));
  assert.equal(f.stopped(), 0);
  f.call.close();
});

test("session identity overposting and cursor jumps are refused before publication", async () => {
  for (const kind of ["owner", "cursor"]) {
    let f: Awaited<ReturnType<typeof fixture>>;
    f = await fixture({
      request: async (path) => {
        if (path.includes("signals?"))
          return {
            items: [],
            nextCursor: 100,
            serverTime: f.session().serverTime,
          };
        if (path.endsWith("/close")) return { closed: true };
        return {
          ...f.session(),
          ...(kind === "owner" ? { ownerId: randomUUID() } : {}),
        };
      },
    });
    await f.call.start();
    await f.clock.advance(1000);
    assert.equal(f.stopped(), 1);
    assert.equal(f.peers.length, kind === "owner" ? 0 : 1);
  }
});

test("explicit recording Start reads current server state before exposing exact owned recording authority", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    grant: RoomRecordingGrant,
    written = false;
  f = await fixture({
    request: async (path, method, body) => {
      if (path.includes("/recordings/start")) {
        written = true;
        assert.deepEqual(body, {
          sessionEpoch: f.epoch,
          requestId: grant.requestId,
          expectedRevision: 4,
        });
        return grant;
      }
      if (path.endsWith("/close")) return { closed: true };
      if (path.includes("signals?")) return { items: [], nextCursor: 0 };
      return written
        ? { ...f.session(), consentRevision: 5, recording: grant }
        : f.session();
    },
  });
  grant = {
    roomId: f.room,
    requestId: randomUUID(),
    requesterId: f.owner,
    kind: "audio",
    revision: 5,
    state: "recording",
    participants: [
      { userId: f.owner, sessionEpoch: f.epoch, allowed: true },
      { userId: f.peerId, sessionEpoch: f.peerEpoch, allowed: true },
    ],
    expiresAt: new Date(
      Date.parse(f.session().serverTime) + 120000,
    ).toISOString(),
  };
  await f.call.start();
  assert.equal(f.call.recordingAuthority(), null);
  const authority = await f.call.authorizeRecording(
    grant.requestId,
    4,
    new AbortController().signal,
  );
  assert.equal(authority.grant.requestId, grant.requestId);
  assert.equal(authority.current.consentRevision, 5);
  assert.equal(authority.authorityUntil, 15000);
  assert.equal(authority.observedAt, 0);
  assert.ok(f.requests.at(-1)?.path.includes("/session?sessionEpoch="));
  assert.equal(f.call.recordingAuthority()?.grant.state, "recording");
  assert.equal(f.stopped(), 0);
  f.call.close();
});

test("replayed positive Start receipt is refused after fresh server revocation or another request", async () => {
  for (const mode of ["stopped", "changed"]) {
    let f: Awaited<ReturnType<typeof fixture>>,
      grant: RoomRecordingGrant,
      written = false;
    f = await fixture({
      request: async (path) => {
        if (path.includes("/recordings/start")) {
          written = true;
          return grant;
        }
        if (path.endsWith("/close")) return { closed: true };
        return written
          ? {
              ...f.session(),
              consentRevision: 6,
              recording: {
                ...grant,
                revision: 6,
                state: mode === "stopped" ? "stopped" : "recording",
                requestId: mode === "changed" ? randomUUID() : grant.requestId,
              },
            }
          : f.session();
      },
    });
    grant = {
      roomId: f.room,
      requestId: randomUUID(),
      requesterId: f.owner,
      kind: "audio",
      revision: 5,
      state: "recording",
      participants: [
        { userId: f.owner, sessionEpoch: f.epoch, allowed: true },
        { userId: f.peerId, sessionEpoch: f.peerEpoch, allowed: true },
      ],
      expiresAt: new Date(
        Date.parse(f.session().serverTime) + 120000,
      ).toISOString(),
    };
    await f.call.start();
    await assert.rejects(
      f.call.authorizeRecording(
        grant.requestId,
        4,
        new AbortController().signal,
      ),
      /MEDIA_CONSENT_ENDED/,
    );
    assert.equal(
      f.stopped(),
      0,
      "Consent disagreement is not itself a call disconnect",
    );
    f.call.close();
  }
});

test("recording command serializes owned work and never accepts caller session override", async () => {
  const f = await fixture();
  await f.call.start();
  await assert.rejects(
    f.call.recordingCommand({
      action: "decision",
      requestId: randomUUID(),
      expectedRevision: 3,
      allow: "true" as unknown as boolean,
    }),
    /INVALID_INPUT/,
  );
  await assert.rejects(
    f.call.recordingCommand({
      action: "stop",
      requestId: randomUUID(),
      sessionEpoch: randomUUID(),
    } as never),
    /INVALID_INPUT/,
  );
  await assert.rejects(
    f.call.recordingCommand({
      action: "request",
      requestId: randomUUID(),
      expectedRevision: "3" as unknown as number,
      kind: "audio",
    }),
    /INVALID_INPUT/,
  );
  assert.equal(
    f.requests.filter((r) => r.path.includes("/recordings/")).length,
    0,
  );
  f.call.close();
});

test("expired old lease cannot be extended by fresh session read after recording command", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    resolve!: (v: unknown) => void,
    reading = false;
  f = await fixture({
    request: async (path) => {
      if (path.endsWith("/recordings/stop")) {
        reading = true;
        return { state: "stopped" };
      }
      if (path.endsWith("/close")) return { closed: true };
      if (reading)
        return new Promise((r) => {
          resolve = r;
        });
      return f.session();
    },
  });
  await f.call.start();
  const pending = f.call.recordingCommand({
    action: "stop",
    requestId: randomUUID(),
  });
  await turn();
  f.clock.time = 16000;
  resolve(f.session());
  await assert.rejects(pending, /MEDIA_SESSION_ENDED/);
  assert.equal(f.stopped(), 1);
});

test("pending command admits one operation and cancellation releases it without disconnecting practice", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    posts = 0;
  f = await fixture({
    request: async (path, _method, _body, signal) => {
      if (path.includes("/recordings/")) {
        posts++;
        return new Promise((_, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason), {
            once: true,
          });
        });
      }
      if (path.endsWith("/close")) return { closed: true };
      return f.session();
    },
  });
  await f.call.start();
  const controller = new AbortController(),
    command = { action: "stop" as const, requestId: randomUUID() };
  const pending = f.call.recordingCommand(command, controller.signal);
  await turn();
  await assert.rejects(f.call.recordingCommand(command), /MEDIA_BUSY/);
  assert.equal(posts, 1);
  controller.abort();
  await assert.rejects(pending);
  assert.equal(f.stopped(), 0);
  const nextController = new AbortController(),
    next = f.call.recordingCommand(command, nextController.signal);
  await turn();
  assert.equal(posts, 2);
  nextController.abort();
  await assert.rejects(next);
  f.call.close();
});

test("benign consent conflict keeps call alive while actual401 immediately closes it", async () => {
  for (const status of [409, 401]) {
    let f: Awaited<ReturnType<typeof fixture>>;
    f = await fixture({
      request: async (path) => {
        if (path.includes("/recordings/")) throw { status };
        if (path.endsWith("/close")) return { closed: true };
        return f.session();
      },
    });
    await f.call.start();
    await assert.rejects(
      f.call.recordingCommand({
        action: "start",
        requestId: randomUUID(),
        expectedRevision: 4,
      }),
    );
    assert.equal(f.stopped(), status === 401 ? 1 : 0);
    f.call.close();
  }
});

test("recording revoke stops local owner synchronously and sends scoped peer control without HTTP wait", async () => {
  const f = await fixture();
  await f.call.start();
  const requestId = randomUUID(),
    before = f.requests.length;
  assert.equal(f.call.notifyRecordingRevoke(requestId), true);
  assert.deepEqual(f.revoked, [requestId]);
  assert.deepEqual(f.peers[0]!.revoked, [requestId]);
  assert.equal(
    f.requests.length,
    before,
    "Recording Stop persistence is separate from immediate local/peer Stop",
  );
  const remoteId = randomUUID();
  f.peers[0]!.options.onRecordingRevoke?.(remoteId);
  assert.deepEqual(f.revoked, [requestId, remoteId]);
  assert.equal(f.call.notifyRecordingRevoke("invalid"), false);
  f.call.close();
  f.peers[0]!.options.onRecordingRevoke?.(randomUUID());
  assert.deepEqual(f.revoked, [requestId, remoteId]);
});

test("successful lease heartbeat does not reset a connected call indicator to connecting", async () => {
  const f = await fixture();
  await f.call.start();
  f.peers[0]!.options.onState("connected");
  await f.clock.advance(5000);
  assert.equal(f.states.at(-1), "connected");
  f.call.close();
});

test("local preview choices before or during explicit claim wait do not publish or close the call", async () => {
  let f: Awaited<ReturnType<typeof fixture>>,
    resolve!: (value: unknown) => void;
  f = await fixture({
    request: async (path) =>
      path.endsWith("/close")
        ? { closed: true }
        : new Promise((r) => {
            resolve = r;
          }),
  });
  await f.call.publish(null, { audio: true, video: false });
  assert.equal(f.stopped(), 0);
  assert.equal(f.requests.length, 0);
  assert.equal(f.peers.length, 0);
  const starting = f.call.start();
  await turn();
  await f.call.publish(null, { audio: false, video: true });
  assert.equal(f.stopped(), 0);
  assert.equal(f.peers.length, 0);
  resolve(f.session());
  await starting;
  assert.equal(f.peers.length, 1);
  assert.equal(f.stopped(), 0);
  f.call.close();
});
