import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createIdentityApp } from "../apps/identity/app.js";

const secret = "product-feedback-tests";
async function fixture(name: string, failCommit = () => false) {
  const db = await openDatabase({ name });
  const faultDb: Database = {
    ...db,
    transaction: (work) =>
      db.transaction(async (tx) => {
        const value = await work(tx);
        if (failCommit()) throw new Error("Simulated commit failure");
        return value;
      }),
  };
  const app = await createIdentityApp({ db: faultDb, secret });
  const account = async (role = "learner") => {
    const registered = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Feedback learner",
        email: `${randomUUID()}@example.invalid`,
        password: "feedback-test-password",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(registered.statusCode, 201, registered.body);
    const { user, sessionToken } = registered.json().data;
    await db.query("UPDATE users SET role=$2 WHERE id=$1", [user.id, role]);
    const inspected = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: sessionToken },
    });
    return {
      id: user.id,
      headers: {
        authorization: `Bearer ${signAssertion(inspected.json().data.principal, secret)}`,
      },
    };
  };
  return {
    db,
    app,
    account,
    close: async () => {
      await app.close();
      await db.close();
    },
  };
}

test("feedback persists once, stays owned and supports administrator-only revisioned triage without fetching page URLs", async () => {
  const f = await fixture("product-feedback-lifecycle");
  try {
    const a = await f.account(),
      b = await f.account(),
      editor = await f.account("editor"),
      admin = await f.account("admin");
    const input = {
      requestId: randomUUID(),
      category: "bug",
      message:
        '<img src=x onerror="alert(1)"> The lesson button does not respond.',
      pageRef: "/settings?token=must-not-persist#private",
    };
    const send = (payload = input, headers = a.headers) =>
      f.app.inject({ method: "POST", url: "/v1/feedback", headers, payload });
    const first = await send();
    assert.equal(first.statusCode, 201, first.body);
    const record = first.json().data;
    assert.equal(record.message, input.message);
    assert.equal(record.pageRef, "/settings");
    assert.equal(record.status, "new");
    assert.equal(record.revision, 1);
    const replays = await Promise.all(Array.from({ length: 5 }, () => send()));
    replays.forEach((r) => {
      assert.equal(r.statusCode, 200, r.body);
      assert.equal(r.json().data.id, record.id);
    });
    assert.equal(
      (await send({ ...input, message: "A different suggestion entirely." }))
        .statusCode,
      409,
    );
    assert.equal(
      (
        await f.app.inject({
          url: `/v1/feedback/${record.id}`,
          headers: b.headers,
        })
      ).statusCode,
      404,
    );
    const own = (
      await f.app.inject({ url: "/v1/feedback", headers: a.headers })
    ).json().data;
    assert.equal(own.items.length, 1);
    assert.equal(
      (await f.app.inject({ url: "/v1/feedback", headers: b.headers })).json()
        .data.items.length,
      0,
    );
    for (const headers of [a.headers, editor.headers])
      assert.equal(
        (await f.app.inject({ url: "/v1/admin/feedback", headers })).statusCode,
        403,
      );
    const queue = await f.app.inject({
      url: "/v1/admin/feedback?status=new&limit=1",
      headers: admin.headers,
    });
    assert.equal(queue.statusCode, 200, queue.body);
    assert.equal(queue.json().data.items[0].id, record.id);
    const patch = (status: string, expectedRevision: number) =>
      f.app.inject({
        method: "PATCH",
        url: `/v1/admin/feedback/${record.id}`,
        headers: admin.headers,
        payload: { status, expectedRevision },
      });
    const contested = await Promise.all([
      patch("triaged", 1),
      patch("triaged", 1),
    ]);
    assert.deepEqual(contested.map((r) => r.statusCode).sort(), [200, 409]);
    assert.equal((await patch("closed", 1)).statusCode, 409);
    const closed = await patch("closed", 2);
    assert.equal(closed.statusCode, 200, closed.body);
    assert.equal(closed.json().data.revision, 3);
    assert.equal((await patch("new", 3)).statusCode, 409);
    assert.equal(
      (
        await f.app.inject({
          url: `/v1/feedback/${record.id}`,
          headers: a.headers,
        })
      ).json().data.status,
      "closed",
    );
    let fetches = 0;
    const original = globalThis.fetch;
    globalThis.fetch = (async () => {
      fetches++;
      throw new Error("Must not fetch feedback routes");
    }) as typeof fetch;
    try {
      assert.equal(
        (
          await send({
            ...input,
            requestId: randomUUID(),
            pageRef: "http://169.254.169.254/latest/meta-data",
          })
        ).statusCode,
        400,
      );
    } finally {
      globalThis.fetch = original;
    }
    assert.equal(fetches, 0);
    assert.equal(
      (
        await send({
          ...input,
          requestId: randomUUID(),
          message: "😀".repeat(5) + " ".repeat(10),
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await f.db.query("SELECT id FROM product_feedback WHERE user_id=$1", [
          a.id,
        ])
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await f.db.query(
          "SELECT id FROM account_audit WHERE action LIKE 'feedback:%'",
        )
      ).rows.length,
      2,
    );
  } finally {
    await f.close();
  }
});

test("feedback quotas use server time, count new requests only, paginate by owner and purge expired content", async () => {
  const f = await fixture("product-feedback-budgets");
  try {
    const a = await f.account(),
      b = await f.account();
    const input = {
      requestId: randomUUID(),
      category: "suggestion",
      message: "Please improve the course navigation.",
      pageRef: "/courses",
    };
    const send = (payload = input, headers = a.headers) =>
      f.app.inject({ method: "POST", url: "/v1/feedback", headers, payload });
    const first = await send();
    assert.equal(first.statusCode, 201, first.body);
    for (let i = 0; i < 2; i++)
      assert.equal(
        (await send({ ...input, requestId: randomUUID() })).statusCode,
        201,
      );
    const minute = await send({ ...input, requestId: randomUUID() });
    assert.equal(minute.statusCode, 429);
    assert.equal(minute.json().error.code, "FEEDBACK_RATE_LIMIT");
    assert.equal(
      (await send()).statusCode,
      200,
      "replay bypasses new-request quota",
    );
    const one = (
      await f.app.inject({ url: "/v1/feedback?limit=1", headers: a.headers })
    ).json().data;
    assert.equal(one.items.length, 1);
    assert.ok(one.nextCursor);
    const two = (
      await f.app.inject({
        url: `/v1/feedback?limit=1&before=${one.nextCursor}`,
        headers: a.headers,
      })
    ).json().data;
    assert.equal(two.items.length, 1);
    assert.notEqual(two.items[0].id, one.items[0].id);
    assert.equal(
      (
        await f.app.inject({
          url: `/v1/feedback?before=${one.nextCursor}`,
          headers: b.headers,
        })
      ).statusCode,
      404,
    );
    await f.db.query(
      "INSERT INTO product_feedback(id,user_id,request_id,input_hash,category,message,status,revision,created_at) SELECT gen_random_uuid(),$1,gen_random_uuid(),'fixture','other','Daily quota fixture','new',1,clock_timestamp() FROM generate_series(1,20)",
      [b.id],
    );
    const daily = await send({ ...input, requestId: randomUUID() }, b.headers);
    assert.equal(daily.statusCode, 429);
    assert.equal(daily.json().error.code, "FEEDBACK_DAILY_LIMIT");
    await f.db.query(
      "UPDATE product_feedback SET created_at=clock_timestamp()-interval '3651 days' WHERE user_id=$1",
      [a.id],
    );
    assert.equal(
      (await f.app.inject({ url: "/v1/feedback", headers: a.headers })).json()
        .data.items.length,
      0,
    );
    const c = await f.account();
    assert.equal(
      (await send({ ...input, requestId: randomUUID() }, c.headers)).statusCode,
      201,
    );
    assert.equal(
      (
        await f.db.query("SELECT id FROM product_feedback WHERE user_id=$1", [
          a.id,
        ])
      ).rows.length,
      0,
    );
  } finally {
    await f.close();
  }
});

test("a failed feedback commit rolls back and a retry with the same UUID can be accepted", async () => {
  let fail = false;
  const f = await fixture("product-feedback-rollback", () => fail);
  try {
    const a = await f.account();
    const input = {
      requestId: randomUUID(),
      category: "other",
      message: "The save acknowledgement needs improving.",
    };
    const send = () =>
      f.app.inject({
        method: "POST",
        url: "/v1/feedback",
        headers: a.headers,
        payload: input,
      });
    fail = true;
    assert.equal((await send()).statusCode, 500);
    assert.equal(
      (await f.db.query("SELECT id FROM product_feedback")).rows.length,
      0,
    );
    fail = false;
    assert.equal((await send()).statusCode, 201);
    assert.equal(
      (await f.db.query("SELECT id FROM product_feedback")).rows.length,
      1,
    );
  } finally {
    await f.close();
  }
});
