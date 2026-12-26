import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../../packages/runtime/database.js";
import { createCommunityApp } from "../../apps/community/app.js";
import { createIdentityApp } from "../../apps/identity/app.js";
import { createGatewayApp } from "../../apps/gateway/app.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import {
  DEFAULT_MEDIA_PREFERENCES,
  MEDIA_LIMITS,
} from "../../packages/contracts/media-consent.js";

test("native media preferences traverse Gateway actual Identity timezone and revoked-session authority", async () => {
  const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(target.hostname, "127.0.0.1");
  assert.equal(target.port, "5449");
  assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const bootstrap = await openDatabase({
    name: "media-network-bootstrap",
    postgresUrl: target.href,
  });
  try {
    await bootstrap.exec(
      "CREATE SCHEMA media_identity_fixture; CREATE SCHEMA media_network_fixture",
    );
  } finally {
    await bootstrap.close();
  }
  const identityTarget = new URL(target),
    communityTarget = new URL(target);
  identityTarget.searchParams.set(
    "options",
    "-csearch_path=media_identity_fixture",
  );
  communityTarget.searchParams.set(
    "options",
    "-csearch_path=media_network_fixture",
  );
  const identityDb = await openDatabase({
    name: "media-identity-network",
    postgresUrl: identityTarget.href,
  });
  const communityDb = await openDatabase({
    name: "media-community-network",
    postgresUrl: communityTarget.href,
  });
  const secret = "media-real-identity-fixture-secret",
    origin = "http://localhost:5173";
  const identity = await createIdentityApp({ db: identityDb, secret });
  const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 });
  const community = await createCommunityApp({
    db: communityDb,
    secret,
    services: { identity: identityUrl },
    examObservations: { enabled: false },
    media: { enabled: true },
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
    method: "GET" | "POST" | "PATCH" = "GET",
    payload?: object,
  ) =>
    gateway.inject({
      method,
      url: `/api/v1${path}`,
      headers: { cookie, origin },
      ...(payload === undefined ? {} : { payload }),
    });
  try {
    const accounts: { id: string; cookie: string }[] = [];
    for (let i = 0; i < 2; i++) {
      const registered = await gateway.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        headers: { origin },
        payload: {
          name: `Media user ${i}`,
          email: `media-${i}@example.invalid`,
          password: "private-media-fixture-password",
          dateOfBirth: "2000-01-01",
        },
      });
      assert.equal(registered.statusCode, 201);
      accounts.push({
        id: registered.json().data.user.id,
        cookie: String(registered.headers["set-cookie"]).split(";")[0]!,
      });
    }
    const [owner, other] = accounts as [
      (typeof accounts)[number],
      (typeof accounts)[number],
    ];
    const deviceId = randomUUID(),
      path = `/media/preferences?deviceId=${deviceId}`;
    const first = await call(owner.cookie, path);
    assert.equal(first.statusCode, 200, first.body);
    assert.equal(first.json().data.warning.timezone, "Asia/Saigon");
    const changedZone = await call(owner.cookie, "/me/preferences", "PATCH", {
      timezone: "Pacific/Honolulu",
    });
    assert.equal(changedZone.statusCode, 200);
    const current = await call(owner.cookie, path);
    assert.equal(current.statusCode, 200);
    assert.equal(
      current.json().data.warning.timezone,
      "Pacific/Honolulu",
      "Community loads the actual current Identity timezone, not a client field or a fixed default",
    );
    const warning = current.json().data.warning;
    const ack = await call(owner.cookie, "/media/warning-ack", "POST", {
      deviceId,
      expectedDay: warning.day,
      expectedTimezone: warning.timezone,
    });
    assert.equal(ack.statusCode, 200, ack.body);
    assert.equal(ack.json().data.expiresAt, warning.expiresAt);
    const edited = await call(owner.cookie, "/media/preferences", "PATCH", {
      requestId: randomUUID(),
      expectedRevision: 0,
      preferences: { ...DEFAULT_MEDIA_PREFERENCES, microphone: true },
    });
    assert.equal(edited.statusCode, 200, edited.body);
    assert.equal(
      edited.json().data.preferences.recordingRequested,
      false,
      "Device preference and daily warning cannot become recording permission",
    );
    const foreign = await call(other.cookie, path);
    assert.equal(foreign.statusCode, 200);
    assert.equal(foreign.json().data.revision, 0);
    assert.equal(foreign.json().data.warning.suppressed, false);
    assert.equal(current.headers["cache-control"], "no-store");
    const inspected = await identity.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: owner.cookie.slice("polyglot_session=".length) },
    });
    assert.equal(inspected.statusCode, 200);
    const stale = inspected.json().data.principal as Principal;
    assert.equal(
      (await call(owner.cookie, "/auth/logout", "POST", {})).statusCode,
      200,
    );
    assert.equal((await call(owner.cookie, path)).statusCode, 401);
    const directStale = await community.inject({
      url: `/v1${path}`,
      headers: { authorization: `Bearer ${signAssertion(stale, secret)}` },
    });
    assert.equal(
      directStale.statusCode,
      401,
      "A previously signed internal assertion cannot bypass current Identity session revocation",
    );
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

test("native media preferences and warning suppression stay owner-bound server-dated revisioned and default-off", async (t) => {
  const module = await import("../../apps/community/media.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.createCommunityMediaStore,
    "function",
    "Media preferences require a real Community-owned server store",
  );
  const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
  assert.equal(target.hostname, "127.0.0.1");
  assert.equal(target.port, "5449");
  assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
  const db = await openDatabase({
    name: "media-preference-native",
    postgresUrl: target.href,
  });
  const owner: Principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner",
    },
    other: Principal = { ...owner, userId: randomUUID() };
  const zones = new Map<string, string>();
  const timezoneFor = async (p: Principal) =>
    zones.get(p.userId) ?? "Asia/Saigon";
  const secret = "media-preference-native-fixture-secret";
  const headers = (p = owner) => ({
    authorization: `Bearer ${signAssertion(p, secret)}`,
  });
  const deviceId = randomUUID();
  const code = (expected: string) => (error: unknown) =>
    error instanceof AppError && error.code === expected;
  try {
    const disabled = await createCommunityApp({
      db,
      secret,
      authorize: async (p) => p,
      examObservations: { enabled: false },
      media: { enabled: false, timezoneFor },
    });
    try {
      assert.equal(
        (
          await disabled.inject({
            url: `/v1/media/preferences?deviceId=${deviceId}`,
            headers: headers(),
          })
        ).statusCode,
        503,
      );
      assert.equal(
        (
          await db.query(
            "SELECT 1 FROM schema_migrations WHERE version LIKE 'community-media-%'",
          )
        ).rows.length,
        0,
        "Default-off must not install media tables",
      );
    } finally {
      await disabled.close();
    }
    const media = await module!.createCommunityMediaStore(db, { timezoneFor });
    const initial = await media.preferences(owner, deviceId);
    assert.deepEqual(initial.preferences, DEFAULT_MEDIA_PREFERENCES);
    assert.equal(initial.revision, 0);
    assert.equal(initial.warning.suppressed, false);
    assert.equal(initial.warning.timezone, "Asia/Saigon");
    assert.ok(
      Date.parse(initial.warning.expiresAt) >
        Date.parse(initial.warning.serverTime),
    );
    assert.ok(
      Date.parse(initial.warning.expiresAt) -
        Date.parse(initial.warning.serverTime) <=
        27 * 3600000,
    );
    const command = {
      requestId: randomUUID(),
      expectedRevision: 0,
      preferences: { ...DEFAULT_MEDIA_PREFERENCES, sendCamera: true },
    };
    const saved = await media.savePreferences(owner, command);
    assert.equal(saved.revision, 1);
    assert.equal(saved.preferences.sendCamera, true);
    assert.deepEqual(await media.savePreferences(owner, command), saved);
    await assert.rejects(
      media.savePreferences(owner, {
        ...command,
        preferences: DEFAULT_MEDIA_PREFERENCES,
      }),
      code("IDEMPOTENCY_CONFLICT"),
    );
    const raced = await Promise.allSettled(
      [true, false].map((microphone) =>
        media.savePreferences(owner, {
          requestId: randomUUID(),
          expectedRevision: 1,
          preferences: { ...command.preferences, microphone },
        }),
      ),
    );
    assert.equal(
      raced.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(
      raced.filter(
        (result) =>
          result.status === "rejected" &&
          code("MEDIA_PREFERENCES_CHANGED")(result.reason),
      ).length,
      1,
    );
    assert.deepEqual(
      (await media.preferences(other, deviceId)).preferences,
      DEFAULT_MEDIA_PREFERENCES,
    );
    const ack = {
      deviceId,
      expectedDay: initial.warning.day,
      expectedTimezone: initial.warning.timezone,
    };
    const acknowledged = await media.acknowledgeWarning(owner, ack);
    assert.equal(acknowledged.suppressed, true);
    assert.equal(
      acknowledged.expiresAt,
      initial.warning.expiresAt,
      "Acknowledgement ends at server local midnight, not24hours from the click",
    );
    assert.equal(
      (await media.preferences(owner, deviceId)).warning.suppressed,
      true,
    );
    assert.equal(
      (await media.preferences(other, deviceId)).warning.suppressed,
      false,
    );
    assert.equal(
      (await media.preferences(owner, randomUUID())).warning.suppressed,
      false,
    );
    t.mock.method(Date, "now", () => 4102444800000);
    assert.equal(
      (await media.acknowledgeWarning(owner, ack)).expiresAt,
      acknowledged.expiresAt,
    );
    await assert.rejects(
      media.acknowledgeWarning(owner, { ...ack, expectedDay: "2099-01-01" }),
      code("MEDIA_DAY_CHANGED"),
    );
    t.mock.restoreAll();
    zones.set(owner.userId, "America/New_York");
    const moved = await media.preferences(owner, deviceId);
    assert.equal(moved.warning.suppressed, false);
    assert.equal(moved.warning.timezone, "America/New_York");
    await assert.rejects(
      media.acknowledgeWarning(owner, ack),
      code("MEDIA_DAY_CHANGED"),
    );
    await media.acknowledgeWarning(owner, {
      ...ack,
      expectedDay: moved.warning.day,
      expectedTimezone: moved.warning.timezone,
    });
    for (let i = 1; i < MEDIA_LIMITS.devicesPerDay; i++)
      await media.acknowledgeWarning(owner, {
        deviceId: randomUUID(),
        expectedDay: moved.warning.day,
        expectedTimezone: moved.warning.timezone,
      });
    await assert.rejects(
      media.acknowledgeWarning(owner, {
        deviceId: randomUUID(),
        expectedDay: moved.warning.day,
        expectedTimezone: moved.warning.timezone,
      }),
      code("MEDIA_DEVICE_LIMIT"),
    );
    await db.query(
      "UPDATE community_media_warning_ack SET expires_at=clock_timestamp()-interval '1 second' WHERE user_id=$1",
      [owner.userId],
    );
    await media.acknowledgeWarning(owner, {
      deviceId: randomUUID(),
      expectedDay: moved.warning.day,
      expectedTimezone: moved.warning.timezone,
    });
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM community_media_warning_ack WHERE user_id=$1",
          [owner.userId],
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version IN ('community-004','learning-010','learning-011')",
        )
      ).rows.length,
      0,
    );
    await db.query(
      "INSERT INTO community_media_commands(user_id,request_id,payload_hash,response) SELECT $1,gen_random_uuid(),repeat('0',64),'{}'::jsonb FROM generate_series(1,128)",
      [other.userId],
    );
    await assert.rejects(
      media.savePreferences(other, {
        requestId: randomUUID(),
        expectedRevision: 0,
        preferences: DEFAULT_MEDIA_PREFERENCES,
      }),
      code("MEDIA_PREFERENCE_LIMIT"),
    );
    assert.deepEqual(
      await media.savePreferences(owner, command),
      saved,
      "Another account's command budget cannot block an exact replay",
    );
    await db.query(
      "UPDATE community_media_commands SET created_at=clock_timestamp()-interval '8 days' WHERE user_id=$1",
      [other.userId],
    );
    assert.equal(
      (
        await media.savePreferences(other, {
          requestId: randomUUID(),
          expectedRevision: 0,
          preferences: DEFAULT_MEDIA_PREFERENCES,
        })
      ).revision,
      1,
    );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM community_media_commands WHERE user_id=$1",
          [other.userId],
        )
      ).rows.length,
      1,
    );
    const app = await createCommunityApp({
      db,
      secret,
      authorize: async (p) => p,
      examObservations: { enabled: false },
      media: { enabled: true, timezoneFor },
    });
    try {
      const read = await app.inject({
        url: `/v1/media/preferences?deviceId=${deviceId}`,
        headers: headers(),
      });
      assert.equal(read.statusCode, 200);
      assert.equal(read.headers["cache-control"], "private, no-store");
      assert.equal(read.json().data.revision, 2);
      const coerced = await app.inject({
        method: "PATCH",
        url: "/v1/media/preferences",
        headers: headers(),
        payload: {
          requestId: randomUUID(),
          expectedRevision: 2,
          preferences: { ...DEFAULT_MEDIA_PREFERENCES, microphone: "true" },
        },
      });
      assert.equal(
        coerced.statusCode,
        400,
        "A string cannot be coerced into an affirmative device preference",
      );
      const foreign = await app.inject({
        url: `/v1/media/preferences?deviceId=${deviceId}&ownerId=${other.userId}`,
        headers: headers(),
      });
      assert.equal(foreign.statusCode, 400);
      const overposted = await app.inject({
        method: "POST",
        url: "/v1/media/warning-ack",
        headers: headers(),
        payload: { ...ack, timezone: "UTC", recordingAllowed: true },
      });
      assert.equal(overposted.statusCode, 400);
      const unauthed = await app.inject({
        url: `/v1/media/preferences?deviceId=${deviceId}`,
      });
      assert.equal(unauthed.statusCode, 401);
    } finally {
      await app.close();
    }
    const paused = await createCommunityApp({
      db,
      secret,
      authorize: async (p) => p,
      examObservations: { enabled: false },
      media: { enabled: false, timezoneFor },
    });
    try {
      assert.equal(
        (
          await paused.inject({
            url: `/v1/media/preferences?deviceId=${deviceId}`,
            headers: headers(),
          })
        ).statusCode,
        503,
        "Existing media tables must not override an explicit pause flag",
      );
    } finally {
      await paused.close();
    }
  } finally {
    t.mock.restoreAll();
    await db.close();
  }
});
