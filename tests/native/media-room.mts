import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { validMediaIceConfiguration } from "../../packages/contracts/media-ice.js";
import { setTimeout as delay } from "node:timers/promises";
import { openDatabase } from "../../packages/runtime/database.js";
import { createCommunityRepository } from "../../apps/community/repository.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  MEDIA_LIMITS,
  recordingGrantIsCurrent,
} from "../../packages/contracts/media-consent.js";
import { createIdentityApp } from "../../apps/identity/app.js";
import { createCommunityApp } from "../../apps/community/app.js";
import { createGatewayApp } from "../../apps/gateway/app.js";
import { signAssertion } from "../../packages/runtime/security.js";
import {
  createRoomCall,
  type RoomMediaSession,
} from "../../apps/web/src/room-call.js";

test("native recording consent requires current two-party approval and cannot replay authorization after revoke", async () => {
  const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(target.hostname, "127.0.0.1");
  assert.equal(target.port, "5449");
  assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const bootstrap = await openDatabase({
    name: "recording-bootstrap",
    postgresUrl: target.href,
  });
  await bootstrap.exec("CREATE SCHEMA room_recording_fixture");
  await bootstrap.close();
  target.searchParams.set("options", "-csearch_path=room_recording_fixture");
  const db = await openDatabase({
    name: "recording-native",
    postgresUrl: target.href,
  });
  const a: Principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner",
    },
    b: Principal = { ...a, userId: randomUUID(), sessionId: randomUUID() };
  const code = (expected: string) => (error: unknown) =>
    error instanceof AppError && error.code === expected;
  try {
    const r = await createCommunityRepository(db);
    const { createCommunityRoomMediaStore } =
      await import("../../apps/community/room-media.js");
    const media = await createCommunityRoomMediaStore(db);
    assert.equal(
      typeof media.requestRecording,
      "function",
      "Recording needs actual current two-party server transitions, not a preference or daily acknowledgement",
    );
    for (const p of [a, b])
      await r.enqueue(p, { mode: "ranked", language: "en" });
    const historical = (await r.current(a)).match!.id;
    for (const p of [a, b]) await r.ready(p, historical);
    for (const p of [a, b]) await r.submit(p, historical, {});
    const history = async () => ({
      grades: (
        await db.query(
          "SELECT * FROM match_submissions ORDER BY match_id,user_id",
        )
      ).rows,
      ranks: (
        await db.query("SELECT * FROM ranked_results ORDER BY match_id,user_id")
      ).rows,
    });
    const before = await history();
    assert.equal(before.grades.length, 2);
    assert.equal(before.ranks.length, 2);
    for (const p of [a, b])
      await r.enqueue(p, { mode: "practice", language: "en" });
    const room = (await r.current(a)).match!.id;
    for (const p of [a, b]) await r.ready(p, room);
    let ea = randomUUID(),
      eb = randomUUID();
    await media.claim(a, room, ea);
    await media.claim(b, room, eb);
    const base = (await media.state(a, room, ea)).consentRevision;
    const ra = {
        requestId: randomUUID(),
        kind: "audio" as const,
        expectedRevision: base,
      },
      rb = {
        requestId: randomUUID(),
        kind: "video" as const,
        expectedRevision: base,
      };
    const race = await Promise.allSettled([
      media.requestRecording(a, room, ea, ra),
      media.requestRecording(b, room, eb, rb),
    ]);
    assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
    assert.equal(
      race.filter(
        (x) =>
          x.status === "rejected" &&
          ["MEDIA_RECORDING_BUSY", "MEDIA_CONSENT_CHANGED"].some((n) =>
            code(n)(x.reason),
          ),
      ).length,
      1,
    );
    const winner = race.find((x) => x.status === "fulfilled")!;
    assert.equal(winner.status, "fulfilled");
    const requested = winner.value,
      own = requested.requesterId === a.userId ? a : b,
      peer = own === a ? b : a;
    const epoch = (p: Principal) => (p === a ? ea : eb),
      original = own === a ? ra : rb;
    assert.equal(requested.state, "requested");
    assert.equal(requested.participants.filter((p) => p.allowed).length, 1);
    assert.equal(
      recordingGrantIsCurrent(
        requested,
        await media.state(own, room, epoch(own)),
      ),
      false,
    );
    assert.deepEqual(
      await media.requestRecording(own, room, epoch(own), original),
      requested,
    );
    await assert.rejects(
      media.requestRecording(own, room, epoch(own), {
        ...original,
        kind: original.kind === "audio" ? "video" : "audio",
      }),
      code("IDEMPOTENCY_CONFLICT"),
    );
    await assert.rejects(
      media.startRecording(own, room, epoch(own), {
        requestId: requested.requestId,
        expectedRevision: requested.revision,
      }),
      code("MEDIA_CONSENT_PENDING"),
    );
    const decision = {
      requestId: requested.requestId,
      expectedRevision: requested.revision,
      allow: true,
    };
    await assert.rejects(
      media.decideRecording(own, room, epoch(own), decision),
      code("MEDIA_RECORDING_NOT_PEER"),
    );
    await assert.rejects(
      media.decideRecording(peer, room, epoch(peer), {
        ...decision,
        expectedRevision: requested.revision + 1,
      }),
      code("MEDIA_CONSENT_CHANGED"),
    );
    const approved = await media.decideRecording(
      peer,
      room,
      epoch(peer),
      decision,
    );
    assert.equal(approved.state, "approved");
    assert.equal(approved.expiresAt, requested.expiresAt);
    assert.deepEqual(
      await media.decideRecording(peer, room, epoch(peer), decision),
      approved,
    );
    await assert.rejects(
      media.decideRecording(peer, room, epoch(peer), {
        ...decision,
        allow: false,
      }),
      code("IDEMPOTENCY_CONFLICT"),
    );
    const start = {
      requestId: requested.requestId,
      expectedRevision: approved.revision,
    };
    await assert.rejects(
      media.startRecording(peer, room, epoch(peer), start),
      code("MEDIA_RECORDING_NOT_REQUESTER"),
    );
    const recording = await media.startRecording(own, room, epoch(own), start);
    assert.equal(recording.state, "recording");
    assert.equal(
      recordingGrantIsCurrent(
        recording,
        await media.state(own, room, epoch(own)),
      ),
      true,
    );
    assert.deepEqual(
      await media.startRecording(own, room, epoch(own), start),
      recording,
    );
    const stopped = await media.stopRecording(peer, room, epoch(peer), {
      requestId: requested.requestId,
    });
    assert.equal(stopped.state, "stopped");
    assert.deepEqual(
      await media.stopRecording(peer, room, epoch(peer), {
        requestId: requested.requestId,
      }),
      stopped,
    );
    await assert.rejects(
      media.startRecording(own, room, epoch(own), start),
      code("MEDIA_CONSENT_ENDED"),
    );
    assert.equal(
      (await media.decideRecording(peer, room, epoch(peer), decision)).state,
      "stopped",
      "Decision replay cannot revive revoked approval",
    );
    const make = async (p = a, kind: "audio" | "video" = "audio") =>
      media.requestRecording(p, room, epoch(p), {
        requestId: randomUUID(),
        kind,
        expectedRevision: (await media.state(p, room, epoch(p)))
          .consentRevision,
      });
    const second = await make();
    const yes = await media.decideRecording(b, room, eb, {
      requestId: second.requestId,
      expectedRevision: second.revision,
      allow: true,
    });
    await media.closeSession(b, room, eb);
    eb = randomUUID();
    await media.claim(b, room, eb);
    assert.equal((await media.state(a, room, ea)).recording?.state, "stopped");
    await assert.rejects(
      media.startRecording(a, room, ea, {
        requestId: second.requestId,
        expectedRevision: yes.revision,
      }),
      code("MEDIA_CONSENT_ENDED"),
    );
    const expiring = await make();
    await db.query(
      "UPDATE community_room_recording_requests SET expires_at=clock_timestamp()+interval '150 milliseconds' WHERE room_id=$1 AND request_id=$2",
      [room, expiring.requestId],
    );
    await delay(180);
    await assert.rejects(
      media.decideRecording(b, room, eb, {
        requestId: expiring.requestId,
        expectedRevision: expiring.revision,
        allow: true,
      }),
      code("MEDIA_CONSENT_ENDED"),
    );
    assert.equal((await media.state(a, room, ea)).recording?.state, "stopped");
    const competing = await make();
    const both = await Promise.allSettled([
      media.decideRecording(b, room, eb, {
        requestId: competing.requestId,
        expectedRevision: competing.revision,
        allow: true,
      }),
      media.stopRecording(a, room, ea, { requestId: competing.requestId }),
    ]);
    assert.equal(both[1]!.status, "fulfilled");
    assert.equal((await media.state(a, room, ea)).recording?.state, "stopped");
    const usages = async (p: Principal) =>
      Number(
        (
          await db.query<{ count: string }>(
            "SELECT count(*)::text count FROM community_room_recording_requests WHERE room_id=$1 AND requester_id=$2",
            [room, p.userId],
          )
        ).rows[0]!.count,
      );
    while ((await usages(a)) < 8) {
      const item = await make();
      await media.stopRecording(a, room, ea, { requestId: item.requestId });
    }
    await assert.rejects(make(), code("MEDIA_RECORDING_LIMIT"));
    const peerRequest = await make(b, "video");
    assert.equal(
      peerRequest.state,
      "requested",
      "Other member retains their own request quota",
    );
    const peerYes = await media.decideRecording(a, room, ea, {
      requestId: peerRequest.requestId,
      expectedRevision: peerRequest.revision,
      allow: true,
    });
    const peerRecording = await media.startRecording(b, room, eb, {
      requestId: peerRequest.requestId,
      expectedRevision: peerYes.revision,
    });
    assert.equal(peerRecording.state, "recording");
    assert.equal(
      (
        await media.stopRecording(a, room, ea, {
          requestId: peerRequest.requestId,
        })
      ).state,
      "stopped",
      "Creation quota cannot block withdrawal",
    );
    const deniedRequest = await make(b);
    const denied = await media.decideRecording(a, room, ea, {
      requestId: deniedRequest.requestId,
      expectedRevision: deniedRequest.revision,
      allow: false,
    });
    assert.equal(denied.state, "denied");
    await assert.rejects(
      media.startRecording(b, room, eb, {
        requestId: deniedRequest.requestId,
        expectedRevision: denied.revision,
      }),
      code("MEDIA_CONSENT_ENDED"),
    );
    const racingRequest = await make(b);
    const racingYes = await media.decideRecording(a, room, ea, {
      requestId: racingRequest.requestId,
      expectedRevision: racingRequest.revision,
      allow: true,
    });
    const startAndRevoke = await Promise.allSettled([
      media.startRecording(b, room, eb, {
        requestId: racingRequest.requestId,
        expectedRevision: racingYes.revision,
      }),
      media.stopRecording(a, room, ea, { requestId: racingRequest.requestId }),
    ]);
    assert.equal(startAndRevoke[1]!.status, "fulfilled");
    assert.equal(
      (await media.state(b, room, eb)).recording?.state,
      "stopped",
      "Final revoke wins whether Start was authorized before or after it",
    );
    await assert.rejects(
      media.startRecording(b, room, eb, {
        requestId: racingRequest.requestId,
        expectedRevision: racingYes.revision,
      }),
      code("MEDIA_CONSENT_ENDED"),
    );
    const leaseRequest = await make(b);
    const leaseYes = await media.decideRecording(a, room, ea, {
      requestId: leaseRequest.requestId,
      expectedRevision: leaseRequest.revision,
      allow: true,
    });
    await db.query(
      "UPDATE community_room_media_sessions SET lease_until=clock_timestamp()-interval '1 second' WHERE room_id=$1 AND user_id=$2",
      [room, a.userId],
    );
    assert.equal((await media.state(b, room, eb)).recording?.state, "stopped");
    await assert.rejects(
      media.startRecording(b, room, eb, {
        requestId: leaseRequest.requestId,
        expectedRevision: leaseYes.revision,
      }),
      code("MEDIA_CONSENT_ENDED"),
    );
    assert.equal(
      (
        await media.stopRecording(b, room, eb, {
          requestId: leaseRequest.requestId,
        })
      ).state,
      "stopped",
    );
    ea = randomUUID();
    await media.claim(a, room, ea);
    await assert.rejects(
      media.requestRecording(a, room, ea, {
        requestId: randomUUID(),
        kind: "audio",
        expectedRevision: 0,
      }),
      code("MEDIA_CONSENT_CHANGED"),
    );
    assert.deepEqual(
      await history(),
      before,
      "Consent transitions must not change actual grades or rankings",
    );
  } finally {
    await db.close();
  }
});

test("native room media HTTP traverses real Gateway Identity membership and revocation", async () => {
  const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(target.hostname, "127.0.0.1");
  assert.equal(target.port, "5449");
  assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const setup = await openDatabase({
    name: "room-http-bootstrap",
    postgresUrl: target.href,
  });
  await setup.exec(
    "CREATE SCHEMA room_http_identity; CREATE SCHEMA room_http_community",
  );
  await setup.close();
  const identityTarget = new URL(target),
    communityTarget = new URL(target);
  identityTarget.searchParams.set(
    "options",
    "-csearch_path=room_http_identity",
  );
  communityTarget.searchParams.set(
    "options",
    "-csearch_path=room_http_community",
  );
  const identityDb = await openDatabase({
    name: "room-http-identity",
    postgresUrl: identityTarget.href,
  });
  const communityDb = await openDatabase({
    name: "room-http-community",
    postgresUrl: communityTarget.href,
  });
  const secret = "room-media-real-http-fixture-secret",
    origin = "http://localhost:5173";
  const identity = await createIdentityApp({ db: identityDb, secret });
  const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 });
  const community = await createCommunityApp({
    db: communityDb,
    secret,
    services: { identity: identityUrl },
    examObservations: { enabled: false },
    media: {
      enabled: true,
      ice: {
        urls: [
          "stun:stun.example.invalid:3478",
          "turns:turn.example.invalid:443?transport=tcp",
        ],
        transportPolicy: "all",
        turnSecret: "native-fixture-turn-secret-not-a-provider",
      },
    },
  });
  const communityUrl = await community.listen({ host: "127.0.0.1", port: 0 });
  const gateway = createGatewayApp({
    secret,
    origin,
    services: { identity: identityUrl, community: communityUrl },
  });
  const call = (
    cookie: string,
    path: string,
    method: "GET" | "POST" = "GET",
    payload?: object,
    locale = "en",
  ) =>
    gateway.inject({
      method,
      url: `/api/v1${path}`,
      headers: { cookie, origin, "accept-language": locale },
      ...(payload === undefined ? {} : { payload }),
    });
  try {
    const accounts: { id: string; cookie: string; principal: Principal }[] = [];
    for (let i = 0; i < 3; i++) {
      const response = await gateway.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        headers: { origin },
        payload: {
          name: `Room member ${i}`,
          email: `room-http-${i}@example.invalid`,
          password: "private-room-fixture-password",
          dateOfBirth: "2000-01-01",
        },
      });
      assert.equal(response.statusCode, 201, response.body);
      const cookie = String(response.headers["set-cookie"]).split(";")[0]!;
      const inspected = await identity.inject({
        method: "POST",
        url: "/v1/auth/session",
        headers: { "x-internal-key": secret, "x-service-name": "gateway" },
        payload: { token: cookie.slice("polyglot_session=".length) },
      });
      assert.equal(inspected.statusCode, 200);
      accounts.push({
        id: response.json().data.user.id,
        cookie,
        principal: inspected.json().data.principal,
      });
    }
    const [a, b, foreign] = accounts as [
      (typeof accounts)[number],
      (typeof accounts)[number],
      (typeof accounts)[number],
    ];
    for (const member of [a, b])
      assert.equal(
        (
          await call(member.cookie, "/matchmaking", "POST", {
            mode: "practice",
            language: "en",
          })
        ).statusCode,
        200,
      );
    const room = (await call(a.cookie, "/matchmaking")).json().data.match
      .id as string;
    const path = `/rooms/${room}/media`,
      epochA = randomUUID(),
      epochB = randomUUID();
    for (const member of [a, b])
      assert.equal(
        (await call(member.cookie, `/matches/${room}/ready`, "POST", {}))
          .statusCode,
        200,
      );
    const claim = await call(a.cookie, `${path}/session`, "POST", {
      sessionEpoch: epochA,
    });
    assert.equal(
      claim.statusCode,
      200,
      "The room media session must be implemented through authenticated Gateway and Community HTTP: " +
        claim.body,
    );
    assert.equal(claim.json().data.ownerId, a.id);
    assert.equal(claim.json().data.sessionEpoch, epochA);
    assert.equal(claim.headers["cache-control"], "no-store");
    const ice = claim.json().data.ice;
    assert.equal(
      validMediaIceConfiguration(ice, claim.json().data.serverTime),
      true,
    );
    assert.deepEqual(
      ice.iceServers.map((s: { urls: string[] }) => s.urls[0]),
      [
        "stun:stun.example.invalid:3478",
        "turns:turn.example.invalid:443?transport=tcp",
      ],
    );
    const issued = ice.iceServers[1];
    assert.equal(
      issued.credential,
      createHmac("sha1", "native-fixture-turn-secret-not-a-provider")
        .update(issued.username)
        .digest("base64"),
    );
    for (const privateValue of [
      a.id,
      room,
      epochA,
      "native-fixture-turn-secret-not-a-provider",
    ])
      assert.ok(!JSON.stringify(ice).includes(privateValue));
    assert.equal(
      (
        await call(a.cookie, `${path}/session`, "POST", {
          sessionEpoch: epochA,
          iceServers: [{ urls: "stun:attacker.invalid" }],
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/session`, "POST", {
          sessionEpoch: epochB,
        })
      ).statusCode,
      200,
    );
    const state = await call(
      a.cookie,
      `${path}/session?sessionEpoch=${epochA}`,
    );
    assert.equal(state.statusCode, 200, state.body);
    assert.equal(state.json().data.peer.sessionEpoch, epochB);
    assert.equal(state.json().data.peer.userId, b.id);
    const offer = {
      requestId: randomUUID(),
      toSessionEpoch: epochB,
      kind: "offer",
      data: { type: "offer", sdp: "v=0\r\ns=private-http-offer\r\n" },
    };
    const receipt = await call(a.cookie, `${path}/signals`, "POST", {
      sessionEpoch: epochA,
      signal: offer,
    });
    assert.equal(receipt.statusCode, 200, receipt.body);
    assert.deepEqual(
      (
        await call(a.cookie, `${path}/signals`, "POST", {
          sessionEpoch: epochA,
          signal: offer,
        })
      ).json().data,
      receipt.json().data,
    );
    const incoming = await call(
      b.cookie,
      `${path}/signals?sessionEpoch=${epochB}&after=0`,
    );
    assert.equal(incoming.statusCode, 200, incoming.body);
    assert.equal(incoming.json().data.items.length, 1);
    assert.deepEqual(incoming.json().data.items[0].signal, offer);
    assert.equal(incoming.headers["cache-control"], "no-store");
    const recordingBody = {
      sessionEpoch: epochA,
      requestId: randomUUID(),
      kind: "audio",
      expectedRevision: state.json().data.consentRevision,
    };
    const requested = await call(
      a.cookie,
      `${path}/recordings/request`,
      "POST",
      recordingBody,
    );
    assert.equal(
      requested.statusCode,
      200,
      "Real recording consent needs authenticated HTTP routes: " +
        requested.body,
    );
    assert.equal(requested.json().data.state, "requested");
    const decisionBody = {
      sessionEpoch: epochB,
      requestId: recordingBody.requestId,
      expectedRevision: requested.json().data.revision,
      allow: true,
    };
    assert.equal(
      (
        await call(a.cookie, `${path}/recordings/start`, "POST", {
          sessionEpoch: epochA,
          requestId: recordingBody.requestId,
          expectedRevision: requested.json().data.revision,
        })
      ).json().error.code,
      "MEDIA_CONSENT_PENDING",
    );
    assert.equal(
      (
        await call(a.cookie, `${path}/recordings/decision`, "POST", {
          ...decisionBody,
          sessionEpoch: epochA,
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/recordings/decision`, "POST", {
          ...decisionBody,
          allow: "true",
        })
      ).statusCode,
      400,
      "A coerced string must not become recording consent",
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/recordings/decision`, "POST", {
          ...decisionBody,
          expectedRevision: String(decisionBody.expectedRevision),
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/recordings/decision`, "POST", {
          ...decisionBody,
          participants: [a.id, b.id],
        })
      ).statusCode,
      400,
    );
    const approved = await call(
      b.cookie,
      `${path}/recordings/decision`,
      "POST",
      decisionBody,
    );
    assert.equal(approved.statusCode, 200, approved.body);
    assert.equal(approved.json().data.state, "approved");
    const startBody = {
      sessionEpoch: epochA,
      requestId: recordingBody.requestId,
      expectedRevision: approved.json().data.revision,
    };
    const recording = await call(
      a.cookie,
      `${path}/recordings/start`,
      "POST",
      startBody,
    );
    assert.equal(recording.statusCode, 200, recording.body);
    assert.equal(recording.json().data.state, "recording");
    assert.deepEqual(
      (
        await call(a.cookie, `${path}/recordings/start`, "POST", startBody)
      ).json().data,
      recording.json().data,
    );
    assert.equal(
      (
        await call(foreign.cookie, `${path}/recordings/stop`, "POST", {
          sessionEpoch: epochA,
          requestId: recordingBody.requestId,
        })
      ).statusCode,
      404,
    );
    const revoked = await call(b.cookie, `${path}/recordings/stop`, "POST", {
      sessionEpoch: epochB,
      requestId: recordingBody.requestId,
    });
    assert.equal(revoked.statusCode, 200, revoked.body);
    assert.equal(revoked.json().data.state, "stopped");
    const oldStart = await call(
      a.cookie,
      `${path}/recordings/start`,
      "POST",
      startBody,
      "vi",
    );
    assert.equal(oldStart.statusCode, 409);
    assert.equal(oldStart.json().error.code, "MEDIA_CONSENT_ENDED");
    assert.match(oldStart.json().error.message, /ghi|đồng ý/i);
    assert.equal(
      (await call(a.cookie, `${path}/session?sessionEpoch=${epochA}`)).json()
        .data.recording.state,
      "stopped",
    );
    assert.equal(
      (
        await call(a.cookie, `${path}/recordings/request`, "POST", {
          ...recordingBody,
          kind: "x".repeat(2048),
        })
      ).statusCode,
      413,
    );
    assert.equal(
      (
        await call(a.cookie, `${path}/signals?sessionEpoch=${epochA}&after=0`)
      ).json().data.items.length,
      0,
    );
    const invalid = [
      {
        sessionEpoch: epochA,
        signal: { ...offer, data: { ...offer.data, type: "answer" } },
      },
      {
        sessionEpoch: epochA,
        signal: {
          ...offer,
          kind: "candidate",
          data: { candidate: "", sdpMLineIndex: "0" },
        },
      },
      { sessionEpoch: epochA, signal: { ...offer, userId: b.id } },
      { sessionEpoch: epochA, signal: offer, userId: a.id },
      {
        sessionEpoch: epochA,
        signal: {
          ...offer,
          data: {
            type: "offer",
            sdp: "v=0" + "中".repeat(MEDIA_LIMITS.sdpBytes / 3),
          },
        },
      },
    ];
    for (const body of invalid)
      assert.equal(
        (await call(a.cookie, `${path}/signals`, "POST", body)).statusCode,
        400,
      );
    assert.equal(
      (
        await call(a.cookie, `${path}/session`, "POST", {
          sessionEpoch: epochA,
          serverTime: "2099-01-01",
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await call(
          a.cookie,
          `${path}/signals?sessionEpoch=${epochA}&after=0&userId=${b.id}`,
        )
      ).statusCode,
      400,
    );
    for (const cursor of ["-1", "1.5", "1000001", "junk"])
      assert.equal(
        (
          await call(
            a.cookie,
            `${path}/signals?sessionEpoch=${epochA}&after=${cursor}`,
          )
        ).statusCode,
        400,
      );
    assert.equal(
      (
        await call(a.cookie, `${path}/signals`, "POST", {
          sessionEpoch: epochA,
          signal: {
            ...offer,
            data: { type: "offer", sdp: "v=0" + "x".repeat(300000) },
          },
        })
      ).statusCode,
      413,
    );
    assert.equal(
      (
        await call(foreign.cookie, `${path}/session`, "POST", {
          sessionEpoch: randomUUID(),
        })
      ).statusCode,
      404,
    );
    await identityDb.query("UPDATE users SET role='admin' WHERE id=$1", [
      foreign.id,
    ]);
    assert.equal(
      (await call(foreign.cookie, `${path}/session?sessionEpoch=${epochA}`))
        .statusCode,
      404,
      "Admin role does not bypass room membership",
    );
    const stalePeer = await call(
      a.cookie,
      `${path}/signals`,
      "POST",
      {
        sessionEpoch: epochA,
        signal: {
          ...offer,
          requestId: randomUUID(),
          toSessionEpoch: randomUUID(),
        },
      },
      "vi",
    );
    assert.equal(stalePeer.statusCode, 409);
    assert.equal(stalePeer.json().error.code, "MEDIA_PEER_CHANGED");
    assert.match(stalePeer.json().error.message, /kết nối|phiên|bạn/i);
    const otherSession = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin },
      payload: {
        email: "room-http-0@example.invalid",
        password: "private-room-fixture-password",
      },
    });
    assert.equal(otherSession.statusCode, 200);
    const otherCookie = String(otherSession.headers["set-cookie"]).split(
      ";",
    )[0]!;
    assert.equal(
      (await call(otherCookie, `${path}/session?sessionEpoch=${epochA}`)).json()
        .error.code,
      "MEDIA_SESSION_ENDED",
    );
    assert.equal(
      (
        await call(otherCookie, `${path}/session`, "POST", {
          sessionEpoch: randomUUID(),
        })
      ).json().error.code,
      "MEDIA_WRITER_BUSY",
    );
    let liveSession: RoomMediaSession | null = null,
      clientStopped = 0;
    const clientErrors: string[] = [];
    let receiptDone!: () => void;
    let peerIce: RTCConfiguration | undefined;
    const closeReceipt = new Promise<void>((resolve) => {
      receiptDone = resolve;
    });
    const client = createRoomCall({
      ownerId: a.id,
      roomId: room,
      sessionEpoch: epochA,
      request: async (route, method, body) => {
        const response = await call(
          a.cookie,
          route,
          method as "GET" | "POST",
          body as object | undefined,
        );
        if (response.statusCode >= 400) {
          const error = Object.assign(new Error(response.json().error.code), {
            status: response.statusCode,
          });
          throw error;
        }
        if (route.endsWith("/session/close")) receiptDone();
        return response.json().data;
      },
      peerFactory: (options) => {
        peerIce = options.configuration;
        return {
          revokeRecording: () => false,
          publish: async () => {},
          receive: async () => {},
          close: () => {},
        };
      },
      onSession: (value) => {
        liveSession = value;
      },
      onState: () => {},
      onRemoteTracks: () => {},
      onError: (error) => clientErrors.push(error.message),
      onStop: () => {
        clientStopped++;
      },
    });
    try {
      await client.start();
      assert.ok(liveSession);
      assert.deepEqual(
        peerIce?.iceServers?.map((s) => s.urls),
        ice.iceServers.map((s: { urls: string[] }) => s.urls),
      );
      assert.ok(peerIce?.iceServers?.[1]?.credential);
      const requestId = randomUUID();
      const requested = await client.recordingCommand({
        action: "request",
        requestId,
        expectedRevision: (liveSession as RoomMediaSession).consentRevision,
        kind: "audio",
      });
      assert.equal(requested.recording?.state, "requested");
      const approved = await call(
        b.cookie,
        `${path}/recordings/decision`,
        "POST",
        {
          sessionEpoch: epochB,
          requestId,
          expectedRevision: requested.recording!.revision,
          allow: true,
        },
      );
      assert.equal(approved.statusCode, 200, approved.body);
      const permission = await client.authorizeRecording(
        requestId,
        approved.json().data.revision,
        new AbortController().signal,
      );
      assert.equal(permission.grant.state, "recording");
      assert.equal(permission.current.ownerId, a.id);
      assert.equal(permission.grant.requestId, requestId);
      assert.equal(
        recordingGrantIsCurrent(permission.grant, permission.current),
        true,
        "Browser call adapter accepts only actual fresh Identity/Gateway/Community recording state",
      );
      const withdrawn = await call(
        b.cookie,
        `${path}/recordings/stop`,
        "POST",
        { sessionEpoch: epochB, requestId },
      );
      assert.equal(withdrawn.statusCode, 200);
      await client.recordingCommand({ action: "stop", requestId });
      assert.equal(client.recordingAuthority(), null);
      await assert.rejects(
        client.authorizeRecording(
          requestId,
          approved.json().data.revision,
          new AbortController().signal,
        ),
        (error) =>
          error instanceof Error && error.message === "MEDIA_CONSENT_ENDED",
      );
      assert.equal(
        clientStopped,
        0,
        "Benign real recording revocation409 does not disconnect practice",
      );
      assert.deepEqual(clientErrors, []);
    } finally {
      client.close();
      await Promise.race([
        closeReceipt,
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(Error("Missing actual owned close receipt")),
            1500,
          ),
        ),
      ]);
    }
    assert.equal(
      (await call(a.cookie, "/auth/logout", "POST", {})).statusCode,
      200,
    );
    assert.equal(
      (await call(a.cookie, `${path}/signals?sessionEpoch=${epochA}&after=0`))
        .statusCode,
      401,
    );
    const oldAssertion = await community.inject({
      url: `/v1${path}/session?sessionEpoch=${epochA}`,
      headers: {
        authorization: `Bearer ${signAssertion(a.principal, secret)}`,
      },
    });
    assert.equal(
      oldAssertion.statusCode,
      401,
      "Previously signed assertion still requires current actual Identity authority",
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/session/close`, "POST", {
          sessionEpoch: epochB,
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/session/close`, "POST", {
          sessionEpoch: epochB,
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await call(b.cookie, `${path}/signals?sessionEpoch=${epochB}&after=0`)
      ).json().error.code,
      "MEDIA_SESSION_ENDED",
    );
    const paused = await createCommunityApp({
      db: communityDb,
      secret,
      services: { identity: identityUrl },
      examObservations: { enabled: false },
      media: { enabled: false },
    });
    try {
      const off = await paused.inject({
        method: "POST",
        url: `/v1${path}/session`,
        headers: {
          authorization: `Bearer ${signAssertion(b.principal, secret)}`,
        },
        payload: { sessionEpoch: randomUUID() },
      });
      assert.equal(
        off.statusCode,
        503,
        "Pausing media denies room routes even after their tables exist",
      );
      assert.equal(off.json().error.code, "MEDIA_UNAVAILABLE");
    } finally {
      await paused.close();
    }
    assert.equal(
      (
        await communityDb.query(
          "SELECT 1 FROM schema_migrations WHERE version='community-004' OR version LIKE 'learning-%'",
        )
      ).rows.length,
      0,
    );
  } finally {
    await gateway.close();
    await community.close();
    await identity.close();
    await communityDb.close();
    await identityDb.close();
  }
});

test("native room media leases and directed signals preserve membership epochs retry budgets and actual match results", async (t) => {
  const module = await import("../../apps/community/room-media.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.createCommunityRoomMediaStore,
    "function",
    "Real room media must bind actual active Community matches rather than a cosmetic availability flag",
  );
  const url = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5449");
  assert.match(url.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "room-media-native",
    postgresUrl: url.href,
  });
  const a: Principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner",
    },
    b: Principal = { ...a, userId: randomUUID(), sessionId: randomUUID() },
    foreign: Principal = { ...a, userId: randomUUID(), role: "admin" };
  const code = (name: string) => (error: unknown) =>
    error instanceof AppError && error.code === name;
  try {
    const community = await createCommunityRepository(db);
    const media = await module!.createCommunityRoomMediaStore(db);
    for (const p of [a, b])
      await community.enqueue(p, { mode: "ranked", language: "en" });
    const historicalId = (await community.current(a)).match!.id;
    for (const p of [a, b]) await community.ready(p, historicalId);
    for (const p of [a, b]) await community.submit(p, historicalId, {});
    for (const p of [a, b])
      await community.enqueue(p, { mode: "practice", language: "en" });
    const id = (await community.current(a)).match!.id;
    await assert.rejects(
      media.claim(a, id, randomUUID()),
      code("MEDIA_ROOM_NOT_ACTIVE"),
    );
    for (const p of [a, b]) await community.ready(p, id);
    const snapshot = async () => ({
      match: (
        await db.query("SELECT to_jsonb(m) AS row FROM matches m WHERE id=$1", [
          id,
        ])
      ).rows,
      submissions: (
        await db.query(
          "SELECT * FROM match_submissions ORDER BY match_id,user_id",
        )
      ).rows,
      ranks: (
        await db.query("SELECT * FROM ranked_results ORDER BY match_id,user_id")
      ).rows,
      restrictions: (await db.query("SELECT * FROM restrictions ORDER BY id"))
        .rows,
    });
    const before = await snapshot();
    assert.equal(before.submissions.length, 2);
    assert.equal(before.ranks.length, 2);
    const epochs = [randomUUID(), randomUUID()];
    const claims = await Promise.allSettled(
      epochs.map((epoch) => media.claim(a, id, epoch)),
    );
    assert.equal(
      claims.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(
      claims.filter(
        (result) =>
          result.status === "rejected" &&
          code("MEDIA_WRITER_BUSY")(result.reason),
      ).length,
      1,
    );
    const first = claims.find((result) => result.status === "fulfilled")!;
    assert.equal(first.status, "fulfilled");
    const epochA = first.value.sessionEpoch;
    assert.equal(first.value.peer, null);
    const epochB = randomUUID();
    const peer = await media.claim(b, id, epochB);
    assert.equal(peer.peer?.sessionEpoch, epochA);
    const current = await media.state(a, id, epochA);
    assert.equal(current.peer?.sessionEpoch, epochB);
    assert.notEqual(current.polite, peer.polite);
    assert.ok(Date.parse(current.leaseUntil) > Date.parse(current.serverTime));
    assert.ok(
      Date.parse(current.leaseUntil) - Date.parse(current.serverTime) <=
        MEDIA_LIMITS.leaseSeconds * 1000,
    );
    await assert.rejects(
      media.claim(foreign, id, randomUUID()),
      code("ROOM_NOT_FOUND"),
    );
    await assert.rejects(
      media.state({ ...a, sessionId: randomUUID() }, id, epochA),
      code("MEDIA_SESSION_ENDED"),
    );
    const offer = {
      requestId: randomUUID(),
      toSessionEpoch: epochB,
      kind: "offer",
      data: { type: "offer", sdp: "v=0\r\ns=owned-private-offer\r\n" },
    };
    const simultaneous = await Promise.all([
      media.signal(a, id, epochA, offer),
      media.signal(a, id, epochA, offer),
    ]);
    const receipt = simultaneous[0];
    assert.deepEqual(simultaneous[1], receipt);
    assert.deepEqual(await media.signal(a, id, epochA, offer), receipt);
    await assert.rejects(
      media.signal(a, id, epochA, {
        ...offer,
        data: { ...offer.data, sdp: "v=0\r\ns=changed\r\n" },
      }),
      code("IDEMPOTENCY_CONFLICT"),
    );
    const received = await media.signals(b, id, epochB, 0);
    assert.equal(received.items.length, 1);
    assert.deepEqual(received.items[0].signal, offer);
    assert.equal(received.items[0].fromSessionEpoch, epochA);
    assert.equal((await media.signals(a, id, epochA, 0)).items.length, 0);
    assert.equal(
      (await media.signals(b, id, epochB, receipt.sequence)).items.length,
      0,
    );
    await assert.rejects(
      media.signals(foreign, id, randomUUID(), 0),
      code("ROOM_NOT_FOUND"),
    );
    await assert.rejects(
      media.signals(a, id, epochA, -1),
      code("INVALID_INPUT"),
    );
    await assert.rejects(
      media.signal(a, id, epochA, {
        ...offer,
        requestId: randomUUID(),
        toSessionEpoch: randomUUID(),
      }),
      code("MEDIA_PEER_CHANGED"),
    );
    const renewed = await media.claim(a, id, epochA);
    assert.equal(
      renewed.consentRevision,
      current.consentRevision,
      "Heartbeat renewal must not silently invalidate current consent",
    );
    assert.ok(Date.parse(renewed.leaseUntil) >= Date.parse(current.leaseUntil));
    t.mock.method(Date, "now", () => 4102444800000);
    assert.ok(
      Date.parse((await media.claim(a, id, epochA)).serverTime) < 2000000000000,
      "Client Date2099 cannot become lease authority",
    );
    t.mock.restoreAll();
    const previousConsent = renewed.consentRevision;
    await media.closeSession(a, id, epochA);
    await assert.rejects(
      media.claim(a, id, epochA),
      code("MEDIA_SESSION_ENDED"),
    );
    assert.equal((await media.state(b, id, epochB)).peer, null);
    let nextEpoch = randomUUID();
    const replaced = await media.claim(a, id, nextEpoch);
    assert.ok(replaced.consentRevision > previousConsent);
    await assert.rejects(
      media.claim(a, id, epochA),
      code("MEDIA_SESSION_ENDED"),
    );
    await assert.rejects(
      media.signal(a, id, epochA, offer),
      code("MEDIA_SESSION_ENDED"),
    );
    await media.claim(b, id, epochB);
    const candidate = {
      requestId: randomUUID(),
      toSessionEpoch: epochB,
      kind: "candidate",
      data: {
        candidate: "candidate:1 1 UDP 1 127.0.0.1 5000 typ host",
        sdpMid: "0",
        sdpMLineIndex: 0,
      },
    };
    let firstCandidate;
    for (let i = 0; i < MEDIA_LIMITS.signalsPerEpoch; i++) {
      if (i % 16 === 0) {
        await media.claim(a, id, nextEpoch);
        await media.claim(b, id, epochB);
      }
      const result = await media.signal(
        a,
        id,
        nextEpoch,
        i === 0 ? candidate : { ...candidate, requestId: randomUUID() },
      );
      firstCandidate ??= result;
    }
    await assert.rejects(
      media.signal(a, id, nextEpoch, { ...candidate, requestId: randomUUID() }),
      code("MEDIA_SIGNAL_LIMIT"),
    );
    assert.deepEqual(
      await media.signal(a, id, nextEpoch, candidate),
      firstCandidate,
      "Accepted duplicate is checked before the lifetime quota",
    );
    assert.deepEqual(
      await media.signal(a, id, nextEpoch.toUpperCase(), {
        ...candidate,
        requestId: candidate.requestId.toUpperCase(),
        toSessionEpoch: candidate.toSessionEpoch.toUpperCase(),
        data: { ...candidate.data, usernameFragment: null },
      }),
      firstCandidate,
    );
    const page = await media.signals(b, id, epochB, 0);
    assert.equal(page.items.length, MEDIA_LIMITS.signalPage);
    assert.ok(page.nextCursor > 0);
    await db.query(
      "UPDATE community_room_media_signals SET expires_at=clock_timestamp()-interval '1 second' WHERE room_id=$1",
      [id],
    );
    assert.equal((await media.signals(b, id, epochB, 0)).items.length, 0);
    assert.deepEqual(
      await media.signal(a, id, nextEpoch, candidate),
      firstCandidate,
      "Raw expiry does not delete the exact response receipt",
    );
    await assert.rejects(
      media.signal(a, id, nextEpoch, { ...candidate, requestId: randomUUID() }),
      code("MEDIA_SIGNAL_LIMIT"),
    );
    const reply = {
      requestId: randomUUID(),
      toSessionEpoch: nextEpoch,
      kind: "answer",
      data: { type: "answer", sdp: "v=0\r\ns=private-answer\r\n" },
    };
    let firstReply;
    for (let i = 0; i < MEDIA_LIMITS.descriptionsPerEpoch; i++) {
      const accepted = await media.signal(
        b,
        id,
        epochB,
        i === 0 ? reply : { ...reply, requestId: randomUUID() },
      );
      firstReply ??= accepted;
    }
    await assert.rejects(
      media.signal(b, id, epochB, { ...reply, requestId: randomUUID() }),
      code("MEDIA_SIGNAL_LIMIT"),
    );
    assert.deepEqual(await media.signal(b, id, epochB, reply), firstReply);
    assert.deepEqual(
      await snapshot(),
      before,
      "Media metadata cannot mutate actual match/grading/rank/restriction data",
    );
    for (let used = 2; used < 16; used++) {
      await media.closeSession(a, id, nextEpoch);
      nextEpoch = randomUUID();
      await media.claim(a, id, nextEpoch);
    }
    await media.closeSession(a, id, nextEpoch);
    await assert.rejects(
      media.claim(a, id, randomUUID()),
      code("MEDIA_SESSION_LIMIT"),
    );
    await db.query(
      "UPDATE matches SET deadline=clock_timestamp()-interval '1 second' WHERE id=$1",
      [id],
    );
    await assert.rejects(media.claim(b, id, epochB), code("MEDIA_ROOM_CLOSED"));
    for (const p of [a, b])
      await community.enqueue(p, { mode: "practice", language: "en" });
    const timedRoom = (await community.current(a)).match!.id;
    for (const p of [a, b]) await community.ready(p, timedRoom);
    const timedEpoch = randomUUID();
    await media.claim(a, timedRoom, timedEpoch);
    const restrictionId = randomUUID();
    await db.query(
      "INSERT INTO restrictions(id,user_id,actor,reason,until_at) VALUES($1,$2,$3,'fixture restriction',clock_timestamp()+interval '1 hour')",
      [restrictionId, b.userId, foreign.userId],
    );
    await assert.rejects(
      media.state(a, timedRoom, timedEpoch),
      code("COMMUNITY_RESTRICTED"),
    );
    await db.query("DELETE FROM restrictions WHERE id=$1", [restrictionId]);
    await db.query("INSERT INTO blocks(user_id,target_id) VALUES($1,$2)", [
      b.userId,
      a.userId,
    ]);
    await assert.rejects(
      media.state(a, timedRoom, timedEpoch),
      code("PARTNER_BLOCKED"),
    );
    await db.query("DELETE FROM blocks WHERE user_id=$1 AND target_id=$2", [
      b.userId,
      a.userId,
    ]);
    await db.query(
      "UPDATE matches SET deadline=clock_timestamp()+interval '2 seconds' WHERE id=$1",
      [timedRoom],
    );
    let locked!: () => void, unlock!: () => void;
    const holding = new Promise<void>((resolve) => {
      locked = resolve;
    });
    const release = new Promise<void>((resolve) => {
      unlock = resolve;
    });
    const blocker = db.transaction(async (tx) => {
      await tx.query(
        "SELECT 1 FROM community_room_media WHERE room_id=$1 FOR UPDATE",
        [timedRoom],
      );
      locked();
      await release;
    });
    try {
      await holding;
      const afterWait = media.claim(b, timedRoom, randomUUID()).then(
        (value) => ({ ok: true as const, value }),
        (error) => ({ ok: false as const, error }),
      );
      let confirmed = false;
      for (let i = 0; i < 100 && !confirmed; i++) {
        const waiting = await db.query<{
          waiting: boolean;
          before_deadline: boolean;
        }>(
          `SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE 'SELECT consent_revision,signal_sequence FROM community_room_media%') AS waiting,
          clock_timestamp()<deadline AS before_deadline FROM matches WHERE id=$1`,
          [timedRoom],
        );
        confirmed =
          waiting.rows[0]!.waiting && waiting.rows[0]!.before_deadline;
        if (!confirmed) await delay(10);
      }
      assert.ok(
        confirmed,
        "The media claim must be observed waiting on the actual room lock before expiry",
      );
      for (let i = 0; i < 200; i++) {
        if (
          (
            await db.query<{ expired: boolean }>(
              "SELECT clock_timestamp()>=deadline AS expired FROM matches WHERE id=$1",
              [timedRoom],
            )
          ).rows[0]!.expired
        )
          break;
        await delay(20);
      }
      unlock();
      await blocker;
      const result = await afterWait;
      assert.equal(
        result.ok,
        false,
        "Expiry must be checked after lock acquisition, not from a stale pre-wait clock",
      );
      if (!result.ok) assert.ok(code("MEDIA_ROOM_CLOSED")(result.error));
    } finally {
      unlock();
      await blocker;
    }
    const final = await snapshot();
    assert.deepEqual(final.submissions, before.submissions);
    assert.deepEqual(final.ranks, before.ranks);
  } finally {
    t.mock.restoreAll();
    await db.close();
  }
});
