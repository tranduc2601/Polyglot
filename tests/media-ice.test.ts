import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { AppError, signAssertion } from "../packages/runtime/security.js";
import { registerCommunityMediaRoutes } from "../apps/community/media.js";

const load = () => import("../apps/community/media-ice.js").catch(() => null);
const contract = () =>
  import("../packages/contracts/media-ice.js").catch(() => null);
const serverTime = "2026-10-21T00:00:00.000Z",
  turnSecret = "fixture-turn-secret-not-a-real-provider-key";
const scope = {
  userId: randomUUID(),
  roomId: randomUUID(),
  sessionEpoch: randomUUID(),
  serverTime,
};
test("ICE defaults contact no external server and invalid operator settings never echo secrets", async () => {
  const m = await load();
  assert.ok(m?.createMediaIceIssuer, "Missing operator configuration path");
  assert.deepEqual(
    m.createMediaIceIssuer(m.mediaIceOptionsFromEnv({}))(scope),
    {
      iceServers: [],
      iceTransportPolicy: "all",
      expiresAt: "2026-10-21T00:20:00.000Z",
    },
  );
  for (const env of [
    { COMMUNITY_MEDIA_ICE_URLS: "not-json" },
    {
      COMMUNITY_MEDIA_ICE_URLS: JSON.stringify(
        Array(9).fill("stun:example.invalid:3478"),
      ),
    },
    { COMMUNITY_MEDIA_ICE_URLS: '["https://example.invalid"]' },
    { COMMUNITY_MEDIA_ICE_URLS: '["stun:example.invalid:65536"]' },
    {
      COMMUNITY_MEDIA_ICE_URLS: '["turn:user:password@example.invalid"]',
      COMMUNITY_MEDIA_TURN_SECRET: turnSecret,
    },
    { COMMUNITY_MEDIA_ICE_URLS: '["turn:example.invalid:3478"]' },
    { COMMUNITY_MEDIA_ICE_POLICY: "relay" },
    { COMMUNITY_MEDIA_ICE_POLICY: "invalid" },
    {
      COMMUNITY_MEDIA_ICE_URLS: '["turns:example.invalid:443?transport=tcp"]',
      COMMUNITY_MEDIA_TURN_SECRET: "tiny",
    },
  ])
    assert.throws(
      () => m.mediaIceOptionsFromEnv(env),
      (e) =>
        e instanceof Error &&
        e.message === "Invalid media ICE configuration" &&
        !e.message.includes(turnSecret),
    );
});
test("TURN credentials use DB time and coturn HMAC with opaque current scope", async () => {
  const m = await load(),
    c = await contract();
  assert.ok(m?.createMediaIceIssuer);
  assert.ok(c?.validMediaIceConfiguration);
  const options = m.mediaIceOptionsFromEnv({
    COMMUNITY_MEDIA_ICE_URLS:
      '["stun:stun.example.invalid:3478","turns:turn.example.invalid:443?transport=tcp"]',
    COMMUNITY_MEDIA_TURN_SECRET: turnSecret,
    COMMUNITY_MEDIA_ICE_POLICY: "relay",
  });
  const old = Date.now;
  Date.now = () => 4070908800000;
  let issued;
  try {
    issued = m.createMediaIceIssuer(options)(scope);
  } finally {
    Date.now = old;
  }
  assert.equal(issued.expiresAt, "2026-10-21T00:20:00.000Z");
  assert.equal(c.validMediaIceConfiguration(issued, serverTime), true);
  const turn = issued.iceServers[1]!;
  assert.equal(
    turn.credential,
    createHmac("sha1", turnSecret).update(turn.username!).digest("base64"),
  );
  assert.equal(
    Number(turn.username!.split(":")[0]),
    Date.parse(issued.expiresAt) / 1000,
  );
  for (const value of [
    scope.userId,
    scope.roomId,
    scope.sessionEpoch,
    turnSecret,
  ])
    assert.ok(!JSON.stringify(issued).includes(value));
  const other = m.createMediaIceIssuer(options)({
    ...scope,
    sessionEpoch: randomUUID(),
  });
  assert.notEqual(other.iceServers[1]!.username, turn.username);
  assert.equal(issued.iceServers[0]!.credential, undefined);
});
test("client ICE contract rejects stale unbounded or arbitrary configuration", async () => {
  const m = await load(),
    c = await contract();
  assert.ok(m?.createMediaIceIssuer);
  assert.ok(c?.validMediaIceConfiguration);
  const base = m.createMediaIceIssuer(m.mediaIceOptionsFromEnv({}))(scope);
  for (const value of [
    null,
    { ...base, iceTransportPolicy: ["all"] },
    { ...base, expiresAt: serverTime },
    { ...base, expiresAt: "2026-10-21T00:21:00.000Z" },
    { ...base, iceTransportPolicy: "relay" },
    { ...base, iceServers: Array(9).fill({ urls: ["stun:example.invalid"] }) },
    { ...base, secret: turnSecret },
    { ...base, iceServers: [{ urls: ["file:///secrets"] }] },
    {
      ...base,
      iceServers: [{ urls: ["turn:example.invalid"], username: "x" }],
    },
    {
      ...base,
      iceServers: [{ urls: ["stun:example.invalid"], credential: turnSecret }],
    },
  ])
    assert.equal(c.validMediaIceConfiguration(value, serverTime), false);
});
test("session HTTP adds ICE only after owned operation and rejects client server overrides", async () => {
  const m = await load();
  assert.ok(m?.mediaIceOptionsFromEnv);
  const app = createService("ice-fixture"),
    secret = "ice-http-fixture-assertion-secret";
  const p = {
    userId: scope.userId,
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  authorizeRequests(app, secret, async (principal) => principal);
  let allowed = true,
    claims = 0;
  const result = async () => {
    claims++;
    if (!allowed) throw new AppError(404, "NOT_FOUND", "Missing");
    return { serverTime, sessionEpoch: scope.sessionEpoch };
  };
  type Store = NonNullable<
    Awaited<ReturnType<Parameters<typeof registerCommunityMediaRoutes>[2]>>
  >;
  registerCommunityMediaRoutes(
    app,
    secret,
    async () =>
      ({ room: { claim: result, state: result } }) as unknown as Store,
    m.mediaIceOptionsFromEnv({
      COMMUNITY_MEDIA_ICE_URLS: '["turn:turn.example.invalid:3478"]',
      COMMUNITY_MEDIA_TURN_SECRET: turnSecret,
    }),
  );
  const url = `/v1/rooms/${scope.roomId}/media/session`,
    headers = { authorization: `Bearer ${signAssertion(p, secret)}` };
  try {
    const ok = await app.inject({
      method: "POST",
      url,
      headers,
      payload: { sessionEpoch: scope.sessionEpoch },
    });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.headers["cache-control"], "private, no-store");
    assert.ok(ok.json().data.ice.iceServers[0].credential);
    assert.ok(!ok.body.includes(turnSecret));
    const prior = claims;
    const bad = await app.inject({
      method: "POST",
      url,
      headers,
      payload: {
        sessionEpoch: scope.sessionEpoch,
        iceServers: [{ urls: "stun:attacker.invalid" }],
      },
    });
    assert.equal(bad.statusCode, 400);
    assert.equal(claims, prior);
    allowed = false;
    const denied = await app.inject({
      method: "GET",
      url: `${url}?sessionEpoch=${scope.sessionEpoch}`,
      headers,
    });
    assert.equal(denied.statusCode, 404);
    assert.ok(!denied.body.includes("credential"));
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url,
          payload: { sessionEpoch: scope.sessionEpoch },
        })
      ).statusCode,
      401,
    );
  } finally {
    await app.close();
  }
});
