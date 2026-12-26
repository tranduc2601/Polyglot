import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { randomUUID } from "node:crypto";
test("administration: disabled account loses existing sessions and an administrator cannot disable themselves", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "account-administration" }),
    secret = "admin-test-secret";
  const app = await createIdentityApp({ db, secret });
  try {
    const administrator = (
      await app.inject({
        method: "POST",
        url: "/v1/auth/register",
        payload: {
          dateOfBirth: "2000-01-01",
          name: "Admin fixture",
          email: "admin-fixture@example.invalid",
          password: "long-admin-password",
        },
      })
    ).json().data;
    const adminId = administrator.user.id;
    await db.query("UPDATE users SET role='admin' WHERE id=$1", [adminId]);
    const session = (
      await app.inject({
        method: "POST",
        url: "/v1/auth/session",
        headers: { "x-internal-key": secret, "x-service-name": "gateway" },
        payload: { token: administrator.sessionToken },
      })
    ).json().data.principal;
    const headers = {
      authorization: `Bearer ${signAssertion(session, secret)}`,
    };
    const registered = (
      await app.inject({
        method: "POST",
        url: "/v1/auth/register",
        payload: {
          dateOfBirth: "2000-01-01",
          name: "An",
          email: "an@example.invalid",
          password: "long-password-test",
        },
      })
    ).json().data;
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/v1/admin/accounts/${registered.user.id}`,
          headers,
          payload: { status: "disabled" },
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/auth/session",
          headers: { "x-internal-key": secret, "x-service-name": "gateway" },
          payload: { token: registered.sessionToken },
        })
      ).statusCode,
      401,
    );
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/v1/admin/accounts/${adminId}`,
          headers,
          payload: { status: "disabled" },
        })
      ).statusCode,
      409,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
