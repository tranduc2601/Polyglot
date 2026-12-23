import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createIdentityApp } from "../apps/identity/app.js";
import { openDatabase, type Database, type SqlClient } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";

const secret = "wave2-identity-community-hygiene-test";
const writePattern = /^\s*(DELETE|INSERT|UPDATE)\b/i;

function instrumentWrites(db: Database) {
  const writes: string[] = [];
  const record = (sql: string) => {
    if (writePattern.test(sql)) writes.push(sql.trim());
  };
  const wrapClient = <T extends SqlClient>(client: T): T => ({
    ...client,
    query: (sql, parameters) => {
      record(sql);
      return client.query(sql, parameters);
    },
    exec: (sql) => {
      record(sql);
      return client.exec(sql);
    },
    ...(client.transaction
      ? {
          transaction: (work) =>
            client.transaction!((tx) => work(wrapClient(tx))),
        }
      : {}),
  });
  const wrapped: Database = {
    ...wrapClient(db),
    mode: db.mode,
    migrate: (version, sql) => db.migrate(version, sql),
    close: () => db.close(),
    queryRead: (sql, parameters) => {
      record(sql);
      return db.queryRead(sql, parameters);
    },
    transaction: (work) => db.transaction((tx) => work(wrapClient(tx))),
    ...(db.poolStats ? { poolStats: db.poolStats } : {}),
    ...(db.replicaStats ? { replicaStats: db.replicaStats } : {}),
  };
  return {
    db: wrapped,
    clear: () => {
      writes.length = 0;
    },
    writes: () => [...writes],
  };
}

test("GET feedback routes perform zero writes while hiding expired rows", async () => {
  const rawDb = await openDatabase({ name: "wave2-feedback-read-hygiene" });
  const spy = instrumentWrites(rawDb);
  const app = await createIdentityApp({ db: spy.db, secret });
  const account = async (role: "learner" | "admin") => {
    const reg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Hygiene user",
        email: `${randomUUID()}@example.invalid`,
        password: "hygiene-test-password",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(reg.statusCode, 201, reg.body);
    const { user, sessionToken } = reg.json().data;
    await rawDb.query("UPDATE users SET role=$2 WHERE id=$1", [user.id, role]);
    const session = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: sessionToken },
    });
    assert.equal(session.statusCode, 200, session.body);
    return {
      id: user.id as string,
      headers: {
        authorization: `Bearer ${signAssertion(session.json().data.principal, secret)}`,
      },
    };
  };

  try {
    const learner = await account("learner");
    const admin = await account("admin");

    const freshRes = await app.inject({
      method: "POST",
      url: "/v1/feedback",
      headers: learner.headers,
      payload: {
        requestId: randomUUID(),
        category: "bug",
        message: "Fresh feedback item remains visible on GET.",
        pageRef: "/settings",
      },
    });
    assert.equal(freshRes.statusCode, 201, freshRes.body);
    const freshId = freshRes.json().data.id as string;

    const expiredRes = await app.inject({
      method: "POST",
      url: "/v1/feedback",
      headers: learner.headers,
      payload: {
        requestId: randomUUID(),
        category: "suggestion",
        message: "Expired feedback item should be hidden on GET.",
        pageRef: "/courses",
      },
    });
    assert.equal(expiredRes.statusCode, 201, expiredRes.body);
    const expiredId = expiredRes.json().data.id as string;

    await rawDb.query(
      "UPDATE product_feedback SET created_at=clock_timestamp()-interval '3651 days' WHERE id=$1",
      [expiredId],
    );

    spy.clear();
    const ownList = await app.inject({
      method: "GET",
      url: "/v1/feedback",
      headers: learner.headers,
    });
    assert.equal(ownList.statusCode, 200, ownList.body);
    assert.deepEqual(
      ownList.json().data.items.map((item: { id: string }) => item.id),
      [freshId],
    );
    assert.deepEqual(spy.writes(), []);

    spy.clear();
    const adminList = await app.inject({
      method: "GET",
      url: "/v1/admin/feedback",
      headers: admin.headers,
    });
    assert.equal(adminList.statusCode, 200, adminList.body);
    assert.deepEqual(
      adminList.json().data.items.map((item: { id: string }) => item.id),
      [freshId],
    );
    assert.deepEqual(spy.writes(), []);

    spy.clear();
    const ownExpired = await app.inject({
      method: "GET",
      url: `/v1/feedback/${expiredId}`,
      headers: learner.headers,
    });
    assert.equal(ownExpired.statusCode, 404);
    assert.deepEqual(spy.writes(), []);

    spy.clear();
    const adminExpired = await app.inject({
      method: "GET",
      url: `/v1/admin/feedback/${expiredId}`,
      headers: admin.headers,
    });
    assert.equal(adminExpired.statusCode, 404);
    assert.deepEqual(spy.writes(), []);

    const beforeWrite = await rawDb.query<{ id: string }>(
      "SELECT id FROM product_feedback WHERE id=$1",
      [expiredId],
    );
    assert.equal(beforeWrite.rows.length, 1);

    const nextPost = await app.inject({
      method: "POST",
      url: "/v1/feedback",
      headers: learner.headers,
      payload: {
        requestId: randomUUID(),
        category: "other",
        message: "Write path triggers expired feedback purge.",
      },
    });
    assert.equal(nextPost.statusCode, 201, nextPost.body);

    const afterWrite = await rawDb.query<{ id: string }>(
      "SELECT id FROM product_feedback WHERE id=$1",
      [expiredId],
    );
    assert.equal(afterWrite.rows.length, 0);
  } finally {
    await app.close();
    await rawDb.close();
  }
});
