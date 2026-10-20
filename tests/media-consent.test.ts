import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test("recording peer control is bounded stop-only and scoped to exact current epochs", async () => {
  const c = await contracts();
  assert.equal(typeof c.recordingRevokeMessage, "function");
  assert.equal(typeof c.parseRecordingRevoke, "function");
  const request = randomUUID(),
    sender = randomUUID(),
    target = randomUUID();
  const wire = c.recordingRevokeMessage(request, sender, target);
  assert.equal(typeof wire, "string");
  assert.equal(c.parseRecordingRevoke(wire, target, sender), request);
  for (const value of [
    null,
    new ArrayBuffer(10),
    "not-json",
    "[1]",
    JSON.stringify({
      type: "recording-start",
      requestId: request,
      fromSessionEpoch: sender,
      toSessionEpoch: target,
    }),
    JSON.stringify({
      type: "recording-revoke",
      requestId: request,
      fromSessionEpoch: sender,
      toSessionEpoch: target,
      allowed: true,
    }),
    " ".repeat(513),
    JSON.stringify({
      type: "recording-revoke",
      requestId: "bad",
      fromSessionEpoch: sender,
      toSessionEpoch: target,
    }),
  ])
    assert.equal(c.parseRecordingRevoke(value, target, sender), null);
  assert.equal(c.parseRecordingRevoke(wire, randomUUID(), sender), null);
  assert.equal(c.parseRecordingRevoke(wire, target, randomUUID()), null);
  assert.equal(c.recordingRevokeMessage("invalid", sender, target), null);
});

async function contracts() {
  const module = await import("../packages/contracts/media-consent.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.validMediaPreferences,
    "function",
    "Media choices need a strict contract that cannot imply capture or recording permission",
  );
  return module!;
}

test("media choices start entirely off and reject extra capture instructions or coerced booleans", async () => {
  const c = await contracts();
  assert.deepEqual(c.DEFAULT_MEDIA_PREFERENCES, {
    sendCamera: false,
    receiveCamera: false,
    microphone: false,
    recordingRequested: false,
  });
  assert.ok(Object.isFrozen(c.DEFAULT_MEDIA_PREFERENCES));
  assert.ok(c.validMediaPreferences(c.DEFAULT_MEDIA_PREFERENCES));
  for (const value of [
    null,
    [],
    {},
    { ...c.DEFAULT_MEDIA_PREFERENCES, microphone: "true" },
    { ...c.DEFAULT_MEDIA_PREFERENCES, captureNow: true },
    { sendCamera: false, receiveCamera: false, microphone: false },
  ])
    assert.equal(c.validMediaPreferences(value), false);
});

test("media signaling bounds wire bytes and binds exact epoch identities without accepting arbitrary payload fields", async () => {
  const c = await contracts();
  const signal = {
    requestId: randomUUID(),
    toSessionEpoch: randomUUID(),
    kind: "offer",
    data: { type: "offer", sdp: "v=0\r\ns=test\r\n" },
  };
  assert.ok(c.validMediaSignal(signal));
  assert.equal(
    c.validMediaSignal({
      ...signal,
      data: { ...signal.data, sdp: "测".repeat(23000) },
    }),
    false,
    "Unicode wire bytes count toward the SDP budget",
  );
  assert.equal(c.validMediaSignal({ ...signal, kind: "answer" }), false);
  assert.equal(
    c.validMediaSignal({ ...signal, toSessionEpoch: "another-room" }),
    false,
  );
  assert.equal(c.validMediaSignal({ ...signal, clipboard: "private" }), false);
  const candidate = {
    ...signal,
    kind: "candidate",
    data: {
      candidate: "candidate:1 1 UDP 1 127.0.0.1 5000 typ host",
      sdpMid: "0",
      sdpMLineIndex: 0,
    },
  };
  assert.ok(c.validMediaSignal(candidate));
  assert.ok(
    c.validMediaSignal({
      ...candidate,
      data: { candidate: "", sdpMid: null, sdpMLineIndex: null },
    }),
    "An explicit end-of-candidates marker is supported",
  );
  assert.equal(
    c.validMediaSignal({
      ...candidate,
      data: { ...candidate.data, candidate: "x".repeat(2049) },
    }),
    false,
  );
  assert.equal(
    c.validMediaSignal({
      ...candidate,
      data: { ...candidate.data, sdpMLineIndex: -1 },
    }),
    false,
  );
  assert.equal(
    c.validMediaSignal({
      ...candidate,
      data: { ...candidate.data, answer: "private" },
    }),
    false,
  );
});

test("recording authorization requires both current participants and epochs plus explicit requester approval state", async (t) => {
  const c = await contracts();
  const roomId = randomUUID(),
    a = randomUUID(),
    b = randomUUID(),
    firstEpoch = randomUUID(),
    secondEpoch = randomUUID();
  const current = {
    roomId,
    ownerId: a,
    state: "active",
    consentRevision: 3,
    participants: [
      { userId: a, sessionEpoch: firstEpoch },
      { userId: b, sessionEpoch: secondEpoch },
    ],
    serverTime: "2026-10-20T10:00:00Z",
  };
  const grant = {
    roomId,
    requestId: randomUUID(),
    requesterId: a,
    kind: "audio",
    revision: 3,
    state: "approved",
    participants: [
      { userId: a, sessionEpoch: firstEpoch, allowed: true },
      { userId: b, sessionEpoch: secondEpoch, allowed: true },
    ],
    expiresAt: "2026-10-20T10:02:00Z",
  };
  assert.ok(c.recordingGrantIsCurrent(grant, current));
  t.mock.method(Date, "now", () => 4102444800000);
  assert.ok(
    c.recordingGrantIsCurrent(grant, current),
    "A changed client wall clock is not recording authority",
  );
  for (const state of ["requested", "denied", "stopped"])
    assert.equal(
      c.recordingGrantIsCurrent({ ...grant, state }, current),
      false,
    );
  for (const changed of [
    { ...current, ownerId: b },
    { ...current, state: "finished" },
    { ...current, roomId: randomUUID() },
    { ...current, consentRevision: 4 },
    { ...current, serverTime: grant.expiresAt },
    { ...current, serverTime: "invalid" },
    {
      ...current,
      participants: [
        current.participants[0],
        { ...current.participants[1], sessionEpoch: randomUUID() },
      ],
    },
    {
      ...current,
      participants: [
        current.participants[0],
        { userId: randomUUID(), sessionEpoch: secondEpoch },
      ],
    },
  ])
    assert.equal(c.recordingGrantIsCurrent(grant, changed), false);
  assert.equal(
    c.recordingGrantIsCurrent(
      {
        ...grant,
        participants: [
          grant.participants[0],
          { ...grant.participants[1], allowed: false },
        ],
      },
      current,
    ),
    false,
  );
  assert.equal(
    c.recordingGrantIsCurrent(
      {
        ...grant,
        participants: [grant.participants[0], grant.participants[0]],
      },
      current,
    ),
    false,
  );
  assert.equal(
    c.recordingGrantIsCurrent({ ...grant, expiresAt: "invalid" }, current),
    false,
  );
  assert.equal(
    c.recordingGrantIsCurrent({ ...grant, kind: "screen" }, current),
    false,
  );
  assert.equal(
    c.recordingGrantIsCurrent(
      { ...grant, kind: { toString: "invalid" } },
      current,
    ),
    false,
  );
  assert.equal(
    c.recordingGrantIsCurrent(c.DEFAULT_MEDIA_PREFERENCES, current),
    false,
  );
});
