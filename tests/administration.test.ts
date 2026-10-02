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
    const adminId = randomUUID(),
      headers = {
        authorization: `Bearer ${signAssertion({ userId: adminId, role: "admin", sessionId: randomUUID() }, secret)}`,
      };
    const registered = (
      await app.inject({
        method: "POST",
        url: "/v1/auth/register",
        payload: {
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
          headers: { "x-internal-key": secret },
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
