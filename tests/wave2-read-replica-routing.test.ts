import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createCommunityApp } from "../apps/community/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";

const secret = "wave2-read-replica-routing-secret";
const writePattern = /^\s*(INSERT|UPDATE|DELETE|MERGE)\b/i;

function authHeaders(userId: string) {
  const principal: Principal = {
    userId,
    sessionId: randomUUID(),
    role: "learner",
  };
  return { authorization: `Bearer ${signAssertion(principal, secret)}` };
}

function spyReadReplica(db: Database) {
  const readSql: string[] = [];
  const primarySql: string[] = [];
  const primaryWrites: string[] = [];
  const wrapped: Database = {
    ...db,
    query: (sql, parameters) => {
      primarySql.push(sql.trim());
      if (writePattern.test(sql)) primaryWrites.push(sql.trim());
      return db.query(sql, parameters);
    },
    queryRead: (sql, parameters) => {
      readSql.push(sql.trim());
      return db.queryRead(sql, parameters);
    },
    transaction: (work) => db.transaction(work),
    migrate: (version, sql) => db.migrate(version, sql),
    close: () => db.close(),
  };
  return {
    db: wrapped,
    reset() {
      readSql.length = 0;
      primarySql.length = 0;
      primaryWrites.length = 0;
    },
    readSql: () => [...readSql],
    primarySql: () => [...primarySql],
    primaryWrites: () => [...primaryWrites],
  };
}

function withoutQueryRead(db: Database): Database {
  const copy = { ...db } as Record<string, unknown>;
  delete copy.queryRead;
  return copy as unknown as Database;
}

test("GET /v1/analytics/study routes reads through db.queryRead and falls back when queryRead is absent", async () => {
  const rawDb = await openDatabase({ name: "wave2-learning-replica-routing" });
  const spy = spyReadReplica(rawDb);
  const app = await createLearningApp({
    db: spy.db,
    secret,
    authorize: async (p) => p,
  });
  const fallbackApp = await createLearningApp({
    db: withoutQueryRead(rawDb),
    secret,
    authorize: async (p) => p,
  });
  const userId = randomUUID();
  const headers = authHeaders(userId);
  try {
    spy.reset();
    const res = await app.inject({
      method: "GET",
      url: "/v1/analytics/study?range=30d",
      headers,
    });
    assert.equal(res.statusCode, 200, res.body);
    const body = res.json().data;
    assert.equal(body.range, "30d");
    assert.equal(body.heatmap.length, 30);
    assert.ok(
      spy.readSql().length > 0,
      `Expected queryRead calls > 0 on GET /v1/analytics/study, got ${spy.readSql().length}`,
    );

    const fallbackRes = await fallbackApp.inject({
      method: "GET",
      url: "/v1/analytics/study?range=30d",
      headers,
    });
    assert.equal(fallbackRes.statusCode, 200, fallbackRes.body);
    const fallbackBody = fallbackRes.json().data;
    assert.equal(fallbackBody.range, body.range);
    assert.equal(fallbackBody.streak, body.streak);
    assert.equal(fallbackBody.freezeAvailable, body.freezeAvailable);
    assert.equal(fallbackBody.heatmap.length, body.heatmap.length);
  } finally {
    await fallbackApp.close();
    await app.close();
    await rawDb.close();
  }
});

test("community rankings read paths route through db.queryRead without primary writes and support fallback", async () => {
  const rawDb = await openDatabase({ name: "wave2-community-replica-routing" });
  const spy = spyReadReplica(rawDb);
  const app = await createCommunityApp({
    db: spy.db,
    secret,
    authorize: async (p) => p,
  });
  const fallbackApp = await createCommunityApp({
    db: withoutQueryRead(rawDb),
    secret,
    authorize: async (p) => p,
  });
  const userId = randomUUID();
  const headers = authHeaders(userId);
  try {
    const prefRes = await app.inject({
      method: "PUT",
      url: "/v1/rankings/preferences",
      headers,
      payload: { optIn: true, displayMode: "named", displayName: "ReplicaTester" },
    });
    assert.equal(prefRes.statusCode, 200, prefRes.body);

    spy.reset();
    const listRes = await app.inject({
      method: "GET",
      url: "/v1/rankings?language=en",
      headers,
    });
    assert.equal(listRes.statusCode, 200, listRes.body);
    assert.ok(
      spy.readSql().length > 0,
      `Expected queryRead calls > 0 on GET /v1/rankings, got ${spy.readSql().length}`,
    );
    assert.equal(spy.primaryWrites().length, 0);

    spy.reset();
    const insightsRes = await app.inject({
      method: "GET",
      url: "/v1/rankings/insights?language=en",
      headers,
    });
    assert.equal(insightsRes.statusCode, 200, insightsRes.body);
    assert.ok(
      spy.readSql().length > 0,
      `Expected queryRead calls > 0 on GET /v1/rankings/insights, got ${spy.readSql().length}`,
    );
    assert.equal(spy.primaryWrites().length, 0);

    const fallbackList = await fallbackApp.inject({
      method: "GET",
      url: "/v1/rankings?language=en",
      headers,
    });
    assert.equal(fallbackList.statusCode, 200, fallbackList.body);
    assert.deepEqual(fallbackList.json().data, listRes.json().data);

    const fallbackInsights = await fallbackApp.inject({
      method: "GET",
      url: "/v1/rankings/insights?language=en",
      headers,
    });
    assert.equal(fallbackInsights.statusCode, 200, fallbackInsights.body);
    assert.deepEqual(fallbackInsights.json().data, insightsRes.json().data);
  } finally {
    await fallbackApp.close();
    await app.close();
    await rawDb.close();
  }
});
