import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { AppError, signAssertion, type Principal } from "../packages/runtime/security.js";
import { createIdentityRepository } from "../apps/identity/repository.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { streakDate, ianaTimezone } from "../packages/runtime/iana-timezone.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";

test("V5A streak calendar: UTC instants use IANA midnight and DST rules", () => {
  for (const [instant, zone, expected] of [
    ["2026-01-01T09:59:59Z", "Pacific/Kiritimati", "2026-01-01"],
    ["2026-01-01T10:00:00Z", "Pacific/Kiritimati", "2026-01-02"],
    ["2026-03-08T04:59:59Z", "America/New_York", "2026-03-07"],
    ["2026-03-08T05:00:00Z", "America/New_York", "2026-03-08"],
    ["2026-03-08T07:00:00Z", "America/New_York", "2026-03-08"],
    ["2026-11-01T06:00:00Z", "America/New_York", "2026-11-01"],
  ]) assert.equal(streakDate(new Date(instant!), zone!), expected);
  assert.throws(() => ianaTimezone("+07:00"), error => error instanceof AppError && error.code === "INVALID_TIMEZONE");
});

test("V5A timezone HTTP: Gateway preserves the30day retry header and rejects client clock fields", async () => {
  const db = await openDatabase({ name: "v5a-timezone-http" }), secret = "v5a-zone-http-fixture";
  const identity = await createIdentityApp({ db, secret });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({ services: { identity: identityUrl }, secret, origin: "http://localhost:5173" });
  try {
    const signup = await identity.inject({ method: "POST", url: "/v1/auth/register", payload: {
      name: "HTTP zone fixture", email: "http-zone@example.invalid", password: "http-zone-fixture-password", dateOfBirth: "2000-01-01",
    } });
    assert.equal(signup.statusCode, 201, signup.body);
    const headers = { cookie: `polyglot_session=${signup.json().data.sessionToken}`, origin: "http://localhost:5173" };
    const changed = await gateway.inject({ method: "PATCH", url: "/api/v1/me/preferences", headers, payload: { ianaTimezone: "America/New_York" } });
    assert.equal(changed.statusCode, 200, changed.body);
    assert.equal(changed.json().data.ianaTimezone, "America/New_York");
    const denied = await gateway.inject({ method: "PATCH", url: "/api/v1/me/preferences", headers, payload: { ianaTimezone: "Asia/Tokyo" } });
    assert.equal(denied.statusCode, 429, denied.body);
    assert.equal(denied.json().error.code, "TIMEZONE_CHANGE_COOLDOWN");
    assert.ok(Number(denied.headers["retry-after"]) > 29 * 86400, "Long policy windows must survive Gateway forwarding");
    const forgedTime = await gateway.inject({ method: "PATCH", url: "/api/v1/me/preferences", headers, payload: { timezone: "UTC", clientTime: "2099-01-01T00:00:00Z" } });
    assert.equal(forgedTime.statusCode, 400);
  } finally { await gateway.close(); await identity.close(); await db.close(); }
});

test("V5A timezone: a real account can change timezone only once in30days, including concurrent requests", async () => {
  const db = await openDatabase({ name: "v5a-timezone-change" });
  try {
    await db.exec("SET TIME ZONE 'America/New_York'");
    const identity = await createIdentityRepository(db);
    const registered = await identity.register({ name: "Timezone fixture", email: "zone@example.invalid", password: "timezone-fixture-password", dateOfBirth: "2000-01-01" });
    const p = (await identity.inspect(registered.sessionToken)).principal;
    const results = await Promise.allSettled([
      identity.preferences(p, { timezone: "America/New_York" }),
      identity.preferences(p, { timezone: "Asia/Tokyo" }),
    ]);
    assert.equal(results.filter(result => result.status === "fulfilled").length, 1, "Concurrent zone changes must not bypass the window");
    const failed = results.find(result => result.status === "rejected") as PromiseRejectedResult;
    assert.ok(failed.reason instanceof AppError);
    assert.equal(failed.reason.code, "TIMEZONE_CHANGE_COOLDOWN");
    const until = failed.reason.details?.cooldownUntil;
    assert.ok(until);
    assert.ok(Date.parse(until) > Date.now() + 29 * 86400000);
    const user = await identity.current(p);
    assert.equal(user.timezoneChangeAllowedAt, failed.reason.details?.cooldownUntil, "UTC cooldown disclosure must match the enforced window even when the database timezone crosses DST");
    assert.equal((await identity.preferences(p, { timezone: user.timezone, uiLocale: "en" })).uiLocale, "en", "Same-zone writes are idempotent and do not block locale updates");
    await db.query("UPDATE users SET timezone_changed_at=clock_timestamp()-interval '30 days 1 second' WHERE id=$1", [p.userId]);
    assert.equal((await identity.preferences(p, { timezone: "Pacific/Kiritimati" })).timezone, "Pacific/Kiritimati");
  } finally { await db.close(); }
});

test("V5A streak: dashboard uses the identity-owned IANA zone and preserves historical credit dates", async () => {
  const db = await openDatabase({ name: "v5a-streak-calendar" });
  try {
    const learning = await createLearningRepository(db);
    const p: Principal & { ianaTimezone: string; timezoneRevision: number } = {
      userId: randomUUID(), sessionId: randomUUID(), role: "learner", ianaTimezone: "Pacific/Kiritimati", timezoneRevision: 1,
    };
    const result = await learning.dashboard(p);
    assert.equal(result.streakTimezone, "Pacific/Kiritimati");
    const actualDay = (await db.query<{ day: string }>("SELECT to_char(clock_timestamp() AT TIME ZONE 'Pacific/Kiritimati','YYYY-MM-DD') AS day")).rows[0]!.day;
    assert.ok(Math.abs(Date.parse(result.serverTime) - Date.now()) < 10000);
    assert.ok(!result.activeDays.includes(actualDay), "Merely opening dashboard grants no day");
    const historicalDay = new Date(`${actualDay}T00:00:00Z`);
    historicalDay.setUTCDate(historicalDay.getUTCDate() - 1);
    const day = historicalDay.toISOString().slice(0, 10), sourceId = randomUUID();
    await db.query("INSERT INTO learning_streak_events(user_id,kind,source_id,server_time,timezone,credit_day) VALUES($1,'lesson',$2,clock_timestamp()-interval '1 day',$3,$4)", [p.userId, sourceId, p.ianaTimezone, day]);
    const moved = await learning.dashboard({ ...p, ianaTimezone: "America/New_York", timezoneRevision: 2 });
    assert.equal(moved.streakTimezone, "America/New_York");
    assert.deepEqual(moved.activeDays, [day], "A newer trusted timezone cannot relabel historical credit");
    const stale = await learning.dashboard(p);
    assert.equal(stale.streakTimezone, "America/New_York", "An older signed-context revision cannot roll the projection back");
    assert.deepEqual(stale.activeDays, [day]);
    assert.deepEqual((await db.query<{ timezone: string; credit_day: string }>("SELECT timezone,credit_day FROM learning_streak_events WHERE user_id=$1", [p.userId])).rows,
      [{ timezone: p.ianaTimezone, credit_day: day }]);
  } finally { await db.close(); }
});

test("V5A streak: only a server-accepted due SRS review grants a day; new cards and receipt replay do not", async () => {
  const db = await openDatabase({ name: "v5a-streak-due-srs" }), secret = "v5a-streak-due-fixture";
  const p: Principal & { ianaTimezone: string; timezoneRevision: number } = {
    userId: randomUUID(), sessionId: randomUUID(), role: "learner", ianaTimezone: "UTC", timezoneRevision: 1,
  };
  const headers = { authorization: `Bearer ${signAssertion(p, secret)}` };
  const app = await createLegacyLearningApp({ db, secret, authorize: async principal => principal });
  try {
    await app.inject({ method: "POST", url: "/v1/enrollments", headers, payload: { courseId: "en-a1", goals: [] } });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [p.userId]);
    const deck = await app.inject({ url: "/v1/srs/deck?courseId=en-a1&limit=1", headers });
    assert.equal(deck.statusCode, 200, deck.body);
    const item = deck.json().data.items[0];
    assert.ok(item);
    const command = { itemId: item.itemId, courseId: item.courseId, lessonId: item.lessonId, rating: "good", requestId: randomUUID() };
    const first = await app.inject({ method: "POST", url: "/v1/srs/review", headers, payload: command });
    assert.equal(first.statusCode, 200, first.body);
    assert.equal((await app.inject({ url: "/v1/dashboard", headers })).json().data.streak, 0);
    await db.query("UPDATE learning_srs_cards SET due_at=clock_timestamp()-interval '1 second' WHERE user_id=$1", [p.userId]);
    const dueCommand = { ...command, requestId: randomUUID() };
    const due = await app.inject({ method: "POST", url: "/v1/srs/review", headers, payload: dueCommand });
    assert.equal(due.statusCode, 200, due.body);
    assert.equal((await app.inject({ url: "/v1/dashboard", headers })).json().data.streak, 1);
    assert.equal((await app.inject({ method: "POST", url: "/v1/srs/review", headers, payload: dueCommand })).statusCode, 200);
    assert.equal((await db.query("SELECT 1 FROM learning_streak_events WHERE user_id=$1 AND kind='srs'", [p.userId])).rows.length, 1);
    assert.equal((await db.query("SELECT 1 FROM activity_events WHERE user_id=$1", [p.userId])).rows.length, 0, "Streak review credit never creates lesson or Ranked activity points");
  } finally { await app.close(); await db.close(); }
});
