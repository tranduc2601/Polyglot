import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";

test("identity: normalized email is unique and signup cannot choose administrator role", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "identity-unique" });
  const app = await createIdentityApp({ db, secret: "identity-test-secret" });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Minh",
        email: "Minh@Example.com",
        password: "a-long-password",
      },
    });
    assert.equal(signup.statusCode, 201);
    assert.equal(signup.json().data.user.role, "learner");
    const duplicate = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Minh 2",
        email: "minh@example.com",
        password: "a-long-password",
      },
    });
    assert.equal(duplicate.statusCode, 409);
    const elevated = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Fake admin",
        email: "other@example.com",
        password: "a-long-password",
        role: "admin",
      },
    });
    assert.equal(elevated.statusCode, 400);
  } finally {
    await app.close();
    await db.close();
  }
});

test("identity: logout revokes the session and wrong password never returns an assertion", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "identity-session" });
  const app = await createIdentityApp({ db, secret: "identity-test-secret" });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Lan",
        email: "lan@example.com",
        password: "a-long-password",
      },
    });
    const token = signup.json().data.sessionToken as string;
    const bad = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: { email: "lan@example.com", password: "wrong-password" },
    });
    assert.equal(bad.statusCode, 401);
    assert.equal(bad.json().data, undefined);
    const current = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": "identity-test-secret" },
      payload: { token },
    });
    assert.equal(current.statusCode, 200);
    const userId = current.json().data.principal.userId;
    const sessionId = current.json().data.principal.sessionId;
    const before = await app.inject({
      url: "/v1/me",
      headers: {
        authorization: `Bearer ${signAssertion({ userId, sessionId, role: "learner" }, "identity-test-secret")}`,
      },
    });
    assert.equal(before.statusCode, 200);
    await app.inject({
      method: "POST",
      url: "/v1/auth/logout",
      payload: { token },
    });
    const after = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": "identity-test-secret" },
      payload: { token },
    });
    assert.equal(after.statusCode, 401);
    const stale = await app.inject({
      url: "/v1/me",
      headers: {
        authorization: `Bearer ${signAssertion({ userId, sessionId, role: "learner" }, "identity-test-secret")}`,
      },
    });
    assert.equal(stale.statusCode, 401);
  } finally {
    await app.close();
    await db.close();
  }
});
