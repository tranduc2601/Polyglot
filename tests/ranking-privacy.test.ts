import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createCommunityApp } from "../apps/community/app.js";

const secret = "ranking-privacy-tests";
const actor = () => {
  const userId = randomUUID();
  return {
    userId,
    headers: {
      authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
    },
  };
};
test("named legacy rankings migrate without losing points and anonymous labels remain private, stable and safe against old client payloads", async () => {
  const db = await openDatabase({ name: "ranking-privacy-upgrade" });
  const a = actor(),
    b = actor(),
    name = "Alice private name";
  let seeded = false;
  const seed = async () => {
    await db.query(
      "INSERT INTO ranking_preferences(user_id,opt_in,display_name) VALUES($1,true,$2)",
      [a.userId, name],
    );
    for (const [userId, language, ruleset, points] of [
      [a.userId, "en", "foundation-v1", 3],
      [a.userId, "zh", "foundation-v1", 1],
      [a.userId, "en", "other-rules", 300],
      [b.userId, "en", "foundation-v1", 0],
    ])
      await db.query(
        "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,$3,$4,1,$5)",
        [randomUUID(), userId, language, ruleset, points],
      );
    seeded = true;
  };
  const upgradeDb: Database = {
    ...db,
    migrate: async (version, sql) => {
      if (version === "community-003" && !seeded) await seed();
      await db.migrate(version, sql);
    },
  };
  const app = await createCommunityApp({
    db: upgradeDb,
    secret,
    authorize: async (p) => p,
  });
  if (!seeded) await seed();
  const get = (headers = a.headers) =>
    app.inject({ url: "/v1/rankings/preferences", headers });
  const put = (payload: Record<string, unknown>, headers = a.headers) =>
    app.inject({
      method: "PUT",
      url: "/v1/rankings/preferences",
      headers,
      payload,
    });
  const board = (language = "en") =>
    app.inject({
      url: `/v1/rankings?language=${language}`,
      headers: b.headers,
    });
  try {
    const previous = (await get()).json().data;
    assert.equal(previous.optIn, true);
    assert.equal(previous.displayName, name);
    assert.equal(previous.displayMode, "named");
    assert.equal(previous.revision, 1);
    const named = await board();
    assert.deepEqual(named.json().data, [{ name, points: 3, matches: 1 }]);
    assert.match(String(named.headers["cache-control"]), /no-store/);
    const enabled = await put({
      optIn: true,
      displayMode: "anonymous",
      displayName: name,
      expectedRevision: previous.revision,
    });
    assert.equal(enabled.statusCode, 200, enabled.body);
    const preference = enabled.json().data,
      alias = preference.anonymousLabel;
    assert.match(alias, /^Learner-[a-f0-9]{12}$/u);
    assert.equal(preference.displayName, alias);
    assert.equal(preference.displayMode, "anonymous");
    assert.ok(!enabled.body.includes(name));
    assert.ok(!enabled.body.includes(a.userId));
    for (const language of ["en", "zh"]) {
      const response = await board(language);
      assert.deepEqual(response.json().data, [
        { name: alias, points: language === "en" ? 3 : 1, matches: 1 },
      ]);
      assert.ok(
        !response.body.includes(name) && !response.body.includes(a.userId),
      );
      assert.deepEqual(Object.keys(response.json().data[0]).sort(), [
        "matches",
        "name",
        "points",
      ]);
    }
    const legacy = await put({ optIn: true, displayName: name });
    assert.equal(legacy.statusCode, 200, legacy.body);
    assert.equal(legacy.json().data.displayName, alias);
    assert.equal((await get()).json().data.anonymousLabel, alias);
    const stale = await put({
      optIn: true,
      displayMode: "named",
      displayName: name,
      expectedRevision: previous.revision,
    });
    assert.equal(stale.statusCode, 409);
    assert.equal((await board()).json().data[0].name, alias);
    const off = await put({
      optIn: false,
      expectedRevision: legacy.json().data.revision,
    });
    assert.equal(off.statusCode, 200, off.body);
    assert.deepEqual((await board()).json().data, []);
    assert.equal(
      (
        await db.query("SELECT match_id FROM ranked_results WHERE user_id=$1", [
          a.userId,
        ])
      ).rows.length,
      3,
    );
    const restored = await put({
      optIn: true,
      displayMode: "named",
      displayName: name,
      expectedRevision: off.json().data.revision,
    });
    assert.equal(restored.statusCode, 200, restored.body);
    assert.equal(restored.json().data.anonymousLabel, alias);
    assert.equal((await board()).json().data[0].name, name);
    assert.equal(
      (
        await put({
          optIn: true,
          displayMode: "anonymous",
          anonymousLabel: "forged",
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (await put({ optIn: true, userId: a.userId }, b.headers)).statusCode,
      400,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("server-generated aliases are unique and preference revisions reject stale concurrent visibility changes", async () => {
  const db = await openDatabase({ name: "ranking-privacy-concurrency" });
  const app = await createCommunityApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const a = actor(),
    b = actor();
  const put = (who: typeof a, payload: Record<string, unknown>) =>
    app.inject({
      method: "PUT",
      url: "/v1/rankings/preferences",
      headers: who.headers,
      payload,
    });
  try {
    const defaults = await app.inject({
      url: "/v1/rankings/preferences",
      headers: a.headers,
    });
    assert.equal(defaults.json().data.optIn, false);
    assert.equal(defaults.json().data.displayMode, "anonymous");
    assert.equal(defaults.json().data.revision, 0);
    const results = await Promise.all([
      put(a, { optIn: true, displayMode: "anonymous", expectedRevision: 0 }),
      put(a, { optIn: false, displayMode: "anonymous", expectedRevision: 0 }),
    ]);
    assert.deepEqual(results.map((r) => r.statusCode).sort(), [200, 409]);
    const accepted = results.find((r) => r.statusCode === 200)!.json().data;
    const other = await put(b, {
      optIn: true,
      displayMode: "anonymous",
      displayName: "MUST NOT LEAK",
      expectedRevision: 0,
    });
    assert.equal(other.statusCode, 200, other.body);
    assert.notEqual(other.json().data.anonymousLabel, accepted.anonymousLabel);
    assert.ok(!other.body.includes("MUST NOT LEAK"));
    await assert.rejects(
      db.query(
        "UPDATE ranking_preferences SET anonymous_label=$1 WHERE user_id=$2",
        [accepted.anonymousLabel, b.userId],
      ),
      (error) => (error as { code?: string }).code === "23505",
    );
    const updated = await put(b, {
      optIn: false,
      displayMode: "named",
      displayName: "李",
      expectedRevision: other.json().data.revision,
    });
    assert.equal(updated.statusCode, 200, updated.body);
    assert.equal(updated.json().data.displayName, "李");
    await db.query(
      "UPDATE ranking_preferences SET display_name=$2,opt_in=true WHERE user_id=$1",
      [b.userId, "Legacy\nname"],
    );
    const hiddenLegacy = await put(b, {
      optIn: false,
      expectedRevision: updated.json().data.revision,
    });
    assert.equal(
      hiddenLegacy.statusCode,
      200,
      "an old display name must never block opting out",
    );
    assert.equal(hiddenLegacy.json().data.optIn, false);
  } finally {
    await app.close();
    await db.close();
  }
});
